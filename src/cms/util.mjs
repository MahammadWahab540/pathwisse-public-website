/** Small helpers shared by the CMS modules. Web Crypto only, so they run on Node, Lambda and Workers. */
export class Problem extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}
export const fail = (status, message, extra) => { throw new Problem(status, message, extra); };
const enc = new TextEncoder();
export const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const token = (n = 32) => b64(crypto.getRandomValues(new Uint8Array(n)));
export const sha = async s => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))));

const ROUNDS = 100000; // The most Cloudflare Workers allow.
async function derive(password, salt, rounds) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, key, 256));
}
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ROUNDS}$${b64(salt)}$${b64(await derive(password, salt, ROUNDS))}`;
}
export async function checkPassword(password, stored) {
  const [, rounds, salt, want] = String(stored).split('$');
  const a = await derive(password, unb64(salt), Number(rounds)), b = unb64(want);
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
export const emailOk = s => typeof s === 'string' && s.length <= 254 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(s);
export const text = (v, max, label, min = 0) => {
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim() : '';
  if (s.length < min) fail(400, min === 1 ? `${label} is needed.` : `${label} needs at least ${min} characters.`);
  if (s.length > max) fail(400, `${label} is too long. Keep it under ${max} characters.`);
  return s;
};
export const slugOk = s => typeof s === 'string' && s.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
export const uuidOk = s => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s || '');
export const when = (v, label = 'The date') => { if (!v) return null; const d = new Date(v); if (Number.isNaN(+d) || d.getFullYear() < 2000 || d.getFullYear() > 2100) fail(400, `${label} is not valid.`); return d; };
export const iso = d => d ? new Date(d).toISOString() : '';

/** Counts a hit and throws 429 when the limit for this window is passed. */
export async function limit(db, name, who, max, minutes) {
  const slot = Math.floor(Date.now() / (minutes * 60000)), key = `${name}:${(await sha(String(who))).slice(0, 22)}`;
  const { rows } = await db.query(`insert into pw_cms_rate(key, slot, expires_at) values ($1, $2, now() + make_interval(mins => $3)) on conflict (key, slot) do update set hits = pw_cms_rate.hits + 1 returning hits`, [key, slot, minutes * 2]);
  if (rows[0].hits > max) fail(429, 'Too many attempts. Wait a few minutes and try again.');
}
export const clientIp = (req, env) => env.CLIENT_IP || req.headers.get('CF-Connecting-IP') || req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown';
export async function readJson(req, max = 12000) {
  const s = await req.text();
  if (s.length > max) fail(413, 'That is too large to save.');
  try { const v = JSON.parse(s); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch { /* reported below */ }
  return fail(400, 'The request was not valid.');
}
