import { fail } from './util.mjs';

/** Talks to the Neon Function in functions/studio.mjs. Without NEON_STUDIO_URL, pictures stay in PostgreSQL and the writing aid is hidden. */
export const neonOn = env => !!(env.NEON_STUDIO_URL && env.NEON_STUDIO_SECRET);
const call = (env, path, init = {}, wait = 25000) => (env.FETCH || fetch)(env.NEON_STUDIO_URL.replace(/\/$/, '') + path, { ...init, redirect: 'manual', headers: { ...init.headers, 'X-Secret': env.NEON_STUDIO_SECRET }, signal: AbortSignal.timeout(wait) });

export async function putFile(env, key, body, type) {
  const r = await call(env, key, { method: 'PUT', body, headers: { 'Content-Type': type } }).catch(() => null);
  if (r?.status !== 201) fail(503, 'The picture store is not answering. Nothing was changed. Try again in a minute.');
}
// `cf` makes Cloudflare keep the picture near visitors. Other hosts ignore it.
export async function getFile(env, key) {
  const r = await call(env, key, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 31536000, '300-599': -1 } } });
  if (r.status === 404) return null;
  if (!r.ok) throw Error('Picture store ' + r.status);
  return r.body;
}
export async function dropFile(env, key) {
  const r = await call(env, key, { method: 'DELETE' }).catch(() => null);
  if (!r?.ok) console.error(JSON.stringify({ event: 'file_left_behind', key }));
}
export async function suggest(env, article) {
  const r = await call(env, '/suggest', { method: 'POST', body: JSON.stringify(article), headers: { 'Content-Type': 'application/json' } }, 50000).catch(() => null);
  const v = await r?.json().catch(() => null);
  if (r?.ok) return v;
  if (v?.reason || v?.error === 'ai_off') fail(503, 'Suggestions are not switched on yet. A developer adds AI credits in Neon first.');
  fail(503, 'No suggestion came back. Try again in a minute.');
}
