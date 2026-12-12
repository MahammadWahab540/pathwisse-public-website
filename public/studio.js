/* Editorial studio. The server decides what is allowed; this only presents it. */
(() => {
  'use strict';
  const __go = url => location.assign(url);
  const C = JSON.parse(document.getElementById('s-config').textContent);
  const root = document.querySelector('[data-view]'), toast = document.querySelector('.s-toast');
  const editor = C.user.role === 'editor' || C.user.role === 'admin';
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null && v !== false) { if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k in n && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v === true ? '' : v); }
    n.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
    return n;
  };
  const say = (message, bad) => { toast.textContent = message; toast.classList.toggle('bad', !!bad); if (bad) toast.scrollIntoView({ block: 'nearest' }); };
  async function api(path, method = 'GET', data) {
    const r = await fetch('/api/resources/' + path, { method, headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined });
    const v = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(v.error || 'Request failed');
    return v;
  }
  const act = fn => async (ev) => { ev?.preventDefault(); const b = ev?.submitter || ev?.currentTarget; if (b?.tagName === 'BUTTON') b.disabled = true; try { await fn(ev); } catch (err) { say(err.message, true); } finally { if (b?.tagName === 'BUTTON') b.disabled = false; } };
  const when = s => s ? new Date(s).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '';
  let n = 0;
  const table = (heads, rows, emptyText) => rows.length ? el('div', { class: 's-scroll', tabindex: '0', role: 'region', 'aria-label': `Table ${++n}: ${heads[0]}` }, el('table', {}, el('thead', {}, el('tr', {}, heads.map(h => el('th', { scope: 'col' }, h || 'Actions')))), el('tbody', {}, rows.map(r => el('tr', {}, r.map(c => el('td', {}, c))))))) : el('p', { class: 'r-empty' }, emptyText);
  const field = (label, control) => { control.id ||= 's-f' + n++; return el('div', { class: 's-field' }, el('label', { for: control.id }, label), control); };
  const input = (value, props = {}) => el('input', { type: 'text', value: value ?? '', ...props });
  const area = (value, rows = 3, props = {}) => { const a = el('textarea', { rows: String(rows), ...props }); a.value = value ?? ''; return a; };
  const select = (value, options, props = {}) => { const s = el('select', props, options.map(([v, t]) => el('option', { value: v }, t))); s.value = value ?? options[0]?.[0] ?? ''; return s; };
  const checks = (legend, chosen, options) => { const boxes = options.map(([v, t]) => { const c = el('input', { type: 'checkbox', value: v }); c.checked = chosen.includes(v); return el('label', { class: 'r-check' }, c, ' ', t); }); const f = el('fieldset', { class: 's-checks' }, el('legend', {}, legend), boxes); f.values = () => [...f.querySelectorAll('input:checked')].map(c => c.value); return f; };
  const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);

  const views = {
    async pieces() {
      const { rows } = await api('studio/pieces');
      const filter = select('', [['', 'All statuses'], ...['draft', 'in_review', 'approved', 'scheduled', 'published', 'archived'].map(s => [s, s.replace('_', ' ')])], { 'aria-label': 'Filter by status' });
      const holder = el('div');
      const draw = () => holder.replaceChildren(table(['Title', 'Section', 'Status', 'Updated'], rows.filter(p => !filter.value || p.status === filter.value).map(p => [el('a', { href: '/resources/studio/edit/' + p.id }, p.title), p.category, el('span', { class: 's-status ' + p.status }, p.status.replace('_', ' ') + (p.status === 'scheduled' ? ' · ' + when(p.publish_at) : '') + (p.status === 'published' && !p.reviewed ? ' · unreviewed' : '')), when(p.updated_at)]), 'No pieces here yet. Write the first one.'));
      filter.addEventListener('change', draw); draw();
      root.replaceChildren(el('div', { class: 's-bar' }, el('a', { class: 'pill green', href: '/resources/studio/edit/new' }, 'New piece'), filter,
        C.user.role === 'admin' ? el('button', { type: 'button', class: 'outline', onclick: act(async () => { const r = await api('studio/import', 'POST', {}); say(r.added ? `Imported ${r.added} starter items as drafts.` : 'Starter content is already there.'); if (r.added) location.reload(); }) }, 'Import starter drafts') : null), holder);
    },

    async edit() {
      const isNew = C.arg === 'new' || !C.arg;
      let p = isNew ? { category: 'articles', format: 'Article', body: '', meta: {}, status: 'draft' } : await api('studio/pieces/' + C.arg);
      const [authors, topics, media] = await Promise.all([editor ? api('studio/authors') : null, editor ? api('studio/topics') : null, api('studio/media')]);
      // Authors without editor rights get the lists from what is already published.
      const authorOptions = authors ? authors.rows.map(a => [a.slug, a.name]) : [['careers-desk', 'Careers Desk'], ['work-desk', 'Work & Technology Desk'], ['research-desk', 'Research Desk'], ['practice-desk', 'Practice Desk']];
      const topicOptions = topics ? topics.rows.map(t => [t.slug, t.title]) : [['ai-and-tasks', 'AI and the shape of jobs'], ['proof-of-skill', 'Proof over certificates'], ['first-job', 'The first job'], ['changing-direction', 'Changing direction']];
      const m = p.meta || {};
      const f = {
        title: input(p.title, { maxlength: '180', required: true }), slug: input(p.slug, { maxlength: '100', required: true }),
        category: select(p.category, C.sections), format: input(p.format, { maxlength: '40', list: 's-formats' }), author_slug: select(p.author_slug, authorOptions),
        dek: area(p.dek, 2, { maxlength: '400' }), body: area(p.body, 22, { class: 's-md', spellcheck: 'true' }),
        question: input(m.question, { maxlength: '180' }), takeaway: area(m.takeaway, 2, { maxlength: '400' }),
        counter: area(m.counter, 3), changeMind: area(m.changeMind, 2), method: area(m.method, 3), produces: area(m.produces, 2), template: area(m.template, 6),
        cover: select(m.cover || '', [['', 'Section artwork'], ...media.rows.map(x => [x.url, x.filename])]), coverAlt: input(m.coverAlt),
        sources: area((m.sources || []).map(s => [s.title, s.publisher, s.year || '', s.url].join(' | ')).join('\n'), 3, { placeholder: 'Title | Publisher | Year | https://…' }),
        tags: input((m.tags || []).join(', ')), seoTitle: input(m.seoTitle, { maxlength: '70' }), seoDescription: area(m.seoDescription, 2, { maxlength: '170' }),
        audience: checks('Career stage', m.audience || [], C.stages), topics: checks('Topics', m.topics || [], topicOptions), careers: checks('Career paths', m.careers || [], C.careers), skills: checks('Skills', m.skills || [], C.skills),
        featured: el('input', { type: 'checkbox', checked: !!p.featured }), illustrative: el('input', { type: 'checkbox', checked: !!m.illustrative })
      };
      f.title.addEventListener('input', () => { if (isNew) f.slug.value = f.title.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80); });
      const insert = (before, after = '', sample = '') => { const a = f.body, s = a.selectionStart, t = a.value.slice(s, a.selectionEnd) || sample; a.setRangeText(before + t + after, s, a.selectionEnd, 'end'); a.focus(); a.dispatchEvent(new Event('input')); };
      const tools = [['Heading', '\n## ', '\n', 'Heading'], ['Bold', '**', '**', 'important'], ['Italic', '*', '*', 'stress'], ['Link', '[', '](https://)', 'link text'], ['List', '\n- ', '\n', 'item'], ['Quote', '\n> ', '\n', 'A line worth stopping on'], ['Cite', '[^', ']', '1'],
        ['Chart', '\n:::chart Title | unit | Source\n', '\n:::\n', 'First | 10\nSecond | 20'], ['Figures', '\n:::figures\n', '\n:::\n', '14% | what it measures'], ['Checklist', '\n:::checklist Steps\n- ', '\n:::\n', 'First step'], ['Q & A', '\n:::qa ', '\n:::\n', 'Question?\nAnswer.'], ['Task sorter', '\n::widget tasks\n'], ['Week planner', '\n::widget pace\n'], ['Comparison', '\n::widget matrix\n']];
      const toolbar = el('div', { class: 's-tools', role: 'toolbar', 'aria-label': 'Formatting and blocks' }, tools.map(([label, a, b, s]) => el('button', { type: 'button', onclick: () => insert(a, b, s) }, label)),
        media.rows.length ? (() => { const pick = select('', [['', 'Insert image…'], ...media.rows.map(x => [x.url, x.filename])], { 'aria-label': 'Insert image' }); pick.addEventListener('change', () => { const x = media.rows.find(y => y.url === pick.value); if (x) insert(`\n![${x.alt.replace(/[\[\]]/g, '')}](${x.url})\n`); pick.value = ''; }); return pick; })() : null);
      const preview = el('div', { class: 's-preview r-prose', tabindex: '0', role: 'region', 'aria-label': 'Live preview' });
      let timer; const refresh = () => { clearTimeout(timer); timer = setTimeout(act(async () => { preview.innerHTML = (await api('studio/preview', 'POST', { body: f.body.value })).html || '<p>Nothing to preview yet.</p>'; }), 400); };
      f.body.addEventListener('input', refresh); refresh();
      let dirty = false;
      const read = () => ({ version: p.version, title: f.title.value, slug: f.slug.value, category: f.category.value, format: f.format.value, author_slug: f.author_slug.value, dek: f.dek.value, body: f.body.value, featured: f.featured.checked,
        meta: { question: f.question.value, takeaway: f.takeaway.value, counter: f.counter.value, changeMind: f.changeMind.value, method: f.method.value, produces: f.produces.value, template: f.template.value, cover: f.cover.value, coverAlt: f.coverAlt.value, seoTitle: f.seoTitle.value, seoDescription: f.seoDescription.value, illustrative: f.illustrative.checked,
          tags: f.tags.value.split(',').map(x => x.trim()).filter(Boolean), audience: f.audience.values(), topics: f.topics.values(), careers: f.careers.values(), skills: f.skills.values(),
          sources: lines(f.sources.value).map(l => { const [title, publisher, year, url] = l.split('|').map(x => x.trim()); return { title, publisher, year: Number(year) || null, url }; }) } });
      const locked = !editor && p.status !== 'draft';
      const save = async () => {
        if (isNew && !p.id) { p = await api('studio/pieces', 'POST', read()); dirty = false; __go('/resources/studio/edit/' + p.id); return; }
        p = await api('studio/pieces/' + p.id, 'PUT', read()); dirty = false; say(`Saved, version ${p.version}.`); await history_();
      };
      const move = (to, label) => el('button', { type: 'button', class: 'outline', onclick: act(async () => {
        if (dirty) await save();
        let publish_at;
        if (to === 'scheduled') { if (!schedule.value) throw Error('Choose the date and time first.'); publish_at = new Date(schedule.value).toISOString(); }
        p = await api(`studio/pieces/${p.id}/transition`, 'POST', { to, publish_at, version: p.version }); state(); await history_(); say(`Now ${to.replace('_', ' ')}.`);
      }) }, label);
      const schedule = el('input', { type: 'datetime-local', 'aria-label': 'Publish at' });
      const flow = el('div', { class: 's-flow' });
      const state = () => {
        const next = { draft: [['in_review', 'Submit for review']], in_review: [['approved', 'Approve'], ['draft', 'Request changes']], approved: [['published', 'Publish now'], ['scheduled', 'Schedule'], ['draft', 'Back to draft']], scheduled: [['published', 'Publish now'], ['draft', 'Unschedule']], published: [['archived', 'Archive'], ['draft', 'Unpublish to draft']], archived: [['draft', 'Reopen as draft']] }[p.status];
        const allowed = editor ? next : next.filter(([to]) => p.status === 'draft' && to === 'in_review');
        flow.replaceChildren(el('p', {}, 'Status: ', el('strong', {}, p.status.replace('_', ' '))), ...(p.id ? [p.status === 'approved' && editor ? schedule : null, ...allowed.map(([to, l]) => move(to, l)), el('a', { class: 'outline', href: '/resources/studio/preview/' + p.id, target: '_blank', rel: 'noopener' }, 'Preview page'), p.status === 'published' ? el('a', { class: 'outline', href: `/resources/${p.category}/${p.slug}` }, 'View live') : null] : [el('span', {}, 'Save once to submit or preview.')]).filter(Boolean));
      };
      const past = el('div');
      const history_ = async () => { if (!p.id) return; const { rows } = await api(`studio/pieces/${p.id}/revisions`); past.replaceChildren(el('h2', {}, 'Revision history'), table(['Version', 'What', 'Who', 'When', 'Restore'], rows.map(r => [String(r.version), r.note, r.editor, when(r.created_at), r.version === p.version ? 'current' : el('button', { type: 'button', class: 'text-link', onclick: act(async () => { if (!confirm(`Restore the text from version ${r.version}? The current text stays in history.`)) return; await api(`studio/pieces/${p.id}/restore`, 'POST', { revision: r.id, version: p.version }); dirty = false; location.reload(); }) }, 'Restore')]), 'No history yet.')); };
      const form = el('form', { class: 's-form', oninput: () => { dirty = true; }, onsubmit: act(save) },
        el('datalist', { id: 's-formats' }, ['Article', 'Explainer', 'Opinion', 'Guide', 'Research summary', 'Playbook', 'Template', 'Story', 'Interview'].map(x => el('option', { value: x }))),
        field('Title', f.title), el('div', { class: 's-two' }, field('Slug', f.slug), field('Section', f.category), field('Format', f.format), field('Author or desk', f.author_slug)),
        field('Standfirst', f.dek), field('Question this answers', f.question), field('Short version', f.takeaway),
        el('div', { class: 's-write' }, el('div', {}, toolbar, field('Body (Markdown)', f.body)), el('div', {}, el('p', { class: 's-label' }, 'Preview'), preview)),
        el('details', {}, el('summary', {}, 'Template fields: opinion, research, playbook'), field('Case against (opinion)', f.counter), field('What would change our mind', f.changeMind), field('Method and limits (research)', f.method), field('What you will produce (playbook)', f.produces), field('Downloadable template (playbook)', f.template)),
        el('details', {}, el('summary', {}, 'Cover, sources and relationships'), field('Cover image', f.cover), field('Cover description', f.coverAlt), field('Sources, one per line', f.sources), field('Tags, comma separated', f.tags), f.audience, f.topics, f.careers, f.skills),
        el('details', {}, el('summary', {}, 'Search engines and placement'), field('SEO title (optional)', f.seoTitle), field('SEO description (optional)', f.seoDescription), el('label', { class: 'r-check' }, f.featured, ' Feature on the homepage'), el('label', { class: 'r-check' }, f.illustrative, ' Illustrative scenario (labelled, not indexed)')),
        el('div', { class: 's-bar s-sticky' }, el('button', { type: 'submit', class: 'pill green', disabled: locked }, isNew ? 'Create draft' : 'Save'), locked ? el('span', {}, 'With the editors. Ask them to send it back to edit.') : null));
      addEventListener('beforeunload', ev => { if (dirty) ev.preventDefault(); });
      state(); root.replaceChildren(flow, form, past); await history_();
    },

    async media() {
      const holder = el('div');
      const draw = async () => { const { rows } = await api('studio/media'); holder.replaceChildren(table(['Image', 'File', 'Description', 'Markdown'], rows.map(m => [el('img', { src: m.url, alt: '', width: '96' }), m.filename, m.alt, el('code', {}, `![${m.alt}](${m.url})`)]), 'No images yet.')); };
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', required: true }), alt = input('', { required: true, maxlength: '200' });
      root.replaceChildren(el('form', { class: 's-form', onsubmit: act(async () => {
        const x = file.files[0]; if (!x) throw Error('Choose an image.'); if (x.size > 1_000_000) throw Error('Images must be 1 MB or smaller.');
        const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(x); });
        await api('studio/media', 'POST', { filename: x.name, alt: alt.value, data }); file.value = ''; alt.value = ''; say('Uploaded.'); await draw();
      }) }, field('Image (PNG, JPEG or WebP, up to 1 MB)', file), field('Describe it for people who cannot see it', alt), el('button', { type: 'submit', class: 'pill green' }, 'Upload')), holder);
      await draw();
    },

    async settings() {
      const { rows } = await api('studio/settings');
      const v = rows.find(r => r.key === 'weekly')?.value || { label: 'This week’s question', question: '', next: '', sides: [{}, {}] };
      const f = { label: input(v.label), question: input(v.question), next: input(v.next), a: input(v.sides[0].label), aa: area(v.sides[0].against), b: input(v.sides[1].label), bb: area(v.sides[1].against) };
      root.replaceChildren(el('form', { class: 's-form', onsubmit: act(async () => { await api('studio/settings', 'PUT', { key: 'weekly', value: { label: f.label.value, question: f.question.value, next: f.next.value, sides: [{ label: f.a.value, against: f.aa.value }, { label: f.b.value, against: f.bb.value }] } }); say('Saved. The homepage shows it now.'); }) },
        field('Label', f.label), field('Question', f.question), field('Slug of the piece to read first', f.next), field('Side one', f.a), field('Argument against side one', f.aa), field('Side two', f.b), field('Argument against side two', f.bb), el('button', { type: 'submit', class: 'pill green' }, 'Save')));
    },

    async analytics() {
      const r = await api('studio/analytics');
      root.replaceChildren(el('p', {}, 'Counts since tracking began. No visitor is identified.'), table(['Piece', 'Reads', 'Finished', 'Saves', 'Shares', 'Downloads', 'Helpful', 'Not helpful'], r.pieces.map(p => [p.title, ...['views', 'completions', 'saves', 'shares', 'downloads', 'useful', 'not_useful'].map(k => String(p[k]))]), 'No pieces yet.'),
        el('h2', {}, 'What readers searched for'), table(['Query', 'Times', 'Results last time'], r.searches.map(s => [s.query, String(s.times), String(s.results)]), 'No searches recorded yet.'));
    },
    async submissions() { const { rows } = await api('studio/submissions'); root.replaceChildren(rows.length ? el('div', {}, rows.map(s => el('details', { class: 's-card' }, el('summary', {}, `${s.name} · ${when(s.created_at)}`), el('p', {}, s.email), ...[['Situation', s.situation], ['Tried', s.tried], ['Did not work', s.failed], ['Advice', s.advice]].map(([h, t]) => t ? el('p', {}, el('strong', {}, h + ': '), t) : null)))) : el('p', { class: 'r-empty' }, 'No submissions yet.')); },
    async feedback() { const { rows } = await api('studio/feedback'); root.replaceChildren(table(['Piece', 'Helped', 'Note', 'When'], rows.map(f => [f.slug, f.useful ? 'Yes' : 'No', f.note, when(f.created_at)]), 'No feedback yet.')); },
    async subscribers() {
      const { rows } = await api('studio/subscribers');
      const csv = () => { const safe = v => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`; const a = el('a', { href: URL.createObjectURL(new Blob([['email,status,confirmed_at', ...rows.filter(r => r.status === 'confirmed').map(r => [r.email, r.status, r.confirmed_at].map(safe).join(','))].join('\n')], { type: 'text/csv' })), download: 'subscribers.csv' }); document.body.append(a); a.click(); a.remove(); };
      root.replaceChildren(el('div', { class: 's-bar' }, el('p', {}, `${rows.filter(r => r.status === 'confirmed').length} confirmed, ${rows.filter(r => r.status === 'pending').length} waiting.`), el('button', { type: 'button', class: 'outline', onclick: csv }, 'Export confirmed (CSV)')), table(['Email', 'Status', 'Since'], rows.map(r => [r.email, r.status, when(r.created_at)]), 'No subscribers yet.'));
    }
  };

  // Simple editable lists share one view.
  const simple = (name, key, fields) => async () => {
    const { rows } = await api('studio/' + name);
    const inputs = {}, form = el('form', { class: 's-form s-card' });
    const fill = row => { for (const [k, , kind] of fields) { const c = inputs[k]; if (kind === 'check') c.checked = !!row[k]; else c.value = kind === 'lines' ? (row[k] || []).join('\n') : row[k] ?? c.dataset.start ?? ''; } inputs[key].readOnly = !!row[key]; };
    for (const [k, label, kind, options] of fields) {
      inputs[k] = kind === 'lines' ? area('', 5) : kind === 'check' ? el('input', { type: 'checkbox' }) : kind === 'select' ? select(options[0][0], options) : input('', { type: kind === 'number' ? 'number' : 'text' });
      if (kind === 'select') inputs[k].dataset.start = options[0][0];
      form.append(kind === 'check' ? el('label', { class: 'r-check' }, inputs[k], ' ', label) : field(label, inputs[k]));
    }
    form.append(el('div', { class: 's-bar' }, el('button', { type: 'submit', class: 'pill green' }, 'Save'), el('button', { type: 'button', class: 'outline', onclick: () => fill({}) }, 'New')));
    form.addEventListener('submit', act(async () => {
      const row = Object.fromEntries(fields.map(([k, , kind]) => [k, kind === 'lines' ? lines(inputs[k].value) : kind === 'check' ? inputs[k].checked : kind === 'number' ? Number(inputs[k].value) || 0 : inputs[k].value]));
      await api('studio/' + name, 'PUT', row); say('Saved.'); await views[name]();
    }));
    root.replaceChildren(table([...fields.slice(0, 2).map(f => f[1]), ''], rows.map(r => [String(r[fields[0][0]] ?? ''), String(r[fields[1][0]] ?? ''), el('span', { class: 's-bar' }, el('button', { type: 'button', class: 'text-link', onclick: () => { fill(r); inputs[fields[1][0]].focus(); } }, 'Edit'), el('button', { type: 'button', class: 'text-link', onclick: act(async () => { if (!confirm(`Delete ${r[key]}?`)) return; await api('studio/' + name, 'DELETE', { key: r[key] }); say('Deleted.'); await views[name](); }) }, 'Delete'))]), 'Nothing yet.'), el('h2', {}, 'Add or edit'), form);
  };
  views.paths = simple('paths', 'slug', [['slug', 'Slug'], ['title', 'Title'], ['line', 'Summary'], ['items', 'Piece slugs, one per line, in order', 'lines'], ['position', 'Order on the page', 'number'], ['published', 'Published', 'check']]);
  views.authors = simple('authors', 'slug', [['slug', 'Slug'], ['name', 'Name'], ['role', 'Role'], ['bio', 'Biography'], ['standard', 'Their rule'], ['kind', 'Type', 'select', [['desk', 'Editorial desk'], ['person', 'Person']]]]);
  views.topics = simple('topics', 'slug', [['slug', 'Slug'], ['title', 'Title'], ['question', 'Reader question']]);
  views.members = simple('members', 'email', [['email', 'Email'], ['role', 'Role', 'select', [['author', 'author'], ['editor', 'editor'], ['admin', 'admin'], ['reader', 'reader']]], ['name', 'Name']]);
  views.redirects = simple('redirects', 'from_path', [['from_path', 'From (starts /resources)'], ['to_path', 'To (starts /resources)']]);

  document.querySelector('[data-signout]').addEventListener('click', async () => { await fetch('/api/resources/session', { method: 'DELETE' }); __go('/resources'); });
  act(views[C.view])();
})();
