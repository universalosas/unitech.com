import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { redirectMap } from './redirects.mjs';
const root = path.resolve(process.env.SERVE_DIST ? 'dist' : '.');
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2', '.png':'image/png', '.txt':'text/plain', '.xml':'application/xml' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    const redirect = Object.hasOwn(redirectMap, pathname.slice(1)) ? redirectMap[pathname.slice(1)] : null;
    if (redirect) {
      res.writeHead(301, { Location: `/${redirect}${url.search}` });
      res.end();
      return;
    }
    const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    const relative = path.relative(root, file);
    if (relative.startsWith('..') || path.isAbsolute(relative) || relative.split(path.sep).some(p => p.startsWith('.')) || !['.html', ...Object.keys(types)].includes(path.extname(file))) {
      res.writeHead(404); res.end('Not found'); return;
    }
    await stat(file);
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-cache', 'X-Content-Type-Options':'nosniff' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type':'text/html; charset=utf-8' });
    res.end(await readFile(path.join(root, '404.html')).catch(() => 'Page not found'));
  }
});
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => console.log('UniTech preview: http://127.0.0.1:4173'));
