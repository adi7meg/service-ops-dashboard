const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { getDashboard, services, dates } = require('./src/data');
const root = path.join(__dirname, 'public');
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/dashboard') {
    const payload = getDashboard({ service: url.searchParams.get('service') || 'all', from: url.searchParams.get('from') || '', to: url.searchParams.get('to') || '', q: url.searchParams.get('q') || '' });
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(JSON.stringify({ ...payload, services, date_range: { from: dates[0], to: dates.at(-1) } }));
  }
  const requestPath = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.resolve(root, `.${requestPath}`);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (error, content) => {
    if (error) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(content);
  });
});
const port = Number(process.env.PORT) || 3000;
server.listen(port, () => console.log(`Service Ops is ready at http://localhost:${port}`));
