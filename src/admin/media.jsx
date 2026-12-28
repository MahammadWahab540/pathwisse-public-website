import { useState, useRef } from 'preact/hooks';
import { api, useLoad, Btn, Dialog, Empty, Failed, Head, Icon, Pager, Search, Skeleton, Text, ask, toast, useAct, date, Field } from './lib.jsx';
import { imageNames } from '../site/schema.mjs';

/** Shrinks a photo in the browser before it is sent, so visitors never download a camera-sized file. */
async function shrink(file, max, quality) {
  const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('This browser could not read the picture.')), 'image/webp', quality));
}
export async function upload(file, alt = '') {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw Error(`“${file.name}” is not a JPEG, PNG, WebP or GIF picture.`);
  const gif = file.type === 'image/gif', big = gif ? file : await shrink(file, 2000, .84);
  if (big.size > 4 * 1024 * 1024) throw Error(`“${file.name}” is over 4 MB. Choose a smaller one.`);
  const m = await api('media', 'POST', big, { 'X-Name': encodeURIComponent(file.name), 'X-Alt': encodeURIComponent(alt) });
  if (!gif && m.width > 700) await api(`media/${m.id}/small`, 'PUT', await shrink(file, 640, .8)).catch(() => {});
  return m;
}
function Drop({ onDone }) {
  const [busy, set] = useState(''), [over, setOver] = useState(false), input = useRef();
  const send = async files => { const list = [...files], done = []; for (const [i, f] of list.entries()) { set(`Uploading ${i + 1} of ${list.length}…`); try { done.push(await upload(f)); } catch (e) { toast(e.message, true); } } set(''); if (done.length) onDone(done); };
  return <div class={over ? 'dropzone over' : 'dropzone'} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }}><input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={e => { send(e.currentTarget.files); e.currentTarget.value = ''; }} /><Btn kind="solid" busy={!!busy} onClick={() => input.current.click()}>{busy || 'Upload pictures'}</Btn><span class="hint">Or drop them here. JPEG, PNG, WebP or GIF.</span></div>;
}
const size = n => n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`;
function Library({ onPick, picked }) {
  const [q, setQ] = useState(''), [page, setPage] = useState(1), { data, error, reload } = useLoad(`media?page=${page}&q=${encodeURIComponent(q)}`);
  return <><div class="bar"><Drop onDone={l => { setPage(1); setQ(''); reload(); onPick(l[0]); }} /><Search label="Search pictures" value={q} onChange={v => { setQ(v); setPage(1); }} /></div>{error ? <Failed error={error} retry={reload} /> : !data ? <Skeleton rows={3} /> : !data.items.length ? <Empty title={q ? 'No picture matches' : 'No pictures yet'}>{q ? 'Try another word.' : 'Upload the first one above. It will be ready to use in articles, pages and newsletters.'}</Empty> : <ul class="grid">{data.items.map(m => <li key={m.id}><button type="button" aria-pressed={picked === m.id} onClick={() => onPick(m)}><img src={m.url + '?w=640'} alt="" loading="lazy" /><span>{m.name}</span>{!m.alt && <em>No description</em>}</button></li>)}</ul>}{data && <Pager {...data} onPage={setPage} />}</>;
}
export function MediaPage() {
  const [m, set] = useState(null), [key, bump] = useState(0), [busy, act] = useAct();
  return <><Head title="Media" lead="Every picture the website can use." /><Library key={key} onPick={set} picked={m?.id} />{m && <Dialog title={m.name} onClose={() => set(null)} foot={<><Btn kind="bad" busy={busy === 'del'} onClick={async () => { if (await ask({ title: 'Delete this picture?', text: 'It is removed for good.', yes: 'Delete picture', danger: true }) && await act('del', () => api('media/' + m.id, 'DELETE'), 'Picture deleted.')) { set(null); bump(key + 1); } }}>Delete</Btn><Btn kind="solid" busy={busy === 'save'} onClick={async () => { if (await act('save', () => api('media/' + m.id, 'PUT', { alt: m.alt }), 'Saved.')) { set(null); bump(key + 1); } }}>Save description</Btn></>}><img class="big" src={m.url} alt={m.alt} /><p class="hint">{m.width} × {m.height}, {size(m.size)}, added {date(m.createdAt)}{m.by ? ` by ${m.by}` : ''}</p><Text label="Description" value={m.alt} max={240} hint="Say what the picture shows. Screen readers speak it, and it fills in when you use the picture." onChange={alt => set({ ...m, alt })} /><Text label="Address" value={location.origin + m.url} onChange={() => {}} readOnly onFocus={e => e.currentTarget.select()} /></Dialog>}</>;
}
export function PickImage({ onPick, onClose, stock }) {
  return <Dialog title="Choose a picture" onClose={onClose} wide>{stock && <><h3>Website scenes</h3><ul class="grid scenes">{imageNames.map(n => <li key={n}><button type="button" onClick={() => onPick({ src: n, alt: '' })}><img src={`/images/${n}-800.webp`} alt="" loading="lazy" /><span>{{ hero: 'Valley', amber: 'Autumn', night: 'Night path', path1: 'River bend', path2: 'Path from above', band: 'Hills', wide: 'Mountains' }[n]}</span></button></li>)}</ul><h3>Your library</h3></>}<Library onPick={m => onPick({ src: m.url, alt: m.alt, width: m.width, height: m.height })} /></Dialog>;
}
export function ImageField({ label, value, onChange, stock, hint, plain }) {
  const [open, set] = useState(false), src = value?.src ? imageNames.includes(value.src) ? `/images/${value.src}-800.webp` : value.src : '';
  return <div class="field"><span class="lab">{label}</span>{src ? <div class="pic"><img src={src} alt="" /><div class="actions"><Btn onClick={() => set(true)}>Replace</Btn><Btn onClick={() => onChange(null)}>Remove</Btn></div></div> : <button type="button" class="pic-add" onClick={() => set(true)}><Icon name="document" />Choose a picture</button>}{value?.src && !plain && <Text label="Description" value={value.alt} max={240} hint={stock && imageNames.includes(value.src) ? 'Leave empty when the picture is only decoration.' : 'For people who cannot see it.'} onChange={alt => onChange({ ...value, alt })} />}{hint && <p class="hint">{hint}</p>}{open && <PickImage stock={stock} onClose={() => set(false)} onPick={v => { onChange(v); set(false); }} />}</div>;
}
