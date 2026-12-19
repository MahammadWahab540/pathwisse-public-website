import { sections, searchCatalog } from './catalog.mjs';
import { renderPage, sitemap } from './render.mjs';
import { queryContent, insertInquiry, insertWaitlist, pingDatabase } from './db.mjs';
import { experienceResponse } from './experience/index.mjs';
import { isAmplifyConfigured, fetchPublishedFromAmplify } from './amplify-client.mjs';

const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
const html = (value, status = 200) =>
  new Response(value, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
const safeInt = (s, d, min, max) => {
  if (s === null) return d;
  const n = Number(s);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};
const validSlug = s => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 100;
const apiOrigin = process.env.PLATFORM_API_ORIGIN?.trim().replace(/\/+$/, '') || 'https://app.pathwisse.com';
const dbHeaders = env => ({
  apikey: env.SUPABASE_PUBLISHABLE_KEY,
  Authorization: 'Bearer ' + env.SUPABASE_PUBLISHABLE_KEY,
});

const lambdaRateBuckets = new Map();
function checkLambdaRate(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const entry = lambdaRateBuckets.get(ip);
  if (!entry || now - entry.start > windowMs) {
    lambdaRateBuckets.set(ip, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count += 1;
  return true;
}

const PROGRAMMES = [
  {
    id: 'program-fde',
    category: 'Technology',
    title: 'Forward Deployed Engineer',
    lead: 'Solve customer problems with technology.',
    audience: 'For people who want to work closely with users and ship working solutions.',
    outcomes: [
      "Understand a user's workflow and spot what is slowing them down",
      'Build and test a working fix quickly',
      'Hand over reliable tools that teams can use every day',
    ],
  },
  {
    id: 'program-system-design',
    category: 'Technology',
    title: 'System Design',
    lead: 'Plan software that holds up as it grows.',
    audience: 'For developers who want to design dependable software for large teams and products.',
    outcomes: [
      'Spot where an app slows down as more people use it',
      'Choose the right way to store and speed up data',
      'Keep services working when parts of a system fail',
    ],
  },
  {
    id: 'program-product-strategy',
    category: 'Product & Design',
    title: 'Product Strategy & Growth',
    lead: 'Decide what to build, and why.',
    audience: 'For aspiring product managers, designers and builders shaping user-facing products.',
    outcomes: [
      'Turn customer interviews into clear product priorities',
      'Test ideas with small, measurable experiments',
      'Explain product trade-offs clearly to your team',
    ],
  },
  {
    id: 'program-technical-ops',
    category: 'Business',
    title: 'Technical Operations',
    lead: 'Keep complex work running smoothly.',
    audience: 'For coordinators and managers running projects across multiple teams.',
    outcomes: [
      'Map processes so nothing falls through the cracks',
      'Track delivery timelines and catch risks early',
      'Improve team handoffs with simple, repeatable habits',
    ],
  },
  {
    id: 'program-financial-analytics',
    category: 'Data & Finance',
    title: 'Financial Analytics',
    lead: 'Turn numbers into decisions.',
    audience: 'For students and analysts who want to connect business metrics to strategy.',
    outcomes: [
      'Build clean forecasts from real business assumptions',
      'Spot cost and revenue drivers in a clear summary',
      'Present financial recommendations anyone can follow',
    ],
  },
  {
    id: 'program-applied-ai',
    category: 'Technology',
    title: 'Applied AI',
    lead: 'Put AI to work on real problems.',
    audience: 'For builders who want to turn AI tools into useful, trustworthy features.',
    outcomes: [
      'Choose where AI helps and where simpler rules work better',
      'Check AI outputs for accuracy before users see them',
      'Build practical workflows that save people real time',
    ],
  },
];

async function cms(env, type) {
  if (isAmplifyConfigured(env) && ['skills', 'career-paths', 'resources', 'blog'].includes(type)) {
    const items = await fetchPublishedFromAmplify(type, env);
    if (items !== null) return items;
  }
  if (env.DATABASE_URL) {
    return await queryContent(env.DATABASE_URL, type);
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return null;
  const url = new URL('/rest/v1/pw_public_content', env.SUPABASE_URL);
  url.searchParams.set('section', 'eq.' + type);
  url.searchParams.set('select', 'slug,title,description,status');
  url.searchParams.set('order', 'title.asc');
  url.searchParams.set('limit', '500');
  const res = await fetch(url, { headers: dbHeaders(env), signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw Error('Content unavailable');
  return await res.json();
}

export async function handle(request, env, asset) {
  const u = new URL(request.url);
  const p = u.pathname.replace(/\/$/, '') || '/';
  const requestId = crypto.randomUUID();
  let response;
  try {
    response = await route(request, env, asset, u, p);
  } catch (err) {
    console.error(JSON.stringify({ event: 'public_error', requestId, path: p, error: err instanceof Error ? err.name : 'unknown' }));
    response = p.startsWith('/api/')
      ? json({ error: 'Service unavailable', requestId }, 503)
      : html('<!doctype html><html lang="en"><title>Service unavailable | Pathwisse</title><h1>Temporarily unavailable</h1><p>Try again or <a href="/">return home</a>.</p></html>', 503);
  }
  const h = new Headers(response.headers);
  h.set('X-Request-Id', requestId);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('X-Frame-Options', 'DENY');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  h.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://app.pathwisse.com https://pathwisse-app.gmdwahab.workers.dev http://localhost:5173 http://127.0.0.1:4000; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  );
  return new Response(request.method === 'HEAD' ? null : response.body, { status: response.status, headers: h });
}

function isAllowedOrigin(req, env, u) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  if (origin === u.origin) return true;
  if (env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN) return true;
  return false;
}

async function route(req, env, asset, u, p) {
  const read = req.method === 'GET' || req.method === 'HEAD';

  if (p === '/health' && read) {
    if (env.DATABASE_URL) {
      const ok = await pingDatabase(env.DATABASE_URL);
      return json({ status: ok ? 'ok' : 'degraded', mode: 'aws-postgres', database: ok ? 'connected' : 'error' }, ok ? 200 : 503);
    }
    return json({ status: 'ok', mode: env.SUPABASE_URL ? 'configured' : 'preview' });
  }

  if (p === '/sitemap.xml' && read) return new Response(sitemap(), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
  if (p === '/robots.txt' && read) {
    return new Response('User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: https://pathwisse.com/sitemap.xml\n', {
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  if (p === '/api/public/inquiries' && req.method === 'POST') {
    const hasAwsDb = Boolean(env.DATABASE_URL && env.AWS_LAMBDA_FUNCTION_NAME);
    const hasSupabase = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.INQUIRY_RATE_LIMIT);
    if ((!hasAwsDb && !hasSupabase) || env.ENABLE_INQUIRIES !== 'true') {
      return json({ error: 'Inquiry service not configured' }, 503);
    }
    if (!isAllowedOrigin(req, env, u) || !req.headers.get('content-type')?.startsWith('application/json')) {
      return json({ error: 'Invalid origin or content type' }, 403);
    }
    if (hasSupabase) {
      const ip = req.headers.get('CF-Connecting-IP');
      if (!ip) return json({ error: 'Rate limiter identity unavailable' }, 503);
      const rate = await env.INQUIRY_RATE_LIMIT.limit({ key: ip });
      if (!rate.success) return json({ error: 'Rate limit exceeded' }, 429);
    } else {
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
      if (!checkLambdaRate(ip)) return json({ error: 'Rate limit exceeded' }, 429);
    }
    const bodyText = await req.text();
    if (bodyText.length > 12000) return json({ error: 'Payload too large' }, 413);
    let b;
    try {
      b = JSON.parse(bodyText);
    } catch {
      return json({ error: 'Invalid JSON' }, 400);
    }
    if (
      typeof b?.email !== 'string' ||
      b.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) ||
      typeof b.message !== 'string' ||
      b.message.trim().length < 10 ||
      b.message.length > 2000 ||
      !['General', 'Product idea', 'Institutions', 'Companies', 'Mentorship'].includes(b.topic) ||
      b.consent !== true
    ) {
      return json({ error: 'Invalid inquiry' }, 400);
    }
    if (hasAwsDb) {
      await insertInquiry(env.DATABASE_URL, { email: b.email.trim(), message: b.message.trim(), topic: b.topic });
      return json({ received: true }, 201);
    }
    const response = await fetch(new URL('/rest/v1/pw_public_inquiries', env.SUPABASE_URL), {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ email: b.email.trim(), message: b.message.trim(), topic: b.topic, consent: true }),
      signal: AbortSignal.timeout(6000),
    });
    return response.ok ? json({ received: true }, 201) : json({ error: 'Unable to save inquiry' }, 503);
  }

  if (p === '/api/public/waitlist' && req.method === 'POST') {
    if (!env.DATABASE_URL) return json({ error: 'Waitlist service not configured' }, 503);
    if (!isAllowedOrigin(req, env, u) || !req.headers.get('content-type')?.startsWith('application/json')) {
      return json({ error: 'Invalid origin or content type' }, 403);
    }
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkLambdaRate(ip)) return json({ error: 'Rate limit exceeded' }, 429);
    let b;
    try {
      b = JSON.parse(await req.text());
    } catch {
      return json({ error: 'Invalid JSON' }, 400);
    }
    const allowedProgrammes = new Set(PROGRAMMES.map(item => item.title));
    const role = ['student', 'professional', 'learner'].includes(b?.role) ? b.role : 'learner';
    if (
      typeof b?.email !== 'string' ||
      b.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) ||
      typeof b?.programme !== 'string' ||
      !allowedProgrammes.has(b.programme)
    ) {
      return json({ error: 'Invalid waitlist request' }, 400);
    }
    await insertWaitlist(env.DATABASE_URL, { email: b.email.trim(), programme: b.programme, role });
    return json({ received: true, programme: b.programme }, 201);
  }

  if (p.startsWith('/api/resources') || p.startsWith('/resources')) {
    const x = await experienceResponse(req, sitemap);
    if (x) return x;
  }

  if (!read) return json({ error: 'Method not allowed' }, 405);

  if (p.startsWith('/api/public/')) {
    const parts = p.split('/').filter(Boolean);
    if (parts[2] === 'amplify' && parts[3] === 'status' && parts.length === 4) {
      return json({
        configured: isAmplifyConfigured(env),
        provider: 'aws-amplify-gen2',
        models: ['CareerPath', 'Skill', 'Resource', 'BlogPost'],
      });
    }
    if (parts[2] === 'programmes' && parts.length === 3) {
      const cat = u.searchParams.get('category') || '';
      const items = cat ? PROGRAMMES.filter(item => item.category === cat) : PROGRAMMES;
      return json({ items, total: items.length });
    }
    if (parts[2] === 'mfe' && parts[3] === 'manifest.json' && parts.length === 4) {
      return Response.json(
        {
          name: '@pathwisse/public-website',
          version: '0.1.0',
          mode: 'microfrontend',
          entry: '/microfrontend.js',
          platformOrigin: env.PLATFORM_API_ORIGIN?.trim().replace(/\/+$/, '') || apiOrigin,
          v2ManifestEndpoint: '/api/public/platform/mfe/manifest.json',
          components: {
            'pathwisse-logo-wall': { tag: 'pathwisse-logo-wall', script: '/microfrontend.js', styles: ['/tokens.css', '/home.css'] },
          },
          routes: ['/', '/career-paths', '/skills', '/job-simulations', '/projects', '/labs', '/community', '/pricing'],
          attribution: {
            cookie: 'pw_attr',
            version: 1,
            script: '/attribution.js',
            scope: '.pathwisse.com',
            maxAgeSeconds: 7776000,
            sameSite: 'Lax',
          },
          billing: {
            origin: 'https://billing.pathwisse.com',
            checkoutEndpoint: '/api/checkout/session',
            verifyEndpoint: '/api/checkout/verify',
            webhookEndpoint: '/api/webhooks/razorpay',
            provider: 'razorpay',
          },
        },
        { headers: { 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' } },
      );
    }
    if (parts[2] === 'catalog' && parts.length === 4) {
      const type = parts[3];
      if (!Object.hasOwn(sections, type) || !Array.isArray(sections[type][3])) return json({ error: 'Unknown catalogue' }, 404);
      const page = safeInt(u.searchParams.get('page'), 1, 1, 1000);
      const limit = safeInt(u.searchParams.get('limit'), 9, 1, 50);
      const q = u.searchParams.get('q') || '';
      const category = u.searchParams.get('category') || '';
      if (page === null || limit === null || q.length > 100 || category.length > 100) return json({ error: 'Invalid filters' }, 400);
      return json({ ...searchCatalog(type, q, category, page, limit), source: 'illustrative-preview' });
    }
    if (parts[2] === 'content' && parts.length === 4 && Object.hasOwn(sections, parts[3])) {
      const rows = await cms(env, parts[3]);
      return rows === null ? json({ items: [], source: 'not-configured' }, 503) : json({ items: rows, source: 'cms' });
    }
    if (parts[2] === 'platform' && parts.length >= 4) {
      let target;
      const [kind, type, id] = parts.slice(3);
      if (kind === 'catalog' && ['career', 'skill'].includes(type) && parts.length <= 6 && (!id || validSlug(id))) {
        target = id ? `/api/v1/catalog/${type}/${id}` : `/api/v1/catalog?type=${type}`;
      }
      if (kind === 'roadmap' && type && validSlug(type) && parts.length === 5) target = `/api/roadmaps/${type}/overview`;
      if (kind === 'mfe' && type === 'manifest.json' && parts.length === 5) target = `/api/v1/mfe/manifest.json`;
      if (!target) return json({ error: 'Unknown platform resource' }, 404);
      const upstreamBase = env.PLATFORM_API_ORIGIN?.trim().replace(/\/+$/, '') || apiOrigin;
      const upstream = await fetch(new URL(target, upstreamBase), {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(7000),
      });
      if (!upstream.ok) return json({ error: 'Platform unavailable', upstreamStatus: upstream.status }, upstream.status === 404 ? 404 : 503);
      return json(await upstream.json());
    }
    return json({ error: 'Not found' }, 404);
  }

  if (p === '/') return asset('/index.html');
  if (p === '/login') {
    const targetApp = env.PLATFORM_APP_ORIGIN?.trim().replace(/\/+$/, '') || process.env.PLATFORM_APP_ORIGIN?.trim().replace(/\/+$/, '') || 'https://app.pathwisse.com';
    return new Response(null, { status: 302, headers: { Location: `${targetApp}/auth/login`, 'Cache-Control': 'no-store' } });
  }
  {
    const x = await experienceResponse(req, sitemap);
    if (x) return x;
  }
  if (
    /^\/(?:tokens\.css|fonts\.css|stitch\.css|buttons\.css|tailwind-config\.js|header\.css|home\.css|site\.css|header\.js|home\.js|global-logo-wall\.js|microfrontend\.js|attribution\.js|site\.js|pricing\.css|pricing\.js|work\.css|work\.js|resources\.css|resources\.js|studio\.css|studio\.js|favicon\.ico|favicon\.svg|(?:brand|logos)\/[a-z0-9-]+\.svg|fonts\/[a-z0-9-]+\.woff2|images\/[a-z0-9_-]+\.(?:jpg|jpeg|png|webp|svg)|resources\/art\/[a-z]+\.svg|resources\/og\/[a-z-]+\.png)$/.test(
      p,
    )
  ) {
    return asset(p);
  }
  const section = p.slice(1);
  const cmsSections = [
    'resources',
    'guides',
    'library',
    'blog',
    'insights',
    'tools',
    'startups',
    'updates',
    'ideas',
    'institutions',
    'companies',
    'about',
    'help',
    'pricing',
    'community',
    'mentorship',
  ];
  const entries = cmsSections.includes(section) ? await cms(env, section) : null;
  const r = renderPage(p, u.searchParams, entries);
  return html(r.html, r.status);
}
