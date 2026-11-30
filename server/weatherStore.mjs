// Shared public weather only. User/account tables are never queried here.
export function createWeatherStore(db) {
  const q = {
    issue: db.prepare('SELECT items_json, fetched_at FROM weather_forecast_issues WHERE grid_key = ? AND issued_at = ?'),
    saveIssue: db.prepare('INSERT INTO weather_forecast_issues (grid_key, issued_at, items_json, fetched_at) VALUES (?, ?, ?, ?) ON CONFLICT(grid_key, issued_at) DO NOTHING'),
    air: db.prepare('SELECT measurement_json, fetched_at FROM weather_air_measurements WHERE station = ? ORDER BY data_time DESC LIMIT 48'),
    saveAir: db.prepare('INSERT INTO weather_air_measurements (station, data_time, measurement_json, fetched_at) VALUES (?, ?, ?, ?) ON CONFLICT(station, data_time) DO UPDATE SET measurement_json = excluded.measurement_json, fetched_at = excluded.fetched_at'),
    check: db.prepare('SELECT checked_at, ok FROM weather_air_checks WHERE station = ?'),
    saveCheck: db.prepare('INSERT INTO weather_air_checks (station, checked_at, ok) VALUES (?, ?, ?) ON CONFLICT(station) DO UPDATE SET checked_at = excluded.checked_at, ok = excluded.ok'),
    response: db.prepare('SELECT payload_json, refreshed_at FROM weather_responses WHERE location_id = ?'),
    saveResponse: db.prepare('INSERT INTO weather_responses (location_id, payload_json, refreshed_at) VALUES (?, ?, ?) ON CONFLICT(location_id) DO UPDATE SET payload_json = excluded.payload_json, refreshed_at = excluded.refreshed_at'),
    saveDay: db.prepare('INSERT INTO weather_days (location_id, date, payload_json, saved_at) VALUES (?, ?, ?, ?) ON CONFLICT(location_id, date) DO UPDATE SET payload_json = excluded.payload_json, saved_at = excluded.saved_at'),
    history: db.prepare('SELECT date, payload_json FROM weather_days WHERE location_id = ? AND date >= ? AND date < ? ORDER BY date'),
    product: db.prepare('SELECT payload_json, checked_at, ok FROM weather_products WHERE product_key = ?'),
    saveProduct: db.prepare('INSERT INTO weather_products (product_key, payload_json, checked_at, ok) VALUES (?, ?, ?, ?) ON CONFLICT(product_key) DO UPDATE SET payload_json = excluded.payload_json, checked_at = excluded.checked_at, ok = excluded.ok'),
    locations: db.prepare('SELECT location_id FROM weather_responses'),
  };
  return {
    db, // Keep Node 22's SQLite connection alive with its statements.
    getIssue(grid, issue) { const row = q.issue.get(grid, issue); return row ? { items: JSON.parse(row.items_json), fetchedAt: row.fetched_at } : null; },
    saveIssue(grid, issue, items, at) { q.saveIssue.run(grid, issue, JSON.stringify(items), at); },
    getAir(station) { return q.air.all(station).map(row => ({ ...JSON.parse(row.measurement_json), fetchedAt: row.fetched_at })); },
    saveAir(station, rows, at) {
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const row of rows) {
          if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(row.dataTime || '')) continue;
          const numeric = name => { const text = String(row[name] ?? '').trim(); return /^\d+(\.\d+)?$/.test(text) ? text : null; };
          const flag = name => typeof row[name] === 'string' && row[name].trim() ? row[name].slice(0, 100) : null;
          const clean = { dataTime: row.dataTime, pm10Value: numeric('pm10Value'), pm25Value: numeric('pm25Value'), pm10Flag: flag('pm10Flag'), pm25Flag: flag('pm25Flag') };
          q.saveAir.run(station, clean.dataTime, JSON.stringify(clean), at);
        }
        q.saveCheck.run(station, at, 1);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    getAirCheck(station) { return q.check.get(station) ?? null; },
    failAirCheck(station, at) { q.saveCheck.run(station, at, 0); },
    getResponse(locationId) { const row = q.response.get(locationId); return row ? { at: row.refreshed_at, body: JSON.parse(row.payload_json) } : null; },
    saveResponse(locationId, body, at, currentDays) {
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const [date, day] of Object.entries(currentDays)) {
          const saved = { ...day, forecastIssuedAt: day.forecastIssuedAt || body.forecastIssuedAt, receivedAt: day.receivedAt || body.updatedAt };
          q.saveDay.run(locationId, date, JSON.stringify(saved), at);
        }
        q.saveResponse.run(locationId, JSON.stringify(body), at);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    getHistory(locationId, since, today) {
      return Object.fromEntries(q.history.all(locationId, since, today).map(row => [row.date, { ...JSON.parse(row.payload_json), archived: true }]));
    },
    getProduct(key) { const row = q.product.get(key); return row ? { rows: JSON.parse(row.payload_json), checkedAt: row.checked_at, ok: Boolean(row.ok) } : null; },
    saveProduct(key, rows, at, ok = true) { q.saveProduct.run(key, JSON.stringify(rows), at, Number(ok)); },
    listLocations() { return q.locations.all().map(row => row.location_id); },
  };
}
