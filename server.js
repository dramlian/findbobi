// Tiny static server, local machine only.  node server.js  ->  http://localhost:1980
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +process.env.PORT || 1980, ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };
http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT + path.sep) || !MIME[path.extname(f)]) { res.writeHead(404); return res.end('not found'); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)], 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, 'localhost', () => console.log(`Neon Harbour running at http://localhost:${PORT}`));
