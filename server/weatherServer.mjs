// Public-data credentials remain server-side. Never log upstream URLs, errors or response bodies.
import { resolveWeatherLocation } from './regionWeatherResolver.mjs';
import { createMidWeatherLoader } from './midWeather.mjs';
import { toNumber } from '../src/ai/preprocessing.js';
import { summarizePrecipitation } from '../src/ai/precipitation.js';
import { DEFAULT_LOCATION_ID, getLocation } from '../src/locations.js';
import { openDb } from './db.mjs';
import { createWeatherStore } from './weatherStore.mjs';
import { createAirForecastLoader, regionalAirForecasts } from './airForecast.mjs';
import { createPredictionStore } from './predictionStore.mjs';

const KMA_BASE = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0';
const AIR_BASE = 'https://apis.data.go.kr/B552584/ArpltnInforInqireSvc';
const round = value => value == null ? null : Math.round(value * 10) / 10;
const numbers = values => values.filter(Number.isFinite);
const mean = values => { const n = numbers(values); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null; };
const kstDate = date => new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 10);

export function getWeatherConfig(env = process.env) {
  return { key: env.DATA_GO_KR_SERVICE_KEY, kmaBase: env.KMA_BASE_URL || KMA_BASE,
    airBase: env.AIRKOREA_BASE_URL || AIR_BASE,
    ttlMs: (Number(env.WEATHER_CACHE_MIN) || 30) * 60000,
    timeoutMs: Number(env.WEATHER_TIMEOUT_MS) || 20000 };
}

export function forecastBase(now = new Date()) {
  // Select a published KST slot with a 30-minute margin, including midnight rollover.
  const kst = new Date(now.getTime() + 9 * 3600000 - 30 * 60000);
  let hour = [23, 20, 17, 14, 11, 8, 5, 2].find(h => h <= kst.getUTCHours());
  if (hour == null) { kst.setUTCDate(kst.getUTCDate() - 1); hour = 23; }
  return { base_date: kst.toISOString().slice(0, 10).replaceAll('-', ''), base_time: String(hour).padStart(2, '0') + '00' };
}

export function latestAirMeasurement(items, now = new Date(), station = '인계동') {
  const rows = items.map(row => {
    const match = /^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2})$/.exec(row.dataTime || '');
    if (!match || Number(match[2]) > 24 || Number(match[3]) > 59 || (match[2] === '24' && match[3] !== '00')) return null;
    const at = new Date(match[1] + 'T00:00:00+09:00').getTime() + (Number(match[2]) * 60 + Number(match[3])) * 60000;
    return Number.isFinite(at) && at <= now.getTime() + 15 * 60000 ? { row, at } : null;
  }).filter(Boolean).sort((a, b) => b.at - a.at);
  if (!rows.length) return null;
  const { row, at } = rows[0];
  const valid = name => { const n = toNumber(row[name + 'Value']); return !row[name + 'Flag'] && n != null && n >= 0 ? n : null; };
  const fresh = now.getTime() - at <= 6 * 3600000;
  return { measuredAt: new Date(at).toISOString(), dataTime: row.dataTime, station,
    pm10: fresh ? valid('pm10') : null, pm25: fresh ? valid('pm25') : null, fresh };
}

export function summarizeWeather(items, air = null, now = new Date()) {
  const groups = new Map();
  // Newer issue rows follow earlier rows and replace matching target/category values.
  for (const item of items) {
    if (!/^\d{8}$/.test(item.fcstDate || '') || !/^\d{4}$/.test(item.fcstTime || '')) continue;
    const date = item.fcstDate.slice(0, 4) + '-' + item.fcstDate.slice(4, 6) + '-' + item.fcstDate.slice(6, 8);
    if (date < kstDate(now)) continue;
    if (!groups.has(date)) groups.set(date, new Map());
    const hours = groups.get(date);
    if (!hours.has(item.fcstTime)) hours.set(item.fcstTime, {});
    const value = String(item.fcstValue ?? '').trim();
    hours.get(item.fcstTime)[item.category] = /^-?\d+(\.\d+)?$/.test(value) ? toNumber(value) : null;
  }
  const days = {};
  for (const [date, hours] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const rows = [...hours].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
    const temps = numbers(rows.map(r => r.TMP));
    if (!temps.length) continue;
    const slots = [...hours].filter(([, row]) => Number.isFinite(row.TMP)).map(([time]) => time).sort();
    // A midnight-only tail does not provide a future day's outdoor forecast.
    // Later KMA dates may use 3-hour intervals, so coverage matters more than row count.
    if (date !== kstDate(now) && (slots[0] > '0900' || slots.at(-1) < '1800')) continue;
    const probs = numbers(rows.map(r => r.POP));
    const precipProb = probs.length ? Math.max(...probs) : null;
    const pty = rows.map(r => r.PTY);
    const snow = pty.includes(3);
    const precipitation = pty.some(n => n >= 1 && n <= 4);
    const sky = hours.get('1200')?.SKY ?? rows.find(r => r.SKY != null)?.SKY;
    const weather = precipitation ? (snow ? '눈' : '비') : sky === 1 ? '맑음' : sky === 4 ? '흐림' : sky === 3 ? '구름' : '정보 없음';
    const lows = numbers(rows.map(r => r.TMN)); const highs = numbers(rows.map(r => r.TMX));
    const hasAir = date === kstDate(now) && air && kstDate(new Date(air.measuredAt)) === date;
    days[date] = { temperature: round(mean(temps)), low: round(lows.length ? Math.min(...lows) : Math.min(...temps)),
      high: round(highs.length ? Math.max(...highs) : Math.max(...temps)), humidity: round(mean(rows.map(r => r.REH))),
      windSpeed: round(mean(rows.map(r => r.WSD))), precipProb, weather, rain: precipitation || (precipProb ?? 0) >= 70,
      precipitationForecast: summarizePrecipitation(pty),
      pm10: hasAir ? air.pm10 : null, pm25: hasAir ? air.pm25 : null,
      airMeasuredAt: hasAir ? air.measuredAt : null, forecastHours: temps.length };
  }
  return days;
}

async function getPublicData(base, operation, params, cfg, fetchImpl, allowEmpty = false) {
  if (!cfg.key?.trim()) throw new Error('MISSING_SERVICE_KEY');
  const url = new URL(base.replace(/\/$/, '') + '/' + operation);
  if (url.protocol !== 'https:' || url.hostname !== 'apis.data.go.kr' || url.port || url.username || url.password || url.search || url.hash) throw new Error('INVALID_API_BASE_URL');
  url.search = new URLSearchParams({ ...params, serviceKey: cfg.key });
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(cfg.timeoutMs), redirect: 'error', headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('PUBLIC_DATA_HTTP_ERROR');
  const data = await response.json();
  if (!['00', '0'].includes(String(data?.response?.header?.resultCode))) throw new Error('PUBLIC_DATA_API_ERROR');
  const body = data.response.body;
  const raw = body?.items?.item ?? body?.items;
  const items = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : [];
  if (!items.length && !allowEmpty) throw new Error('PUBLIC_DATA_EMPTY');
  return { items, total: Number(body.totalCount) || items.length };
}

export function createWeatherHandler({ env = process.env, fetchImpl = globalThis.fetch, now = () => new Date(),
  store = createWeatherStore(openDb(env.DATABASE_PATH || 'data/dayair.db')), airForecasts = true,
  predictions = createPredictionStore(store.db, { now }) } = {}) {
  const cfg = getWeatherConfig(env);
  const states = new Map();
  // AirKorea's bulletin regions differ from administrative province names.
  const airRegionByProvince = {
    '서울특별시':'서울', '부산광역시':'부산', '대구광역시':'대구',
    '인천광역시':'인천', '광주광역시':'광주', '대전광역시':'대전',
    '울산광역시':'울산', '세종특별자치시':'세종',
    '충청북도':'충북', '충청남도':'충남', '전북특별자치도':'전북',
    '전라남도':'전남', '경상북도':'경북', '경상남도':'경남',
    '제주특별자치도':'제주'
  };
  const normalizedAirRegion = location => {
    if (!location.approximate && !location.locationResolution) return location.airRegion;
    if (location.province === '경기도') return ['연천군','동두천시','양주시','의정부시','포천시','가평군','남양주시','구리시','고양시','파주시','김포시'].some(x=>location.name.includes(x)) ? '경기북부' : '경기남부';
    if (location.province === '강원특별자치도') return ['강릉시','동해시','삼척시','속초시','태백시','고성군','양양군'].some(x=>location.name.includes(x)) ? '영동' : '영서';
    return airRegionByProvince[location.province] || null;
  };
  const midForecasts = createMidWeatherLoader({ store, env, now, fetchImpl });
  const issueRequests = new Map();
  const airRequests = new Map();
  const loadAirForecasts = airForecasts ? createAirForecastLoader({ store, now,
    request: (operation, params) => getPublicData(cfg.airBase, operation, params, cfg, fetchImpl, true),
  }) : async () => ({ daily: [], weekly: [] });
  const issueKey = base => base.base_date + ' ' + base.base_time;
  const expectedAirTime = at => Math.floor((at.getTime() - 20 * 60000) / 3600000) * 3600000;
  const categories = new Set(['TMP', 'TMN', 'TMX', 'REH', 'WSD', 'POP', 'PTY', 'SKY', 'PCP', 'SNO', 'WAV', 'VEC', 'UUU', 'VVV']);

  async function forecast(location, base) {
    const grid = location.nx + ',' + location.ny;
    const saved = store.getIssue(grid, issueKey(base));
    if (saved) return saved;
    const key = grid + ':' + issueKey(base);
    if (issueRequests.has(key)) return issueRequests.get(key);
    const request = (async () => {
      const rows = [];
      for (let page = 1; page <= 6; page += 1) {
        const result = await getPublicData(cfg.kmaBase, 'getVilageFcst', { ...base, dataType: 'JSON', nx: String(location.nx), ny: String(location.ny), numOfRows: '1000', pageNo: String(page) }, cfg, fetchImpl);
        if (result.items.some(row => row.baseDate !== base.base_date || row.baseTime !== base.base_time || Number(row.nx) !== location.nx || Number(row.ny) !== location.ny)) throw new Error('FORECAST_ORIGIN_MISMATCH');
        for (const item of result.items) {
          if (!categories.has(item.category) || !/^\d{8}$/.test(item.fcstDate || '') || !/^\d{4}$/.test(item.fcstTime || '')) continue;
          rows.push({ baseDate: item.baseDate, baseTime: item.baseTime, fcstDate: item.fcstDate, fcstTime: item.fcstTime,
            category: item.category, fcstValue: String(item.fcstValue ?? '').slice(0, 60) });
        }
        if (page * 1000 >= result.total) {
          if (!rows.some(row => row.category === 'TMP')) throw new Error('FORECAST_EMPTY');
          const fetchedAt = now().getTime();
          store.saveIssue(grid, issueKey(base), rows, fetchedAt);
          return { items: rows, fetchedAt };
        }
      }
      throw new Error('FORECAST_PAGINATION_LIMIT');
    })();
    issueRequests.set(key, request);
    try { return await request; } finally { issueRequests.delete(key); }
  }

  async function airData(location, at) {
    if (location.airStation?.startsWith('미확인-')) return;
    const station = location.airStation;
    const rows = store.getAir(station);
    const saved = latestAirMeasurement(rows, at, station);
    const check = store.getAirCheck(station);
    if (saved && new Date(saved.measuredAt).getTime() >= expectedAirTime(at)) return;
    if (check && at.getTime() - check.checked_at < (check.ok ? cfg.ttlMs : 60000)) return;
    if (airRequests.has(station)) return airRequests.get(station);
    const pending = (async () => {
      try {
        const data = await getPublicData(cfg.airBase, 'getMsrstnAcctoRltmMesureDnsty', { returnType: 'json', numOfRows: '24', pageNo: '1', stationName: station, dataTerm: 'DAILY', ver: '1.3' }, cfg, fetchImpl);
        store.saveAir(station, data.items, now().getTime());
      } catch { store.failAirCheck(station, at.getTime()); }
    })();
    airRequests.set(station, pending);
    try { return await pending; } finally { airRequests.delete(station); }
  }

  function refresh(state, location) {
    return (state.inflight ??= (async () => {
      try {
        const at = now(); const base = forecastBase(at);
        const [latest, early] = await Promise.all([
          forecast(location, base),
          base.base_time === '0200' ? Promise.resolve(null) : forecast(location, { ...base, base_time: '0200' }).catch(() => null),
        ]);
        const air = location.airStation?.startsWith('미확인-') ? null : latestAirMeasurement(store.getAir(location.airStation), at, location.airStation);
        const days = summarizeWeather([...(early?.items || []), ...latest.items], air, at);
        if (!days[kstDate(at)]) throw new Error('CURRENT_FORECAST_MISSING');
        const check = store.getAirCheck(location.airStation);
        const updated = Math.max(latest.fetchedAt, early?.fetchedAt || 0, check?.ok ? check.checked_at : 0);
        const body = { source: 'data-go-kr', storage: 'sqlite', sources: { weather: '기상청 단기예보', air: '에어코리아 ' + location.airStation + ' 실측' },
          location: { ...location }, updatedAt: new Date(updated).toISOString(), forDate: kstDate(at),
          forecastIssuedAt: issueKey(base), days };
        store.saveResponse(location.id, body, at.getTime(), days);
        state.cache = { at: at.getTime(), body };
        return state.cache;
      } catch (error) { state.failedAt = now().getTime(); throw error; } finally { state.inflight = null; }
    })());
  }

  function materialize(entry, location, bulletins = { daily: [], weekly: [] }) {
    const at = now(); const today = kstDate(at);
    const air = location.airStation?.startsWith('미확인-') ? null : latestAirMeasurement(store.getAir(location.airStation), at, location.airStation);
    const since = kstDate(new Date(at.getTime() - 31 * 86400000));
    const history = store.getHistory(location.id, since, today);
    const airDays = Object.fromEntries(Object.entries(regionalAirForecasts(bulletins.daily, bulletins.weekly, location.airRegion, at)).filter(([date]) => date >= today));
    const mid = midForecasts.peek(location.id);
    const current = Object.fromEntries(Object.entries({ ...(mid.available ? mid.days : {}), ...entry.body.days }).filter(([date]) => date >= today));
    const partialDays = {};
    const raw = entry.body.forecastIssuedAt && store.getIssue(location.nx + ',' + location.ny, entry.body.forecastIssuedAt);
    for (const row of raw?.items || []) {
      if (row.category !== 'TMP') continue;
      const date = row.fcstDate.slice(0, 4) + '-' + row.fcstDate.slice(4, 6) + '-' + row.fcstDate.slice(6);
      const temperature = toNumber(row.fcstValue);
      if (date < today || current[date] || temperature == null) continue;
      const day = partialDays[date] ??= { hours: [], forecastIssuedAt: entry.body.forecastIssuedAt };
      day.hours.push({ time: row.fcstTime.slice(0, 2) + ':' + row.fcstTime.slice(2), temperature });
    }
    // Hourly forecasts are sourced exclusively from KMA short-range forecast rows.
    // Keep date and clock time together so slots from different days cannot collide.
    const hourlyBySlot = new Map();
    for (const row of raw?.items || []) {
      if (!/^\d{8}$/.test(row.fcstDate || '') || !/^\d{4}$/.test(row.fcstTime || '')) continue;
      const date = `${row.fcstDate.slice(0, 4)}-${row.fcstDate.slice(4, 6)}-${row.fcstDate.slice(6, 8)}`;
      if (date < today) continue;
      const key = `${date}T${row.fcstTime.slice(0, 2)}:${row.fcstTime.slice(2)}`;
      const slot = hourlyBySlot.get(key) || { date, time: row.fcstTime.slice(0, 2) + ':' + row.fcstTime.slice(2), temperature: null, sky: null, pty: null };
      if (row.category === 'TMP') slot.temperature = toNumber(row.fcstValue);
      if (row.category === 'SKY') slot.sky = toNumber(row.fcstValue);
      if (row.category === 'PTY') slot.pty = toNumber(row.fcstValue);
      hourlyBySlot.set(key, slot);
    }
    const hourly = [...hourlyBySlot.entries()].sort(([a], [b]) => a.localeCompare(b))
      .map(([, slot]) => ({ ...slot, weather: slot.pty === 3 || slot.pty === 7 ? '눈' :
        slot.pty != null && slot.pty > 0 ? '비' : slot.sky === 1 ? '맑음' :
        slot.sky === 3 ? '구름' : slot.sky === 4 ? '흐림' : '정보 없음' }))
      .filter(slot => Number.isFinite(slot.temperature));
    // Recheck measurement freshness even when returning a response persisted before a restart.
    for (const [date, day] of Object.entries(current)) {
      const sameDate = date === today && air && kstDate(new Date(air.measuredAt)) === today;
      current[date] = { ...day, pm10: sameDate ? air.pm10 : null, pm25: sameDate ? air.pm25 : null,
        airMeasuredAt: sameDate ? air.measuredAt : null,
        forecastIssuedAt: day.forecastType === 'mid' ? day.forecastIssuedAt : entry.body.forecastIssuedAt,
        receivedAt: day.forecastType === 'mid' ? day.receivedAt : entry.body.updatedAt,
        forecastStale: day.forecastType === 'mid' ? Boolean(mid.stale) : Boolean(entry.stale),
        airForecast: airDays[date] || null };
      current[date].prediction = predictions.evaluate({ locationId: location.id, date,
        forecastIssuedAt: current[date].forecastIssuedAt, day: current[date] });
    }
    for (const [date, day] of Object.entries(history)) {
      if (day.weatherAvailable === false) continue;
      const saved = predictions.get(day.prediction?.id);
      // Archived dates retain the result originally saved with that day's inputs.
      day.prediction = saved && saved.locationId === location.id && saved.date === date ? saved : predictions.evaluate({
        locationId: location.id, date, forecastIssuedAt: day.forecastIssuedAt, day,
      });
    }
    // Persist the air context with its target day as well, including days beyond weather coverage.
    const snapshotDays = { ...current };
    for (const [date, forecast] of Object.entries(airDays)) if (date >= today) {
      snapshotDays[date] = { ...(snapshotDays[date] || { weatherAvailable: false }), airForecast: forecast };
    }
    if (!entry.stale) store.saveResponse(location.id, entry.body, entry.at, snapshotDays);
    const check = store.getAirCheck(location.airStation);
    return { ...entry.body, days: { ...history, ...current }, hourly, airDays, partialDays, historyAvailable: Object.keys(history).length > 0,
      forecastEnd: Object.keys(current).sort().at(-1) ?? today, airMeasurement: air,
      airAvailable: Boolean(air && (air.pm10 != null || air.pm25 != null)),
      airStatus: location.airStation?.startsWith('미확인-') ? 'unavailable' : !check?.ok ? 'retrying' : !air ? 'unavailable' : !air.fresh ? 'expired' : air.pm10 == null && air.pm25 == null ? 'invalid' : 'available',
      midForecastAvailable: Boolean(mid.available), midForecastIssuedAt: mid.issuedAt || null, midForecastStale: Boolean(mid.stale),
      midForecastSupported: location.id === 'suwon',
      airStale: !air || new Date(air.measuredAt).getTime() < expectedAirTime(at), stale: Boolean(entry.stale) };
  }

  async function collect(locationId) {
    const selected = getLocation(locationId);
    if (!selected) throw new Error('INVALID_LOCATION');
    const resolved = await resolveWeatherLocation(selected, { fetchImpl, key: cfg.key });
    const location = { ...resolved, airRegion: normalizedAirRegion(resolved) };
    if (!states.has(location.id)) states.set(location.id, { cache: selected.approximate ? null : store.getResponse(location.id), inflight: null, failedAt: -Infinity });
    const state = states.get(location.id);
    // Air checks run independently: a weather cache hit must not postpone an air retry.
    const midInitial = !midForecasts.peek(location.id).available
      ? midForecasts.refresh(location.id).catch(() => {})
      : (void midForecasts.refresh(location.id).catch(() => {}), Promise.resolve());
    const airPending = airData(location, now());
    const forecastPending = loadAirForecasts();
    let entry = state.cache;
    if (!entry || now().getTime() - entry.at > cfg.ttlMs || entry.body.forecastIssuedAt !== issueKey(forecastBase(now())) || entry.body.forDate !== kstDate(now())) {
      try {
        if (now().getTime() - state.failedAt < 30000) throw new Error('RECENT_FAILURE');
        entry = await refresh(state, location);
      } catch (error) {
        console.warn('[DayAir weather] forecast unavailable:', location.id, error?.message || 'unknown');
        if (state.cache) entry = { ...state.cache, stale: true };
      }
    }
    const [, bulletins] = await Promise.all([airPending, forecastPending, midInitial]);
    if (!entry) {
      const air = location.airStation?.startsWith('미확인-') ? null : latestAirMeasurement(store.getAir(location.airStation), now(), location.airStation);
      const airDays = regionalAirForecasts(bulletins.daily, bulletins.weekly, location.airRegion, now());
      if (!air && !Object.keys(airDays).length && !midForecasts.peek(location.id).available) throw new Error('WEATHER_UNAVAILABLE');
      entry = { at: now().getTime(), stale: true, body: { source: 'data-go-kr', storage: 'sqlite', location,
        days: {}, updatedAt: new Date(now()).toISOString(), weatherAvailable: false } };
    }
    return materialize(entry, location, bulletins);
  }

  const send = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
  const handler = async (req, res) => {
    if (req.method !== 'GET') return send(res, 405, { error: 'method-not-allowed' });
    const url = new URL(req.originalUrl || req.url, 'http://127.0.0.1');
    const id = url.searchParams.get('location') || DEFAULT_LOCATION_ID;
    if (!getLocation(id)) return send(res, 400, { error: 'invalid-location' });
    try { send(res, 200, await collect(id)); }
    catch (error) {
      console.warn('[DayAir weather] location lookup failed:', id, error?.message || 'unknown');
      send(res, 502, { error: 'weather-unavailable' });
    }
  };
  let timer = null; let background = null; let stopped = true;
  handler.collect = collect;
  handler.startBackground = ({ intervalMs = 5 * 60000 } = {}) => {
    if (timer) return;
    stopped = false;
    const run = () => background ??= (async () => {
      // Public cache keys only; never enumerate account preferences or schedules.
      const ids = new Set([DEFAULT_LOCATION_ID, ...store.listLocations(), ...states.keys()]);
      for (const id of ids) { if (stopped) break; if (getLocation(id)) await collect(id).catch(() => {}); }
    })().finally(() => { background = null; });
    timer = setInterval(run, intervalMs); timer.unref?.();
    run();
  };
  handler.stopBackground = async () => { stopped = true; if (timer) clearInterval(timer); timer = null; await background; await midForecasts.waitForIdle(); };
  return handler;
}

