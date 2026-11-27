#!/usr/bin/env node
// Minimal static server for the viewer. Browsers refuse ES modules from
// file://, and the viewer imports the package straight from /src.
//
//   npm run viewer            → http://localhost:5173/viewer/
//   PORT=8080 npm run viewer

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.env.PORT ?? 5173);
const SERVED = ['viewer', 'src'];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

async function resolveFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const target = resolve(join(ROOT, decoded));
  const top = target.slice(ROOT.length + 1).split(sep)[0];
  if (!target.startsWith(ROOT + sep) || !SERVED.includes(top)) return null;
  const info = await stat(target).catch(() => null);
  if (!info) return null;
  return info.isDirectory() ? join(target, 'index.html') : target;
}

createServer(async (req, res) => {
  if (req.url === '/' || req.url === '/viewer') {
    res.writeHead(302, { Location: '/viewer/' });
    res.end();
    return;
  }
  try {
    const file = await resolveFile(req.url);
    if (!file) throw Object.assign(new Error('not found'), { code: 'ENOENT' });
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain' });
    res.end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Calendar viewer: http://localhost:${PORT}/viewer/`);
});
