// Immutable public-weather predictions. No account, schedule, note or secret is stored here.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { getLocation } from '../src/locations.js';
import { normalizeAirKorea } from '../src/ai/preprocessing.js';
import { toOutdoorFeatures } from '../src/ai/outdoorScale.js';
import { predictPreference } from '../src/ai/mlpModel.js';
import trained from '../src/ai/models/comfortModel.json' with { type: 'json' };
import thermalReference from '../src/ai/models/thermalModel.json' with { type: 'json' };
import { cleanWeeklyOutlook } from '../src/ai/airOutlook.js';
import { PRECIPITATION_STATES } from '../src/ai/precipitation.js';
import { weatherKey } from './schemaV2.mjs';
import midTrained from '../src/ai/models/midComfortModel.json' with { type: 'json' };
import { toMidFeatures } from '../src/ai/midFeatures.js';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const MODEL_VERSION = hash({ outdoor: trained, thermalReference, mid: midTrained });
export const POLICY_VERSION = hash(['prediction-input-v5', ...['comfortScale.js', 'outdoorScale.js', 'outdoorComfort.js', 'ratingPolicy.js', 'preprocessing.js', 'mlpModel.js', 'airOutlook.js', 'precipitation.js', 'midFeatures.js'].map(file =>
  fs.readFileSync(new URL('../src/ai/' + file, import.meta.url), 'utf8'))]);
const dateValid = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && Number.isFinite(Date.parse(value + 'T00:00:00Z'))
  && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
const isoTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;

export function predictionInputs(day) {
  if (!day || day.weatherAvailable === false || day.sample === true) return null;
  const mid = day.forecastType === 'mid';
  const limits = { temperature: [-50, 60], humidity: [0, 100], windSpeed: [0, 100], low: [-50, 60], high: [-50, 60], precipProb: [0, 100], pm10: [0, 5000], pm25: [0, 5000] };
  const input = {};
  for (const [name, [min, max]] of Object.entries(limits)) {
    const n = day[name];
    if (n == null && (mid || !['temperature', 'humidity', 'windSpeed'].includes(name))) { input[name] = null; continue; }
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) return null;
    input[name] = Object.is(n, -0) ? 0 : n;
  }
  if (input.low != null && input.high != null && input.low > input.high) return null;
  if (typeof day.rain !== 'boolean') return null;
  input.rain = day.rain;
  if (mid) {
    input.forecastType = 'mid';
    try { toMidFeatures(input); } catch { return null; }
  }
  if (day.precipitationForecast != null) {
    if (!PRECIPITATION_STATES.includes(day.precipitationForecast)) return null;
    input.precipitationForecast = day.precipitationForecast;
  }
  input.weather = ['맑음', '구름', '흐림', '비', '눈'].includes(day.weather) ? day.weather : '정보 없음';
  const airForecast = {};
  for (const key of ['pm10', 'pm25']) {
    const f = day.airForecast?.[key];
    const issuedAt = isoTime(f?.issuedAt);
    if (issuedAt && ['좋음', '보통', '나쁨', '매우나쁨'].includes(f.grade)) airForecast[key] = { grade: f.grade, issuedAt, source: 'airkorea-forecast' };
  }
  const weekly = cleanWeeklyOutlook(day.airForecast?.weekly);
  if (weekly) airForecast.weekly = weekly;
  if (Object.keys(airForecast).length) input.airForecast = airForecast;
  const air = normalizeAirKorea(input).air;
  input.air = air ?? '정보 없음'; input.airKnown = air != null;
  return input;
}

function validResult(result) {
  return result && ['score', 'thermalScore'].every(key => Number.isFinite(result[key]) && result[key] >= 0 && result[key] <= 1)
    && Number.isFinite(result.utciC) && Number.isInteger(result.index) && result.index >= 1 && result.index <= 5
    && typeof result.label === 'string' && Array.isArray(result.limits);
}

export function createPredictionStore(db, { now = () => new Date(), predict = predictPreference,
  modelVersion = MODEL_VERSION, policyVersion = POLICY_VERSION } = {}) {
  const find = db.prepare(`SELECT p.prediction_id AS id,w.location_id,w.day AS target_date,w.forecast_issued_at,
    p.model_version,p.policy_version,w.input_hash,w.inputs_json,p.features_json,w.source_json,p.result_json,p.predicted_at AS created_at
    FROM mlp_prediction p JOIN weather_data w ON w.weather_id=p.weather_id WHERE p.prediction_id=?`);
  const insert = db.prepare(`INSERT INTO mlp_prediction
    (prediction_id,weather_id,comfort_score,model_name,model_version,policy_version,features_json,result_json,predicted_at)
    VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`);
  const saveDay = db.prepare('INSERT INTO day(day) VALUES (?) ON CONFLICT DO NOTHING');
  const insertWeather = db.prepare(`INSERT INTO weather_data
    (weather_id,location_id,day,forecast_issued_at,input_hash,temperature,humidity,precip_probability,wind_speed,weather_type,
     low_temperature,high_temperature,pm10,pm25,inputs_json,source_json,received_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`);
  function get(id) {
    if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) return null;
    const row = find.get(id);
    if (!row) return null;
    const result = JSON.parse(row.result_json);
    if (!validResult(result)) throw new Error('INVALID_STORED_PREDICTION');
    return { id: row.id, status: 'ready', locationId: row.location_id, date: row.target_date, forecastIssuedAt: row.forecast_issued_at,
      modelVersion: row.model_version, policyVersion: row.policy_version, inputHash: row.input_hash,
      inputs: JSON.parse(row.inputs_json), features: JSON.parse(row.features_json), source: JSON.parse(row.source_json),
      result, createdAt: new Date(row.created_at).toISOString() };
  }
  function evaluate({ locationId, date, forecastIssuedAt, day }) {
    const location = getLocation(locationId);
    const unavailable = { status: 'insufficient-data', locationId, date, forecastIssuedAt: forecastIssuedAt || null, result: null };
    const issuePattern = day?.forecastType === 'mid' ? /^\d{8} (06|18)00$/ : /^\d{8} (02|05|08|11|14|17|20|23)00$/;
    if (!location || !dateValid(date) || !issuePattern.test(forecastIssuedAt || '')) return unavailable;
    const issuedDate = forecastIssuedAt.slice(0, 4) + '-' + forecastIssuedAt.slice(4, 6) + '-' + forecastIssuedAt.slice(6, 8);
    if (!dateValid(issuedDate) || date < issuedDate) return unavailable;
    const input = predictionInputs(day);
    if (!input) return unavailable;
    const measuredAt = isoTime(day.airMeasuredAt);
    if ((input.pm10 != null || input.pm25 != null) && (!measuredAt || new Date(Date.parse(measuredAt) + 9 * 3600000).toISOString().slice(0, 10) !== date)) return unavailable;
    const source = { grid: [location.nx, location.ny], airStation: location.airStation, airRegion: location.airRegion,
      airMeasuredAt: measuredAt, forecastType: day.forecastType === 'mid' ? 'mid' : 'short' };
    const inputHash = hash({ input, source });
    const id = hash({ locationId, date, forecastIssuedAt, modelVersion, policyVersion, inputHash });
    const existing = get(id);
    if (existing) return existing;
    const result = predict(input);
    if (!validResult(result)) throw new Error('INVALID_MODEL_RESULT');
    const features = input.forecastType === 'mid' ? toMidFeatures(input) : toOutdoorFeatures(input);
    const weatherId=weatherKey(locationId,date,forecastIssuedAt,inputHash); const at=now().getTime();
    db.exec('BEGIN IMMEDIATE');
    try {
      saveDay.run(date);
      insertWeather.run(weatherId,locationId,date,forecastIssuedAt,inputHash,input.temperature,input.humidity,input.precipProb,input.windSpeed,input.weather,
        input.low,input.high,input.pm10,input.pm25,JSON.stringify(input),JSON.stringify(source),at);
      insert.run(id,weatherId,result.score*100,input.forecastType === 'mid' ? 'DayAir mid-range MLP' : 'DayAir outdoor MLP',modelVersion,policyVersion,JSON.stringify(features),JSON.stringify(result),at);
      db.exec('COMMIT');
    } catch(error) {db.exec('ROLLBACK');throw error;}
    return get(id);
  }
  return { db, get, evaluate };
}
