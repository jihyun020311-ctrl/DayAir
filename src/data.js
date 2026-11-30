import { normalizeAirKorea } from './ai/preprocessing.js';
import { DEFAULT_LOCATION_ID, getLocation } from './locations.js';
import { airDisplayText } from './ai/airOutlook.js';

const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
// Live values: start as the device's real date and are advanced by refreshToday() (see useToday.js).
// They are ES live bindings, so every importer sees the new value after a rollover.
export let TODAY = startOfDay(new Date());
export const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export { RATINGS } from './ai/ratingPolicy.js';
export let LOCATION = getLocation(DEFAULT_LOCATION_ID).name;
export const FORECAST_DAYS = 4; // Initial calendar window; actual API forecast dates take precedence.

export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
// Live mode follows the forecast coverage returned by the server; older dates need stored records.
export const inForecast = date => keyOf(date) <= keyOf(FORECAST_END);
export const isPast = date => keyOf(date) < keyOf(TODAY);
export let FORECAST_END = addDays(TODAY, FORECAST_DAYS - 1);
export let DATA_END = FORECAST_END; // Calendar also includes independently available air forecasts.

/** Re-read the real date. Returns true if the day changed (TODAY and FORECAST_END were advanced). */
export function refreshToday(now = new Date()) {
  const next = startOfDay(now);
  if (keyOf(next) === keyOf(TODAY)) return false;
  TODAY = next;
  FORECAST_END = forecastEnd();
  DATA_END = dataEnd();
  return true;
}

export const keyOf = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const formatDate = date => `${date.getMonth() + 1}월 ${date.getDate()}일`;

export function temperatureText(env, unit = '°') {
  if (Number.isFinite(env?.temperature)) return `${env.temperature}${unit}`;
  if (Number.isFinite(env?.low) && Number.isFinite(env?.high)) return `${env.low}~${env.high}${unit}`;
  return '—';
}

export function readSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

export function writeSaved(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

// ---- live weather (from /api/weather, see useWeather.js) ----
let LIVE = { days: {} }; // Only server-provided weather is displayed.
const WEATHER_BY_LOCATION = new Map();
function forecastEnd() {
  const last = LIVE && (LIVE.forecastEnd || Object.keys(LIVE.days).sort().at(-1));
  return last ? new Date(last + 'T12:00:00') : addDays(TODAY, FORECAST_DAYS - 1);
}
function dataEnd() {
  const dates = LIVE ? [...Object.keys(LIVE.days || {}), ...Object.keys(LIVE.airDays || {}), ...Object.keys(LIVE.partialDays || {})].filter(date => date >= keyOf(TODAY)).sort() : [];
  return dates.length ? new Date(dates.at(-1) + 'T12:00:00') : FORECAST_END;
}
export function setLiveWeather(payload) {
  LIVE = payload?.days ? payload : { days: {} };
  if (LIVE?.location?.id && getLocation(LIVE.location.id)) WEATHER_BY_LOCATION.set(LIVE.location.id, LIVE);
  if (LIVE?.location?.name) LOCATION = LIVE.location.name;
  FORECAST_END = forecastEnd();
  DATA_END = dataEnd();
}
export function setWeatherLocation(locationId) {
  const location = getLocation(locationId);
  if (!location) throw new Error('Invalid weather location.');
  LOCATION = location.name;
  LIVE = WEATHER_BY_LOCATION.get(locationId) || { location, days: {} }; // Public snapshots stay separated by region.
  FORECAST_END = forecastEnd();
  DATA_END = dataEnd();
}
export const isLiveWeather = () => LIVE !== null;
/** Only dates returned by the weather service have weather data. */
export const hasWeatherData = date => Boolean(LIVE.days[keyOf(date)] && LIVE.days[keyOf(date)].weatherAvailable !== false);
const measuredDate = () => LIVE?.airMeasurement?.measuredAt ? new Date(Date.parse(LIVE.airMeasurement.measuredAt) + 9 * 3600000).toISOString().slice(0, 10) : null;
export const hasDayData = date => hasWeatherData(date) || Boolean(LIVE?.airDays?.[keyOf(date)] || LIVE?.days?.[keyOf(date)]?.airForecast
  || LIVE?.partialDays?.[keyOf(date)] || LIVE?.airMeasurement?.fresh && measuredDate() === keyOf(date));


function liveEnvironment(d, targetDate) {
  const roundIfKnown = value => {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : null;
  };

  // 기온 데이터
  const temperature = roundIfKnown(d.temperature);
  const low = roundIfKnown(d.low);
  const high = roundIfKnown(d.high);

  const { pm10, pm25, air: grade } = normalizeAirKorea({
    pm10: d.pm10,
    pm25: d.pm25,
    airForecast: d.airForecast
  });
  const air = grade ?? '정보 없음';
  const airKnown = grade != null;

  // 준비물 추천
  const checklist = [
    {
      label: '우산',
      needed: Boolean(d.rain)
    },
    {
      label: '겉옷',
      needed: low != null && low <= 15
    },
    {
      label: '마스크',
      needed: airKnown && air != null && air !== '좋음'
    }
  ];

  return {
    rain: d.rain,
    ...(d.precipitationForecast ? { precipitationForecast: d.precipitationForecast } : {}),
    temperature,
    low,
    high,
    forecastType: d.forecastType ?? null,
    forecastText: d.forecastText ?? d.weather,
    forecastStale: Boolean(d.forecastStale),
    weather: d.weather,

    air,
    airKnown,
    airText: airDisplayText({
      air,
      airKnown,
      airForecast: d.airForecast
    }),

    humidity: roundIfKnown(d.humidity),
    windSpeed: d.windSpeed,
    precipProb: d.precipProb,
    pm10,
    pm25,

    airMeasuredAt: d.airMeasuredAt,
    airForecast: d.airForecast || null,

    locationId: LIVE?.location?.id,
    targetDate,
    prediction: d.prediction || null,

    forecastIssuedAt: d.forecastIssuedAt,
    receivedAt: d.receivedAt,
    archived: Boolean(d.archived),

    tips: checklist
      .filter(item => item.needed)
      .map(item => item.label),

    checklist,
    sample: false,
    available: true,
    weatherAvailable: true
  };
}


export function environment(date) {
  const day = LIVE?.days[keyOf(date)];
  const airForecast = LIVE?.airDays?.[keyOf(date)] || day?.airForecast || null;
  if (day && day.weatherAvailable !== false) return liveEnvironment({ ...day, airForecast }, keyOf(date));
  if (LIVE) {
    const measurement = keyOf(date) === keyOf(TODAY) && measuredDate() === keyOf(date) && LIVE.airMeasurement?.fresh ? LIVE.airMeasurement : null;
    const { pm10, pm25, air } = normalizeAirKorea({ pm10: measurement?.pm10, pm25: measurement?.pm25, airForecast });
    return { temperature: null, low: null, high: null, humidity: null, windSpeed: null, precipProb: null,
      rain: false, weather: '정보 없음', air: air || '정보 없음', airKnown: air != null, pm10, pm25, airForecast,
      airText: airDisplayText({ air, airKnown: air != null, airForecast }),
      airMeasuredAt: measurement?.measuredAt || null, archived: Boolean(day?.archived), partialForecast: LIVE.partialDays?.[keyOf(date)] || null,
      score: null, tips: [], checklist: [], sample: false, available: false, weatherAvailable: false };
  }
  throw new Error('Weather state unavailable');
}

