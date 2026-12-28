/**
 * One small database interface for every host: { query(text, params), tx(fn), close() }.
 * PostgreSQL through `pg` in production, PGlite (`DATABASE_URL=pglite:./.data/db`) for local work.
 * Hosts may pass their own through env.DB, which the tests and the Cloudflare Worker do.
 */
const open = new Map();

export function pgOptions(url, env = {}) {
  const u = new URL(url), local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) || u.hostname.endsWith('.hyperdrive.local');
  const mode = u.searchParams.get('sslmode');
  u.searchParams.delete('sslmode');
  // Managed databases often present a certificate signed by their own authority. Give that
  // certificate in DATABASE_SSL_CA to have it checked; without it traffic is encrypted only.
  const ssl = mode === 'disable' || (local && !mode) ? false : env.DATABASE_SSL_CA ? { ca: env.DATABASE_SSL_CA.replace(/\\n/g, '\n'), rejectUnauthorized: true } : { rejectUnauthorized: mode === 'verify-full' };
  return { connectionString: u.toString(), ssl, connectionTimeoutMillis: 5000 };
}
async function pool(url, env) {
  const { default: pg } = await import('pg');
  const p = new pg.Pool({ ...pgOptions(url, env), max: 4, idleTimeoutMillis: 15000 });
  p.on('error', () => {});
  return {
    query: (text, params) => p.query(text, params),
    async tx(fn) {
      const c = await p.connect();
      try { await c.query('begin'); const out = await fn(c); await c.query('commit'); return out; }
      catch (e) { await c.query('rollback').catch(() => {}); throw e; }
      finally { c.release(); }
    },
    close: () => p.end(),
  };
}
export const fromPglite = lite => ({
  query: async (text, params) => { const r = await lite.query(text, params); return { rows: r.rows, rowCount: r.affectedRows || r.rows.length }; },
  tx: fn => lite.transaction(t => fn({ query: async (text, params) => { const r = await t.query(text, params); return { rows: r.rows, rowCount: r.affectedRows || r.rows.length }; } })),
  exec: sql => lite.exec(sql),
  close: () => lite.close(),
});
async function local(url) {
  const name = '@electric-sql/pglite', { PGlite } = await import(name);
  const dir = url.slice('pglite:'.length);
  if (dir) { const fs = 'node:fs'; (await import(fs)).mkdirSync(dir, { recursive: true }); }
  const lite = new PGlite(dir || undefined);
  await lite.waitReady;
  return fromPglite(lite);
}
/** The database for this environment, or null when none is configured. */
export async function database(env) {
  if (env.DB) return env.DB;
  const url = env.DATABASE_URL;
  if (!url) return null;
  if (!open.has(url)) open.set(url, (url.startsWith('pglite:') ? local(url) : pool(url, env)).catch(e => { open.delete(url); throw e; }));
  return open.get(url);
}
/** One connection for one request, opened on first use. Cloudflare Workers cannot share sockets between requests. */
export function requestDatabase(url, env = {}) {
  let ready;
  const client = () => ready ||= (async () => { const { default: pg } = await import('pg'); const c = new pg.Client(pgOptions(url, env)); await c.connect(); return c; })();
  let queue = Promise.resolve();
  const alone = fn => { const run = queue.then(fn, fn); queue = run.catch(() => {}); return run; };
  return {
    query: (text, params) => alone(async () => (await client()).query(text, params)),
    tx: fn => alone(async () => { const c = await client(); await c.query('begin'); try { const out = await fn(c); await c.query('commit'); return out; } catch (e) { await c.query('rollback').catch(() => {}); throw e; } }),
    close: async () => { if (ready) await (await ready).end().catch(() => {}); },
  };
}
