-- DayAir schema v2. Canonical relational tables; public raw caches are separate.
CREATE TABLE IF NOT EXISTS app_users (
  user_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  phone TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  oracle_user_id TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS location (
  location_id TEXT PRIMARY KEY,
  location_name TEXT NOT NULL,
  grid_x INTEGER NOT NULL,
  grid_y INTEGER NOT NULL,
  air_station TEXT NOT NULL,
  air_region TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS time_format (
  time_format_id INTEGER PRIMARY KEY,
  format TEXT NOT NULL UNIQUE CHECK (format IN ('24H', '12H'))
);
CREATE TABLE IF NOT EXISTS relation_type (
  relation_type INTEGER PRIMARY KEY,
  relation_type_name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS day (
  day TEXT PRIMARY KEY
);
CREATE TABLE IF NOT EXISTS settings (
  user_id TEXT PRIMARY KEY REFERENCES app_users(user_id) ON DELETE CASCADE,
  notification_enabled TEXT NOT NULL DEFAULT 'Y' CHECK (notification_enabled IN ('Y','N')),
  weather_notification_enabled TEXT NOT NULL DEFAULT 'Y' CHECK (weather_notification_enabled IN ('Y','N')),
  ai_recommendation_enabled TEXT NOT NULL DEFAULT 'Y' CHECK (ai_recommendation_enabled IN ('Y','N')),
  theme TEXT NOT NULL DEFAULT 'L' CHECK (theme IN ('L','D')),
  time_format_id INTEGER NOT NULL DEFAULT 1 REFERENCES time_format(time_format_id),
  location_id TEXT NOT NULL DEFAULT 'suwon' REFERENCES location(location_id)
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS schedule (
  schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  day TEXT NOT NULL REFERENCES day(day),
  record_type TEXT NOT NULL CHECK (record_type IN ('일정','메모')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  description TEXT,
  scheduled_time TEXT,
  is_important TEXT NOT NULL DEFAULT 'N' CHECK (is_important IN ('Y','N')),
  relation_type INTEGER REFERENCES relation_type(relation_type),
    source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user','ai')),
  oracle_schedule_id INTEGER UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (schedule_id, user_id, day),
  CHECK ((record_type = '메모' AND scheduled_time IS NULL AND is_important = 'N') OR
    (record_type = '일정' AND scheduled_time IS NOT NULL AND length(scheduled_time) = 5 AND
     substr(scheduled_time,3,1) = ':' AND substr(scheduled_time,1,2) BETWEEN '00' AND '23' AND
     substr(scheduled_time,4,2) BETWEEN '00' AND '59'))
);
CREATE INDEX IF NOT EXISTS schedule_user_day ON schedule(user_id, day);
CREATE TABLE IF NOT EXISTS checklist_item (
  checklist_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  day TEXT NOT NULL REFERENCES day(day),
  checklist_item_name TEXT NOT NULL CHECK (length(checklist_item_name) BETWEEN 1 AND 60),
  checklist_item_description TEXT,
  is_checked TEXT NOT NULL DEFAULT 'N' CHECK (is_checked IN ('Y','N')),
  source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user','ai')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (checklist_item_id, user_id, day)
);
CREATE INDEX IF NOT EXISTS checklist_user_day ON checklist_item(user_id, day);
CREATE TABLE IF NOT EXISTS schedule_item (
  schedule_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (schedule_id, item_id),
  FOREIGN KEY (schedule_id, user_id, day) REFERENCES schedule(schedule_id, user_id, day) ON DELETE CASCADE,
  FOREIGN KEY (item_id, user_id, day) REFERENCES checklist_item(checklist_item_id, user_id, day) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS schedule_item_item ON schedule_item(item_id);
CREATE TABLE IF NOT EXISTS weather_data (
  weather_id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL REFERENCES location(location_id),
  day TEXT NOT NULL REFERENCES day(day),
  forecast_issued_at TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  temperature REAL,
  humidity REAL CHECK (humidity BETWEEN 0 AND 100),
  precipitation REAL CHECK (precipitation >= 0),
  precip_probability REAL CHECK (precip_probability BETWEEN 0 AND 100),
  wind_speed REAL CHECK (wind_speed >= 0),
  weather_type TEXT,
  low_temperature REAL,
  high_temperature REAL,
  pm10 REAL CHECK (pm10 >= 0),
  pm25 REAL CHECK (pm25 >= 0),
  inputs_json TEXT NOT NULL CHECK (json_valid(inputs_json)),
  source_json TEXT NOT NULL CHECK (json_valid(source_json)),
  received_at INTEGER NOT NULL,
  UNIQUE (location_id, day, forecast_issued_at, input_hash)
);
CREATE INDEX IF NOT EXISTS weather_location_day ON weather_data(location_id, day);
CREATE TABLE IF NOT EXISTS mlp_prediction (
  prediction_id TEXT PRIMARY KEY,
  weather_id TEXT NOT NULL REFERENCES weather_data(weather_id),
  comfort_score REAL NOT NULL CHECK (comfort_score BETWEEN 0 AND 100),
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  features_json TEXT NOT NULL CHECK (json_valid(features_json)),
  result_json TEXT NOT NULL CHECK (json_valid(result_json)),
  predicted_at INTEGER NOT NULL,
  UNIQUE (weather_id, model_version, policy_version)
);
CREATE INDEX IF NOT EXISTS prediction_weather_time ON mlp_prediction(weather_id, predicted_at);
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  migrated_at INTEGER NOT NULL,
  backup_file TEXT
);
