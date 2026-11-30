import { particulateInputs } from './outdoorScale.js';

export const RATING_POLICY_VERSION = 'outdoor-rating-v1';
export const RATINGS = ['주의', '보통', '쾌적', '매우 쾌적'];

export const RATING_BANDS = [
  { min: 0, max: 39, label: RATINGS[0] },
  { min: 40, max: 59, label: RATINGS[1] },
  { min: 60, max: 79, label: RATINGS[2] },
  { min: 80, max: 100, label: RATINGS[3] },
];

// Grade the rounded displayed point value, so e.g. displayed 70 cannot carry a 69-point grade.
export function scoreToRating(score) {
  const points = Math.round(Math.max(0, Math.min(1, Number(score) || 0)) * 100);
  const index = RATING_BANDS.findIndex(band => points <= band.max) + 1;
  return { index, label: RATINGS[index - 1] };
}

export function displayRating(result, translate = value => value) {
  const coverage = result.assessment?.airCoverage;
  const suffix = coverage === 'none' ? '미세먼지 미반영' : coverage === 'partial' ? '미세먼지 일부 반영' : '';
  return suffix ? `${translate(result.label)} (${translate(suffix)})` : translate(result.label);
}

// Only interpretation changes here. Never alter a saved numeric score or impute PM values.
export function applyServicePolicy(result, env) {
  const air = particulateInputs(env);
  const known = Number(air.pm10.known) + Number(air.pm25.known);
  const airCoverage = ['none', 'partial', 'complete'][known];
  const rating = scoreToRating(result.score);
  const assessment = { ratingPolicy: RATING_POLICY_VERSION, airCoverage,
      scoreBasis: ['weather-only', 'weather-and-partial-air', 'weather-and-air'][known],
      pm10Source: air.pm10.source, pm25Source: air.pm25.source };
  return { ...result, ...rating, assessment, displayLabel: displayRating({ ...rating, assessment }) };
}
