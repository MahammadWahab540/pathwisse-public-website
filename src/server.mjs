import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle, scheduled } from './service.mjs';

// A .env file beside package.json is read when there is one. Real environment variables win.
if (existsSync('.env')) process.loadEnvFile('.env');
const env = process.env, port = Number(env.PORT || 4173), root = fileURLToPath(new URL('../public/', import.meta.url));
const types = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
// The service only passes names from its own list, so a request cannot reach outside public/.
const asset = async p => { try { return new Response(await readFile(root + p.slice(1)), { headers: { 'Content-Type': types[extname(p)] || 'application/octet-stream' } }); } catch { return new Response('Not found', { status: 404 }); } };

const server = http.createServer(async (req, res) => {
  try {
    const max = req.url.startsWith('/api/admin/') ? 4.5 * 1024 * 1024 : 16000, chunks = []; let bytes = 0;
    for await (const c of req) { bytes += c.length; if (bytes > max) { res.writeHead(413, { 'Content-Type': 'application/json', Connection: 'close' }); res.end('{"message":"That is too large."}'); return; } chunks.push(c); }
    const proxied = env.TRUST_PROXY === '1', proto = proxied && req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    const url = new URL(req.url, `${proto}://${req.headers.host || 'localhost:' + port}`);
    const ip = (proxied && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
    const r = await handle(new Request(url, { method: req.method, headers: req.headers, ...(['GET', 'HEAD'].includes(req.method) ? {} : { body: Buffer.concat(chunks) }) }), { ...env, CLIENT_IP: ip }, asset);
    const headers = Object.fromEntries(r.headers), cookies = r.headers.getSetCookie();
    if (cookies.length) headers['set-cookie'] = cookies;
    res.writeHead(r.status, headers); res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(JSON.stringify({ event: 'server_error', error: e.name })); if (!res.headersSent) res.writeHead(500); res.end('Server error'); }
});
server.listen(port, '0.0.0.0', () => console.log(`Pathwisse on http://localhost:${port}${env.DATABASE_URL ? ', content studio at /admin' : ' (no database: the site is read-only)'}`));
if (env.DATABASE_URL) setInterval(() => scheduled(env).catch(e => console.error(JSON.stringify({ event: 'schedule_failed', error: e.name, code: e.code }))), 60000).unref();
