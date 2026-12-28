import { useState, useEffect, useRef, useCallback, useMemo } from 'preact/hooks';
import { createContext } from 'preact';
import { icon, logoMark } from '../site/icons.mjs';

/* ---------- Talking to the server ---------- */
export class ApiError extends Error { constructor(status, body) { super(body.message || 'That did not go through. Check your connection and try again.'); this.status = status; this.problems = body.problems || []; this.body = body; } }
let onSignedOut = () => {};
export const whenSignedOut = fn => { onSignedOut = fn; };
export async function api(path, method = 'GET', body, headers = {}) {
  const binary = body instanceof Blob;
  let r;
  try { r = await fetch('/api/admin/' + path, { method, headers: { ...(body && !binary ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: binary ? body : body === undefined ? (method === 'GET' ? undefined : '{}') : JSON.stringify(body), ...(method !== 'GET' && body === undefined ? { headers: { 'Content-Type': 'application/json' } } : {}) }); }
  catch { throw new ApiError(0, { message: 'You seem to be offline. Nothing is lost; try again when you are back.' }); }
  const v = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && path !== 'login') onSignedOut(); throw new ApiError(r.status, v); }
  return v;
}
/** Loads something and remembers it: { data, error, loading, reload, set }. */
export function useLoad(path) {
  const [state, set] = useState({ loading: true }), turn = useRef(0);
  const load = useCallback(async () => { const mine = ++turn.current; set(s => ({ ...s, loading: true, error: null })); try { const data = await api(path); if (mine === turn.current) set({ data }); } catch (error) { if (mine === turn.current) set({ error }); } }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load, set: data => set({ data }) };
}

/* ---------- Addresses inside the studio ---------- */
const read = () => decodeURI(location.hash.replace(/^#/, '')) || '/';
export const go = path => { location.hash = path; };
export function useRoute() { const [r, set] = useState(read); useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return r; }
export const App = createContext({ user: null });

/* ---------- Pieces ---------- */
export const Icon = ({ name, size = 20 }) => <span class="ic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: String(icon(name, size)) }} />;
export const Mark = () => <span class="ic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: String(logoMark) }} />;
export const Btn = ({ kind = 'line', busy, icon: i, children, class: cls = '', href, ...p }) => href ? <a class={`b b-${kind} small ${cls}`} href={href} {...p}>{i && <Icon name={i} size={18} />}{children}</a> : <button type="button" class={`b b-${kind} small ${cls}`} aria-busy={busy ? 'true' : undefined} {...p} disabled={busy || p.disabled}>{busy ? <span class="spin" /> : i && <Icon name={i} size={18} />}{children}</button>;
let n = 0;
export const useId = () => useMemo(() => 'f' + ++n, []);
/** A labelled control. `children` receives the id and description id. */
export function Field({ label, hint, error, optional, children, class: cls = '' }) {
  const id = useId();
  return <div class={'field ' + cls}><label for={id}>{label}{optional && <span class="opt">Optional</span>}</label>{children({ id, 'aria-describedby': hint || error ? id + 'h' : undefined, 'aria-invalid': error ? 'true' : undefined })}{(error || hint) && <p id={id + 'h'} class={error ? 'err' : 'hint'}>{error || hint}</p>}</div>;
}
export const Text = ({ label, value, onChange, hint, error, optional, max, count, cls, ...p }) => <Field label={label} hint={count ? `${(value || '').length} of ${count} characters. ${hint || ''}` : hint} error={error} optional={optional} class={cls}>{a => <input {...a} value={value ?? ''} maxLength={max} onInput={e => onChange(e.currentTarget.value)} {...p} />}</Field>;
export const Area = ({ label, value, onChange, hint, error, optional, max, rows = 3, count, ...p }) => <Field label={label} hint={count ? `${(value || '').length} of ${count} characters. ${hint || ''}` : hint} error={error} optional={optional}>{a => <textarea {...a} rows={rows} maxLength={max} value={value ?? ''} onInput={e => onChange(e.currentTarget.value)} {...p} />}</Field>;
export const Select = ({ label, value, onChange, options, hint, ...p }) => <Field label={label} hint={hint}>{a => <div class="sel"><select {...a} value={value ?? ''} onChange={e => onChange(e.currentTarget.value)} {...p}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><Icon name="chevron" /></div>}</Field>;
export const Check = ({ label, value, onChange, hint }) => <label class="check"><input type="checkbox" checked={!!value} onChange={e => onChange(e.currentTarget.checked)} /><span>{label}{hint && <small class="hint">{hint}</small>}</span></label>;
const names = { draft: 'Draft', scheduled: 'Scheduled', published: 'Published', archived: 'Archived', sending: 'Sending', sent: 'Sent', cancelled: 'Cancelled', pending: 'Not confirmed', active: 'Subscribed', unsubscribed: 'Unsubscribed', new: 'New', open: 'In progress', done: 'Done', confirmed: 'Confirmed' };
export const Status = ({ of, extra }) => <span class={'st st-' + of}>{names[of] || of}{extra ? `, ${extra}` : ''}</span>;
export const Skeleton = ({ rows = 5 }) => <div class="skel" role="status" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <i key={i} />)}</div>;
export const Failed = ({ error, retry }) => <div class="empty" role="alert"><h2>That did not load</h2><p>{error.message}</p>{retry && <Btn onClick={retry}>Try again</Btn>}</div>;
export const Empty = ({ title, children, action }) => <div class="empty"><h2>{title}</h2><p>{children}</p>{action}</div>;
export const Problems = ({ error }) => !error ? null : <div class="notice bad" role="alert"><b>{error.message}</b>{error.problems?.length > 0 && <ul>{error.problems.map(p => <li key={p}>{p}</li>)}</ul>}</div>;
export const Head = ({ title, lead, children, back }) => <header class="page-top">{back && <a class="back" href={'#' + back[0]}><Icon name="left" size={18} />{back[1]}</a>}<div><h1>{title}</h1>{lead && <p>{lead}</p>}</div><div class="page-acts">{children}</div></header>;
export const Pager = ({ page, pages, onPage }) => pages > 1 ? <nav class="pages" aria-label="Pages"><Btn disabled={page <= 1} onClick={() => onPage(page - 1)}>Back</Btn><span>Page {page} of {pages}</span><Btn disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Btn></nav> : null;
export const Tabs = ({ items, value, onChange, label }) => <div class="tabs" role="group" aria-label={label}>{items.map(([v, t, n]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{t}{n ? <em>{n}</em> : null}</button>)}</div>;
export function Search({ value, onChange, label }) {
  const [v, set] = useState(value), id = useId();
  useEffect(() => { const t = setTimeout(() => v !== value && onChange(v), 300); return () => clearTimeout(t); }, [v]);
  return <div class="find"><label class="sr" for={id}>{label}</label><Icon name="search" /><input id={id} type="search" placeholder={label} value={v} onInput={e => set(e.currentTarget.value)} /></div>;
}

/* ---------- Dialogs ---------- */
export function Dialog({ title, onClose, children, foot, wide }) {
  const ref = useRef(), id = useId();
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.open && d.close(); }, []);
  return <dialog ref={ref} class={wide ? 'dlg wide' : 'dlg'} aria-labelledby={id} onCancel={e => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><div class="dlg-in"><header><h2 id={id}>{title}</h2><button type="button" class="ibtn" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header><div class="dlg-body">{children}</div>{foot && <footer>{foot}</footer>}</div></dialog>;
}
let show;
/** ask({ title, text, yes }) resolves to true when the person goes ahead. */
export const ask = o => new Promise(resolve => show({ ...o, resolve }));
let toastFn;
export const toast = (text, bad = false) => toastFn?.({ text, bad, at: Date.now() });
export function Overlays() {
  const [q, setQ] = useState(null), [t, setT] = useState(null); show = setQ; toastFn = setT;
  useEffect(() => { if (!t) return; const x = setTimeout(() => setT(null), t.bad ? 9000 : 4000); return () => clearTimeout(x); }, [t]);
  const end = v => { q.resolve(v); setQ(null); };
  return <>{q && <Dialog title={q.title} onClose={() => end(false)} foot={<><Btn onClick={() => end(false)}>{q.no || 'Cancel'}</Btn><Btn kind={q.danger ? 'bad' : 'solid'} onClick={() => end(true)}>{q.yes}</Btn></>}><p>{q.text}</p></Dialog>}<div class="toasts" role="status" aria-live="polite">{t && <div class={t.bad ? 'toast bad' : 'toast'}>{t.text}<button type="button" class="ibtn" aria-label="Dismiss" onClick={() => setT(null)}><Icon name="close" size={16} /></button></div>}</div></>;
}
/** Runs a button's work with a busy state, and says what went wrong. */
export function useAct() {
  const [busy, set] = useState('');
  return [busy, async (name, fn, done) => { set(name); try { const v = await fn(); if (done) toast(done); return v ?? true; } catch (e) { toast([e.message, ...(e.problems || [])].join(' '), true); return null; } finally { set(''); } }];
}

/* ---------- Dates ---------- */
export const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const date = (v, o = { day: 'numeric', month: 'short', year: 'numeric' }) => v ? new Intl.DateTimeFormat('en-GB', o).format(new Date(v)) : '';
export const dateTime = v => date(v, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const ago = v => { const s = (Date.now() - new Date(v)) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : s < 604800 ? `${Math.floor(s / 86400)} d ago` : date(v); };
export const toLocal = v => { if (!v) return ''; const d = new Date(v); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
export const fromLocal = v => v ? new Date(v).toISOString() : null;
export const When = ({ label, value, onChange, hint, ...p }) => <Field label={label} hint={hint ?? `Your time, ${zone.replace(/_/g, ' ')}.`}>{a => <input type="datetime-local" {...a} value={toLocal(value)} onChange={e => onChange(fromLocal(e.currentTarget.value))} {...p} />}</Field>;

/**
 * Keeps one document in step with the server. Changes save on their own shortly after typing
 * stops, one save at a time, and an older copy can never overwrite a newer one.
 */
export function useDoc(path, saveable = d => true) {
  const [doc, setDoc] = useState(null), [error, setError] = useState(null), [state, setState] = useState('saved');
  const ref = useRef({ data: null, version: 0, edit: 0, saved: 0, busy: null, stop: false });
  const take = useCallback((v, keep) => { const r = ref.current; r.version = v.version; if (!keep) r.data = v.data; setDoc({ ...v, data: r.data }); return v; }, []);
  const load = useCallback(async () => { setError(null); try { const r = ref.current; Object.assign(r, { edit: 0, saved: 0, stop: false }); take(await api(path)); setState('saved'); } catch (e) { setError(e); } }, [path]);
  useEffect(() => { setDoc(null); load(); }, [load]);
  const save = useCallback(async () => {
    const r = ref.current;
    if (r.busy) await r.busy.catch(() => {});
    if (r.edit === r.saved) return true;
    if (r.stop || !saveable(r.data)) return false;
    const mark = r.edit; setState('saving');
    r.busy = api(path, 'PUT', { data: r.data, version: r.version });
    try { const v = await r.busy; r.saved = mark; r.busy = null; take(v, true); setState(r.edit === mark ? 'saved' : 'dirty'); setError(null); return true; }
    catch (e) { r.busy = null; if (e.status === 409 && e.body.reload) r.stop = true; setState('failed'); setError(e); return false; }
  }, [path]);
  const timer = useRef();
  const change = useCallback(patch => { const r = ref.current; r.data = typeof patch === 'function' ? patch(r.data) : { ...r.data, ...patch }; r.edit++; setDoc(d => ({ ...d, data: r.data })); setState('dirty'); clearTimeout(timer.current); timer.current = setTimeout(save, 1500); }, [save]);
  useEffect(() => { const f = e => { if (ref.current.edit !== ref.current.saved) { e.preventDefault(); e.returnValue = ''; } }; addEventListener('beforeunload', f); return () => { removeEventListener('beforeunload', f); clearTimeout(timer.current); if (ref.current.edit !== ref.current.saved) save(); }; }, [save]);
  return { doc, data: doc?.data, error, state, change, save, load, take };
}
export const Saved = ({ d }) => <span class={'saved s-' + d.state} role="status">{{ saved: d.doc?.updatedAt ? `Saved ${ago(d.doc.updatedAt)}` : 'Saved', dirty: 'Unsaved changes', saving: 'Saving…', failed: 'Not saved' }[d.state]}{d.state === 'failed' && !d.error?.body?.reload && <button type="button" class="tl" onClick={d.save}>Try again</button>}</span>;

/** Earlier versions with one-press restore. */
export function History({ path, onRestore, onClose }) {
  const { data, error } = useLoad(path), [busy, act] = useAct();
  const at = path.replace(/(revisions)/, '$1'), one = id => { const [p, q] = at.split('?'); return `${p}/${id}${q ? '?' + q : ''}`; };
  return <Dialog title="Earlier versions" onClose={onClose}>{error ? <Failed error={error} /> : !data ? <Skeleton /> : !data.items.length ? <p>Versions appear here each time you save or publish.</p> : <ul class="plain">{data.items.map(r => <li key={r.id}><div><b>{r.note}</b><span class="hint">{dateTime(r.created_at)}{r.by ? `, ${r.by}` : ''}</span></div><Btn busy={busy === r.id} onClick={async () => { const v = await act(r.id, () => api(one(r.id), 'POST'), 'Restored to the draft. Publish it when you are ready.'); if (v) { onRestore(v); onClose(); } }}>Restore</Btn></li>)}</ul>}</Dialog>;
}
/** The rendered page or email, at three widths. */
export function Frame({ html, width, onPick, section }) {
  const ref = useRef(), y = useRef(0);
  const ready = () => { const w = ref.current.contentWindow, d = ref.current.contentDocument; d.documentElement.style.scrollBehavior = 'auto'; w.scrollTo(0, y.current); w.addEventListener('scroll', () => { y.current = w.scrollY; }); d.addEventListener('click', e => { const a = e.target.closest('a'); if (a && !a.getAttribute('href')?.startsWith('#')) e.preventDefault(); if (onPick) { const s = e.target.closest('[data-section]'); if (s) onPick(s.dataset.section); } }, true); d.addEventListener('submit', e => { e.preventDefault(); e.stopImmediatePropagation(); }, true); };
  useEffect(() => { if (section) { const s = ref.current?.contentDocument?.querySelector(`[data-section="${section}"]`); s?.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, [section]);
  return <div class="frame-wrap"><iframe ref={ref} title="Preview" srcDoc={html} onLoad={ready} style={{ maxWidth: width ? width + 'px' : '100%' }} /></div>;
}
export const widths = [[0, 'Desktop'], [820, 'Tablet'], [390, 'Phone']];
export function PreviewDialog({ body, onClose, title = 'Preview' }) {
  const [html, set] = useState(''), [w, setW] = useState(0), [error, fail] = useState(null);
  useEffect(() => { api('preview', 'POST', body).then(v => set(v.html), fail); }, []);
  return <Dialog title={title} onClose={onClose} wide><Tabs label="Screen size" items={widths} value={w} onChange={setW} />{error ? <Failed error={error} /> : html ? <Frame html={html} width={w} /> : <Skeleton rows={3} />}</Dialog>;
}
export const move = (list, from, to) => { const l = [...list]; if (to < 0 || to >= l.length) return l; l.splice(to, 0, l.splice(from, 1)[0]); return l; };
export const download = (name, text, type = 'text/csv') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
