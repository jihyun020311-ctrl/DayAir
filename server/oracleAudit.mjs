
 // Oracle DB 연동 전 안전 점검
 // SELECT 조회만 실행하며 기존 데이터를 변경하지 않습니다.

import oracledb from 'oracledb';

const {
  ORACLE_USER,
  ORACLE_PASSWORD,
  ORACLE_CONNECT_STRING,
  ORACLE_CLIENT_LIB_DIR
} = process.env;

if (
  ![
    ORACLE_USER,
    ORACLE_PASSWORD,
    ORACLE_CONNECT_STRING,
    ORACLE_CLIENT_LIB_DIR
  ].every(Boolean)
) {
  console.error('Oracle 환경변수가 설정되지 않았습니다.');
  process.exit(1);
}

try {
  oracledb.initOracleClient({
    libDir: ORACLE_CLIENT_LIB_DIR
  });
} catch (error) {
  console.error('Oracle Instant Client 초기화 실패:', error.message);
  process.exit(1);
}

let connection;

function printResult(title, rows) {
  console.log(`\n=== ${title} ===`);
  console.table(rows);
}

async function main() {
  try {
    connection = await oracledb.getConnection({
      user: ORACLE_USER,
      password: ORACLE_PASSWORD,
      connectString: ORACLE_CONNECT_STRING
    });

    console.log('Oracle DB 연결 성공!');
    console.log(
      'Oracle 모드:',
      oracledb.thin ? 'Thin' : 'Thick'
    );

    const run = async (sql) => {
      const result = await connection.execute(sql, [], {
        outFormat: oracledb.OUT_FORMAT_OBJECT
      });
      return result.rows;
    };

    // 1. Oracle 버전 확인
    try {
      printResult(
        'Oracle 버전',
        await run('SELECT banner FROM v$version WHERE ROWNUM = 1')
      );
    } catch {
      printResult(
        'Oracle 버전',
        await run(
          'SELECT version FROM product_component_version WHERE ROWNUM = 1'
        )
      );
    }

    // 2. 시퀀스 확인
    printResult(
      '시퀀스 목록',
      await run(
        'SELECT sequence_name FROM user_sequences ORDER BY sequence_name'
      )
    );

    // 3. 테이블별 데이터 개수
    const tables = [
      'APP_USERS',
      'SCHEDULE',
      'SCHEDULE_ITEM',
      'CHECKLIST_ITEM',
      'SETTINGS',
      'DAY',
      'RELATION_TYPE',
      'LOCATION',
      'TIME_FORMAT'
    ];

    const counts = [];

    for (const table of tables) {
      try {
        const rows = await run(
          `SELECT COUNT(*) AS N FROM ${table}`
        );
        counts.push({
          TABLE: table,
          ROWS: rows[0].N
        });
      } catch (error) {
        counts.push({
          TABLE: table,
          ERROR: error.code || error.message
        });
      }
    }

    printResult('테이블별 데이터 개수', counts);

    // 4. 일정 ID 범위
    printResult(
      'SCHEDULE ID 범위',
      await run(
        'SELECT MIN(SCHEDULE_ID) AS MIN_ID, MAX(SCHEDULE_ID) AS MAX_ID FROM SCHEDULE'
      )
    );

    // 5. 준비물 ID 범위
    printResult(
      'CHECKLIST_ITEM ID 범위',
      await run(
        'SELECT MIN(CHECKLIST_ITEM_ID) AS MIN_ID, MAX(CHECKLIST_ITEM_ID) AS MAX_ID FROM CHECKLIST_ITEM'
      )
    );

    // 6. 외래키 참조 테이블 값 확인
    for (const table of [
      'RELATION_TYPE',
      'LOCATION',
      'TIME_FORMAT'
    ]) {
      try {
        printResult(
          `${table} 데이터`,
          await run(
            `SELECT * FROM ${table} WHERE ROWNUM <= 10`
          )
        );
      } catch (error) {
        console.error(
          `${table} 조회 실패:`,
          error.message
        );
      }
    }

    // 7. 트리거 확인
    printResult(
      '트리거 목록',
      await run(`
        SELECT
          trigger_name,
          table_name,
          status
        FROM user_triggers
        WHERE table_name IN (
          'APP_USERS',
          'SCHEDULE',
          'CHECKLIST_ITEM',
          'SETTINGS'
        )
        ORDER BY table_name, trigger_name
      `)
    );

    console.log('\nOracle 점검 완료!');
  } catch (error) {
    console.error('Oracle 점검 실패:', error.message);
    process.exitCode = 1;
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

await main();
