/*
 * Local dev server, zero dependencies: `node dev-server.js` (or `npm run dev`).
 * Serves the static files and runs api/extract.js the same way Vercel does.
 * Reads GEMINI_API_KEY / GEMINI_MODEL from the environment or from a local .env file (never committed).
 * Not used in production; Vercel serves the static files and the function itself.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;

for (const name of ['.env.local', '.env']) {
  const p = path.join(ROOT, name);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
};
const PRIVATE = /^(\.env|\.git|node_modules|dev-server\.js|tests|api)(\/|$)/;

const extract = require('./api/extract.js');

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/extract') {
    try {
      await extract(req, res);
    } catch (e) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'server' }));
    }
    return;
  }
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (!rel || rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep) || PRIVATE.test(rel)) {
    res.statusCode = 404;
    return res.end('Not found');
  }
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(buf);
  });
}).listen(PORT, () => {
  const ready = process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL;
  console.log(`Net Ojol running at http://localhost:${PORT}`);
  console.log(ready ? 'AI extraction: configured' : 'AI extraction: not configured (sample mode and manual entry still work)');
});
