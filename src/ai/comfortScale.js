// Runtime-safe feature scaling and display policy. Scientific calculation runs only during labeling.
export const COMFORT_FEATURE_NAMES = ['temperature', 'humidity', 'windSpeed'];
export const COMFORT_FEATURE_RANGES = { temperature: [-50, 50], humidity: [0, 100], windSpeed: [0.5, 17] };
export const UTCI_TARGET_RANGE = [-50, 60];
export const COMFORT_SCORE_KNOTS = [[-40, 0], [-27, 20], [-13, 40], [0, 60], [9, 80], [18, 100], [26, 100], [32, 75], [38, 50], [46, 0]];
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function toComfortFeatures(env = {}) {
  const defaults = { temperature: 23, humidity: 55, windSpeed: 2 };
  return COMFORT_FEATURE_NAMES.map(name => {
    const raw = env?.[name];
    const value = raw != null && raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : defaults[name];
    const [low, high] = COMFORT_FEATURE_RANGES[name];
    return (clamp(value, low, high) - low) / (high - low);
  });
}

export const normalizeUtci = value => (value - UTCI_TARGET_RANGE[0]) / (UTCI_TARGET_RANGE[1] - UTCI_TARGET_RANGE[0]);
export const denormalizeUtci = value => UTCI_TARGET_RANGE[0] + value * (UTCI_TARGET_RANGE[1] - UTCI_TARGET_RANGE[0]);

// The Celsius thresholds come from UTCI stress bands (18–26°C is the comfort zone).
// The point values and linear interpolation are an explicit product display policy, not a scientific percentage.
export function comfortScoreFromUtci(value) {
  if (!Number.isFinite(value)) throw new Error('Invalid UTCI value.');
  if (value <= COMFORT_SCORE_KNOTS[0][0]) return 0;
  for (let i = 1; i < COMFORT_SCORE_KNOTS.length; i += 1) {
    const [upper, upperScore] = COMFORT_SCORE_KNOTS[i];
    const [lower, lowerScore] = COMFORT_SCORE_KNOTS[i - 1];
    if (value <= upper) return lowerScore + (upperScore - lowerScore) * (value - lower) / (upper - lower);
  }
  return 0;
}
