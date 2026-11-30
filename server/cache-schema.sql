    CREATE TABLE IF NOT EXISTS weather_forecast_issues (
      grid_key TEXT NOT NULL,
      issued_at TEXT NOT NULL,
      items_json TEXT NOT NULL,
      fetched_at INTEGER NOT NULL,
      PRIMARY KEY (grid_key, issued_at)
    );
    CREATE TABLE IF NOT EXISTS weather_air_measurements (
      station TEXT NOT NULL,
      data_time TEXT NOT NULL,
      measurement_json TEXT NOT NULL,
      fetched_at INTEGER NOT NULL,
      PRIMARY KEY (station, data_time)
    );
    CREATE TABLE IF NOT EXISTS weather_air_checks (
      station TEXT PRIMARY KEY,
      checked_at INTEGER NOT NULL,
      ok INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS weather_responses (
      location_id TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      refreshed_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS weather_days (
      location_id TEXT NOT NULL,
      date TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      saved_at INTEGER NOT NULL,
      PRIMARY KEY (location_id, date)
    );
    CREATE TABLE IF NOT EXISTS weather_products (
      product_key TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      checked_at INTEGER NOT NULL,
      ok INTEGER NOT NULL
    );
