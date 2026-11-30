import { localAnswer } from './localAnswer.js';

export function fallbackAnswer({
  question,
  when,
  env,
  entries = [],
  preference
}) {
  const preparations = (env.tips || [])
    .filter(item => typeof item === 'string')
    .map(item => item.trim())
    .filter(Boolean)
    .slice(0, 3);

  return {
    summary: localAnswer({
      question,
      when,
      env,
      entries,
      preference
    }).slice(0, 240),

    reasons: [
      ...(Number.isFinite(preference?.score)
        ? [`외출 쾌적도 ${Math.round(preference.score * 100)}점`]
        : []),
      `강수 ${env.rain ? '있음' : '없음'} · 미세먼지 ${
        env.airText ??
        (env.airKnown === false
          ? '정보 없음'
          : env.air || '정보 없음')
      }`
    ],

    advice: preparations.map(
      item => `${item}을 준비하세요.`
    )
  };
}