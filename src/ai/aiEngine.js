import { preferenceForEnvironment } from './mlpModel.js';
import { fallbackAnswer } from './fallbackAnswer.js';
import { isStructuredAnswer, answerText } from './answerSchema.js';
import { FORECAST_END, formatDate, inForecast, hasWeatherData, keyOf } from '../data.js';
import { entryContext } from './entryContext.js';

export const MAX_QUESTION_LENGTH = 300;
const supported = /날씨|기온|온도|비|우산|공기|미세|먼지|마스크|옷|입|준비물|챙|일정|메모|스케줄|캘린더|오늘|내일|쾌적|외출|습도|바람/;

/** Validate -> local server -> Gemma constrained JSON -> structured rendering. */
export async function answerQuestion({ question, date, env, entries = [] } = {}, { fetchImpl = globalThis.fetch } = {}) {
  const value = String(question ?? '').trim();
  const when = formatDate(date);
  if (!value) return { text: '질문을 입력해 주세요.', preference: null, source: 'validation' };
  if (value.length > MAX_QUESTION_LENGTH) return { text: `질문은 ${MAX_QUESTION_LENGTH}자 이내로 입력해 주세요.`, preference: null, source: 'validation' };
  if (!inForecast(date)) return { text: `${when}은 아직 예보가 없어요. ${formatDate(FORECAST_END)} 이후의 날씨는 날짜가 가까워지면 다시 확인해 주세요.`, preference: null, source: 'forecast-validation' };
  if (!hasWeatherData(date)) return { text: `${when}의 날씨 기록이 없어서 답변하기 어려워요. 다른 날짜를 선택해 주세요.`, preference: null, source: 'forecast-validation' };
  if (!supported.test(value)) return { text: '저는 DayAir의 날씨, 미세먼지, 일정, 준비물, 옷차림과 외출 관련 질문을 도와드릴 수 있어요.', preference: null, source: 'invalid-question' };

  const preference = preferenceForEnvironment(env);
  if (!preference) return { text: `${when}의 예측 정보가 부족해요. 예보가 갱신된 뒤 다시 확인해 주세요.`, preference: null, source: 'forecast-validation' };
  const contextEntries = entryContext(entries, keyOf(date));
  const predictionRef = env?.sample === false ? { locationId: env.locationId, predictionId: env.prediction.id } : {};
  try {
    const response = await fetchImpl('/api/ai/answer', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin', signal: AbortSignal.timeout(610000), body: JSON.stringify({ question: value, date: keyOf(date), env, entries: contextEntries, ...predictionRef }) });
    if (!response.ok) throw new Error('ai-unavailable');
    const result = await response.json();
    if (predictionRef.predictionId && result.predictionId !== predictionRef.predictionId) throw new Error('prediction-mismatch');
    if (!isStructuredAnswer(result.answer) || !['gemma', 'rule-based'].includes(result.source)
      || !Number.isFinite(result.preference?.score) || result.preference.score < 0 || result.preference.score > 1) throw new Error('invalid-answer');
    if (predictionRef.predictionId && ['score', 'mlpScore', 'thermalScore', 'utciC', 'index', 'label', 'displayLabel']
      .some(key => result.preference[key] !== preference[key])) throw new Error('prediction-result-mismatch');
    return { ...result, preference: predictionRef.predictionId ? preference : result.preference, text: answerText(result.answer) };
  } catch {
    const answer = fallbackAnswer({ question: value, when, env, entries: contextEntries, preference });
    return { answer, text: answerText(answer), preference, source: 'rule-based', fallbackReason: 'api-unavailable' };
  }
}
