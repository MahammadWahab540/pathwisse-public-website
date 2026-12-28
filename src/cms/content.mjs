import { database } from '../db.mjs';
import { fileContent, finishPost } from '../site/content.mjs';
import { defaultPages, redirects as fileRedirects } from '../site/pages.mjs';
import { defaultSettings } from '../site/layout.mjs';
import { iso } from './util.mjs';

/** Published content from the database, in the shape the renderers read. Kept for 15 seconds. */
const TTL = 15000;
const memory = new Map();
let generation = 0;
/** Called after every CMS write so this process shows the change at once. Others follow within the TTL. */
export const forget = () => { generation++; for (const m of memory.values()) m.at = 0; };

export function postFrom(row, data, { authors, categories }) {
  const cat = categories.find(c => c.collection === data.collection && c.slug === data.category) || { slug: data.category || 'articles', name: data.category || 'Articles', label: 'Article', collection: data.collection };
  const a = authors.find(x => x.slug === data.author) || { slug: 'pathwisse', name: 'Pathwisse' };
  return finishPost({
    id: row.id, collection: data.collection, slug: data.slug, category: cat, format: data.format || cat.label || cat.name, title: data.title, excerpt: data.excerpt, body: data.body,
    author: { slug: a.slug, name: a.name }, status: row.status, featured: !!data.featured, reviewed: data.reviewed !== false, publishedAt: iso(row.published_at || row.updated_at || new Date()), updatedAt: iso(data.updatedAt || row.published_at || row.updated_at || new Date()),
    cover: data.cover || null, tags: data.tags || [], meta: data.meta || {},
  });
}
export async function taxonomies(db) {
  const [a, c, t] = await Promise.all([db.query('select id, slug, name, role, bio, standard, kind, photo from pw_cms_authors order by position, name'), db.query('select id, collection, slug, name, description, label, position from pw_cms_categories order by collection desc, position, name'), db.query('select id, slug, name, question, featured from pw_cms_tags order by position, name')]);
  return { authors: a.rows, categories: c.rows, tags: t.rows };
}
async function read(db) {
  const tax = await taxonomies(db);
  const [posts, pages, blocks, paths, moved, settings] = await Promise.all([
    db.query(`select id, status, live, published_at, updated_at from pw_cms_posts where live is not null and status in ('published','scheduled') and published_at <= now() order by published_at desc`),
    db.query('select path, live, published_at from pw_cms_pages where live is not null'),
    db.query(`select * from pw_cms_blocks where active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()) order by position, name`),
    db.query('select slug, title, line, items from pw_cms_paths where published order by position, title'),
    db.query('select source, target from pw_cms_redirects'),
    db.query('select key, value from pw_cms_settings'),
  ]);
  const saved = Object.fromEntries(settings.rows.map(r => [r.key, r.value]));
  if (!saved.seeded) return null;
  const list = posts.rows.map(r => postFrom(r, r.live, tax));
  return {
    source: 'cms', settings: { ...defaultSettings, ...saved.site, weekly: saved.weekly || null }, ...tax,
    pages: { ...defaultPages, ...Object.fromEntries(pages.rows.map(r => [r.path, { ...r.live, path: r.path, updatedAt: iso(r.published_at) }])) },
    redirects: { ...fileRedirects, ...Object.fromEntries(moved.rows.map(r => [r.source, r.target])) },
    blocks: blocks.rows.filter(b => b.kind === 'cta'), banners: blocks.rows.filter(b => b.kind === 'banner'), paths: paths.rows, posts: list, allPosts: list,
  };
}
export async function loadContent(env) {
  if (!env.DB && !env.DATABASE_URL) return fileContent();
  const key = env.DATABASE_URL || 'injected', m = memory.get(key) || { at: 0, value: null, busy: null };
  memory.set(key, m);
  if (m.value && Date.now() - m.at < TTL) return m.value;
  const started = generation;
  // Requests on Workers cannot wait on each other's sockets, so only long-lived hosts share a read.
  const work = m.busy || (async () => {
    try {
      const value = await read(await database(env)) || fileContent();
      m.value = value; m.at = started === generation ? Date.now() : 0;
      return value;
    } catch (e) {
      console.error(JSON.stringify({ event: 'content_unavailable', error: e.name, code: e.code }));
      m.at = Date.now() - TTL + 3000;
      return m.value || fileContent();
    }
  })();
  if (!env.DB) { m.busy = work; work.finally(() => { m.busy = null; }); }
  return work;
}
