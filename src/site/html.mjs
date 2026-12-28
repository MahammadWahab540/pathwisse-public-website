/** Escaping HTML helpers. Everything interpolated into html`` is escaped unless it is already Raw. */
export class Raw {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const raw = s => new Raw(String(s ?? ''));
const out = v => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : v === null || v === undefined || v === false || v === true ? '' : esc(v));
export function html(strings, ...values) {
  let s = strings[0];
  for (let i = 0; i < values.length; i++) s += out(values[i]) + strings[i + 1];
  return new Raw(s);
}
/** JSON that is safe inside a <script> element. */
export const jsonScript = v => raw(JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));
export const slugify = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
/** Only links a browser should follow from editor content: site paths, anchors, https, mailto and tel. */
export const safeHref = u => {
  const s = String(u ?? '').trim();
  if (/^#[\w-]*$/.test(s) || /^\/(?![/\\])[^\s\\]*$/.test(s)) return s;
  if (/^(mailto:|tel:)[^\s<>]+$/i.test(s)) return s;
  try { const x = new URL(s); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : ''; } catch { return ''; }
};
/** Image sources: our own files and media library, or https. */
export const safeSrc = u => {
  const s = String(u ?? '').trim();
  if (/^\/(?![/\\])[^\s"'<>\\]*$/.test(s)) return s;
  try { return new URL(s).protocol === 'https:' ? new URL(s).href : ''; } catch { return ''; }
};
