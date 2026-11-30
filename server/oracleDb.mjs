
import oracledb from 'oracledb';

let initialized = false;

export function initializeOracle() {
  if (initialized) return;

  const libDir = process.env.ORACLE_CLIENT_LIB_DIR;

  if (!libDir) {
    throw new Error('ORACLE_CLIENT_LIB_DIR 환경변수가 없습니다.');
  }

  oracledb.initOracleClient({ libDir });
  initialized = true;
}

export async function withOracle(callback) {
  initializeOracle();

  const { ORACLE_USER, ORACLE_PASSWORD, ORACLE_CONNECT_STRING } = process.env;

  if (!ORACLE_USER || !ORACLE_PASSWORD || !ORACLE_CONNECT_STRING) {
    throw new Error('Oracle 접속 환경변수가 누락되었습니다.');
  }

  let connection;

  try {
    connection = await oracledb.getConnection({
      user: ORACLE_USER,
      password: ORACLE_PASSWORD,
      connectString: ORACLE_CONNECT_STRING
    });

    return await callback(connection);
  } finally {
    if (connection) await connection.close();
  }
}
export async function createOracleUser({ id, name, email, passwordHash }) {
  return withOracle(async (connection) => {
    try {
      await connection.execute(
        `INSERT INTO APP_USERS
         (USER_ID, NAME, EMAIL, PASSWORD)
         VALUES (:id, :name, :email, :password)`,
        {
          id,
          name,
          email,
          password: passwordHash
        }
      );

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  });
}
export async function findOracleUserByEmail(email) {
  return withOracle(async (connection) => {
    const result = await connection.execute(
      `SELECT USER_ID, NAME, EMAIL, PASSWORD
       FROM APP_USERS
       WHERE LOWER(EMAIL) = :email`,
      { email: email.toLowerCase() },
      { outFormat: 4002 }
    );

    const row = result.rows?.[0];
    if (!row) return null;

    return {
      id: row.USER_ID,
      name: row.NAME,
      email: row.EMAIL,
      password_hash: row.PASSWORD
    };
  });
}
export async function createOracleSchedule({
  title,
  description,
  important,
  date,
  userId,
  recordType,
  time,
  source,
sqliteScheduleId
}) {
  return withOracle(async (connection) => {
    try {
      // 일정 날짜가 DAY 테이블에 없으면 먼저 생성
      await connection.execute(
        `MERGE INTO DAY d
         USING (
           SELECT TO_DATE(:scheduleDate, 'YYYY-MM-DD') AS target_day
           FROM DUAL
         ) src
         ON (d.DAY = src.target_day)
         WHEN NOT MATCHED THEN
           INSERT (DAY) VALUES (src.target_day)`,
        { scheduleDate: date }
      );

      // Oracle 일정 등록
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
            :sqliteScheduleId,
          :title,
          :description,
          :important,
          TO_DATE(:scheduleDate, 'YYYY-MM-DD'),
          :userId,
          1,
          :recordType,
          :scheduledTime,
          :source
        )
        RETURNING SCHEDULE_ID INTO :newId`,
        {
          title,
          description: description || null,
          important: important ? 'Y' : 'N',
          scheduleDate: date,
          userId,
          recordType,
          scheduledTime: time || null,
          source: source || 'user',
          newId: {
            dir: oracledb.BIND_OUT,
            type: oracledb.NUMBER
          },
          sqliteScheduleId: sqliteScheduleId ?? null,
        }
      );    

      await connection.commit();

      return result.outBinds.newId[0];
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  });
}
export async function findOracleScheduleBySqliteId(sqliteScheduleId) {
  return withOracle(async (connection) => {
    const result = await connection.execute(
      `SELECT SCHEDULE_ID
       FROM SCHEDULE
       WHERE SQLITE_SCHEDULE_ID = :sqliteId`,
      { sqliteId: sqliteScheduleId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    return result.rows?.[0]?.SCHEDULE_ID ?? null;
  });
}

export async function updateOracleSchedule({
  oracleScheduleId,
  userId,
  title,
  description,
  important,
  date,
  recordType,
  time,
  source
}) {
  return withOracle(async (connection) => {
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
        { scheduleDate: date }
      );

      const result = await connection.execute(
        `UPDATE SCHEDULE
         SET TITLE = :title,
             DESCRIPTION = :description,
             IS_IMPORTANT = :important,
             DAY = TO_DATE(:scheduleDate, 'YYYY-MM-DD'),
             RECORD_TYPE = :recordType,
             SCHEDULED_TIME = :scheduledTime,
             SOURCE = :source
         WHERE SCHEDULE_ID = :oracleScheduleId
           AND USER_ID = :userId`,
        {
          oracleScheduleId,
          userId,
          title,
          description: description || null,
          important: important ? 'Y' : 'N',
          scheduleDate: date,
          recordType,
          scheduledTime: time || null,
          source: source || 'user'
        }
      );

      if (result.rowsAffected !== 1) {
        throw new Error('Oracle 수정 대상 일정을 찾을 수 없습니다.');
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  });
}

export async function deleteOracleSchedule({
  oracleScheduleId,
  userId
}) {
  return withOracle(async (connection) => {
    try {
      const result = await connection.execute(
        `DELETE FROM SCHEDULE
         WHERE SCHEDULE_ID = :oracleScheduleId
           AND USER_ID = :userId`,
        { oracleScheduleId, userId }
      );

      if (result.rowsAffected !== 1) {
        throw new Error('Oracle 삭제 대상 일정을 찾을 수 없습니다.');
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  });
}



// Checklist synchronization. SQLite ID is the stable idempotency key.
export async function createOracleChecklistItem({ sqliteItemId, userId, name, date, checked, source }) {
  return withOracle(async connection => {
    try {
      const existing = await connection.execute(
        `SELECT CHECKLIST_ITEM_ID, USER_ID FROM CHECKLIST_ITEM WHERE SQLITE_ITEM_ID=:sqliteId`,
        { sqliteId: sqliteItemId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      if (existing.rows.length) {
        if (existing.rows[0].USER_ID !== userId) throw new Error('Checklist owner mismatch');
        return existing.rows[0].CHECKLIST_ITEM_ID;
      }
      const result = await connection.execute(
        `INSERT INTO CHECKLIST_ITEM (CHECKLIST_ITEM_ID, CHECKLIST_ITEM_NAME,
          SQLITE_ITEM_ID, USER_ID, ITEM_DAY, IS_CHECKED, SOURCE)
         VALUES (SEQ_CHECKLIST_ITEM.NEXTVAL, :name, :sqliteId, :userId,
          TO_DATE(:itemDay,'YYYY-MM-DD'), :checked, :source)
         RETURNING CHECKLIST_ITEM_ID INTO :newId`,
        { name, sqliteId: sqliteItemId, userId, itemDay: date,
          checked: checked ? 'Y' : 'N', source: source === 'ai' ? 'ai' : 'user',
          newId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } });
      await connection.commit();
      return result.outBinds.newId[0];
    } catch (error) { await connection.rollback(); throw error; }
  });
}

export async function updateOracleChecklistItem({ oracleItemId, userId, name, date, checked, source }) {
  return withOracle(async connection => {
    try {
      const result = await connection.execute(
        `UPDATE CHECKLIST_ITEM SET CHECKLIST_ITEM_NAME=:name,
         ITEM_DAY=TO_DATE(:itemDay,'YYYY-MM-DD'), IS_CHECKED=:checked, SOURCE=:source
         WHERE CHECKLIST_ITEM_ID=:oracleItemId AND USER_ID=:userId`,
        { oracleItemId, userId, name, itemDay: date,
          checked: checked ? 'Y' : 'N', source: source === 'ai' ? 'ai' : 'user' });
      if (result.rowsAffected !== 1) throw new Error('Oracle checklist not found');
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
  });
}

export async function deleteOracleChecklistItem({ oracleItemId, userId }) {
  return withOracle(async connection => {
    try {
      const result = await connection.execute(
        `DELETE FROM CHECKLIST_ITEM WHERE CHECKLIST_ITEM_ID=:oracleItemId AND USER_ID=:userId`,
        { oracleItemId, userId });
      if (result.rowsAffected !== 1) throw new Error('Oracle checklist not found or linked');
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
  });
}

export async function replaceOracleScheduleItems({ oracleScheduleId, userId, oracleItemIds }) {
  return withOracle(async connection => {
    try {
      const owner = await connection.execute(
        `SELECT SCHEDULE_ID FROM SCHEDULE WHERE SCHEDULE_ID=:scheduleId AND USER_ID=:userId`,
        { scheduleId: oracleScheduleId, userId });
      if (owner.rows.length !== 1) throw new Error('Oracle schedule owner mismatch');
      for (const itemId of oracleItemIds) {
        const item = await connection.execute(
          `SELECT CHECKLIST_ITEM_ID FROM CHECKLIST_ITEM WHERE CHECKLIST_ITEM_ID=:itemId AND USER_ID=:userId`,
          { itemId, userId });
        if (item.rows.length !== 1) throw new Error('Oracle checklist owner mismatch');
      }
      await connection.execute(`DELETE FROM SCHEDULE_ITEM WHERE SCHEDULE_ID=:scheduleId`,
        { scheduleId: oracleScheduleId });
      for (const itemId of oracleItemIds) {
        await connection.execute(`INSERT INTO SCHEDULE_ITEM (SCHEDULE_ID,ITEM_ID) VALUES (:scheduleId,:itemId)`,
          { scheduleId: oracleScheduleId, itemId });
      }
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
  });
}
