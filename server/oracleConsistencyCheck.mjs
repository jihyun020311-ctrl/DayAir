// Read-only SQLite <-> Oracle consistency check. No writes to either database.
import { DatabaseSync } from 'node:sqlite';
import { withOracle } from './oracleDb.mjs';
import oracledb from 'oracledb';

const db = new DatabaseSync(process.env.DATABASE_PATH || 'data/dayair.db', { readOnly: true });
let problems = 0;
const flag = (label, details) => { problems++; console.error('MISMATCH', label, details); };
const asDate = value => value instanceof Date ? `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}` : String(value ?? '').slice(0, 10);
try {
  const localSchedules = db.prepare('SELECT schedule_id, oracle_schedule_id, title, day, user_id FROM schedule').all();
  const localItems = db.prepare('SELECT checklist_item_id, oracle_item_id, checklist_item_name, day, is_checked, user_id FROM checklist_item').all();
  const users = new Map(db.prepare('SELECT user_id, oracle_user_id FROM app_users').all().map(u => [u.user_id, u.oracle_user_id]));
  await withOracle(async connection => {
    const query = async (sql) => (await connection.execute(sql, {}, {outFormat: oracledb.OUT_FORMAT_OBJECT})).rows;
    const schedules = await query('SELECT SCHEDULE_ID, SQLITE_SCHEDULE_ID, TITLE, DAY, USER_ID FROM SCHEDULE');
    const items = await query('SELECT CHECKLIST_ITEM_ID, SQLITE_ITEM_ID, CHECKLIST_ITEM_NAME, ITEM_DAY, IS_CHECKED, USER_ID FROM CHECKLIST_ITEM');
    const compare = (label, local, remote, localId, oracleId, sqliteId, name, date, remoteDate, checked = false) => {
      const byId = new Map(remote.map(x => [Number(x[oracleId]), x]));
      const mapped = new Set();
      for (const row of local) {
        const key = Number(row[localId]);
        if (row[oracleId === 'SCHEDULE_ID' ? 'oracle_schedule_id' : 'oracle_item_id'] == null) { flag(label, `SQLite ${key}: Oracle ID missing`); continue; }
        const oracleKey = Number(row[oracleId === 'SCHEDULE_ID' ? 'oracle_schedule_id' : 'oracle_item_id']);
        const match = byId.get(oracleKey);
        if (!match) { flag(label, `SQLite ${key}: Oracle ${oracleKey} missing`); continue; }
        mapped.add(oracleKey);
        if (Number(match[sqliteId]) !== key || match[name] !== row[name === 'TITLE' ? 'title' : 'checklist_item_name'] || asDate(match[remoteDate]) !== row[date] || match.USER_ID !== users.get(row.user_id) || (checked && match.IS_CHECKED !== row.is_checked)) {
          flag(label, `SQLite ${key} vs Oracle ${oracleKey}: field mismatch`);
        }
      }
      for (const row of remote) if (!mapped.has(Number(row[oracleId]))) flag(label, `Oracle-only ID ${row[oracleId]}`);
      console.log(`${label}: SQLite ${local.length}, Oracle ${remote.length}`);
    };
    // Oracle IDs in SQLite have a different column name from Oracle PKs.
    const scheduleLocal = localSchedules.map(x => ({...x, schedule_id: x.schedule_id, oracle_schedule_id: x.oracle_schedule_id}));
    const itemLocal = localItems.map(x => ({...x, checklist_item_id: x.checklist_item_id, checklist_item_name: x.checklist_item_name, oracle_checklist_item_id: x.oracle_item_id}));
    compare('SCHEDULE', scheduleLocal, schedules, 'schedule_id', 'SCHEDULE_ID', 'SQLITE_SCHEDULE_ID', 'TITLE', 'day', 'DAY');
    compare('CHECKLIST_ITEM', itemLocal, items, 'checklist_item_id', 'CHECKLIST_ITEM_ID', 'SQLITE_ITEM_ID', 'CHECKLIST_ITEM_NAME', 'day', 'ITEM_DAY', true);
  });
  console.log(problems ? `FAILED: ${problems} mismatches (nothing changed)` : 'PASS: All schedule/checklist IDs, names, dates, owners and checklist states match.');
  if (problems) process.exitCode = 2;
} catch (error) {
  console.error('AUDIT ERROR:', error.message);
  process.exitCode = 1;
} finally { db.close(); }
