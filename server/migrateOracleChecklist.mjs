
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import oracledb from 'oracledb';
import { withOracle } from './oracleDb.mjs';

const sqlite = new DatabaseSync('data/dayair.db');

function ensureSqliteColumn(name, type) {
  const columns = sqlite.prepare(
    'PRAGMA table_info(checklist_item)'
  ).all();

  if (!columns.some(column => column.name === name)) {
    sqlite.exec(
      `ALTER TABLE checklist_item ADD COLUMN ${name} ${type}`
    );
    console.log(`SQLite 컬럼 추가: ${name}`);
  }
}

async function migrateChecklist() {
  const backupDir = path.resolve('data/backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const backupPath = path.join(
    backupDir,
    `dayair-before-checklist-${Date.now()}.db`
  );

  sqlite.exec(
    `VACUUM INTO '${backupPath.replaceAll("'", "''")}'`
  );

  console.log('SQLite 백업 생성:', backupPath);

  ensureSqliteColumn('oracle_item_id', 'INTEGER');

  const items = sqlite.prepare(`
    SELECT
      c.checklist_item_id,
      c.user_id,
      c.day,
      c.checklist_item_name,
      c.is_checked,
      c.source,
      c.oracle_item_id,
      u.oracle_user_id
    FROM checklist_item c
    JOIN app_users u ON u.user_id = c.user_id
    ORDER BY c.checklist_item_id
  `).all();

  let inserted = 0;
  let linked = 0;

  for (const item of items) {
    if (!item.oracle_user_id) {
      throw new Error(
        `Oracle 사용자 ID 누락: SQLite 준비물 ${item.checklist_item_id}`
      );
    }

    await withOracle(async connection => {
      const existing = await connection.execute(
        `SELECT CHECKLIST_ITEM_ID, USER_ID
         FROM CHECKLIST_ITEM
         WHERE SQLITE_ITEM_ID = :sqliteId`,
        { sqliteId: item.checklist_item_id },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      let oracleItemId;

      if (existing.rows.length > 0) {
        const row = existing.rows[0];

        if (row.USER_ID !== item.oracle_user_id) {
          throw new Error(
            `준비물 소유자 불일치: ${item.checklist_item_id}`
          );
        }

        oracleItemId = row.CHECKLIST_ITEM_ID;
      } else {
        if (item.oracle_item_id != null) {
          throw new Error(
            `SQLite 연결 ID는 있지만 Oracle 준비물이 없음: ${item.checklist_item_id}`
          );
        }

        const result = await connection.execute(
          `INSERT INTO CHECKLIST_ITEM (
            CHECKLIST_ITEM_ID,
            CHECKLIST_ITEM_NAME,
            CHECKLIST_ITEM_DESCRIPTION,
            SQLITE_ITEM_ID,
            USER_ID,
            ITEM_DAY,
            IS_CHECKED,
            SOURCE
          ) VALUES (
            SEQ_CHECKLIST_ITEM.NEXTVAL,
            :itemName,
            NULL,
            :sqliteId,
            :userId,
            TO_DATE(:itemDay, 'YYYY-MM-DD'),
            :isChecked,
            :source
          )
          RETURNING CHECKLIST_ITEM_ID INTO :newId`,
          {
            itemName: item.checklist_item_name,
            sqliteId: item.checklist_item_id,
            userId: item.oracle_user_id,
            itemDay: item.day,
            isChecked: item.is_checked === 'Y' ? 'Y' : 'N',
            source: item.source === 'ai' ? 'ai' : 'user',
            newId: {
              dir: oracledb.BIND_OUT,
              type: oracledb.NUMBER
            }
          }
        );

        oracleItemId = result.outBinds.newId[0];
        await connection.commit();
        inserted++;
      }

      if (
        item.oracle_item_id != null &&
        Number(item.oracle_item_id) !== Number(oracleItemId)
      ) {
        throw new Error(
          `준비물 ID 연결 불일치: ${item.checklist_item_id}`
        );
      }

      sqlite.prepare(`
        UPDATE checklist_item
        SET oracle_item_id = ?
        WHERE checklist_item_id = ?
      `).run(oracleItemId, item.checklist_item_id);

      linked++;

      console.log(
        `SQLite 준비물 ${item.checklist_item_id} -> Oracle ${oracleItemId}`
      );
    });
  }

  // 실제 SQLite 연결이 존재하는 항목만 Oracle에 연결
  const relations = sqlite.prepare(`
    SELECT
      si.schedule_id,
      si.item_id,
      s.oracle_schedule_id,
      c.oracle_item_id,
      u.oracle_user_id
    FROM schedule_item si
    JOIN schedule s
      ON s.schedule_id = si.schedule_id
     AND s.user_id = si.user_id
    JOIN checklist_item c
      ON c.checklist_item_id = si.item_id
     AND c.user_id = si.user_id
    JOIN app_users u
      ON u.user_id = si.user_id
  `).all();

  let relationsLinked = 0;

  for (const relation of relations) {
    if (
      relation.oracle_schedule_id == null ||
      relation.oracle_item_id == null ||
      !relation.oracle_user_id
    ) {
      throw new Error(
        `일정-준비물 연결 ID 누락: 일정 ${relation.schedule_id}, 준비물 ${relation.item_id}`
      );
    }

    await withOracle(async connection => {
      const scheduleOwner = await connection.execute(
        `SELECT SCHEDULE_ID
         FROM SCHEDULE
         WHERE SCHEDULE_ID = :scheduleId
           AND USER_ID = :userId`,
        {
          scheduleId: relation.oracle_schedule_id,
          userId: relation.oracle_user_id
        }
      );

      if (scheduleOwner.rows.length !== 1) {
        throw new Error(
          `Oracle 일정 소유자 확인 실패: ${relation.schedule_id}`
        );
      }

      const existing = await connection.execute(
        `SELECT SCHEDULE_ID
         FROM SCHEDULE_ITEM
         WHERE SCHEDULE_ID = :scheduleId
           AND ITEM_ID = :itemId`,
        {
          scheduleId: relation.oracle_schedule_id,
          itemId: relation.oracle_item_id
        }
      );

      if (existing.rows.length === 0) {
        await connection.execute(
          `INSERT INTO SCHEDULE_ITEM (SCHEDULE_ID, ITEM_ID)
           VALUES (:scheduleId, :itemId)`,
          {
            scheduleId: relation.oracle_schedule_id,
            itemId: relation.oracle_item_id
          }
        );

        await connection.commit();
      }

      relationsLinked++;
    });
  }

  console.log(`신규 Oracle 준비물: ${inserted}개`);
  console.log(`SQLite ID 연결 확인: ${linked}개`);
  console.log(`일정-준비물 연결 확인: ${relationsLinked}개`);
}

try {
  await migrateChecklist();
  console.log('준비물 이전 완료!');
} catch (error) {
  console.error('준비물 이전 실패:', error.message);
  process.exitCode = 1;
} finally {
  sqlite.close();
}
