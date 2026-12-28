import { search } from '../site/library.mjs';
import { fail, text, emailOk, limit, clientIp, readJson, token, sha, slugOk } from './util.mjs';
import { mailReady, sendMail, confirmEmail, notify, site } from './mail.mjs';

/** Everything visitors can send us. Each function gets { req, env, db, content, url, ip }. */
export const consentWording = 'Send me the weekly letter. I can unsubscribe in one click.';
const TOPICS = ['General', 'Product idea', 'Institutions', 'Companies', 'Mentorship', 'Payments'];
const email = v => { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; if (!emailOk(s)) fail(400, 'Enter a full email address, such as you@example.com.'); return s; };
const agreed = b => { if (b.consent !== true) fail(400, 'Tick the box so we may contact you.'); };
const trap = b => typeof b.website === 'string' && b.website.trim() !== '';

export async function inquiry({ req, env, db, content, ip }) {
  await limit(db, 'inquiry', ip, 10, 10);
  const b = await readJson(req);
  if (trap(b)) return { received: true };
  const row = { email: email(b.email), message: text(b.message, 2000, 'Your message', 10), topic: b.topic, name: text(b.name, 120, 'Your name'), organisation: text(b.organisation, 160, 'Organisation') };
  if (!TOPICS.includes(row.topic)) fail(400, 'Choose what your message is about.');
  agreed(b);
  await db.query('insert into pw_public_inquiries(email, message, topic, consent, name, organisation) values ($1, $2, $3, true, $4, $5)', [row.email, row.message, row.topic, row.name, row.organisation]);
  await notify(db, env, content, `New message: ${row.topic}`, [['From', `${row.name || 'No name given'}, ${row.email}`], ['Message', row.message]], '/admin#/inbox');
  return { received: true };
}
export async function story({ req, env, db, content, ip }) {
  await limit(db, 'story', ip, 5, 60);
  const b = await readJson(req, 12000);
  if (trap(b)) return { received: true };
  agreed(b);
  const parts = [['Where were you, and what did you want?', b.situation], ['What did you try first?', b.tried], ['What did not work?', b.failed], ['What would you tell someone at the same point?', b.advice]].filter(x => x[1]).map(([q, a]) => `${q}\n${text(a, 2000, 'Each answer')}`).join('\n\n');
  await db.query(`insert into pw_public_inquiries(email, message, topic, consent, name) values ($1, $2, 'Story', true, $3)`, [email(b.email), text(parts, 9000, 'Your story', 10), text(b.name, 120, 'Your name', 1)]);
  await notify(db, env, content, 'New community story', [['From', String(b.name).slice(0, 120)]], '/admin#/inbox');
  return { received: true };
}

export async function subscribe({ req, env, db, ip }) {
  if (!mailReady(env)) fail(503, 'Sign-up is not open yet. Please try again later.');
  await limit(db, 'letter', ip, 8, 10);
  const b = await readJson(req);
  if (trap(b)) return { pending: true };
  const to = email(b.email); agreed(b);
  await limit(db, 'letter-to', to, 3, 60);
  const secret = token(), source = text(b.source, 200, 'Source');
  const sent = await db.tx(async t => {
    // The answer is the same whether or not the address is already known.
    const { rows } = await t.query(`insert into pw_cms_subscribers(email, source, confirm_hash, confirm_expires, unsubscribe_token) values ($1, $2, $3, now() + interval '7 days', $4)
      on conflict (email) do update set confirm_hash = excluded.confirm_hash, confirm_expires = excluded.confirm_expires, status = case when pw_cms_subscribers.status = 'unsubscribed' then 'pending' else pw_cms_subscribers.status end where pw_cms_subscribers.status <> 'active' returning id`, [to, source, await sha(secret), token(24)]);
    if (rows.length) await t.query(`insert into pw_cms_consent(subscriber_id, event, wording, source) values ($1, 'requested', $2, $3)`, [rows[0].id, consentWording, source]);
    return rows.length > 0;
  });
  if (sent) await sendMail(db, env, [{ to, ...confirmEmail(env, `${site(env)}/resources/newsletter/confirm?token=${secret}`) }]);
  return { pending: true };
}
export async function confirm({ req, db, ip }) {
  await limit(db, 'token', ip, 30, 10);
  const b = await readJson(req);
  return db.tx(async t => {
    const { rows } = await t.query(`update pw_cms_subscribers set status = 'active', confirmed_at = now(), unsubscribed_at = null, confirm_hash = null, confirm_expires = null where confirm_hash = $1 and confirm_expires > now() returning id, source`, [await sha(text(b.token, 100, 'The link', 1))]);
    if (!rows.length) fail(410, 'This link has expired or was already used. Sign up again to get a new one.');
    await t.query(`insert into pw_cms_consent(subscriber_id, event, wording, source) values ($1, 'confirmed', $2, 'email link')`, [rows[0].id, consentWording]);
    return { message: 'You are subscribed. The next letter will come to your inbox.' };
  });
}
export async function unsubscribe({ req, db, url, ip }) {
  await limit(db, 'token', ip, 60, 10);
  // Mail apps post a form to the address in the List-Unsubscribe header; our page posts JSON.
  const key = url.searchParams.get('token') || (await readJson(req)).token;
  return db.tx(async t => {
    const { rows } = await t.query(`update pw_cms_subscribers set status = 'unsubscribed', unsubscribed_at = now(), confirm_hash = null where unsubscribe_token = $1 and status <> 'unsubscribed' returning id`, [text(key, 100, 'The link', 1)]);
    if (rows.length) await t.query(`insert into pw_cms_consent(subscriber_id, event, source) values ($1, 'unsubscribed', 'email link')`, [rows[0].id]);
    return { message: 'You are unsubscribed. We will not send the letter again.' };
  });
}

/* Demo times: Monday to Friday, 10:00 to 17:00 in India, up to 21 days ahead, with a day's notice. */
export function openSlots(now = Date.now()) {
  const out = [], ist = 5.5 * 3600e3, start = new Date(now + ist);
  for (let d = 0; d <= 21; d++) {
    const day = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + d), week = new Date(day).getUTCDay();
    if (week === 0 || week === 6) continue;
    for (let m = 600; m < 1020; m += 30) { const at = day + m * 60000 - ist; if (at > now + 864e5) out.push(new Date(at).toISOString()); }
  }
  return out;
}
export async function demoSlots({ db }) {
  const { rows } = await db.query(`select slot from pw_cms_demos where status <> 'cancelled' and slot > now()`), taken = new Set(rows.map(r => new Date(r.slot).toISOString()));
  return { slots: openSlots().filter(s => !taken.has(s)) };
}
export async function bookDemo({ req, env, db, content, ip }) {
  await limit(db, 'demo', ip, 6, 60);
  const b = await readJson(req);
  if (trap(b)) return { received: true };
  agreed(b);
  if (!openSlots().includes(b.slot)) fail(409, 'That time is no longer open. Choose another.');
  let zone = 'Asia/Kolkata'; try { new Intl.DateTimeFormat('en', { timeZone: b.zone }); zone = String(b.zone).slice(0, 60); } catch { /* keep the default */ }
  const v = [b.slot, zone, b.audience === 'education' ? 'education' : 'business', text(b.name, 120, 'Your name', 1), email(b.email), text(b.phone, 40, 'Phone'), text(b.jobTitle, 120, 'Job title'), text(b.organisation, 160, 'Organisation', 1), text(b.size, 60, 'Size'), JSON.stringify((Array.isArray(b.interests) ? b.interests : []).slice(0, 10).map(x => text(x, 100, 'Interest'))), text(b.message, 2000, 'Your message')];
  try { await db.query('insert into pw_cms_demos(slot, zone, audience, name, email, phone, job_title, organisation, size, interests, message) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)', v); }
  catch (e) { if (e.code === '23505') fail(409, 'Someone just took that time. Choose another.'); throw e; }
  await notify(db, env, content, `Demo request: ${v[7]}`, [['When', new Date(b.slot).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' }) + ' India time'], ['Who', `${v[3]}, ${v[4]}`]], '/admin#/demos');
  return { received: true };
}

const day = db => (type, slug) => db.query(`insert into pw_cms_events(type, slug) values ($1, $2) on conflict (type, slug, day) do update set hits = pw_cms_events.hits + 1`, [type, slug]);
export async function event({ req, db, content, ip }) {
  await limit(db, 'event', ip, 240, 10);
  const b = await readJson(req, 500);
  if (!['view', 'complete', 'share', 'download', 'save'].includes(b.type) || !content.posts.some(p => p.slug === b.slug)) fail(400, 'Unknown event.');
  await day(db)(b.type, b.slug);
  return { ok: true };
}
/** Search wording with anything that could identify a person taken out. */
export async function recordSearch(db, q) {
  const s = q.toLowerCase().replace(/\S+@\S+/g, '').replace(/\d{5,}/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (s) await day(db)('search', s);
}
export async function feedback({ req, db, content, ip }) {
  await limit(db, 'feedback', ip, 20, 10);
  const b = await readJson(req, 2000);
  if (!slugOk(b.slug) || typeof b.useful !== 'boolean' || !content.posts.some(p => p.slug === b.slug)) fail(400, 'That did not go through.');
  await db.query('insert into pw_cms_feedback(slug, useful, note) values ($1, $2, $3)', [b.slug, b.useful, text(b.note, 600, 'Your note')]);
  return { ok: true };
}
export function suggest({ content, url }) {
  const q = (url.searchParams.get('q') || '').slice(0, 120), card = p => ({ url: p.url, title: p.title, section: p.category.name, question: p.meta.question });
  return { results: q.trim() ? search(content, { q }).slice(0, 5).map(card) : [], questions: content.posts.filter(p => p.meta.question).slice(0, 5).map(card) };
}
export { clientIp };
