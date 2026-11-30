import { MLP } from './mlp.js';
import { COMFORT_FEATURE_NAMES, toComfortFeatures, denormalizeUtci, comfortScoreFromUtci } from './comfortScale.js';
import { scoreToRating, applyServicePolicy } from './ratingPolicy.js';
import { outdoorScore } from './outdoorComfort.js';
import trained from './models/comfortModel.json' with { type: 'json' };
import thermalReference from './models/thermalModel.json' with { type: 'json' };
import { OUTDOOR_FEATURE_NAMES, toOutdoorFeatures, particulateInputs, airComfortScore } from './outdoorScale.js';
import midTrained from './models/midComfortModel.json' with { type: 'json' };
import { MID_FEATURE_NAMES, toMidFeatures } from './midFeatures.js';

let model = null;
let thermalModel = null;
let midModel = null;

function ensureModel() {
  if (!model) {
    if (trained.version !== 3 || trained.target?.name !== 'outdoorComfort' || trained.features.join(',') !== OUTDOOR_FEATURE_NAMES.join(',')) throw new Error('Unsupported comfort model features.');
    model = MLP.fromJSON(trained.model);
  }
  return model;
}

export function predictThermalComfort(env) {
  if (!thermalModel) {
    if (thermalReference.features.join(',') !== COMFORT_FEATURE_NAMES.join(',')) throw new Error('Unsupported thermal reference.');
    thermalModel = MLP.fromJSON(thermalReference.model);
  }
  const utciC = denormalizeUtci(thermalModel.predict(toComfortFeatures(env))[0]);
  const score = comfortScoreFromUtci(utciC) / 100;
  return { score, utciC, ...scoreToRating(score) };
}
export function predictPreference(env) {
  if (env?.forecastType === 'mid') {
    if (!midModel) {
      if (midTrained.version !== 1 || midTrained.target?.name !== 'midThermalComfort'
        || midTrained.features.join(',') !== MID_FEATURE_NAMES.join(',')) throw new Error('Unsupported mid-range model features.');
      midModel = MLP.fromJSON(midTrained.model);
    }
    const [thermalScore, utci] = midModel.predict(toMidFeatures(env));
    const mlpScore = thermalScore * (airComfortScore(env) ?? 100) / 100;
    const { score, limits } = outdoorScore(mlpScore, env);
    return applyServicePolicy({ score, mlpScore, thermalScore, utciC: denormalizeUtci(utci),
      airInputs: particulateInputs(env), limits, modelKind: 'mid' }, env);
  }
  const thermal = predictThermalComfort(env);
  const mlpScore = ensureModel().predict(toOutdoorFeatures(env))[0];
  const { score, limits } = outdoorScore(mlpScore, env);
  return applyServicePolicy({ score, mlpScore, thermalScore: thermal.score, utciC: thermal.utciC, airInputs: particulateInputs(env), limits }, env);
}
// Live views consume the server's persisted result; local computation is only for demo/offline callers.
export function preferenceForEnvironment(env) {
  if (env?.sample !== false) return predictPreference(env);
  const p = env?.prediction;
  if (p?.status !== 'ready' || !p.result || p.locationId !== env.locationId || p.date !== env.targetDate
    || p.forecastIssuedAt !== env.forecastIssuedAt || !/^[a-f0-9]{64}$/.test(p.id || '')
    || !Number.isFinite(p.result.score) || p.result.score < 0 || p.result.score > 1) return null;
  return applyServicePolicy(p.result, p.inputs || env);
}
export function getModelMetrics() { return trained.metrics; }
export function resetModel() { model = null; thermalModel = null; midModel = null; }
