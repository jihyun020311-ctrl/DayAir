import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { LOCATIONS } from '../src/locations.js';

export const SCHEMA_VERSION = 2;
export const schemaSql = fs.readFileSync(new URL('./sqlite-schema.sql', import.meta.url), 'utf8');
export const cacheSql = fs.readFileSync(new URL('./cache-schema.sql', import.meta.url), 'utf8');
export const weatherKey = (locationId, day, issue, inputHash) => createHash('sha256').update(JSON.stringify([locationId, day, issue, inputHash])).digest('hex');
export const referenceRows = {
  location: LOCATIONS.map(l=>[l.id,l.name,l.nx,l.ny,l.airStation,l.airRegion]),
  time_format: [[1,'24H'],[2,'12H']],
  relation_type: [[1,'Family'],[2,'Friends'],[3,'Colleagues'],[4,'Professor'],[5,'Partner']],
};

function seed(db) {
  const insert = db.prepare('INSERT INTO location(location_id,location_name,grid_x,grid_y,air_station,air_region) VALUES (?,?,?,?,?,?) ON CONFLICT(location_id) DO NOTHING');
  for (const row of referenceRows.location) insert.run(...row);
  for (const name of ['time_format','relation_type']) {
    const statement=db.prepare(`INSERT OR IGNORE INTO ${name} VALUES (?,?)`);
    for (const row of referenceRows[name]) statement.run(...row);
  }
}

export function initializeSchema(db, file = ':memory:') {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  if (version > SCHEMA_VERSION) throw new Error('DATABASE_SCHEMA_NEWER_THAN_APP');
  // The nationwide location catalogue can grow without changing the schema version.
  // Existing databases must receive new FK parent rows on every startup.
  if (version === SCHEMA_VERSION) {
    db.exec("BEGIN IMMEDIATE");
    try {
      seed(db);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return;
  }
  const legacy = Boolean(db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='users'").get());
  let backup = null;
  if (legacy && file !== ':memory:') {
    // SQLite creates a consistent snapshot including committed WAL contents. Never copy a live .db alone.
    const dir = path.join(path.dirname(path.resolve(file)), 'backups');
    fs.mkdirSync(dir, { recursive: true });
    backup = path.join(dir, `schema-v1-${randomUUID()}.db`);
    db.exec(`VACUUM INTO '${backup.replaceAll("'", "''")}'`);
  }
  db.function('dayair_weather_key', { deterministic: true }, weatherKey);
  db.exec('PRAGMA foreign_keys=OFF; BEGIN IMMEDIATE');
  try {
    // Recheck after obtaining the writer lock: two app connections must not migrate the same file twice.
    if (db.prepare('PRAGMA user_version').get().user_version === SCHEMA_VERSION) { db.exec('COMMIT'); return; }
    if (legacy) db.exec('ALTER TABLE sessions RENAME TO legacy_sessions');
    db.exec(schemaSql); db.exec(cacheSql); seed(db);
    if (legacy) db.exec(`
      INSERT INTO app_users(user_id,name,email,password_hash,created_at)
        SELECT CAST(id AS TEXT),name,email,password_hash,created_at FROM users;
      INSERT INTO settings(user_id,location_id)
        SELECT CAST(u.id AS TEXT),COALESCE(p.location_id,'suwon') FROM users u LEFT JOIN user_preferences p ON p.user_id=u.id;
      INSERT INTO sessions(token_hash,user_id,expires_at) SELECT token_hash,CAST(user_id AS TEXT),expires_at FROM legacy_sessions;
      INSERT OR IGNORE INTO day(day) SELECT date FROM entries UNION SELECT date FROM preparations UNION SELECT date FROM weather_days UNION SELECT target_date FROM mlp_predictions;
      INSERT INTO schedule(schedule_id,user_id,day,record_type,title,scheduled_time,is_important,created_at)
        SELECT id,CAST(user_id AS TEXT),date,type,text,CASE WHEN type='일정' THEN time ELSE NULL END,
          CASE WHEN type='일정' AND important<>0 THEN 'Y' ELSE 'N' END,created_at FROM entries;
      INSERT INTO checklist_item(checklist_item_id,user_id,day,checklist_item_name,is_checked,source,created_at)
        SELECT id,CAST(user_id AS TEXT),date,text,CASE WHEN checked<>0 THEN 'Y' ELSE 'N' END,source,created_at FROM preparations;
      INSERT OR IGNORE INTO weather_data(weather_id,location_id,day,forecast_issued_at,input_hash,temperature,humidity,
        precip_probability,wind_speed,weather_type,low_temperature,high_temperature,pm10,pm25,inputs_json,source_json,received_at)
        SELECT dayair_weather_key(location_id,target_date,forecast_issued_at,input_hash),location_id,target_date,forecast_issued_at,input_hash,
          json_extract(inputs_json,'$.temperature'),json_extract(inputs_json,'$.humidity'),json_extract(inputs_json,'$.precipProb'),
          json_extract(inputs_json,'$.windSpeed'),json_extract(inputs_json,'$.weather'),json_extract(inputs_json,'$.low'),json_extract(inputs_json,'$.high'),
          json_extract(inputs_json,'$.pm10'),json_extract(inputs_json,'$.pm25'),inputs_json,source_json,created_at FROM mlp_predictions;
      INSERT INTO mlp_prediction(prediction_id,weather_id,comfort_score,model_name,model_version,policy_version,features_json,result_json,predicted_at)
        SELECT id,dayair_weather_key(location_id,target_date,forecast_issued_at,input_hash),json_extract(result_json,'$.score')*100,
          'DayAir outdoor MLP',model_version,policy_version,features_json,result_json,created_at FROM mlp_predictions;
      DROP TABLE entries; DROP TABLE preparations; DROP TABLE user_preferences; DROP TABLE legacy_sessions; DROP TABLE users; DROP TABLE mlp_predictions;
    `);
    if (db.prepare('PRAGMA foreign_key_check').all().length) throw new Error('MIGRATION_FOREIGN_KEY_CHECK_FAILED');
    db.prepare('INSERT INTO schema_migrations(version,migrated_at,backup_file) VALUES (?,?,?)').run(SCHEMA_VERSION,Date.now(),backup);
    db.exec(`PRAGMA user_version=${SCHEMA_VERSION}; COMMIT`);
  } catch (error) { db.exec('ROLLBACK'); throw error; }
  finally { db.exec('PRAGMA foreign_keys=ON'); }
}
