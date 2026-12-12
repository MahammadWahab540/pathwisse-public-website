
/* ==========================================================================
   1. Web Audio API Tactile Sound Engine (Zero external audio files)
   ========================================================================== */
const SoundEngine = (() => {
  let ctx = null;
  let enabled = false;

  function ensureContext() {
    if (!enabled) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (_) {
      return null;
    }
  }

  // Crisp mechanical detent tick with subtle pitch modulation across min..max
  function playDetentTick(value, min, max) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
    const baseFreq = 680 + ratio * 520; // Subtle upward pitch progression

    // Short high-Q click oscillator
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, now + 0.022);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // Soft low-pass thud at fader min/max endpoints
  function playEndpointThud() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  // Ultra-soft UI tick for browser tabs & role pills
  function playUiTick() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.016);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  return {
    playDetentTick,
    playEndpointThud,
    playUiTick,
    isEnabled: () => enabled,
    setEnabled: (v) => { enabled = !!v; }
  };
})();

/* ==========================================================================
   2. Cross-Functional Role Data (Product, Growth, Engineering)
   ========================================================================== */
const data = {
  pm: {
    name: 'Product Manager',
    core: 'Product Manager',
    slug: 'pm',
    skills: ['User Research', 'Prioritization', 'PRDs & Specs', 'Metrics'],
    skillMeta: [
      { stage: '01 Foundation', prereq: 'Entry skill', outcome: 'Synthesize 5 user interviews into ranked friction themes.' },
      { stage: '02 Core Skill', prereq: 'User Research', outcome: 'Score backlog bets using RICE & drop-off leverage.' },
      { stage: '03 Applied', prereq: 'Prioritization', outcome: 'Author a scoped PRD with explicit guardrail metrics.' },
      { stage: '04 Practice', prereq: 'PRDs & Specs', outcome: 'Design a funnel experiment and evaluate Day-7 lift.' }
    ],
    project: 'Fix a 30-day onboarding drop-off',
    description: 'Diagnose funnel friction, write a focused PRD, and ship a measurable experiment.',
    constraint: 'Ship within 1 sprint without increasing support tickets above 0.5%.',
    tasks: ['Audit activation funnel & user interviews', 'Prioritize highest-leverage friction point', 'Write PRD & define success metrics'],
    nodes: ['Discovery', 'PRD Spec', 'Experiment'],
    roadmap: [
      { title: 'User Discovery & Problem Framing', base: 85 },
      { title: 'Prioritization Frameworks (RICE / Impact)', base: 68 },
      { title: 'Writing Crisp PRDs & Acceptance Criteria', base: 42 },
      { title: 'Experiment Design & Activation Metrics', base: 20 }
    ],
    quiz: {
      q: 'Activation dropped 14% after a new signup flow shipped. What should you do first?',
      opts: [
        'Segment the funnel by step and device to isolate where users drop off.',
        'Immediately redesign the entire onboarding experience from scratch.',
        'Send a 20-question survey to all churned users.'
      ],
      correct: 0,
      fb: 'Spot on! Isolating the exact step and cohort prevents guessing and speeds up recovery.',
      whyWrong: [
        '',
        'Redesigning everything from scratch wastes weeks before knowing which step actually broke.',
        'A long survey delays diagnosis and suffers from low response bias among dropped users.'
      ]
    },
    sim: {
      sender: '#exec-alerts · Maya (VP Product)',
      prompt: 'Day-7 activation just fell from 42.6% to 28.4% after yesterday’s release. Engineering is standing by—what is our move?',
      clue: 'Funnel telemetry: Step 2 (Team Invite) shows 61% exit rate on mobile Safari; "Skip" button is pushed below the fold.',
      opts: [
        'Make Team Invite optional with a sticky "Skip for now" CTA on mobile.',
        'Roll out a new email drip campaign next week.',
        'Add a mandatory 3-minute product tour video.'
      ],
      best: 0,
      badVal: '28.4%',
      badDelta: '▼ -14.2% vs baseline',
      goodVal: '44.1%',
      goodDelta: '▲ +15.7% recovered',
      outcome: 'Hotfix shipped: mobile Step-2 completion rebounded within 2 hours and beat baseline.'
    },
    files: [
      { name: 'onboarding-prd.md', content: '# PRD: Mobile Onboarding Recovery\n\n## Objective\nRestore Day-7 activation above 42% by removing mobile Step-2 friction.\n\n## Hypothesis\nMaking Team Invite skippable above the fold will lift completion by +12%.\n\n## Guardrail Metrics\n- Day-7 Team Invite rate >= 18%\n- Support tickets on setup < 0.5%' },
      { name: 'funnel-audit.csv', content: 'step,desktop_conv,mobile_conv,delta\n1_signup,94.2%,91.8%,-2.4%\n2_invite,76.5%,39.0%,-37.5%\n3_first_task,82.1%,80.4%,-1.7%' }
    ],
    rubric: ['Problem & Metric Clarity', 'Root-Cause Data Rigor', 'Scope & Trade-off Discipline', 'Guardrail Metrics Defined']
  },
  growth: {
    name: 'Growth & Marketing',
    core: 'Growth Lead',
    slug: 'growth',
    skills: ['Positioning', 'Funnel Analytics', 'Acquisition', 'Copywriting'],
    skillMeta: [
      { stage: '01 Foundation', prereq: 'Entry skill', outcome: 'Map ICP pain points into a clear value hierarchy.' },
      { stage: '02 Core Skill', prereq: 'Positioning', outcome: 'Diagnose funnel drop-off and conversion bottlenecks.' },
      { stage: '03 Applied', prereq: 'Funnel Analytics', outcome: 'Model CAC & payback across paid and organic channels.' },
      { stage: '04 Practice', prereq: 'Acquisition', outcome: 'Ship message-matched landing copy and A/B test it.' }
    ],
    project: 'Build a GTM launch campaign',
    description: 'Craft sharp positioning, model acquisition channels, and launch a high-converting funnel.',
    constraint: 'Keep blended CAC under $160 with < 3-month payback.',
    tasks: ['Define ICP & value proposition', 'Model CAC & payback across channels', 'Ship landing page & experiment plan'],
    nodes: ['Positioning', 'Channels', 'Conversion'],
    roadmap: [
      { title: 'ICP Research & Messaging Hierarchy', base: 90 },
      { title: 'Channel Mix & CAC Payback Modeling', base: 64 },
      { title: 'Landing Page Conversion & Copywriting', base: 45 },
      { title: 'Lifecycle Loops & Retention Experiments', base: 24 }
    ],
    quiz: {
      q: 'Paid search clicks are up 40%, but demo bookings are flat. Where is the bottleneck?',
      opts: [
        'Message-match between ad copy and landing page value proposition.',
        'The ad budget is too small to generate statistically valid clicks.',
        'Social media posting frequency needs to double.'
      ],
      correct: 0,
      fb: 'Correct! High CTR with flat conversion almost always signals a landing page message mismatch.',
      whyWrong: [
        '',
        'Clicks already rose 40%—volume is not the issue; visitors are bouncing after clicking.',
        'Organic social cadence does not fix a paid-search-to-landing-page conversion leak.'
      ]
    },
    sim: {
      sender: '#growth-war-room · Devon (CRO)',
      prompt: 'Our Q3 campaign CAC spiked from $180 to $310 overnight while SQL volume dropped. How do we rebalance?',
      clue: 'Attribution log: Broad-match keywords absorbed 58% of spend with 0.4% CVR; high-intent comparison pages convert at 6.8%.',
      opts: [
        'Pause broad-match ad groups and reallocate budget to high-intent comparison pages.',
        'Increase daily bids by 25% to win top-of-page impression share.',
        'Pause all paid channels for 30 days.'
      ],
      best: 0,
      badVal: '$310',
      badDelta: '▲ +72% CAC spike',
      goodVal: '$158',
      goodDelta: '▼ -49% CAC reduced',
      outcome: 'Budget reallocated: CAC dropped below target ($158) while SQL velocity recovered.'
    },
    files: [
      { name: 'gtm-brief.md', content: '# GTM Launch Brief: Self-Serve Tier\n\n## Core Positioning\n"Prove real-world capability in days, not semesters."\n\n## Primary Channels\n1. High-intent search & comparison pages\n2. Interactive product-led benchmarks\n3. Community teardown partnerships' },
      { name: 'cac-model.csv', content: 'channel,spend,sqls,cac,payback_mo\nsearch_intent,$4200,32,$131,2.1\npartner_webinar,$1800,14,$128,1.9\nbroad_paid,$5100,11,$463,7.4' }
    ],
    rubric: ['Sharp ICP Positioning', 'Channel Unit Economics', 'Conversion Copy Clarity', 'Measurable Launch KPIs']
  },
  ai: {
    name: 'AI & Engineering',
    core: 'AI Engineer',
    slug: 'engineering',
    skills: ['Python', 'APIs', 'LLM Systems', 'Evaluation'],
    skillMeta: [
      { stage: '01 Foundation', prereq: 'Entry skill', outcome: 'Build typed, resilient Python services with clean error paths.' },
      { stage: '02 Core Skill', prereq: 'Python', outcome: 'Design low-latency endpoints with caching and timeouts.' },
      { stage: '03 Applied', prereq: 'APIs', outcome: 'Implement hybrid retrieval with grounded source citations.' },
      { stage: '04 Practice', prereq: 'LLM Systems', outcome: 'Benchmark recall & P95 latency on a golden eval suite.' }
    ],
    project: 'Build a knowledge assistant',
    description: 'Connect documents to an AI assistant and test its answers against source evidence.',
    constraint: 'Maintain >= 92% retrieval recall while keeping P95 latency under 300ms.',
    tasks: ['Ingest and chunk source documents', 'Retrieve grounded passages with citations', 'Evaluate answers against golden test cases'],
    nodes: ['Documents', 'Retrieval', 'Evaluation'],
    roadmap: [
      { title: 'Python & Reliable API Foundations', base: 88 },
      { title: 'Document Chunking & Hybrid Retrieval', base: 70 },
      { title: 'Prompting, Tool Calls & Citations', base: 46 },
      { title: 'Automated Eval Suites & Latency Tuning', base: 22 }
    ],
    quiz: {
      q: 'Your RAG assistant occasionally cites the wrong policy section. What fixes this most reliably?',
      opts: [
        'Add hybrid search + reranking and evaluate retrieval recall on a golden set.',
        'Increase the LLM temperature to 1.2 for more creative answers.',
        'Remove all document chunking and pass a single random paragraph.'
      ],
      correct: 0,
      fb: 'Exactly right! Fixing retrieval recall and measuring it with an eval suite prevents hallucinations.',
      whyWrong: [
        '',
        'Higher temperature increases randomness and hallucinations instead of grounding citations.',
        'Passing a random paragraph removes relevant context and guarantees inaccurate answers.'
      ]
    },
    sim: {
      sender: '#prod-incidents · PagerBot',
      prompt: 'P95 API latency on `/v1/ask` just spiked to 4,210ms with 504 timeouts for enterprise workspaces. What do you deploy?',
      clue: 'Trace #9812: Uncached embedding calls are running sequentially inside the request loop (3,650ms).',
      opts: [
        'Batch & cache query embeddings with Redis TTL + stream partial tokens.',
        'Double the frontend timeout to 60 seconds.',
        'Disable authentication middleware to save 12ms.'
      ],
      best: 0,
      badVal: '4,210ms',
      badDelta: '▲ SLA breached (>800ms)',
      goodVal: '185ms',
      goodDelta: '▼ -95% latency drop',
      outcome: 'Fix deployed: P95 latency dropped from 4,210ms to 185ms with zero 504 errors.'
    },
    files: [
      { name: 'retriever.py', content: 'def retrieve_context(query: str, k: int = 4):\n    vec = cache.get_or_embed(query)\n    hits = index.hybrid_search(vec, query, top_k=k)\n    return rerank(query, hits, min_score=0.72)' },
      { name: 'eval_cases.json', content: '[\n  {"q": "Refund window?", "expected": "30 days", "citation": true},\n  {"q": "SSO setup?", "expected": "SAML 2.0", "citation": true}\n]' }
    ],
    rubric: ['Retrieval Recall >= 92%', 'Grounded Citations Verified', 'P95 Latency < 300ms', 'Graceful Fallback Handling']
  }
};

let selected = 'pm';
let activeTab = 'learn';
let lastTrigger = null;
let paceHours = 10;
let slaInterval = null;
let slaSeconds = 899;
const roleChannel = { pm: 'product', growth: 'growth', ai: 'ai' };

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const escapeHTML = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ==========================================================================
   3. The Architecture of Human Potential + Synced Workspace Role State
   ========================================================================== */
function initPotentialArch() {
  const svg = $('#potentialArch');
  if (!svg) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stage = reduced ? 5 : 1;
  svg.setAttribute('data-stage', String(stage));
  if (reduced) return;

  const timer = setInterval(() => {
    if (stage < 5) {
      stage += 1;
      svg.setAttribute('data-stage', String(stage));
    } else {
      clearInterval(timer);
    }
  }, 3200);
}

function selectRole(key, opts = {}) {
  if (!data[key]) return;
  selected = key;

  $$('.rpill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.role === key)));

  // Sync all 4 Tabs in Showcase
  renderLearnTab();
  renderSimTab();
  renderProjTab();
  const ch = roleChannel[key] || 'all';
  $$('#chFilters .cfilter').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.ch === ch)));
  renderCommunity(ch);
  updateBrowserUrl();

  if (opts.sound) SoundEngine.playUiTick();
}

/* ==========================================================================
   4. Tactile Fader Component (Pointer Drag, Click, Keyboard + Audio Ticks)
   ========================================================================== */
function initPaceFader() {
  const fader = $('#paceFader');
  const fill = $('#faderFill');
  const thumb = $('#faderThumb');
  const ticksEl = $('#faderTicks');
  const MIN = 2, MAX = 20;

  // Render precision tick marks (2..20)
  ticksEl.innerHTML = '';
  for (let v = MIN; v <= MAX; v++) {
    const isMajor = (v === 2 || v === 6 || v === 10 || v === 14 || v === 20);
    const t = document.createElement('div');
    t.className = 'fader-tick' + (isMajor ? ' major' : '');
    t.dataset.val = v;
    t.innerHTML = `<i></i>${isMajor ? `<span>${v}h</span>` : ''}`;
    ticksEl.appendChild(t);
  }

  function updateFaderUI(val, playAudio = false) {
    const clamped = Math.max(MIN, Math.min(MAX, Math.round(val)));
    const changed = clamped !== paceHours;
    paceHours = clamped;

    const pct = ((paceHours - MIN) / (MAX - MIN)) * 100;
    fill.style.width = pct + '%';
    thumb.style.left = pct + '%';
    fader.setAttribute('aria-valuenow', String(paceHours));

    // Calibrated level & weeks
    let level = 'Builder', depthNote = 'Balanced practice + 2 portfolio sprints', fast = false;
    if (paceHours <= 6) {
      level = 'Foundations';
      depthNote = 'Steady fundamentals + guided walkthroughs';
    } else if (paceHours >= 14) {
      level = 'Fast-Track';
      depthNote = 'Intensive sprints + weekly mentor reviews';
      fast = true;
    }

    const weeks = Math.max(3, Math.round(80 / paceHours));
    fader.setAttribute('aria-valuetext', `${paceHours} hours per week, ${level} level, estimated ${weeks} weeks`);
    $('#faderHrs').textContent = `${paceHours} hrs/wk`;
    const lvlEl = $('#faderLvl');
    lvlEl.textContent = level;
    lvlEl.classList.toggle('fast', fast);
    $('#faderWeeks').textContent = `${weeks} weeks`;
    $('#learnEstTag').textContent = `Est. ${weeks} weeks`;
    $('#faderDepthNote').textContent = `${depthNote} (~${Math.round(80 / 4)}h/milestone)`;

    // Highlight active ticks
    $$('.fader-tick').forEach(el => {
      el.classList.toggle('active', Number(el.dataset.val) <= paceHours);
    });

    // Dynamically recalculate milestone target weeks & readiness bars
    const boost = Math.round((paceHours - 10) * 1.4);
    const totalSteps = data[selected].roadmap.length;
    $$('.roadmap .step-row').forEach((row, idx) => {
      const base = data[selected].roadmap[idx].base;
      const pctBar = Math.max(12, Math.min(100, base + boost));
      const targetWk = Math.max(1, Math.round(((idx + 1) / totalSteps) * weeks));
      row.querySelector('.bar-fg').style.width = pctBar + '%';
      row.querySelector('.step-pct').textContent = `Wk ${targetWk} · ${pctBar}%`;
    });

    if (playAudio && changed) {
      if (paceHours === MIN || paceHours === MAX) {
        SoundEngine.playEndpointThud();
      } else {
        SoundEngine.playDetentTick(paceHours, MIN, MAX);
      }
    }
  }

  function valueFromClientX(clientX) {
    const rect = fader.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return MIN + ratio * (MAX - MIN);
  }

  let dragging = false;
  fader.addEventListener('pointerdown', e => {
    dragging = true;
    thumb.classList.add('dragging');
    fader.setPointerCapture(e.pointerId);
    updateFaderUI(valueFromClientX(e.clientX), true);
  });

  fader.addEventListener('pointermove', e => {
    if (!dragging) return;
    updateFaderUI(valueFromClientX(e.clientX), true);
  });

  const endDrag = () => {
    dragging = false;
    thumb.classList.remove('dragging');
  };
  fader.addEventListener('pointerup', endDrag);
  fader.addEventListener('pointercancel', endDrag);

  fader.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); updateFaderUI(paceHours + 1, true); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); updateFaderUI(paceHours - 1, true); }
    else if (e.key === 'Home') { e.preventDefault(); updateFaderUI(MIN, true); }
    else if (e.key === 'End') { e.preventDefault(); updateFaderUI(MAX, true); }
  });

  return { refresh: () => updateFaderUI(paceHours, false) };
}
let faderApi = null;

/* ==========================================================================
   5. Four Browser Tabs Rendering & Interactions
   ========================================================================== */
const tabOrder = ['learn', 'sim', 'proj', 'comm'];
const tabMeta = {
  learn: { path: 'learning-path', status: 'Adaptive Plan' },
  sim:   { path: 'simulations/live', status: 'Sample Incident' },
  proj:  { path: 'projects/review', status: 'Rubric Ready' },
  comm:  { path: 'community/feed', status: '142 Online' }
};

function updateBrowserUrl() {
  const slug = data[selected].slug;
  const m = tabMeta[activeTab];
  $('#urlText').textContent = `app.pathwisse.com/${slug}/${m.path}`;
  $('#statusText').textContent = m.status;
}

function switchTab(tabKey, playSound = true) {
  if (!tabOrder.includes(tabKey)) return;
  activeTab = tabKey;
  $$('.btab').forEach(b => {
    const on = b.dataset.tab === tabKey;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  $$('.tabpanel').forEach(p => { p.hidden = p.id !== 'panel-' + tabKey; });
  updateBrowserUrl();
  if (playSound) SoundEngine.playUiTick();
}

function renderLearnTab() {
  const d = data[selected];
  $('#learnHeading').textContent = `${d.name} Roadmap`;
  const list = $('#roadmapList');
  list.innerHTML = d.roadmap.map((step, i) => `
    <button class="step-row${i === 0 ? ' active' : ''}" data-step="${i}">
      <span class="step-num">0${i + 1}</span>
      <span class="step-body">
        <strong>${escapeHTML(step.title)}</strong>
        <span class="bar-bg" style="display:block"><span class="bar-fg" style="display:block;width:${step.base}%"></span></span>
      </span>
      <span class="step-pct">${step.base}%</span>
    </button>
  `).join('');

  list.querySelectorAll('.step-row').forEach(btn => {
    btn.onclick = () => {
      list.querySelectorAll('.step-row').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      SoundEngine.playUiTick();
    };
  });

  // Quiz
  $('#quizQuestion').textContent = d.quiz.q;
  $('#quizFeedback').textContent = 'Select an answer to test your intuition.';
  $('#xpPill').classList.remove('show');
  $('#quizOpts').innerHTML = d.quiz.opts.map((o, i) => `<button class="qopt" data-idx="${i}">${escapeHTML(o)}</button>`).join('');
  $('#quizOpts').querySelectorAll('.qopt').forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.idx);
      $('#quizOpts').querySelectorAll('.qopt').forEach(b => b.classList.remove('correct', 'wrong'));
      if (idx === d.quiz.correct) {
        btn.classList.add('correct');
        $('#quizFeedback').textContent = d.quiz.fb;
        $('#xpPill').classList.add('show');
        SoundEngine.playDetentTick(18, 2, 20);
      } else {
        btn.classList.add('wrong');
        $('#quizFeedback').textContent = d.quiz.whyWrong?.[idx] || 'Not quite—try looking at the root signal first.';
        $('#xpPill').classList.remove('show');
        SoundEngine.playEndpointThud();
      }
    };
  });

  if (faderApi) faderApi.refresh();
}

function renderSimTab() {
  const s = data[selected].sim;
  $('#simSender').textContent = s.sender;
  $('#simPrompt').textContent = s.prompt;
  $('#clueBox').textContent = s.clue;
  $('#clueBox').hidden = true;
  $('#simKpiVal').textContent = s.badVal;
  $('#simKpiDelta').textContent = s.badDelta;
  $('#simKpiDelta').className = 'kpi-bad';
  $('#simStateTag').textContent = 'INCIDENT ACTIVE';
  $('#simSpark').setAttribute('d', 'M10 42 L70 46 L130 52 L190 96 L250 112 L345 118');
  $('#simSpark').setAttribute('stroke', '#C53030');
  $('#simDot').setAttribute('cy', '118');
  $('#simDot').setAttribute('fill', '#C53030');
  $('#simOutcome').textContent = 'Inspect the evidence, pick a mitigation, and run it to see the real-time metric response.';

  let chosen = 0;
  $('#simOpts').innerHTML = s.opts.map((o, i) => `<button class="sopt" data-idx="${i}" aria-pressed="${i === 0}"><i></i><span>${escapeHTML(o)}</span></button>`).join('');
  $('#simOpts').querySelectorAll('.sopt').forEach(b => {
    b.onclick = () => {
      chosen = Number(b.dataset.idx);
      $('#simOpts').querySelectorAll('.sopt').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      SoundEngine.playUiTick();
    };
  });

  $('#simRunBtn').onclick = () => {
    if (chosen === s.best) {
      $('#simKpiVal').textContent = s.goodVal;
      $('#simKpiDelta').textContent = s.goodDelta;
      $('#simKpiDelta').className = 'kpi-good';
      $('#simStateTag').textContent = 'RECOVERED';
      $('#simSpark').setAttribute('d', 'M10 92 L70 96 L130 105 L190 82 L250 48 L345 32');
      $('#simSpark').setAttribute('stroke', '#2957DC');
      $('#simDot').setAttribute('cy', '32');
      $('#simDot').setAttribute('fill', '#FEA63F');
      $('#simOutcome').textContent = s.outcome;
      SoundEngine.playDetentTick(20, 2, 20);
    } else {
      $('#simOutcome').textContent = 'Metric stayed degraded—inspect the diagnostic evidence and try the targeted fix.';
      SoundEngine.playEndpointThud();
    }
  };
}

function renderProjTab() {
  const d = data[selected];
  $('#projDocTitle').textContent = d.project;
  const briefEl = $('#projBrief');
  if (briefEl) {
    briefEl.innerHTML = `<div><strong>Problem:</strong> ${escapeHTML(d.description)}</div><div><strong>Constraint:</strong> ${escapeHTML(d.constraint)}</div><div><strong>Deliverable:</strong> ${escapeHTML(d.tasks[d.tasks.length - 1])}</div>`;
  }
  let activeFile = 0;

  function drawFiles() {
    $('#fileTabs').innerHTML = d.files.map((f, i) => `<button class="ftab" role="tab" aria-selected="${i === activeFile}" data-fi="${i}">${escapeHTML(f.name)}</button>`).join('');
    $('#codeContent').textContent = d.files[activeFile].content;
    $('#fileTabs').querySelectorAll('.ftab').forEach(b => {
      b.onclick = () => {
        activeFile = Number(b.dataset.fi);
        drawFiles();
        SoundEngine.playUiTick();
      };
    });
  }
  drawFiles();

  // Reset Rubric
  $('#rubricTag').textContent = 'READY';
  $('#proofScore').textContent = '— / 100';
  $('#proofSub').textContent = 'Run evaluation to generate Proof Score';
  $('#proofRing').style.strokeDashoffset = '163.36';
  $('#rubricList').innerHTML = d.rubric.map((r, i) => `<div class="r-item" data-ri="${i}"><span>${escapeHTML(r)}</span><span class="r-status">PENDING</span></div>`).join('');

  $('#runRubricBtn').onclick = () => {
    const items = $$('#rubricList .r-item');
    $('#rubricTag').textContent = 'EVALUATING...';
    items.forEach(el => { el.classList.remove('pass'); el.querySelector('.r-status').textContent = 'CHECKING...'; });
    items.forEach((el, idx) => {
      setTimeout(() => {
        el.classList.add('pass');
        el.querySelector('.r-status').textContent = 'PASSED ✓';
        SoundEngine.playDetentTick(6 + idx * 4, 2, 20);
        if (idx === items.length - 1) {
          $('#rubricTag').textContent = 'VERIFIED';
          $('#proofScore').textContent = '96 / 100';
          $('#proofSub').textContent = 'Hiring-manager benchmark passed';
          $('#proofRing').style.strokeDashoffset = String(163.36 * (1 - 0.96));
        }
      }, 220 * (idx + 1));
    });
  };
}

const communityPosts = [
  { id: 1, ch: 'product', tag: '#product-teardowns', author: 'Ananya · Product Track', title: 'How I cut B2B onboarding steps from 6 to 3', body: 'Shared my PRD + funnel experiment results. Looking for critique on guardrail metrics.', votes: 24, tip: 'Mentor Note (Staff PM): Strong hypothesis! Add a Day-14 retention check to ensure fast signups still activate.' },
  { id: 2, ch: 'growth', tag: '#growth-experiments', author: 'Marcus · Growth Track', title: 'Comparison landing page lifted trial CVR by +3.4%', body: 'Replaced generic hero copy with interactive ROI proof blocks.', votes: 19, tip: 'Mentor Note (Growth Lead): Great message-match. Test a sticky CTA on mobile next.' },
  { id: 3, ch: 'ai', tag: '#ai-systems', author: 'Priya · AI Track', title: 'Hybrid search + reranker eval results (94% recall)', body: 'Benchmarked chunk sizes 256 vs 512 on 80 golden QA pairs.', votes: 31, tip: 'Mentor Note (Principal Eng): Clean eval harness. Caching query embeddings will also shave ~400ms.' }
];

function renderCommunity(filter = 'all') {
  const list = $('#postList');
  const visible = filter === 'all' ? communityPosts : communityPosts.filter(p => p.ch === filter);
  list.innerHTML = visible.map(p => `
    <article class="post">
      <div class="post-top"><span>${escapeHTML(p.author)}</span><span class="tag">${escapeHTML(p.tag)}</span></div>
      <strong>${escapeHTML(p.title)}</strong>
      <p>${escapeHTML(p.body)}</p>
      <div class="post-actions">
        <button class="act-btn" data-vote="${p.id}">▲ <span>${p.votes}</span></button>
        <button class="act-btn" data-tip="${p.id}">Mentor tip ▾</button>
      </div>
      <div class="mentor-note" id="tip-${p.id}" hidden>${escapeHTML(p.tip)}</div>
    </article>
  `).join('');

  list.querySelectorAll('[data-vote]').forEach(b => {
    b.onclick = () => {
      const on = b.classList.toggle('on');
      const sp = b.querySelector('span');
      sp.textContent = String(Number(sp.textContent) + (on ? 1 : -1));
      SoundEngine.playUiTick();
    };
  });
  list.querySelectorAll('[data-tip]').forEach(b => {
    b.onclick = () => {
      const box = $('#tip-' + b.dataset.tip);
      box.hidden = !box.hidden;
      SoundEngine.playUiTick();
    };
  });
}

/* ==========================================================================
   6. Navigation, Mega Menus, Modals & Event Wiring
   ========================================================================== */
function openDetail(type) {
  lastTrigger = document.activeElement;
  const d = data[selected];
  let content;
  if (type === 'project') {
    content = `<span class="eyebrow">Project brief &amp; criteria</span><h2>${escapeHTML(d.project)}</h2><p>${escapeHTML(d.description)}</p><p><strong>Constraint:</strong> ${escapeHTML(d.constraint)}</p><ul class="detail-list">${d.tasks.map(t => `<li>${escapeHTML(t)}</li>`).join('')}</ul><button class="pill green" id="jumpToWorkspaceBtn" type="button">Open in Workspace →</button><small>Illustrative project for exploration.</small>`;
  } else if (type === 'start') {
    content = `<span class="eyebrow">Your next step</span><h2>Start with ${d.name}</h2><p>Explore Pathwisse to calibrate your learning pace and start building real proof.</p><a class="pill green" href="/signup">Continue to Pathwisse ↗</a>`;
  } else {
    content = `<span class="eyebrow">Explore Pathwisse</span><h2>${escapeHTML(type)}</h2><p>Develop practical capability through real-world projects, simulations, and peer feedback.</p><a class="pill dark" href="/signup">Visit Pathwisse ↗</a>`;
  }
  $('#dialogContent').innerHTML = content;
  const jumpBtn = $('#jumpToWorkspaceBtn');
  if (jumpBtn) {
    jumpBtn.onclick = () => {
      $('#detail').close();
      switchTab('proj', true);
      $('#workspace-showcase').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    };
  }
  $('#detail').showModal();
}

// Wire controls
$$('.rpill').forEach(b => b.addEventListener('click', () => selectRole(b.dataset.role, { sound: true })));
$$('[data-start]').forEach(b => b.addEventListener('click', () => { document.dispatchEvent(new Event('pw:header-close')); openDetail('start'); }));
$$('[data-prog-cat]').forEach(btn => {
  btn.addEventListener('click', () => {
    const cat = btn.dataset.progCat;
    $$('[data-prog-cat]').forEach(b => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    $$('.prog-card').forEach(card => {
      card.hidden = cat !== 'all' && card.dataset.cat !== cat;
    });
  });
});
$$('[data-waitlist]').forEach(btn => {
  btn.addEventListener('click', () => {
    lastTrigger = btn;
    const name = btn.dataset.waitlist || 'this programme';
    $('#dialogContent').innerHTML = `
      <span class="eyebrow"><span class="dot"></span> Waitlist</span>
      <h2>${escapeHTML(name)}</h2>
      <p>Enter your email to be notified when ${escapeHTML(name)} opens.</p>
      <form id="waitlistForm" style="display:grid;gap:10px;margin:12px 0">
        <input type="email" name="email" required placeholder="you@example.com" aria-label="Email address" style="height:44px;padding:0 14px;border:1px solid var(--line-strong);border-radius:10px;font:14px var(--font-sans)">
        <button class="pill green" type="submit">Join the waitlist →</button>
        <p id="waitlistMsg" style="margin:0;font-size:13px;color:var(--muted)" aria-live="polite"></p>
      </form>
      <a class="text-cta" href="/contact?topic=${encodeURIComponent(name)}">Or send a message on our contact page →</a>
    `;
    const form = $('#waitlistForm');
    form?.addEventListener('submit', async e => {
      e.preventDefault();
      const email = new FormData(form).get('email');
      const msg = $('#waitlistMsg');
      msg.textContent = 'Saving...';
      try {
        const res = await fetch('/api/public/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, programme: name, role: 'learner' }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          msg.style.color = 'var(--teal)';
          msg.textContent = `You're on the waitlist for ${name}.`;
          form.reset();
        } else {
          msg.style.color = '#b91c1c';
          msg.textContent = data.error || 'Could not save right now. Try the contact page.';
        }
      } catch {
        msg.style.color = '#b91c1c';
        msg.textContent = 'Network error. Try the contact page.';
      }
    });
    $('#detail').showModal();
  });
});
$('.dialog-close').onclick = () => $('#detail').close();
$('#detail').addEventListener('close', () => lastTrigger?.focus());
$('#detail').addEventListener('click', e => { if (e.target === $('#detail')) $('#detail').close(); });

// Browser Tab & Toolbar Wiring
$$('.btab').forEach(b => {
  b.addEventListener('click', () => switchTab(b.dataset.tab, true));
  b.addEventListener('keydown', e => {
    const idx = tabOrder.indexOf(activeTab);
    if (e.key === 'ArrowRight') { e.preventDefault(); const n = tabOrder[(idx + 1) % tabOrder.length]; switchTab(n, true); $('#tab-' + n).focus(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); const n = tabOrder[(idx - 1 + tabOrder.length) % tabOrder.length]; switchTab(n, true); $('#tab-' + n).focus(); }
    else if (e.key === 'Home') { e.preventDefault(); switchTab(tabOrder[0], true); $('#tab-' + tabOrder[0]).focus(); }
    else if (e.key === 'End') { e.preventDefault(); switchTab(tabOrder[3], true); $('#tab-' + tabOrder[3]).focus(); }
  });
});
$('#navBack').onclick = () => { const idx = tabOrder.indexOf(activeTab); switchTab(tabOrder[(idx - 1 + tabOrder.length) % tabOrder.length], true); };
$('#navFwd').onclick = () => { const idx = tabOrder.indexOf(activeTab); switchTab(tabOrder[(idx + 1) % tabOrder.length], true); };
$('#navReplay').onclick = () => { selectRole(selected, { sound: true }); };

$('#sfxToggle').onclick = () => {
  const next = !SoundEngine.isEnabled();
  SoundEngine.setEnabled(next);
  $('#sfxToggle').setAttribute('aria-pressed', String(next));
  $('#sfxIconOn').style.display = next ? 'block' : 'none';
  $('#sfxIconOff').style.display = next ? 'none' : 'block';
  if (next) SoundEngine.playUiTick();
};

$('#clueToggle').onclick = () => { $('#clueBox').hidden = !$('#clueBox').hidden; SoundEngine.playUiTick(); };
$('#copyCodeBtn').onclick = () => {
  const ta = document.createElement('textarea');
  ta.value = $('#codeContent').textContent;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  $('#copyCodeBtn').textContent = 'Copied ✓';
  SoundEngine.playUiTick();
  setTimeout(() => { $('#copyCodeBtn').textContent = 'Copy'; }, 1400);
};

$$('#chFilters .cfilter').forEach(b => {
  b.onclick = () => {
    $$('#chFilters .cfilter').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderCommunity(b.dataset.ch);
    SoundEngine.playUiTick();
  };
});

$('#reserveBtn').onclick = () => {
  const on = $('#reserveBtn').getAttribute('aria-pressed') === 'true';
  $('#reserveBtn').setAttribute('aria-pressed', String(!on));
  $('#reserveBtn').textContent = !on ? 'Preview selected ✓' : 'Try reservation →';
  SoundEngine.playDetentTick(!on ? 18 : 6, 2, 20);
};

// Live SLA countdown
slaInterval = setInterval(() => {
  slaSeconds = slaSeconds > 0 ? slaSeconds - 1 : 899;
  const m = String(Math.floor(slaSeconds / 60)).padStart(2, '0');
  const s = String(slaSeconds % 60).padStart(2, '0');
  $('#slaTimer').textContent = `SLA ${m}:${s}`;
}, 1000);

$$('[data-comm-cat]').forEach(btn => {
  btn.addEventListener('click', () => {
    const cat = btn.dataset.commCat;
    $$('[data-comm-cat]').forEach(b => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    $$('.collab-card').forEach(card => {
      card.hidden = cat !== 'all' && card.dataset.commCat !== cat;
    });
    SoundEngine.playUiTick();
  });
});

// 04. Initialize Reusable GlobalLogoWall
const logoWallRoot = $('#shared-around-world');
if (logoWallRoot && window.GlobalLogoWall) new window.GlobalLogoWall(logoWallRoot);

// 06. Meet Pathwisse: Student & Professional Interactive Bands
const partnerContent = {
  student: {
    band1Title: 'Learn through immersive practice, not passive lectures',
    band1Desc: 'Work on authentic, real-world simulations. Face actual workplace challenges, make critical trade-offs, and receive code and design reviews without just watching videos.',
    simEyebrow: 'SIMULATION · PRODUCT & ENGINEERING',
    simTitle: 'System Bottleneck & API Gateway',
    simOpts: ['Option A: Scale queue workers', 'Option B: Add edge caching'],
    simReviewLabel: 'Mentor Review:',
    simFeedback: [
      'Queue workers help background throughput, but synchronous reads still hit origin latency.',
      'Option B reduced latency by 42% — now optimize database writes.'
    ],
    simDefault: 1,
    roadTitle: 'Personalized Roadmap',
    roadTotal: 80,
    roadDefault: 8,
    milestones: [
      '01 \u00A0Discovery & Scoping',
      '02 \u00A0Prototyping & Live Data',
      '03 \u00A0Production Deployment & Hardening'
    ],
    roadNote: 'Adjust weekly hours to update your timeline anytime.',
    band2Title: 'Start at your level, with a plan that adapts to you',
    band2Desc: 'Whether you are launching your career or pivoting roles, Pathwisse assesses your current capabilities and builds a flexible roadmap around your schedule.',
    band3Title: 'Build credible proof of what you can actually do',
    band3Desc: "Don't just collect attendance certificates. Document your reasoning, defend your design choices, and build a verified portfolio of real work reviewed by industry peers.",
    proofTitle: 'Customer Integration & Multi-Region Sync',
    proofSub: 'Verified Capability · Peer & Mentor Reviewed',
    ev: [
      'Problem definition & user constraints',
      'Working prototype & architecture design',
      'Trade-off analysis & performance validation'
    ]
  },
  pro: {
    band1Title: 'Sharpen architectural judgment on real production trade-offs',
    band1Desc: 'Step into realistic incident and scaling scenarios. Evaluate latency, cost, and reliability trade-offs and get peer-level design feedback without sitting through beginner lectures.',
    simEyebrow: 'SIMULATION · PRODUCTION SYSTEMS',
    simTitle: 'Multi-Region Failover & Cache Stampede',
    simOpts: ['Option A: Stale-while-revalidate + jitter', 'Option B: Increase DB read replicas'],
    simReviewLabel: 'Peer Review:',
    simFeedback: [
      'Option A prevents synchronized cache expiry and shields origin databases during traffic spikes.',
      'Extra read replicas add cost and lag without stopping concurrent cache misses.'
    ],
    simDefault: 0,
    roadTitle: 'Adaptive Executive Plan',
    roadTotal: 60,
    roadDefault: 6,
    milestones: [
      '01 \u00A0Architecture & Bottleneck Audit',
      '02 \u00A0Distributed State & Caching Lab',
      '03 \u00A0Production Rollout & Review'
    ],
    roadNote: 'Adjust weekly hours to fit around full-time work.',
    band2Title: 'Fit structured growth around a full-time schedule',
    band2Desc: 'Skip what you already know. Pathwisse maps your existing experience and builds a focused plan around your weekly availability.',
    band3Title: 'Turn shipped decisions into portable, reviewed proof',
    band3Desc: 'Go beyond bullet points on a CV. Capture your architecture notes, trade-off memos, and reviewed deliverables in a portfolio built for technical and leadership conversations.',
    proofTitle: 'High-Throughput Order & Webhook Pipeline',
    proofSub: 'Verified Capability · Principal Peer Reviewed',
    ev: [
      'Latency budget & failure-mode analysis',
      'Idempotent queue & retry implementation',
      'Post-incident review & SLA validation'
    ]
  }
};

let partnerMode = 'student';
let partnerSimIdx = 1;

function selectPartnerSim(idx) {
  const c = partnerContent[partnerMode];
  partnerSimIdx = idx;
  $$('[data-psim-opt]').forEach(btn => {
    const active = Number(btn.dataset.psimOpt) === idx;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-checked', String(active));
    const radio = btn.querySelector('.pcard-radio');
    if (radio) radio.textContent = active ? '✓' : '';
  });
  if ($('#pSimReviewText')) $('#pSimReviewText').textContent = c.simFeedback[idx];
  const nodeA = $('#pDiagNodeA');
  const nodeB = $('#pDiagNodeB');
  if (nodeA && nodeB) {
    nodeA.setAttribute('fill', idx === 0 ? '#E6F4F0' : '#FAF9F5');
    nodeA.setAttribute('stroke', idx === 0 ? '#16856B' : '#CBD5E1');
    nodeB.setAttribute('fill', idx === 1 ? '#E6F4F0' : '#FAF9F5');
    nodeB.setAttribute('stroke', idx === 1 ? '#16856B' : '#CBD5E1');
  }
}

function updatePartnerPace() {
  const slider = $('#partnerPace');
  if (!slider) return;
  const hrs = Number(slider.value);
  const total = partnerContent[partnerMode].roadTotal;
  if ($('#partnerHours')) $('#partnerHours').textContent = `${hrs} h/wk`;
  if ($('#partnerWeeks')) $('#partnerWeeks').textContent = `${Math.ceil(total / hrs)} weeks`;
}

function updateEvidenceCounter() {
  const checked = $$('#pEvidenceList .ev-check.is-checked').length;
  if ($('#pProofCounter')) $('#pProofCounter').textContent = `${checked} / 3 evidence items documented`;
}

function setPartnerMode(mode) {
  partnerMode = mode === 'pro' ? 'pro' : 'student';
  const c = partnerContent[partnerMode];
  $$('[data-partner-mode]').forEach(btn => {
    const active = btn.dataset.partnerMode === partnerMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  if ($('#pBand1Title')) $('#pBand1Title').textContent = c.band1Title;
  if ($('#pBand1Desc')) $('#pBand1Desc').textContent = c.band1Desc;
  if ($('#pSimEyebrow')) $('#pSimEyebrow').textContent = c.simEyebrow;
  if ($('#pSimTitle')) $('#pSimTitle').textContent = c.simTitle;
  if ($('#pSimOpt0')) $('#pSimOpt0').textContent = c.simOpts[0];
  if ($('#pSimOpt1')) $('#pSimOpt1').textContent = c.simOpts[1];
  if ($('#pSimReviewLabel')) $('#pSimReviewLabel').textContent = c.simReviewLabel;
  selectPartnerSim(c.simDefault);

  if ($('#pRoadTitle')) $('#pRoadTitle').textContent = c.roadTitle;
  if ($('#partnerPace')) $('#partnerPace').value = String(c.roadDefault);
  if ($('#pMs1')) $('#pMs1').textContent = c.milestones[0];
  if ($('#pMs2')) $('#pMs2').textContent = c.milestones[1];
  if ($('#pMs3')) $('#pMs3').textContent = c.milestones[2];
  if ($('#pRoadNote')) $('#pRoadNote').textContent = c.roadNote;
  updatePartnerPace();

  if ($('#pBand2Title')) $('#pBand2Title').textContent = c.band2Title;
  if ($('#pBand2Desc')) $('#pBand2Desc').textContent = c.band2Desc;
  if ($('#pBand3Title')) $('#pBand3Title').textContent = c.band3Title;
  if ($('#pBand3Desc')) $('#pBand3Desc').textContent = c.band3Desc;
  if ($('#pProofTitle')) $('#pProofTitle').textContent = c.proofTitle;
  if ($('#pProofSub')) $('#pProofSub').innerHTML = `<span class="pcard-vdot">✓</span> ${escapeHTML(c.proofSub)}`;
  c.ev.forEach((txt, i) => {
    const el = $('#pEv' + i);
    if (el) el.textContent = txt;
  });
}

$$('[data-partner-mode]').forEach(btn => {
  btn.addEventListener('click', () => {
    setPartnerMode(btn.dataset.partnerMode);
    SoundEngine.playUiTick();
  });
});
$$('[data-psim-opt]').forEach(btn => {
  btn.addEventListener('click', () => {
    selectPartnerSim(Number(btn.dataset.psimOpt));
    SoundEngine.playUiTick();
  });
});
$('#partnerPace')?.addEventListener('input', () => {
  updatePartnerPace();
  SoundEngine.playUiTick();
});
$$('#pEvidenceList .ev-check').forEach(btn => {
  btn.addEventListener('click', () => {
    const next = !btn.classList.contains('is-checked');
    btn.classList.toggle('is-checked', next);
    btn.setAttribute('aria-pressed', String(next));
    updateEvidenceCounter();
    SoundEngine.playUiTick();
  });
});
setPartnerMode('student');

// Subtle Scroll Reveal (respects reduced-motion)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.remove('is-pending');
        obs.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -60px 0px', threshold: 0.05 });
  $$('[data-reveal]').forEach(el => {
    if (el.getBoundingClientRect().top > window.innerHeight * 0.95) {
      el.classList.add('is-pending');
      obs.observe(el);
    }
  });
}

// Initialize Hero Illustration, Fader and Workspace Role
initPotentialArch();
faderApi = initPaceFader();
selectRole('pm');

/* ==========================================================================
   7. Interactive Glyph-to-Icon Hover Trail + 3.1s Landing Intro Wave
   ========================================================================== */
(function initGlyphHoverTrail() {
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const glyphIcons = {
    discovery: [
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#133263"/><circle cx="24" cy="24" r="15.5" fill="#FAFCFE" stroke="#B8C8E4" stroke-width="2"/><path d="M31.5 16.5 26 26l-9.5 5.5L22 22l9.5-5.5Z" fill="#2957DC"/><path d="M22 22 16.5 31.5 26 26l-4-4Z" fill="#133263"/><circle cx="24" cy="24" r="2.6" fill="#FEA63F" stroke="#133263" stroke-width="1.4"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><ellipse cx="24" cy="41" rx="11" ry="3.5" fill="#EDF3FF"/><path d="M24 6c-8.3 0-15 6.6-15 14.8 0 10.2 12.6 18.8 14.1 19.8.6.4 1.2.4 1.8 0C26.4 39.6 39 31 39 20.8 39 12.6 32.3 6 24 6Z" fill="#133263"/><circle cx="24" cy="20.5" r="6.5" fill="#FEA63F" stroke="#FAFCFE" stroke-width="2.2"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M17 14v-3.5A3.5 3.5 0 0 1 20.5 7h7A3.5 3.5 0 0 1 31 10.5V14" stroke="#133263" stroke-width="3.2" stroke-linecap="round"/><rect x="6" y="14" width="36" height="25" rx="6.5" fill="#2957DC"/><rect x="19" y="21.5" width="10" height="6.5" rx="2.5" fill="#FEA63F" stroke="#FAFCFE" stroke-width="1.6"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="m30.5 30.5 9.5 9.5" stroke="#133263" stroke-width="5.5" stroke-linecap="round"/><circle cx="21" cy="21" r="14" fill="#2957DC"/><circle cx="21" cy="21" r="10" fill="#EDF3FF"/><circle cx="23.5" cy="23.5" r="3" fill="#FEA63F"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#133263"/><circle cx="24" cy="24" r="13.5" fill="#FAFCFE"/><circle cx="24" cy="24" r="8.5" fill="#EDF3FF" stroke="#2957DC" stroke-width="1.5"/><circle cx="24" cy="24" r="4.2" fill="#FEA63F" stroke="#133263" stroke-width="1.6"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="21.5" y="7" width="5" height="34" rx="2.5" fill="#133263"/><path d="M10 11h23l6 5.5-6 5.5H10a2.5 2.5 0 0 1-2.5-2.5v-6A2.5 2.5 0 0 1 10 11Z" fill="#2957DC" stroke="#133263" stroke-width="1.6"/><path d="M38 25H15l-6 5.5 6 5.5h23a2.5 2.5 0 0 0 2.5-2.5v-6A2.5 2.5 0 0 0 38 25Z" fill="#FEA63F"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M13 35C13 24 35 24 35 13" stroke="#2957DC" stroke-width="4" stroke-linecap="round"/><circle cx="13" cy="35" r="7" fill="#133263" stroke="#FAFCFE" stroke-width="2"/><circle cx="35" cy="13" r="7.5" fill="#FEA63F" stroke="#133263" stroke-width="2"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="20" r="14" fill="#133263"/><circle cx="24" cy="20" r="10.2" fill="#EDF3FF"/><path d="m24 12.5 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7 2.2-4.6Z" fill="#FEA63F" stroke="#133263" stroke-width="1.3"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="16.5" cy="24" r="10.5" fill="#2957DC"/><circle cx="16.5" cy="24" r="5" fill="#FAFCFE"/><rect x="24" y="21" width="18" height="6" rx="3" fill="#133263"/><rect x="33" y="26" width="4.5" height="7" rx="2" fill="#FEA63F"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#EDF3FF"/><circle cx="24" cy="24" r="12" fill="#2957DC" stroke="#133263" stroke-width="2"/></svg>`
    ],
    building: [
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="5" y="9" width="38" height="30" rx="9" fill="#133263"/><path d="M18 18 11.5 24 18 30M30 18l6.5 6-6.5 6" stroke="#FAFCFE" stroke-width="3.2" stroke-linecap="round"/><path d="m26.5 16-5 16" stroke="#FEA63F" stroke-width="3.2" stroke-linecap="round"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 6c-7.7 0-14 6.1-14 13.7 0 4.8 2.5 8.8 6.2 11.3 1 .7 1.8 1.8 1.8 3h12c0-1.2.8-2.3 1.8-3 3.7-2.5 6.2-6.5 6.2-11.3C38 12.1 31.7 6 24 6Z" fill="#FEA63F"/><rect x="17.5" y="33.5" width="13" height="5" rx="2.5" fill="#133263"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M14 14h6.5a4 4 0 1 1 7 0H34a4 4 0 0 1 4 4v6.5a4 4 0 1 1 0 7V38a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-6.5a4 4 0 1 0 0-7V18a4 4 0 0 1 4-4Z" fill="#2957DC"/><circle cx="24" cy="11.5" r="4" fill="#FEA63F"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M39 9c-7.5.5-15.5 4.5-21.5 10.5L13 24l11 11 4.5-4.5C34.5 24.5 38.5 16.5 39 9Z" fill="#133263"/><circle cx="27.5" cy="20.5" r="4.2" fill="#EDF3FF" stroke="#FEA63F" stroke-width="2"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 5c1.8 10.5 6.5 15.2 17 17-10.5 1.8-15.2 6.5-17 17-1.8-10.5-6.5-15.2-17-17 10.5-1.8 15.2-6.5 17-17Z" fill="#FEA63F" stroke="#133263" stroke-width="1.8"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 31 8 23l16-8 16 8-16 8Z" fill="#133263" transform="translate(0 7)"/><path d="M24 24 8 16l16-8 16 8-16 8Z" fill="#2957DC" stroke="#FAFCFE" stroke-width="1.5"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="9" y="10" width="30" height="21" rx="4" fill="#133263"/><rect x="12.5" y="13.5" width="23" height="14" rx="2" fill="#2957DC"/><path d="m16 19 3.5 3-3.5 3M22 25h6" stroke="#FEA63F" stroke-width="2.2" stroke-linecap="round"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="14" fill="#133263"/><circle cx="24" cy="24" r="7.5" fill="#FEA63F" stroke="#FAFCFE" stroke-width="2.2"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M13 9h22v11c0 6.1-4.9 11-11 11s-11-4.9-11-11V9Z" fill="#FEA63F" stroke="#133263" stroke-width="1.8"/><rect x="15" y="36" width="18" height="5" rx="2.5" fill="#133263"/></svg>`,
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#FFF4E5"/><circle cx="24" cy="24" r="10" fill="#FEA63F" stroke="#133263" stroke-width="1.8"/></svg>`
    ]
  };

  const phrases = $$('.glyph-phrase');
  const allSlots = [];
  const introTimers = [];
  let introRunning = false;

  const cancelIntro = (exceptSlot) => {
    if (!introRunning) return;
    introRunning = false;
    while (introTimers.length) clearTimeout(introTimers.pop());
    allSlots.forEach(s => { if (s !== exceptSlot) s.classList.remove('is-active'); });
  };

  phrases.forEach(phrase => {
    const iconSet = glyphIcons[phrase.dataset.glyphTheme] || glyphIcons.discovery;
    const text = phrase.textContent;
    const frag = document.createDocumentFragment();
    let iconIdx = 0;

    for (const ch of text) {
      if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); continue; }
      const slot = document.createElement('span');
      slot.className = 'glyph-slot';
      slot.innerHTML = `<span class="glyph-char">${escapeHTML(ch)}</span><span class="glyph-icon" aria-hidden="true">${iconSet[iconIdx % iconSet.length]}</span>`;
      iconIdx++;

      let exitTimer = null;
      const activate = () => { if (!prefersReduced.matches) { clearTimeout(exitTimer); slot.classList.add('is-active'); } };
      const scheduleOff = d => { clearTimeout(exitTimer); exitTimer = setTimeout(() => slot.classList.remove('is-active'), d); };

      slot.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { cancelIntro(slot); activate(); } });
      slot.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') scheduleOff(400); });
      slot.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { cancelIntro(slot); activate(); scheduleOff(850); } });

      allSlots.push(slot);
      frag.appendChild(slot);
    }
    phrase.textContent = '';
    phrase.appendChild(frag);
  });

  const playLandingWave = () => {
    if (prefersReduced.matches || !allSlots.length) return;
    introRunning = true;
    allSlots.forEach((slot, i) => {
      const enterAt = 350 + i * 110;
      introTimers.push(setTimeout(() => { if (introRunning) slot.classList.add('is-active'); }, enterAt));
      introTimers.push(setTimeout(() => {
        if (!introRunning) return;
        slot.classList.remove('is-active');
        if (i === allSlots.length - 1) introRunning = false;
      }, enterAt + 520));
    });
  };

  if (document.readyState === 'complete') playLandingWave();
  else window.addEventListener('load', playLandingWave, { once: true });
})();

/* ==========================================================================
   8. FAQ Accordion (Simultaneous Collapse & Expand + Keyboard Navigation)
   ========================================================================== */
(function initFaqAccordion() {
  const items = $$('.faq-item');
  const triggers = $$('.faq-trigger');
  if (!items.length || !triggers.length) return;

  const setOpen = (targetItem) => {
    items.forEach(item => {
      const btn = item.querySelector('.faq-trigger');
      const isTarget = item === targetItem;
      const shouldOpen = isTarget ? !item.classList.contains('is-open') : false;
      item.classList.toggle('is-open', shouldOpen);
      if (btn) btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    });
  };

  triggers.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      SoundEngine.playUiTick();
      setOpen(btn.closest('.faq-item'));
    });
    btn.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowDown') nextIdx = (idx + 1) % triggers.length;
      else if (e.key === 'ArrowUp') nextIdx = (idx - 1 + triggers.length) % triggers.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = triggers.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        triggers[nextIdx].focus();
      }
    });
  });
})();

/* ==========================================================================
   9. Pre-Footer Human Transformation Continuous Animation
   ========================================================================== */
(function initPrefooterArch() {
  const visual = $('#prefooterArch');
  if (!visual) return;

  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    visual.dataset.stage = '5';
    return;
  }

  let stage = 1;
  let timer = null;
  visual.dataset.stage = '1';

  const start = () => {
    if (timer) return;
    timer = setInterval(() => {
      stage = stage >= 5 ? 1 : stage + 1;
      visual.dataset.stage = String(stage);
    }, 1800);
  };

  const stop = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
  };

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => (e.isIntersecting ? start() : stop()));
    }, { threshold: 0.15 });
    obs.observe(visual);
  } else {
    start();
  }
})();
