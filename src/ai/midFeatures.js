export const MID_FEATURE_NAMES = ['low', 'high', 'precipProb', 'rain'];

export function toMidFeatures(env) {
  if (![env?.low, env?.high, env?.precipProb].every(value => typeof value === 'number' && Number.isFinite(value))
    || env.low < -50 || env.high > 60 || env.low > env.high || env.precipProb < 0 || env.precipProb > 100
    || typeof env.rain !== 'boolean') throw new Error('MID_INPUTS_REQUIRED');
  const scaleTemperature = value => (Math.max(-50, Math.min(50, value)) + 50) / 100;
  return [scaleTemperature(env.low), scaleTemperature(env.high), env.precipProb / 100, Number(env.rain)];
}
