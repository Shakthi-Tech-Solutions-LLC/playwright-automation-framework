import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { argv } from 'node:process';
import { log } from 'node:console';
import { review, commitReview } from './store.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const token = randomBytes(24).toString('hex');
const html = read('../comparison/viewer.html')
  .replace("default-src 'none';", "default-src 'none'; connect-src 'self';")
  .replace('<title>Visual comparison', '<title>Visual Review Studio')
  .replace('<strong>Visual comparison</strong', '<strong>Visual Review Studio</strong')
  .replace('</header>', () => '</header>' + read('studio.html'))
  .replace('</html>', () => read('controls.html') + '</html>');
const server = createServer(async (req, res) => {
  const host = '127.0.0.1:' + server.address().port;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.headers.host !== host) return res.writeHead(403).end();
  try {
    if (req.method === 'GET' && req.url === '/') {
      const { items, events, undo, revision } = await review();
      const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
      const page = html
        .replace('<!--STATE-->', () => json({ events, undo, revision, token }))
        .replace('<!--COMPARISONS-->', () => json(items));
      return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page);
    }
    if (
      req.method !== 'POST' ||
      req.url !== '/review' ||
      req.headers.origin !== 'http://' + host ||
      req.headers['x-review-token'] !== token ||
      req.headers['content-type'] !== 'application/json'
    )
      return res.writeHead(403).end();
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 65536) return res.writeHead(413).end();
    }
    commitReview(await review(), JSON.parse(body));
    return res.writeHead(204).end();
  } catch (error) {
    res
      .writeHead(409, { 'Content-Type': 'text/plain' })
      .end(error.code ? 'Check the local report and baseline files.' : error.message);
  }
});
server.listen(Number(argv[2] ?? 9477), '127.0.0.1', () =>
  log('Visual Review Studio http://127.0.0.1:' + server.address().port),
);
