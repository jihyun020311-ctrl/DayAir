import { toComfortFeatures } from './comfortScale.js';

// Continuous interpolation through AirKorea concentration/index breakpoints.
// These are PM-only reference features, NOT official CAI (which also needs averaging and other gases).
export const PM_INDEX_KNOTS = {
  pm10: [[0, 0], [30, 50], [80, 100], [150, 250], [600, 500]],
  pm25: [[0, 0], [15, 50], [35, 100], [75, 250], [500, 500]],
};
export const AIR_SCORE_KNOTS = [[0, 100], [50, 95], [100, 80], [250, 40], [500, 0]];
export const OUTDOOR_FEATURE_NAMES = ['temperature', 'humidity', 'windSpeed', 'pm10Index', 'pm25Index', 'pm10Known', 'pm25Known'];
const GRADE_INDEX = { '좋음': 25, '보통': 75, '나쁨': 175, '매우나쁨': 375 };

export function interpolate(value, knots) {
  if (value <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) {
    const [hi, yHi] = knots[i]; const [lo, yLo] = knots[i - 1];
    if (value <= hi) return yLo + (yHi - yLo) * (value - lo) / (hi - lo);
  }
  return knots.at(-1)[1];
}

export function particulateInputs(env = {}) {
  return Object.fromEntries(['pm10', 'pm25'].map(name => {
    const value = env?.[name];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 5000) {
      return [name, { index: interpolate(value, PM_INDEX_KNOTS[name]), known: true, source: 'concentration' }];
    }
    const forecastGrade = env?.airForecast?.[name]?.grade;
    const labelOnly = env?.pm10 == null && env?.pm25 == null && !env?.airForecast?.pm10 && !env?.airForecast?.pm25;
    const grade = forecastGrade ?? (labelOnly && env?.airKnown !== false ? env?.air : null);
    if (Object.hasOwn(GRADE_INDEX, grade)) return [name, { index: GRADE_INDEX[grade], known: true,
      source: forecastGrade ? 'forecast-grade' : 'grade' }];
    return [name, { index: null, known: false, source: 'missing' }];
  }));
}

export function toOutdoorFeatures(env = {}) {
  const air = particulateInputs(env);
  return [...toComfortFeatures(env), (air.pm10.index ?? 0) / 500, (air.pm25.index ?? 0) / 500,
    Number(air.pm10.known), Number(air.pm25.known)];
}

// Product label convention anchored to official PM breakpoints, not a validated satisfaction probability.
export function airComfortScore(env) {
  const known = Object.values(particulateInputs(env)).filter(value => value.known);
  return known.length ? Math.min(...known.map(value => interpolate(value.index, AIR_SCORE_KNOTS))) : null;
}
