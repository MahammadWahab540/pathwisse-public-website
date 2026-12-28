import { fileContent } from '../site/content.mjs';
import { emailOk, fail, hashPassword } from './util.mjs';

/** First-run work: tables, the content the site ships with, and the first admin. Each step can run again safely. */
export async function migrate(db, files) {
  // PGlite, used for local work, has gen_random_uuid built in and does not ship pgcrypto.
  const run = db.exec ? sql => db.exec(sql.replace(/^create extension .*$/m, '')) : sql => db.query(sql);
  const { rows } = await db.query(`select to_regclass('public.pw_public_inquiries') is not null as ready`);
  if (!rows[0].ready) await run(files.base);
  await run(files.cms);
}
export const postData = p => ({ collection: p.collection, slug: p.slug, title: p.title, excerpt: p.excerpt, body: p.body, category: p.category.slug, format: p.format, author: p.author.slug, cover: p.cover, tags: p.tags, featured: p.featured, reviewed: p.reviewed, meta: p.meta, updatedAt: p.updatedAt });
export async function seed(db) {
  const { rows } = await db.query(`select 1 from pw_cms_settings where key = 'seeded'`);
  if (rows.length) return false;
  const c = fileContent();
  await db.tx(async t => {
    for (const [i, a] of c.authors.entries()) await t.query(`insert into pw_cms_authors(slug, name, role, bio, standard, kind, position) values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing`, [a.slug, a.name, a.role || '', a.bio || '', a.standard || '', a.kind === 'person' ? 'person' : 'desk', i]);
    for (const x of c.categories) await t.query(`insert into pw_cms_categories(collection, slug, name, description, label, position) values ($1, $2, $3, $4, $5, $6) on conflict do nothing`, [x.collection, x.slug, x.name, x.description, x.label, x.position]);
    for (const [i, x] of c.tags.entries()) await t.query(`insert into pw_cms_tags(slug, name, question, featured, position) values ($1, $2, $3, $4, $5) on conflict do nothing`, [x.slug, x.name, x.question || '', x.featured, i]);
    for (const p of c.allPosts) { const d = JSON.stringify(postData(p)), on = p.status === 'published'; await t.query(`insert into pw_cms_posts(collection, slug, title, status, data, live, live_slug, live_collection, published_at) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict do nothing`, [p.collection, p.slug, p.title, on ? 'published' : 'draft', d, on ? d : null, on ? p.slug : null, on ? p.collection : null, on ? p.publishedAt : null]); }
    // Short entries from the earlier content table become drafts, so nothing written there is lost.
    const old = await t.query(`select section, slug, title, description from public.pw_public_content where published and section in ('blog','guides','updates','insights')`);
    for (const r of old.rows) {
      const d = { collection: 'blog', slug: r.slug, title: r.title, excerpt: r.description.slice(0, 400), body: { type: 'doc', content: [] }, category: r.section === 'updates' ? 'product-updates' : 'learning', format: '', author: 'practice-desk', cover: null, tags: [], featured: false, reviewed: true, meta: {}, updatedAt: new Date().toISOString() };
      await t.query(`insert into pw_cms_posts(collection, slug, title, data) values ('blog', $1, $2, $3) on conflict do nothing`, [r.slug, r.title, JSON.stringify(d)]);
    }
    for (const [i, p] of c.paths.entries()) await t.query(`insert into pw_cms_paths(slug, title, line, items, position) values ($1, $2, $3, $4, $5) on conflict do nothing`, [p.slug, p.title, p.line, p.items, i]);
    await t.query(`insert into pw_cms_settings(key, value) values ('site', $1), ('weekly', $2), ('seeded', 'true') on conflict (key) do nothing`, [JSON.stringify({ email: c.settings.email, socials: [], address: '', notify: '' }), JSON.stringify(c.settings.weekly)]);
  });
  return true;
}
export async function createUser(db, { email, name, password, role = 'editor', mustChange = false }) {
  email = String(email || '').trim().toLowerCase(); name = String(name || '').trim();
  if (!emailOk(email)) fail(400, 'Enter a full email address.');
  if (!name || name.length > 120) fail(400, 'Enter a name.');
  checkNew(password);
  if (!['admin', 'editor'].includes(role)) fail(400, 'Choose admin or editor.');
  try { return (await db.query('insert into pw_cms_users(email, name, role, password_hash, must_change) values ($1, $2, $3, $4, $5) returning id', [email, name, role, await hashPassword(password), mustChange])).rows[0].id; }
  catch (e) { if (e.code === '23505') fail(409, 'Someone with that email already has an account.'); throw e; }
}
export function checkNew(p) {
  if (typeof p !== 'string' || p.length < 12) fail(400, 'Use at least 12 characters for the password.');
  if (p.length > 200) fail(400, 'That password is too long.');
  if (new Set(p.toLowerCase()).size < 5 || /^(password|pathwisse|qwerty|123456)/i.test(p)) fail(400, 'That password is easy to guess. Try three or four unrelated words.');
}
