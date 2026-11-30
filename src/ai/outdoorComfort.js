import { toNumber } from './preprocessing.js';

// Remaining deterministic rain/daily-temperature rules. PM is learned by the outdoor MLP.
// These are product limits, not a scientifically validated combined comfort index.
export function outdoorScoreLimits(env = {}) {
  const limits = [];
  const temp = toNumber(env?.temperature);
  const high = toNumber(env?.high) ?? temp;
  const low = toNumber(env?.low) ?? temp;
  if (env?.rain) limits.push({ reason: '강수', points: 60 });
  if ((high != null && high >= 31) || (low != null && low <= 0)) limits.push({ reason: '더위·추위', points: 60 });
  else if ((high != null && high >= 28) || (low != null && low <= 5)) limits.push({ reason: '더위·추위', points: 80 });
  return limits;
}

export function outdoorScore(mlpScore, env) {
  const limits = outdoorScoreLimits(env);
  return { score: Math.min(mlpScore, ...limits.map(limit => limit.points / 100)), limits };
}
