import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { fromPglite, database } from '../src/db.mjs';
import { migrate, seed, createUser } from '../src/cms/setup.mjs';
import { handle } from '../src/service.mjs';

const types = { css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
export const asset = async path => { try { return new Response(await readFile(new URL('../public' + path, import.meta.url)), { headers: { 'Content-Type': types[path.split('.').pop()] || 'application/octet-stream' } }); } catch { return new Response('Not found', { status: 404 }); } };
export const site = (env = {}) => (path, init) => handle(new Request('http://localhost' + path, init), env, asset);
export async function cms(extra = {}) {
  // Embedded Postgres by default. TEST_DATABASE_URL points the same tests at an empty database on a real server.
  const lite = !process.env.TEST_DATABASE_URL && new PGlite(); if (lite) await lite.waitReady;
  const db = lite ? fromPglite(lite) : await database({ DATABASE_URL: process.env.TEST_DATABASE_URL }), sql = f => readFile(new URL('../db/' + f, import.meta.url), 'utf8');
  const files = { base: await sql('0002_aws_postgres.sql'), cms: await sql('0003_cms.sql') };
  await migrate(db, files); await seed(db);
  await createUser(db, { email: 'admin@example.com', name: 'Asha', password: 'three quiet rivers', role: 'admin' });
  await createUser(db, { email: 'editor@example.com', name: 'Eli', password: 'seven paper boats', role: 'editor' });
  const env = { DB: db, DATABASE_URL: 'test-' + Math.random(), MAIL_MODE: 'outbox', SITE_URL: 'http://localhost', ...extra }, go = site(env);
  const post = (path, body, headers = {}, method = 'POST') => go(path, { method, headers: { 'content-type': 'application/json', origin: 'http://localhost', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const as = async (email, password) => {
    const r = await post('/api/admin/login', { email, password });
    if (r.status !== 200) throw Error('login ' + r.status);
    const cookie = r.headers.get('set-cookie').split(';')[0];
    const call = async (method, path, body, headers = {}) => { const x = await go('/api/admin/' + path, { method, headers: { cookie, ...(method === 'GET' ? {} : { origin: 'http://localhost', 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body) }); const type = x.headers.get('content-type') || ''; return { status: x.status, headers: x.headers, body: type.includes('json') ? await x.json() : await x.text() }; };
    return { cookie, get: p => call('GET', p), post: (p, b = {}, h) => call('POST', p, b, h), put: (p, b, h) => call('PUT', p, b, h), del: p => call('DELETE', p) };
  };
  return { env, db, files, go, post, as, admin: () => as('admin@example.com', 'three quiet rivers'), editor: () => as('editor@example.com', 'seven paper boats'), close: () => db.close() };
}
