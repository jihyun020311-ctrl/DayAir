import { precipitationState } from './precipitation.js';
const known = value => Number.isFinite(value) ? value : '미확인';
const TYPES = { none: '비·눈 예보 없음', rain: '비 예보', snow: '눈 예보', mixed: '비·눈 예보', unknown: '미확인' };
const COVERAGE = { complete: '전부 반영', partial: '일부 반영', none: '미반영' };
const SOURCE = { concentration: '측정 농도', 'forecast-grade': '일별 예보 등급', grade: '제공된 등급', missing: '미확인' };
function measured(value, thresholds) {
  return { 농도_ug_m3: known(value), 등급: Number.isFinite(value)
    ? ['좋음', '보통', '나쁨', '매우나쁨'][thresholds.filter(t => value > t).length] : '미확인' };
}
// Presentation only. Never generates answers, changes scores or guesses preparation completion.
export function gemmaFacts(context) {
  const w = context.env, p = context.preference, air = w.airForecast ?? {}, assessment = p.assessment ?? {};
  const recommend = [], noRecommendation = [], unknown = [];
  for (const item of w.checklist) {
    const incompleteAir = item.label === '마스크' && !item.needed
      && (w.pm10 == null && !air.pm10 || w.pm25 == null && !air.pm25);
    const incompleteRain = item.label === '우산' && !item.needed && precipitationState(w) === 'unknown';
    (item.needed ? recommend : incompleteAir || incompleteRain ? unknown : noRecommendation).push(item.label);
  }
  const forecast = key => air[key] ? { 등급: air[key].grade, 발표시각: air[key].issuedAt } : { 등급: '미확인', 발표시각: '미확인' };
  const schedules = context.entries.filter(e => e.type !== '메모')
    .map(e => ({ 시작시각: e.time || '시간 미정', 내용: e.text, 중요표시: e.important ? '중요' : '일반' }))
    .sort((a, b) => (a.시작시각 === '시간 미정' ? '99:99' : a.시작시각).localeCompare(b.시작시각 === '시간 미정' ? '99:99' : b.시작시각));
  return {
    질문: context.question, 선택날짜: context.date,
    일별날씨: { 자료구분: w.sample ? '샘플 예보' : w.forecastType === 'mid' ? '기상청 중기예보' : '제공된 예보',
      하늘상태: ['맑음', '구름', '흐림'].includes(w.weather) ? w.weather : '미확인',
      기온_도: { 대표: known(w.temperature), 최저: known(w.low), 최고: known(w.high) },
      습도_퍼센트: known(w.humidity), 풍속_m_s: known(w.windSpeed),
      강수: { 일최대확률_퍼센트: known(w.precipProb), 형태예보: TYPES[precipitationState(w)], 시간대별정보: '미제공' } },
    공기: { 측정: { 미세먼지: measured(w.pm10, [30, 80, 150]), 초미세먼지: measured(w.pm25, [15, 35, 75]) },
      일별예보: { 미세먼지: forecast('pm10'), 초미세먼지: forecast('pm25') },
      주간전망: air.weekly ? { 고농도가능성: air.weekly.risk, 발표일: air.weekly.publishedDate } : '미제공' },
    외출평가: { 점수: Math.round(p.score * 100), 등급: p.label, 미세먼지반영: COVERAGE[assessment.airCoverage] ?? '미확인',
      반영자료: { 미세먼지: SOURCE[assessment.pm10Source] ?? '미확인', 초미세먼지: SOURCE[assessment.pm25Source] ?? '미확인' },
      점수상한: p.limits.map(item => ({ 조건: item.reason, 상한_점: item.points })) },
    온열참고: { 점수: Math.round(p.thermalScore * 100), 체감지수_도: Math.round(p.utciC * 10) / 10 },
    준비물: { 추천: recommend, 기본추천대상아님: noRecommendation, 추가확인필요: unknown },
    일정: schedules, 메모: context.entries.filter(e => e.type === '메모').map(e => e.text),
  };
}
