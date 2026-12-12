(() => {
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const rupees = n => '₹' + n.toLocaleString('en-IN');

  // Total cost for the time someone expects to learn.
  const range = $('#months');
  if (range) {
    const bars = $$('[data-bar]');
    const draw = () => {
      const m = Number(range.value);
      const cost = bars.map(b => { const p = Number(b.dataset.price), k = b.dataset.bar; return k === 'monthly' ? p * m : k === 'yearly' ? p * Math.ceil(m / 12) : p; });
      const max = Math.max(...cost), min = Math.min(...cost), best = cost.indexOf(min), name = $('span', bars[best]).textContent;
      bars.forEach((b, i) => { $('b', b).style.width = cost[i] / max * 100 + '%'; $('output', b).textContent = rupees(cost[i]); b.classList.toggle('low', i === best); });
      const span = m === 1 ? '1 month' : m + ' months';
      $('#months-out').textContent = span;
      range.setAttribute('aria-valuetext', span);
      $('#pick-say').textContent = `Over ${span}, ${name} costs the least: ${rupees(min)}.`;
      $$('.plan').forEach(c => c.classList.toggle('fits', c.dataset.plan === bars[best].dataset.bar));
    };
    range.addEventListener('input', draw);
    $$('[data-months]').forEach(b => b.addEventListener('click', () => { range.value = b.dataset.months; draw(); }));
    draw();
  }

  const table = $('.matrix');
  if (table) {
    $('#diff').addEventListener('change', ev => table.classList.toggle('diff', ev.target.checked));
    const tabs = $$('[data-col]');
    tabs.forEach(b => b.addEventListener('click', () => { table.dataset.show = b.dataset.col; tabs.forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
  }

  $('[data-coupon]')?.addEventListener('submit', ev => {
    ev.preventDefault();
    const code = ev.target.elements.coupon.value.trim();
    $('[data-coupon-out]').textContent = code ? 'Coupons are checked when payments open. No discount has been applied.' : 'Enter a coupon code first.';
  });

  const form = $('[data-contact]');
  if (form) {
    const says = { topic: 'Choose what your message is about.', name: 'Enter your name.', email: 'Enter an email we can reply to.', message: 'Write at least 10 characters.', consent: 'Tick this so we can reply.' };
    const out = $('[data-out]', form);
    const check = () => {
      let first = null;
      for (const key of Object.keys(says)) {
        const fields = $$(`[name="${key}"]`, form);
        const ok = fields[0].checkValidity() && (key !== 'message' || fields[0].value.trim().length >= 10);
        $(`[data-err="${key}"]`, form).textContent = ok ? '' : says[key];
        fields.forEach(f => f.setAttribute('aria-invalid', String(!ok)));
        if (!ok && !first) first = fields[0];
      }
      return first;
    };
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const wrong = check();
      if (wrong) { wrong.focus(); return; }
      const button = $('[type=submit]', form), data = new FormData(form);
      button.disabled = true; out.textContent = 'Sending…';
      try {
        const r = await fetch('/api/public/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: data.get('email'), topic: data.get('topic'), message: `From: ${data.get('name').trim()}\n\n${data.get('message').trim()}`, consent: true }) });
        if (!r.ok) throw Error(r.status === 503 ? 'We can’t receive messages here yet. Your message is still in the form, so copy it before you leave.' : r.status === 429 ? 'Too many messages just now. Try again in a minute.' : 'That did not send. Check the details and try again.');
        form.hidden = true;
        const sent = $('[data-sent]'); sent.hidden = false; $('[data-sent-to]', sent).textContent = data.get('email'); sent.focus();
      } catch (err) { out.textContent = err.message || 'You seem to be offline. Your message is still here.'; }
      finally { button.disabled = false; }
    });
  }
})();
