(() => {
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  $('.subnav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });

  const desk = $('[data-desk]');
  if (desk) {
    // Each model is a made-up teaching model: change a choice, see the consequence.
    const channels = [['search', 'Search ads', 350, 40000], ['social', 'Social video', 300, 40000], ['campus', 'Campus events', 200, 20000]];
    const features = [['checklist', 'Setup checklist', 8, 9], ['import', 'Import from spreadsheet', 13, 10], ['tour', 'Product tour', 5, 3], ['google', 'One-click sign-in', 5, 7], ['theme', 'Dark mode', 8, 1]];
    const fixes = [['cache', 'Cache repeated questions', -0.7, 0], ['small', 'Use a smaller model', -1.1, -9], ['fewer', 'Retrieve fewer passages', -0.5, -6], ['stream', 'Shorter answers', -0.3, -2], ['rerank', 'Add a reranker', 0.4, 7]];
    const meter = (label, value, ok) => `<div class="m ${ok ? 'ok' : 'no'}"><span>${label}</span><strong>${value}</strong><em>${ok ? 'On target' : 'Off target'}</em></div>`;
    const checks = list => list.map(([id, name, extra]) => `<label class="opt"><input type="checkbox" value="${id}"> <span>${name}</span><small>${extra}</small></label>`).join('');
    const models = {
      growth: {
        controls: () => channels.map(([id, name]) => `<label class="spend"><span>${name}</span><input type="range" min="0" max="100000" step="5000" value="${id === 'campus' ? 0 : 50000}" data-ch="${id}"><output></output></label>`).join(''),
        run(root) {
          let spent = 0, signups = 0;
          for (const [id, , cost, cap] of channels) {
            const input = $(`[data-ch="${id}"]`, root), v = Number(input.value);
            input.nextElementSibling.textContent = inr(v); spent += v;
            signups += Math.min(v, cap) / cost + Math.max(0, v - cap) / (cost * 2); // spend past a channel's reach buys half as much
          }
          const s = Math.round(signups), cpa = s ? spent / s : 0, fits = spent <= 100000;
          return { met: fits && s >= 300 && cpa < 350, meters: meter('Spent', inr(spent), fits) + meter('Signups', s, s >= 300) + meter('Cost per signup', s ? inr(cpa) : '–', s > 0 && cpa < 350),
            facts: `I spent ${inr(spent)} for a projected ${s} signups at ${s ? inr(cpa) : '–'} each`, hint: !fits ? 'You are over budget.' : 'Each channel reaches only so many people. Try spreading the money.' };
        }
      },
      product: {
        controls: () => checks(features.map(([id, n, pts]) => [id, n, pts + ' points'])),
        run(root) {
          const on = features.filter(f => $(`input[value="${f[0]}"]`, root).checked);
          const pts = on.reduce((a, f) => a + f[2], 0), value = on.reduce((a, f) => a + f[3], 0);
          return { met: pts <= 20 && value >= 18, meters: meter('Points used', `${pts} of 20`, pts <= 20) + meter('Onboarding impact', value, value >= 18),
            facts: `I picked ${on.map(f => f[1].toLowerCase()).join(', ') || 'nothing yet'}: ${pts} of 20 points, impact score ${value}`, hint: pts > 20 ? 'That is more than the sprint holds.' : 'Look for work that removes a step for new users.' };
        }
      },
      ai: {
        controls: () => checks(fixes.map(([id, n, t, q]) => [id, n, `${t > 0 ? '+' : ''}${t} s · quality ${q > 0 ? '+' : ''}${q}`])),
        run(root) {
          let time = 3.6, quality = 86;
          for (const [id, , t, q] of fixes) if ($(`input[value="${id}"]`, root).checked) { time += t; quality += q; }
          time = Math.round(time * 10) / 10;
          return { met: time < 2 && quality >= 80, meters: meter('Response time', time + ' s', time < 2) + meter('Answer quality', quality, quality >= 80),
            facts: `I got responses to ${time} s with answer quality at ${quality}`, hint: 'Speed and quality pull against each other. Combine changes.' };
        }
      }
    };
    const data = JSON.parse(desk.dataset.tracks || 'null');
    let role = 'growth', result, sent = false;
    const controls = $('[data-controls]', desk), box = $('#upd'), reply = $('[data-reply]', desk);
    const step = name => { $$('[data-step]', desk).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.step === name))); $$('[data-panel]', desk).forEach(p => p.hidden = p.dataset.panel !== name); };
    const update = () => {
      result = models[role].run(controls);
      $('[data-meters]', desk).innerHTML = result.meters;
      $('[data-verdict]', desk).textContent = result.met ? 'This meets the request.' : result.hint;
    };
    const tests = { decision: /\b(i (picked|chose|spent|got|decided|recommend|propose|will)|we (should|will))\b/i, number: /\d/, risk: /\b(risk|might|may |could|if |unless|concern|not sure)/i, next: /\b(next|tomorrow|monday|week|will|plan to|by (mon|tue|wed|thu|fri))/i };
    const check = () => $$('[data-c]', desk).map(li => { const ok = tests[li.dataset.c].test(box.value); li.classList.toggle('done', ok); return ok; });
    const tickets = done => { $('[data-tickets]', desk).innerHTML = data[role].tickets.map(([id, t, s], i) => { const state = done ? (i === 0 ? 'done' : i === 1 ? 'now' : 'next') : s; return `<li data-s="${state}"><span>${id}</span>${t}<em>${state === 'done' ? 'Done' : state === 'now' ? 'Open' : 'Later'}</em></li>`; }).join(''); };
    const load = key => {
      role = key; sent = false;
      const t = data[key];
      $('[data-map]', desk).textContent = t.map; $('[data-boss]', desk).textContent = t.boss; $('[data-ask]', desk).textContent = t.ask;
      controls.innerHTML = models[key].controls(); box.value = ''; reply.hidden = true; check(); tickets(false); step('work'); update();
      $$('[data-role]', desk).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.role === key)));
    };
    controls.addEventListener('input', update);
    $$('[data-role]', desk).forEach(b => b.addEventListener('click', () => load(b.dataset.role)));
    $$('[data-step]', desk).forEach(b => b.addEventListener('click', () => step(b.dataset.step)));
    $('[data-next]', desk).addEventListener('click', () => { step('update'); box.focus(); });
    $('[data-draft]', desk).addEventListener('click', () => { box.value = `${result.facts}. The risk is … . Next, I will … .`; check(); box.focus(); });
    box.addEventListener('input', check);
    $('[data-send]', desk).addEventListener('click', () => {
      const ok = check().every(Boolean) && !box.value.includes('…');
      reply.hidden = false;
      const who = data[role].boss.split(',')[0];
      sent = ok && result.met;
      reply.textContent = !ok ? `${who}: I need the full picture. Cover all four points and fill any blanks.` : !result.met ? `${who}: Clear update, but the request is not met yet. Go back and change your plan.` : `${who}: Good. Go ahead. Your next ticket is open.`;
      if (sent) tickets(true);
    });
    load(role);
  }

  const form = $('[data-brief]');
  if (form) {
    const fallback = { title: 'Your problem appears here', problem: 'Not described yet.', done: 'Not described yet.' };
    const paint = () => { const d = new FormData(form); $$('[data-v]').forEach(n => n.textContent = String(d.get(n.dataset.v) || '').trim() || fallback[n.dataset.v]); };
    form.addEventListener('input', paint); paint();
    // Outreach links carry ?ref=campaign-name, so a brief shows which message it came from.
    const tag = new URLSearchParams(location.search).get('ref') || '', ref = /^[a-z0-9-]{1,40}$/i.test(tag) ? tag : '';
    const copy = $('[data-copy]', form);
    let brief = '';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(brief); $('[data-out]', form).textContent = 'Copied. You can paste it into your reply to us.'; }
      catch { $('[data-out]', form).textContent = 'Copying is blocked in this browser. Select the text in the form instead.'; }
    });
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const d = new FormData(form), get = k => String(d.get(k) || '').trim(), out = $('[data-out]', form);
      const missing = [['title', 'the one-line problem'], ['problem', 'what happens today'], ['name', 'your name'], ['email', 'your email'], ['company', 'your company']].filter(([k]) => !get(k));
      if (missing.length || !form.elements.email.checkValidity() || !d.get('consent')) {
        out.textContent = missing.length ? `Add ${missing.map(m => m[1]).join(', ')}.` : !d.get('consent') ? 'Tick the box so we can reply.' : 'Check the email address.';
        form.elements[missing[0]?.[0] || (d.get('consent') ? 'email' : 'consent')].focus(); return;
      }
      const button = $('[type=submit]', form); button.disabled = true; copy.hidden = true; out.textContent = 'Sending…';
      brief = `From: ${get('name')}, ${get('company')}\n${get('format')} · ${get('kind')} · ${get('size')} people\nAn hour a week: ${d.get('time') ? 'yes' : 'not confirmed'}${ref ? `\nRef: ${ref}` : ''}\n\n${get('title')}\n${get('problem')}\n\nGood result: ${get('done') || 'not described'}`;
      try {
        const r = await fetch('/api/public/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: get('email'), topic: 'Companies', consent: true, message: brief }) });
        if (!r.ok) throw Error(r.status === 429 ? 'Too many briefs just now. Try again in a few minutes.' : 'Your brief did not send. Copy it and send it in a reply to our message.');
        out.textContent = 'Brief received. We will reply by email.';
      } catch (err) { out.textContent = err instanceof TypeError ? 'You seem to be offline. Your brief is still here.' : err.message; copy.hidden = false; button.disabled = false; }
    });
  }
})();
