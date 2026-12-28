import { cleanDoc, plainText } from '../site/richtext.mjs';
import { cleanSections, cleanField } from '../site/schema.mjs';
import { defaultPages, redirects as builtInRedirects } from '../site/pages.mjs';
import { safeHref, slugify } from '../site/html.mjs';
import { postUrl, emptyMeta } from '../site/content.mjs';
import { renderSite, siteRoutes } from '../site/index.mjs';
import { Problem, fail, text, token, sha, checkPassword, hashPassword, emailOk, slugOk, uuidOk, when, iso, limit, readJson } from './util.mjs';
import { createUser, checkNew } from './setup.mjs';
import { postFrom, taxonomies, forget } from './content.mjs';
import { letter, sendMail, mailReady, mailMode, startNewsletter, runNewsletters } from './mail.mjs';
import { imageInfo } from './images.mjs';
import { neonOn, putFile, getFile, dropFile, suggest } from './neon.mjs';

/** The CMS API under /api/admin. Editors write and publish. Admins also manage people, settings, subscribers and sending. */
const json = (v, status = 200, headers = {}) => Response.json(v, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const SESSION_DAYS = 7;
const cookie = (req, value, age) => `pw_cms=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`;
const dummy = 'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export async function currentUser(req, db) {
  const t = req.headers.get('cookie')?.match(/(?:^|;\s*)pw_cms=([\w-]{20,80})/)?.[1];
  if (!t || !db) return null;
  const hash = await sha(t);
  const { rows } = await db.query('select u.id, u.email, u.name, u.role, u.must_change from pw_cms_sessions s join pw_cms_users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now() and u.active', [hash]);
  return rows[0] ? { ...rows[0], session: hash } : null;
}
const person = u => ({ id: u.id, email: u.email, name: u.name, role: u.role, mustChange: u.must_change });
const admin = c => { if (c.user.role !== 'admin') fail(403, 'Only an admin can do that.'); };
const log = (c, action, ref = '') => c.db.query('insert into pw_cms_audit(user_id, user_name, action, ref) values ($1, $2, $3, $4)', [c.user.id, c.user.name, action, String(ref).slice(0, 200)]);
/** After anything visitors can see has changed. */
async function changed(c) {
  forget();
  if (c.env.REBUILD_HOOK_URL) await fetch(c.env.REBUILD_HOOK_URL, { method: 'POST', signal: AbortSignal.timeout(4000) }).catch(() => console.error(JSON.stringify({ event: 'rebuild_hook_failed' })));
}
async function revision(c, kind, ref, data, note = 'Saved') {
  const d = JSON.stringify(data);
  if (note === 'Saved') {
    const { rows } = await c.db.query(`select id, note, user_id from pw_cms_revisions where kind = $1 and ref = $2 and created_at > now() - interval '10 minutes' order by created_at desc limit 1`, [kind, ref]);
    if (rows[0]?.note === 'Saved' && rows[0].user_id === c.user.id) return c.db.query('update pw_cms_revisions set data = $2 where id = $1', [rows[0].id, d]);
  }
  await c.db.query('insert into pw_cms_revisions(kind, ref, data, note, user_id) values ($1, $2, $3, $4, $5)', [kind, ref, d, note, c.user.id]);
}
const history = async (c, kind, ref) => json({ items: (await c.db.query('select r.id, r.note, r.created_at, u.name as by from pw_cms_revisions r left join pw_cms_users u on u.id = r.user_id where kind = $1 and ref = $2 order by r.created_at desc limit 60', [kind, ref])).rows });
const oldData = async (c, kind, ref, id) => (await c.db.query('select data from pw_cms_revisions where id = $1 and kind = $2 and ref = $3', [id, kind, ref])).rows[0]?.data || fail(404, 'That version is not here.');
const stale = () => fail(409, 'Someone else saved this while you were working. Copy anything you need, then reload to see their version.', { reload: true });

/* ---------- Sign in ---------- */
async function session(c) {
  if (!c.db) return json({ configured: false });
  let users;
  try { users = (await c.db.query('select 1 from pw_cms_users limit 1')).rows.length; }
  catch (e) { if (e.code === '42P01') return json({ configured: true, ready: false }); throw e; }
  return json({ configured: true, ready: users > 0, user: c.user && person(c.user), mail: mailMode(c.env), ai: neonOn(c.env) });
}
async function login(c) {
  const b = await readJson(c.req, 2000), email = String(b.email || '').trim().toLowerCase(), password = String(b.password || '').slice(0, 300);
  await limit(c.db, 'login-ip', c.ip, 20, 15);
  await limit(c.db, 'login', email, 8, 15);
  const { rows } = await c.db.query('select * from pw_cms_users where email = $1 and active', [email]);
  // Spend the same time whether or not the account exists.
  if (!(await checkPassword(password, rows[0]?.password_hash || dummy)) || !rows[0]) fail(401, 'That email and password do not match.');
  const t = token();
  await c.db.query('insert into pw_cms_sessions(token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))', [await sha(t), rows[0].id, SESSION_DAYS]);
  await c.db.query('update pw_cms_users set last_login_at = now() where id = $1', [rows[0].id]);
  await c.db.query('delete from pw_cms_sessions where expires_at < now()'); await c.db.query('delete from pw_cms_rate where expires_at < now()');
  return json({ user: person(rows[0]) }, 200, { 'Set-Cookie': cookie(c.req, t, SESSION_DAYS * 86400) });
}
async function password(c) {
  const b = await readJson(c.req, 2000);
  await limit(c.db, 'password', c.user.id, 8, 15);
  const { rows } = await c.db.query('select password_hash from pw_cms_users where id = $1', [c.user.id]);
  if (!(await checkPassword(String(b.current || '').slice(0, 300), rows[0].password_hash))) fail(400, 'Your current password is not right.');
  checkNew(b.next);
  await c.db.query('update pw_cms_users set password_hash = $2, must_change = false where id = $1', [c.user.id, await hashPassword(b.next)]);
  await c.db.query('delete from pw_cms_sessions where user_id = $1 and token_hash <> $2', [c.user.id, c.user.session]);
  await log(c, 'Changed their password');
  return json({ ok: true });
}

/* ---------- Posts ---------- */
const lines = (v, n = 30, max = 100) => (Array.isArray(v) ? v : []).map(x => String(x).trim().slice(0, max)).filter(Boolean).slice(0, n);
const image = (v, label) => { const problems = [], r = cleanField({ t: 'image' }, v, problems, label); if (problems.length) fail(400, problems[0]); return r ? { ...r, ...(Number(v.width) > 0 && Number(v.height) > 0 ? { width: Math.round(v.width), height: Math.round(v.height) } : {}) } : null; };
const linkField = (v, label) => { const problems = [], r = cleanField({ t: 'link' }, v, problems, label); if (problems.length) fail(400, problems[0]); return r; };
function cleanPost(d) {
  const m = d.meta || {}, slug = slugify(d.slug || d.title);
  // Until someone types an address or publishes, it follows the title.
  if (!['blog', 'resources'].includes(d.collection)) fail(400, 'Choose Blog or Resources.');
  return {
    collection: d.collection, slug: slug || 'untitled-' + token(4).toLowerCase().replace(/[^a-z0-9]/g, 'x'), title: text(d.title, 200, 'The title'), excerpt: text(d.excerpt, 400, 'The summary'), body: cleanDoc(d.body),
    category: slugOk(d.category) ? d.category : '', format: text(d.format, 40, 'The type label'), author: slugOk(d.author) ? d.author : '', cover: image(d.cover, 'Featured image'),
    autoSlug: !d.slug, tags: lines(d.tags).filter(slugOk), featured: d.featured === true, reviewed: d.reviewed !== false, updatedAt: new Date().toISOString(),
    meta: {
      ...emptyMeta, question: text(m.question, 200, 'The question'), takeaway: text(m.takeaway, 600, 'The key point'), counter: text(m.counter, 1200, 'The case against'), changeMind: text(m.changeMind, 600, 'What would change our mind'), method: text(m.method, 1500, 'The method'), produces: text(m.produces, 400, 'What it produces'), template: text(m.template, 8000, 'The template'),
      audience: lines(m.audience).filter(x => ['student', 'working', 'switching', 'curious'].includes(x)), careers: lines(m.careers).filter(slugOk), skills: lines(m.skills).filter(slugOk),
      sources: (Array.isArray(m.sources) ? m.sources : []).slice(0, 30).filter(s => s?.title || s?.url).map(s => { if (!/^https?:\/\//.test(safeHref(s.url))) fail(400, `Source “${String(s.title || '').slice(0, 60)}” needs a full web address.`); return { title: text(s.title, 240, 'A source title', 1), url: safeHref(s.url), publisher: text(s.publisher, 120, 'Publisher'), year: text(String(s.year ?? ''), 10, 'Year') }; }),
      cta: linkField(m.cta, 'The closing button'), seoTitle: text(m.seoTitle, 120, 'The search title'), seoDescription: text(m.seoDescription, 320, 'The search description'), socialImage: image(m.socialImage ? { src: m.socialImage } : null, 'Sharing picture')?.src || '', illustrative: m.illustrative === true, noindex: m.noindex === true,
    },
  };
}
function readyPost(d, tax) {
  const p = [];
  if (!d.title) p.push('Add a title.');
  if (!d.excerpt) p.push('Add a summary. It shows on cards and in search results.');
  if (!plainText(d.body)) p.push('Write the article.');
  if (!tax.categories.some(c => c.collection === d.collection && c.slug === d.category)) p.push('Choose a category.');
  if (!tax.authors.some(a => a.slug === d.author)) p.push('Choose an author.');
  if (d.cover && !d.cover.alt) p.push('Describe the featured image for people who cannot see it.');
  const bare = n => (n.type === 'image' && !n.attrs?.alt) || (n.content || []).some(bare);
  if (bare(d.body)) p.push('Describe every picture in the article.');
  if (p.length) fail(422, 'This is not ready to publish yet.', { problems: p });
}
const effective = r => r.status === 'scheduled' && r.published_at && new Date(r.published_at) <= new Date() ? 'published' : r.status;
const postRow = r => ({ id: r.id, title: r.title || 'Untitled', status: effective(r), collection: r.collection, slug: r.slug, category: r.data.category, author: r.data.author, cover: r.data.cover, publishedAt: iso(r.published_at), updatedAt: iso(r.updated_at), by: r.by, version: r.version, url: r.live ? postUrl({ collection: r.live.collection, slug: r.live.slug, category: { slug: r.live.category } }) : '', changed: !!r.live && JSON.stringify({ ...r.data, updatedAt: 0 }) !== JSON.stringify({ ...r.live, updatedAt: 0 }) });
const getPost = async (c, id) => (uuidOk(id) && (await c.db.query('select p.*, u.name as by from pw_cms_posts p left join pw_cms_users u on u.id = p.updated_by where p.id = $1', [id])).rows[0]) || fail(404, 'That article is not here.');
const full = r => ({ ...postRow(r), data: { ...r.data, slug: r.data.autoSlug ? '' : r.data.slug, meta: { ...emptyMeta, ...r.data.meta } } });
const taken = e => { if (e.code === '23505') fail(409, 'Another article already uses that web address. Change it and save again.'); throw e; };
const liveUrl = d => postUrl({ collection: d.collection, slug: d.slug, category: { slug: d.category } });

async function posts(c, [id, action, sub]) {
  const { db, req, method, q } = c;
  if (!id) {
    if (method === 'POST') {
      const b = await readJson(req, 900000), d = cleanPost({ collection: 'blog', reviewed: true, ...b });
      try { const { rows } = await db.query('insert into pw_cms_posts(collection, slug, title, data, created_by, updated_by) values ($1, $2, $3, $4, $5, $5) returning id', [d.collection, d.slug, d.title, JSON.stringify(d), c.user.id]); await log(c, 'Created an article', d.title || 'Untitled'); return json(full(await getPost(c, rows[0].id)), 201); } catch (e) { return taken(e); }
    }
    const page = Math.max(1, Number(q.get('page')) || 1), w = ['true'], v = [], add = (sql, x) => { v.push(x); w.push(sql.replace('?', '$' + v.length)); };
    const st = q.get('status');
    if (st === 'published') w.push(`(p.status = 'published' or (p.status = 'scheduled' and p.published_at <= now()))`);
    else if (st === 'scheduled') w.push(`p.status = 'scheduled' and p.published_at > now()`);
    else if (st) add('p.status = ?', st); else w.push(`p.status <> 'archived'`);
    if (q.get('collection')) add('p.collection = ?', q.get('collection'));
    if (q.get('category')) add(`p.data->>'category' = ?`, q.get('category'));
    if (q.get('q')) add('p.title ilike ?', '%' + q.get('q').slice(0, 100).replace(/[%_\\]/g, '\\$&') + '%');
    const { rows } = await db.query(`select p.*, u.name as by, count(*) over()::int as total from pw_cms_posts p left join pw_cms_users u on u.id = p.updated_by where ${w.join(' and ')} order by p.updated_at desc, p.published_at desc limit 25 offset ${(page - 1) * 25}`, v);
    return json({ items: rows.map(postRow), total: rows[0]?.total || 0, pages: Math.ceil((rows[0]?.total || 0) / 25), page });
  }
  const r = await getPost(c, id);
  if (!action) {
    if (method === 'GET') return json(full(r));
    if (method === 'PUT') {
      const b = await readJson(req, 900000), d = cleanPost(b.data || {});
      try {
        const { rows } = await db.query('update pw_cms_posts set collection = $3, slug = $4, title = $5, data = $6, updated_by = $7, updated_at = now(), version = version + 1 where id = $1 and version = $2 returning id', [id, Number(b.version), d.collection, d.slug, d.title, JSON.stringify(d), c.user.id]);
        if (!rows.length) stale();
      } catch (e) { return taken(e); }
      await revision(c, 'post', id, d);
      return json(full(await getPost(c, id)));
    }
    if (method === 'DELETE') {
      if (r.status !== 'draft') admin(c);
      if (r.status !== 'draft' && r.status !== 'archived') fail(409, 'Archive it first. Then it can be deleted.');
      await db.query('delete from pw_cms_posts where id = $1', [id]); await db.query(`delete from pw_cms_revisions where kind = 'post' and ref = $1`, [id]);
      await log(c, 'Deleted an article', r.title); await changed(c); return json({ ok: true });
    }
  }
  if (action === 'revisions') {
    if (!sub) return history(c, 'post', id);
    if (method === 'POST') { const d = await oldData(c, 'post', id, sub); await revision(c, 'post', id, r.data, 'Before restoring'); try { await db.query('update pw_cms_posts set collection = $2, slug = $3, title = $4, data = $5, updated_by = $6, updated_at = now(), version = version + 1 where id = $1', [id, d.collection, d.slug, d.title, JSON.stringify(d), c.user.id]); } catch (e) { return taken(e); } return json(full(await getPost(c, id))); }
    return json({ data: await oldData(c, 'post', id, sub) });
  }
  if (method !== 'POST') return null;
  const b = await readJson(req, 2000);
  if (action === 'publish') {
    if (b.version && Number(b.version) !== r.version) stale();
    readyPost(r.data, await taxonomies(db));
    const at = when(b.at, 'The publishing time'), later = at && +at > Date.now() + 30000;
    if (later && r.live && effective(r) === 'published') fail(409, 'This article is already public. Publish the changes now, or unpublish it first to schedule it.');
    const date = later ? at : at || (r.live && effective(r) === 'published' ? r.published_at : new Date());
    const live = { ...r.data, autoSlug: false, updatedAt: new Date().toISOString() }, from = r.live && liveUrl(r.live), to = liveUrl(live);
    await db.tx(async t => {
      await t.query(`update pw_cms_posts set status = $2, live = $3, live_slug = $4, live_collection = $5, published_at = $6, data = $3, updated_by = $7, updated_at = now(), version = version + 1 where id = $1`, [id, later ? 'scheduled' : 'published', JSON.stringify(live), live.slug, live.collection, date, c.user.id]);
      await t.query('delete from pw_cms_redirects where source = $1', [to]);
      if (from && from !== to) await t.query('insert into pw_cms_redirects(source, target) values ($1, $2) on conflict (source) do update set target = excluded.target', [from, to]);
    });
    await revision(c, 'post', id, live, later ? 'Scheduled' : 'Published');
    await log(c, later ? 'Scheduled an article' : r.live ? 'Published changes' : 'Published an article', r.title); await changed(c);
  } else if (action === 'unpublish' || action === 'archive') {
    await db.query(`update pw_cms_posts set status = $2, live = null, published_at = null, updated_by = $3, updated_at = now(), version = version + 1 where id = $1`, [id, action === 'archive' ? 'archived' : 'draft', c.user.id]);
    await log(c, action === 'archive' ? 'Archived an article' : 'Unpublished an article', r.title); await changed(c);
  } else if (action === 'restore') {
    if (r.status !== 'archived') fail(409, 'This article is not archived.');
    await db.query(`update pw_cms_posts set status = 'draft', updated_by = $2, updated_at = now(), version = version + 1 where id = $1`, [id, c.user.id]);
  } else if (action === 'duplicate') {
    const d = { ...r.data, title: `${r.data.title} (copy)`.slice(0, 200), slug: `${r.data.slug.slice(0, 80)}-copy-${token(3).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`, autoSlug: false, featured: false };
    const { rows } = await db.query('insert into pw_cms_posts(collection, slug, title, data, created_by, updated_by) values ($1, $2, $3, $4, $5, $5) returning id', [d.collection, d.slug, d.title, JSON.stringify(d), c.user.id]);
    return json(full(await getPost(c, rows[0].id)), 201);
  } else return null;
  return json(full(await getPost(c, id)));
}

/* ---------- Pages ---------- */
const reserved = /^\/(resources|blog|admin|api|media|images|fonts|brand|logos|login|signup|health|experience|job-simulations$|challenges|projects$|pricing\/checkout|sitemap|robots|feed)(\/|$|\.)/;
const pathOk = p => typeof p === 'string' && p.length <= 160 && /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/.test(p);
function cleanPage(d) {
  const { sections, problems } = cleanSections(d.sections);
  for (const s of sections) if (s.type === 'text') s.props.body = cleanDoc(s.props.body);
  return { data: { title: text(d.title, 160, 'The page title'), seoTitle: text(d.seoTitle, 120, 'The search title'), description: text(d.description, 320, 'The description'), audience: ['learners', 'business', 'institutions'].includes(d.audience) ? d.audience : 'learners', noindex: d.noindex === true, image: image(d.image ? { src: d.image } : null, 'Sharing picture')?.src || '', sections }, problems };
}
const getPage = async (c, path) => {
  const r = (await c.db.query('select p.*, u.name as by from pw_cms_pages p left join pw_cms_users u on u.id = p.updated_by where path = $1', [path])).rows[0], own = Object.hasOwn(defaultPages, path);
  if (!r && !own) fail(404, 'That page is not here.');
  const data = r?.data || defaultPages[path];
  return { path, builtIn: own, title: data.title, data: { seoTitle: '', image: '', ...data }, version: r?.version || 0, status: r ? (r.live ? 'published' : own ? 'published' : 'draft') : 'published', changed: !!r && JSON.stringify(r.data) !== JSON.stringify(r.live), edited: !!r, updatedAt: iso(r?.updated_at), by: r?.by, live: r?.live };
};
async function pages(c, [action, sub]) {
  const { db, req, method, q } = c;
  if (!action && method === 'GET' && !q.has('path')) {
    const rows = (await db.query('select p.path, p.title, p.live is not null as is_live, p.data::text <> coalesce(p.live::text, \'\') as changed, p.updated_at, u.name as by from pw_cms_pages p left join pw_cms_users u on u.id = p.updated_by')).rows, saved = new Map(rows.map(r => [r.path, r]));
    const all = [...new Set([...Object.keys(defaultPages), ...saved.keys()])].map(path => { const r = saved.get(path); return { path, title: r?.title || defaultPages[path].title, builtIn: Object.hasOwn(defaultPages, path), status: !r || r.is_live || defaultPages[path] ? 'published' : 'draft', changed: !!r?.changed, edited: !!r, updatedAt: iso(r?.updated_at), by: r?.by }; });
    return json({ items: all });
  }
  if (!action && method === 'POST') {
    const b = await readJson(req, 900000), path = String(b.path || '').trim();
    if (!pathOk(path) || path === '/') fail(400, 'Use a web address such as /campus-week, with small letters, numbers and hyphens.');
    if (reserved.test(path) || Object.hasOwn(defaultPages, path) || c.content.redirects[path]) fail(409, 'That web address is already used by the website.');
    const { data } = cleanPage({ sections: [], ...b.data });
    if (!data.title) fail(400, 'Give the page a title.');
    try { await db.query('insert into pw_cms_pages(path, title, data, updated_by) values ($1, $2, $3, $4)', [path, data.title, JSON.stringify(data), c.user.id]); } catch (e) { if (e.code === '23505') fail(409, 'A page already uses that web address.'); throw e; }
    await log(c, 'Created a page', path); return json(await getPage(c, path), 201);
  }
  const path = q.get('path');
  if (!pathOk(path)) fail(400, 'Unknown page.');
  if (!action && method === 'GET') return json(await getPage(c, path));
  const page = await getPage(c, path);
  if (!action && method === 'PUT') {
    const b = await readJson(req, 900000), { data, problems } = cleanPage(b.data || {});
    if (!data.title) fail(400, 'Give the page a title.');
    let ok;
    if (page.edited) ok = (await db.query('update pw_cms_pages set data = $3, title = $4, updated_by = $5, updated_at = now(), version = version + 1 where path = $1 and version = $2 returning path', [path, Number(b.version), JSON.stringify(data), data.title, c.user.id])).rows.length;
    else ok = Number(b.version) === 0 && (await db.query('insert into pw_cms_pages(path, title, data, updated_by) values ($1, $2, $3, $4) on conflict do nothing returning path', [path, data.title, JSON.stringify(data), c.user.id])).rows.length;
    if (!ok) stale();
    await revision(c, 'page', path, data);
    return json({ ...await getPage(c, path), problems });
  }
  if (!action && method === 'DELETE') {
    if (page.builtIn) fail(409, 'This page is part of the website. Use “Restore original” instead.');
    if (page.live) fail(409, 'Unpublish the page first. Then it can be deleted.');
    await db.query('delete from pw_cms_pages where path = $1', [path]); await log(c, 'Deleted a page', path); return json({ ok: true });
  }
  if (action === 'revisions') {
    if (!sub) return history(c, 'page', path);
    if (method === 'POST') { const d = await oldData(c, 'page', path, sub); await revision(c, 'page', path, page.data, 'Before restoring'); await db.query('insert into pw_cms_pages(path, title, data, updated_by) values ($1, $2, $3, $4) on conflict (path) do update set title = excluded.title, data = excluded.data, updated_by = excluded.updated_by, updated_at = now(), version = pw_cms_pages.version + 1', [path, d.title, JSON.stringify(d), c.user.id]); return json(await getPage(c, path)); }
  }
  if (method !== 'POST') return null;
  if (action === 'publish') {
    if (!page.edited) return json(page);
    const { data, problems } = cleanPage(page.data);
    if (!data.sections.some(s => !s.hidden)) problems.push('Add at least one section.');
    if (!data.description) problems.push('Add a description for search results.');
    if (problems.length) fail(422, 'This page is not ready to publish yet.', { problems });
    await db.query('update pw_cms_pages set data = $2, live = $2, published_at = now(), updated_by = $3, updated_at = now(), version = version + 1 where path = $1', [path, JSON.stringify(data), c.user.id]);
    await revision(c, 'page', path, data, 'Published'); await log(c, 'Published a page', path); await changed(c);
  } else if (action === 'unpublish') {
    if (page.builtIn) fail(409, 'This page is part of the website and stays public.');
    await db.query('update pw_cms_pages set live = null, updated_at = now(), version = version + 1 where path = $1', [path]); await log(c, 'Unpublished a page', path); await changed(c);
  } else if (action === 'original') {
    if (!page.builtIn) fail(409, 'There is no original for this page.');
    if (page.edited) { await revision(c, 'page', path, page.data, 'Before restoring the original'); await db.query('delete from pw_cms_pages where path = $1', [path]); await log(c, 'Restored the original page', path); await changed(c); }
  } else return null;
  return json(await getPage(c, path));
}

/* ---------- Media ---------- */
const mediaUrl = r => `/media/${r.id}/${r.name}`;
const mediaRow = r => ({ id: r.id, name: r.name, alt: r.alt, mime: r.mime, size: r.size, width: r.width, height: r.height, url: mediaUrl(r), createdAt: iso(r.created_at), by: r.by });
async function body(req, max) { const b = new Uint8Array(await req.arrayBuffer()); if (b.length > max) fail(413, 'That picture is over 4 MB. Choose a smaller one.'); return b; }
async function media(c, [id, action]) {
  const { db, req, method, q, env } = c;
  if (!id && method === 'GET') {
    const page = Math.max(1, Number(q.get('page')) || 1), find = '%' + (q.get('q') || '').slice(0, 80).replace(/[%_\\]/g, '\\$&') + '%';
    const { rows } = await db.query(`select m.id, m.name, m.alt, m.mime, m.size, m.width, m.height, m.created_at, u.name as by, count(*) over()::int as total from pw_cms_media m left join pw_cms_users u on u.id = m.created_by where m.name ilike $1 or m.alt ilike $1 order by m.created_at desc limit 30 offset ${(page - 1) * 30}`, [find]);
    return json({ items: rows.map(mediaRow), total: rows[0]?.total || 0, page, pages: Math.ceil((rows[0]?.total || 0) / 30) });
  }
  if (!id && method === 'POST') {
    const b = await body(req, 4 * 1024 * 1024), info = imageInfo(b);
    if (!info || !info.width || !info.height || info.width > 12000 || info.height > 12000) fail(415, 'Use a JPEG, PNG, WebP or GIF picture.');
    let name = ''; try { name = decodeURIComponent(req.headers.get('x-name') || ''); } catch { /* unnamed */ }
    const file = (slugify(name.replace(/\.[^.]*$/, '')).slice(0, 60) || 'picture') + '.' + info.mime.split('/')[1].replace('jpeg', 'jpg');
    let alt = ''; try { alt = decodeURIComponent(req.headers.get('x-alt') || ''); } catch { /* none */ }
    alt = text(alt, 240, 'The description');
    const key = crypto.randomUUID(), away = neonOn(env) ? `/media/${key}/${file}` : null;
    if (away) await putFile(env, away, b, info.mime);
    const { rows } = await db.query('insert into pw_cms_media(id, name, alt, mime, size, width, height, bytes, file, created_by) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id, name, alt, mime, size, width, height, created_at', [key, file, alt, info.mime, b.length, info.width, info.height, away ? null : bin(b), away, c.user.id]).catch(async e => { if (away) await dropFile(env, away); throw e; });
    return json(mediaRow(rows[0]), 201);
  }
  if (!uuidOk(id)) return null;
  if (action === 'small' && method === 'PUT') { const b = await body(req, 600000), info = imageInfo(b); if (info?.mime !== 'image/webp') fail(415, 'The small copy must be WebP.'); 
    if (!(await db.query('select 1 from pw_cms_media where id = $1', [id])).rows.length) return null;
    const away = neonOn(env) ? `/media/${id}/640.webp` : null;
    if (away) await putFile(env, away, b, 'image/webp');
    await db.query('update pw_cms_media set small = $2, small_file = $3 where id = $1', [id, away ? null : bin(b), away]); return json({ ok: true });
  }
  if (action === 'uses') return json({ items: await uses(db, id) });
  if (method === 'PUT') { const b = await readJson(req, 2000), { rows } = await db.query('update pw_cms_media set alt = $2 where id = $1 returning id, name, alt, mime, size, width, height, created_at', [id, text(b.alt, 240, 'The description')]); return rows[0] ? json(mediaRow(rows[0])) : null; }
  if (method === 'DELETE') { const used = await uses(db, id); if (used.length) fail(409, `This picture is used in ${used.slice(0, 3).map(u => `“${u}”`).join(', ')}${used.length > 3 ? ` and ${used.length - 3} more` : ''}. Replace it there first.`); const { rows } = await db.query('delete from pw_cms_media where id = $1 returning name, file, small_file', [id]); if (rows[0]) { for (const f of [rows[0].file, rows[0].small_file]) if (f && neonOn(env)) await dropFile(env, f); await log(c, 'Deleted a picture', rows[0].name); } return json({ ok: true }); }
  return null;
}
const bin = b => typeof Buffer === 'undefined' ? b : Buffer.from(b.buffer, b.byteOffset, b.byteLength);
const uses = async (db, id) => { const like = `%/media/${id}/%`; return (await db.query(`select title from pw_cms_posts where data::text like $1 or live::text like $1 union select title from pw_cms_pages where data::text like $1 or live::text like $1 union select title from pw_cms_newsletters where data::text like $1 union select name from pw_cms_authors where photo::text like $1`, [like])).rows.map(r => r.title || 'Untitled'); };
export async function serveMedia(db, path, params, env) {
  const id = path.split('/')[2];
  if (!db || !uuidOk(id)) return null;
  const small = params.get('w') === '640', { rows: [m] } = await db.query(`select mime, file, small_file, ${small ? 'coalesce(small, case when small_file is null then bytes end) as bytes, (small is not null or small_file is not null) as resized' : 'bytes, false as resized'} from pw_cms_media where id = $1`, [id]);
  if (!m) return null;
  const body = m.bytes || await getFile(env, m.resized ? m.small_file : m.file);
  return body && new Response(body, { headers: { 'Content-Type': m.resized ? 'image/webp' : m.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}

/* ---------- Small lists: authors, categories, tags, reading paths, banners and calls to action, redirects ---------- */
const internal = v => { const s = String(v || '').trim(); if (!pathOk(s)) fail(400, 'Use an address on this site, such as /about.'); return s; };
const newSlug = (v, name) => { const s = slugify(v || name); if (!slugOk(s)) fail(400, 'Add a name.'); return s; };
const usedBy = async (db, sql, v, what) => { const { rows } = await db.query(sql, v); if (rows.length) fail(409, `${rows.length === 1 ? 'One article uses' : `${rows.length} articles use`} this ${what}. Move ${rows.length === 1 ? 'it' : 'them'} first.`); };
const lists = {
  authors: { table: 'pw_cms_authors', order: 'position, name', fields: b => ({ name: text(b.name, 120, 'The name', 1), role: text(b.role, 120, 'The role'), bio: text(b.bio, 800, 'The biography'), standard: text(b.standard, 300, 'The rule'), kind: b.kind === 'desk' ? 'desk' : 'person', photo: b.photo?.src ? JSON.stringify(image(b.photo, 'Photo')) : null }), fixed: b => ({ slug: newSlug(b.slug, b.name) }), free: (db, r) => usedBy(db, `select 1 from pw_cms_posts where data->>'author' = $1 or live->>'author' = $1`, [r.slug], 'author') },
  categories: { table: 'pw_cms_categories', order: 'collection desc, position, name', fields: b => ({ name: text(b.name, 80, 'The name', 1), description: text(b.description, 240, 'The description'), label: text(b.label, 40, 'The label'), position: Math.round(Number(b.position)) || 0 }), fixed: b => ({ collection: b.collection === 'resources' ? 'resources' : 'blog', slug: newSlug(b.slug, b.name) }), check: b => { if (b.collection === 'resources' && ['topics', 'authors', 'reading-paths', 'search', 'saved', 'sign-in', 'newsletter', 'editorial-policy', 'studio', 'category', 'art', 'og', 'downloads'].includes(b.slug)) fail(409, 'That web address is used by the library. Choose another.'); }, free: (db, r) => usedBy(db, `select 1 from pw_cms_posts where (data->>'category' = $1 or live->>'category' = $1) and collection = $2`, [r.slug, r.collection], 'category') },
  tags: { table: 'pw_cms_tags', order: 'position, name', fields: b => ({ name: text(b.name, 80, 'The name', 1), question: text(b.question, 200, 'The question'), featured: b.featured === true }), fixed: b => ({ slug: newSlug(b.slug, b.name) }), free: (db, r) => usedBy(db, `select 1 from pw_cms_posts where data->'tags' ? $1 or live->'tags' ? $1`, [r.slug], 'tag') },
  paths: { table: 'pw_cms_paths', order: 'position, title', fields: b => ({ title: text(b.title, 120, 'The title', 1), line: text(b.line, 240, 'The description'), items: lines(b.items, 20).filter(slugOk), published: b.published !== false, position: Math.round(Number(b.position)) || 0 }), fixed: b => ({ slug: newSlug(b.slug, b.title) }) },
  blocks: { table: 'pw_cms_blocks', order: 'kind, position, name', bump: true, fields: b => { const l = linkField(b.link_url || b.link_label ? { label: b.link_label, href: b.link_url } : null, 'The link'), s = when(b.starts_at, 'The start'), e = when(b.ends_at, 'The end'); if (s && e && e <= s) fail(400, 'The end must be after the start.'); return { kind: b.kind === 'cta' ? 'cta' : 'banner', name: text(b.name, 80, 'The name', 1), title: text(b.title, 160, 'The heading', 1), body: text(b.body, 300, 'The text'), link_label: l?.label || '', link_url: l?.href || '', tone: ['navy', 'blue', 'warm', 'cool'].includes(b.tone) ? b.tone : 'navy', paths: lines(b.paths, 20, 160).map(p => p.endsWith('*') ? (pathOk(p.slice(0, -1).replace(/\/$/, '') || '/') ? p : fail(400, `“${p}” is not an address on this site.`)) : internal(p)), active: b.active === true, starts_at: s, ends_at: e, position: Math.round(Number(b.position)) || 0 }; }, free: async (db, r) => { if (r.kind === 'cta') { const { rows } = await db.query(`select path from pw_cms_pages where data::text like $1 or live::text like $1`, [`%${r.id}%`]); if (rows.length) fail(409, `This is shown on ${rows.map(x => x.path).join(', ')}. Remove it there first.`); } } },
};
async function simple(c, kind, id) {
  const { db, req, method } = c, L = lists[kind];
  if (method === 'GET' && !id) return json({ items: (await db.query(`select * from ${L.table} order by ${L.order}`)).rows });
  if (method === 'POST' && !id) {
    const b = await readJson(req, 20000), v = { ...L.fixed?.(b), ...L.fields(b) }; L.check?.(v);
    const k = Object.keys(v);
    try { const { rows } = await db.query(`insert into ${L.table}(${k.join(', ')}) values (${k.map((_, i) => '$' + (i + 1)).join(', ')}) returning *`, Object.values(v)); await log(c, `Added to ${kind}`, v.name || v.title); await changed(c); return json(rows[0], 201); }
    catch (e) { if (e.code === '23505') fail(409, 'Something with that name already exists.'); throw e; }
  }
  if (!uuidOk(id)) return null;
  const row = (await db.query(`select * from ${L.table} where id = $1`, [id])).rows[0];
  if (!row) fail(404, 'That is not here any more.');
  if (method === 'PUT') { const v = L.fields({ ...row, ...await readJson(req, 20000) }), k = Object.keys(v), { rows } = await db.query(`update ${L.table} set ${k.map((x, i) => `${x} = $${i + 2}`).join(', ')}${L.bump ? ', version = version + 1' : ''} where id = $1 returning *`, [id, ...Object.values(v)]); await log(c, `Changed ${kind}`, v.name || v.title); await changed(c); return json(rows[0]); }
  if (method === 'DELETE') { await L.free?.(db, row); await db.query(`delete from ${L.table} where id = $1`, [id]); await log(c, `Removed from ${kind}`, row.name || row.title); await changed(c); return json({ ok: true }); }
  return null;
}
async function moves(c) {
  const { db, req, method, q } = c;
  if (method === 'GET') return json({ items: (await db.query('select source, target, created_at from pw_cms_redirects order by created_at desc')).rows, builtIn: Object.keys(builtInRedirects).length });
  if (method === 'DELETE') { await db.query('delete from pw_cms_redirects where source = $1', [q.get('source')]); await changed(c); return json({ ok: true }); }
  const b = await readJson(req, 2000), source = internal(b.source), target = safeHref(b.target);
  if (!/^(\/|https:)/.test(target)) fail(400, 'Send visitors to an address that starts with / or https://.');
  if (source === '/' || source.startsWith('/admin') || source.startsWith('/api')) fail(400, 'That address cannot be redirected.');
  // Follow the chain so visitors can never be sent in a circle.
  let at = target; for (let i = 0; i < 20; i++) { if (at === source) fail(400, 'That would send visitors in a circle.'); at = c.content.redirects[at]; if (!at) break; }
  await db.query('insert into pw_cms_redirects(source, target) values ($1, $2) on conflict (source) do update set target = excluded.target', [source, target]);
  await log(c, 'Added a redirect', `${source} to ${target}`); await changed(c); return json({ ok: true }, 201);
}

/* ---------- Newsletters ---------- */
function cleanLetter(d) { return { subject: text(d.subject, 150, 'The subject'), preheader: text(d.preheader, 200, 'The preview line'), heading: text(d.heading, 160, 'The heading'), body: cleanDoc(d.body), posts: lines(d.posts, 8).filter(uuidOk), cta: linkField(d.cta, 'The button') }; }
const getLetter = async (c, id) => {
  const r = uuidOk(id) && (await c.db.query(`select n.*, u.name as by from pw_cms_newsletters n left join pw_cms_users u on u.id = n.updated_by where n.id = $1`, [id])).rows[0];
  if (!r) fail(404, 'That newsletter is not here.');
  const s = Object.fromEntries((await c.db.query('select status, count(*)::int as n from pw_cms_deliveries where newsletter_id = $1 group by status', [id])).rows.map(x => [x.status, x.n]));
  const e = s.failed ? (await c.db.query('select error from pw_cms_deliveries where newsletter_id = $1 and error is not null limit 1', [id])).rows[0]?.error : '';
  return { id, title: r.title || 'Untitled', status: r.status, data: r.data, sendAt: iso(r.send_at), sentAt: iso(r.sent_at), version: r.version, updatedAt: iso(r.updated_at), by: r.by, delivery: s, error: e };
};
async function newsletters(c, [id, action]) {
  const { db, req, method, env } = c;
  if (!id && method === 'GET') {
    await runNewsletters(db, env, c.content, 1);
    const { rows } = await db.query(`select n.id, n.title, n.status, n.send_at, n.sent_at, n.updated_at, u.name as by, (select count(*)::int from pw_cms_deliveries d where d.newsletter_id = n.id and d.status = 'sent') as sent, (select count(*)::int from pw_cms_deliveries d where d.newsletter_id = n.id) as total from pw_cms_newsletters n left join pw_cms_users u on u.id = n.updated_by order by n.updated_at desc limit 200`);
    return json({ items: rows.map(r => ({ id: r.id, title: r.title || 'Untitled', status: r.status, sendAt: iso(r.send_at), sentAt: iso(r.sent_at), updatedAt: iso(r.updated_at), by: r.by, sent: r.sent, total: r.total })), readers: (await db.query(`select count(*)::int as n from pw_cms_subscribers where status = 'active'`)).rows[0].n, mail: mailMode(env) });
  }
  if (!id && method === 'POST') { const d = cleanLetter(await readJson(req, 500000)), { rows } = await db.query('insert into pw_cms_newsletters(title, data, created_by, updated_by) values ($1, $2, $3, $3) returning id', [d.subject, JSON.stringify(d), c.user.id]); return json(await getLetter(c, rows[0].id), 201); }
  const n = await getLetter(c, id), draft = () => { if (n.status !== 'draft') fail(409, n.status === 'scheduled' ? 'Cancel the schedule before you change this.' : 'This newsletter has already gone out.'); };
  if (!action && method === 'GET') return json(n);
  if (!action && method === 'PUT') {
    draft(); const b = await readJson(req, 500000), d = cleanLetter(b.data || {});
    const { rows } = await db.query(`update pw_cms_newsletters set data = $3, title = $4, updated_by = $5, updated_at = now(), version = version + 1 where id = $1 and version = $2 and status = 'draft' returning id`, [id, Number(b.version), JSON.stringify(d), d.subject, c.user.id]);
    if (!rows.length) stale();
    await revision(c, 'newsletter', id, d); return json(await getLetter(c, id));
  }
  if (!action && method === 'DELETE') { if (!['draft', 'cancelled'].includes(n.status)) fail(409, 'Only drafts can be deleted. Sent newsletters are kept as a record.'); await db.query('delete from pw_cms_newsletters where id = $1', [id]); await log(c, 'Deleted a newsletter', n.title); return json({ ok: true }); }
  if (method !== 'POST') return null;
  if (action === 'duplicate') { const { rows } = await db.query('insert into pw_cms_newsletters(title, data, created_by, updated_by) values ($1, $2, $3, $3) returning id', [n.title, JSON.stringify(n.data), c.user.id]); return json(await getLetter(c, rows[0].id), 201); }
  if (action === 'cancel') { const { rows } = await db.query(`update pw_cms_newsletters set status = 'draft', send_at = null, version = version + 1 where id = $1 and status = 'scheduled' returning id`, [id]); if (!rows.length) fail(409, 'It is too late to cancel. Sending has started.'); await log(c, 'Cancelled a scheduled newsletter', n.title); return json(await getLetter(c, id)); }
  if (!mailReady(env)) fail(503, 'No email service is connected yet. Set RESEND_API_KEY and MAIL_FROM on the server first.');
  if (action === 'test') { const b = await readJson(req, 1000), to = String(b.to || c.user.email).trim().toLowerCase(); if (!emailOk(to)) fail(400, 'Enter a full email address.'); if (!n.data.subject) fail(422, 'Add a subject first.'); await limit(db, 'test-mail', c.user.id, 20, 60); const m = letter(n.data, { content: c.content, env }); await sendMail(db, env, [{ to, ...m, subject: '[Test] ' + m.subject }]).catch(e => fail(502, `The email service refused it: ${e.message}`)); return json({ ok: true, to }); }
  if (action === 'send') {
    admin(c); draft();
    const b = await readJson(req, 1000), at = when(b.at, 'The sending time'), p = [];
    if (Number(b.version) !== n.version) stale();
    if (!n.data.subject) p.push('Add a subject.');
    if (!plainText(n.data.body) && !n.data.posts.length) p.push('Write something, or choose articles.');
    if (!c.content.settings.address) p.push('Add your postal address in Settings. Many countries require it in newsletters.');
    if (p.length) fail(422, 'This newsletter is not ready to send.', { problems: p });
    if (at && +at > Date.now()) { await db.query(`update pw_cms_newsletters set status = 'scheduled', send_at = $2, version = version + 1 where id = $1 and status = 'draft'`, [id, at]); await log(c, 'Scheduled a newsletter', n.title); }
    else {
      const count = (await db.query(`select count(*)::int as n from pw_cms_subscribers where status = 'active'`)).rows[0].n;
      if (!count) fail(422, 'Nobody has confirmed a subscription yet, so there is no one to send this to.');
      await startNewsletter(db, id); await log(c, 'Sent a newsletter', n.title); await runNewsletters(db, env, c.content, 5);
    }
    return json(await getLetter(c, id));
  }
  return null;
}

/* ---------- Subscribers ---------- */
async function subscribers(c, [id, action]) {
  const { db, method, q } = c; admin(c);
  const st = ['pending', 'active', 'unsubscribed'].includes(q.get('status')) ? q.get('status') : null, find = '%' + (q.get('q') || '').slice(0, 100).replace(/[%_\\]/g, '\\$&') + '%';
  if (id === 'export') {
    const { rows } = await db.query(`select s.email, s.status, s.source, s.created_at, s.confirmed_at, s.unsubscribed_at, (select wording from pw_cms_consent x where x.subscriber_id = s.id and x.event = 'requested' order by at desc limit 1) as wording from pw_cms_subscribers s where ($1::text is null or s.status = $1) order by s.created_at`, [st]);
    await log(c, 'Exported subscribers', `${rows.length} people`);
    const cell = v => { let s = v instanceof Date ? v.toISOString() : String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    return new Response(['Email,Status,Source,Signed up,Confirmed,Unsubscribed,Agreed to', ...rows.map(r => Object.values(r).map(cell).join(','))].join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="pathwisse-subscribers.csv"', 'Cache-Control': 'no-store' } });
  }
  if (!id) {
    const page = Math.max(1, Number(q.get('page')) || 1), { rows } = await db.query(`select id, email, status, source, created_at, confirmed_at, unsubscribed_at, count(*) over()::int as total from pw_cms_subscribers where ($1::text is null or status = $1) and email ilike $2 order by created_at desc limit 50 offset ${(page - 1) * 50}`, [st, find]);
    const counts = Object.fromEntries((await db.query('select status, count(*)::int as n from pw_cms_subscribers group by status')).rows.map(r => [r.status, r.n]));
    return json({ items: rows.map(({ total, ...r }) => r), total: rows[0]?.total || 0, page, pages: Math.ceil((rows[0]?.total || 0) / 50), counts });
  }
  if (!uuidOk(id)) return null;
  if (action === 'consent') return json({ items: (await db.query('select event, wording, source, at from pw_cms_consent where subscriber_id = $1 order by at', [id])).rows });
  if (action === 'unsubscribe' && method === 'POST') { const { rows } = await db.query(`update pw_cms_subscribers set status = 'unsubscribed', unsubscribed_at = now(), confirm_hash = null where id = $1 and status <> 'unsubscribed' returning id`, [id]); if (rows.length) await db.query(`insert into pw_cms_consent(subscriber_id, event, source) values ($1, 'unsubscribed', $2)`, [id, `By ${c.user.name} in the CMS`]); return json({ ok: true }); }
  if (method === 'DELETE') { await db.query('delete from pw_cms_subscribers where id = $1', [id]); await log(c, 'Erased a subscriber'); return json({ ok: true }); }
  return null;
}

/* ---------- Enquiries, demos, feedback ---------- */
async function inbox(c, [id]) {
  const { db, method, req, q } = c;
  if (!id) { const st = ['new', 'open', 'done'].includes(q.get('status')) ? q.get('status') : null, page = Math.max(1, Number(q.get('page')) || 1), { rows } = await db.query(`select id, name, email, organisation, topic, message, status, created_at, count(*) over()::int as total from pw_public_inquiries where ($1::text is null or status = $1) order by created_at desc limit 40 offset ${(page - 1) * 40}`, [st]); return json({ items: rows.map(({ total, ...r }) => r), total: rows[0]?.total || 0, page, pages: Math.ceil((rows[0]?.total || 0) / 40) }); }
  if (!uuidOk(id)) return null;
  if (method === 'PUT') { const b = await readJson(req, 500); if (!['new', 'open', 'done'].includes(b.status)) fail(400, 'Unknown status.'); await db.query('update pw_public_inquiries set status = $2 where id = $1', [id, b.status]); return json({ ok: true }); }
  if (method === 'DELETE') { admin(c); await db.query('delete from pw_public_inquiries where id = $1', [id]); await log(c, 'Deleted an enquiry'); return json({ ok: true }); }
  return null;
}
async function demos(c, [id]) {
  const { db, method, req } = c;
  if (!id) return json({ items: (await db.query(`select * from pw_cms_demos order by (slot < now()), case when slot >= now() then slot end, slot desc limit 300`)).rows });
  if (!uuidOk(id)) return null;
  if (method === 'PUT') { const b = await readJson(req, 500); if (!['new', 'confirmed', 'done', 'cancelled'].includes(b.status)) fail(400, 'Unknown status.'); try { await db.query('update pw_cms_demos set status = $2 where id = $1', [id, b.status]); } catch (e) { if (e.code === '23505') fail(409, 'Another demo has taken that time since.'); throw e; } return json({ ok: true }); }
  if (method === 'DELETE') { admin(c); await db.query('delete from pw_cms_demos where id = $1', [id]); await log(c, 'Deleted a demo request'); return json({ ok: true }); }
  return null;
}

/* ---------- People, settings, activity, dashboard ---------- */
async function users(c, [id]) {
  const { db, method, req } = c; admin(c);
  if (!id && method === 'GET') return json({ items: (await db.query('select id, email, name, role, active, last_login_at, created_at from pw_cms_users order by active desc, name')).rows });
  if (!id && method === 'POST') { const b = await readJson(req, 2000); await createUser(db, { ...b, mustChange: true }); await log(c, 'Added a person', b.name); return json({ ok: true }, 201); }
  if (!uuidOk(id) || method !== 'PUT') return null;
  const b = await readJson(req, 2000), u = (await db.query('select * from pw_cms_users where id = $1', [id])).rows[0] || fail(404, 'That person is not here.');
  const role = ['admin', 'editor'].includes(b.role) ? b.role : u.role, active = typeof b.active === 'boolean' ? b.active : u.active;
  if (id === c.user.id && (role !== 'admin' || !active)) fail(409, 'You cannot remove your own admin access. Ask another admin.');
  await db.query('update pw_cms_users set role = $2, active = $3, name = $4 where id = $1', [id, role, active, text(b.name ?? u.name, 120, 'The name', 1)]);
  if (b.password) { checkNew(b.password); await db.query('update pw_cms_users set password_hash = $2, must_change = true where id = $1', [id, await hashPassword(b.password)]); }
  if (!active || b.password || role !== u.role) await db.query('delete from pw_cms_sessions where user_id = $1 and token_hash <> $2', [id, c.user.session]);
  await log(c, 'Changed a person', u.name); return json({ ok: true });
}
async function settings(c) {
  const { db, method, req } = c, saved = Object.fromEntries((await db.query(`select key, value from pw_cms_settings where key in ('site', 'weekly')`)).rows.map(r => [r.key, r.value]));
  if (method === 'GET') return json({ site: { email: '', socials: [], address: '', notify: '', ...saved.site }, weekly: saved.weekly || { label: '', question: '', sides: [], next: '' }, mail: mailMode(c.env), from: c.env.MAIL_FROM || '' });
  const b = await readJson(req, 20000);
  if (b.site) {
    admin(c); const s = b.site;
    if (!emailOk(s.email)) fail(400, 'Enter the public contact email.');
    if (s.notify && !emailOk(s.notify)) fail(400, 'Enter a full email address for notices.');
    const v = { email: s.email, notify: s.notify || '', address: text(s.address, 300, 'The address'), socials: lines(s.socials, 10, 200).map(u => /^https:\/\//.test(safeHref(u)) ? safeHref(u) : fail(400, `“${u}” must start with https://.`)) };
    await db.query(`insert into pw_cms_settings(key, value) values ('site', $1) on conflict (key) do update set value = excluded.value, updated_at = now()`, [JSON.stringify(v)]);
  }
  if (b.weekly) {
    const w = b.weekly, v = w.question ? { label: text(w.label, 60, 'The label') || 'This week’s question', question: text(w.question, 160, 'The question'), sides: (w.sides || []).slice(0, 3).map((s, i) => ({ id: 's' + i, label: text(s.label, 40, 'Each answer', 1), against: text(s.against, 600, 'The case against', 1) })), next: slugOk(w.next) ? w.next : '' } : null;
    if (v && v.sides.length < 2) fail(400, 'Give the question at least two answers.');
    await db.query(`insert into pw_cms_settings(key, value) values ('weekly', $1) on conflict (key) do update set value = excluded.value, updated_at = now()`, [JSON.stringify(v)]);
  }
  await log(c, 'Changed settings'); await changed(c); return json({ ok: true });
}
async function dashboard(c) {
  const { db } = c, q = async (s, v) => (await db.query(s, v)).rows;
  const [posts, recent, upcoming, subs, growth, mail, demo, views, terms, notes, activity] = await Promise.all([
    q(`select case when status = 'scheduled' and published_at <= now() then 'published' else status end as status, count(*)::int as n from pw_cms_posts group by 1`),
    q(`select p.*, u.name as by from pw_cms_posts p left join pw_cms_users u on u.id = p.updated_by where p.status <> 'archived' order by p.updated_at desc limit 5`),
    q(`select id, title, published_at as at, 'post' as kind from pw_cms_posts where status = 'scheduled' and published_at > now() union all select id, title, send_at, 'newsletter' from pw_cms_newsletters where status = 'scheduled' order by at limit 6`),
    q(`select count(*) filter (where status = 'active')::int as active, count(*) filter (where status = 'pending')::int as pending from pw_cms_subscribers`),
    q(`select to_char(d, 'YYYY-MM-DD') as day, (select count(*)::int from pw_cms_subscribers s where s.confirmed_at::date = d::date) as n from generate_series(current_date - 29, current_date, interval '1 day') d`),
    q(`select count(*)::int as n from pw_public_inquiries where status = 'new'`), q(`select count(*)::int as n from pw_cms_demos where status in ('new','confirmed') and slot > now()`),
    q(`select slug, sum(hits)::int as n from pw_cms_events where type = 'view' and day > current_date - 30 group by slug order by n desc limit 5`), q(`select slug as term, sum(hits)::int as n from pw_cms_events where type = 'search' and day > current_date - 30 group by slug order by n desc limit 6`),
    q(`select slug, useful, note, created_at from pw_cms_feedback where note <> '' order by created_at desc limit 4`), q(`select user_name, action, ref, at from pw_cms_audit order by at desc limit 8`),
  ]);
  const title = s => c.content.posts.find(p => p.slug === s)?.title || s;
  return json({ posts: Object.fromEntries(posts.map(r => [r.status, r.n])), recent: recent.map(postRow), upcoming, subscribers: subs[0], growth, enquiries: mail[0].n, demos: demo[0].n, views: views.map(v => ({ title: title(v.slug), n: v.n })), searches: terms, feedback: notes.map(n => ({ ...n, title: title(n.slug) })), activity, mail: mailMode(c.env) });
}

/* ---------- Preview ---------- */
async function preview(c) {
  const b = await readJson(c.req, 900000), { env, content } = c;
  if (b.kind === 'newsletter') return json({ html: letter(cleanLetter(b.data || {}), { content, env }).html });
  if (b.kind === 'post') { const d = cleanPost(b.data || {}), tax = await taxonomies(c.db); return json({ html: renderSite(liveUrl(d), undefined, content, { preview: 'Visitors cannot see this version yet.', post: postFrom({ id: 'preview', status: 'draft', published_at: b.publishedAt || new Date() }, { ...d, title: d.title || 'Untitled' }, tax) }).html }); }
  const path = pathOk(b.path) ? b.path : '/', { data } = cleanPage(b.data || {});
  return json({ html: renderSite(path, undefined, content, { preview: 'Visitors cannot see this version yet.', page: data, mark: true }).html });
}
/** POST /suggest: a search title and description for the article being written. */
async function writing(c) {
  if (c.method !== 'POST' || !neonOn(c.env)) return null;
  const b = await readJson(c.req, 400000), body = plainText(cleanDoc(b.body));
  if (body.length < 200) fail(400, 'Write a little more of the article first. A suggestion needs about 200 characters to go on.');
  await limit(c.db, 'suggest', c.user.id, 20, 60);
  const v = await suggest(c.env, { title: String(b.title || ''), text: body });
  return json({ title: v.title.slice(0, 120), description: v.description.slice(0, 320) });
}
/** GET /admin/preview/post/:id and /admin/preview/page?path= in a tab of its own, for signed-in people. */
export async function previewPage(c, parts) {
  if (parts[0] === 'post') { const r = await getPost(c, parts[1]); return renderSite(liveUrl(r.data), undefined, c.content, { preview: 'Only signed-in editors can open this page.', post: postFrom({ ...r, published_at: r.published_at || new Date() }, r.data, await taxonomies(c.db)) }).html; }
  const p = await getPage(c, c.q.get('path')); return renderSite(p.path, undefined, c.content, { preview: 'Only signed-in editors can open this page.', page: p.data }).html;
}

const routes = { posts, pages, media, newsletters, subscribers, inbox, demos, users, settings, dashboard, preview, suggest: writing, redirects: moves };
export async function adminApi({ req, env, db, content, url, ip, path }) {
  const parts = path.split('/').filter(Boolean).slice(2), [area, ...rest] = parts, method = req.method === 'HEAD' ? 'GET' : req.method;
  const c = { req, env, db, content, ip, method, q: url.searchParams, user: null };
  if (method !== 'GET' && req.headers.get('origin') !== url.origin && req.headers.get('origin') !== env.ALLOWED_ORIGIN) fail(403, 'This request did not come from the CMS.');
  if (area === 'session' || !db) { if (area === 'session' && db) c.user = await currentUser(req, db).catch(() => null); return area === 'session' ? session(c) : fail(503, 'The CMS has no database yet.'); }
  if (area === 'login' && method === 'POST') return login(c);
  c.user = await currentUser(req, db);
  if (area === 'logout' && method === 'POST') { if (c.user) await db.query('delete from pw_cms_sessions where token_hash = $1', [c.user.session]); return json({ ok: true }, 200, { 'Set-Cookie': cookie(req, '', 0) }); }
  if (!c.user) fail(401, 'Sign in again to go on. Your unsaved work stays on this page.');
  if (area === 'password' && method === 'POST') return password(c);
  if (c.user.must_change) fail(403, 'Choose your own password first.', { mustChange: true });
  if (area === 'activity') { admin(c); return json({ items: (await db.query('select user_name, action, ref, at from pw_cms_audit order by at desc limit 200')).rows }); }
  if (area === 'outbox') { admin(c); return json({ items: (await db.query('select id, recipient, subject, body, created_at from pw_cms_outbox order by created_at desc limit 50')).rows }); }
  if (area === 'links') return json({ items: siteRoutes(content) });
  const answer = Object.hasOwn(lists, area) ? await simple(c, area, rest[0]) : Object.hasOwn(routes, area) ? await routes[area](c, rest) : null;
  return answer || fail(404, 'Not found.');
}
export { Problem, json };
