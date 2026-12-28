import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { site, asset } from './helpers.mjs';
import { handle } from '../src/service.mjs';
import { siteRoutes, sitemap, feed, renderSite } from '../src/site/index.mjs';
import { defaultPages, redirects } from '../src/site/pages.mjs';
import { cleanSections } from '../src/site/schema.mjs';
import { searchCatalog } from '../src/catalog.mjs';

const get = site(), routes = siteRoutes();
// Every address the previous website answered, apart from those listed as redirects.
const before = '/ /career-paths /career-paths/ai-engineer /career-paths/product-manager /career-paths/growth-marketing /roadmaps /roadmaps/ai-engineer /skills /job-simulations /job-simulations/growth-marketing /projects /labs /labs/vector-search /labs/experiment-lab /assessments /challenges /guides /library /blog /insights /tools /startups /updates /ideas /institutions /companies /education /about /contact /help /pricing /pricing/checkout /privacy /terms /refund-policy /community /mentorship /career-discovery /personalised-learning /login /signup /experience /experience/companies /resources /resources/articles /resources/perspectives /resources/future-of-work /resources/career-guides /resources/research /resources/playbooks /resources/community-stories /resources/reading-paths /resources/topics /resources/authors /resources/search /resources/saved /resources/sign-in /resources/newsletter /resources/newsletter/confirm /resources/newsletter/unsubscribe /resources/editorial-policy /resources/community-stories/share /resources/future-of-work/a-job-is-a-bundle-of-tasks /blog/build-proof'.split(' ');

test('every page renders once, with one h1, unique ids and links that lead somewhere', async () => {
  const known = new Set(routes);
  for (const path of routes) {
    const r = renderSite(path), h = r.html;
    assert.equal(r.status, 200, path);
    assert.equal((h.match(/<h1[ >]/g) || []).length, 1, `${path}: one h1`);
    assert.doesNotMatch(h, /undefined|\[object |NaN/, path);
    const ids = [...h.matchAll(/ id="([^"]*)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), [], `${path}: repeated ids`);
    for (const m of h.matchAll(/<img(?![^>]* alt=)[^>]*>/g)) assert.fail(`${path}: picture without alt ${m[0]}`);
    for (const m of h.matchAll(/href="(\/[^"?#]*)(?:[?#][^"]*)?"/g)) assert.ok(known.has(m[1]) || m[1] === '/admin' || /\.(css|js|svg|xml|md|webp|png|woff2)$/.test(m[1]), `${path} links to ${m[1]}`);
  }
});
test('earlier addresses still work', async () => {
  for (const path of before) { const r = await get(path); assert.ok(r.status === 200 || (r.status === 301 && routes.includes(r.headers.get('location'))), `${path} ${r.status}`); }
  for (const [from, to] of Object.entries(redirects)) { assert.equal((await get(from)).status, 301, from); assert.ok(routes.includes(to), to); }
  assert.equal((await get('/about/')).status, 308);
  assert.equal((await get('/resources/studio')).headers.get('location'), '/admin');
});
test('missing pages answer 404', async () => { for (const p of ['/fake', '/constructor', '/career-paths/not-a-role', '/resources/nope', '/blog/nope', '/resources/topics/nope']) assert.equal((await get(p)).status, 404, p); });
test('shipped pages pass the same checks as pages saved in the CMS', () => { for (const [path, p] of Object.entries(defaultPages)) { assert.deepEqual(cleanSections(p.sections).problems, [], path); assert.ok(p.description, path); } });
test('files the pages ask for exist and are served', async () => {
  const files = new Set(); for (const path of routes) for (const m of renderSite(path).html.matchAll(/(?:src|href)="(\/[^"?#]+\.(?:css|js|svg|webp|png|woff2))[^"]*"/g)) files.add(m[1]);
  for (const css of ['base', 'site', 'article', 'work']) for (const m of (await readFile(new URL(`../public/${css}.css`, import.meta.url), 'utf8')).matchAll(/url\(["']?(\/[^"')]+)/g)) files.add(m[1]);
  for (const f of files) assert.equal((await get(f)).status, 200, f);
  assert.equal((await get('/../package.json')).status, 404); assert.equal((await get('/images/../../package.json')).status, 404);
});
test('search text is escaped', async () => { for (const p of ['/skills?q=', '/resources/search?q=']) { const h = await (await get(p + encodeURIComponent('"><script>alert(1)</script>'))).text(); assert.doesNotMatch(h, /<script>alert/); } });
test('search finds pieces by meaning and says when nothing matches', async () => { assert.match(await (await get('/resources/search?q=will+ai+replace+my+job')).text(), /a-job-is-a-bundle-of-tasks/); assert.match(await (await get('/resources/search?q=zzqx')).text(), /Nothing matches/); });
test('catalogue API', async () => {
  assert.ok(searchCatalog('career-paths', 'product').items.some(x => x.slug === 'product-manager'));
  const r = await get('/api/public/catalog/skills?limit=2&page=2'), b = await r.json(); assert.equal(b.items.length, 2); assert.equal(b.page, 2);
  assert.equal((await get('/api/public/catalog/skills?limit=999')).status, 400); assert.equal((await get('/api/public/catalog/constructor')).status, 404);
  assert.equal((await get('/api/public/mfe/manifest.json')).headers.get('access-control-allow-origin'), '*');
});
test('forms refuse plainly when nothing is connected', async () => {
  for (const p of ['/api/public/inquiries', '/api/public/demos', '/api/resources/newsletter']) { const r = await get(p, { method: 'POST', body: '{}' }); assert.equal(r.status, 503, p); assert.ok((await r.json()).message); }
  assert.equal((await get('/api/public/content/blog')).status, 503); assert.equal((await get('/api/public/platform/catalog/invalid')).status, 404); assert.equal((await get('/api/admin/posts')).status, 503);
});
test('search engines and security headers', async () => {
  assert.match(sitemap(), /\/roadmaps\/ai-engineer</); assert.match(sitemap(), /\/experience</); assert.doesNotMatch(sitemap(), /admin|resources\/saved|resources\/sign-in|pricing\/checkout|refund-policy/); assert.match(feed(), /<item>/);
  const r = await get('/career-paths'), h = await r.text();
  assert.equal(r.headers.get('x-frame-options'), 'DENY'); assert.ok(r.headers.get('x-request-id')); assert.doesNotMatch(r.headers.get('content-security-policy'), /script-src[^;]*unsafe/);
  for (const x of [/rel="canonical"/, /og:image"/, /twitter:card/, /application\/ld\+json/]) assert.match(h, x);
  for (const path of routes) for (const m of renderSite(path).html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  assert.doesNotMatch(h, /<script(?![^>]*(src=|type="application))/, 'no inline scripts');
});
test('the earlier Supabase set-up still accepts enquiries', async () => {
  const original = globalThis.fetch; let written;
  const env = ok => ({ SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x', ENABLE_INQUIRIES: 'true', INQUIRY_RATE_LIMIT: { limit: async () => ({ success: ok }) } });
  const send = (origin, ok, body = '{}') => handle(new Request('https://pathwisse.com/api/public/inquiries', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' }, body }), env(ok), asset);
  globalThis.fetch = async (u, init) => { if (new URL(u).pathname.endsWith('pw_public_content')) return Response.json([{ slug: 'one' }]); written = JSON.parse(init.body); return new Response(null, { status: 201 }); };
  try {
    assert.equal((await send('https://evil.example', true)).status, 403); assert.equal((await send('https://pathwisse.com', false)).status, 429);
    assert.equal((await send('https://pathwisse.com', true, JSON.stringify({ email: 'test@example.com', topic: 'General', message: 'Test inquiry message', consent: true }))).status, 201); assert.equal(written.consent, true);
    assert.equal((await (await handle(new Request('https://pathwisse.com/api/public/content/blog'), env(true), asset)).json()).items.length, 1);
  } finally { globalThis.fetch = original; }
});
test('only demo pages carry the posting animation', async () => {
  for (const p of ['/business/demo', '/institutions/demo']) { const t = await (await get(p)).text(); assert.match(t, /\/post\.js/, p); assert.match(t.slice(t.indexOf('class="head-end"'), t.indexOf('class="burger"')), /post-i/, p); }
  for (const p of ['/', '/business', '/contact']) assert.doesNotMatch(await (await get(p)).text(), /\/post\.js|post-i/, p);
});
