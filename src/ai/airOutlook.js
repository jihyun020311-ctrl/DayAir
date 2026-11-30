// Weekly exceedance probability is presentation/context, never a concentration or daily grade.
export function cleanWeeklyOutlook(value) {
  if (!value || !['높음', '낮음'].includes(value.risk) || !/^\d{4}-\d{2}-\d{2}$/.test(value.publishedDate || '')) return null;
  const at = Date.parse(value.publishedDate + 'T00:00:00Z');
  if (!Number.isFinite(at) || new Date(at).toISOString().slice(0, 10) !== value.publishedDate) return null;
  return { risk: value.risk, publishedDate: value.publishedDate, source: 'airkorea-weekly' };
}

export function airDisplayText(env = {}) {
  if (env.airKnown !== false && env.air && env.air !== '정보 없음') return env.air;
  const outlook = cleanWeeklyOutlook(env.airForecast?.weekly);
  return outlook ? `고농도 가능성 ${outlook.risk}` : '정보 없음';
}
