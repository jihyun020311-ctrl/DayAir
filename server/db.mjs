// SQLite runtime for the shared DayAir v2 logical schema.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { initializeSchema } from './schemaV2.mjs';

export function openDb(file = 'data/dayair.db') {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
    initializeSchema(db, file);
    return db;
  } catch (error) { db.close(); throw error; }
}
