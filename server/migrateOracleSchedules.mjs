
import { DatabaseSync } from 'node:sqlite';
import oracledb from 'oracledb';
import { withOracle } from './oracleDb.mjs';

const sqlite = new DatabaseSync('data/dayair.db');

async function migrateSchedules() {
  const schedules = sqlite.prepare(`
    SELECT
      s.schedule_id,
      s.day,
      s.record_type,
      s.title,
      s.description,
      s.scheduled_time,
      s.is_important,
      s.relation_type,
      s.source,
      s.oracle_schedule_id,
      u.oracle_user_id
    FROM schedule s
    JOIN app_users u ON s.user_id = u.user_id
    ORDER BY s.schedule_id
  `).all();

  let migrated = 0;
  let linked = 0;

  for (const schedule of schedules) {
    if (!schedule.oracle_user_id) {
      throw new Error(
        `Oracle 사용자 ID 없음: SQLite 일정 ${schedule.schedule_id}`
      );
    }

    await withOracle(async (connection) => {
      const existing = await connection.execute(
        `SELECT SCHEDULE_ID, USER_ID
         FROM SCHEDULE
         WHERE SQLITE_SCHEDULE_ID = :sqliteId`,
        { sqliteId: schedule.schedule_id },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      let oracleId;

      if (existing.rows.length > 0) {
        const row = existing.rows[0];

        if (row.USER_ID !== schedule.oracle_user_id) {
          throw new Error(
            `일정 사용자 불일치: ${schedule.schedule_id}`
          );
        }

        oracleId = row.SCHEDULE_ID;
      } else {
        if (schedule.oracle_schedule_id != null) {
          throw new Error(
            `SQLite 연결 ID는 있지만 Oracle 일정이 없음: ${schedule.schedule_id}`
          );
        }

        try {
          await connection.execute(
            `MERGE INTO DAY d
             USING (
               SELECT TO_DATE(:scheduleDate, 'YYYY-MM-DD') AS target_day
               FROM DUAL
             ) src
             ON (d.DAY = src.target_day)
             WHEN NOT MATCHED THEN
               INSERT (DAY) VALUES (src.target_day)`,
            { scheduleDate: schedule.day }
          );

          const result = await connection.execute(
            `INSERT INTO SCHEDULE (
              SCHEDULE_ID,
              SQLITE_SCHEDULE_ID,
              TITLE,
              DESCRIPTION,
              IS_IMPORTANT,
              DAY,
              USER_ID,
              RELATION_TYPE,
              RECORD_TYPE,
              SCHEDULED_TIME,
              SOURCE
            ) VALUES (
              SEQ_SCHEDULE.NEXTVAL,
              :sqliteId,
              :title,
              :description,
              :important,
              TO_DATE(:scheduleDate, 'YYYY-MM-DD'),
              :userId,
              :relationType,
              :recordType,
              :scheduledTime,
              :source
            )
            RETURNING SCHEDULE_ID INTO :newId`,
            {
              sqliteId: schedule.schedule_id,
              title: schedule.title,
              description: schedule.description || null,
              important: schedule.is_important,
              scheduleDate: schedule.day,
              userId: schedule.oracle_user_id,
              relationType: schedule.relation_type ?? 1,
              recordType: schedule.record_type,
              scheduledTime: schedule.scheduled_time || null,
              source: schedule.source,
              newId: {
                dir: oracledb.BIND_OUT,
                type: oracledb.NUMBER
              }
            }
          );

          oracleId = result.outBinds.newId[0];

          await connection.commit();
          migrated++;
        } catch (error) {
          await connection.rollback();
          throw error;
        }
      }

      if (
        schedule.oracle_schedule_id != null &&
        Number(schedule.oracle_schedule_id) !== Number(oracleId)
      ) {
        throw new Error(
          `일정 ID 연결 불일치: ${schedule.schedule_id}`
        );
      }

      sqlite.prepare(`
        UPDATE schedule
        SET oracle_schedule_id = ?
        WHERE schedule_id = ?
      `).run(oracleId, schedule.schedule_id);

      linked++;
      console.log(
        `SQLite ${schedule.schedule_id} → Oracle ${oracleId}`
      );
    });
  }

  console.log(`Oracle 신규 이전: ${migrated}개`);
  console.log(`SQLite 연결 확인: ${linked}개`);
}

try {
  await migrateSchedules();
  console.log('일정·메모 이전 완료!');
} catch (error) {
  console.error('이전 실패:', error.message);
  process.exitCode = 1;
} finally {
  sqlite.close();
}
