import Ajv from 'ajv';
import fs from 'node:fs';
import { ANSWER_SCHEMA, isStructuredAnswer, answerText } from '../src/ai/answerSchema.js';
import { fallbackAnswer } from '../src/ai/fallbackAnswer.js';
import { predictPreference } from '../src/ai/mlpModel.js';
import { normalizeAirKorea } from '../src/ai/preprocessing.js';
import { entryContext } from '../src/ai/entryContext.js';
import { openDb } from './db.mjs';
import { createPredictionStore } from './predictionStore.mjs';
import { cleanWeeklyOutlook, airDisplayText } from '../src/ai/airOutlook.js';
import { applyServicePolicy } from '../src/ai/ratingPolicy.js';
import { GEMMA_PROMPT_VERSION, GEMMA_SYSTEM } from '../src/ai/gemmaPrompt.js';
import { gemmaFacts } from '../src/ai/gemmaContext.js';
import { PRECIPITATION_STATES } from '../src/ai/precipitation.js';
export { GEMMA_PROMPT_VERSION, GEMMA_SYSTEM };

const validate = new Ajv({ strict: true }).compile(ANSWER_SCHEMA);
const send = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

export function gemmaConfig(env = process.env, settings = {}) {
  const endpoint = env.GEMMA_BASE_URL || settings.baseUrl;
  if (!endpoint) return null;
  const base = new URL(endpoint);
  const loopback = ['127.0.0.1', '[::1]'].includes(base.hostname);
  if (!(base.protocol === 'https:' || (base.protocol === 'http:' && loopback)) || base.username || base.password || base.search || base.hash
    || !/^\/v1\/?$/.test(base.pathname)) throw new Error('GEMMA_HTTPS_ENDPOINT_REQUIRED');
  base.pathname = '/v1/';
  const apiKey = env.GEMMA_API_KEY || settings.apiKey;
  if (typeof apiKey !== 'string' || !apiKey.trim() || /[\r\n]/.test(apiKey)) throw new Error('GEMMA_RUNTIME_TOKEN_REQUIRED');
  const requestedTimeout = Number(env.GEMMA_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(requestedTimeout) && requestedTimeout >= 10000
    ? Math.min(600000, Math.round(requestedTimeout)) : 90000;
  return { base, model: env.GEMMA_MODEL || settings.model || 'dayair-gemma-4-e4b-q4', apiKey, timeoutMs };
}

function runtimeSettings() {
  try { return JSON.parse(fs.readFileSync(new URL('../gemma.runtime.json', import.meta.url), 'utf8')); }
  catch { return {}; }
}

async function readBody(req) {
  let size = 0; const chunks = [];
  for await (const chunk of req) { size += chunk.length; if (size <= 16384) chunks.push(chunk); }
  if (size > 16384) throw new Error('BODY_TOO_LARGE');
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function normalizeContext(body, { preference } = {}) {
  if (!body || typeof body.question !== 'string' || !body.question.trim() || body.question.length > 300
    || !/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') || !body.env || typeof body.env !== 'object') throw new Error('INVALID_CONTEXT');
  const raw = body.env;
  const number = (name, min, max) => {
    const value = raw[name];
    if (value == null) return null;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error('INVALID_CONTEXT');
    return value;
  };
  const temperature = number('temperature', -50, 60);
  if (temperature == null && !(raw.forecastType === 'mid' && preference?.modelKind === 'mid')) throw new Error('INVALID_CONTEXT');
  if (raw.rain != null && typeof raw.rain !== 'boolean') throw new Error('INVALID_CONTEXT');
  const env = { temperature, humidity: number('humidity', 0, 100), windSpeed: number('windSpeed', 0, 100),
    low: number('low', -50, 60), high: number('high', -50, 60), precipProb: number('precipProb', 0, 100),
    pm10: number('pm10', 0, 5000), pm25: number('pm25', 0, 5000),
    rain: raw.rain === true, weather: ['맑음', '구름', '흐림', '비', '눈'].includes(raw.weather) ? raw.weather : '정보 없음', sample: raw.sample === true };
  if (raw.forecastType === 'mid') env.forecastType = 'mid';
  if (raw.precipitationForecast != null) {
    if (!PRECIPITATION_STATES.includes(raw.precipitationForecast)) throw new Error('INVALID_CONTEXT');
    env.precipitationForecast = raw.precipitationForecast;
  } else if (typeof raw.rain !== 'boolean') {
    env.precipitationForecast = env.weather === '비' ? 'rain' : env.weather === '눈' ? 'snow' : 'unknown';
    env.rain = ['rain', 'snow'].includes(env.precipitationForecast);
  }
  if (raw.airForecast && typeof raw.airForecast === 'object') {
    const forecast = {};
    for (const key of ['pm10', 'pm25']) {
      const item = raw.airForecast[key];
      if (item && ['좋음', '보통', '나쁨', '매우나쁨'].includes(item.grade) && typeof item.issuedAt === 'string' && Number.isFinite(Date.parse(item.issuedAt))) {
        forecast[key] = { grade: item.grade, issuedAt: new Date(item.issuedAt).toISOString(), source: 'airkorea-forecast' };
      }
    }
    const weekly = cleanWeeklyOutlook(raw.airForecast.weekly);
    if (weekly) forecast.weekly = weekly;
    if (Object.keys(forecast).length) env.airForecast = forecast;
  }
  const air = normalizeAirKorea(env).air;
  env.air = air ?? '정보 없음'; env.airKnown = air != null;
  if (env.airForecast?.weekly) env.airText = airDisplayText(env);
  env.checklist = [{ label: '우산', needed: env.rain }, { label: '겉옷', needed: (env.low ?? temperature) <= 15 }, { label: '마스크', needed: env.airKnown && air !== '좋음' }];
  env.tips = env.checklist.filter(item => item.needed).map(item => item.label);
  const entries = entryContext(body.entries, body.date);
  const date = new Date(body.date + 'T12:00:00+09:00');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== body.date) throw new Error('INVALID_CONTEXT');
  const when = `${Number(body.date.slice(5, 7))}월 ${Number(body.date.slice(8))}일`;
  return { question: body.question.trim(), date: body.date, when, env, entries, preference: preference ?? predictPreference(env) };
}

export function buildGemmaRequest(context, model = 'dayair-gemma-4-e4b-q4') {
  const facts = gemmaFacts(context);
  return { model, messages: [{ role: 'system', content: GEMMA_SYSTEM }, { role: 'user', content: JSON.stringify(facts, null, 2) }],
    temperature: 0, max_tokens: 1024, stream: false, reasoning_effort: 'none', chat_template_kwargs: { enable_thinking: false },
    response_format: { type: 'json_schema', json_schema: { name: 'dayair_answer', strict: true, schema: ANSWER_SCHEMA } } };
}

export function createGemmaHandler({ env = process.env, fetchImpl = globalThis.fetch, settings = runtimeSettings, predictions } = {}) {
  // Lazy for legacy/offline contexts: tests without references never open the application database.
  const predictionStore = () => predictions ??= createPredictionStore(openDb(env.DATABASE_PATH || 'data/dayair.db'));
  // Read configuration inside the server only; missing configuration never starts or probes a local model.
  const config = () => { try { return gemmaConfig(env, typeof settings === 'function' ? settings() : settings); } catch { return null; } };
  let busy = false;
  async function ready(cfg) {
    if (!cfg) return false;
    try {
      const response = await fetchImpl(new URL('models', cfg.base), { signal: AbortSignal.timeout(2000), redirect: 'error', headers: { Authorization: 'Bearer ' + cfg.apiKey } });
      const data = response.ok ? await response.json() : null;
      return Boolean(data?.data?.some(model => model.id === cfg.model));
    } catch { return false; }
  }
  return async (req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/status' || pathname === '/api/ai/status') {
      if (req.method !== 'GET') return send(res, 405, { error: 'method-not-allowed' });
      const cfg = config();
      return send(res, 200, { configured: Boolean(cfg), connected: await ready(cfg), model: 'Gemma 4 E4B · 4-bit', structured: true });
    }
    if (!['/', '/answer', '/api/ai/answer'].includes(pathname)) return send(res, 404, { error: 'not-found' });
    if (req.method !== 'POST') return send(res, 405, { error: 'method-not-allowed' });
    if (!(req.headers['content-type'] || '').startsWith('application/json')) return send(res, 415, { error: 'json-required' });
    let context;
    try {
      const body = await readBody(req);
      if (body.predictionId != null || body.locationId != null) {
        const stored = predictionStore().get(body.predictionId);
        if (!stored || stored.locationId !== body.locationId || stored.date !== body.date) throw new Error('INVALID_CONTEXT');
        // Browser display rounding and client-supplied weather/scores cannot alter a persisted result.
        context = normalizeContext({ ...body, env: stored.inputs }, { preference: applyServicePolicy(stored.result, stored.inputs) });
        context.predictionId = stored.id;
      } else context = normalizeContext(body);
    } catch (error) { return send(res, error.message === 'BODY_TOO_LARGE' ? 413 : 400, { error: 'invalid-context' }); }
    const reply = (answer, source, fallbackReason = null) => send(res, 200, { answer, text: answerText(answer), preference: context.preference,
      checklist: context.env.checklist, source, fallbackReason, model: source === 'gemma' ? 'Gemma 4 E4B · 4-bit' : null,
      ...(context.predictionId ? { predictionId: context.predictionId } : {}) });
    const cfg = config();
    if (!cfg) return reply(fallbackAnswer(context), 'rule-based', 'not-configured');
    if (busy) return reply(fallbackAnswer(context), 'rule-based', 'busy');
    busy = true;
    try {
      const response = await fetchImpl(new URL('chat/completions', cfg.base), { method: 'POST', redirect: 'error',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.apiKey }, signal: AbortSignal.timeout(cfg.timeoutMs),
        body: JSON.stringify(buildGemmaRequest(context, cfg.model)) });
      if (!response.ok) throw new Error('runtime-unavailable');
      const data = await response.json();
      const choice = data?.choices?.[0];
      if (choice?.finish_reason !== 'stop' || typeof choice.message?.content !== 'string' || choice.message.content.length > 4096) throw new Error('incomplete-output');
      let answer;
      try { answer = JSON.parse(choice.message.content); } catch { throw new Error('invalid-output'); }
      if (!validate(answer) || !isStructuredAnswer(answer)) throw new Error('invalid-output');
      return reply(answer, 'gemma');
    } catch (error) {
      const reason = error.name === 'TimeoutError' ? 'timeout' : ['invalid-output', 'incomplete-output'].includes(error.message) ? error.message : 'runtime-unavailable';
      return reply(fallbackAnswer(context), 'rule-based', reason);
    } finally { busy = false; }
  };
}
