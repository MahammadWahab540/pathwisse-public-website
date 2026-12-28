import { html, raw, jsonScript, safeHref } from './html.mjs';
import { icon, logoMark, postIcon } from './icons.mjs';
import { pageName } from './pages.mjs';

export const ORIGIN = 'https://pathwisse.com';
export const VERSION = '4';
const c = ['blue', 'violet', 'amber', 'coral', 'teal'];
const menu = (t, items) => ({ t, items });
/** Header menus for each audience: [label, address, short description]. */
export const navigation = {
  learners: { home: '/', cta: ['Get started', '/signup'], link: ['Pricing', '/pricing'], menus: [
    menu('Career paths', [['Forward Deployed Engineer', '/career-paths/forward-deployed-engineer', 'Integrations and live prototypes'], ['System Design', '/career-paths/ai-system-design-engineer', 'Storage, caching and queues'], ['AI Engineer', '/career-paths/ai-engineer', 'Retrieval and eval suites'], ['Agentic AI', '/career-paths/ai-agents-developer', 'Tool-using agents and guardrails'], ['Compare all paths', '/career-paths', 'And find the one that fits']]),
    menu('Skills', [['APIs & Webhooks', '/skills/apis-and-webhooks'], ['Distributed Systems', '/skills/distributed-systems'], ['Hybrid Retrieval & Evals', '/skills/hybrid-retrieval-and-evals'], ['Agent Guardrails', '/skills/agent-guardrails'], ['All skills', '/skills']]),
    menu('Practice', [['Job simulations', '/job-simulations'], ['Real-world projects', '/projects'], ['Interactive labs', '/labs'], ['Assessments', '/assessments'], ['Company challenges', '/challenges'], ['All practice', '/practice']]),
    menu('Resources', [['Guides', '/resources/career-guides'], ['Research', '/resources/research'], ['Playbooks', '/resources/playbooks'], ['Blog', '/blog'], ['All resources', '/resources']]),
  ] },
  business: { home: '/business', cta: ['Book a demo', '/business/demo'], link: ['Platform', '/business/platform'], menus: [
    menu('Products', [['Talent Discovery', '/business/talent-discovery', 'Search by proven skill'], ['Employee Upskilling', '/business/upskilling', 'Find and close skill gaps'], ['Employee Onboarding', '/business/onboarding', 'Plan the first 90 days'], ['Project Workspace', '/business/projects', 'Assign and review real work'], ['Knowledge Hub', '/business/knowledge-hub', 'SOPs people can find']]),
    menu('Solutions', [['Skill-based hiring', '/business/solutions'], ['Workforce development', '/business/solutions'], ['All products', '/business/products']]),
    menu('Resources', [['For business', '/business/resources'], ['Research', '/resources/research'], ['Perspectives', '/resources/perspectives']]),
  ] },
  education: { home: '/institutions', cta: ['Book a demo', '/institutions/demo'], link: ['Platform', '/institutions/platform'], menus: [
    menu('Products', [['Admissions CRM', '/institutions/admissions-crm', 'Follow every lead to admission'], ['Campus ERP', '/institutions/campus-erp', 'Records, fees and exams together'], ['Learning LMS', '/institutions/learning-lms', 'Courses, assessments and progress'], ['Placements', '/institutions/placements', 'Match skills to roles']]),
    menu('Solutions', [['By workflow', '/institutions/solutions'], ['All products', '/institutions/products']]),
    menu('Resources', [['For institutions', '/institutions/resources'], ['Guides', '/resources/career-guides'], ['Research', '/resources/research']]),
  ] },
};
export const audienceOf = path => /^\/(business|experience\/companies)(\/|$)/.test(path) ? 'business' : /^\/institutions(\/|$)/.test(path) ? 'education' : 'learners';

export function header(path, audience = audienceOf(path)) {
  const n = navigation[audience] || navigation.learners, here = h => (h === path ? raw(' aria-current="page"') : '');
  const auds = cls => html`<nav class="${cls}" aria-label="Choose an audience">${[['learners', 'Learners'], ['business', 'Business'], ['education', 'Institutions']].map(([id, t]) => html`<a href="${navigation[id].home}"${id === audience ? raw(' aria-current="true"') : ''}>${t}</a>`)}</nav>`;
  const list = (m, rich) => html`<ul${rich ? raw(' class="rich"') : ''}>${m.items.map(([t, h, x], i) => html`<li><a href="${h}"${here(h)}>${rich ? html`<i class="d-${c[i % 5]}"></i>` : ''}<span>${t}${x ? html`<small>${x}</small>` : ''}</span></a></li>`)}</ul>`;
  return html`<a class="skip" href="#main">Skip to content</a><header class="site-head" data-head><div class="pill"><a class="brand" href="${n.home}" aria-label="Pathwisse home">${logoMark}<span>Path<b>wisse</b></span></a>${auds('auds')}<nav class="menus" aria-label="Main">${n.menus.map((m, i) => html`<div class="menu" data-menu><button type="button" aria-expanded="false" aria-controls="menu-${i}">${m.t}${icon('chevron', 14)}</button><div class="drop" id="menu-${i}" hidden>${list(m, !!m.items[0][2])}</div></div>`)}<a class="top" href="${n.link[1]}"${here(n.link[1])}>${n.link[0]}</a></nav><div class="head-end"><a class="top login" href="/login"${here('/login')}>Log in</a><a class="b b-solid small" href="${n.cta[1]}">${/\/demo$/.test(path) ? postIcon : ''}${n.cta[0]}</a><button class="burger" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu">${icon('menu', 24, 'open')}${icon('close', 24, 'shut')}</button></div></div><div class="mobile" id="mobile-menu" hidden>${auds('auds')}${n.menus.map((m, i) => html`<details${i ? '' : raw(' open')} name="mobile-menu"><summary>${m.t}${icon('chevron', 18)}</summary>${list(m, !!m.items[0][2])}</details>`)}<a class="top" href="${n.link[1]}">${n.link[0]}</a><div class="mobile-end"><a class="b b-solid" href="${n.cta[1]}">${n.cta[0]}</a><a class="b b-line" href="/login">Log in</a></div></div></header>`;
}
const columns = [
  ['Learners', [['Career paths', '/career-paths'], ['Skills', '/skills'], ['Practice', '/practice'], ['Community', '/community'], ['Mentorship', '/mentorship'], ['Pricing', '/pricing']]],
  ['Organisations', [['Business', '/business'], ['Business products', '/business/products'], ['Institutions', '/institutions'], ['Institution products', '/institutions/products'], ['Share a problem', '/experience/companies']]],
  ['Resources', [['All resources', '/resources'], ['Blog', '/blog'], ['Reading paths', '/resources/reading-paths'], ['Tools', '/tools'], ['Newsletter', '/resources/newsletter'], ['Product updates', '/updates']]],
  ['Pathwisse', [['About', '/about'], ['Contact', '/contact'], ['Help centre', '/help'], ['Log in', '/login'], ['Sign up', '/signup']]],
];
export const footer = (settings) => html`<footer class="site-foot g-d g-foot"><div class="wrap"><div class="foot-top"><div class="foot-brand"><a class="brand" href="/" aria-label="Pathwisse home">${logoMark}<span>Pathwisse</span></a><p class="line">Discover. Learn. Build. Prove.</p><p>Potential is everywhere. Proof changes everything.</p><a class="tl" href="mailto:${settings.email}">${settings.email}</a></div>${columns.map(([t, items]) => html`<nav aria-label="${t}"><details open data-foot><summary>${t}${icon('chevron', 18)}</summary><ul>${items.map(([a, h]) => html`<li><a href="${h}">${a}</a></li>`)}</ul></details></nav>`)}</div><div class="foot-end"><p>© Pathwisse. All rights reserved.</p><ul><li><a href="/privacy">Privacy policy</a></li><li><a href="/terms">Terms of service</a></li><li><a href="/refund-policy">Refund policy</a></li></ul></div></div></footer>`;

export const defaultSettings = { email: 'hello@pathwisse.in', socials: [] };
const bannerHtml = (banners, path) => {
  const b = (banners || []).find(x => !x.paths?.length || x.paths.some(p => p === path || (p.endsWith('*') && path.startsWith(p.slice(0, -1)))));
  if (!b) return '';
  const href = safeHref(b.link_url);
  return html`<aside class="banner tone-${b.tone || 'navy'}" data-banner="${b.id}-${b.version || 1}" aria-label="Announcement"><p><b>${b.title}</b>${b.body ? html` ${b.body}` : ''}${href && b.link_label ? html` <a href="${href}">${b.link_label}</a>` : ''}</p><button type="button" aria-label="Dismiss announcement">${icon('close', 18)}</button></aside>`;
};
/** Breadcrumb trail for a site page, from its address. */
export function trail(path, title) {
  if (path === '/') return [];
  const parts = path.split('/').filter(Boolean), out = [];
  const aud = audienceOf(path);
  if (aud === 'learners') out.push(['Home', '/']);
  for (let i = 1; i < parts.length; i++) { const p = '/' + parts.slice(0, i).join('/'); out.push([p === '/business' ? 'Business' : p === '/institutions' ? 'Institutions' : pageName(p) || parts[i - 1].replace(/-/g, ' ').replace(/^./, x => x.toUpperCase()), p]); }
  if (/^\/(business|institutions)\/(talent-discovery|upskilling|onboarding|projects|knowledge-hub|admissions-crm|campus-erp|learning-lms|placements)$/.test(path)) out.push(['Products', `/${parts[0]}/products`]);
  if (parts.length === 1 && aud !== 'learners') return [];
  out.push([title, path]);
  return out;
}
const abs = u => (/^https?:/.test(u) ? u : ORIGIN + u);

/** The full document. `body` is Raw HTML. */
export function document_(o) {
  const { path, title, description = '', body, settings = defaultSettings, banners = [], audience, noindex = false, image = '/images/social.png', imageAlt = 'Pathwisse', type = 'website', schema = [], crumbs = [], css = [], js = [], sections = true, canonical = path, article = null, preview = '', bodyClass = '' } = o;
  const full = title === 'Pathwisse' || /Pathwisse/.test(title) ? title : `${title} | Pathwisse`, url = ORIGIN + canonical;
  const graph = [
    { '@type': 'Organization', '@id': ORIGIN + '/#organization', name: 'Pathwisse', url: ORIGIN, logo: ORIGIN + '/resources/og/logo.png', email: settings.email, ...(settings.socials?.length ? { sameAs: settings.socials } : {}) },
    { '@type': 'WebSite', '@id': ORIGIN + '/#website', url: ORIGIN, name: 'Pathwisse', publisher: { '@id': ORIGIN + '/#organization' }, ...(path === '/' ? { potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: ORIGIN + '/resources/search?q={search_term_string}' }, 'query-input': 'required name=search_term_string' } } : {}) },
    ...(article ? [] : [{ '@type': 'WebPage', '@id': url, url, name: title, description, isPartOf: { '@id': ORIGIN + '/#website' } }]),
    ...(crumbs.length > 1 ? [{ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + p })) }] : []),
    ...schema,
  ];
  return '<!doctype html>\n' + html`<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${full}</title><meta name="description" content="${description}"><link rel="canonical" href="${url}"><meta name="robots" content="${noindex || preview ? 'noindex,follow' : 'index,follow,max-image-preview:large'}"><meta name="theme-color" content="#112E84"><meta property="og:site_name" content="Pathwisse"><meta property="og:type" content="${type}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta property="og:image" content="${abs(image)}"><meta property="og:image:alt" content="${imageAlt}"><meta property="og:locale" content="en_GB">${article ? html`<meta property="article:published_time" content="${article.published}"><meta property="article:modified_time" content="${article.modified}"><meta property="article:section" content="${article.section}">` : ''}<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${abs(image)}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="alternate" type="application/rss+xml" title="Pathwisse" href="/feed.xml"><link rel="preload" href="/fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>${['base', ...(sections ? ['site'] : []), ...css].map(n => html`<link rel="stylesheet" href="/${n}.css?v=${VERSION}">`)}<script type="application/ld+json">${jsonScript({ '@context': 'https://schema.org', '@graph': graph })}</script>${['site', ...js].map(n => html`<script defer src="/${n}.js?v=${VERSION}"></script>`)}</head><body${bodyClass ? html` class="${bodyClass}"` : ''}>${preview ? html`<div class="preview-bar" role="status"><b>Preview</b> ${preview}</div>` : bannerHtml(banners, path)}${header(path, audience)}<main id="main" tabindex="-1">${body}</main>${footer(settings)}</body></html>`.toString();
}
