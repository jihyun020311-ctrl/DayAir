// Production server: serves the built app (dist/), weather and the auth/CRUD API.
//   npm run build && npm run serve
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiHandler } from './apiServer.mjs';
import { createWeatherHandler } from './weatherServer.mjs';
import { createGemmaHandler } from './gemmaServer.mjs';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2' };
const weather = createWeatherHandler();
const gemma = createGemmaHandler();
const api = createApiHandler(); // sign-up / login / CRUD (SQLite)

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/api/weather') return weather(req, res);
  if (pathname.startsWith('/api/ai/')) return gemma(req, res);
  if (pathname.startsWith('/api/')) return api(req, res);
  let file = path.join(dist, path.normalize(decodeURIComponent(pathname)));
  if (!file.startsWith(dist)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html'); // SPA fallback
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const port = Number(process.env.PORT) || 8080;
server.listen(port, '127.0.0.1', () => console.log(`DayAir on http://127.0.0.1:${port}`));
weather.startBackground();
server.once('close', () => { void weather.stopBackground(); });
