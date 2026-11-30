// Weather / air-quality preprocessing.
// Turns raw KMA (기상청) and AirKorea (에어코리아) payloads into a clean, validated
// environment object and a normalized numeric feature vector for the MLP.

/** General legacy environment feature order. Production MLP encoding is in outdoorScale.js. */
export const FEATURE_NAMES = ['temperature', 'humidity', 'windSpeed', 'precipProb', 'rain', 'pm10', 'pm25'];

// [min, max] used for clipping + min-max scaling.
export const FEATURE_RANGES = {
  temperature: [-15, 40],
  humidity: [0, 100],
  windSpeed: [0, 15],
  precipProb: [0, 100],
  rain: [0, 1],
  pm10: [0, 150],
  pm25: [0, 75],
};

// Used when a value is missing. `imputed` in the result lists which fields were filled in.
export const DEFAULTS = { temperature: 23, humidity: 55, windSpeed: 2, precipProb: 0, pm10: 30, pm25: 15 };

// Representative particulate values when only a 좋음/보통/나쁨 label is known.
const AIR_LABEL_TO_PM = { 좋음: { pm10: 20, pm25: 10 }, 보통: { pm10: 55, pm25: 25 }, 나쁨: { pm10: 100, pm25: 50 } };
const AIR_SCORE = { 좋음: 0, 보통: 0.5, 나쁨: 1 };
const AIR_ORDER = ['좋음', '보통', '나쁨'];

// KMA uses sentinel values for "no data".
const MISSING_TOKENS = new Set(['', '-', '--', 'null', 'undefined', 'nan', 'n/a', '점검중', '통신장애']);

export function toNumber(value) {
  if (value == null || typeof value === 'boolean') return null;
  if (typeof value === 'number') return Number.isFinite(value) && value > -900 ? value : null;
  const text = String(value).trim().toLowerCase();
  if (MISSING_TOKENS.has(text)) return null;
  const n = Number(text.replace(/[^0-9.+-]/g, ''));
  return Number.isFinite(n) && n > -900 ? n : null; // -999, -99.9 etc. are KMA "missing"
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const pick = (raw, keys) => { for (const k of keys) if (raw[k] != null && raw[k] !== '') return raw[k]; return undefined; };

/**
 * KMA 단기예보 returns `[{ category: 'TMP', fcstValue: '23' }, ...]`.
 * Flatten it (last value per category wins) so the normalizer sees one flat object.
 */
export function flattenKmaItems(items) {
  const flat = {};
  for (const item of Array.isArray(items) ? items : []) {
    if (item?.category) flat[item.category] = item.fcstValue ?? item.obsrValue;
  }
  return flat;
}

const SKY_LABEL = { 1: '맑음', 3: '구름', 4: '흐림' };
const PTY_LABEL = { 1: '비', 2: '비', 3: '눈', 4: '비', 5: '비', 6: '비', 7: '눈' }; // 5-7 = ultra-short-range codes

/** PTY: 0 none, 1 rain, 2 rain/snow, 3 snow, 4 shower (+5..7 in 초단기). */
function parsePrecipitation(value) {
  if (value == null) return { precipitation: false, label: null };
  const n = toNumber(value);
  if (n != null && /^\s*[0-9]+\s*$/.test(String(value))) return { precipitation: n >= 1 && n <= 7, label: PTY_LABEL[n] ?? null };
  const text = String(value).toLowerCase();
  if (/rain|shower|비|소나기/.test(text)) return { precipitation: true, label: '비' };
  if (/snow|눈/.test(text)) return { precipitation: true, label: '눈' };
  if (typeof value === 'boolean') return { precipitation: value, label: value ? '비' : null };
  return { precipitation: false, label: null };
}

export function normalizeKmaForecast(input = {}) {
  const raw = Array.isArray(input) ? flattenKmaItems(input) : input ?? {};
  const temperature = toNumber(pick(raw, ['temperature', 'tmp', 'TMP', 'T1H', 'ta']));
  const humidity = toNumber(pick(raw, ['humidity', 'reh', 'REH']));
  const windSpeed = toNumber(pick(raw, ['windSpeed', 'wind', 'wsd', 'WSD']));
  const pop = toNumber(pick(raw, ['precipProb', 'pop', 'POP']));
  const rawPrecipitation = pick(raw, ['rain', 'rainType', 'PTY', 'pty']);
  const { precipitation, label: precipLabel } = parsePrecipitation(rawPrecipitation);
  const sky = toNumber(pick(raw, ['SKY', 'sky']));
  const explicitWeather = typeof raw.weather === 'string' ? raw.weather : raw.skyText;
  // A high rain probability alone does not flip `rain`; only an actual precipitation type does.
  const weather = explicitWeather || precipLabel || SKY_LABEL[sky] || '정보 없음';
  const rain = precipitation || /비|눈|rain|snow/i.test(String(explicitWeather ?? ''));
  const precipitationForecast = String(rawPrecipitation) === '2' ? 'mixed'
    : rain ? (precipLabel === '눈' || /눈|snow/i.test(String(explicitWeather ?? '')) ? 'snow' : 'rain')
    : rawPrecipitation === false || toNumber(rawPrecipitation) === 0 ? 'none' : 'unknown';
  return {
    temperature,
    humidity: humidity == null ? null : clamp(humidity, 0, 100),
    windSpeed: windSpeed == null ? null : Math.max(0, windSpeed),
    precipProb: pop == null ? null : clamp(pop, 0, 100),
    rain,
    precipitationForecast,
    weather,
  };
}

const PM10_BREAKS = [30, 80]; // <=30 좋음, <=80 보통, else 나쁨 (매우나쁨 merged into 나쁨)
const PM25_BREAKS = [15, 35];
const gradeFromValue = (v, [good, normal]) => (v == null ? null : v <= good ? '좋음' : v <= normal ? '보통' : '나쁨');
const GRADE_CODE = { 1: '좋음', 2: '보통', 3: '나쁨', 4: '나쁨' };

function gradeFromLabel(value) {
  if (value == null) return null;
  const text = String(value).trim().toLowerCase();
  if (!text) return null;
  if (GRADE_CODE[text]) return GRADE_CODE[text];
  if (/나쁨|bad|poor|unhealthy/.test(text)) return '나쁨';
  if (/보통|moderate|normal/.test(text)) return '보통';
  if (/좋음|good/.test(text)) return '좋음';
  return null;
}
const worst = (...grades) => grades.filter(Boolean).sort((a, b) => AIR_ORDER.indexOf(b) - AIR_ORDER.indexOf(a))[0] ?? null;

export function normalizeAirKorea(raw = {}) {
  const pm10 = toNumber(pick(raw, ['pm10', 'pm10Value', 'PM10', 'pm10Value24']));
  const pm25 = toNumber(pick(raw, ['pm25', 'pm25Value', 'PM25', 'pm25Value24']));
  const explicit = gradeFromLabel(raw.air) ?? gradeFromLabel(raw.grade);
  const byValue = worst(gradeFromValue(pm10, PM10_BREAKS), gradeFromValue(pm25, PM25_BREAKS));
  const byCode = worst(gradeFromLabel(raw.pm10Grade), gradeFromLabel(raw.pm25Grade));
  const byForecast = worst(pm10 == null ? gradeFromLabel(raw.airForecast?.pm10?.grade) : null,
    pm25 == null ? gradeFromLabel(raw.airForecast?.pm25?.grade) : null);
  const air = explicit ?? worst(byValue, byCode, byForecast); // Forecast grades never become numeric concentrations.
  return { pm10, pm25, air };
}

/** Merge normalized weather + air into one environment. Always returns a complete, valid object. */
export function mergeEnvironment(weather = {}, air = {}) {
  const imputed = [];
  const fill = (name, value) => { if (value == null) { imputed.push(name); return DEFAULTS[name]; } return value; };

  const airLabel = air.air ?? null;
  const labelPm = AIR_LABEL_TO_PM[airLabel ?? '보통']; // unknown air -> assume 보통
  const temperature = fill('temperature', weather.temperature ?? null);
  const humidity = fill('humidity', weather.humidity ?? null);
  const windSpeed = fill('windSpeed', weather.windSpeed ?? null);
  const precipProb = weather.precipProb ?? (weather.rain ? 80 : DEFAULTS.precipProb);
  if (weather.precipProb == null) imputed.push('precipProb');
  const pm10 = fill('pm10', air.pm10 ?? labelPm?.pm10 ?? null);
  const pm25 = fill('pm25', air.pm25 ?? labelPm?.pm25 ?? null);
  if (!airLabel) imputed.push('air');

  return {
    ...weather, ...air,
    temperature, humidity, windSpeed, precipProb,
    rain: Boolean(weather.rain),
    weather: weather.weather || (weather.rain ? '비' : '맑음'),
    pm10, pm25,
    air: airLabel ?? '보통',
    imputed: [...new Set(imputed)],
  };
}

export const airToFeature = air => AIR_SCORE[air] ?? AIR_SCORE['보통'];

const scale = (name, value) => { const [min, max] = FEATURE_RANGES[name]; return (clamp(value, min, max) - min) / (max - min); };

/**
 * Environment (from data.js, from mergeEnvironment, or partially filled) -> validated env + feature vector.
 * Missing / invalid fields are imputed; a label-only `air` is expanded to representative pm values.
 */
export function preprocessEnvironment(env = {}) {
  const e = env ?? {};
  const label = gradeFromLabel(e.air);
  const labelPm = AIR_LABEL_TO_PM[label ?? '보통'];
  const imputed = [];
  const num = (name, ...candidates) => {
    for (const c of candidates) { const n = toNumber(c); if (n != null) return n; }
    imputed.push(name);
    return DEFAULTS[name];
  };
  const clean = {
    temperature: num('temperature', e.temperature),
    humidity: num('humidity', e.humidity),
    windSpeed: num('windSpeed', e.windSpeed),
    precipProb: num('precipProb', e.precipProb, e.rain ? 80 : 0),
    rain: Boolean(e.rain),
    pm10: num('pm10', e.pm10, labelPm?.pm10),
    pm25: num('pm25', e.pm25, labelPm?.pm25),
  };
  const features = FEATURE_NAMES.map(name => scale(name, Number(clean[name])));
  return { env: clean, features, imputed };
}

export const toFeatureVector = env => preprocessEnvironment(env).features;

/** One-call helper: raw KMA + raw AirKorea -> environment + features. */
export function preprocessRaw({ kma, airKorea } = {}) {
  const environment = mergeEnvironment(normalizeKmaForecast(kma), normalizeAirKorea(airKorea));
  return { environment, ...preprocessEnvironment(environment) };
}
