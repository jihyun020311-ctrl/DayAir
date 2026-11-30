import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { withOracle } from './oracleDb.mjs';

const sqlite = new DatabaseSync('data/dayair.db');

try {
  const users = sqlite.prepare(`
    SELECT user_id, name, email, password_hash, oracle_user_id
    FROM app_users
    WHERE user_id IN (
      SELECT DISTINCT user_id FROM schedule
    )
  `).all();

  for (const user of users) {
    await withOracle(async (connection) => {
      const existing = await connection.execute(
        `SELECT USER_ID, PASSWORD
         FROM APP_USERS
         WHERE LOWER(EMAIL) = LOWER(:email)`,
        { email: user.email },
        { outFormat: 4002 }
      );

      let oracleId;

      if (existing.rows.length > 1) {
        throw new Error(
          `Oracle에 동일한 이메일 계정이 여러 개 있습니다: ${user.email}`
        );
      }

      if (existing.rows.length === 1) {
        const row = existing.rows[0];

        if (row.PASSWORD !== user.password_hash) {
          throw new Error(
            `기존 Oracle 계정의 비밀번호 해시가 일치하지 않습니다: ${user.email}`
          );
        }

        oracleId = row.USER_ID;
        console.log('기존 Oracle 계정 확인:', user.email);
      } else {
        if (user.oracle_user_id) {
          throw new Error(
            `SQLite에 연결 ID가 있지만 Oracle 계정을 찾을 수 없습니다: ${user.email}`
          );
        }

        oracleId = randomBytes(10).toString('hex');

        await connection.execute(
          `INSERT INTO APP_USERS
           (USER_ID, NAME, EMAIL, PASSWORD, CREATED_AT)
           VALUES (:id, :name, :email, :password, SYSTIMESTAMP)`,
          {
            id: oracleId,
            name: user.name,
            email: user.email,
            password: user.password_hash
          }
        );

        await connection.commit();
        console.log('Oracle 계정 생성:', user.email);
      }

      if (user.oracle_user_id && user.oracle_user_id !== oracleId) {
        throw new Error(
          `Oracle 사용자 ID 불일치: ${user.email}`
        );
      }

      sqlite.prepare(`
        UPDATE app_users
        SET oracle_user_id = ?
        WHERE user_id = ?
      `).run(oracleId, user.user_id);

      console.log('SQLite 연결 완료:', user.email);
    });
  }

  console.log('사용자 이전 완료!');
} finally {
  sqlite.close();
}