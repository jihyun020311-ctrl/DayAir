
import oracledb from 'oracledb';

// Oracle Instant Client 19.32
oracledb.initOracleClient({
  libDir: 'C:\\Users\\Admin\\Downloads\\instantclient-basic-windows.x64-19.32.0.0.0dbru (1)\\instantclient_19_32'
});

async function testOracle() {
  let connection;

  try {
    console.log('Oracle DB 연결 시도 중...');

    connection = await oracledb.getConnection({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECT_STRING
    });

    console.log('✅ Oracle DB 연결 성공!');
    console.log('Oracle 모드:', oracledb.thin ? 'Thin' : 'Thick');

    const result = await connection.execute(
      'SELECT SYSDATE AS CURRENT_TIME FROM DUAL',
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    console.log('DB 서버 시간:', result.rows[0].CURRENT_TIME);

    const tables = await connection.execute(
      `SELECT table_name
       FROM user_tables
       WHERE table_name IN (
         'APP_USERS',
         'SCHEDULE',
         'SCHEDULE_ITEM',
         'CHECKLIST_ITEM',
         'SETTINGS',
         'WEATHER_DATA'
       )
       ORDER BY table_name`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    console.log(
      'DayAir 테이블:',
      tables.rows.map(row => row.TABLE_NAME)
    );

  } catch (error) {
    console.error('❌ Oracle DB 연결 실패');
    console.error('오류 코드:', error.code);
    console.error('오류 메시지:', error.message);
    process.exitCode = 1;

  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

testOracle();
