/* Pathwisse public site behaviour. Every feature is optional: pages read and link without it. */
(() => {
  'use strict';
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const root = document.documentElement; root.classList.add('js');
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem('pw:public:' + k)) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem('pw:public:' + k, JSON.stringify(v)); return true; } catch { return false; } };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Header ---- */
  const menus = $$('[data-menu]'), hover = matchMedia('(hover: hover) and (pointer: fine)');
  const setMenu = (m, on) => { const b = $('button', m); b.setAttribute('aria-expanded', String(on)); $('.drop', m).hidden = !on; };
  const closeMenus = except => menus.forEach(m => m !== except && setMenu(m, false));
  menus.forEach((m, i) => {
    const b = $('button', m), drop = $('.drop', m); let timer, opened = 0;
    b.addEventListener('click', () => { const on = drop.hidden; if (!on && Date.now() - opened < 350) return; closeMenus(m); setMenu(m, on); });
    m.addEventListener('pointerenter', () => { if (!hover.matches) return; clearTimeout(timer); closeMenus(m); if (drop.hidden) opened = Date.now(); setMenu(m, true); });
    m.addEventListener('pointerleave', () => { if (hover.matches) timer = setTimeout(() => setMenu(m, false), 160); });
    m.addEventListener('focusout', e => { if (!m.contains(e.relatedTarget)) setMenu(m, false); });
    m.addEventListener('keydown', e => {
      const links = $$('a', drop), at = links.indexOf(document.activeElement);
      if (e.key === 'Escape' && !drop.hidden) { setMenu(m, false); b.focus(); e.stopPropagation(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (drop.hidden) { closeMenus(m); setMenu(m, true); } links[(at + 1) % links.length].focus(); }
      else if (e.key === 'ArrowUp' && at >= 0) { e.preventDefault(); (at ? links[at - 1] : b).focus(); }
      else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && document.activeElement === b) $('button', menus[(i + (e.key === 'ArrowRight' ? 1 : menus.length - 1)) % menus.length]).focus();
    });
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('[data-menu]')) closeMenus(); });
  const burger = $('.burger'), mobile = $('#mobile-menu');
  if (burger) {
    const set = on => { mobile.hidden = !on; burger.setAttribute('aria-expanded', String(on)); burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); document.body.style.overflow = on ? 'hidden' : ''; };
    burger.addEventListener('click', () => set(mobile.hidden));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mobile.hidden) { set(false); burger.focus(); } });
    matchMedia('(min-width:1240px)').addEventListener('change', e => e.matches && set(false));
    document.addEventListener('click', e => { if (!mobile.hidden && !e.target.closest('[data-head]')) set(false); });
  }
  const foots = $$('[data-foot]'), narrow = matchMedia('(max-width:860px)');
  const fold = () => foots.forEach(d => { d.open = !narrow.matches; }); if (foots.length) { fold(); narrow.addEventListener('change', fold); }
  const banner = $('[data-banner]');
  if (banner) { if (get('banner', '') === banner.dataset.banner) banner.remove(); else $('button', banner).addEventListener('click', () => { put('banner', banner.dataset.banner); banner.remove(); }); }

  /* ---- Motion: soft reveals, journey line, colour that follows the pointer ---- */
  if ('IntersectionObserver' in window) {
    const targets = $$('.jpath');
    if (!still) for (const el of $$('.feat, .s-head, .cards > li, .pillars > li, .irow > li, .posts > article, .post-lead')) if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal'); targets.push(el); }
    const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); x.target.classList.add('in'); if (x.target.classList.contains('reveal')) setTimeout(() => x.target.classList.remove('reveal', 'in'), 750); } }), { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(t => io.observe(t));
  } else $$('.jpath').forEach(x => x.classList.add('in'));
  if (!still && hover.matches) $$('.g-w').forEach(el => el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px'); }, { passive: true }));

  /* ---- Tabs and selector ---- */
  for (const box of $$('[data-tabs]')) {
    const tabs = $$('[role=tab]', box);
    const show = (t, focus) => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); if (focus) { t.focus(); t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
    tabs.forEach((t, i) => { t.addEventListener('click', () => show(t)); t.addEventListener('keydown', e => { const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); show(tabs[(n + tabs.length) % tabs.length], true); } }); });
  }
  for (const box of $$('[data-selector]')) box.addEventListener('change', e => $$('[data-out]', box).forEach(o => { o.hidden = o.dataset.out !== e.target.value; }));

  /* ---- Forms ---- */
  const say = (el, text, tone = '') => { if (el) { el.textContent = text; el.className = 'form-status ' + tone; } };
  const words = { 'c-topic': 'Choose what your message is about.', 'c-name': 'Enter your name.', 'c-email': 'Enter an email we can reply to.', 'c-message': 'Write at least 10 characters.', 'c-consent': 'Tick this so we can reply.', 'd-name': 'Enter your name.', 'd-email': 'Enter an email we can reply to.', 'd-org': 'Enter the name of your organisation.', 'd-consent': 'Tick this so we can contact you.' };
  const validate = form => {
    let first = null;
    for (const f of $$('input,select,textarea', form)) {
      const out = document.getElementById(f.id + '-e') || $(`[data-error-for="${f.id}"]`, form); if (!f.id || !out) continue;
      const ok = f.checkValidity() && (f.type === 'checkbox' || !f.required || f.value.trim()) && (f.id !== 'c-message' || f.value.trim().length >= 10);
      out.textContent = ok ? '' : words[f.id] || 'Check this field.'; f.setAttribute('aria-invalid', String(!ok));
      const refs = new Set((f.getAttribute('aria-describedby') || '').split(' ').filter(Boolean)); refs[ok ? 'delete' : 'add'](out.id); refs.size ? f.setAttribute('aria-describedby', [...refs].join(' ')) : f.removeAttribute('aria-describedby');
      if (!ok && !first) first = f;
    }
    first?.focus(); return !first;
  };
  const live = form => form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) { e.target.setAttribute('aria-invalid', 'false'); const o = document.getElementById(e.target.id + '-e'); if (o) o.textContent = ''; } });
  const send = async (url, body) => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const data = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(data.message || ''), { status: r.status, data }); return data; };
  const busy = (b, on, text) => { if (on) { b.dataset.label = b.innerHTML; b.textContent = text; } else if (b.dataset.label) { b.innerHTML = b.dataset.label; } b.disabled = on; b.setAttribute('aria-busy', String(on)); };
  const failure = (e, what) => !e.status ? `You seem to be offline. ${what} is still here.` : e.status === 503 ? `We can’t receive this here yet. ${what} is still in the form, so copy it before you leave.` : e.status === 429 ? 'Too many tries just now. Wait a minute and try again.' : e.message || 'That did not send. Check the details and try again.';

  for (const form of $$('[data-newsletter]')) {
    const out = $('[data-status]', form), email = form.elements.email, consent = form.elements.consent;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!email.checkValidity()) { email.setAttribute('aria-invalid', 'true'); say(out, 'Enter a full email address, such as you@example.com.', 'bad'); return email.focus(); }
      email.setAttribute('aria-invalid', 'false');
      if (!consent.checked) { say(out, 'Tick the box so we can email you.', 'bad'); return consent.focus(); }
      const b = $('[type=submit]', form); busy(b, true, 'Sending…'); say(out, '');
      try { await send('/api/resources/newsletter', { email: email.value.trim(), consent: true, website: form.elements.website.value, source: location.pathname }); form.reset(); say(out, 'Check your inbox. Press the button in our email to confirm.', 'ok'); }
      catch (x) { say(out, x.status === 503 ? 'The letter is not open for sign-ups yet. Nothing was saved.' : failure(x, 'Your address'), 'bad'); }
      busy(b, false);
    });
  }
  const contact = $('form[data-contact]');
  if (contact) {
    const f = contact.elements, card = contact.parentElement, done = $('[data-done]', card), out = $('[data-status]', contact), topic = (new URLSearchParams(location.search).get('topic') || '').toLowerCase();
    if (topic) { const o = [...f.topic.options].find(x => x.value.toLowerCase() === topic); if (o) f.topic.value = o.value; }
    f.message.value = get('inquiry-draft', ''); f.message.addEventListener('input', () => put('inquiry-draft', f.message.value)); live(contact);
    contact.addEventListener('submit', async e => {
      e.preventDefault(); if (!validate(contact)) return say(out, 'Check the fields marked in red.', 'bad');
      const b = $('[type=submit]', contact); busy(b, true, 'Sending…'); say(out, '');
      try { await send('/api/public/inquiries', { name: f.name.value.trim(), organisation: f.organisation.value.trim(), email: f.email.value.trim(), topic: f.topic.value, message: f.message.value.trim(), consent: true, website: f.website.value }); $('[data-to]', done).textContent = f.email.value.trim(); contact.reset(); put('inquiry-draft', ''); contact.hidden = true; done.hidden = false; done.focus(); }
      catch (x) { say(out, failure(x, 'Your message'), 'bad'); }
      busy(b, false);
    });
    $('[data-again]', done).addEventListener('click', () => { done.hidden = true; contact.hidden = false; f.message.focus(); });
  }

  /* Demo booking: details, then a date and time. Times are offered in India working hours and shown in the visitor's zone. */
  const demo = $('[data-demo]');
  if (demo) {
    const form = $('form', demo), step1 = $('[data-step="1"]', demo), step2 = $('[data-step="2"]', demo), steps = $$('.steps li', demo), cal = $('[data-cal]', demo), slots = $('[data-slots]', demo), title = $('[data-slot-title]', demo), book = $('[data-book]', demo), out = $('[data-status]', step1), zone = $('#d-zone');
    let zoneName = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata', month = null, day = null, slot = null, free = null;
    const go = n => { form.hidden = n !== 0; step1.hidden = n !== 1; step2.hidden = n !== 2; steps.forEach((s, i) => { s.toggleAttribute('aria-current', i === n); if (i === n) s.setAttribute('aria-current', 'step'); s.classList.toggle('past', i < n); }); demo.scrollIntoView({ block: 'nearest' }); };
    const zones = [...new Set([zoneName, 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney'])];
    zones.forEach(z => zone.add(new Option(z.replace(/_/g, ' ').replace('/', ', '), z)));
    const time = (iso, o) => new Intl.DateTimeFormat('en-GB', { timeZone: zoneName, ...o }).format(new Date(iso));
    const key = iso => new Intl.DateTimeFormat('en-CA', { timeZone: zoneName }).format(new Date(iso));
    const load = async () => {
      cal.innerHTML = '<p class="hint">Loading open times…</p>';
      try { const r = await fetch('/api/public/demo-slots'); if (!r.ok) throw 0; free = (await r.json()).slots; draw(); }
      catch { cal.innerHTML = ''; const p = document.createElement('p'); p.className = 'notice'; p.textContent = 'We could not load the open times. Go back and try again, or write to us from the contact page.'; cal.append(p); }
    };
    const days = () => { const m = new Map(); for (const s of free) { const k = key(s); m.set(k, [...(m.get(k) || []), s]); } return m; };
    const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
    const chev = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const draw = () => {
      const map = days(), keys = [...map.keys()].sort(); if (!keys.length) { cal.replaceChildren(el('p', { className: 'notice', textContent: 'Every time is taken for now. Write to us and we will find one.' })); return; }
      month ??= keys[0].slice(0, 7); const [y, m] = month.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = (first.getUTCDay() + 6) % 7;
      const nav = (cls, label, d) => { const t = new Date(Date.UTC(y, m - 1 + d, 1)).toISOString().slice(0, 7), b = el('button', { type: 'button', className: cls, innerHTML: chev, disabled: !keys.some(k => k.startsWith(t)) }); b.setAttribute('aria-label', label); b.onclick = () => { month = t; draw(); $('.' + cls, cal)?.focus(); }; return b; };
      const name = el('span', { textContent: first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) }); name.setAttribute('aria-live', 'polite');
      const table = el('table'), body = el('tbody'); table.append(el('thead', {}, el('tr', {}, ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => el('th', { scope: 'col', textContent: d })))), body);
      let row = el('tr'); for (let i = 0; i < lead; i++) row.append(el('td'));
      for (let d = 1; d <= last; d++) { const k = `${month}-${String(d).padStart(2, '0')}`, b = el('button', { type: 'button', textContent: d, disabled: !map.has(k) }); b.setAttribute('aria-label', new Date(k + 'T00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) + (map.has(k) ? '' : ', no times')); b.setAttribute('aria-pressed', String(k === day)); b.onclick = () => { day = k; slot = null; draw(); $('[aria-pressed=true]', cal)?.focus(); }; row.append(el('td', {}, b)); if ((lead + d) % 7 === 0) { body.append(row); row = el('tr'); } }
      if (row.children.length) body.append(row);
      cal.replaceChildren(el('div', { className: 'cal-head' }, nav('prev', 'Previous month', -1), name, nav('next', 'Next month', 1)), table);
      const list = map.get(day) || []; title.textContent = day && list.length ? `Times on ${time(list[0], { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Choose a day to see its times.';
      slots.replaceChildren(...list.map(s => { const b = el('button', { type: 'button', textContent: time(s, { hour: '2-digit', minute: '2-digit' }) }); b.setAttribute('aria-pressed', String(s === slot)); b.onclick = () => { slot = s; book.disabled = false; $$('button', slots).forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; return b; }));
      book.disabled = !slot;
    };
    zone.value = zoneName; zone.addEventListener('change', () => { zoneName = zone.value; if (free) { const keep = slot; day = keep ? key(keep) : null; month = day?.slice(0, 7) || null; draw(); } });
    live(form);
    form.addEventListener('submit', e => { e.preventDefault(); if (!validate(form)) return; go(1); $('h2', step1).focus(); if (!free) load(); });
    $('[data-back]', step1).addEventListener('click', () => { go(0); $('input', form).focus(); });
    book.addEventListener('click', async () => {
      const d = new FormData(form); busy(book, true, 'Sending…'); say(out, '');
      const letter = window.pwPost?.(demo, 'Sending your request.');
      try {
        await send('/api/public/demos', { audience: demo.dataset.demo, name: d.get('name'), email: d.get('email'), phone: d.get('phone'), jobTitle: d.get('jobTitle'), organisation: d.get('organisation'), size: d.get('size'), interests: d.getAll('interests'), message: d.get('message'), website: d.get('website'), consent: true, slot, zone: zoneName });
        $('[data-summary]', step2).replaceChildren(...[['Date', time(slot, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })], ['Time', `${time(slot, { hour: '2-digit', minute: '2-digit' })}, ${zoneName.replace(/_/g, ' ')}`], ['Email', d.get('email')]].flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })])); await letter?.deliver(); go(2); step2.focus(); letter?.reveal();
      } catch (x) { await letter?.back(); if (x.status === 409) { say(out, 'Someone just took that time. Choose another.', 'bad'); slot = null; await load(); } else say(out, failure(x, 'Everything you entered'), 'bad'); }
      busy(book, false); book.disabled = !slot;
    });
  }

  /* ---- Exercises that keep their state in this browser ---- */
  for (const b of $$('[data-save]')) {
    if (b.closest('[data-article], .r-page') || !b.dataset.saveLabel) continue;
    const key = b.dataset.save, draw = () => { const on = get('saved', []).includes(key); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Saved on this device' : b.dataset.saveLabel; }; draw();
    b.addEventListener('click', () => { const s = get('saved', []); if (put('saved', s.includes(key) ? s.filter(x => x !== key) : [...s, key])) draw(); else b.textContent = 'This browser blocks saving'; });
  }
  for (const p of $$('[data-checklist]')) {
    const boxes = $$('input[type=checkbox]', p), key = 'check:' + p.dataset.checklist, saved = get(key, []), out = $('[data-progress]', p.parentElement); boxes.forEach(b => { b.checked = saved.includes(b.value); });
    const update = () => { const on = boxes.filter(b => b.checked).map(b => b.value), ok = put(key, on); if (out) out.textContent = `${on.length} of ${boxes.length} done, ${ok ? 'saved on this device' : 'not saved'}`; }; boxes.forEach(b => b.addEventListener('change', update)); update();
  }
  for (const t of $$('[data-notes]')) { t.value = get('notes:' + t.dataset.notes, ''); t.addEventListener('input', () => put('notes:' + t.dataset.notes, t.value)); }
  for (const p of $$('[data-pace]')) { const r = $('input', p), k = 'pace:' + p.dataset.pace; r.value = get(k, 10); const update = () => { const n = Number(r.value); $('[data-hours]', p).textContent = n + ' hours a week'; $('[data-weeks]', p).textContent = Math.ceil(80 / n) + ' weeks'; $('[data-meter]', p).style.width = n / 20 * 100 + '%'; r.setAttribute('aria-valuetext', n + ' hours a week'); put(k, n); }; r.addEventListener('input', update); update(); }
  for (const p of $$('[data-quiz]')) for (const b of $$('[data-answer]', p)) b.addEventListener('click', () => { $$('[data-answer]', p).forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('[data-feedback-output]', p).textContent = b.dataset.answer === p.dataset.correct ? p.dataset.feedback : 'Not quite. Look at the evidence and try another answer.'; });
  for (const p of $$('[data-sim]')) for (const b of $$('[data-choice]', p)) b.addEventListener('click', () => { const good = b.dataset.choice === p.dataset.best; $$('[data-choice]', p).forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('[data-kpi]', p).textContent = good ? p.dataset.good : p.dataset.bad; $('[data-sim-result]', p).textContent = good ? 'Illustrative outcome: ' + p.dataset.outcome : 'Modelled outcome: the underlying problem is still there. Inspect the evidence and try again.'; });
  const discovery = $('[data-discovery]');
  if (discovery) { const fields = $$('[data-interest]', discovery), names = { pm: ['Product Manager', 'product-manager'], growth: ['Growth & Marketing', 'growth-marketing'], ai: ['AI Engineer', 'ai-engineer'] }; const update = () => { $('[data-recommendations]').replaceChildren(...[...fields].sort((a, b) => b.value - a.value).map(f => { const [name, slug] = names[f.dataset.interest], a = document.createElement('a'), s = document.createElement('span'); a.href = '/career-paths/' + slug; a.append(name); s.textContent = `Interest ${f.value} of 5`; a.append(s); return a; })); put('discovery', fields.map(x => x.value)); }; const saved = get('discovery', []); fields.forEach((f, i) => { if (saved[i] != null) f.value = saved[i]; f.addEventListener('input', update); }); update(); }
  if ($('[data-vector]')) { const x = $('[data-x]'), y = $('[data-y]'), out = $('[data-vector-output]'); const update = () => { const a = +x.value, b = +y.value; $('[data-vector-readout]').textContent = `Query [${a}, ${b}]`; out.replaceChildren(...[['Systems', [9, 2]], ['Product', [5, 5]], ['Growth', [2, 9]]].map(([n, v]) => [n, Math.hypot(a, b) ? (a * v[0] + b * v[1]) / (Math.hypot(a, b) * Math.hypot(...v)) : null]).sort((p, q) => (q[1] ?? 0) - (p[1] ?? 0)).map(([n, v]) => { const p = document.createElement('p'); p.textContent = `${n}: ${v === null ? 'undefined (zero vector)' : v.toFixed(3)}`; return p; })); }; [x, y].forEach(z => z.addEventListener('input', update)); update(); }
  const exp = $('[data-experiment]');
  if (exp) { const fields = $$('input', exp), update = () => { const [n, b, l] = fields.map(x => Number(x.value)); $('[data-experiment-output]').textContent = fields.every(x => x.validity.valid && x.value !== '') ? `${Math.round(n * b / 100)} now, ${Math.round(n * Math.min(1, b / 100 * (1 + l / 100)))} expected` : 'Enter valid numbers'; }; fields.forEach(x => x.addEventListener('input', update)); update(); }
  for (const panel of $$('[data-live-catalog]')) {
    const b = $('[data-load-catalog]', panel), out = $('[data-live-output]', panel);
    b.addEventListener('click', async () => {
      b.disabled = true; out.textContent = 'Checking the published catalogue…';
      try { const r = await fetch('/api/public/platform/catalog/' + panel.dataset.liveCatalog); if (!r.ok) throw Error(); const { items } = await r.json(); if (!Array.isArray(items)) throw Error(); out.replaceChildren(); if (!items.length) out.textContent = 'Nothing is published there right now.'; for (const i of items) { if (typeof i.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(i.slug)) continue; const a = document.createElement('a'); a.className = 'role'; a.href = 'https://app.pathwisse.com/landing/' + i.slug; a.textContent = typeof i.name === 'string' ? i.name : i.slug; out.append(a); } }
      catch { out.textContent = 'The live catalogue is not answering. The paths above still work; try this again later.'; } finally { b.disabled = false; }
    });
  }
})();
