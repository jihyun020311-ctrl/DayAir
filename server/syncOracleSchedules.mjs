
import { DatabaseSync } from 'node:sqlite';
import {
  createOracleSchedule,
  findOracleScheduleBySqliteId
} from './oracleDb.mjs';

const sqlite = new DatabaseSync('data/dayair.db');

async function syncSchedules() {
  const rows = sqlite.prepare(`
    SELECT
      s.schedule_id,
      s.day,
      s.record_type,
      s.title,
      s.description,
      s.scheduled_time,
      s.is_important,
      s.source,
      u.oracle_user_id
    FROM schedule s
    JOIN app_users u ON s.user_id = u.user_id
    WHERE s.oracle_schedule_id IS NULL
    ORDER BY s.schedule_id
  `).all();

  console.log('동기화 대상:', rows.length);

  for (const row of rows) {
    if (!row.oracle_user_id) {
      throw new Error(
        `Oracle 사용자 연결 없음: 일정 ${row.schedule_id}`
      );
    }

    let oracleId = await findOracleScheduleBySqliteId(
      row.schedule_id
    );

    if (oracleId == null) {
      oracleId = await createOracleSchedule({
        sqliteScheduleId: row.schedule_id,
        title: row.title,
        description: row.description,
        important: row.is_important === 'Y',
        date: row.day,
        userId: row.oracle_user_id,
        recordType: row.record_type,
        time: row.scheduled_time,
        source: row.source
      });
    }

    const result = sqlite.prepare(`
      UPDATE schedule
      SET oracle_schedule_id = ?
      WHERE schedule_id = ?
        AND oracle_schedule_id IS NULL
    `).run(oracleId, row.schedule_id);

    if (result.changes !== 1) {
      throw new Error(
        `SQLite 일정 연결 실패: ${row.schedule_id}`
      );
    }

    console.log(
      `SQLite ${row.schedule_id} → Oracle ${oracleId}`
    );
  }

  console.log('Oracle 일정 동기화 완료!');
}

try {
  await syncSchedules();
} catch (error) {
  console.error('동기화 오류:', error.message);
  process.exitCode = 1;
} finally {
  sqlite.close();
}
