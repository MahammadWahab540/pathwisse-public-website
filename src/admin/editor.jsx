import { useEffect, useRef, useState } from 'preact/hooks';
import { Editor, Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { specialKinds, widgetChoices } from '../site/richtext.mjs';
import { safeHref } from '../site/html.mjs';
import { api, Area, Btn, Dialog, Icon, Select, Text, toast } from './lib.jsx';
import { PickImage, upload } from './media.jsx';

/** The writing area. It stores TipTap JSON; src/site/richtext.mjs turns that into the public page. */
const Callout = Node.create({ name: 'callout', group: 'block', content: 'block+', defining: true, parseHTML: () => [{ tag: 'aside.callout' }], renderHTML: ({ HTMLAttributes }) => ['aside', mergeAttributes(HTMLAttributes, { class: 'callout' }), 0] });
const Special = Node.create({
  name: 'special', group: 'block', atom: true, draggable: true,
  addAttributes: () => ({ kind: { default: 'figures' }, title: { default: '' }, lines: { default: '' } }),
  parseHTML: () => [{ tag: 'div[data-special]', getAttrs: d => JSON.parse(d.dataset.special) }],
  renderHTML: ({ node }) => ['div', { 'data-special': JSON.stringify(node.attrs) }],
  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement('div'); let now = node;
      const draw = () => { dom.className = 'special'; dom.replaceChildren(Object.assign(document.createElement('b'), { textContent: specialKinds[now.attrs.kind] || 'Block' }), Object.assign(document.createElement('span'), { textContent: now.attrs.kind === 'widget' ? widgetChoices[now.attrs.title] || 'Choose one' : now.attrs.title || now.attrs.lines.split('\n')[0] || 'Empty' }), Object.assign(document.createElement('button'), { type: 'button', textContent: 'Edit', onclick: () => editor.storage.special.open?.(getPos(), now.attrs) })); };
      draw();
      return { dom, update: n => { if (n.type !== now.type) return false; now = n; draw(); return true; } };
    };
  },
  addStorage: () => ({ open: null }),
});
const help = {
  chart: ['Title', 'One bar per line: name | number. Add “unit: %” and “source: ILO, 2025” on lines of their own.', 'unit: %\nWomen | 4.7\nMen | 2.4'], figures: ['Title (not shown)', 'One figure per line: number | what it means', '1 in 4 | workers in an exposed job'],
  checklist: ['Title', 'One item per line', '- Every retry has a limit'], qa: ['Question', 'The answer', ''], widget: ['', '', ''],
};
function SpecialDialog({ value, onSave, onClose }) {
  const [v, set] = useState(value.attrs), h = help[v.kind];
  return <Dialog title={value.pos === null ? 'Add a block' : 'Edit the block'} onClose={onClose} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="solid" onClick={() => onSave(v)}>{value.pos === null ? 'Add block' : 'Save block'}</Btn></>}><Select label="Type" value={v.kind} options={Object.entries(specialKinds)} onChange={kind => set({ kind, title: kind === 'widget' ? 'tasks' : '', lines: help[kind][2] })} />{v.kind === 'widget' ? <Select label="Exercise" value={v.title} options={Object.entries(widgetChoices)} onChange={title => set({ ...v, title })} /> : <><Text label={h[0]} value={v.title} max={200} onChange={title => set({ ...v, title })} /><Area label="Content" hint={h[1]} rows={7} value={v.lines} max={6000} onChange={lines => set({ ...v, lines })} /></>}</Dialog>;
}
function LinkDialog({ value, links, onSave, onClose }) {
  const [v, set] = useState(value), [bad, setBad] = useState('');
  const save = () => { const s = v.trim(), h = safeHref(/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(s) ? 'https://' + s : s); if (!h) return setBad('Start with / for this site, or https:// for another.'); onSave(h); };
  return <Dialog title="Link" onClose={onClose} foot={<>{value && <Btn onClick={() => onSave(null)}>Remove link</Btn>}<Btn kind="solid" onClick={save}>Save link</Btn></>}><form onSubmit={e => { e.preventDefault(); save(); }}><LinkInput label="Address" value={v} onChange={set} links={links} error={bad} autoFocus /></form></Dialog>;
}
let known;
/** An address box that suggests pages on this site. */
export function LinkInput({ links, ...p }) {
  const [list, set] = useState(known || []);
  useEffect(() => { if (!known) api('links').then(v => { known = v.items; set(known); }, () => {}); }, []);
  return <><Text {...p} list="site-links" maxLength={500} placeholder="/career-paths or https://" spellcheck={false} /><datalist id="site-links">{list.map(l => <option key={l} value={l} />)}</datalist></>;
}
export function RichText({ value, onChange, label = 'Article', simple, tall }) {
  const el = useRef(), ed = useRef(), out = useRef(onChange), [, tick] = useState(0), [box, setBox] = useState(null); out.current = onChange;
  useEffect(() => {
    const files = list => { const pics = [...(list || [])].filter(f => f.type.startsWith('image/')); if (!pics.length) return false; (async () => { for (const f of pics) try { const m = await upload(f); ed.current.chain().focus().setImage({ src: m.url, alt: m.alt, width: m.width, height: m.height }).run(); toast('Picture added. Select it to describe it.'); } catch (e) { toast(e.message, true); } })(); return true; };
    const e = ed.current = new Editor({
      element: el.current, content: value?.content?.length ? value : { type: 'doc', content: [{ type: 'paragraph' }] },
      extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, protocols: ['mailto', 'tel'] } }), Image, Callout, ...(simple ? [] : [Special])],
      editorProps: { attributes: { class: 'prose', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label }, handlePaste: (_, ev) => files(ev.clipboardData?.files), handleDrop: (_, ev, __, moved) => !moved && files(ev.dataTransfer?.files) },
      onUpdate: ({ editor }) => out.current(editor.getJSON()), onTransaction: () => tick(x => x + 1),
    });
    if (e.storage.special) e.storage.special.open = (pos, attrs) => setBox({ kind: 'special', pos, attrs });
    return () => e.destroy();
  }, []);
  const e = ed.current, on = (...a) => !!e?.isActive(...a), run = fn => fn(e.chain().focus()).run();
  const T = ({ t, i, active, act, children, off }) => <button type="button" title={t} aria-label={t} aria-pressed={active} disabled={off} onMouseDown={ev => ev.preventDefault()} onClick={act}>{i ? <Icon name={i} size={18} /> : children}</button>;
  const pic = e?.isActive('image') ? e.getAttributes('image') : null;
  return <div class={tall ? 'rt tall' : 'rt'}><div class="rt-bar" role="toolbar" aria-label={`${label} formatting`}>
    <T t="Heading" active={on('heading', { level: 2 })} act={() => run(c => c.toggleHeading({ level: 2 }))}><b>H2</b></T><T t="Smaller heading" active={on('heading', { level: 3 })} act={() => run(c => c.toggleHeading({ level: 3 }))}><b>H3</b></T><i />
    <T t="Bold" active={on('bold')} act={() => run(c => c.toggleBold())}><b>B</b></T><T t="Italic" active={on('italic')} act={() => run(c => c.toggleItalic())}><em>I</em></T><T t="Link" i="link" active={on('link')} act={() => setBox({ kind: 'link' })} /><i />
    <T t="Bulleted list" active={on('bulletList')} act={() => run(c => c.toggleBulletList())}>•</T><T t="Numbered list" active={on('orderedList')} act={() => run(c => c.toggleOrderedList())}>1.</T><T t="Quote" active={on('blockquote')} act={() => run(c => c.toggleBlockquote())}>“ ”</T><T t="Highlighted note" active={on('callout')} act={() => run(c => c.toggleWrap('callout'))}>Note</T><i />
    <T t="Picture" act={() => setBox({ kind: 'image' })}>Picture</T>{!simple && <><T t="Code" i="code" active={on('codeBlock')} act={() => run(c => c.toggleCodeBlock())} /><T t="Chart, figures, checklist or exercise" i="chart" act={() => setBox({ kind: 'special', pos: null, attrs: { kind: 'figures', title: '', lines: help.figures[2] } })} /></>}<T t="Divider" act={() => run(c => c.setHorizontalRule())}>—</T><i />
    <T t="Undo" off={!e?.can().undo()} act={() => run(c => c.undo())}>↶</T><T t="Redo" off={!e?.can().redo()} act={() => run(c => c.redo())}>↷</T></div>
    {pic && <div class="rt-pic"><Text label="Picture description" value={pic.alt} max={240} onChange={alt => e.commands.updateAttributes('image', { alt })} /><Text label="Caption" optional value={pic.title} max={240} onChange={title => e.commands.updateAttributes('image', { title })} /></div>}
    <div ref={el} class="rt-body" />
    {box?.kind === 'link' && <LinkDialog value={e.getAttributes('link').href || ''} onClose={() => setBox(null)} onSave={h => { setBox(null); if (!h) run(c => c.extendMarkRange('link').unsetLink()); else if (e.state.selection.empty && !e.isActive('link')) run(c => c.insertContent({ type: 'text', text: h, marks: [{ type: 'link', attrs: { href: h } }] })); else run(c => c.extendMarkRange('link').setLink({ href: h })); }} />}
    {box?.kind === 'image' && <PickImage onClose={() => setBox(null)} onPick={m => { setBox(null); run(c => c.setImage(m)); }} />}
    {box?.kind === 'special' && <SpecialDialog value={box} onClose={() => setBox(null)} onSave={attrs => { if (box.pos === null) run(c => c.insertContent({ type: 'special', attrs })); else e.view.dispatch(e.state.tr.setNodeMarkup(box.pos, undefined, attrs)); setBox(null); }} />}</div>;
}
