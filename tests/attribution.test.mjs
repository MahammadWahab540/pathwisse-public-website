import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { handle } from '../src/service.mjs';
import { renderHome, renderPage } from '../src/render.mjs';

const attributionSource = await readFile(new URL('../public/attribution.js', import.meta.url), 'utf8');

function createHarness({
  url = 'https://pathwisse.com/',
  referrer = '',
  initialCookies = {},
  analyticsConsent,
} = {}) {
  const parsed = new URL(url);
  const jar = new Map(Object.entries(initialCookies));
  const writes = [];
  const listeners = new Map();

  const document = {
    referrer,
    get cookie() {
      return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
    },
    set cookie(raw) {
      writes.push(raw);
      const parts = String(raw).split(';').map(s => s.trim());
      const [nameVal, ...attrParts] = parts;
      const eq = nameVal.indexOf('=');
      if (eq <= 0) return;
      const name = nameVal.slice(0, eq).trim();
      const val = nameVal.slice(eq + 1).trim();
      const maxAgeAttr = attrParts.find(a => /^max-age=/i.test(a));
      if (maxAgeAttr && Number(maxAgeAttr.split('=')[1]) <= 0) {
        jar.delete(name);
      } else {
        jar.set(name, val);
      }
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
  };

  const location = {
    href: parsed.href,
    origin: parsed.origin,
    protocol: parsed.protocol,
    hostname: parsed.hostname,
    pathname: parsed.pathname,
    search: parsed.search,
    hash: parsed.hash,
  };

  const window = { location, document };
  if (analyticsConsent !== undefined) {
    window.PATHWISSE_ANALYTICS_CONSENT = analyticsConsent;
  }

  const context = {
    window,
    document,
    location,
    URL,
    URLSearchParams,
    Date,
    encodeURIComponent,
    decodeURIComponent,
    JSON,
  };

  vm.runInNewContext(attributionSource, context);

  return {
    api: window.PathwisseAttribution,
    jar,
    writes,
    listeners,
  };
}

test('first-touch preserved across subsequent UTM visit while last-touch updates', () => {
  const visit1 = createHarness({
    url: 'https://pathwisse.com/?utm_source=google&utm_medium=cpc&utm_campaign=launch',
    referrer: 'https://www.google.com/search?q=pathwisse',
  });

  const attr1 = visit1.api.get();
  assert.equal(attr1.v, 1);
  assert.equal(attr1.first.utm_source, 'google');
  assert.equal(attr1.first.utm_medium, 'cpc');
  assert.equal(attr1.first.utm_campaign, 'launch');
  assert.equal(attr1.last.utm_source, 'google');
  assert.equal(attr1.last.utm_campaign, 'launch');

  const visit2 = createHarness({
    url: 'https://pathwisse.com/pricing?utm_source=newsletter&utm_medium=email',
    referrer: 'https://pathwisse.com/',
    initialCookies: Object.fromEntries(visit1.jar),
  });

  const attr2 = visit2.api.get();
  assert.equal(attr2.first.utm_source, 'google');
  assert.equal(attr2.first.utm_medium, 'cpc');
  assert.equal(attr2.first.utm_campaign, 'launch');
  assert.equal(attr2.last.utm_source, 'newsletter');
  assert.equal(attr2.last.utm_medium, 'email');
  assert.equal(attr2.last.utm_campaign, undefined);
  assert.equal(attr2.last.landing_page, '/pricing?utm_source=newsletter&utm_medium=email');

  const visit3 = createHarness({
    url: 'https://pathwisse.com/about',
    referrer: 'https://pathwisse.com/pricing',
    initialCookies: Object.fromEntries(visit2.jar),
  });

  assert.equal(visit3.writes.length, 0);
  const attr3 = visit3.api.get();
  assert.equal(attr3.first.utm_source, 'google');
  assert.equal(attr3.last.utm_source, 'newsletter');
});

test('referrer and landing_page captured and sanitized', () => {
  const longCampaign = 'c'.repeat(250);
  const h = createHarness({
    url: `https://pathwisse.com/career-paths/ai-engineer?utm_source=hn&utm_campaign=${longCampaign}`,
    referrer: 'https://news.ycombinator.com/item?id=12345',
  });

  const attr = h.api.get();
  assert.equal(attr.first.referrer, 'https://news.ycombinator.com/item');
  assert.equal(attr.first.utm_campaign.length, 200);
  assert.equal(attr.first.landing_page.length, 200);
  assert.ok(attr.first.landing_page.startsWith('/career-paths/ai-engineer?utm_source=hn'));
  assert.ok(Date.parse(attr.first.ts) > 0);

  const internal = createHarness({
    url: 'https://pathwisse.com/skills',
    referrer: 'https://app.pathwisse.com/workspace/1',
  });
  assert.equal(internal.api.get().first.referrer, undefined);
  assert.equal(internal.api.get().first.landing_page, '/skills');
});

test('cookie attributes on https pathwisse.com vs http 127.0.0.1', () => {
  const prod = createHarness({
    url: 'https://pathwisse.com/?utm_source=linkedin',
  });
  assert.equal(prod.writes.length, 1);
  const prodCookie = prod.writes[0];
  assert.match(prodCookie, /^pw_attr=/);
  assert.match(prodCookie, /Path=\//);
  assert.match(prodCookie, /Max-Age=7776000/);
  assert.match(prodCookie, /SameSite=Lax/);
  assert.match(prodCookie, /Domain=\.pathwisse\.com/);
  assert.match(prodCookie, /;\s*Secure(?:;|$)/);

  const local = createHarness({
    url: 'http://127.0.0.1:4173/?utm_source=local',
  });
  assert.equal(local.writes.length, 1);
  const localCookie = local.writes[0];
  assert.match(localCookie, /Path=\//);
  assert.match(localCookie, /Max-Age=7776000/);
  assert.match(localCookie, /SameSite=Lax/);
  assert.doesNotMatch(localCookie, /Domain=/);
  assert.doesNotMatch(localCookie, /Secure/);
});

test('consent opt-out prevents writing cookie', () => {
  const byCookie = createHarness({
    url: 'https://pathwisse.com/?utm_source=google',
    initialCookies: { pw_consent: 'declined' },
  });
  assert.equal(byCookie.writes.length, 0);
  assert.equal(byCookie.jar.has('pw_attr'), false);
  assert.equal(byCookie.api.get(), null);

  const byGlobal = createHarness({
    url: 'https://pathwisse.com/?utm_source=google',
    analyticsConsent: false,
  });
  assert.equal(byGlobal.writes.length, 0);
  assert.equal(byGlobal.jar.has('pw_attr'), false);
  assert.equal(byGlobal.api.get(), null);
});

test('appendToUrl appends attribution params without overwriting existing params or fragment', () => {
  const h = createHarness({
    url: 'https://pathwisse.com/?utm_source=linkedin&utm_medium=social&utm_campaign=q4',
  });

  const decorated = h.api.appendToUrl(
    'https://app.pathwisse.com/auth/signup?utm_source=manual&plan=pro#checkout-step',
  );
  const parsed = new URL(decorated);
  assert.equal(parsed.origin, 'https://app.pathwisse.com');
  assert.equal(parsed.pathname, '/auth/signup');
  assert.equal(parsed.searchParams.get('utm_source'), 'manual');
  assert.equal(parsed.searchParams.get('utm_medium'), 'social');
  assert.equal(parsed.searchParams.get('utm_campaign'), 'q4');
  assert.equal(parsed.searchParams.get('plan'), 'pro');
  assert.equal(parsed.hash, '#checkout-step');

  const rel = h.api.appendToUrl('/checkout?plan=annual#pay');
  assert.ok(rel.startsWith('/checkout?'));
  assert.ok(rel.endsWith('#pay'));
  assert.ok(rel.includes('plan=annual'));
  assert.ok(rel.includes('utm_source=linkedin'));
  assert.ok(rel.includes('utm_campaign=q4'));

  assert.equal(h.api.appendToUrl('#section'), '#section');
  assert.equal(h.api.appendToUrl('mailto:hello@pathwisse.com'), 'mailto:hello@pathwisse.com');
});

test('click link decoration, toNotes and clear API behave as expected', () => {
  const h = createHarness({
    url: 'https://pathwisse.com/?utm_source=google&utm_campaign=brand',
    referrer: 'https://google.com/search?q=pathwisse',
  });

  const notes = h.api.toNotes();
  assert.equal(notes.utm_source, 'google');
  assert.equal(notes.ft_utm_source, 'google');
  assert.equal(notes.utm_campaign, 'brand');
  assert.equal(notes.referrer, 'https://google.com/search');
  assert.equal(notes.landing_page, '/?utm_source=google&utm_campaign=brand');

  const attrs = new Map([['href', 'https://billing.pathwisse.com/checkout?plan=pro#top']]);
  const anchor = {
    getAttribute: k => attrs.get(k) ?? null,
    setAttribute: (k, v) => attrs.set(k, v),
    closest: sel => (sel === 'a[href]' ? anchor : null),
  };

  for (const fn of h.listeners.get('click') || []) {
    fn({ target: anchor });
  }
  const updatedHref = new URL(attrs.get('href'));
  assert.equal(updatedHref.searchParams.get('utm_source'), 'google');
  assert.equal(updatedHref.searchParams.get('utm_campaign'), 'brand');
  assert.equal(updatedHref.searchParams.get('plan'), 'pro');
  assert.equal(updatedHref.hash, '#top');

  h.api.clear();
  assert.equal(h.api.get(), null);
});

test('service allowlists attribution.js, updates MFE manifest and injects script tag', async () => {
  const asset = async path => new Response(`asset:${path}`, { status: 200 });
  const jsRes = await handle(new Request('https://pathwisse.com/attribution.js'), {}, asset);
  assert.equal(jsRes.status, 200);
  assert.equal(await jsRes.text(), 'asset:/attribution.js');

  const manifestRes = await handle(new Request('https://pathwisse.com/api/public/mfe/manifest.json'), {}, asset);
  assert.equal(manifestRes.status, 200);
  const manifest = await manifestRes.json();
  assert.deepEqual(manifest.attribution, {
    cookie: 'pw_attr',
    version: 1,
    script: '/attribution.js',
    scope: '.pathwisse.com',
    maxAgeSeconds: 7776000,
    sameSite: 'Lax',
  });
  assert.deepEqual(manifest.billing, {
    origin: 'https://billing.pathwisse.com',
    checkoutEndpoint: '/api/checkout/session',
    verifyEndpoint: '/api/checkout/verify',
    webhookEndpoint: '/api/webhooks/razorpay',
    provider: 'razorpay',
  });

  const homeHtml = renderHome(await readFile(new URL('../src/home.html', import.meta.url), 'utf8'));
  assert.ok(homeHtml.includes('<script src="/attribution.js" defer></script>'));
  assert.ok(renderPage('/career-paths').html.includes('<script src="/attribution.js" defer></script>'));
  assert.ok(renderPage('/about').html.includes('<script src="/attribution.js" defer></script>'));
});
