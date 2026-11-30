
import { loadEnv } from 'vite';
import { createApiHandler } from './server/apiServer.mjs';
import { createWeatherHandler } from './server/weatherServer.mjs';
import { createGemmaHandler } from './server/gemmaServer.mjs';

// Dev/preview middleware:
//   /api/weather -> KMA forecasts + AirKorea measurements (server-side serviceKey, cached)
//   /api/*       -> sign-up / login / CRUD backed by SQLite (DATABASE_PATH, default data/dayair.db)
const apiPlugin = mode => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };

  // Oracle 연결 함수에서도 .env 설정을 사용할 수 있도록 전달
  for (const key of [
    'ORACLE_CLIENT_LIB_DIR',
    'ORACLE_USER',
    'ORACLE_PASSWORD',
    'ORACLE_CONNECT_STRING'
  ]) {
    if (env[key] !== undefined) {
      process.env[key] = env[key];
    }
  }

  return {
    name: 'dayair-api',
    configureServer(server) {
      const weather = createWeatherHandler({ env });
      server.middlewares.use('/api/weather', weather);
      weather.startBackground();
      server.httpServer?.once('close', () => { void weather.stopBackground(); });
      server.middlewares.use('/api/ai', createGemmaHandler({ env }));
      server.middlewares.use('/api', createApiHandler({ env }));
    },
    configurePreviewServer(server) {
      const weather = createWeatherHandler({ env });
      server.middlewares.use('/api/weather', weather);
      weather.startBackground();
      server.httpServer?.once('close', () => { void weather.stopBackground(); });
      server.middlewares.use('/api/ai', createGemmaHandler({ env }));
      server.middlewares.use('/api', createApiHandler({ env }));
    },
  };
};

export default ({ mode }) => ({ esbuild: { jsx: 'automatic' }, plugins: [apiPlugin(mode)] });
