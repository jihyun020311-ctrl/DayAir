// Auth + CRUD API.  Mounted at /api by the Vite dev/preview server and by server/index.mjs.
//   POST /api/auth/signup | login | logout      GET /api/auth/me
//   GET|POST /api/entries        PUT|DELETE /api/entries/:id            (일정 · 메모)
//   GET|POST /api/preparations   PUT|DELETE /api/preparations/:id       (준비물)
import crypto from 'node:crypto';
import { openDb } from './db.mjs';
import {
  createOracleUser,
  findOracleUserByEmail,
    createOracleSchedule,
      findOracleScheduleBySqliteId,
        updateOracleSchedule,
        deleteOracleSchedule,
  createOracleChecklistItem, updateOracleChecklistItem, deleteOracleChecklistItem,
  replaceOracleScheduleItems
} from './oracleDb.mjs';
import { DEFAULT_LOCATION_ID, getLocation } from '../src/locations.js';

const COOKIE = 'dayair_sid';
const SESSION_MS = 30 * 24 * 3600 * 1000;
const MAX_BODY_BYTES = 16 * 1024;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = value => typeof value === 'string' && DATE.test(value) && Number.isFinite(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10) === value;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const fail = (status, code) => { throw new HttpError(status, code); };

// ---- passwords: scrypt + per-user random salt, constant-time compare ----
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, (e, k) => (e ? rej(e) : res(k))));
export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(pw, salt)).toString('hex')}`;
}
export async function verifyPassword(pw, stored) {
  const [salt, hash] = stored.split(':');
  const key = await scrypt(pw, Buffer.from(salt, 'hex')); const expected = Buffer.from(hash, 'hex');
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}
let dummyHash; // verified against when the email is unknown, so login timing doesn't reveal which emails exist
const getDummy = () => (dummyHash ??= hashPassword('dayair-dummy-password'));

// ---- the two CRUD resources. `pick` validates a full body (or returns null); `out` shapes a row for the client ----
const RESOURCES = {
  entries: {
    table: 'schedule', id: 'schedule_id',
    cols: ['day', 'record_type', 'title', 'scheduled_time', 'is_important', 'description', 'relation_type', 'source'],
    pick(b) {
      const text = typeof b.text === 'string' ? b.text.trim() : '';
      const time = typeof b.time === 'string' ? b.time : '';
      if (!validDate(b.date) || !['일정', '메모'].includes(b.type) || !text || text.length > 120) return null;
      if (b.type === '일정' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
      if (b.description != null && (typeof b.description !== 'string' || b.description.length > 500)) return null;
      if (b.relationType != null && (!Number.isInteger(b.relationType) || b.relationType < 1 || b.relationType > 5)) return null;
      return { day: b.date, record_type: b.type, title: text, scheduled_time: b.type === '일정' ? time : null,
        is_important: b.type === '일정' && b.important ? 'Y' : 'N', description: b.description || null, relation_type: b.relationType ?? null, source: b.source === 'ai' ? 'ai' : 'user' };
    },
    out: r => ({ id: r.schedule_id, date: r.day, type: r.record_type, text: r.title, time: r.scheduled_time || '', important: r.is_important === 'Y',
      ...(r.description ? { description: r.description } : {}), ...(r.relation_type ? { relationType: r.relation_type } : {}) }),
  },
  preparations: {
    table: 'checklist_item', id: 'checklist_item_id',
    cols: ['day', 'checklist_item_name', 'is_checked', 'source'],
    pick(b) {
      const text = typeof b.text === 'string' ? b.text.trim() : '';
      if (!validDate(b.date) || !text || text.length > 60) return null;
      return { day: b.date, checklist_item_name: text, is_checked: b.checked ? 'Y' : 'N', source: b.source === 'ai' ? 'ai' : 'user' };
    },
    out: r => ({ id: r.checklist_item_id, date: r.day, text: r.checklist_item_name, checked: r.is_checked === 'Y', source: r.source }),
  },
};

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; let tooLarge = false; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY_BYTES) tooLarge = true; else chunks.push(c); });
    req.on('end', () => {
      if (tooLarge) return reject(new HttpError(413, 'too-large'));
      try { const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : {}); }
      catch { reject(new HttpError(400, 'bad-json')); }
    });
    req.on('error', () => reject(new HttpError(400, 'bad-request')));
  });
}

export function createApiHandler({ env = process.env, db = openDb(env.DATABASE_PATH || 'data/dayair.db') } = {}) {
  const secureCookie = env.COOKIE_SECURE === 'true';
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  const q = {
    // Keep the connection alive with its statements. On Node 22.13, statements
    // alone do not prevent the database from being collected and finalized.
    db,
    userByEmail: db.prepare('SELECT user_id AS id,email,name,password_hash FROM app_users WHERE email = ?'),
    oracleUserId: db.prepare(
  'SELECT oracle_user_id FROM app_users WHERE user_id = ?'
),
setOracleUserId: db.prepare(`
  UPDATE app_users
  SET oracle_user_id = ?
  WHERE user_id = ?
    AND (oracle_user_id IS NULL OR oracle_user_id = ?)
`),
linkOracleSchedule: db.prepare(
  'UPDATE schedule SET oracle_schedule_id = ? WHERE schedule_id = ? AND user_id = ?'
),
getOracleScheduleId: db.prepare(`
  SELECT oracle_schedule_id
  FROM schedule
  WHERE schedule_id = ?
    AND user_id = ?
`),
    addUser: db.prepare('INSERT INTO app_users (user_id, email, name, password_hash) VALUES (?, ?, ?, ?)'),
    deleteUser: db.prepare('DELETE FROM app_users WHERE user_id = ?'),
    addSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    delSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    purgeSessions: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    sessionUser: db.prepare('SELECT u.user_id AS id, u.email, u.name FROM sessions s JOIN app_users u ON u.user_id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?'),
    preferences: db.prepare('SELECT location_id FROM settings WHERE user_id = ?'),
    savePreferences: db.prepare('INSERT INTO settings (user_id, location_id) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET location_id = excluded.location_id'),
    saveDay: db.prepare('INSERT INTO day(day) VALUES (?) ON CONFLICT DO NOTHING'),
    links: db.prepare('SELECT item_id FROM schedule_item WHERE schedule_id=? AND user_id=? ORDER BY item_id'),
    itemLinks: db.prepare('SELECT schedule_id FROM schedule_item WHERE item_id=? AND user_id=?'),
    clearLinks: db.prepare('DELETE FROM schedule_item WHERE schedule_id=? AND user_id=?'),
    link: db.prepare('INSERT INTO schedule_item(schedule_id,item_id,user_id,day) VALUES (?,?,?,?)'),
    settings: db.prepare('SELECT * FROM settings WHERE user_id=?'),
    saveSettings: db.prepare(`UPDATE settings SET notification_enabled=?,weather_notification_enabled=?,ai_recommendation_enabled=?,theme=?,time_format_id=?,location_id=? WHERE user_id=?`),
  };
  const sql = {};
  for (const [name, r] of Object.entries(RESOURCES)) { // table names come from the constant map above, never from the request
    const marks = r.cols.map(() => '?').join(', ');
    sql[name] = {
      list: db.prepare(`SELECT * FROM ${r.table} WHERE user_id = ? ORDER BY day, ${r.id}`),
      get: db.prepare(`SELECT * FROM ${r.table} WHERE ${r.id} = ? AND user_id = ?`),
      insert: db.prepare(`INSERT INTO ${r.table} (user_id, ${r.cols.join(', ')}) VALUES (?, ${marks})`),
      update: db.prepare(`UPDATE ${r.table} SET ${r.cols.map(c => `${c} = ?`).join(', ')} WHERE ${r.id} = ? AND user_id = ?`),
      remove: db.prepare(`DELETE FROM ${r.table} WHERE ${r.id} = ? AND user_id = ?`),
    };
  }

  const hits = new Map(); // ip -> { count, resetAt }: throttles signup/login guessing
  const limited = ip => {
    const now = Date.now(); const e = hits.get(ip);
    if (!e || e.resetAt <= now) { hits.set(ip, { count: 1, resetAt: now + 60000 }); return false; }
    return ++e.count > 10;
  };

  const send = (res, status, payload) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(status === 204 ? undefined : JSON.stringify(payload ?? {}));
  };
  const cookieHeader = (value, maxAge) => `${COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureCookie ? '; Secure' : ''}`;
  const tokenOf = req => (req.headers.cookie || '').split(';').map(s => s.trim().split('=')).find(([k]) => k === COOKIE)?.[1];
  const userOf = req => { const t = tokenOf(req); return t ? q.sessionUser.get(sha(t), Date.now()) || null : null; };
  const preferencesOf = userId => ({ locationId: q.preferences.get(userId)?.location_id || DEFAULT_LOCATION_ID });
  const settingsOf = userId => {
    const row=q.settings.get(userId);
    return { locationId:row?.location_id || DEFAULT_LOCATION_ID, notificationEnabled:row?.notification_enabled !== 'N',
      weatherNotificationEnabled:row?.weather_notification_enabled !== 'N', aiRecommendationEnabled:row?.ai_recommendation_enabled !== 'N',
      theme:row?.theme === 'D' ? 'dark' : 'light', timeFormat:row?.time_format_id === 2 ? '12H' : '24H' };
  };
  const publicUser = u => ({ id: u.id, email: u.email, name: u.name, ...preferencesOf(u.id) });
  const startSession = (res, userId) => {
    q.purgeSessions.run(Date.now());
    const token = crypto.randomBytes(32).toString('base64url');
    q.addSession.run(sha(token), userId, Date.now() + SESSION_MS);
    res.setHeader('Set-Cookie', cookieHeader(token, SESSION_MS / 1000));
  };

  async function auth(req, res, action) {
    if (action === 'me' && req.method === 'GET') { const u = userOf(req); if (!u) fail(401, 'unauthorized'); return send(res, 200, { user: publicUser(u) }); }
    if (req.method !== 'POST') fail(405, 'method-not-allowed');
    if (action === 'logout') {
      const t = tokenOf(req); if (t) q.delSession.run(sha(t));
      res.setHeader('Set-Cookie', cookieHeader('', 0)); return send(res, 204);
    }
    if (action !== 'signup' && action !== 'login') fail(404, 'not-found');
    if (limited(req.socket?.remoteAddress || 'unknown')) fail(429, 'rate-limited');
    const b = await readJson(req);
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
    const password = typeof b.password === 'string' ? b.password : '';
    if (action === 'signup') {
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      if (!EMAIL.test(email) || email.length > 254) fail(400, 'invalid-email');
      if (!name || name.length > 30) fail(400, 'invalid-name');
      if (password.length < 8 || password.length > 128) fail(400, 'weak-password');
      if (q.userByEmail.get(email)) fail(409, 'email-taken');
     const id = crypto.randomBytes(10).toString('hex');
const passwordHash = await hashPassword(password);

// 기존 SQLite에 사용자 및 기본 설정 저장
if (name === 'entries') {
  const oracleScheduleId =
    q.getOracleScheduleId.get(id, user.id)?.oracle_schedule_id;

  const oracleUserId =
    q.oracleUserId.get(user.id)?.oracle_user_id;

  if (oracleScheduleId == null || !oracleUserId) {
    fail(409, 'oracle-schedule-not-linked');
  }

  await updateOracleSchedule({
    oracleScheduleId,
    userId: oracleUserId,
    title: v.title,
    description: v.description,
    important: v.is_important === 'Y',
    date: v.day,
    recordType: v.record_type,
    time: v.scheduled_time,
    source: v.source
  });
}

transaction(() => {
  q.saveDay.run(v.day);
  s.update.run(...r.cols.map(c => v[c]), id, user.id);
});
// Oracle DB에도 동일한 사용자 정보 저장
// Oracle DB에도 동일한 사용자 정보 저장
try {
  await createOracleUser({
    id,
    name,
    email,
    passwordHash
  });

    const result = q.setOracleUserId.run(id, id, id);

  if (result.changes !== 1) {
    throw new Error('Oracle 사용자 ID 연결 실패');
  }
  
} catch (error) {
  console.error('[Oracle 회원가입 오류]', error);

  // Oracle 저장 실패 시 SQLite 사용자 삭제 시도
  try {
    transaction(() => {
      q.deleteUser.run(id);
    });
  } catch (rollbackError) {
    console.error('[SQLite 복구 오류]', rollbackError);
  }

  fail(503, 'oracle-signup-failed');
}
      startSession(res, id); return send(res, 201, { user: publicUser({ id, email, name }) });
    }
 // Oracle DB에서 로그인 사용자 조회
const oracleUser = await findOracleUserByEmail(email);

// Oracle에 사용자가 없으면 로그인 실패
const ok = await verifyPassword(
  password.slice(0, 128),
  oracleUser ? oracleUser.password_hash : await getDummy()
);

if (!oracleUser || !ok) {
  fail(401, 'invalid-credentials');
}

// 기존 SQLite 사용자 정보 확인
const user = q.userByEmail.get(email);

if (!user) {
  console.error('[로그인] SQLite 사용자 없음');
  fail(503, 'user-sync-required');
}

// SQLite와 Oracle 사용자 연결 상태 확인
const linkedOracleId = q.oracleUserId.get(user.id)?.oracle_user_id;

if (linkedOracleId && linkedOracleId !== oracleUser.id) {
  console.error('[로그인] 다른 Oracle 계정과 연결되어 있음');
  fail(503, 'oracle-user-mismatch');
}

// 기존 계정에 연결 정보가 없으면 자동 복구
if (!linkedOracleId) {
  const result = q.setOracleUserId.run(
    oracleUser.id,
    user.id,
    oracleUser.id
  );

  if (result.changes !== 1) {
    console.error('[로그인] Oracle 사용자 ID 자동 연결 실패');
    fail(503, 'oracle-user-link-failed');
  }

  console.log('[로그인] Oracle 사용자 ID 자동 연결 완료');
}

// 기존 SQLite 세션 생성
startSession(res, user.id);

return send(res, 200, {
  user: publicUser(user)
});
  }

  async function crud(req, res, name, idPart, user) {
    const r = RESOURCES[name]; const s = sql[name];
    const id = idPart === undefined ? undefined : Number(idPart);
    if (id !== undefined && (!Number.isSafeInteger(id) || id<1)) fail(404, 'not-found');
    if (id === undefined && req.method === 'GET') {
      const grouped = {};
      for (const row of s.list.all(user.id)) (grouped[row.day] ||= []).push(r.out(row));
      return send(res, 200, { [name]: grouped });
    }
   
if (id === undefined && req.method === 'POST') {
  const v = r.pick(await readJson(req)) || fail(400, 'invalid-input');

  if (name === 'preparations') {
    const oracleUserId = q.oracleUserId.get(user.id)?.oracle_user_id;
    if (!oracleUserId) fail(409, 'oracle-user-not-linked');
    if (v.checklist_item_name.length > 50) fail(400, 'invalid-input');
    const newId = transaction(() => {
      q.saveDay.run(v.day);
      return Number(s.insert.run(user.id, ...r.cols.map(c => v[c])).lastInsertRowid);
    });
    try {
      const oracleId = await createOracleChecklistItem({
        sqliteItemId: newId, userId: oracleUserId, name: v.checklist_item_name,
        date: v.day, checked: v.is_checked === 'Y', source: v.source
      });
      const updated = db.prepare('UPDATE checklist_item SET oracle_item_id=? WHERE checklist_item_id=? AND user_id=?')
        .run(oracleId, newId, user.id);
      if (updated.changes !== 1) throw new Error('SQLite checklist mapping failed');
    } catch (error) {
      console.error('[Oracle checklist create]', error);
      fail(503, 'oracle-checklist-sync-failed');
    }
    return send(res, 201, { item: r.out(s.get.get(newId, user.id)) });
  }

  // 일정·메모의 Oracle 사용자 ID 확인
  const oracleUserId = q.oracleUserId.get(user.id)?.oracle_user_id;

  if (!oracleUserId) {
    fail(409, 'oracle-user-not-linked');
  }

  // SQLite 일정 등록
  const newId = transaction(() => {
    q.saveDay.run(v.day);
    return Number(
      s.insert.run(user.id, ...r.cols.map(c => v[c])).lastInsertRowid
    );
  });

  try {
    // Oracle에도 동일한 일정 등록
    let oracleId = await findOracleScheduleBySqliteId(newId);

if (oracleId == null) {
  oracleId = await createOracleSchedule({
    sqliteScheduleId: newId,
    title: v.title,
    description: v.description,
    important: v.is_important === 'Y',
    date: v.day,
    userId: oracleUserId,
    recordType: v.record_type,
    time: v.scheduled_time,
    source: v.source
  });
}

    // Oracle 일정 ID를 SQLite에 연결
    const result = q.linkOracleSchedule.run(
      oracleId,
      newId,
      user.id
    );

    if (result.changes !== 1) {
      throw new Error('Oracle 일정 ID 연결 실패');
    }
  } catch (error) {
    console.error('Oracle 일정 등록 오류:', error);

    // SQLite 데이터는 삭제하지 않음
    // Oracle 저장 여부가 불확실할 수 있으므로 복구를 위해 보존
    fail(503, 'oracle-schedule-sync-failed');
  }

  return send(res, 201, {
    item: r.out(s.get.get(newId, user.id))
  });
}

    if (id !== undefined) {
      const row = s.get.get(id, user.id) || fail(404, 'not-found'); // other people's rows look like they don't exist
      if (req.method === 'DELETE') {
  if (name === 'entries') {
    // 준비물이 연결된 일정은 삭제하지 않음
    if (q.links.all(id, user.id).length > 0) {
      fail(409, 'linked-checklist-conflict');
    }

    const oracleScheduleId =
      q.getOracleScheduleId.get(id, user.id)?.oracle_schedule_id;

    const oracleUserId =
      q.oracleUserId.get(user.id)?.oracle_user_id;

    if (oracleScheduleId == null || !oracleUserId) {
      fail(409, 'oracle-schedule-not-linked');
    }

    // Oracle에서 먼저 삭제
    await deleteOracleSchedule({
      oracleScheduleId,
      userId: oracleUserId
    });
  }

  if (name === 'preparations') {
    if (q.itemLinks.all(id, user.id).length) fail(409, 'linked-checklist-conflict');
    const oracleUserId = q.oracleUserId.get(user.id)?.oracle_user_id;
    if (!oracleUserId || row.oracle_item_id == null) fail(409, 'oracle-checklist-not-linked');
    try {
      await deleteOracleChecklistItem({ oracleItemId: row.oracle_item_id, userId: oracleUserId });
    } catch (error) {
      console.error('[Oracle checklist delete]', error);
      fail(503, 'oracle-checklist-delete-failed');
    }
  }
  // Oracle 삭제 성공 후 SQLite 삭제
  const result = s.remove.run(id, user.id);

  if (result.changes !== 1) {
    console.error('[SQLite 일정 삭제 실패]', { name, id });
    fail(503, 'sqlite-delete-failed');
  }

  return send(res, 204);
}
     
if (req.method === 'PUT') {
  const v = r.pick({
    ...r.out(row),
    source: row.source,
    ...(await readJson(req))
  }) || fail(400, 'invalid-input');

  const links = name === 'entries' ? q.links : q.itemLinks;

  if (
    (v.day !== row.day ||
      (name === 'entries' && v.record_type !== '일정')) &&
    links.all(id, user.id).length
  ) {
    fail(409, 'linked-checklist-conflict');
  }

  if (name === 'entries') {
    const oracleScheduleId =
      q.getOracleScheduleId.get(id, user.id)?.oracle_schedule_id;

    const oracleUserId =
      q.oracleUserId.get(user.id)?.oracle_user_id;

    if (oracleScheduleId == null || !oracleUserId) {
      fail(409, 'oracle-schedule-not-linked');
    }

    const oldValues = {
      oracleScheduleId,
      userId: oracleUserId,
      title: row.title,
      description: row.description,
      important: row.is_important === 'Y',
      date: row.day,
      recordType: row.record_type,
      time: row.scheduled_time,
      source: row.source
    };

    await updateOracleSchedule({
      oracleScheduleId,
      userId: oracleUserId,
      title: v.title,
      description: v.description,
      important: v.is_important === 'Y',
      date: v.day,
      recordType: v.record_type,
      time: v.scheduled_time,
      source: v.source
    });

    try {
      transaction(() => {
        q.saveDay.run(v.day);

        const result = s.update.run(
          ...r.cols.map(c => v[c]),
          id,
          user.id
        );

        if (result.changes !== 1) {
          throw new Error('SQLite 일정 수정 실패');
        }
      });
    } catch (sqliteError) {
      console.error('[SQLite 일정 수정 오류]', sqliteError);

      try {
        await updateOracleSchedule(oldValues);
        console.log('[Oracle 일정 복구 완료]');
      } catch (restoreError) {
        console.error('[Oracle 일정 복구 실패]', restoreError);
      }

      fail(503, 'schedule-update-sync-failed');
    }
  } else {
    if (v.checklist_item_name.length > 50) fail(400, 'invalid-input');
    const oracleUserId = q.oracleUserId.get(user.id)?.oracle_user_id;
    if (!oracleUserId || row.oracle_item_id == null) fail(409, 'oracle-checklist-not-linked');
    const oracleValues = { oracleItemId: row.oracle_item_id, userId: oracleUserId };
    try {
      await updateOracleChecklistItem({ ...oracleValues, name: v.checklist_item_name,
        date: v.day, checked: v.is_checked === 'Y', source: v.source });
    } catch (error) {
      console.error('[Oracle checklist update]', error);
      fail(503, 'oracle-checklist-update-failed');
    }
    try {
      transaction(() => {
        q.saveDay.run(v.day);
        const result = s.update.run(...r.cols.map(c => v[c]), id, user.id);
        if (result.changes !== 1) throw new Error('SQLite checklist update failed');
      });
    } catch (error) {
      console.error('[SQLite checklist update]', error);
      try {
        await updateOracleChecklistItem({ ...oracleValues, name: row.checklist_item_name,
          date: row.day, checked: row.is_checked === 'Y', source: row.source });
      } catch (restoreError) { console.error('[Oracle checklist restore failed]', restoreError); }
      fail(503, 'checklist-update-sync-failed');
    }
  }

  return send(res, 200, {
    item: r.out(s.get.get(id, user.id))
  });
}

    }
    fail(405, 'method-not-allowed');
  }

  function transaction(action) {
    db.exec('BEGIN IMMEDIATE');
    try { const result=action(); db.exec('COMMIT'); return result; }
    catch(error) { db.exec('ROLLBACK'); throw error; }
  }

  async function checklist(req,res,idPart,user) {
    const id=Number(idPart);
    if (!Number.isSafeInteger(id) || id<1) fail(404,'not-found');
    const schedule=sql.entries.get.get(id,user.id);
    if (!schedule || schedule.record_type !== '일정') fail(404,'not-found');
    if (req.method === 'GET') return send(res,200,{ preparationIds:q.links.all(id,user.id).map(r=>r.item_id) });
    if (req.method !== 'PUT') fail(405,'method-not-allowed');
    const body=await readJson(req); const ids=body.preparationIds;
    if (!Array.isArray(ids) || ids.length>50 || ids.some(n=>!Number.isSafeInteger(n)||n<1) || new Set(ids).size!==ids.length) fail(400,'invalid-input');
    const oracleUserId = q.oracleUserId.get(user.id)?.oracle_user_id;
    if (!oracleUserId || schedule.oracle_schedule_id == null) fail(409, 'oracle-schedule-not-linked');
    const oracleIds = [];
    for (const itemId of ids) {
      const item = sql.preparations.get.get(itemId,user.id);
      if (!item || item.day !== schedule.day || item.oracle_item_id == null)
        fail(400,'invalid-checklist-reference');
      oracleIds.push(item.oracle_item_id);
    }
    const oldIds = q.links.all(id,user.id).map(r=>r.item_id);
    const oldOracleIds = oldIds.map(itemId => sql.preparations.get.get(itemId,user.id)?.oracle_item_id);
    if (oldOracleIds.some(x => x == null)) fail(409, 'oracle-checklist-not-linked');
    try {
      await replaceOracleScheduleItems({ oracleScheduleId: schedule.oracle_schedule_id,
        userId: oracleUserId, oracleItemIds: oracleIds });
    } catch (error) {
      console.error('[Oracle checklist links]', error);
      fail(503, 'oracle-checklist-links-failed');
    }
    try {
      transaction(()=>{
        q.clearLinks.run(id,user.id);
        for(const itemId of ids) q.link.run(id,itemId,user.id,schedule.day);
      });
    } catch (error) {
      console.error('[SQLite checklist links]', error);
      try { await replaceOracleScheduleItems({ oracleScheduleId: schedule.oracle_schedule_id,
        userId: oracleUserId, oracleItemIds: oldOracleIds }); }
      catch (restoreError) { console.error('[Oracle checklist links restore failed]', restoreError); }
      fail(503, 'checklist-links-sync-failed');
    }
    return send(res,200,{ preparationIds:ids });
  }

  return async (req, res) => {
    try {
      const { pathname } = new URL(req.originalUrl || req.url, 'http://localhost'); // Connect strips the mount path from req.url
      const [, root, a, b, c] = pathname.split('/'); // ['', 'api', 'auth', 'login']
      if (['POST', 'PUT'].includes(req.method) && !(req.headers['content-type'] || '').startsWith('application/json')) fail(415, 'json-required');
      if (root !== 'api') fail(404, 'not-found');
      if (a === 'auth') return await auth(req, res, b);
      if (a === 'settings' && !b) {
        const user=userOf(req)||fail(401,'unauthorized');
        if(req.method==='GET') return send(res,200,{settings:settingsOf(user.id)});
        if(req.method!=='PUT') fail(405,'method-not-allowed');
        const patch=await readJson(req);
        transaction(()=>{
          const input={...settingsOf(user.id),...patch};
          if(!getLocation(input.locationId) || !['light','dark'].includes(input.theme) || !['24H','12H'].includes(input.timeFormat)
            || ['notificationEnabled','weatherNotificationEnabled','aiRecommendationEnabled'].some(k=>typeof input[k]!=='boolean')) fail(400,'invalid-settings');
          q.saveSettings.run(input.notificationEnabled?'Y':'N',input.weatherNotificationEnabled?'Y':'N',input.aiRecommendationEnabled?'Y':'N',
            input.theme==='dark'?'D':'L',input.timeFormat==='12H'?2:1,input.locationId,user.id);
        });
        return send(res,200,{settings:settingsOf(user.id)});
      }
      if (a === 'entries' && b && c === 'checklist') return await checklist(req,res,b,userOf(req)||fail(401,'unauthorized'));
      if (c) fail(404,'not-found');
      if (a === 'preferences' && !b) {
        const user = userOf(req) || fail(401, 'unauthorized');
        if (req.method === 'GET') return send(res, 200, { preferences: preferencesOf(user.id) });
        if (req.method === 'PUT') {
          const input = await readJson(req);
          const chosenLocation = getLocation(input.locationId);
          if (!chosenLocation) fail(400, 'invalid-location');
          // Ensure the FK target exists even when a region was added after DB initialization.
          db.prepare(`INSERT OR IGNORE INTO location
            (location_id,location_name,grid_x,grid_y,air_station,air_region)
            VALUES (?,?,?,?,?,?)`).run(
              chosenLocation.id, chosenLocation.name, chosenLocation.nx, chosenLocation.ny,
              chosenLocation.airStation, chosenLocation.airRegion
            );
          q.savePreferences.run(user.id, input.locationId);
          return send(res, 200, { preferences: preferencesOf(user.id) });
        }
        fail(405, 'method-not-allowed');
      }
      if (RESOURCES[a]) { const user = userOf(req) || fail(401, 'unauthorized'); return await crud(req, res, a, b, user); }
      fail(404, 'not-found');
    } catch (error) {
      if (error instanceof HttpError) return send(res, error.status, { error: error.code });
      console.error('[api]', error);
      send(res, 500, { error: 'server-error' });
    }
  };
}
  