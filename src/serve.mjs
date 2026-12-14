// Мінімальний статичний HTTP-сервер для браузерної версії тестів.
// Потрібен, бо браузер не завантажує .wasm і ES-модулі зі схеми file://.
// Запуск: node src/serve.mjs   ->   http://localhost:8080/web/
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, normalize, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm',
  '.json': 'application/json', '.css': 'text/css',
};
const port = Number(process.env.PORT) || 8080;

createServer(async (req, res) => {
  // POST /save?name=browser-xxx.csv - зберегти результати браузерного прогону в results/
  if (req.method === 'POST' && req.url.startsWith('/save')) {
    const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
    if (!/^[\w.-]+\.csv$/.test(name)) { res.writeHead(400).end('bad name'); return; }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    await writeFile(join(root, 'results', name), Buffer.concat(chunks));
    res.writeHead(200).end('saved results/' + name);
    return;
  }
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  if (!file.startsWith(normalize(root))) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Відкрийте http://localhost:${port}/web/`));
