import { hasWeatherData } from '../data';
import { preferenceForEnvironment } from './mlpModel';

// Shared comfort calculation for Home and AI: same date, same weather availability,
// same MLP and rounding. Never fabricate a score for missing forecast data.
export function getComfortPrediction(date, env) {
  if (!date || !env || env.available === false || !hasWeatherData(date)) return null;
  const result = preferenceForEnvironment(env);
  return Number.isFinite(result?.score) ? result : null;
}

export function getComfortScore(prediction) {
  return Number.isFinite(prediction?.score) ? Math.round(prediction.score * 100) : null;
}
