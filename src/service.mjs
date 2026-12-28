import { catalogues, searchCatalog } from './catalog.mjs';
import { PROGRAMMES } from './programmes.mjs';
import { database } from './db.mjs';
import { renderSite, sitemap, feed, robots } from './site/index.mjs';
import { loadContent } from './cms/content.mjs';
import { adminApi, serveMedia, previewPage, currentUser } from './cms/admin.mjs';
import * as open from './cms/public.mjs';
import { runNewsletters } from './cms/mail.mjs';
import { Problem, limit, readJson, clientIp, emailOk } from './cms/util.mjs';
import { adminShell } from './admin/shell.mjs';

/**
 * The whole website as one function from Request to Response. server.mjs (Node), worker.ts
 * (Cloudflare) and lambda.mjs (AWS) wrap it; `asset(path)` returns a file from public/ or dist/.
 */
const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
const error = (status, message, extra = {}) => json({ error: message, message, ...extra }, status);
const page = (value, status = 200, cache = 'public, max-age=0, s-maxage=30, stale-while-revalidate=300') => new Response(value, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': status === 200 ? cache : 'no-store' } });
const safeInt = (s, d, min, max) => { if (s === null) return d; const n = Number(s); return Number.isInteger(n) && n >= min && n <= max ? n : null; };
const validSlug = s => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 100;
const PLATFORM = 'https://app.pathwisse.com';
const ASSETS = /^\/(?:(?:tokens|home|base|site|article|work)\.css|(?:global-logo-wall|microfrontend|site|pricing|work|resources|post)\.js|favicon\.(?:ico|svg)|(?:brand|logos)\/[a-z0-9-]+\.svg|resources\/art\/[a-z]+\.svg|resources\/og\/[a-z-]+\.png|fonts\/[a-zA-Z0-9-]+\.woff2|images\/[a-zA-Z0-9-]+\.(?:webp|png)|admin\/[a-zA-Z0-9.-]+\.(?:css|js))$/;

const csp = admin => ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", `img-src 'self' data: https:${admin ? ' blob:' : ''}`, "font-src 'self'", `connect-src 'self' ${PLATFORM}`, "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'"].join('; ');
export async function handle(request, env, asset) {
  const u = new URL(request.url), p = u.pathname.replace(/\/+$/, '') || '/', requestId = crypto.randomUUID();
  let response;
  try { response = await route(request, env, asset, u, p); }
  catch (e) {
    if (e instanceof Problem) response = error(e.status, e.message, e.extra);
    else {
      console.error(JSON.stringify({ event: 'public_error', requestId, path: p, error: e instanceof Error ? e.name : 'unknown', code: e?.code, detail: env.DEBUG ? e?.stack : undefined }));
      response = p.startsWith('/api/') ? error(503, 'Something went wrong on our side. Try again in a minute.', { requestId }) : page('<!doctype html><html lang="en"><title>Service unavailable | Pathwisse</title><h1>Temporarily unavailable</h1><p>Try again or <a href="/">return home</a>.</p></html>', 503);
    }
  }
  const h = new Headers(response.headers);
  if (env.NOINDEX) h.set('X-Robots-Tag', 'noindex, nofollow');
  h.set('X-Request-Id', requestId); h.set('X-Content-Type-Options', 'nosniff'); h.set('Referrer-Policy', 'strict-origin-when-cross-origin'); h.set('X-Frame-Options', 'DENY');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()'); h.set('Content-Security-Policy', csp(p.startsWith('/admin')));
  if (u.protocol === 'https:') h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  return new Response(request.method === 'HEAD' ? null : response.body, { status: response.status, headers: h });
}
/** Work that happens on a timer: newsletters that are due. Hosts call it every minute or so. */
export async function scheduled(env) {
  const db = await database(env);
  return db ? runNewsletters(db, env, await loadContent(env), 20) : { sent: 0 };
}
const sameOrigin = (req, env, u) => { const o = req.headers.get('origin'); return !!o && (o === u.origin || (!!env.ALLOWED_ORIGIN && o === env.ALLOWED_ORIGIN)); };
const isJson = req => !!req.headers.get('content-type')?.startsWith('application/json');

/** The earlier Supabase set-up without DATABASE_URL: enquiries go in through its REST API. */
async function supabaseInquiry(req, env, u) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.INQUIRY_RATE_LIMIT || env.ENABLE_INQUIRIES !== 'true') return error(503, 'Messages are not open here yet. Please write to us by email.');
  if (!sameOrigin(req, env, u) || !isJson(req)) return error(403, 'Invalid origin or content type');
  const ip = req.headers.get('CF-Connecting-IP');
  if (!ip) return error(503, 'Rate limiter identity unavailable');
  if (!(await env.INQUIRY_RATE_LIMIT.limit({ key: ip })).success) return error(429, 'Rate limit exceeded');
  const b = await readJson(req);
  if (!emailOk(b.email) || typeof b.message !== 'string' || b.message.trim().length < 10 || b.message.length > 2000 || !['General', 'Product idea', 'Institutions', 'Companies', 'Mentorship'].includes(b.topic) || b.consent !== true) return error(400, 'Invalid inquiry');
  const r = await fetch(new URL('/rest/v1/pw_public_inquiries', env.SUPABASE_URL), { method: 'POST', headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ email: b.email.trim(), message: b.message.trim(), topic: b.topic, consent: true }), signal: AbortSignal.timeout(6000) });
  return r.ok ? json({ received: true }, 201) : error(503, 'Unable to save inquiry');
}
async function legacyContent(env, db, section) {
  if (db) return (await db.query('select slug, title, description, status from public.pw_public_content where section = $1 and published = true order by title asc limit 500', [section])).rows;
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return null;
  const url = new URL('/rest/v1/pw_public_content', env.SUPABASE_URL);
  for (const [k, v] of Object.entries({ section: 'eq.' + section, select: 'slug,title,description,status', order: 'title.asc', limit: '500' })) url.searchParams.set(k, v);
  const r = await fetch(url, { headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw Error('Content unavailable');
  return r.json();
}
const SECTIONS = new Set(['resources', 'guides', 'library', 'blog', 'insights', 'tools', 'startups', 'updates', 'ideas', 'institutions', 'companies', 'about', 'help', 'pricing', 'privacy', 'terms', 'refund-policy', 'community', 'mentorship']);

const forms = { '/api/public/inquiries': open.inquiry, '/api/public/demos': open.bookDemo, '/api/resources/newsletter': open.subscribe, '/api/resources/newsletter/confirm': open.confirm, '/api/resources/newsletter/unsubscribe': open.unsubscribe, '/api/resources/stories': open.story, '/api/resources/events': open.event, '/api/resources/feedback': open.feedback };
async function route(req, env, asset, u, p) {
  const read = req.method === 'GET' || req.method === 'HEAD';
  if (read && (ASSETS.test(p) || p === '/admin/admin.js')) { const r = await asset(p); if (r.status !== 200) return r; const h = new Headers(r.headers); h.set('Cache-Control', /^\/(fonts|images)\//.test(p) || u.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'); if (/^\/(microfrontend|global-logo-wall)\.js$|^\/(tokens|home)\.css$|^\/logos\//.test(p)) h.set('Access-Control-Allow-Origin', '*'); return new Response(r.body, { headers: h }); }
  const db = await database(env);
  if (p === '/health' && read) {
    if (!db) return json({ status: 'ok', mode: env.SUPABASE_URL ? 'configured' : 'preview' });
    const ok = await db.query('select 1').then(() => true, () => false);
    return json({ status: ok ? 'ok' : 'degraded', mode: 'postgres', database: ok ? 'connected' : 'error' }, ok ? 200 : 503);
  }
  if (p.startsWith('/media/') && read) return await serveMedia(db, p, u.searchParams, env) || error(404, 'Not found');
  if (p === '/api/cron') { const want = env.CRON_SECRET; if (!want || req.headers.get('authorization') !== 'Bearer ' + want) return error(404, 'Not found'); return json(await scheduled(env)); }
  if (p === '/api/public/inquiries' && req.method === 'POST' && !db) return supabaseInquiry(req, env, u);

  const content = await loadContent(env), ip = clientIp(req, env), ctx = { req, env, db, content, url: u, ip };
  if (/^\/api\/admin(\/|$)/.test(p)) return adminApi({ ...ctx, path: p });
  if (p.startsWith('/api/')) return api(ctx, p, read);
  if (!read) return error(405, 'Method not allowed');
  const xml = (body, type) => new Response(body, { headers: { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  if (p === '/sitemap.xml') return xml(sitemap(content), 'application/xml');
  if (p === '/feed.xml' || p === '/resources/feed.xml') return xml(feed(content), 'application/rss+xml');
  if (p === '/robots.txt') return xml(robots, 'text/plain');
  if (p === '/resources/studio' || p.startsWith('/resources/studio/')) return new Response(null, { status: 302, headers: { Location: '/admin' } });
  if (p.startsWith('/admin/preview/')) {
    const user = db && await currentUser(req, db);
    if (!user) return new Response(null, { status: 302, headers: { Location: '/admin' } });
    return page(await previewPage({ ...ctx, user, q: u.searchParams }, p.split('/').slice(3)), 200, 'private, no-store');
  }
  if (p === '/admin' || p.startsWith('/admin/')) return page(adminShell(), 200, 'no-store');
  const dl = p.match(/^\/resources\/downloads\/([a-z0-9-]+)\.md$/);
  if (dl) { const post = content.posts.find(x => x.slug === dl[1] && x.meta.template); if (post) return new Response(`# ${post.title}\n\n${post.meta.template}\n`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Disposition': `attachment; filename="${post.slug}.md"` } }); }
  if (p === '/resources/search' && db && u.searchParams.get('q') && !u.searchParams.has('page')) await open.recordSearch(db, u.searchParams.get('q')).catch(() => {});
  if (u.pathname !== '/' && u.pathname.endsWith('/')) { const r = renderSite(p, u.searchParams, content); if (r.status === 200) return new Response(null, { status: 308, headers: { Location: p + u.search } }); }
  const r = renderSite(p, u.searchParams, content);
  if (r.redirect) return new Response(null, { status: r.status, headers: { Location: r.redirect + (r.redirect.includes('?') ? '' : u.search) } });
  return page(r.html, r.status, u.search ? 'private, max-age=0' : undefined);
}
async function api(ctx, p, read) {
  const { req, env, db, content, url: u, ip } = ctx;
  if (req.method === 'POST' && Object.hasOwn(forms, p)) {
    if (!db && p === '/api/resources/events') return json({ ok: false, stored: false }, 202);
    if (!db || (p === '/api/public/inquiries' && env.ENABLE_INQUIRIES === 'false')) return error(503, 'This is not open yet. Please write to us by email.');
    // Mail apps unsubscribe people without an Origin header; the secret in the link is the check.
    const oneClick = p.endsWith('/newsletter/unsubscribe') && u.searchParams.has('token');
    if (!oneClick && (!sameOrigin(req, env, u) || !isJson(req))) return error(403, 'Invalid origin or content type');
    return json(await forms[p](ctx), ['/api/public/inquiries', '/api/public/demos', '/api/resources/newsletter', '/api/resources/stories'].includes(p) ? 201 : 200);
  }
  if (p === '/api/public/waitlist' && req.method === 'POST') {
    if (!db) return error(503, 'Waitlist service not configured');
    if (!sameOrigin(req, env, u) || !isJson(req)) return error(403, 'Invalid origin or content type');
    await limit(db, 'waitlist', ip, 10, 10);
    const b = await readJson(req), role = ['student', 'professional', 'learner'].includes(b.role) ? b.role : 'learner';
    if (!emailOk(b.email) || !PROGRAMMES.some(x => x.title === b.programme)) return error(400, 'Invalid waitlist request');
    await db.query('insert into public.pw_public_waitlist(email, programme, role) values ($1, $2, $3) on conflict (email, programme) do update set role = excluded.role', [b.email.trim(), b.programme, role]);
    return json({ received: true, programme: b.programme }, 201);
  }
  if (!read) return error(405, 'Method not allowed');
  const parts = p.split('/').filter(Boolean);
  if (p === '/api/resources/suggest') return json(open.suggest(ctx));
  if (p === '/api/public/demo-slots') return db ? json(await open.demoSlots(ctx)) : error(503, 'Demo booking is not open yet.');
  if (parts[1] !== 'public') return error(404, 'Not found');
  if (parts[2] === 'programmes' && parts.length === 3) { const cat = u.searchParams.get('category') || '', items = cat ? PROGRAMMES.filter(i => i.category === cat) : PROGRAMMES; return json({ items, total: items.length }); }
  if (parts[2] === 'mfe' && parts[3] === 'manifest.json' && parts.length === 4) return Response.json({ name: '@pathwisse/public-website', version: '0.1.0', mode: 'microfrontend', entry: '/microfrontend.js', components: { 'pathwisse-logo-wall': { tag: 'pathwisse-logo-wall', script: '/microfrontend.js', styles: ['/tokens.css', '/home.css'] } }, routes: ['/', '/career-paths', '/skills', '/job-simulations', '/projects', '/labs', '/community', '/pricing'] }, { headers: { 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' } });
  if (parts[2] === 'catalog' && parts.length === 4) {
    if (!Object.hasOwn(catalogues, parts[3])) return error(404, 'Unknown catalogue');
    const pageNo = safeInt(u.searchParams.get('page'), 1, 1, 1000), size = safeInt(u.searchParams.get('limit'), 9, 1, 50), q = u.searchParams.get('q') || '', category = u.searchParams.get('category') || '';
    if (pageNo === null || size === null || q.length > 100 || category.length > 100) return error(400, 'Invalid filters');
    return json({ ...searchCatalog(parts[3], q, category, pageNo, size), source: 'illustrative-preview' });
  }
  if (parts[2] === 'content' && parts.length === 4 && SECTIONS.has(parts[3])) { const rows = await legacyContent(env, db, parts[3]); return rows === null ? json({ items: [], source: 'not-configured' }, 503) : json({ items: rows, source: 'cms' }); }
  if (parts[2] === 'platform' && parts.length >= 4) {
    const [kind, type, id] = parts.slice(3); let target;
    if (kind === 'catalog' && ['career', 'skill'].includes(type) && parts.length <= 6 && (!id || validSlug(id))) target = id ? `/api/v1/catalog/${type}/${id}` : `/api/v1/catalog?type=${type}`;
    if (kind === 'roadmap' && type && validSlug(type) && parts.length === 5) target = `/api/roadmaps/${type}/overview`;
    if (!target) return error(404, 'Unknown platform resource');
    const r = await fetch(new URL(target, PLATFORM), { headers: { Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(7000) });
    return r.ok ? json(await r.json()) : error(r.status === 404 ? 404 : 503, 'Platform unavailable', { upstreamStatus: r.status });
  }
  return error(404, 'Not found');
}
