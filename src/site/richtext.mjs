import { esc, raw, safeHref, safeSrc, slugify } from './html.mjs';
import { renderMarkdown, widgets, widgetNames } from '../experience/engine.mjs';

/**
 * Articles are stored as TipTap JSON and rendered here through a whitelist: a node or mark that
 * is not listed is dropped and all text is escaped, so saved content can never inject markup.
 */
const marks = {
  bold: t => `<strong>${t}</strong>`, italic: t => `<em>${t}</em>`, strike: t => `<s>${t}</s>`, underline: t => `<u>${t}</u>`, code: t => `<code>${t}</code>`,
  link: (t, a) => { const h = safeHref(a?.href); return h ? `<a href="${esc(h)}"${/^https?:/.test(h) ? ' rel="noopener noreferrer"' : ''}>${t}</a>` : t; },
};
export const specialKinds = { chart: 'Bar chart', figures: 'Key figures', checklist: 'Checklist', qa: 'Question and answer', widget: 'Interactive exercise' };
export const widgetChoices = { tasks: 'Sort the tasks in a job', churn: 'Jobs created and displaced', matrix: 'Compare two paths', pace: 'Plan a learning week' };

export const textOf = n => !n ? '' : n.type === 'text' ? n.text || '' : n.type === 'hardBreak' ? ' ' : n.type === 'special' ? ' ' + (n.attrs?.kind === 'widget' ? '' : `${n.attrs?.title || ''} ${n.attrs?.lines || ''}`.replace(/\|/g, ' ')) + ' ' : (n.content || []).map(textOf).join(['doc', 'bulletList', 'orderedList', 'listItem', 'blockquote', 'callout'].includes(n.type) ? ' ' : '');
export const plainText = doc => textOf(doc).replace(/\s+/g, ' ').trim();
export const minutes = doc => Math.max(1, Math.round(plainText(doc).split(' ').length / 220));
const ids = () => { const used = new Map(); return t => { const b = slugify(t) || 'section', n = (used.get(b) || 0) + 1; used.set(b, n); return n > 1 ? `${b}-${n}` : b; }; };
export function headings(doc) {
  const id = ids(), out = [];
  for (const n of doc?.content || []) if (n.type === 'heading' && [2, 3].includes(n.attrs?.level)) { const title = textOf(n), x = id(title); if (n.attrs.level === 2) out.push({ id: x, title }); }
  return out;
}
export function renderDoc(doc) {
  const id = ids(); let depth = 0;
  const kids = n => (n.content || []).map(node).join('');
  const node = n => {
    if (!n || typeof n !== 'object' || depth > 30) return '';
    depth++;
    try {
      switch (n.type) {
        case 'text': return (n.marks || []).reduce((t, m) => Object.hasOwn(marks, m.type) ? marks[m.type](t, m.attrs) : t, esc(n.text));
        case 'paragraph': return `<p>${kids(n)}</p>`;
        case 'heading': { const l = Math.min(4, Math.max(2, Number(n.attrs?.level) || 2)); return `<h${l}${l < 4 ? ` id="${id(textOf(n))}"` : ''}>${kids(n)}</h${l}>`; }
        case 'bulletList': return `<ul>${kids(n)}</ul>`;
        case 'orderedList': return `<ol${Number(n.attrs?.start) > 1 ? ` start="${Number(n.attrs.start)}"` : ''}>${kids(n)}</ol>`;
        case 'listItem': return `<li>${kids(n)}</li>`;
        case 'blockquote': return `<blockquote>${kids(n)}</blockquote>`;
        case 'callout': return `<aside class="callout">${kids(n)}</aside>`;
        case 'codeBlock': return `<pre tabindex="0"><code>${esc(textOf(n))}</code></pre>`;
        case 'horizontalRule': return '<hr>';
        case 'hardBreak': return '<br>';
        case 'image': { const s = safeSrc(n.attrs?.src); return s ? `<figure><img src="${esc(s)}" alt="${esc(n.attrs?.alt)}"${Number(n.attrs?.width) > 0 && Number(n.attrs?.height) > 0 ? ` width="${Number(n.attrs.width)}" height="${Number(n.attrs.height)}"` : ''} loading="lazy" decoding="async">${n.attrs?.title ? `<figcaption>${esc(n.attrs.title)}</figcaption>` : ''}</figure>` : ''; }
        case 'special': return special(n.attrs || {});
        default: return '';
      }
    } finally { depth--; }
  };
  return raw((doc?.content || []).map(node).join('\n'));
}
function special({ kind, title = '', lines = '' }) {
  if (kind === 'widget') return widgetNames.includes(title) ? renderMarkdown(`::widget ${title}`, widgets) : '';
  if (!Object.hasOwn(specialKinds, kind)) return '';
  const safe = String(lines).split('\n').filter(l => l.trim() !== ':::').join('\n');
  return renderMarkdown(`:::${kind} ${String(title).replace(/\n/g, ' ')}\n${safe}\n:::`, widgets);
}

/** Converts the Markdown used by the original articles into editor JSON. */
export function fromMarkdown(md) {
  const lines = String(md ?? '').replace(/\r/g, '').split('\n'), content = [];
  let i = 0;
  const inline = s => {
    const out = [], re = /\*\*([^*]+)\*\*|`([^`]+)`|\[\^(\d{1,2})\]|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*)\*/g;
    let at = 0, m;
    const push = (text, mark) => { if (text) out.push({ type: 'text', text, ...(mark ? { marks: [mark] } : {}) }); };
    while ((m = re.exec(s))) {
      push(s.slice(at, m.index)); at = re.lastIndex;
      if (m[1]) push(m[1], { type: 'bold' }); else if (m[2]) push(m[2], { type: 'code' });
      else if (m[3]) push(`[${m[3]}]`, { type: 'link', attrs: { href: `#source-${m[3]}` } });
      else if (m[4]) push(m[4], { type: 'link', attrs: { href: m[5] } }); else push(m[6], { type: 'italic' });
    }
    push(s.slice(at));
    return out;
  };
  const para = s => ({ type: 'paragraph', content: inline(s) });
  const take = re => { const got = []; while (i < lines.length && re.test(lines[i])) got.push(lines[i++].replace(re, '')); return got; };
  const items = xs => xs.map(x => ({ type: 'listItem', content: [para(x)] }));
  while (i < lines.length) {
    const l = lines[i]; let m;
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^:::(chart|figures|checklist|qa)\s*(.*)$/))) { i++; const inner = []; while (i < lines.length && lines[i].trim() !== ':::') inner.push(lines[i++]); i++; content.push({ type: 'special', attrs: { kind: m[1], title: m[2].trim(), lines: inner.join('\n') } }); continue; }
    if ((m = l.match(/^::widget\s+([a-z]+)\s*$/))) { i++; content.push({ type: 'special', attrs: { kind: 'widget', title: m[1], lines: '' } }); continue; }
    if ((m = l.match(/^(#{2,3})\s+(.+)$/))) { i++; content.push({ type: 'heading', attrs: { level: m[1].length }, content: inline(m[2]) }); continue; }
    if (/^>\s?/.test(l)) { content.push({ type: 'blockquote', content: [para(take(/^>\s?/).join(' '))] }); continue; }
    if (/^[-*]\s+/.test(l)) { content.push({ type: 'bulletList', content: items(take(/^[-*]\s+/)) }); continue; }
    if (/^\d+\.\s+/.test(l)) { content.push({ type: 'orderedList', content: items(take(/^\d+\.\s+/)) }); continue; }
    const p = [lines[i++]];
    while (i < lines.length && lines[i].trim() && !/^(:::|::widget|#{2,3}\s|>|[-*]\s|\d+\.\s)/.test(lines[i])) p.push(lines[i++]);
    content.push(para(p.join(' ')));
  }
  return { type: 'doc', content };
}
/** Drops anything the renderer would not show, so stored documents stay small and predictable. */
export function cleanDoc(doc, budget = { n: 6000 }) {
  const allowed = new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'listItem', 'blockquote', 'callout', 'codeBlock', 'horizontalRule', 'hardBreak', 'image', 'special', 'text']);
  const walk = (n, d) => {
    if (!n || !allowed.has(n.type) || d > 20 || budget.n-- <= 0) return null;
    const o = { type: n.type };
    if (n.type === 'text') { if (!n.text) return null; o.text = String(n.text).slice(0, 20000); const ms = (n.marks || []).filter(m => Object.hasOwn(marks, m.type)).map(m => m.type === 'link' ? { type: 'link', attrs: { href: safeHref(m.attrs?.href) } } : { type: m.type }).filter(m => m.type !== 'link' || m.attrs.href); if (ms.length) o.marks = ms; return o; }
    if (n.attrs) { const a = {}; for (const k of ['level', 'start', 'src', 'alt', 'title', 'width', 'height', 'kind', 'lines', 'language']) if (n.attrs[k] !== undefined && n.attrs[k] !== null) a[k] = typeof n.attrs[k] === 'number' ? n.attrs[k] : String(n.attrs[k]).slice(0, 8000); if (Object.keys(a).length) o.attrs = a; }
    if (n.type === 'image' && !safeSrc(o.attrs?.src)) return null;
    if (Array.isArray(n.content)) { const c = n.content.map(x => walk(x, d + 1)).filter(Boolean); if (c.length) o.content = c; }
    return o;
  };
  return { type: 'doc', content: (Array.isArray(doc?.content) ? doc.content : []).map(n => walk(n, 0)).filter(Boolean) };
}
