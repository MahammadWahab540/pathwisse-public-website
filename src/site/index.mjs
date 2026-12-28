import { html, raw, esc } from './html.mjs';
import { document_, trail, ORIGIN, audienceOf } from './layout.mjs';
import { renderSections, sectionSchema, picture, button } from './sections.mjs';
import { visual } from './visuals.mjs';
import { fileContent } from './content.mjs';
import { libraryPage, libraryRoutes, articlePage } from './library.mjs';
import { renderPricingPages, renderWorkPages } from '../experience/engine.mjs';

/**
 * Turns an address and the content into { status, html, redirect }. Pure: no network, no database.
 * The Node server, the Worker, the Lambda and the static build all call this one function.
 */
const app = 'https://app.pathwisse.com';
const engine = new Set(['/experience', '/experience/companies', '/job-simulations', '/challenges', '/projects', '/pricing/checkout']);

function auth(path) {
  const up = path === '/signup';
  return {
    title: up ? 'Start for free' : 'Log in', description: up ? 'Create your Pathwisse account.' : 'Log in to pick up where you stopped.', noindex: true,
    body: html`<section class="auth"><div class="auth-copy g-w g-cool"><div><h1>${up ? 'Start for free' : 'Welcome back'}</h1><p class="lead">${up ? 'Create your Pathwisse account. You finish it in the learning app, on a secure page.' : 'Log in to pick up where you stopped. You continue in the learning app.'}</p>${button({ label: up ? 'Create an account' : 'Log in', href: `${app}/auth/${up ? 'signup' : 'login'}` })}${up ? html`<p class="hint">By creating an account you agree to the <a href="/terms">terms</a> and the <a href="/privacy">privacy policy</a>.</p>` : html`<p><a class="tl" href="${app}/auth/login">Forgot your password?</a></p>`}<p>${up ? 'Already have an account?' : 'New to Pathwisse?'} <a class="tl" href="${up ? '/login' : '/signup'}">${up ? 'Log in' : 'Create an account'}</a></p><p class="hint">Work at Pathwisse? <a href="/admin">Open the content studio</a>.</p></div></div><div class="auth-art">${picture({ src: 'band' }, { sizes: '50vw', eager: true, alt: '' })}${visual('openroles')}</div></section>`,
  };
}
const lost = () => ({
  status: 404, title: 'Page not found', description: 'This page does not exist.', noindex: true,
  body: html`<section class="lost">${picture({ src: 'night' }, { eager: true, alt: '' })}<div class="wrap"><p class="eyebrow">404</p><h1>This path ends here</h1><p class="lead">The page has moved or never existed.</p><form action="/resources/search" role="search"><label class="sr" for="lost-q">Search</label><input id="lost-q" name="q" type="search" placeholder="Search Pathwisse" maxlength="120"><button class="b b-solid" type="submit">Search</button></form><div class="actions"><a class="b b-solid" href="/">Go to homepage</a><a class="b b-ghost" href="/career-paths">Explore roadmaps</a></div></div></section>`,
});

export function renderSite(path, params = new URLSearchParams(), content = fileContent(), { preview = '', page: draft = null, post = null, mark = false } = {}) {
  const c = content, common = { settings: c.settings, banners: c.banners, path, preview };
  const out = (o, status = o.status || 200) => ({ status, html: document_({ ...common, ...o, path: o.path || path, canonical: o.path || path }), page: o });
  if (post) return out(articlePage(c, post, preview));
  const moved = !draft && c.redirects[path];
  if (moved) return { status: 301, redirect: moved };
  if (engine.has(path)) {
    const shell = { document: o => document_({ ...common, path, title: o.title, description: o.description, noindex: o.noindex, sections: false, css: ['work'], js: o.js === 'pricing' ? ['pricing'] : ['work'], bodyClass: 'pw', audience: audienceOf(path), crumbs: trail(path, o.title), schema: o.jsonLd ? [].concat(o.jsonLd).map(({ '@context': _, ...x }) => x) : [], body: raw(o.body) }) };
    const page = renderPricingPages(path, params, shell, { preview: false }) ?? renderWorkPages(path, params, shell, { preview: false });
    if (page) return { status: 200, html: page };
  }
  if (path === '/login' || path === '/signup') return out(auth(path));
  if (/^\/(resources|blog)(\/|$)/.test(path)) {
    const p = libraryPage(c, path, params);
    if (p?.redirect) return { status: 301, redirect: p.redirect };
    if (p) return out(p);
  }
  const page = draft || (Object.hasOwn(c.pages, path) ? c.pages[path] : null);
  if (!page) return out(lost());
  const list = trail(path, page.title);
  const ctx = { path, params, crumbs: list, posts: c.posts, blocks: c.blocks, settings: c.settings };
  return out({
    title: page.seoTitle || page.title, description: page.description, audience: page.audience || audienceOf(path), noindex: page.noindex || [...params.keys()].some(k => ['q', 'page', 'category'].includes(k)), image: page.image || undefined, crumbs: list, schema: sectionSchema(page.sections),
    js: page.sections.some(s => s.type === 'demo_form' && !s.hidden) ? ['post'] : [], body: renderSections(page.sections, ctx, mark),
  });
}

/** Every address the site answers with a page. */
export const siteRoutes = (c = fileContent()) => [...new Set([...Object.keys(c.pages), ...engine, '/login', '/signup', ...libraryRoutes(c)])];
const hidden = new Set(['/login', '/signup', '/pricing/checkout', '/resources/search', '/resources/saved', '/resources/sign-in', '/resources/newsletter/confirm', '/resources/newsletter/unsubscribe', '/resources/community-stories/share']);
export function sitemap(c = fileContent()) {
  const posts = new Map(c.posts.map(p => [p.url, p]));
  const live = new Set(c.posts.filter(p => !p.meta.noindex));
  const ok = p => {
    if (hidden.has(p)) return false;
    if (posts.has(p)) return live.has(posts.get(p));
    if (/^\/(resources|blog\/category)\//.test(p)) { const x = libraryPage(c, p, new URLSearchParams()); return !!x && !x.redirect && !x.noindex; }
    return !c.pages[p]?.noindex;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${siteRoutes(c).filter(ok).map(p => { const d = posts.get(p)?.updatedAt || c.pages[p]?.updatedAt; return `<url><loc>${ORIGIN}${p}</loc>${d ? `<lastmod>${d.slice(0, 10)}</lastmod>` : ''}</url>`; }).join('')}</urlset>`;
}
export function feed(c = fileContent()) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Pathwisse</title><link>${ORIGIN}/resources</link><atom:link href="${ORIGIN}/feed.xml" rel="self" type="application/rss+xml"/><description>Ideas for working lives</description><language>en-GB</language>${c.posts.filter(p => !p.meta.noindex).slice(0, 30).map(p => `<item><title>${esc(p.title)}</title><link>${ORIGIN}${p.url}</link><guid>${ORIGIN}${p.url}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`).join('')}</channel></rss>`;
}
export const robots = 'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: https://pathwisse.com/sitemap.xml\n';
