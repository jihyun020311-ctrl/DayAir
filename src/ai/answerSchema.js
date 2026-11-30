// Shared, deliberately small output contract for a 4-bit local model.
export const ANSWER_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['summary', 'reasons', 'advice'],
  properties: {
    summary: { type: 'string', minLength: 1, maxLength: 240 },
    reasons: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'string', minLength: 1, maxLength: 120 } },
    advice: { type: 'array', maxItems: 3, items: { type: 'string', minLength: 1, maxLength: 120 } },
  },
};

export function isStructuredAnswer(value) {
  const text = (v, max) => typeof v === 'string' && v.trim().length > 0 && [...v].length <= max;
  return value != null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === 3 && text(value.summary, 240)
    && Array.isArray(value.reasons) && value.reasons.length >= 1 && value.reasons.length <= 3 && value.reasons.every(v => text(v, 120))
    && Array.isArray(value.advice) && value.advice.length <= 3 && value.advice.every(v => text(v, 120));
}

export const answerText = answer => [answer.summary, ...answer.reasons, ...answer.advice].join('\n');
