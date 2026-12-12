/* Progressive enhancement for /resources. Pages read fully without it. */
(() => {
  'use strict';
  const __path = () => location.pathname + location.search;
  const __go = url => location.assign(url);
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem('pw:res:' + k)) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem('pw:res:' + k, JSON.stringify(v)); } catch { /* private mode */ } };
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const press = (buttons, chosen) => buttons.forEach(b => b.setAttribute('aria-pressed', String(b === chosen)));
  const signedIn = document.body.dataset.signedIn === '1';
  async function api(path, method = 'GET', body) {
    const r = await fetch('/api/resources/' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const v = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(v.error || 'That did not go through. Try again.'), { status: r.status });
    return v;
  }
  const track = (type, slug) => api('events', 'POST', { type, slug }).catch(() => {});

  /* The library lives in this browser, and on the account when signed in. */
  let saved = get('saved', []), done = get('done', []);
  const paint = () => {
    $$('[data-save]').forEach(b => { const on = saved.includes(b.dataset.save); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Saved' : 'Save'; });
    $$('[data-saved-count]').forEach(n => { n.textContent = saved.length ? `(${saved.length})` : ''; });
    for (const path of $$('[data-path]')) {
      const items = $$('li[data-slug]', path), read = items.filter(li => done.includes(li.dataset.slug));
      items.forEach(li => li.classList.toggle('done', done.includes(li.dataset.slug)));
      if (read.length) $('[data-progress-path]', path).textContent = `${read.length} of ${items.length} finished`;
    }
    const journey = $('[data-journey]');
    if (journey) {
      const items = $$('.r-journey-list li', journey), read = items.filter(li => done.includes(li.dataset.slug));
      if (!items.length) return;
      items.forEach(li => { const on = done.includes(li.dataset.slug); li.classList.toggle('done', on); $('[data-done]', li).textContent = on ? ' · Finished' : ''; });
      const meter = $('.r-meter', journey), next = items.find(li => !done.includes(li.dataset.slug));
      meter.setAttribute('aria-valuenow', read.length); $('i', meter).style.width = `${read.length / items.length * 100}%`;
      if (read.length) $('[data-journey-status]', journey).textContent = `${read.length} of ${items.length} finished.`;
      const go = $('[data-continue]', journey);
      go.hidden = !next;
      if (next) { go.href = next.dataset.href; go.textContent = read.length ? 'Continue the path' : 'Start the path'; }
      $('[data-complete]', journey).hidden = !!next;
    }
  };
  const merge = v => { saved = v.saved; done = v.completed; put('saved', saved); put('done', done); paint(); renderLibrary(); };
  function setSaved(slug, on) {
    saved = on ? [...new Set([...saved, slug])] : saved.filter(s => s !== slug);
    put('saved', saved); paint(); renderLibrary();
    if (on) track('save', slug);
    if (signedIn) api('library', 'PUT', on ? { save: [slug] } : { remove: [slug] }).then(merge).catch(() => {});
  }

  const dialog = $('[data-save-dialog]');
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-save]');
    if (!b) return;
    const slug = b.dataset.save, on = !saved.includes(slug);
    // First save by a visitor: say where it will be kept before keeping it.
    if (on && !signedIn && !get('deviceOk', false) && dialog?.showModal) {
      $('[data-dialog-signin]', dialog).href = `/resources/sign-in?next=${encodeURIComponent(__path())}&save=${slug}`;
      dialog.dataset.slug = slug; dialog.showModal(); return;
    }
    setSaved(slug, on);
  });
  if (dialog) {
    $('[data-dialog-device]', dialog).addEventListener('click', () => { put('deviceOk', true); setSaved(dialog.dataset.slug, true); dialog.close(); });
    $('[data-dialog-close]', dialog).addEventListener('click', () => dialog.close());
  }

  /* Saved page */
  function renderLibrary() {
    const holder = $('[data-saved-list]'), source = $('#r-index');
    if (!holder || !source) return;
    const index = JSON.parse(source.textContent), by = new Map(index.map(i => [i.s, i]));
    const items = saved.map(s => by.get(s)).filter(Boolean).reverse();
    const card = i => el('li', { className: 'r-row' },
      el('span', { className: 'r-meta', textContent: done.includes(i.s) ? 'Finished' : 'To read' }),
      el('div', {}, el('h3', {}, el('a', { href: i.u, textContent: i.t })), el('p', { className: 'r-meta', textContent: `${i.c} · ${i.m} min read` })),
      el('button', { type: 'button', className: 'outline', textContent: 'Remove', ariaLabel: 'Remove ' + i.t, onclick: () => setSaved(i.s, false) }));
    holder.replaceChildren(items.length ? el('ul', { className: 'r-list' }, ...items.map(card))
      : el('div', { className: 'r-empty' }, el('p', { textContent: 'Nothing saved yet. Use “Save” on any piece and it will wait for you here.' }), el('a', { className: 'outline', href: '/resources', textContent: 'Find something to read' })));
    const topics = new Set(items.flatMap(i => i.k));
    const more = index.filter(i => !saved.includes(i.s) && !done.includes(i.s) && i.k.some(k => topics.has(k))).slice(0, 3);
    const fallback = index.filter(i => !saved.includes(i.s) && !done.includes(i.s)).slice(0, 3);
    $('[data-suggested]').replaceChildren(el('ul', { className: 'r-links' }, ...(more.length ? more : fallback).map(i => el('li', {}, el('a', { className: 'text-link', href: i.u, textContent: i.t })))));
  }

  /* Suggestions and recent searches. The form still submits to the server. */
  for (const form of $$('[data-search]')) {
    const input = form.elements.q, out = $('[data-results]', form);
    let timer, turn = 0;
    const group = (title, links) => [el('p', { textContent: title }), el('ul', {}, ...links.map(([url, text, note]) => el('li', {}, el('a', { href: url, textContent: text }), el('span', { textContent: note || '' }))))];
    const close = () => { out.hidden = true; out.replaceChildren(); turn++; clearTimeout(timer); };
    const show = () => {
      clearTimeout(timer);
      const q = input.value.trim(), mine = ++turn;
      timer = setTimeout(async () => {
        out.hidden = false;
        if (!out.childElementCount) out.replaceChildren(el('div', { className: 'r-skel' }));
        try {
          const v = await api('suggest?q=' + encodeURIComponent(q));
          if (mine !== turn) return;
          const recent = get('searches', []);
          const parts = q
            ? v.results.length ? group(`Closest matches. Press Enter for all.`, v.results.map(r => [r.url, r.title, r.section])) : [el('p', { textContent: 'No close match yet. Press Enter to search the full text.' })]
            : [...(recent.length ? group('Your recent searches', recent.map(r => ['/resources/search?q=' + encodeURIComponent(r), r])) : []), ...group('Questions people start with', v.questions.map(r => [r.url, r.question || r.title, r.section]))];
          out.replaceChildren(...parts);
        } catch { close(); }
      }, q ? 180 : 0);
    };
    input.addEventListener('input', show);
    input.addEventListener('focus', show);
    form.addEventListener('keydown', ev => { if (ev.key === 'Escape') { close(); input.focus(); } });
    document.addEventListener('pointerdown', ev => { if (!form.contains(ev.target)) close(); });
    form.addEventListener('focusout', ev => { if (ev.relatedTarget && !form.contains(ev.relatedTarget)) close(); });
    form.addEventListener('submit', () => { const q = input.value.trim(); if (q) put('searches', [q, ...get('searches', []).filter(x => x !== q)].slice(0, 5)); });
  }
  const recentBox = $('[data-recent]');
  if (recentBox && get('searches', []).length) {
    recentBox.hidden = false;
    recentBox.append(el('h2', { textContent: 'Recent searches' }), el('p', { className: 'r-actions' }, ...get('searches', []).map(q => el('a', { className: 'outline', href: '/resources/search?q=' + encodeURIComponent(q), textContent: q })), el('button', { type: 'button', className: 'text-link', textContent: 'Clear', onclick: () => { put('searches', []); recentBox.hidden = true; } })));
  }

  /* Task exercise: one question at a time, then a plain summary. */
  for (const w of $$('[data-tasks]')) {
    const roles = JSON.parse(w.dataset.tasks), select = $('[data-role]', w), box = $('[data-quiz]', w);
    const kinds = [['draft', 'A tool will do the first version'], ['together', 'A tool will help, and I’ll check it'], ['own', 'A person will still do this']];
    let answers = [];
    const button = (text, className, onclick) => el('button', { type: 'button', className, textContent: text, onclick });
    const draw = focus => {
      const tasks = roles[select.value], i = answers.length;
      if (i < tasks.length) {
        const bar = el('progress', { max: tasks.length, value: i });
        bar.setAttribute('aria-label', 'Questions answered');
        const q = el('p', { className: 'r-q', tabIndex: -1, textContent: tasks[i] });
        box.replaceChildren(el('p', { className: 'r-step', textContent: `Task ${i + 1} of ${tasks.length}. In a few years, who does this?` }), bar, q,
          el('div', { className: 'r-answers' }, ...kinds.map(([k, label]) => button(label, '', () => { answers.push(k); draw(true); }))),
          ...(i ? [button('Back', 'text-link', () => { answers.pop(); draw(true); })] : []));
        if (focus) q.focus();
        return;
      }
      const of = k => tasks.filter((t, n) => answers[n] === k);
      const next = of('own').length >= tasks.length / 2 ? 'Most of this job rests on judgement. Pick one of those tasks and write down how you decide it.'
        : of('draft').length >= tasks.length / 2 ? 'Much of this could start as a draft. Practise checking that draft well.'
          : 'It is a mixed job. Choose the task where a mistake would cost most, and get good at checking it.';
      const head = el('p', { className: 'r-q', tabIndex: -1, textContent: next });
      box.replaceChildren(el('p', { className: 'r-step', textContent: 'Your answers' }), head,
        el('dl', {}, ...kinds.filter(([k]) => of(k).length).flatMap(([k, label]) => [el('dt', { textContent: label }), el('dd', { textContent: of(k).join(', ') })])),
        button('Start again', 'outline', () => { answers = []; draw(true); }));
      if (focus) head.focus();
    };
    select.addEventListener('change', () => { answers = []; draw(); });
    draw();
  }

  /* Jobs created and displaced */
  for (const w of $$('[data-churn]')) {
    const text = {
      today: '100 squares: every job that exists today.',
      displaced: '8 of today’s 100 are expected to be displaced by 2030.',
      created: '14 new jobs are expected per 100 existing today.',
      both: '8 displaced (hollow) and 14 created (amber). The report puts net growth at 7%; the rounded figures differ by one.'
    };
    const buttons = $$('button[data-view]', w);
    buttons.forEach(b => b.addEventListener('click', () => { press(buttons, b); $('.r-dots', w).dataset.view = b.dataset.view; $('[data-readout]', w).textContent = text[b.dataset.view]; }));
  }

  /* Weighted comparison, including which single weight would flip it */
  for (const w of $$('[data-matrix]')) {
    const inputs = $$('input[data-k]', w), names = $$('input[data-name]', w), out = $('[data-readout]', w);
    const factors = $$('.r-factor', w).map(f => f.textContent);
    const update = () => {
      const v = inputs.map(i => Math.min(Number(i.max), Math.max(Number(i.min), Number(i.value) || 0)));
      const rows = factors.map((_, i) => v.slice(i * 3, i * 3 + 3));
      const diff = rows.reduce((s, [wt, a, b]) => s + wt * (a - b), 0);
      const A = names[0].value || 'Path A', B = names[1].value || 'Path B';
      if (!diff) { out.textContent = 'A tie on these weights. Try one small task from each.'; return; }
      const lead = diff > 0 ? A : B;
      let flip = null;
      rows.forEach(([wt, a, b], i) => {
        for (let next = 0; next <= 5; next++) {
          const d = diff + (next - wt) * (a - b);
          if (next !== wt && Math.sign(d) !== Math.sign(diff) && (!flip || Math.abs(next - wt) < flip.step)) flip = { step: Math.abs(next - wt), next, i, tie: d === 0 };
        }
      });
      out.textContent = `${lead} leads by ${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'point' : 'points'}. ` + (flip ? `Set “${factors[flip.i]}” to ${flip.next} and it ${flip.tie ? 'becomes a tie' : 'flips'}.` : 'No single weight change reverses it.');
    };
    [...inputs, ...names].forEach(i => i.addEventListener('input', update)); update();
  }

  for (const w of $$('[data-weekplan]')) {
    const range = $('input', w);
    range.addEventListener('input', () => {
      const n = Number(range.value), m = n * 45;
      $('[data-n]', w).textContent = n;
      $('[data-readout]', w).textContent = `About ${Math.floor(m / 60) ? Math.floor(m / 60) + ' h ' : ''}${m % 60 ? m % 60 + ' min ' : ''}a week, and ${n} small ${n === 1 ? 'output' : 'outputs'}. Over four weeks, ${n * 4} things you can look back on.`;
    });
  }

  /* Topic tabs with arrow keys */
  for (const t of $$('[data-tabs]')) {
    const tabs = $$('[role=tab]', t), panels = $$('[role=tabpanel]', t);
    const show = (tab, focus) => {
      tabs.forEach(x => { x.setAttribute('aria-selected', String(x === tab)); x.tabIndex = x === tab ? 0 : -1; });
      panels.forEach(p => { p.hidden = p.id !== tab.getAttribute('aria-controls'); });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => show(tab));
      tab.addEventListener('keydown', ev => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
        const to = ev.key === 'Home' ? tabs[0] : ev.key === 'End' ? tabs.at(-1) : step ? tabs[(i + step + tabs.length) % tabs.length] : null;
        if (to) { ev.preventDefault(); show(to, true); }
      });
    });
    show(tabs[0]);
  }

  /* The guide remembers where you are and puts matching questions first. */
  const questions = $('.r-questions'), preview = $('[data-preview]');
  const order = stage => {
    if (!questions || !stage) return;
    const fits = li => li.dataset.audience.split(' ').includes(stage);
    questions.append(...$$('li', questions).sort((x, y) => fits(y) - fits(x)));
  };
  const starts = $$('[data-guide] details');
  starts.forEach(d => d.addEventListener('toggle', () => {
    if (!d.open) return;
    starts.forEach(x => { if (x !== d) x.open = false; });
    put('lens', d.dataset.stage); order(d.dataset.stage);
  }));
  const mine = starts.find(d => d.dataset.stage === get('lens', ''));
  if (mine) mine.open = true;
  if (questions) {
    const items = $$('li', questions);
    const show = a => {
      $('img', preview).src = a.dataset.art; $('[data-ptake]', preview).textContent = a.dataset.take; $('[data-plabel]', preview).textContent = a.dataset.label;
      items.forEach(li => li.classList.toggle('on', li.contains(a)));
    };
    $$('a', questions).forEach(a => { a.addEventListener('mouseenter', () => show(a)); a.addEventListener('focus', () => show(a)); });
  }
  const surprise = $('[data-surprise]');
  if (surprise) {
    surprise.hidden = false;
    surprise.addEventListener('click', () => {
      const all = surprise.dataset.links.split(' ');
      const unread = all.filter(u => !done.includes(u.split('/').pop()));
      const pool = unread.length ? unread : all;
      __go(pool[Math.floor(Math.random() * pool.length)]);
    });
  }

  for (const w of $$('[data-weekly]')) {
    const buttons = $$('[data-side]', w);
    buttons.forEach(b => b.addEventListener('click', () => { press(buttons, b); $('[data-reply]', w).textContent = b.dataset.against; }));
  }

  /* Charts: bars, largest first, or a table */
  for (const chart of $$('[data-chart]')) {
    const buttons = $$('[data-chart-view]', chart), list = $('.r-bars', chart), table = $('table', chart), items = $$('li', list);
    buttons.forEach(b => b.addEventListener('click', () => {
      press(buttons, b);
      const view = b.dataset.chartView;
      list.hidden = view === 'table'; table.hidden = view !== 'table';
      list.append(...[...items].sort((x, y) => view === 'sorted' ? y.dataset.v - x.dataset.v : x.dataset.i - y.dataset.i));
    }));
  }

  /* Checklists remember their ticks */
  for (const set of $$('[data-steps]')) {
    const key = 'steps:' + __path() + ':' + set.dataset.steps, boxes = $$('input', set), ticks = get(key, []);
    const report = () => { const n = boxes.filter(b => b.checked).length; $('[data-steps-status]', set).textContent = n ? `${n} of ${boxes.length} done. Kept in this browser.` : ''; };
    boxes.forEach((b, i) => { b.checked = ticks.includes(i); b.addEventListener('change', () => { put(key, boxes.flatMap((x, j) => x.checked ? [j] : [])); report(); }); });
    report();
  }

  /* Reading progress, contents, and what counts as finished */
  const article = $('[data-article]'), bar = $('[data-readbar]');
  if (article) {
    const slug = article.dataset.article, prose = $('.r-prose', article), links = $$('.r-toc a', article), heads = $$('.r-prose h2[id], .r-prose h3[id]', article);
    const toc = $('.r-toc', article);
    if (toc && matchMedia('(max-width:960px)').matches) toc.open = false;
    if (!get('viewed', []).includes(slug)) { put('viewed', [...get('viewed', []), slug].slice(-200)); track('view', slug); }
    put('last', { slug, url: __path(), title: $('h1', article).textContent });
    const end = $('.r-sources', article) || $('.r-leads, .r-do', article) || $('.r-author', article);
    let queued = false;
    const update = () => {
      queued = false;
      const r = prose.getBoundingClientRect(), stop = end.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (innerHeight * .8 - r.top) / Math.max(1, stop - r.top)));
      bar.style.transform = `scaleX(${p})`;
      const current = heads.filter(h => h.getBoundingClientRect().top < innerHeight * .35).at(-1);
      links.forEach(a => a.toggleAttribute('aria-current', !!current && a.hash === '#' + current.id));
      // Finished means the reader scrolled and reached the end of the text, not merely opened a short page.
      if (p >= 1 && scrollY > 0 && !done.includes(slug)) {
        done = [...done, slug]; put('done', done); paint(); track('complete', slug);
        if (signedIn) api('library', 'PUT', { complete: [slug] }).catch(() => {});
      }
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
  const resume = $('[data-resume]'), last = get('last', null);
  if (resume && last && !done.includes(last.slug)) {
    resume.hidden = false;
    resume.append(el('p', {}, el('span', { textContent: 'Where you left off ' }), el('a', { href: last.url, textContent: last.title })));
  }

  $$('[data-copy]').forEach(copy => copy.addEventListener('click', async () => {
    const status = $('[data-copy-status]');
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: copy.dataset.title, url: copy.dataset.copy }); return; }
      await navigator.clipboard.writeText(copy.dataset.copy); status.textContent = 'Link copied';
    } catch (err) { if (err.name !== 'AbortError') status.textContent = copy.dataset.copy; }
  }));
  $$('[data-share]').forEach(b => b.addEventListener('click', () => track('share', b.dataset.share)));
  $$('[data-print]').forEach(b => b.addEventListener('click', () => print()));

  const fb = $('[data-feedback]');
  if (fb) {
    const buttons = $$('[data-useful]', fb), note = $('[data-note]', fb), status = $('[data-feedback-status]', fb);
    let useful = null;
    const send = async text => {
      try { await api('feedback', 'POST', { slug: fb.dataset.feedback, useful, note: text }); status.textContent = text ? 'Thank you. The editors will read it.' : 'Thank you. Noted.'; }
      catch (err) { status.textContent = err.status === 503 ? 'Feedback isn’t open yet, so this was not saved.' : err.message; }
    };
    buttons.forEach(b => b.addEventListener('click', () => { press(buttons, b); useful = b.dataset.useful === 'true'; note.hidden = false; send(''); }));
    $('[data-send]', fb).addEventListener('click', () => { const t = $('textarea', note).value.trim(); if (t) { send(t); note.hidden = true; } });
  }

  /* Forms */
  const submit = (form, status, fn) => form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const buttons = $$('button[type=submit]', form);
    buttons.forEach(b => { b.disabled = true; }); status.textContent = 'Working…';
    try { await fn(ev); } catch (err) { status.textContent = err.message; } finally { buttons.forEach(b => { b.disabled = false; }); }
  });
  $$('[data-newsletter]').forEach(form => {
    const status = $('[data-news-status]', form);
    submit(form, status, async () => {
      await api('newsletter', 'POST', { email: form.elements.email.value, consent: form.elements.consent.checked });
      form.reset(); status.textContent = 'Check your inbox and confirm. Nothing is sent until you do.';
    });
  });
  $$('[data-token]').forEach(form => {
    const status = $('[data-form-status]', form), kind = form.dataset.token;
    submit(form, status, async () => {
      await api('newsletter/' + kind, 'POST', { token: form.elements.token.value });
      $('button', form).hidden = true; status.textContent = kind === 'confirm' ? 'Confirmed. The next letter comes to you.' : 'Unsubscribed. You will not receive it again.';
    });
  });
  const story = $('[data-story]');
  if (story) submit(story, $('[data-form-status]', story), async () => {
    const d = Object.fromEntries(new FormData(story));
    await api('stories', 'POST', { ...d, consent: story.elements.consent.checked });
    story.reset(); $('[data-form-status]', story).textContent = 'Received. An editor will write to you before anything is used.';
  });
  const signin = $('[data-signin]');
  if (signin) submit(signin, $('[data-form-status]', signin), async ev => {
    const v = await api('session', 'POST', { email: signin.elements.email.value, password: signin.elements.password.value, create: ev.submitter?.name === 'create' });
    if (v.pending) { $('[data-form-status]', signin).textContent = 'Check your email to confirm the account, then sign in.'; return; }
    const slug = signin.dataset.saveSlug;
    await api('library', 'PUT', { save: [...new Set([...saved, ...(slug ? [slug] : [])])].slice(-200), complete: done.slice(-200) }).then(merge).catch(() => {});
    __go(signin.dataset.next);
  });
  $$('[data-signout]').forEach(b => b.addEventListener('click', async () => {
    await api('session', 'DELETE').catch(() => {});
    // The account's library should not stay behind on a shared computer.
    put('saved', []); put('done', []); __go('/resources');
  }));

  paint(); renderLibrary();
  if (signedIn) api('library').then(merge).catch(() => {});
})();
