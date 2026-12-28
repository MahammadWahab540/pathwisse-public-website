import { esc, safeHref, safeSrc } from '../site/html.mjs';
import { textOf } from '../site/richtext.mjs';
import { ORIGIN } from '../site/layout.mjs';

/** Email: the letter layout, sending through Resend, and the queue that delivers newsletters. */
export const site = env => (env.SITE_URL || ORIGIN).replace(/\/$/, '');
export const mailReady = env => env.MAIL_MODE === 'outbox' || !!(env.RESEND_API_KEY && env.MAIL_FROM);
export const mailMode = env => env.MAIL_MODE === 'outbox' ? 'outbox' : env.RESEND_API_KEY && env.MAIL_FROM ? 'resend' : 'off';

const P = 'margin:0 0 18px;font:16px/1.65 Arial,Helvetica,sans-serif;color:#132B4F';
const H = 'margin:28px 0 12px;font-family:Georgia,serif;font-weight:normal;color:#132B4F;line-height:1.25';
const link = 'color:#2652D5;text-decoration:underline';
const abs = (u, base) => u.startsWith('/') ? base + u : u;
/** Editor JSON as email HTML: inline styles only, because mail apps drop stylesheets. */
export function emailBody(doc, base) {
  const kids = n => (n.content || []).map(node).join('');
  const node = n => {
    switch (n?.type) {
      case 'text': return (n.marks || []).reduce((t, m) => m.type === 'bold' ? `<strong>${t}</strong>` : m.type === 'italic' ? `<em>${t}</em>` : m.type === 'link' && safeHref(m.attrs?.href) ? `<a href="${esc(abs(safeHref(m.attrs.href), base))}" style="${link}">${t}</a>` : t, esc(n.text));
      case 'paragraph': return `<p style="${P}">${kids(n) || '&nbsp;'}</p>`;
      case 'heading': return `<h2 style="${H};font-size:${(n.attrs?.level || 2) > 2 ? 20 : 26}px">${kids(n)}</h2>`;
      case 'bulletList': case 'orderedList': { const t = n.type === 'bulletList' ? 'ul' : 'ol'; return `<${t} style="margin:0 0 18px;padding-left:24px">${kids(n)}</${t}>`; }
      case 'listItem': return `<li style="margin:0 0 8px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#132B4F">${(n.content || []).map(c => c.type === 'paragraph' ? kids(c) : node(c)).join('')}</li>`;
      case 'blockquote': case 'callout': return `<div style="margin:0 0 20px;padding:18px 22px 1px;background:#FDF3E2;border-radius:14px">${kids(n)}</div>`;
      case 'codeBlock': return `<pre style="margin:0 0 18px;padding:16px;background:#0B1A33;color:#fff;border-radius:12px;white-space:pre-wrap;font:14px/1.6 monospace">${esc(textOf(n))}</pre>`;
      case 'horizontalRule': return '<hr style="border:0;border-top:1px solid #DCE2EC;margin:28px 0">';
      case 'hardBreak': return '<br>';
      case 'image': { const s = safeSrc(n.attrs?.src); return s ? `<img src="${esc(abs(s, base))}" alt="${esc(n.attrs?.alt)}" width="536" style="display:block;width:100%;height:auto;border-radius:14px;margin:0 0 20px">` : ''; }
      default: return '';
    }
  };
  return (doc?.content || []).map(node).join('');
}
const plain = (doc, base) => (doc?.content || []).map(n => n.type === 'heading' ? `\n${textOf(n).toUpperCase()}` : /List$/.test(n.type) ? n.content.map(x => '- ' + textOf(x).trim()).join('\n') : textOf(n)).join('\n\n').trim();
const btn = (href, label) => `<p style="margin:26px 0"><a href="${esc(href)}" style="display:inline-block;background:#2652D5;color:#fff;font:bold 16px Arial,Helvetica,sans-serif;text-decoration:none;padding:15px 26px;border-radius:999px">${esc(label)}</a></p>`;
export function frame({ title, preheader = '', inner, foot, base }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head><body style="margin:0;background:#EDF2FC"><div style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDF2FC"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px"><tr><td style="padding:0 8px 18px;font:bold 20px Arial,Helvetica,sans-serif"><a href="${esc(base)}/" style="color:#132B4F;text-decoration:none">Path<span style="color:#2652D5">wisse</span></a></td></tr><tr><td style="background:#fff;border-radius:22px;padding:36px 32px 22px">${inner}</td></tr><tr><td style="padding:22px 12px;font:13px/1.6 Arial,Helvetica,sans-serif;color:#55627C">${foot}</td></tr></table></td></tr></table></body></html>`;
}
export function letter(data, { content, env, unsubscribe = '#' }) {
  const base = site(env), picks = (data.posts || []).map(id => content.posts.find(p => p.id === id)).filter(Boolean), address = content.settings.address || '';
  const inner = `${data.heading ? `<h1 style="${H};margin-top:0;font-size:32px">${esc(data.heading)}</h1>` : ''}${emailBody(data.body, base)}${picks.length ? `<h2 style="${H};font-size:22px">Worth reading</h2>${picks.map(p => `<div style="border-top:1px solid #DCE2EC;padding:18px 0 2px"><p style="margin:0 0 4px;font:bold 13px Arial,Helvetica,sans-serif;color:#2652D5">${esc(p.format)}</p><p style="margin:0 0 6px;font:20px/1.3 Georgia,serif"><a href="${esc(base + p.url)}" style="color:#132B4F;text-decoration:none">${esc(p.title)}</a></p><p style="${P};font-size:15px;color:#55627C">${esc(p.excerpt)}</p></div>`).join('')}` : ''}${data.cta?.href && data.cta.label ? btn(abs(data.cta.href, base), data.cta.label) : ''}`;
  const foot = `You get this because you confirmed your subscription at Pathwisse. <a href="${esc(unsubscribe)}" style="color:#132B4F">Unsubscribe</a>.${address ? `<br>Pathwisse, ${esc(address)}` : ''}`;
  return {
    subject: data.subject, html: frame({ title: data.subject, preheader: data.preheader, inner, foot, base }),
    text: [data.heading, plain(data.body, base), ...picks.map(p => `${p.title}\n${base + p.url}`), data.cta?.href ? `${data.cta.label}: ${abs(data.cta.href, base)}` : '', `Unsubscribe: ${unsubscribe}`, address].filter(Boolean).join('\n\n'),
  };
}
export const confirmEmail = (env, url) => {
  const base = site(env);
  return { subject: 'Confirm your Pathwisse subscription', html: frame({ title: 'Confirm your subscription', preheader: 'One press and the weekly letter is yours.', base, inner: `<h1 style="${H};margin-top:0;font-size:30px">One press to confirm</h1><p style="${P}">Someone asked for the weekly Pathwisse letter at this address. If it was you, press the button.</p>${btn(url, 'Confirm my subscription')}<p style="${P};font-size:14px;color:#55627C">The link works for 7 days. If it was not you, ignore this email and nothing will be sent.</p>`, foot: 'Sent once, because this address was entered at Pathwisse.' }), text: `Confirm your Pathwisse subscription:\n${url}\n\nThe link works for 7 days. If you did not ask for this, ignore this email.` };
};
export const noteEmail = (env, subject, lines, path) => ({ subject, html: frame({ title: subject, base: site(env), inner: `<h1 style="${H};margin-top:0;font-size:26px">${esc(subject)}</h1>${lines.map(([k, v]) => `<p style="${P}"><b>${esc(k)}</b><br>${esc(v)}</p>`).join('')}${btn(site(env) + path, 'Open in the CMS')}`, foot: 'A notice from the Pathwisse website.' }), text: `${subject}\n\n${lines.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${site(env) + path}` });

async function resend(env, path, body, key) {
  const r = await (env.FETCH || fetch)('https://api.resend.com' + path, { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', ...(key ? { 'Idempotency-Key': key } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  if (!r.ok) { const v = await r.json().catch(() => ({})); throw Object.assign(Error(String(v.message || `Email service answered ${r.status}`).slice(0, 300)), { status: r.status }); }
  return r.json().catch(() => ({}));
}
/** Sends up to 100 messages. The key makes a repeat of the same batch harmless. */
export async function sendMail(db, env, messages, key) {
  if (env.MAIL_MODE === 'outbox') { for (const m of messages) await db.query('insert into pw_cms_outbox(recipient, subject, body) values ($1, $2, $3)', [m.to, m.subject, m.text]); return; }
  if (!mailReady(env)) throw Object.assign(Error('No email service is connected.'), { status: 503 });
  await resend(env, '/emails/batch', messages.map(m => ({ from: env.MAIL_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : {}), ...(m.headers ? { headers: m.headers } : {}) })), key);
}
export async function notify(db, env, content, subject, lines, path) {
  const to = content.settings.notify;
  if (!to || !mailReady(env)) return;
  await sendMail(db, env, [{ to, ...noteEmail(env, subject, lines, path) }]).catch(e => console.error(JSON.stringify({ event: 'notice_failed', status: e.status })));
}

/** Moves due newsletters along. Safe to call often and from several places at once. */
export async function runNewsletters(db, env, content, budget = 5) {
  if (!mailReady(env)) return { sent: 0 };
  const due = await db.query(`select id from pw_cms_newsletters where status = 'scheduled' and send_at <= now()`);
  for (const { id } of due.rows) await startNewsletter(db, id);
  let sent = 0;
  const { rows } = await db.query(`select id, data from pw_cms_newsletters where status = 'sending' order by send_at`);
  for (const n of rows) {
    while (budget-- > 0) {
      const batch = await claim(db, n.id);
      if (!batch) break;
      const { rows: people } = await db.query(`select s.id, s.email, s.unsubscribe_token from pw_cms_deliveries d join pw_cms_subscribers s on s.id = d.subscriber_id where d.batch = $1 order by s.id`, [batch]);
      try {
        await sendMail(db, env, people.map(p => {
          const q = '?token=' + p.unsubscribe_token, page = `${site(env)}/resources/newsletter/unsubscribe${q}`;
          return { to: p.email, ...letter(n.data, { content, env, unsubscribe: page }), headers: { 'List-Unsubscribe': `<${site(env)}/api/resources/newsletter/unsubscribe${q}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
        }), 'nl-' + batch);
        await db.query(`update pw_cms_deliveries set status = 'sent', sent_at = now(), error = null where batch = $1`, [batch]);
        sent += people.length;
      } catch (e) {
        // A refusal will not change on a repeat. Anything else is picked up again with the same key.
        if (e.status >= 400 && e.status < 500 && e.status !== 429) await db.query(`update pw_cms_deliveries set status = 'failed', error = $2 where batch = $1`, [batch, e.message]);
        else { await db.query(`update pw_cms_deliveries set error = $2 where batch = $1`, [batch, e.message || 'No answer']); break; }
      }
    }
    await db.query(`update pw_cms_newsletters set status = 'sent', sent_at = now() where id = $1 and status = 'sending' and not exists (select 1 from pw_cms_deliveries where newsletter_id = $1 and status in ('queued','sending'))`, [n.id]);
  }
  return { sent };
}
/** Fixes the list of recipients, once. Only confirmed subscribers are ever included. */
export const startNewsletter = (db, id) => db.tx(async t => {
  const { rows } = await t.query(`update pw_cms_newsletters set status = 'sending', send_at = coalesce(send_at, now()) where id = $1 and status in ('draft','scheduled') returning id`, [id]);
  if (!rows.length) return false;
  await t.query(`insert into pw_cms_deliveries(newsletter_id, subscriber_id) select $1::uuid, id from pw_cms_subscribers where status = 'active' on conflict do nothing`, [id]);
  return true;
});
const claim = (db, id) => db.tx(async t => {
  const stale = await t.query(`update pw_cms_deliveries set claimed_at = now() where batch = (select batch from pw_cms_deliveries where newsletter_id = $1 and status = 'sending' and claimed_at < now() - interval '3 minutes' limit 1) returning batch`, [id]);
  if (stale.rows.length) return stale.rows[0].batch;
  await t.query(`update pw_cms_deliveries d set status = 'skipped' from pw_cms_subscribers s where d.newsletter_id = $1 and d.status = 'queued' and s.id = d.subscriber_id and s.status <> 'active'`, [id]);
  const { rows } = await t.query(`with b as (select gen_random_uuid() as id), pick as (select subscriber_id from pw_cms_deliveries where newsletter_id = $1 and status = 'queued' limit 100 for update skip locked) update pw_cms_deliveries d set status = 'sending', batch = (select id from b), claimed_at = now() where d.newsletter_id = $1 and d.subscriber_id in (select subscriber_id from pick) returning batch`, [id]);
  return rows[0]?.batch || null;
});

