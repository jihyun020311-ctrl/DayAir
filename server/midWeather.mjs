const BASE = 'https://apis.data.go.kr/1360000/MidFcstInfoService';
const REGIONS = { suwon: { land: '11B00000', temperature: '11B20601' } };
const kstDate = date => new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 10);
const numeric = (value, min, max) => {
  if (value == null || value === '' || !/^-?\d+(\.\d+)?$/.test(String(value).trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
};

function forecastBase(now) {
  const safe = new Date(now.getTime() + 9 * 3600000 - 60 * 60000);
  const hour = safe.getUTCHours();
  if (hour < 6) safe.setUTCDate(safe.getUTCDate() - 1);
  return safe.toISOString().slice(0, 10).replaceAll('-', '') + (hour >= 18 ? '1800' : hour >= 6 ? '0600' : '1800');
}

async function requestMid(operation, regId, key, issue, fetchImpl) {
  const url = new URL(BASE + '/' + operation);
  url.search = new URLSearchParams({ serviceKey: key, dataType: 'JSON', numOfRows: '10', pageNo: '1', regId, tmFc: issue });
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(20000), redirect: 'error', headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('MID_HTTP_ERROR');
  const data = await response.json();
  if (!['00', '0'].includes(String(data?.response?.header?.resultCode))) throw new Error('MID_API_ERROR');
  const raw = data.response.body?.items?.item;
  const item = Array.isArray(raw) ? raw[0] : raw;
  if (!item || typeof item !== 'object') throw new Error('MID_EMPTY');
  return item;
}

export async function fetchMidWeather({ locationId = 'suwon', env = process.env, now = new Date(), fetchImpl = globalThis.fetch } = {}) {
  const region = REGIONS[locationId];
  if (!region) return { days: {}, available: false, reason: 'UNSUPPORTED_MID_REGION' };
  const key = env.KMA_MID_SERVICE_KEY || env.DATA_GO_KR_SERVICE_KEY;
  if (!key?.trim()) return { days: {}, available: false, reason: 'MISSING_MID_KEY' };
  const issue = forecastBase(now);
  try {
    const [land, temp] = await Promise.all([
      requestMid('getMidLandFcst', region.land, key, issue, fetchImpl),
      requestMid('getMidTa', region.temperature, key, issue, fetchImpl),
    ]);
    const issuedAt = issue.slice(0, 8) + ' ' + issue.slice(8);
    const baseDate = Date.parse(issue.slice(0, 4) + '-' + issue.slice(4, 6) + '-' + issue.slice(6, 8) + 'T00:00:00Z');
    const days = {};
    for (let offset = 3; offset <= 10; offset++) {
      const date = new Date(baseDate + offset * 86400000).toISOString().slice(0, 10);
      const texts = (offset <= 7 ? [land['wf' + offset + 'Am'], land['wf' + offset + 'Pm']] : [land['wf' + offset]])
        .filter(value => typeof value === 'string' && value.trim()).map(value => value.trim());
      const probabilities = (offset <= 7 ? [land['rnSt' + offset + 'Am'], land['rnSt' + offset + 'Pm']] : [land['rnSt' + offset]])
        .map(value => numeric(value, 0, 100)).filter(value => value != null);
      const low = numeric(temp['taMin' + offset], -50, 60), high = numeric(temp['taMax' + offset], -50, 60);
      if (date < kstDate(now) || low == null || high == null || low > high || !texts.length) continue;
      const rain = texts.some(text => /비|소나기/.test(text)), snow = texts.some(text => /눈/.test(text));
      const precipitationForecast = rain && snow ? 'mixed' : rain ? 'rain' : snow ? 'snow'
        : texts.every(text => /맑음|구름|흐림/.test(text)) ? 'none' : 'unknown';
      const weather = snow ? '눈' : rain ? '비' : texts.some(text => /흐림/.test(text)) ? '흐림'
        : texts.some(text => /구름/.test(text)) ? '구름' : texts.every(text => /맑음/.test(text)) ? '맑음' : '정보 없음';
      const precipProb = probabilities.length ? Math.max(...probabilities) : null;
      days[date] = { temperature: null, low, high, humidity: null, windSpeed: null, precipProb,
        weather, forecastText: [...new Set(texts)].join(' / '), precipitationForecast,
        rain: rain || snow || (precipProb != null && precipProb >= 70), pm10: null, pm25: null,
        airMeasuredAt: null, forecastHours: 0, forecastType: 'mid', weatherAvailable: true,
        forecastIssuedAt: issuedAt, receivedAt: now.toISOString() };
    }
    return { days, available: Object.keys(days).length > 0, issuedAt, locationId, updatedAt: now.toISOString() };
  } catch { return { days: {}, available: false, reason: 'MID_UNAVAILABLE' }; }
}

export function createMidWeatherLoader({ store, env, now, fetchImpl }) {
  const pending = new Map();
  const keyFor = locationId => 'mid-weather:' + locationId;
  function peek(locationId) {
    const saved = store.getProduct(keyFor(locationId));
    const value = saved?.rows?.[0];
    if (!value?.available) return { days: {}, available: false };
    const currentIssue = forecastBase(now());
    const days = Object.fromEntries(Object.entries(value.days).filter(([date]) => date >= kstDate(now())));
    return { ...value, days, available: Object.keys(days).length > 0,
      stale: !saved.ok || value.issuedAt?.replace(' ', '') !== currentIssue };
  }
  async function refresh(locationId) {
    if (!REGIONS[locationId] || !((env.KMA_MID_SERVICE_KEY || env.DATA_GO_KR_SERVICE_KEY)?.trim())) return;
    if (pending.has(locationId)) return pending.get(locationId);
    const saved = store.getProduct(keyFor(locationId)), at = now();
    const sameIssue = saved?.rows?.[0]?.issuedAt?.replace(' ', '') === forecastBase(at);
    if (saved && at.getTime() - saved.checkedAt < (saved.ok && sameIssue ? 30 * 60000 : 60000)) return;
    const task = (async () => {
      const result = await fetchMidWeather({ locationId, env, now: at, fetchImpl });
      store.saveProduct(keyFor(locationId), result.available ? [result] : saved?.rows || [], now().getTime(), result.available);
    })();
    pending.set(locationId, task);
    try { await task; } finally { pending.delete(locationId); }
  }
  return { peek, refresh, waitForIdle: () => Promise.allSettled([...pending.values()]) };
}
