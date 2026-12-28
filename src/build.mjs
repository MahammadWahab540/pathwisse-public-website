import { mkdir, writeFile, cp, rm, readFile } from 'node:fs/promises';
import { siteRoutes, renderSite, sitemap, feed, robots } from './site/index.mjs';
import { loadContent } from './cms/content.mjs';
import { adminShell } from './admin/shell.mjs';
import { database } from './db.mjs';

// Static copy of the site for hosts that serve files. With DATABASE_URL set it holds what the CMS has published.
const content = await loadContent(process.env), routes = siteRoutes(content);
if (process.env.DATABASE_URL && content.source !== 'cms') throw Error('DATABASE_URL is set but the CMS content could not be read. Run npm run cms:setup, then build again.');
await rm('dist', { recursive: true, force: true }); await cp('public', 'dist', { recursive: true });
const put = async (path, body) => { await mkdir('dist' + path, { recursive: true }); await writeFile(`dist${path}/index.html`, body); };
let count = 0;
for (const path of routes) { const r = renderSite(path, undefined, content); if (r.status !== 200) throw Error(`${path} answered ${r.status}`); await put(path === '/' ? '' : path, r.html); count++; }
for (const [from, to] of Object.entries(content.redirects)) if (!routes.includes(from)) await put(from, `<!doctype html><title>Moved</title><meta name="robots" content="noindex"><link rel="canonical" href="https://pathwisse.com${to}"><meta http-equiv="refresh" content="0;url=${to}"><a href="${to}">This page has moved</a>`);
for (const p of content.posts.filter(x => x.meta.template)) { await mkdir('dist/resources/downloads', { recursive: true }); await writeFile(`dist/resources/downloads/${p.slug}.md`, `# ${p.title}\n\n${p.meta.template}\n`); }
await put('/admin', adminShell());
await writeFile('dist/404.html', renderSite('/not-found', undefined, content).html);
await writeFile('dist/sitemap.xml', sitemap(content)); await writeFile('dist/feed.xml', feed(content)); await writeFile('dist/robots.txt', robots);
await readFile('dist/admin/admin.js').catch(() => { throw Error('The content studio is not built. Run npm run build:admin first.'); });
console.log(`Generated ${count} pages.`);
if (process.env.DATABASE_URL) await (await database(process.env)).close();
