import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { fromPglite } from '../src/db.mjs';
import { cms } from './helpers.mjs';
import { migrate, seed } from '../src/cms/setup.mjs';
import { scheduled } from '../src/service.mjs';
import { imageInfo } from '../src/cms/images.mjs';
import { studio } from '../functions/studio.mjs';

let x, admin, editor;
before(async () => { x = await cms(); admin = await x.admin(); editor = await x.editor(); });
after(() => x.close());
const text = t => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] });
const page = async p => { const r = await x.go(p); return { status: r.status, location: r.headers.get('location'), text: await r.text() }; };
const article = (o = {}) => ({ collection: 'blog', title: 'How we mark a project', excerpt: 'What a reviewer looks for.', body: text('Reviewers read the decision first.'), category: 'learning', author: 'practice-desk', ...o });
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

test('setup can run again without changing content', async () => { await migrate(x.db, x.files); assert.equal(await seed(x.db), false); assert.equal((await page('/resources/perspectives/certificates-are-receipts')).status, 200); });
test('sign-in: wrong password, cookie flags, origin check, throttling, sign-out', async () => {
  assert.equal((await x.post('/api/admin/login', { email: 'admin@example.com', password: 'nope' })).status, 401);
  assert.equal((await x.post('/api/admin/login', { email: 'admin@example.com', password: 'three quiet rivers' }, { origin: 'https://evil.example' })).status, 403);
  const r = await x.post('/api/admin/login', { email: 'admin@example.com', password: 'three quiet rivers' }); assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  assert.equal((await x.go('/api/admin/posts')).status, 401);
  const extra = await x.editor(); assert.equal((await extra.get('posts')).status, 200); await extra.post('logout'); assert.equal((await extra.get('posts')).status, 401);
  let last; for (let i = 0; i < 9; i++) last = await x.post('/api/admin/login', { email: 'ghost@example.com', password: 'x' }); assert.equal(last.status, 429);
  assert.equal((await x.db.query('select count(*)::int as n from pw_cms_users where password_hash like $1', ['%rivers%'])).rows[0].n, 0);
});
test('editors cannot do admin work', async () => {
  for (const [m, p, b] of [['get', 'users'], ['get', 'subscribers'], ['get', 'subscribers/export'], ['get', 'activity'], ['post', 'users', { email: 'z@example.com' }], ['put', 'settings', { site: { email: 'a@b.co' } }]]) assert.equal((await editor[m](p, b)).status, 403, p);
});
test('an article goes from draft to public, is edited, moved, archived and deleted', async () => {
  let r = await editor.post('posts', article({ excerpt: '' })); assert.equal(r.status, 201); const id = r.body.id;
  assert.equal((await page('/blog/how-we-mark-a-project')).status, 404, 'drafts are private');
  assert.equal((await x.go('/admin/preview/post/' + id)).status, 302, 'previews need a sign-in');
  assert.match(await (await x.go('/admin/preview/post/' + id, { headers: { cookie: editor.cookie } })).text(), /Reviewers read the decision/);
  r = await editor.post(`posts/${id}/publish`); assert.equal(r.status, 422); assert.match(r.body.problems.join(), /summary/);
  r = await editor.put('posts/' + id, { version: 1, data: article({ body: { type: 'doc', content: [...text('Reviewers read the decision first.').content, { type: 'paragraph', content: [{ type: 'text', text: 'bad', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }, { type: 'script', content: [] }] } }) }); assert.equal(r.status, 200);
  assert.equal((await editor.put('posts/' + id, { version: 1, data: article() })).status, 409, 'an old copy cannot overwrite a newer one');
  r = await editor.post(`posts/${id}/publish`, { version: 2 }); assert.equal(r.status, 200); assert.equal(r.body.url, '/blog/how-we-mark-a-project');
  let p = await page('/blog/how-we-mark-a-project'); assert.equal(p.status, 200); assert.doesNotMatch(p.text, /javascript:/); assert.match(p.text, /BlogPosting/);
  for (const u of ['/blog', '/sitemap.xml', '/feed.xml']) assert.match((await page(u)).text, /how-we-mark-a-project/, u);
  r = await editor.put('posts/' + id, { version: r.body.version, data: article({ title: 'How we review a project', slug: 'how-we-review' }) }); assert.equal(r.body.changed, true);
  assert.match((await page('/blog/how-we-mark-a-project')).text, /How we mark a project/, 'saved changes stay private until published');
  r = await editor.post(`posts/${id}/publish`); assert.equal((await page('/blog/how-we-review')).status, 200);
  p = await page('/blog/how-we-mark-a-project'); assert.equal(p.status, 301); assert.equal(p.location, '/blog/how-we-review');
  const h = await editor.get(`posts/${id}/revisions`); assert.ok(h.body.items.length >= 3);
  r = await editor.post(`posts/${id}/revisions/${h.body.items.at(-1).id}`); assert.equal(r.body.data.title, 'How we mark a project'); assert.match((await page('/blog/how-we-review')).text, /How we review/);
  assert.equal((await admin.del('posts/' + id)).status, 409, 'public articles cannot be deleted');
  await editor.post(`posts/${id}/archive`); assert.equal((await page('/blog/how-we-review')).status, 404);
  assert.equal((await editor.del('posts/' + id)).status, 403); assert.equal((await admin.del('posts/' + id)).status, 200);
});
test('a scheduled article appears at its time', async () => {
  const id = (await editor.post('posts', article({ title: 'Later today', slug: 'later-today' }))).body.id;
  const r = await editor.post(`posts/${id}/publish`, { at: new Date(Date.now() + 3600e3).toISOString() }); assert.equal(r.body.status, 'scheduled');
  assert.equal((await page('/blog/later-today')).status, 404);
  await x.db.query(`update pw_cms_posts set published_at = now() - interval '1 minute' where id = $1`, [id]); await editor.post('categories', { collection: 'blog', name: 'Practice notes' });
  assert.equal((await page('/blog/later-today')).status, 200); assert.equal((await editor.get('posts/' + id)).body.status, 'published');
});
test('website pages: edit, publish, new page, restore the original', async () => {
  let r = await editor.get('pages?path=/about'); const d = r.body.data; assert.equal(r.body.version, 0);
  d.sections[0].props.title = 'People behind Pathwisse'; r = await editor.put('pages?path=/about', { version: 0, data: d }); assert.equal(r.status, 200);
  assert.doesNotMatch((await page('/about')).text, /People behind Pathwisse/); await editor.post('pages/publish?path=/about'); assert.match((await page('/about')).text, /People behind Pathwisse/);
  await editor.post('pages/original?path=/about'); assert.doesNotMatch((await page('/about')).text, /People behind Pathwisse/);
  for (const path of ['/admin/x', '/about', '/blog/x', '/Bad Path', '/']) assert.ok((await editor.post('pages', { path, data: { title: 'X' } })).status >= 400, path);
  r = await editor.post('pages', { path: '/campus-week', data: { title: 'Campus week', description: 'Five days.', sections: [{ type: 'cta_band', props: { title: 'Join us', cta: { label: 'Go', href: 'javascript:alert(1)' } } }] } }); assert.equal(r.status, 201);
  r = await editor.post('pages/publish?path=/campus-week'); assert.equal(r.status, 422); assert.equal((await page('/campus-week')).status, 404);
  await editor.put('pages?path=/campus-week', { version: 1, data: { title: 'Campus week', description: 'Five days.', sections: [{ type: 'hero_page', props: { title: 'Campus week' } }] } });
  assert.equal((await editor.post('pages/publish?path=/campus-week')).status, 200); assert.match((await page('/campus-week')).text, /<h1>Campus week/); assert.match((await page('/sitemap.xml')).text, /campus-week/);
});
test('banners show only where and when they should', async () => {
  const b = { kind: 'banner', name: 'Launch', title: 'Applications are open', link_label: 'Apply', link_url: '/career-paths', paths: ['/business*'], active: true };
  assert.equal((await editor.post('blocks', { ...b, link_url: 'javascript:x' })).status, 400);
  const r = await editor.post('blocks', b); assert.match((await page('/business')).text, /Applications are open/); assert.doesNotMatch((await page('/about')).text, /Applications are open/);
  await editor.put('blocks/' + r.body.id, { ...b, starts_at: new Date(Date.now() + 864e5).toISOString() }); assert.doesNotMatch((await page('/business')).text, /Applications are open/);
});
test('redirects never loop', async () => { assert.equal((await editor.post('redirects', { source: '/old', target: '/about' })).status, 201); assert.equal((await page('/old')).location, '/about'); assert.equal((await editor.post('redirects', { source: '/new-one', target: '/new-one' })).status, 400); });
test('media: real pictures only, served, and protected while in use', async () => {
  assert.deepEqual(imageInfo(new Uint8Array(png)), { mime: 'image/png', width: 1, height: 1 });
  assert.equal((await editor.post('media', new Uint8Array(Buffer.from('<svg onload="alert(1)"></svg>')))).status, 415);
  const r = await editor.post('media', new Uint8Array(png), { 'x-name': 'Team%20photo.PNG' }); assert.equal(r.body.name, 'team-photo.png');
  const f = await x.go(r.body.url); assert.equal(f.headers.get('content-type'), 'image/png'); assert.match(f.headers.get('cache-control'), /immutable/); assert.equal((await f.arrayBuffer()).byteLength, png.length);
  const id = (await editor.post('posts', article({ title: 'With picture', cover: { src: r.body.url, alt: 'A' } }))).body.id;
  assert.equal((await editor.del('media/' + r.body.id)).status, 409); await admin.del('posts/' + id); assert.equal((await editor.del('media/' + r.body.id)).status, 200);
});
test('with Neon: pictures live in the bucket, the function refuses strangers, and suggestions are only offered', async () => {
  const bucket = new Map(), asked = []; let mode = 'ok';
  const net = async (r, init) => {
    if (r instanceof Request) { // Object storage
      assert.match(r.headers.get('authorization'), /^AWS4-HMAC-SHA256 .*us-east-2\/s3/); const key = new URL(r.url).pathname;
      if (mode === 'store-down') return new Response('', { status: 500 });
      if (r.method === 'PUT') { bucket.set(key, { type: r.headers.get('content-type'), body: Buffer.from(await r.arrayBuffer()) }); return new Response(''); }
      if (r.method === 'DELETE') { bucket.delete(key); return new Response(null, { status: 204 }); }
      const f = bucket.get(key); return f ? new Response(f.body, { headers: { 'content-type': f.type } }) : new Response('', { status: 404 });
    }
    asked.push(JSON.parse(init.body));
    return mode === 'no-credit' ? Response.json({ error: { unavailable_reason: 'paid_plan_required' } }, { status: 403 }) : Response.json({ choices: [{ message: { content: '```json\n{"title":"Marking","description":"How reviewers read."}\n```' } }] });
  };
  const run = studio({ STUDIO_SECRET: 's3cret', AWS_ACCESS_KEY_ID: 'a', AWS_SECRET_ACCESS_KEY: 'b', AWS_REGION: 'us-east-2', AWS_ENDPOINT_URL_S3: 'https://store.test', NEON_AI_GATEWAY_BASE_URL: 'https://ai.test', NEON_AI_GATEWAY_TOKEN: 't', AI_MODEL: 'm' }, net);
  for (const h of [{}, { 'x-secret': 'wrong' }]) assert.equal((await run(new Request('https://f.test/status', { headers: h }))).status, 401);
  assert.equal((await studio({}, net)(new Request('https://f.test/status', { headers: { 'x-secret': '' } }))).status, 401);
  assert.equal((await run(new Request('https://f.test/media/../other', { headers: { 'x-secret': 's3cret' } }))).status, 404);
  const y = await cms({ NEON_STUDIO_URL: 'https://f.test/', NEON_STUDIO_SECRET: 's3cret', FETCH: (u, i) => run(new Request(u, i)) }), ed = await y.editor();
  try {
    const r = await ed.post('media', new Uint8Array(png), { 'x-name': 'Team.png' }); assert.equal(r.status, 201); assert.deepEqual([...bucket.keys()], ['/uploads' + r.body.url]);
    assert.equal((await y.db.query('select bytes from pw_cms_media')).rows[0].bytes, null);
    for (const q of ['', '?w=640']) assert.deepEqual(Buffer.from(await (await y.go(r.body.url + q)).arrayBuffer()), png);
    assert.equal((await ed.del('media/' + r.body.id)).status, 200); assert.equal(bucket.size, 0); assert.equal((await y.go(r.body.url)).status, 404);
    mode = 'store-down'; assert.equal((await ed.post('media', new Uint8Array(png), { 'x-name': 'x.png' })).status, 503); assert.equal((await y.db.query('select count(*)::int as n from pw_cms_media')).rows[0].n, 0);
    mode = 'ok'; const draft = { title: 'Marks', body: text('Reviewers read the decision first. '.repeat(10)) };
    assert.equal((await ed.post('suggest', { title: 'x', body: text('Short') })).status, 400); assert.equal(asked.length, 0);
    assert.deepEqual((await ed.post('suggest', draft)).body, { title: 'Marking', description: 'How reviewers read.' }); assert.match(asked[0].messages[1].content, /Reviewers read/);
    mode = 'no-credit'; const off = await ed.post('suggest', draft); assert.equal(off.status, 503); assert.match(off.body.message, /credits/);
    assert.equal((await y.post('/api/admin/suggest', draft)).status, 401);
  } finally { await y.close(); }
  assert.equal((await editor.get('session')).body.ai, false); assert.equal((await editor.post('suggest', {})).status, 404);
});
test('categories and authors in use cannot be removed', async () => { const c = (await editor.get('categories')).body.items.find(c => c.slug === 'careers' && c.collection === 'blog'); assert.equal((await editor.del('categories/' + c.id)).status, 409); const a = (await editor.get('authors')).body.items[0]; assert.equal((await editor.del('authors/' + a.id)).status, 409); });

const outbox = async to => (await x.db.query('select subject, body from pw_cms_outbox where recipient = $1 order by created_at', [to])).rows;
test('subscribing needs consent and a confirmation; unsubscribing takes one step', async () => {
  const join = (email, more) => x.post('/api/resources/newsletter', { email, consent: true, source: '/', ...more });
  assert.equal((await join('no@example.com', { consent: false })).status, 400); assert.equal((await join('bot@example.com', { website: 'spam' })).status, 201); assert.equal((await outbox('bot@example.com')).length, 0);
  assert.equal((await join('Reader@Example.com')).status, 201);
  const link = (await outbox('reader@example.com'))[0].body.match(/confirm\?token=([\w-]+)/)[1];
  assert.equal((await admin.get('subscribers?status=active')).body.total, 0);
  assert.equal((await x.post('/api/resources/newsletter/confirm', { token: link })).status, 200); assert.equal((await x.post('/api/resources/newsletter/confirm', { token: link })).status, 410);
  const s = (await admin.get('subscribers?status=active')).body.items[0]; assert.deepEqual((await admin.get(`subscribers/${s.id}/consent`)).body.items.map(i => i.event), ['requested', 'confirmed']);
  assert.equal((await join('reader@example.com')).status, 201); assert.equal((await outbox('reader@example.com')).length, 1, 'no second email, same answer');
  assert.match((await admin.get('subscribers/export')).body, /reader@example.com/);
});
test('a newsletter reaches each confirmed reader once', async () => {
  const id = (await editor.post('newsletters', { subject: 'First letter', body: text('Hello there.') })).body.id;
  assert.equal((await editor.post(`newsletters/${id}/test`, { to: 'me@example.com' })).status, 200); assert.match((await outbox('me@example.com'))[0].subject, /\[Test\]/);
  assert.equal((await editor.post(`newsletters/${id}/send`, { version: 1 })).status, 403);
  let r = await admin.post(`newsletters/${id}/send`, { version: 1 }); assert.equal(r.status, 422); assert.match(r.body.problems.join(), /postal address/);
  await admin.put('settings', { site: { email: 'hello@example.com', address: '1 Test Road', socials: [] } });
  r = await admin.post(`newsletters/${id}/send`, { version: 1, at: new Date(Date.now() + 3600e3).toISOString() }); assert.equal(r.body.status, 'scheduled');
  assert.equal((await scheduled(x.env)).sent, 0); await x.db.query(`update pw_cms_newsletters set send_at = now() - interval '1 minute' where id = $1`, [id]);
  await Promise.all([scheduled(x.env), scheduled(x.env)]); await scheduled(x.env);
  const got = (await outbox('reader@example.com')).filter(m => m.subject === 'First letter'); assert.equal(got.length, 1); assert.equal((await outbox('no@example.com')).length, 0);
  assert.equal((await admin.get('newsletters/' + id)).body.status, 'sent'); assert.equal((await admin.del('newsletters/' + id)).status, 409);
  const key = got[0].body.match(/unsubscribe\?token=([\w-]+)/)[1];
  assert.equal((await x.go('/api/resources/newsletter/unsubscribe?token=' + key, { method: 'POST', body: 'List-Unsubscribe=One-Click' })).status, 200);
  assert.equal((await admin.get('subscribers?status=active')).body.total, 0);
});
test('Resend gets a stable key, so a repeat after a lost answer is not a second email', { skip: !!process.env.TEST_DATABASE_URL && 'needs a second database' }, async () => {
  const y = await cms({ MAIL_MODE: undefined, RESEND_API_KEY: 'test', MAIL_FROM: 'P <p@example.com>' }), keys = []; let broken = true;
  y.env.FETCH = async (u, i) => { keys.push(i.headers['Idempotency-Key']); if (broken) throw Error('lost'); return Response.json({}); };
  await y.db.query(`insert into pw_cms_subscribers(email, status, unsubscribe_token) values ('a@example.com', 'active', 'aaa')`); await y.db.query(`insert into pw_cms_newsletters(title, data, status, send_at) values ('T', $1, 'scheduled', now())`, [JSON.stringify({ subject: 'T', body: text('Hi') })]);
  await scheduled(y.env); await scheduled(y.env); assert.equal(keys.length, 1, 'waits before trying again');
  broken = false; await y.db.query(`update pw_cms_deliveries set claimed_at = now() - interval '10 minutes'`); await scheduled(y.env);
  assert.equal(keys.length, 2); assert.equal(keys[0], keys[1]); assert.equal((await y.db.query('select status from pw_cms_newsletters')).rows[0].status, 'sent'); await y.close();
});
test('demo requests take a free time once', async () => {
  const { slots } = await (await x.go('/api/public/demo-slots')).json(); assert.ok(slots.length > 50);
  const book = slot => x.post('/api/public/demos', { audience: 'business', name: 'Dev', email: 'dev@example.com', organisation: 'Acme', interests: ['Projects'], consent: true, slot, zone: 'Europe/London' });
  assert.equal((await book(slots[0])).status, 201); assert.equal((await book(slots[0])).status, 409); assert.equal((await book('2020-01-01T00:00:00.000Z')).status, 409);
  assert.ok(!(await (await x.go('/api/public/demo-slots')).json()).slots.includes(slots[0])); assert.equal((await editor.get('demos')).body.items[0].organisation, 'Acme');
});
test('messages arrive in the inbox, and forms need our own origin', async () => {
  const m = { email: 'p@example.com', name: 'P', topic: 'Payments', message: 'A question about a charge.', consent: true };
  assert.equal((await x.post('/api/public/inquiries', m, { origin: 'https://evil.example' })).status, 403); assert.equal((await x.post('/api/public/inquiries', { ...m, consent: false })).status, 400); assert.equal((await x.post('/api/public/inquiries', m)).status, 201);
  const i = (await editor.get('inbox?status=new')).body.items[0]; assert.equal(i.topic, 'Payments'); await editor.put('inbox/' + i.id, { status: 'done' }); assert.equal((await editor.get('inbox?status=new')).body.total, 0);
  assert.equal((await x.post('/api/public/waitlist', { email: 'p@example.com', programme: 'Applied AI', role: 'student' })).status, 201);
});
test('people: new accounts must choose a password; access ends at once when removed', async () => {
  assert.equal((await admin.post('users', { name: 'Noor', email: 'noor@example.com', password: 'short', role: 'editor' })).status, 400); assert.equal((await admin.post('users', { name: 'Noor', email: 'noor@example.com', password: 'temporary words here', role: 'editor' })).status, 201);
  const n = await x.as('noor@example.com', 'temporary words here'); assert.equal((await n.get('posts')).status, 403); assert.equal((await n.post('password', { current: 'temporary words here', next: 'my own long phrase' })).status, 200); assert.equal((await n.get('posts')).status, 200);
  const list = (await admin.get('users')).body.items; assert.ok(!JSON.stringify(list).includes('pbkdf2')); await admin.put('users/' + list.find(u => u.name === 'Noor').id, { active: false }); assert.equal((await n.get('posts')).status, 401);
  assert.equal((await admin.put('users/' + list.find(u => u.name === 'Asha').id, { active: false })).status, 409);
});
test('dashboard, previews and activity answer', async () => {
  assert.equal((await editor.get('dashboard')).body.growth.length, 30); assert.ok((await admin.get('activity')).body.items.length > 5);
  assert.match((await editor.post('preview', { kind: 'post', data: article() })).body.html, /Visitors cannot see this/); assert.match((await editor.post('preview', { kind: 'newsletter', data: { subject: 'S', body: text('<b>x</b>') } })).body.html, /&lt;b&gt;x/);
});
test('the site keeps working when the database is down', async () => { const down = { query: async () => { throw Object.assign(Error('down'), { code: 'ECONNREFUSED' }); }, tx: async () => { throw Error('down'); } }; const { site } = await import('./helpers.mjs'); const go = site({ DB: down, DATABASE_URL: 'down' }); assert.equal((await go('/')).status, 200); assert.equal((await go('/health')).status, 503); });

test('on Supabase, the public API roles can read none of the tables', { skip: !!process.env.TEST_DATABASE_URL && 'creates roles' }, async () => {
  const lite = new PGlite(); await lite.waitReady;
  await lite.exec(`create role anon; create role authenticated; alter default privileges in schema public grant all on tables to anon, authenticated;`);
  const db = fromPglite(lite), sql = f => readFile(new URL('../db/' + f, import.meta.url), 'utf8'), files = { base: await sql('0002_aws_postgres.sql'), cms: await sql('0003_cms.sql') };
  await migrate(db, files); await seed(db); await migrate(db, files);
  await db.query(`insert into pw_public_waitlist(email, programme) values ('a@example.com', 'Test')`);
  const { rows } = await db.query(`select tablename as t, rowsecurity as on from pg_tables where schemaname = 'public'`);
  assert.ok(rows.length > 20);
  for (const { t, on } of rows) {
    assert.ok(on, t + ' has row-level security');
    for (const role of ['anon', 'authenticated']) {
      const { rows: [p] } = await db.query(`select has_table_privilege($1, $2, 'insert,update,delete,truncate') as write`, [role, 'public.' + t]);
      assert.equal(p.write, false, `${role} cannot change ${t}`);
      await lite.exec(`set role ${role}`);
      const seen = await lite.query(`select count(*)::int as n from public.${t}`).then(r => r.rows[0].n, e => e.code);
      await lite.exec('reset role');
      assert.ok(seen === 0 || seen === '42501', `${role} reads nothing from ${t}`);
    }
  }
  await db.close();
});
