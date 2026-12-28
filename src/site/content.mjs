import { blogPosts } from '../catalog.mjs';
import { seedData } from '../experience/engine.mjs';
import { fromMarkdown, minutes, plainText } from './richtext.mjs';
import { slugify } from './html.mjs';
import { defaultPages, redirects } from './pages.mjs';
import { defaultSettings } from './layout.mjs';

/**
 * The website's content as one plain object, the same shape whether it comes from the files here
 * or from the CMS database (src/cms/content.mjs). Renderers only ever see this shape.
 */
export const categories = [
  ['resources', 'articles', 'Articles', 'Educational insights, career guidance and practical knowledge.', 'Article'],
  ['resources', 'perspectives', 'Perspectives', 'Arguments we are willing to sign, each with the best case against.', 'Perspective'],
  ['resources', 'future-of-work', 'The Future of Work', 'Emerging careers, shifting tools and changing industries.', 'Article'],
  ['resources', 'career-guides', 'Career Guides', 'What to do next, in an order you can follow.', 'Guide'],
  ['resources', 'research', 'Research & Insights', 'What published evidence says, and what it does not.', 'Research'],
  ['resources', 'playbooks', 'Playbooks', 'Frameworks and templates to use on your own decisions.', 'Playbook'],
  ['resources', 'community-stories', 'Community Stories', 'Lessons from people doing the work. Published only with consent.', 'Story'],
  ['blog', 'system-design', 'System Design', 'How software behaves as it grows.', 'System design'],
  ['blog', 'engineering', 'Engineering', 'Notes on building and improving things.', 'Engineering'],
  ['blog', 'careers', 'Careers', 'Roles, and what the work is really like.', 'Careers'],
  ['blog', 'learning', 'Learning', 'Getting better, on purpose.', 'Learning'],
  ['blog', 'product', 'Product', 'Deciding what to build and showing that it worked.', 'Product'],
  ['blog', 'product-updates', 'Product updates', 'What is new in Pathwisse.', 'Update'],
].map(([collection, slug, name, description, label], position) => ({ collection, slug, name, description, label, position }));
const cat = (collection, slug) => categories.find(c => c.collection === collection && c.slug === slug);
export const postUrl = p => p.collection === 'blog' ? `/blog/${p.slug}` : `/resources/${p.category.slug}/${p.slug}`;
export const emptyMeta = { question: '', takeaway: '', audience: [], careers: [], skills: [], sources: [], counter: '', changeMind: '', method: '', produces: '', template: '', cta: null, seoTitle: '', seoDescription: '', socialImage: '', illustrative: false, noindex: false };
/** Fills in everything derived from the stored fields. */
export const finishPost = p => ({ ...p, meta: { ...emptyMeta, ...p.meta }, url: postUrl(p), minutes: minutes(p.body), text: plainText(p.body) });

let memo;
export function fileContent() {
  if (memo) return memo;
  const seed = seedData(), authors = seed.authors.map(({ slug, name, role, bio, standard, kind }) => ({ slug, name, role, bio, standard, kind, photo: null }));
  const author = slug => { const a = authors.find(x => x.slug === slug); return { slug: a.slug, name: a.name }; };
  const all = seed.pieces.map(p => {
    const { topics = [], tags = [], cover, coverAlt, ...meta } = p.meta;
    return { id: 'r-' + p.slug, collection: 'resources', slug: p.slug, category: cat('resources', p.category), format: p.format, title: p.title, excerpt: p.dek, body: fromMarkdown(p.body), author: author(p.author_slug), status: p.status, featured: p.featured, reviewed: p.reviewed, publishedAt: p.published_at || '', updatedAt: p.updated_at || p.published_at || '', cover: cover ? { src: cover, alt: coverAlt || '' } : null, tags: [...new Set([...topics, ...tags.map(slugify)])], meta: { ...meta, noindex: !p.reviewed || !!meta.illustrative } };
  }).concat(blogPosts.map((p, i) => {
    const day = new Date(Date.UTC(2026, 10, 27 - i * 3, 3, 30)).toISOString();
    const content = (p.sections || []).flatMap(s => [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: s.heading }] }, ...fromMarkdown(s.body).content,
      ...(s.callout ? [{ type: 'callout', content: fromMarkdown(s.callout).content }] : []),
      ...(s.code ? [{ type: 'codeBlock', content: [{ type: 'text', text: s.code }] }] : [])]);
    const c = cat('blog', slugify(p.category)) || cat('blog', 'learning');
    return { id: 'b-' + p.slug, collection: 'blog', slug: p.slug, category: c, format: c.label, title: p.title, excerpt: p.description, body: { type: 'doc', content }, author: author('practice-desk'), status: 'published', featured: !!p.featured, reviewed: true, publishedAt: day, updatedAt: day, cover: null, tags: [], meta: { cta: p.cta ? { href: p.cta[0], label: p.cta[1].replace(/\s*→$/, '') } : null } };
  })).map(finishPost);
  const tags = [...seed.topics.map(t => ({ slug: t.slug, name: t.title, question: t.question, featured: true })), ...[...new Set(seed.pieces.flatMap(p => p.meta.tags || []))].map(t => ({ slug: slugify(t), name: t[0].toUpperCase() + t.slice(1), question: '', featured: false }))];
  memo = {
    source: 'files', settings: { ...defaultSettings, weekly: seed.settings.find(s => s.key === 'weekly')?.value || null },
    pages: defaultPages, authors, tags, categories, redirects, blocks: [], banners: [],
    paths: seed.paths.map(({ slug, title, line, items }) => ({ slug, title, line, items })),
    allPosts: all, posts: all.filter(p => p.status === 'published').sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
  };
  return memo;
}
