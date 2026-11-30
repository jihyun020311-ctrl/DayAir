// Type evidence is distinct from POP and the service's umbrella policy.
export const PRECIPITATION_STATES = ['none', 'rain', 'snow', 'mixed', 'unknown'];
export function summarizePrecipitation(codes) {
  const valid = codes.filter(n => Number.isInteger(n) && n >= 0 && n <= 4);
  const rain = valid.some(n => [1, 2, 4].includes(n));
  const snow = valid.some(n => [2, 3].includes(n));
  if (rain && snow) return 'mixed';
  if (rain) return 'rain';
  if (snow) return 'snow';
  return codes.length > 0 && valid.length === codes.length ? 'none' : 'unknown';
}
export function precipitationState(env) {
  if (PRECIPITATION_STATES.includes(env.precipitationForecast)) return env.precipitationForecast;
  // Compatibility for older explicit fixtures; never infer an event from POP/rain alone.
  if (env.weather === '비') return 'rain';
  if (env.weather === '눈') return 'snow';
  if (['맑음', '구름', '흐림'].includes(env.weather) && env.rain === false) return 'none';
  return 'unknown';
}
