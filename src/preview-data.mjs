export const previews = {
  pm: {
    name: 'Product Manager',
    core: 'Product Manager',
    slug: 'pm',
    skills: ['User Research', 'Prioritization', 'PRDs & Specs', 'Metrics'],
    project: 'Fix a 30-day onboarding drop-off',
    description: 'Diagnose funnel friction, write a focused PRD, and ship a measurable experiment.',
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
      fb: 'Spot on! Isolating the exact step and cohort prevents guessing and speeds up recovery.'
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
    project: 'Build a GTM launch campaign',
    description: 'Craft sharp positioning, model acquisition channels, and launch a high-converting funnel.',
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
      fb: 'Correct! High CTR with flat conversion almost always signals a landing page message mismatch.'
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
    project: 'Build a knowledge assistant',
    description: 'Connect documents to an AI assistant and test its answers against source evidence.',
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
      fb: 'Exactly right! Fixing retrieval recall and measuring it with an eval suite prevents hallucinations.'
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
