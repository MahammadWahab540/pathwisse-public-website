// Pathwisse Resources, pricing, contact and experience pages.
// Ported from the approved "Pathwisse Resources preview" prototype. Pure functions over a Fetch-style request;
// the data store, mailer and rate limiter are injected (see ./resources-runtime.mjs).
  // ../site/src/resources/model.mjs
  var ORIGIN = "https://pathwisse.com";
  var sections = [
    { slug: "articles", title: "Articles", line: "Educational insights, career guidance and practical knowledge.", art: "steps", template: "explainer" },
    { slug: "perspectives", title: "Perspectives", line: "Arguments we are willing to sign, each with the best case against.", art: "split", template: "opinion" },
    { slug: "future-of-work", title: "The Future of Work", line: "Emerging careers, shifting tools and changing industries.", art: "layers", template: "explainer" },
    { slug: "career-guides", title: "Career Guides", line: "What to do next, in an order you can follow.", art: "route", template: "guide" },
    { slug: "research", title: "Research & Insights", line: "What published evidence says, and what it does not.", art: "dots", template: "research" },
    { slug: "playbooks", title: "Playbooks", line: "Frameworks and templates to use on your own decisions.", art: "grid", template: "playbook" },
    { slug: "community-stories", title: "Community Stories", line: "Lessons from people doing the work. Published only with consent.", art: "orbit", template: "story" }
  ];
  var section = (s) => sections.find((x) => x.slug === s);
  var stages = [
    { id: "student", path: "show-your-work", need: "I’m studying or looking for my first job", hint: "Show what you can do before you have experience", label: "I am studying", reason: "for people still studying" },
    { id: "working", path: "work-with-ai", need: "I have a job and AI is changing it", hint: "See which parts of your work are likely to move", label: "I am working", reason: "for people already in a job" },
    { id: "switching", path: "find-a-direction", need: "I want to change direction", hint: "Compare paths before you commit to one", label: "I am changing direction", reason: "for people changing direction" },
    { id: "curious", label: "Just curious", reason: "as a place to start" }
  ];
  var careerLinks = {
    "product-manager": "Product Manager",
    "growth-marketing": "Growth & Marketing",
    "ai-engineer": "AI Engineer"
  };
  var skillLinks = {
    "user-research": "User research",
    prioritization: "Prioritisation",
    metrics: "Metrics",
    positioning: "Positioning",
    copywriting: "Copywriting",
    "structured-problem-solving": "Structured problem solving",
    "data-storytelling": "Data storytelling",
    "ai-and-systems": "AI & systems",
    experimentation: "Experimentation",
    evaluation: "Evaluation"
  };
  var widgetNames = ["tasks", "churn", "matrix", "pace"];
  var statuses = ["draft", "in_review", "approved", "scheduled", "published", "archived"];
  var roles = ["reader", "author", "editor", "admin"];
  var rank = (r) => Math.max(0, roles.indexOf(r));
  var reserved = ["new", "share", "confirm", "unsubscribe"];
  var AppError = class extends Error {
    constructor(status2, message) {
      super(message);
      this.status = status2;
    }
  };
  var fail = (status2, message) => {
    throw new AppError(status2, message);
  };
  var slugOk = (s) => typeof s === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 100 && !reserved.includes(s);
  var emailOk = (s) => typeof s === "string" && s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  var text = (v, max, name, required = false) => {
    if (v === void 0 || v === null || v === "") return required ? fail(400, `${name} is required`) : "";
    if (typeof v !== "string" || v.length > max) fail(400, `${name} must be text of at most ${max} characters`);
    const t = v.trim();
    if (required && !t) fail(400, `${name} is required`);
    return t;
  };
  var list = (v, max, name, allowed) => {
    if (v === void 0 || v === null) return [];
    if (!Array.isArray(v) || v.length > max || v.some((x) => typeof x !== "string" || !x.trim() || x.length > 120)) fail(400, `${name} must be a list of up to ${max} short values`);
    if (allowed && v.some((x) => !allowed.includes(x))) fail(400, `${name} has an unknown value`);
    return [...new Set(v.map((x) => x.trim()))];
  };
  var sourceList = (v) => {
    if (v === void 0 || v === null) return [];
    if (!Array.isArray(v) || v.length > 30) fail(400, "sources must be a list");
    return v.map((s) => {
      const url = text(s?.url, 500, "source url", true);
      if (!/^https:\/\/[^\s"<>]+$/.test(url)) fail(400, "source links must start with https://");
      return { title: text(s.title, 300, "source title", true), publisher: text(s.publisher, 160, "source publisher", true), year: Number.isInteger(s.year) ? s.year : null, url };
    });
  };
  var pieceHref = (p) => `/resources/${p.category}/${p.slug}`;
  var isLive = (p, at = (/* @__PURE__ */ new Date()).toISOString()) => p.status === "published" || p.status === "scheduled" && !!p.publish_at && Date.parse(p.publish_at) <= Date.parse(at);
  var liveDate = (p) => (p.published_at || p.publish_at || p.created_at || "").slice(0, 10);

  // ../site/src/resources/markdown.mjs
  var e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var anchor = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
  var safeUrl = (u) => /^https:\/\/[^\s]+$/.test(u) || /^\/(?!\/)[^\s]*$/.test(u) || /^#[a-z0-9-]+$/.test(u);
  var safeImg = (u) => /^\/resources\/(?:media\/[a-z0-9-]+|art\/[a-z0-9-]+\.svg)$/.test(u);
  function inline(src) {
    return e(src).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, u) => safeImg(u) ? `<img src="${u}" alt="${alt}" loading="lazy" decoding="async">` : m).replace(/\[\^(\d{1,2})\]/g, '<sup><a href="#source-$1" aria-label="Source $1">$1</a></sup>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, u) => safeUrl(u.replace(/&amp;/g, "&")) ? `<a href="${u}"${u.startsWith("https:") ? ' rel="noopener noreferrer"' : ""}>${label}</a>` : label).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  }
  var plain = (md) => String(md ?? "").replace(/^:::.*$|^::widget.*$/gm, " ").replace(/\[\^\d+\]/g, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#>*`|_-]+/g, " ").replace(/\s+/g, " ").trim();
  var blocks = {
    chart(title, lines, n) {
      const [name = "Chart", unit = "", source = ""] = title.split("|").map((s) => s.trim());
      const rows2 = lines.map((l) => l.split("|").map((s) => s.trim())).filter((r) => r.length === 2 && r[0] && /^-?\d+(\.\d+)?$/.test(r[1])).map(([l, v]) => [l, Number(v)]);
      if (!rows2.length) return "";
      const max = Math.max(...rows2.map((r) => Math.abs(r[1]))) || 1;
      return `<figure class="r-chart" data-chart><figcaption><strong>${e(name)}</strong><span>${e([unit, source].filter(Boolean).join(" \xB7 "))}</span></figcaption>
<div class="r-seg" role="group" aria-label="View"><button type="button" data-chart-view="bars" aria-pressed="true">Bars</button><button type="button" data-chart-view="sorted" aria-pressed="false">Largest first</button><button type="button" data-chart-view="table" aria-pressed="false">Table</button></div>
<ul class="r-bars">${rows2.map(([l, v], i) => `<li data-i="${i}" data-v="${v}"><span>${e(l)}</span><i style="--w:${Math.round(Math.abs(v) / max * 1e3) / 10}%"></i><b>${v}</b></li>`).join("")}</ul>
<table hidden><caption class="sr">${e(name)}</caption><thead><tr><th scope="col">Item</th><th scope="col">${e(unit || "Value")}</th></tr></thead><tbody>${rows2.map(([l, v]) => `<tr><th scope="row">${e(l)}</th><td>${v}</td></tr>`).join("")}</tbody></table></figure>`;
    },
    figures(title, lines) {
      const rows2 = lines.map((l) => l.split("|").map((s) => s.trim())).filter((r) => r.length === 2);
      return rows2.length ? `<dl class="r-figures">${rows2.map(([v, l]) => `<div><dt>${inline(l)}</dt><dd>${inline(v)}</dd></div>`).join("")}</dl>` : "";
    },
    checklist(title, lines, n) {
      const items = lines.map((l) => l.replace(/^[-*]\s+/, "").trim()).filter(Boolean);
      return items.length ? `<fieldset class="r-checklist" data-steps="${anchor(title || "list-" + n)}"><legend>${e(title || "Checklist")}</legend>${items.map((i) => `<label><input type="checkbox"> <span>${inline(i)}</span></label>`).join("")}<p role="status" data-steps-status></p></fieldset>` : "";
    },
    qa(title, lines) {
      return `<div class="r-qa"><h3 id="${anchor(title)}">${inline(title)}</h3>${lines.join("\n").split(/\n\s*\n/).filter((x) => x.trim()).map((x) => `<p>${inline(x.replace(/\n/g, " "))}</p>`).join("")}</div>`;
    }
  };
  function headings(md) {
    return String(md ?? "").split("\n").flatMap((l) => {
      const m = l.match(/^## (.+)/) || l.match(/^:::qa (.+)/);
      return m ? [{ id: anchor(m[1]), title: m[1] }] : [];
    });
  }
  function render(md, widgets2 = {}) {
    const lines = String(md ?? "").replace(/\r/g, "").split("\n");
    const out2 = [];
    let i = 0, n = 0;
    const take = (re) => {
      const got = [];
      while (i < lines.length && re.test(lines[i])) got.push(lines[i++]);
      return got;
    };
    while (i < lines.length) {
      const line = lines[i];
      let m;
      if (!line.trim()) {
        i++;
        continue;
      }
      if (m = line.match(/^:::(chart|figures|checklist|qa)\s*(.*)$/)) {
        i++;
        const inner = [];
        while (i < lines.length && lines[i].trim() !== ":::") inner.push(lines[i++]);
        i++;
        out2.push(blocks[m[1]](m[2].trim(), inner, n++));
        continue;
      }
      if (m = line.match(/^::widget\s+([a-z]+)\s*$/)) {
        if (widgetNames.includes(m[1]) && widgets2[m[1]]) out2.push(widgets2[m[1]](`w-${n++}`));
        i++;
        continue;
      }
      if (m = line.match(/^(#{2,3})\s+(.+)$/)) {
        out2.push(`<h${m[1].length} id="${anchor(m[2])}">${inline(m[2])}</h${m[1].length}>`);
        i++;
        continue;
      }
      if (/^>\s?/.test(line)) {
        out2.push(`<blockquote><p>${inline(take(/^>\s?/).map((l) => l.replace(/^>\s?/, "")).join(" "))}</p></blockquote>`);
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        out2.push(`<ul>${take(/^[-*]\s+/).map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ""))}</li>`).join("")}</ul>`);
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        out2.push(`<ol>${take(/^\d+\.\s+/).map((l) => `<li>${inline(l.replace(/^\d+\.\s+/, ""))}</li>`).join("")}</ol>`);
        continue;
      }
      const para = [lines[i++]];
      while (i < lines.length && lines[i].trim() && !/^(:::|::widget|#{2,3}\s|>|[-*]\s|\d+\.\s)/.test(lines[i])) para.push(lines[i++]);
      out2.push(`<p>${inline(para.join(" "))}</p>`);
    }
    return out2.join("\n");
  }

  // ../site/src/resources/content.mjs
  var piece = (o) => ({ reviewed: false, ...o });
  var authors = [
    {
      "slug": "careers-desk",
      "name": "Careers Desk",
      "role": "Editorial team",
      "bio": "Writes about choosing, entering and changing careers, across industries.",
      "standard": "Advice states who it is for and when it does not apply.",
      "kind": "desk"
    },
    {
      "slug": "work-desk",
      "name": "Work & Technology Desk",
      "role": "Editorial team",
      "bio": "Follows how tools change the tasks inside jobs, not only job titles.",
      "standard": "Forecasts are attributed. We do not add our own numbers to them.",
      "kind": "desk"
    },
    {
      "slug": "research-desk",
      "name": "Research Desk",
      "role": "Editorial team",
      "bio": "Reads reports so the limits travel with the headline figures.",
      "standard": "Every figure links to its publisher.",
      "kind": "desk"
    },
    {
      "slug": "practice-desk",
      "name": "Practice Desk",
      "role": "Editorial team",
      "bio": "Turns ideas into templates, exercises and checklists.",
      "standard": "A playbook must produce something you can show another person.",
      "kind": "desk"
    }
  ];
  var topics = [
    {
      "slug": "ai-and-tasks",
      "title": "AI and the shape of jobs",
      "question": "Which parts of my work change first?"
    },
    {
      "slug": "proof-of-skill",
      "title": "Proof over certificates",
      "question": "How would someone know I can do this?"
    },
    {
      "slug": "first-job",
      "title": "The first job",
      "question": "How do I get experience without experience?"
    },
    {
      "slug": "changing-direction",
      "title": "Changing direction",
      "question": "What can I carry with me?"
    }
  ];
  var paths = [
    {
      "slug": "find-a-direction",
      "title": "Find a direction",
      "line": "From a vague interest to one thing to try this week.",
      "items": [
        "choose-a-role-by-its-week",
        "the-skills-you-already-have",
        "the-two-role-test"
      ]
    },
    {
      "slug": "work-with-ai",
      "title": "Make sense of AI at work",
      "line": "Tasks first, then the evidence, then an argument.",
      "items": [
        "a-job-is-a-bundle-of-tasks",
        "what-exposure-means",
        "learn-the-work-before-the-tool"
      ]
    },
    {
      "slug": "show-your-work",
      "title": "Show your work",
      "line": "Turn effort into something a stranger can judge.",
      "items": [
        "certificates-are-receipts",
        "the-one-page-decision-record",
        "first-job-without-experience"
      ]
    }
  ];
  var weekly = {
    "label": "This week’s question",
    "question": "Should a first-year student specialise early?",
    "sides": [
      {
        "id": "early",
        "label": "Yes, pick a lane",
        "against": "The case against you: early choices are made with the least information, and many roles reward people who combine fields. A narrow start can be expensive to leave."
      },
      {
        "id": "late",
        "label": "No, stay broad",
        "against": "The case against you: breadth without depth gives an employer nothing to judge. Going deep once teaches what competence feels like, even if you later move."
      }
    ],
    "next": "choose-a-role-by-its-week"
  };
  var tasksByRole = {
    "Nurse": [
      "Record observations",
      "Draft a handover note",
      "Notice a patient getting worse",
      "Explain a treatment to a family",
      "Order routine supplies",
      "Decide when to escalate"
    ],
    "Teacher": [
      "Draft a worksheet",
      "Mark a short quiz",
      "Notice who is lost",
      "Plan next week’s lessons",
      "Speak with a worried parent",
      "Decide what to reteach"
    ],
    "Accountant": [
      "Reconcile transactions",
      "Draft a monthly summary",
      "Question an unusual entry",
      "Advise on a cash decision",
      "Chase missing receipts",
      "Sign off the accounts"
    ],
    "Marketer": [
      "Draft ad copy variants",
      "Pull campaign figures",
      "Interview a customer",
      "Choose what not to say",
      "Schedule posts",
      "Defend a budget"
    ],
    "Site engineer": [
      "Update the progress log",
      "Check a drawing for clashes",
      "Inspect work on site",
      "Resolve a safety concern",
      "Draft a materials order",
      "Approve a change"
    ],
    "Designer": [
      "Produce layout variations",
      "Resize assets",
      "Watch someone use a prototype",
      "Frame the real problem",
      "Write interface text",
      "Argue for the user"
    ]
  };
  var pieces = [
    piece({
      slug: "a-job-is-a-bundle-of-tasks",
      category: "future-of-work",
      format: "Explainer",
      author: "work-desk",
      date: "2026-12-10",
      featured: true,
      title: "Your job will not change all at once. It will change task by task.",
      question: "Which parts of my work change first?",
      dek: "A title stays the same for years while the work inside it is quietly rearranged. Look at the tasks and you can see where to put your effort.",
      takeaway: "List your tasks, mark which ones a tool can draft and which ones you must own, then practise the second group.",
      audience: ["working", "curious", "switching"],
      topics: ["ai-and-tasks"],
      careers: ["product-manager", "growth-marketing"],
      skills: ["ai-and-systems", "structured-problem-solving"],
      tags: ["automation", "tasks"],
      body: `Ask someone whether software will take their job and you get a yes-or-no argument about a title. But nobody does a title. A nurse checks, records, explains, escalates and comforts. An accountant reconciles, questions, advises and signs. Each of those is a different kind of work, and tools reach them unevenly.

## Sort before you predict

Take one ordinary week and write down what you actually did. Then ask three things of each task. Could a tool produce a first version? Who has to check it? Who answers for it when it is wrong? The last question matters most, because responsibility moves far more slowly than capability.

::widget tasks

The mix you just made is not a forecast. It is your own judgement, laid out where you can argue with it. Show it to a colleague. The tasks you disagree about are the interesting ones.

## What to do with the mix

- For tasks a tool can draft: learn to specify and check them. Checking is a skill, and it needs you to know what good looks like.
- For tasks you must own: practise them deliberately and keep examples of your decisions.
- For tasks nobody should be doing: propose removing them. That is often the most visible improvement you can make.

> A title describes where you sit. Tasks describe what you can do.

## Why this view is useful to students

You do not need a job to do this. Read three descriptions of a role you want, pull out the verbs, and sort them. You will learn which abilities to show first, and which ones employers may expect you to delegate to software with care.`
    }),
    piece({
      slug: "what-exposure-means",
      category: "research",
      format: "Research summary",
      author: "research-desk",
      date: "2026-12-08",
      title: "“Exposed to AI” does not mean “about to disappear”",
      question: "Is my occupation at risk?",
      dek: "The International Labour Organization estimates that one in four workers are in occupations with some exposure to generative AI. Here is what that word measures.",
      takeaway: "Exposure describes tasks a system could affect. It is not a count of jobs that will be lost.",
      audience: ["working", "student", "curious"],
      topics: ["ai-and-tasks"],
      sources: [{ "title": "Generative AI and jobs: A refined global index of occupational exposure (Working Paper 140)", "publisher": "International Labour Organization", "year": 2025, "url": "https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure" }],
      skills: ["evaluation"],
      tags: ["automation", "clerical"],
      method: "A summary of one published working paper. We did not rerun the analysis. The index estimates how far tasks could be affected, not what employers will do.",
      body: `In its 2025 index, the ILO scores occupations by how far their tasks could be affected by generative AI. Globally, about one worker in four is in an occupation with some exposure. A much smaller share, 3.3% of employment, falls in the highest category.

## Where the exposure sits

Clerical occupations remain the most exposed. The highest category also differs by sex: 4.7% of women’s employment against 2.4% of men’s, a reminder that who holds which tasks shapes who feels the change.

## What the figure cannot tell you

- It does not say when any of this happens. Adoption depends on cost, regulation, trust and whether organisations redesign work.
- It does not describe your employer. Two people with one title can have very different weeks.
- It does not say the remaining work is easier. Checking machine output can demand more expertise, not less.

Read exposure as a prompt to look at tasks, then look at your own.

:::figures
1 in 4 | workers globally in an occupation with some exposure[^1]
3.3% | of global employment in the highest exposure category[^1]
:::

:::chart Highest exposure category, by sex | % of employment | ILO, 2025
Women | 4.7
Men | 2.4
All workers | 3.3
:::`
    }),
    piece({
      slug: "jobs-created-and-displaced",
      category: "research",
      format: "Research summary",
      author: "research-desk",
      date: "2026-12-03",
      title: "Of every 100 jobs today, employers expect churn in both directions",
      question: "Will there be more jobs or fewer?",
      dek: "The World Economic Forum’s 2025 report expects new roles equal to 14% of current employment and displacement equal to 8% by 2030.",
      takeaway: "Plan for movement between roles, not only for loss or growth.",
      audience: ["student", "working", "switching", "curious"],
      topics: ["ai-and-tasks", "changing-direction"],
      sources: [{ "title": "The Future of Jobs Report 2025", "publisher": "World Economic Forum", "year": 2025, "url": "https://www.weforum.org/publications/the-future-of-jobs-report-2025/" }],
      skills: ["data-storytelling"],
      tags: ["jobs", "forecast"],
      method: "A summary of an employer survey. These are stated expectations for 2025 to 2030, not measured outcomes, and coverage differs by economy and sector.",
      body: `The report draws on a survey of more than 1,000 employers. It expects 170 million jobs to be created and 92 million displaced between 2025 and 2030, a net gain of 78 million. The causes include technology, the green transition, demographics and economic pressure, so this is not an AI-only story.

::widget churn

## Skills move too

The same report finds that workers can expect 39% of their existing skills to be transformed or become outdated over the period. Human abilities such as resilience, flexibility and leadership rise in importance alongside technical ones.

## Read it with care

These are employers’ expectations, gathered at one moment, extended across economies. They are a useful map of intentions. They are not a promise about your city, sector or year of graduation.

:::figures
170m | jobs expected to be created by 2030[^1]
92m | expected to be displaced[^1]
39% | of existing skill sets transformed or outdated[^1]
63% | of employers name skills gaps as the main barrier[^1]
:::

:::chart Expected churn by 2030 | % of today’s employment | World Economic Forum, 2025
Created | 14
Displaced | 8
Net growth | 7
:::`
    }),
    piece({
      slug: "certificates-are-receipts",
      category: "perspectives",
      format: "Opinion",
      author: "careers-desk",
      date: "2026-12-09",
      title: "A certificate is a receipt. Stop presenting it as the thing you bought.",
      question: "Do certificates still matter?",
      dek: "Completion shows that you attended. The person hiring you wants to know what you can do on a day when the instructions are incomplete.",
      takeaway: "Keep the certificate, but lead with a piece of work and the decisions behind it.",
      audience: ["student", "switching"],
      topics: ["proof-of-skill", "first-job"],
      counter: "Credentials are quick to scan, comparable across candidates and, in medicine, law, aviation and other licensed fields, legally required. A portfolio takes time to review, can be coached or copied, and favours people with spare hours to build one.",
      changeMind: "Evidence that reviewers judge portfolios less consistently or less fairly than credentials for the same roles.",
      skills: ["structured-problem-solving"],
      body: `A receipt is useful. It proves a transaction happened. It does not tell you whether the meal was any good, or whether the buyer can now cook it.

Many learners collect completions because they are countable and feel like progress. Then an interviewer asks about a choice they made and why, and there is nothing to point to.

## What to show instead

- One problem, stated in your own words.
- The constraint that made it hard.
- Two options you rejected, and why.
- What happened, including what did not work.

This works for a lesson plan, a budget, a campaign, a ward handover or a bridge inspection. Judgement is visible in any field once you write down the choice.`
    }),
    piece({
      slug: "learn-the-work-before-the-tool",
      category: "perspectives",
      format: "Opinion",
      author: "work-desk",
      date: "2026-12-05",
      title: "Learn the work before you learn the tool",
      question: "Should I be learning AI tools right now?",
      dek: "Tool fluency is real and worth having. On top of weak understanding, it produces confident mistakes faster.",
      takeaway: "Spend most of your practice on judging output in your field; learn tools through real tasks.",
      audience: ["student", "working"],
      topics: ["ai-and-tasks", "proof-of-skill"],
      counter: "Tools are now part of the work, and people often learn a field faster by using them. Waiting to master fundamentals can leave a candidate behind peers who learn both at once.",
      changeMind: "Good studies showing tool-first learners judge errors in their field as well as fundamentals-first learners do.",
      skills: ["evaluation", "ai-and-systems"],
      body: `A spreadsheet did not remove the need to understand money. It removed the arithmetic and exposed who did not know which sum to run.

Newer tools do the same at a larger scale. They write the draft, the query, the plan. The scarce ability is noticing that the draft answers the wrong question.

## A practical split

Do a task once by hand, slowly. Then do it with the tool and compare. Where you cannot tell which version is better, you have found what to study next.`
    }),
    piece({
      slug: "choose-a-role-by-its-week",
      category: "career-guides",
      format: "Guide",
      author: "careers-desk",
      date: "2026-12-06",
      title: "Choose a role by its ordinary week, not its job title",
      question: "How do I know I would like a job before I have it?",
      dek: "Titles sound similar across companies and hide very different days. Four steps to find out what you would actually be doing.",
      takeaway: "Compare the weekly tasks and outputs of two roles, then try one small task from each.",
      audience: ["student", "switching"],
      topics: ["first-job", "changing-direction"],
      careers: ["product-manager", "growth-marketing", "ai-engineer"],
      skills: ["user-research", "structured-problem-solving"],
      body: `“Marketing” can mean writing all day or reading dashboards all day. “Operations” in a hospital and in a warehouse share a word and not much else.

## 1. Collect the verbs

Read five current openings for the role. Copy every verb: interview, reconcile, present, inspect, negotiate. Count the repeats.

## 2. Name what gets handed over

Every role produces things other people use. A plan, a report, a diagnosis, a design. If you would not enjoy making them often, notice that now.

## 3. Try one small piece

Give yourself two hours and make a rough version of one output. Interest that survives a dull second hour is worth more than interest in the description.

## 4. Ask someone about last Tuesday

People give polished answers about their careers and honest ones about a particular day. Ask what took longest, and what annoyed them.

:::checklist Your four steps
- Collect the verbs from five openings
- Name what the role hands over
- Spend two hours on one rough output
- Ask someone about last Tuesday
:::`
    }),
    piece({
      slug: "first-job-without-experience",
      category: "career-guides",
      format: "Guide",
      author: "careers-desk",
      date: "2026-11-28",
      title: "How to show experience before your first job",
      question: "How do I get experience without experience?",
      dek: "Employers ask for experience because they want signs of how you behave with real constraints. You can create those signs.",
      takeaway: "Do one bounded piece of work for a real person and record how it went.",
      audience: ["student"],
      topics: ["first-job", "proof-of-skill"],
      careers: ["product-manager", "growth-marketing"],
      skills: ["user-research", "prioritization"],
      body: `A project becomes convincing when somebody other than you cares about the result. A college society that needs a budget, a family business with an untidy stock list, a local clinic whose signs confuse visitors.

## Make it bounded

Agree one outcome and two weeks. Small and finished beats large and abandoned.

## Make it observable

- Write what was wrong before.
- Note what the person asked for, and what they turned out to need.
- Record what you changed after their feedback.

## Be honest about size

Say it was a two-week task for one shop. Reviewers trust a precise small claim more than a grand one.

:::checklist Before you call it done
- One person agreed the outcome and the deadline
- You wrote down what was wrong before
- You recorded what changed after feedback
- You can say honestly how small it was
:::`
    }),
    piece({
      slug: "the-skills-you-already-have",
      category: "articles",
      format: "Article",
      author: "careers-desk",
      date: "2026-12-01",
      title: "Changing careers? Inventory what travels with you",
      question: "What can I carry with me?",
      dek: "A switch feels like starting from zero because you describe your past in the language of your old industry.",
      takeaway: "Rewrite past achievements as situations and decisions, without industry words.",
      audience: ["switching", "working"],
      topics: ["changing-direction"],
      skills: ["structured-problem-solving"],
      body: `A teacher plans around thirty different starting points. A shift supervisor rebalances work when two people do not arrive. A sales assistant reads hesitation and changes the explanation. None of this is industry-specific, though it is usually described as if it were.

## Translate, do not inflate

Write one situation, what you decided and what followed. Remove the jargon. Then ask where else that situation occurs: training, coordination, customer research, quality.

## Name the gap plainly

Some things will not travel: a licence, a technical method, domain knowledge. List them. A short, honest gap list is a study plan.`
    }),
    piece({
      slug: "learning-that-fits-a-working-week",
      category: "articles",
      format: "Article",
      author: "practice-desk",
      date: "2026-11-24",
      title: "Plan learning for the week you have, not the week you wish for",
      question: "How do I keep learning while working?",
      dek: "Ambitious plans fail quietly in the second week. A smaller promise with a visible output survives.",
      takeaway: "Fix two or three sessions, give each an output, and review after two weeks.",
      audience: ["working", "student"],
      topics: ["changing-direction", "proof-of-skill"],
      skills: ["prioritization"],
      body: `Decide the hours from your calendar, then subtract one for the unexpected. Give every session a verb and an object: draft the interview questions, not \u201Cstudy research\u201D.

::widget pace

After two weeks, look at what you produced. If nothing exists, the sessions were too vague or too long. Change the plan, not your opinion of yourself.`
    }),
    piece({
      slug: "the-two-role-test",
      category: "playbooks",
      format: "Playbook",
      author: "practice-desk",
      date: "2026-12-02",
      title: "The two-role test: compare careers on what matters to you",
      question: "How do I decide between two paths?",
      dek: "Weigh the things you care about, score two options and see how much your answer depends on one assumption.",
      takeaway: "The result matters less than finding which single weight flips it.",
      audience: ["student", "switching"],
      topics: ["changing-direction", "first-job"],
      produces: "A weighted comparison of two paths, and the one assumption that would change your answer.",
      template: "# The two-role test\n\nPath A:\nPath B:\n\n| Factor | Weight 0-5 | A 1-5 | B 1-5 |\n|---|---|---|---|\n| Enjoy the weekly tasks | | | |\n| Ease of entry | | | |\n| Room to grow | | | |\n| Fits my life now | | | |\n\nWhich single weight would flip the answer?\nOne small experiment per path this week:",
      body: `Lists of pros and cons treat every line as equal. They are not. Set how much each factor matters to you, then move one slider at a time and watch for the point where the answer changes.

::widget matrix

## What a flip tells you

If a small change reverses the result, the two options are close for you. Stop analysing and run a small experiment in each. If nothing reverses it, you already had your answer.`
    }),
    piece({
      slug: "the-one-page-decision-record",
      category: "playbooks",
      format: "Template",
      author: "practice-desk",
      date: "2026-11-20",
      title: "The one-page decision record",
      question: "How do I show how I think?",
      dek: "A template for turning any piece of work into evidence of judgement. It fits on a page and works in any field.",
      takeaway: "Problem, constraint, options, choice, result, what you would change.",
      audience: ["student", "working", "switching"],
      topics: ["proof-of-skill"],
      produces: "One page that shows how you reasoned, ready to discuss in an interview or review.",
      template: "# One-page decision record\n\nDate:\nMy role:\n\n## Problem\nWhat needed to change, and for whom?\n\n## Constraint\n\n## Options considered (at least two)\n1.\n2.\n\n## Choice and reason\n\n## Result (what you observed)\n\n## Next time\n\nRemove names and confidential details before sharing.",
      body: `Fill it in within a day of the decision, while you still remember what you did not know.

- Problem: what needed to change, and for whom.
- Constraint: time, money, rules, people.
- Options: at least two you seriously considered.
- Choice: what you did and the reason.
- Result: what you observed, not what you hoped.
- Next time: one thing you would do differently.

Remove names and confidential details before showing it to anyone outside the organisation.`
    }),
    piece({
      slug: "tell-us-what-did-not-work",
      category: "community-stories",
      format: "Open call",
      author: "careers-desk",
      date: "2026-12-11",
      title: "Tell us about the attempt that did not work",
      question: "Has anyone else got stuck here?",
      dek: "We have not published community stories yet, and we will not invent them. Here is the kind we want.",
      takeaway: "Send one real situation, what you tried and what you learned. Nothing is published without your consent.",
      audience: ["curious", "student", "working", "switching"],
      topics: ["changing-direction", "first-job"],
      body: `Success stories usually begin after the confusing part. The confusing part is what another reader needs.

## Four short answers

- Where were you, and what did you want?
- What did you try first?
- What did not work?
- What would you tell someone at the same point?

Use the contact page and choose General. We will reply before using anything, and you can withdraw before publication.`
    }),
    piece({
      slug: "from-shop-floor-to-operations",
      category: "community-stories",
      format: "Illustrative story",
      author: "careers-desk",
      date: "2026-11-30",
      illustrative: true,
      title: "An illustrative story: moving from the shop floor into operations",
      question: "Can retail experience lead somewhere else?",
      dek: "A made-up scenario that shows how a community story is told here. No real person is described.",
      takeaway: "Describe one problem you noticed, what you tried, and what you could show for it.",
      audience: ["working", "switching"],
      topics: ["changing-direction"],
      skills: ["structured-problem-solving", "metrics"],
      body: `## The situation

Picture someone two years into a retail job who keeps noticing that weekend stock counts are wrong by Monday. They want to move into operations and have no title to show for it.

## What they tried first

They took an online course and listed it on a CV. Nothing happened, because the course did not show what they could do.

## What did not work

A spreadsheet that tracked every item was abandoned within a week. Nobody had time to fill it in.

## What changed

They counted only the ten items that went wrong most often, agreed a two-week trial with a supervisor, and wrote a one-page record of the result and its limits.

## What another reader can take

Start with the problem in front of you. Make it small enough that someone will actually let you try.`
    }),
    piece({
      slug: "questions-to-ask-about-a-job",
      category: "articles",
      format: "Interview",
      author: "careers-desk",
      date: "2026-12-12",
      status: "draft",
      title: "Interview template: five questions about an ordinary week",
      question: "What should I ask someone who does the job?",
      dek: "A draft that shows the interview layout. Add a real person's answers, with consent, before publishing.",
      takeaway: "Ask about a particular day, not a whole career.",
      audience: ["student", "switching"],
      topics: ["first-job"],
      body: `:::qa What took longest last Tuesday?
Answer to be recorded.
:::

:::qa What did you hand to someone else this week?
Answer to be recorded.
:::

:::qa What annoyed you?
Answer to be recorded.
:::`
    })
  ];

  // ../site/src/resources/stores.mjs
  var tables = ["members", "authors", "topics", "pieces", "revisions", "paths", "media", "saves", "progress", "subscribers", "feedback", "events", "submissions", "redirects", "settings"];
  var keys = { members: ["email"], authors: ["slug"], topics: ["slug"], paths: ["slug"], redirects: ["from_path"], settings: ["key"], saves: ["user_id", "slug"], progress: ["user_id", "slug"], subscribers: ["email"] };
  var keyOf = (t) => keys[t] || ["id"];
  var emptyMeta = () => ({ question: "", takeaway: "", audience: [], topics: [], tags: [], careers: [], skills: [], sources: [], counter: "", changeMind: "", method: "", produces: "", template: "", cover: "", coverAlt: "", seoTitle: "", seoDescription: "", illustrative: false });
  function seedData() {
    const data2 = Object.fromEntries(tables.map((t) => [t, []]));
    data2.authors = authors.map((a) => ({ slug: a.slug, name: a.name, role: a.role, bio: a.bio, standard: a.standard, kind: a.kind }));
    data2.topics = topics.map((t) => ({ slug: t.slug, title: t.title, question: t.question }));
    data2.paths = paths.map((p, i) => ({ slug: p.slug, title: p.title, line: p.line, items: p.items, published: true, position: i }));
    data2.settings = [{ key: "weekly", value: weekly }];
    data2.pieces = pieces.map((p) => {
      const at = p.date + "T03:30:00.000Z";
      const { date: date2, author: author2, status: status2 = "published", slug: slug2, category, format, title, dek, body: body2, featured = false, reviewed = false, ...rest } = p;
      const meta = { ...emptyMeta(), ...rest };
      return { id: "seed-" + slug2, slug: slug2, category, format, title, dek, body: body2, author_slug: author2, status: status2, featured, reviewed, version: 1, owner: null, publish_at: null, published_at: status2 === "published" ? at : null, created_at: at, updated_at: at, meta };
    });
    return data2;
  }
  var match = (row2, where) => Object.entries(where).every(([k, v]) => row2[k] === v);
  function memoryStore(data2 = seedData(), { onWrite, readOnly = false } = {}) {
    const writable = async () => {
      if (readOnly) throw new AppError(503, "Saving is not available yet: no database is configured.");
    };
    const done = async () => {
      if (onWrite) await onWrite(data2);
    };
    const clone = (v) => structuredClone(v);
    return {
      kind: readOnly ? "seed" : "memory",
      data: data2,
      async list(table, where = {}) {
        return clone(data2[table].filter((r) => match(r, where)));
      },
      async get(table, where) {
        const r = data2[table].find((x) => match(x, where));
        return r ? clone(r) : null;
      },
      async insert(table, row2) {
        await writable();
        if (data2[table].some((r) => keyOf(table).every((k) => r[k] !== void 0 && r[k] === row2[k])) || table === "pieces" && data2.pieces.some((r) => r.slug === row2.slug)) throw new AppError(409, "That already exists.");
        data2[table].push(clone(row2));
        await done();
        return clone(row2);
      },
      async update(table, where, patch) {
        await writable();
        const rows2 = data2[table].filter((r) => match(r, where));
        rows2.forEach((r) => Object.assign(r, clone(patch)));
        await done();
        return rows2.length;
      },
      async upsert(table, row2) {
        await writable();
        const found = data2[table].find((r) => keyOf(table).every((k) => r[k] === row2[k]));
        if (found) Object.assign(found, clone(row2));
        else data2[table].push(clone(row2));
        await done();
        return clone(row2);
      },
      async remove(table, where) {
        await writable();
        data2[table] = data2[table].filter((r) => !match(r, where));
        await done();
      }
    };
  }

  // ../site/src/resources/domain.mjs
  var now = () => (/* @__PURE__ */ new Date()).toISOString();
  var id = () => crypto.randomUUID();
  var need = (user, role) => {
    if (!user) fail(401, "Sign in first.");
    if (rank(user.role) < rank(role)) fail(403, `This needs the ${role} role.`);
  };
  var minutes = (p) => Math.max(1, Math.ceil(plain(p.body).split(" ").length / 220));
  async function snapshot(store2) {
    const [pieces2, authors2, topics3, paths2, settings] = await Promise.all(["pieces", "authors", "topics", "paths", "settings"].map((t) => store2.list(t)));
    const at = now();
    const live = pieces2.filter((p) => isLive(p, at)).map((p) => ({ ...p, date: liveDate(p), updated: (p.updated_at || "").slice(0, 10), minutes: minutes(p) })).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
    return {
      pieces: live,
      authors: authors2,
      topics: topics3,
      paths: paths2.filter((p) => p.published).sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
      weekly: settings.find((s) => s.key === "weekly")?.value || null
    };
  }
  function clean(input, existing = {}) {
    const m = { ...existing.meta || {}, ...input.meta || {} };
    const slug2 = text(input.slug ?? existing.slug, 100, "Slug", true);
    if (!slugOk(slug2)) fail(400, "Slug may use lower-case letters, numbers and hyphens.");
    const category = input.category ?? existing.category;
    if (!section(category)) fail(400, "Choose a section.");
    const cover2 = text(m.cover, 200, "Cover");
    if (cover2 && !/^\/resources\/(media\/[a-z0-9-]+|art\/[a-z0-9-]+\.svg)$/.test(cover2)) fail(400, "Choose a cover from the media library.");
    return {
      slug: slug2,
      category,
      format: text(input.format ?? existing.format, 40, "Format") || "Article",
      title: text(input.title ?? existing.title, 180, "Title", true),
      dek: text(input.dek ?? existing.dek, 400, "Standfirst"),
      body: text(input.body ?? existing.body, 6e4, "Body"),
      author_slug: text(input.author_slug ?? existing.author_slug, 100, "Author", true),
      featured: !!(input.featured ?? existing.featured),
      meta: {
        question: text(m.question, 180, "Question"),
        takeaway: text(m.takeaway, 400, "Short version"),
        audience: list(m.audience, 4, "Career stage", stages.map((s) => s.id)),
        topics: list(m.topics, 8, "Topics"),
        tags: list(m.tags, 12, "Tags"),
        careers: list(m.careers, 6, "Careers", Object.keys(careerLinks)),
        skills: list(m.skills, 10, "Skills", Object.keys(skillLinks)),
        sources: sourceList(m.sources),
        counter: text(m.counter, 1200, "Case against"),
        changeMind: text(m.changeMind, 600, "What would change our mind"),
        method: text(m.method, 1200, "Method and limits"),
        produces: text(m.produces, 400, "What you will produce"),
        template: text(m.template, 12e3, "Template"),
        cover: cover2,
        coverAlt: text(m.coverAlt, 200, "Cover description"),
        seoTitle: text(m.seoTitle, 70, "SEO title"),
        seoDescription: text(m.seoDescription, 170, "SEO description"),
        illustrative: !!m.illustrative
      }
    };
  }
  async function checkRefs(store2, p) {
    if (!await store2.get("authors", { slug: p.author_slug })) fail(400, "Unknown author.");
    const known = (await store2.list("topics")).map((t) => t.slug);
    if (p.meta.topics.some((t) => !known.includes(t))) fail(400, "Unknown topic.");
  }
  var revision = (store2, piece2, user, note) => store2.insert("revisions", { id: id(), piece_id: piece2.id, version: piece2.version, editor: user.email, note, created_at: now(), snapshot: piece2 });
  var editable = (user, piece2) => rank(user.role) >= rank("editor") || piece2.owner === user.email && piece2.status === "draft";
  async function listPieces(store2, user) {
    need(user, "author");
    const all = await store2.list("pieces");
    return all.filter((p) => rank(user.role) >= rank("editor") || p.owner === user.email).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
  async function readPiece(store2, user, pieceId) {
    need(user, "author");
    const p = await store2.get("pieces", { id: pieceId });
    if (!p || rank(user.role) < rank("editor") && p.owner !== user.email) fail(404, "No such piece.");
    return p;
  }
  async function createPiece(store2, user, input) {
    need(user, "author");
    const c = clean(input);
    if (rank(user.role) < rank("editor")) c.featured = false;
    await checkRefs(store2, c);
    if (await store2.get("pieces", { slug: c.slug })) fail(409, "That slug is already used.");
    const piece2 = { id: id(), ...c, status: "draft", reviewed: false, version: 1, owner: user.email, publish_at: null, published_at: null, created_at: now(), updated_at: now() };
    await store2.insert("pieces", piece2);
    await revision(store2, piece2, user, "Created");
    return piece2;
  }
  async function savePiece(store2, user, pieceId, input, note = "Edited") {
    const old = await readPiece(store2, user, pieceId);
    if (!editable(user, old)) fail(403, "This piece is with the editors. Ask them to send it back.");
    if (input.version !== old.version) fail(409, "Someone saved a newer version. Reload before saving.");
    const c = clean(input, old);
    if (rank(user.role) < rank("editor")) c.featured = old.featured;
    await checkRefs(store2, c);
    if (c.slug !== old.slug && await store2.get("pieces", { slug: c.slug })) fail(409, "That slug is already used.");
    const next = { ...old, ...c, version: old.version + 1, updated_at: now() };
    if (!await store2.update("pieces", { id: old.id, version: old.version }, next)) fail(409, "Someone saved a newer version. Reload before saving.");
    await revision(store2, next, user, note);
    const moved = pieceHref(next) !== pieceHref(old);
    if (moved && ["published", "scheduled", "archived"].includes(old.status)) {
      for (const r of await store2.list("redirects", { to_path: pieceHref(old) })) await store2.update("redirects", { from_path: r.from_path }, { to_path: pieceHref(next) });
      await store2.upsert("redirects", { from_path: pieceHref(old), to_path: pieceHref(next), code: 301 });
      await store2.remove("redirects", { from_path: pieceHref(next) });
    }
    return next;
  }
  var moves = { draft: ["in_review"], in_review: ["draft", "approved"], approved: ["draft", "scheduled", "published"], scheduled: ["draft", "published"], published: ["archived", "draft"], archived: ["draft"] };
  async function transition(store2, user, pieceId, { to, publish_at, version }) {
    const p = await readPiece(store2, user, pieceId);
    if (!statuses.includes(to) || !moves[p.status].includes(to)) fail(400, `A piece cannot go from ${p.status} to ${to}.`);
    const submitting = p.status === "draft" && to === "in_review";
    if (!submitting) need(user, "editor");
    if (version !== p.version) fail(409, "Someone saved a newer version. Reload first.");
    if (to !== "draft" && to !== "archived" && (!p.dek || !p.body)) fail(400, "Add a standfirst and body first.");
    const patch = { status: to, version: p.version + 1, updated_at: now() };
    if (to === "scheduled") {
      const when = new Date(publish_at);
      if (Number.isNaN(when.getTime()) || when <= /* @__PURE__ */ new Date()) fail(400, "Choose a future date and time.");
      patch.publish_at = when.toISOString();
      patch.published_at = null;
    }
    if (to === "published") {
      patch.published_at = p.published_at || now();
      patch.publish_at = null;
    }
    if (["approved", "scheduled", "published"].includes(to)) patch.reviewed = true;
    if (!await store2.update("pieces", { id: p.id, version: p.version }, patch)) fail(409, "Someone saved a newer version. Reload first.");
    const next = { ...p, ...patch };
    await revision(store2, next, user, `Moved to ${to.replace("_", " ")}`);
    return next;
  }
  async function revisions(store2, user, pieceId) {
    await readPiece(store2, user, pieceId);
    return (await store2.list("revisions", { piece_id: pieceId })).sort((a, b) => b.version - a.version);
  }
  async function restore(store2, user, pieceId, { revision: revId, version }) {
    const r = await store2.get("revisions", { id: revId });
    if (!r || r.piece_id !== pieceId) fail(404, "No such revision.");
    const s = r.snapshot;
    return savePiece(store2, user, pieceId, { slug: s.slug, category: s.category, format: s.format, title: s.title, dek: s.dek, body: s.body, author_slug: s.author_slug, featured: s.featured, meta: s.meta, version }, `Restored version ${r.version}`);
  }
  var collections = {
    paths: { role: "editor", key: "slug", clean: (r) => {
      if (!slugOk(r.slug)) fail(400, "Invalid slug.");
      return { slug: r.slug, title: text(r.title, 120, "Title", true), line: text(r.line, 240, "Summary"), items: list(r.items, 20, "Pieces"), published: !!r.published, position: Number.isInteger(r.position) ? r.position : 0 };
    } },
    authors: { role: "editor", key: "slug", clean: (r) => {
      if (!slugOk(r.slug)) fail(400, "Invalid slug.");
      return { slug: r.slug, name: text(r.name, 120, "Name", true), role: text(r.role, 120, "Role"), bio: text(r.bio, 600, "Biography"), standard: text(r.standard, 300, "Standard"), kind: r.kind === "person" ? "person" : "desk" };
    } },
    topics: { role: "editor", key: "slug", clean: (r) => {
      if (!slugOk(r.slug)) fail(400, "Invalid slug.");
      return { slug: r.slug, title: text(r.title, 120, "Title", true), question: text(r.question, 180, "Question", true) };
    } },
    redirects: { role: "admin", key: "from_path", clean: (r) => {
      for (const k of ["from_path", "to_path"]) if (!/^\/resources(\/[a-z0-9-]+)*$/.test(r[k] || "")) fail(400, "Redirects must stay inside /resources.");
      if (r.from_path === r.to_path) fail(400, "A redirect cannot point to itself.");
      return { from_path: r.from_path, to_path: r.to_path, code: 301 };
    } },
    members: { role: "admin", key: "email", clean: (r) => {
      if (!emailOk(r.email)) fail(400, "Invalid email.");
      if (!roles.includes(r.role)) fail(400, "Invalid role.");
      return { email: r.email.toLowerCase(), name: text(r.name, 120, "Name"), role: r.role };
    } },
    settings: { role: "editor", key: "key", clean: (r) => {
      if (r.key !== "weekly") fail(400, "Unknown setting.");
      const v = r.value || {};
      if (!Array.isArray(v.sides) || v.sides.length !== 2) fail(400, "The weekly question needs two sides.");
      return { key: "weekly", value: { label: text(v.label, 60, "Label", true), question: text(v.question, 180, "Question", true), next: text(v.next, 100, "Reading"), sides: v.sides.map((s, i) => ({ id: i ? "b" : "a", label: text(s.label, 60, "Side", true), against: text(s.against, 500, "Counter-argument", true) })) } };
    } }
  };
  var collectionNames = Object.keys(collections);
  async function readCollection(store2, user, name) {
    const c = collections[name];
    need(user, c.role);
    return store2.list(name);
  }
  async function writeCollection(store2, user, name, input) {
    const c = collections[name];
    need(user, c.role);
    const row2 = c.clean(input);
    if (name === "members" && row2.email === user.email && row2.role !== "admin") fail(400, "You cannot remove your own admin role.");
    return store2.upsert(name, row2);
  }
  async function deleteFrom(store2, user, name, key) {
    const c = collections[name];
    need(user, c.role);
    if (name === "members" && key === user.email) fail(400, "You cannot remove yourself.");
    if (name === "authors" && (await store2.list("pieces", { author_slug: key })).length) fail(409, "This author still has pieces.");
    if (name === "topics" && (await store2.list("pieces")).some((p) => p.meta.topics?.includes(key))) fail(409, "This topic is still used.");
    await store2.remove(name, { [c.key]: key });
  }
  async function importStarters(store2, user) {
    need(user, "admin");
    const data2 = seedData();
    let added = 0;
    for (const t of ["authors", "topics", "paths", "settings", "pieces"]) for (const row2 of data2[t]) {
      const key = t === "settings" ? { key: row2.key } : { slug: row2.slug };
      if (await store2.get(t, key)) continue;
      await store2.insert(t, t === "pieces" ? { ...row2, id: id(), status: "draft", published_at: null, owner: user.email } : row2);
      added++;
    }
    return { added };
  }
  var magic = { "image/png": [137, 80, 78, 71], "image/jpeg": [255, 216, 255], "image/webp": [82, 73, 70, 70] };
  async function addMedia(store2, user, { filename, alt, data: data2 }) {
    need(user, "author");
    if (typeof data2 !== "string" || data2.length > 14e5 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data2)) fail(413, "Images must be 1 MB or smaller.");
    const head3 = Uint8Array.from(atob(data2.slice(0, 16)), (c) => c.charCodeAt(0));
    const mime = Object.keys(magic).find((m) => magic[m].every((b, i) => head3[i] === b));
    if (!mime || mime === "image/webp" && String.fromCharCode(...head3.slice(8, 12)) !== "WEBP") fail(400, "Upload a PNG, JPEG or WebP image.");
    const row2 = { id: id(), filename: text(filename, 120, "File name", true), alt: text(alt, 200, "Description", true), mime, data: data2, size: Math.floor(data2.length * 3 / 4), owner: user.email, created_at: now() };
    await store2.insert("media", row2);
    return { id: row2.id, url: "/resources/media/" + row2.id, alt: row2.alt, filename: row2.filename, size: row2.size };
  }
  async function listMedia(store2, user) {
    need(user, "author");
    return (await store2.list("media")).map(({ data: data2, ...m }) => ({ ...m, url: "/resources/media/" + m.id })).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function library(store2, user) {
    need(user, "reader");
    const [saves, progress] = await Promise.all([store2.list("saves", { user_id: user.id }), store2.list("progress", { user_id: user.id })]);
    return { saved: saves.map((s) => s.slug), completed: progress.map((p) => p.slug) };
  }
  async function updateLibrary(store2, user, input) {
    need(user, "reader");
    const slugs = new Set((await snapshot(store2)).pieces.map((p) => p.slug));
    const each = (v) => list(v, 200, "Pieces").filter((s) => slugs.has(s));
    for (const slug2 of each(input.save)) await store2.upsert("saves", { user_id: user.id, slug: slug2, created_at: now() });
    for (const slug2 of list(input.remove, 200, "Pieces")) await store2.remove("saves", { user_id: user.id, slug: slug2 });
    for (const slug2 of each(input.complete)) await store2.upsert("progress", { user_id: user.id, slug: slug2, completed_at: now() });
    return library(store2, user);
  }
  async function feedback(store2, { slug: slug2, useful, note }) {
    if (!slugOk(slug2) || typeof useful !== "boolean") fail(400, "Invalid feedback.");
    if (!(await snapshot(store2)).pieces.some((p) => p.slug === slug2)) fail(404, "No such piece.");
    await store2.insert("feedback", { id: id(), slug: slug2, useful, note: text(note, 600, "Note"), created_at: now() });
  }
  var eventTypes = ["view", "complete", "share", "download", "save"];
  async function recordEvent(store2, { type, slug: slug2 }) {
    if (!eventTypes.includes(type) || !slugOk(slug2)) fail(400, "Invalid event.");
    await store2.insert("events", { id: id(), type, slug: slug2, query: null, results: null, day: now().slice(0, 10) });
  }
  async function recordSearch(store2, query, results) {
    const q = query.toLowerCase().replace(/\S+@\S+/g, "").replace(/\d{5,}/g, "").trim().slice(0, 80);
    if (q && store2.kind !== "seed") await store2.insert("events", { id: id(), type: "search", slug: null, query: q, results, day: now().slice(0, 10) });
  }
  async function submitStory(store2, input) {
    if (input.consent !== true) fail(400, "We need your consent to read and contact you.");
    if (!emailOk(input.email)) fail(400, "Enter a valid email.");
    await store2.insert("submissions", { id: id(), name: text(input.name, 120, "Name", true), email: input.email.toLowerCase(), situation: text(input.situation, 2e3, "Situation", true), tried: text(input.tried, 2e3, "What you tried", true), failed: text(input.failed, 2e3, "What did not work"), advice: text(input.advice, 2e3, "Advice"), status: "new", created_at: now() });
  }
  var hash = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  async function subscribe(store2, mailer, origin, { email, consent }) {
    if (!emailOk(email) || consent !== true) fail(400, "Enter a valid email and tick the box.");
    if (!mailer || store2.kind === "seed") fail(503, "Subscriptions aren’t open yet, so your email was not saved. The RSS feed works today.");
    const address = email.toLowerCase();
    const existing = await store2.get("subscribers", { email: address });
    if (existing?.status === "confirmed") return;
    if (existing?.sent_at && Date.now() - Date.parse(existing.sent_at) < 5 * 6e4) return;
    const token = id() + id(), leave = existing?.leave_token || id() + id();
    await store2.upsert("subscribers", { email: address, status: "pending", token_hash: await hash(token), leave_token: leave, sent_at: now(), created_at: existing?.created_at || now(), confirmed_at: null });
    await mailer.send({ to: address, subject: "Confirm your Pathwisse weekly letter", text: `Confirm your subscription:
${origin}/resources/newsletter/confirm?token=${token}

Didn't ask for this? Ignore it.
Unsubscribe: ${origin}/resources/newsletter/unsubscribe?token=${leave}` });
  }
  async function confirmSubscription(store2, token) {
    if (typeof token !== "string" || token.length !== 72) fail(400, "That link is not valid.");
    const row2 = await store2.get("subscribers", { token_hash: await hash(token) });
    if (!row2 || row2.status === "unsubscribed") fail(404, "That link has expired or was already replaced.");
    if (Date.now() - Date.parse(row2.sent_at) > 7 * 864e5) fail(404, "That link is older than a week. Subscribe again for a new one.");
    await store2.update("subscribers", { email: row2.email }, { status: "confirmed", confirmed_at: now() });
  }
  async function unsubscribe(store2, token) {
    if (typeof token !== "string" || token.length !== 72) fail(400, "That link is not valid.");
    const row2 = await store2.get("subscribers", { leave_token: token });
    if (!row2) fail(404, "That link is not valid.");
    await store2.update("subscribers", { email: row2.email }, { status: "unsubscribed", token_hash: null });
  }
  async function report(store2, user, name) {
    if (name === "subscribers") {
      need(user, "admin");
      return (await store2.list("subscribers")).map(({ token_hash, leave_token, ...s }) => s);
    }
    need(user, "editor");
    if (name === "submissions" || name === "feedback") return (await store2.list(name)).sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (name === "analytics") {
      const [events, fb, pieces2] = await Promise.all(["events", "feedback", "pieces"].map((t) => store2.list(t)));
      const rows2 = pieces2.map((p) => {
        const mine = events.filter((x) => x.slug === p.slug), count = (t) => mine.filter((x) => x.type === t).length, f = fb.filter((x) => x.slug === p.slug);
        return { slug: p.slug, title: p.title, views: count("view"), completions: count("complete"), saves: count("save"), shares: count("share"), downloads: count("download"), useful: f.filter((x) => x.useful).length, not_useful: f.filter((x) => !x.useful).length };
      }).sort((a, b) => b.views - a.views);
      const searches = {};
      for (const s of events.filter((x) => x.type === "search")) {
        searches[s.query] ||= { query: s.query, times: 0, results: s.results };
        searches[s.query].times++;
        searches[s.query].results = s.results;
      }
      return { pieces: rows2, searches: Object.values(searches).sort((a, b) => b.times - a.times).slice(0, 50) };
    }
    fail(404, "Unknown report.");
  }

  // ../site/src/resources/views.mjs
  var json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
  var date = (d) => d ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(/* @__PURE__ */ new Date(d + "T00:00:00Z")) : "Not published";
  var href = pieceHref;
  var by = (list3, slug2) => list3.find((x) => x.slug === slug2);
  var author = (data2, p) => by(data2.authors, p.author_slug) || { slug: p.author_slug, name: "Pathwisse", role: "", standard: "" };
  var cover = (p) => p.meta.cover || `/resources/art/${section(p.category).art}.svg`;
  var picture = (p, eager = false) => `<img src="${e(cover(p))}" alt="${e(p.meta.coverAlt || "")}" width="640" height="440" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  var byline = (data2, p) => `<p class="r-meta"><a href="/resources/authors/${e(p.author_slug)}">${e(author(data2, p).name)}</a><span aria-hidden="true">\xB7</span><time datetime="${p.date}">${date(p.date)}</time><span aria-hidden="true">\xB7</span><span>${p.minutes} min read</span></p>`;
  var kicker = (p) => `<p class="r-kicker"><a href="/resources/${p.category}">${e(section(p.category).title)}</a><span>${e(p.format)}</span></p>`;
  var saveBtn = (p) => `<button class="outline r-save" type="button" data-save="${p.slug}" aria-pressed="false">Save</button>`;
  var row = (data2, p, level = 3) => `<li class="r-row" data-slug="${p.slug}"><time datetime="${p.date}">${date(p.date)}</time>
<div>${kicker(p)}<h${level}><a href="${href(p)}">${e(p.title)}</a></h${level}><p>${e(p.dek)}</p>${byline(data2, p)}</div><div class="r-row-side">${saveBtn(p)}</div></li>`;
  var rows = (data2, pieces2, level = 3) => `<ul class="r-list">${pieces2.map((p) => row(data2, p, level)).join("")}</ul>`;
  var empty = (message, links = [["/resources", "Browse everything"], ["/resources/search", "Search"]]) => `<div class="r-empty"><p>${message}</p><p class="r-actions">${links.map(([u, t]) => `<a class="outline" href="${u}">${t}</a>`).join("")}</p></div>`;
  var head = (title, dek, extra = "", kick = "") => `<header class="r-wrap r-chead"><div>${kick}<h1>${e(title)}</h1><p class="r-dek">${e(dek)}</p>${extra}</div></header>`;
  var searchForm = (data2, params = new URLSearchParams(), filters = false) => `<form class="r-search" method="get" action="/resources/search" role="search" data-search>
<label for="r-q" class="sr">Search resources</label><input id="r-q" name="q" type="search" value="${e((params.get("q") || "").slice(0, 120))}" maxlength="120" placeholder="Ask a question, or name a role or skill" autocomplete="off">
<button class="pill dark" type="submit">Search</button><div class="r-results" data-results aria-live="polite" hidden></div></form>`;
  var skillsAndCareers = (careers = [], skills2 = [], title = "Where this leads") => careers.length || skills2.length ? `<section class="r-leads"><h2>${title}</h2>
${careers.length ? `<div><h3>Career paths</h3><ul>${careers.filter((c) => careerLinks[c]).map((c) => `<li><a href="/career-paths/${c}">${careerLinks[c]}</a></li>`).join("")}</ul></div>` : ""}
${skills2.length ? `<div><h3>Skills</h3><ul>${skills2.filter((s) => skillLinks[s]).map((s) => `<li><a href="/skills/${s}">${skillLinks[s]}</a></li>`).join("")}</ul></div>` : ""}
<div><h3>Practise</h3><ul>${(careers.length ? careers : ["product-manager"]).filter((c) => careerLinks[c]).slice(0, 2).map((c) => `<li><a href="/job-simulations/${c}">${careerLinks[c]} simulation</a></li><li><a href="/projects/${c}">${careerLinks[c]} project</a></li>`).join("")}</ul></div></section>` : "";
  var widgets = {
    tasks(id2) {
      const roles3 = Object.keys(tasksByRole);
      return `<figure class="r-widget" data-tasks='${e(JSON.stringify(tasksByRole))}'><figcaption><strong>Which parts of a job could AI change?</strong><span>Six quick questions. It’s your own judgement, not a prediction, and nothing is sent or stored.</span></figcaption>
<label class="r-select">Job closest to yours <select data-role aria-controls="${id2}">${roles3.map((r) => `<option>${e(r)}</option>`).join("")}</select></label>
<div class="r-quiz" id="${id2}" data-quiz><ul>${tasksByRole[roles3[0]].map((t) => `<li>${e(t)}</li>`).join("")}</ul></div></figure>`;
    },
    churn() {
      return `<figure class="r-widget" data-churn><figcaption><strong>Employers’ expectations to 2030, per 100 jobs today</strong><span>World Economic Forum, 2025. One square is 1% of current employment.</span></figcaption>
<div class="r-seg" role="group" aria-label="Choose what to highlight">${[["today", "Today"], ["displaced", "Displaced"], ["created", "Created"], ["both", "Both"]].map(([v, t]) => `<button type="button" data-view="${v}" aria-pressed="${v === "both"}">${t}</button>`).join("")}</div>
<div class="r-dots" data-view="both" role="img" aria-label="100 jobs today: 8 displaced, plus 14 new jobs created.">${Array.from({ length: 114 }, (_, i) => `<i class="${i < 8 ? "out" : i < 100 ? "stay" : "new"}"></i>`).join("")}</div>
<p class="r-readout" data-readout aria-live="polite">8 displaced (hollow) and 14 created (amber). The report puts net growth at 7%; the rounded figures differ by one.</p></figure>`;
    },
    matrix() {
      const factors = [["Enjoy the weekly tasks", 4, 4, 3], ["Ease of entry from where I am", 3, 2, 4], ["Room to grow", 3, 4, 3], ["Fits my life right now", 2, 3, 4]];
      return `<figure class="r-widget" data-matrix><figcaption><strong>Compare two paths</strong><span>Rename them, weigh each factor, score each path from 1 to 5.</span></figcaption>
<div class="r-matrix"><span></span><span>Weight</span><label><span class="sr">First path name</span><input type="text" data-name="a" value="Path A" maxlength="30"></label><label><span class="sr">Second path name</span><input type="text" data-name="b" value="Path B" maxlength="30"></label>
${factors.map(([f, wt, x, y]) => `<span class="r-factor">${f}</span>${[["weight", wt, 0, "Weight"], ["a", x, 1, "First path score"], ["b", y, 1, "Second path score"]].map(([k, v, min, label]) => `<label><span class="sr">${label}: ${f}</span><input type="number" data-k="${k}" min="${min}" max="5" value="${v}" inputmode="numeric"></label>`).join("")}`).join("")}</div>
<p class="r-readout" data-readout aria-live="polite">Change a weight to see whether the answer holds.</p></figure>`;
    },
    pace(id2) {
      return `<figure class="r-widget" data-weekplan><figcaption><strong>A week you can keep</strong><span>Sessions of 45 minutes, each with one output.</span></figcaption>
<label for="${id2}">Sessions per week: <b data-n>3</b></label><input id="${id2}" type="range" min="1" max="7" value="3">
<p class="r-readout" data-readout aria-live="polite">About 2 h 15 min a week, and 3 small outputs. Over four weeks, 12 things you can look back on.</p></figure>`;
    }
  };
  var nav = [...sections.map((s) => [s.slug, s.title]), ["reading-paths", "Reading paths"], ["topics", "Topics"]];
  var masthead = (current) => `<section class="r-mast" aria-label="Resources sections"><div class="r-wrap"><a class="r-wordmark" href="/resources">Resources <small>Ideas for working lives</small></a>
<p class="r-tools"><a href="/resources/search">Search</a><a href="/resources/saved"${current === "saved" ? ' aria-current="page"' : ""}>Saved <span data-saved-count></span></a></p>
<nav aria-label="Resource categories"><ul>${nav.map(([s, t]) => `<li><a href="/resources/${s}"${current === s ? ' aria-current="page"' : ""}>${e(t)}</a></li>`).join("")}</ul></nav></div></section>`;
  var newsletterForm = (idPrefix = "news") => `<form data-newsletter><label for="${idPrefix}-email">Email address</label><div class="r-news-row"><input id="${idPrefix}-email" name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"><button class="pill green" type="submit">Subscribe</button></div>
<label class="r-check"><input type="checkbox" name="consent" required> Send me the weekly letter. I can unsubscribe at any time.</label><p class="form-status" role="status" data-news-status></p><noscript><p>Subscribing needs JavaScript. <a href="/contact">Contact us</a> instead.</p></noscript></form>`;
  var newsletter = () => `<section class="r-news" aria-labelledby="news-h"><div class="r-wrap r-news-in"><div><h2 id="news-h">One good question, every week</h2><p>A short letter with one question about work, two things worth reading and one thing to try.</p></div>${newsletterForm()}</div></section>`;
  var prefooter = (staff) => `<section class="r-pre" aria-labelledby="pre-h"><div class="r-wrap"><h2 id="pre-h">Reading is where it starts</h2><ol class="r-ladder">
<li><a href="/career-discovery"><strong>Discover</strong><span>Compare your interests with sample directions</span></a></li><li><a href="/skills"><strong>Learn</strong><span>Follow a skill into the work where it matters</span></a></li><li><a href="/job-simulations"><strong>Practise</strong><span>Make a decision and see a modelled result</span></a></li><li><a href="/projects"><strong>Build</strong><span>Produce something worth showing</span></a></li></ol>
<p class="r-also">Publication: <a href="/resources/authors">Authors and desks</a><a href="/resources/editorial-policy">Editorial policy</a><a href="/resources/newsletter">Newsletter</a><a href="/resources/community-stories/share">Share your story</a><a href="/resources/feed.xml">RSS feed</a>${staff ? '<a href="/resources/studio">Studio</a>' : ""}</p>
<p class="r-also">Also on Pathwisse: ${[["guides", "Quick guides"], ["library", "Knowledge library"], ["blog", "Blog"], ["insights", "Industry insights"], ["tools", "Tools"], ["startups", "Startup directory"], ["updates", "Product updates"], ["help", "Help centre"]].map(([u, t]) => `<a href="/${u}">${t}</a>`).join("")}</p></div></section>`;
  function structured(path, page) {
    const url = ORIGIN + path;
    const publisher = { "@type": "Organization", name: "Pathwisse", url: ORIGIN, logo: { "@type": "ImageObject", url: ORIGIN + "/resources/og/logo.png" } };
    const main = page.ld || (page.items ? { "@type": "CollectionPage", name: page.title, description: page.description, url, mainEntity: { "@type": "ItemList", itemListElement: page.items.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: ORIGIN + href(x), name: x.title })) } } : { "@type": "WebPage", name: page.title, description: page.description, url });
    const crumbs = [["Pathwisse", "/"], ["Resources", "/resources"], ...page.crumbs || []];
    return json({ "@context": "https://schema.org", "@graph": [{ ...main, publisher }, { "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: ORIGIN + p })) }] });
  }
  function document2(ctx, page) {
    const { path, shell, user } = ctx;
    const url = ORIGIN + path, description = page.metaDescription || page.description, title = page.metaTitle || page.title;
    const image = ORIGIN + (page.image || "/resources/og/default.png");
    const status2 = page.status || 200;
    const trail = page.crumbs?.length ? `<nav class="r-wrap r-crumb" aria-label="Breadcrumb"><a href="/resources">Resources</a>${page.crumbs.slice(0, -1).map(([n, p]) => `<span aria-hidden="true">/</span><a href="${p}">${e(n)}</a>`).join("")}<span aria-hidden="true">/</span><span aria-current="page">${e(page.crumbs.at(-1)[0])}</span></nav>` : "";
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#FAF9F5"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<title>${e(title)} | Pathwisse</title><meta name="description" content="${e(description)}"><link rel="canonical" href="${e(url)}"><meta name="robots" content="${page.noindex ? "noindex,follow" : "index,follow,max-image-preview:large"}">
<meta property="og:site_name" content="Pathwisse"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:type" content="${page.published ? "article" : "website"}"><meta property="og:url" content="${e(url)}"><meta property="og:image" content="${e(image)}"><meta name="twitter:card" content="summary_large_image">
${page.published ? `<meta property="article:published_time" content="${page.published}"><meta property="article:modified_time" content="${page.modified}">` : ""}
<link rel="alternate" type="application/rss+xml" title="Pathwisse Resources" href="/resources/feed.xml">
${status2 === 200 && !page.private ? `<script type="application/ld+json">${structured(path, page)}<\/script>` : ""}
<link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/home.css"><link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/header.css"><link rel="stylesheet" href="/resources.css">
<script defer src="/header.js"><\/script><script defer src="/resources.js"><\/script></head>
<body class="resources"${user ? ' data-signed-in="1"' : ""}>${shell.header}${masthead(page.current || "")}<main id="main">${trail}${page.body}${page.noBand ? "" : newsletter()}${prefooter(user && user.role !== "reader")}</main>${shell.footer}
<dialog class="r-dialog" data-save-dialog aria-labelledby="dlg-h"><h2 id="dlg-h">Keep this for later</h2><p>Sign in to keep your library across devices, or keep it in this browser only.</p><div class="r-actions"><a class="pill green" href="/resources/sign-in" data-dialog-signin>Sign in and save</a><button type="button" class="outline" data-dialog-device>Keep on this device</button><button type="button" class="text-link" data-dialog-close>Cancel</button></div></dialog></body></html>`;
  }

  // ../site/src/resources/article.mjs
  var templateFor = (p) => p.format === "Interview" ? "interview" : section(p.category).template;
  function related(data2, p) {
    return data2.pieces.filter((x) => x.slug !== p.slug).map((x) => {
      const path = data2.paths.find((c) => c.items.includes(p.slug) && c.items.includes(x.slug));
      const shared = x.meta.topics.find((t) => p.meta.topics.includes(t));
      const skill = x.meta.skills?.some((s) => p.meta.skills?.includes(s));
      return { x, score: (path ? 4 : 0) + (shared ? 2 : 0) + (skill ? 1 : 0) + (x.category === p.category ? 1 : 0), why: path ? `Part of “${path.title}”` : shared ? `Also about ${by(data2.topics, shared)?.title ?? "this topic"}` : skill ? "Builds the same skill" : `More from ${section(x.category).title}` };
    }).filter((r) => r.score).sort((a, b) => b.score - a.score || b.x.date.localeCompare(a.x.date)).slice(0, 3);
  }
  var share = (p) => {
    const url = ORIGIN + href(p), u = encodeURIComponent(url), t = encodeURIComponent(p.title);
    const out2 = (link2, name) => `<a href="${link2}" rel="noopener noreferrer" target="_blank" data-share="${p.slug}">${name}<span class="sr"> (opens in a new tab)</span></a>`;
    return `<div class="r-share"><p>Share</p>${out2("https://www.linkedin.com/sharing/share-offsite/?url=" + u, "LinkedIn")}${out2("https://wa.me/?text=" + t + "%20" + u, "WhatsApp")}${out2(`https://twitter.com/intent/tweet?text=${t}&amp;url=${u}`, "X")}<a href="mailto:?subject=${t}&amp;body=${u}" data-share="${p.slug}">Email</a><button type="button" data-copy="${e(url)}" data-title="${e(p.title)}" data-share="${p.slug}">Copy link</button><span role="status" data-copy-status></span></div>`;
  };
  var contents = (items) => items.length ? `<details class="r-toc" open><summary>In this piece</summary><nav aria-label="In this piece"><ol>${items.map((h) => `<li><a href="#${h.id}">${e(h.title)}</a></li>`).join("")}</ol></nav></details>` : "";
  var sources = (p) => p.meta.sources.length ? `<section class="r-sources" id="sources"><h2>Sources</h2><ol>${p.meta.sources.map((s, i) => `<li id="source-${i + 1}"><a href="${e(s.url)}" rel="noopener noreferrer">${e(s.title)}</a>, ${e(s.publisher)}${s.year ? ", " + s.year : ""}</li>`).join("")}</ol></section>` : "";
  var sourceExplorer = (p) => p.meta.sources.length ? `<section class="r-explorer" aria-labelledby="ex-h"><h2 id="ex-h">Check the sources</h2><p>Every figure above comes from one of these. Open the original before you repeat a number.</p>
<ul>${p.meta.sources.map((s, i) => `<li><details${i ? "" : " open"}><summary><strong>${e(s.publisher)}</strong> ${s.year || ""}</summary><p>${e(s.title)}</p><a class="outline" href="${e(s.url)}" rel="noopener noreferrer">Open the original at ${e(new URL(s.url).hostname.replace(/^www\./, ""))}</a></details></li>`).join("")}</ul></section>` : "";
  var action = {
    "ai-and-tasks": ["/job-simulations", "Try a job simulation", "Make a call inside a realistic situation and see a modelled consequence."],
    "proof-of-skill": ["/projects", "Choose a project brief", "Build something with a rubric you can check yourself against."],
    "first-job": ["/career-discovery", "Start career discovery", "Compare what energises you with sample directions."],
    "changing-direction": ["/roadmaps", "See how roadmaps connect", "Follow foundations through to practice and proof."]
  };
  function articlePage(ctx, p, { preview = false } = {}) {
    const { data: data2 } = ctx, a = author(data2, p), type = templateFor(p), m = p.meta;
    const siblings = data2.pieces.filter((x) => x.category === p.category);
    const at = siblings.findIndex((x) => x.slug === p.slug);
    const older = at < 0 ? null : siblings[at + 1], newer = at > 0 ? siblings[at - 1] : null;
    const path = data2.paths.find((c) => c.items.includes(p.slug));
    const step = path?.items.indexOf(p.slug);
    const nextInPath = path && data2.pieces.find((x) => x.slug === path.items[step + 1]);
    const next = related(data2, p);
    const heads = headings(p.body);
    if (type === "research" && m.method) heads.push({ id: "method", title: "Method and limits" });
    let body2 = render(p.body, widgets);
    let figures = "";
    if (type === "research") body2 = body2.replace(/<dl class="r-figures">[\s\S]*?<\/dl>/, (x) => {
      figures = x;
      return "";
    });
    if (type === "guide") {
      let n = 0;
      body2 = body2.replace(/<h2 id="([^"]+)">(?:\d+\.\s*)?/g, (x, id2) => `<h2 class="r-step" id="${id2}"><span aria-hidden="true">${++n}</span>`);
    }
    const crumbs = [[section(p.category).title, `/resources/${p.category}`], [p.title, href(p)]];
    const flags = `${m.illustrative ? '<p class="r-flag"><strong>Illustrative.</strong> This is a made-up scenario, not a real person or result.</p>' : ""}${p.reviewed ? "" : '<p class="r-draft">Preview edition, awaiting editorial review</p>'}${preview ? `<p class="r-flag"><strong>Studio preview.</strong> Status: ${e(p.status.replace("_", " "))}. Readers cannot see this page.</p>` : ""}`;
    const dates = byline(data2, p) + (p.updated && p.updated > p.date ? `<p class="r-meta">Updated <time datetime="${p.updated}">${date(p.updated)}</time></p>` : "");
    const header2 = type === "opinion" ? `<header class="r-wrap r-ophead">${kicker(p)}<h1>${e(p.title)}</h1><p class="r-dek">${e(p.dek)}</p>${dates}${flags}</header>` : `<header class="r-wrap r-ahead r-ahead-${type}"><div>${kicker(p)}<h1>${e(p.title)}</h1><p class="r-dek">${e(p.dek)}</p>${dates}${flags}</div>${picture(p, true)}</header>`;
    const lead = {
      explainer: m.takeaway ? `<p class="r-take"><strong>The short version</strong>${e(m.takeaway)}</p>` : "",
      opinion: m.takeaway ? `<p class="r-take"><strong>The position</strong>${e(m.takeaway)}</p>` : "",
      research: `${m.takeaway ? `<p class="r-take"><strong>Finding</strong>${e(m.takeaway)}</p>` : ""}${figures}`,
      guide: m.takeaway ? `<p class="r-take"><strong>By the end you can</strong>${e(m.takeaway)}</p>` : "",
      playbook: `<section class="r-produce"><h2>What you will produce</h2><p>${e(m.produces || m.takeaway)}</p>${m.template ? `<div class="r-preview-doc" tabindex="0" role="region" aria-label="Template preview"><pre>${e(m.template)}</pre></div><p class="r-actions"><a class="pill dark" href="/resources/downloads/${p.slug}.md" download data-download="${p.slug}">Download the template</a><button type="button" class="outline" data-print>Print</button></p>` : ""}</section>`,
      story: m.takeaway ? `<p class="r-take"><strong>What to take from it</strong>${e(m.takeaway)}</p>` : "",
      interview: m.takeaway ? `<p class="r-take"><strong>Why ask</strong>${e(m.takeaway)}</p>` : ""
    }[type];
    const counter = m.counter ? `<section class="r-counter"><h2>The strongest case against</h2><p>${e(m.counter)}</p>${m.changeMind ? `<h3>What would change our mind</h3><p>${e(m.changeMind)}</p>` : ""}</section>` : "";
    const method = type === "research" && m.method ? `<section class="r-method"><h2 id="method">Method and limits</h2><p>${e(m.method)}</p></section>` : "";
    const [to, label, why] = action[m.topics[0]] || action["first-job"];
    const practice = type === "story" || type === "guide" ? skillsAndCareers(m.careers, m.skills, type === "story" ? "Skills in this story" : "Where this guide leads") : `<section class="r-do"><h2>Now try it</h2><p>${why}</p><a class="pill green" href="${to}">${label}</a></section>${skillsAndCareers(m.careers, m.skills)}`;
    const pathNote = path && data2.pieces.some((x) => x.slug === p.slug) ? `<aside class="r-inpath" aria-label="Reading path"><p>Step ${step + 1} of ${path.items.length} in <a href="/resources/reading-paths/${path.slug}">${e(path.title)}</a></p>${nextInPath ? `<a class="outline" href="${href(nextInPath)}">Next: ${e(nextInPath.title)}</a>` : `<a class="outline" href="/resources/reading-paths/${path.slug}">Finish the path</a>`}</aside>` : "";
    const html = `<div class="r-progressbar" aria-hidden="true"><i data-readbar></i></div><article data-article="${p.slug}" class="r-t-${type}">${header2}
<div class="r-wrap r-body"><div class="r-rail"><div>${contents(heads)}${share(p)}${saveBtn(p)}</div></div>
<div class="r-prose">${lead}${body2}${counter}${method}${type === "research" ? sourceExplorer(p) : ""}${sources(p)}${pathNote}${practice}
<section class="r-author" aria-label="About the author"><p class="r-kicker"><span>${e(a.role || "Author")}</span></p><h2><a href="/resources/authors/${e(a.slug)}">${e(a.name)}</a></h2><p>${e(a.bio || "")}</p>${a.standard ? `<p><em>${e(a.standard)}</em></p>` : ""}<p><a href="/resources/editorial-policy">Editorial policy</a> \xB7 <a href="/contact">Suggest a correction</a></p></section>
<section class="r-feedback" data-feedback="${p.slug}" aria-labelledby="fb-h"><h2 id="fb-h">Did this help you decide something?</h2><div class="r-actions"><button type="button" class="outline" data-useful="true" aria-pressed="false">Yes</button><button type="button" class="outline" data-useful="false" aria-pressed="false">Not really</button></div>
<div data-note hidden><label for="fb-note">What was missing? (optional, don’t include personal details)</label><textarea id="fb-note" maxlength="600" rows="3"></textarea><button type="button" class="outline" data-send>Send</button></div><p role="status" data-feedback-status></p></section>
<details class="r-subscribe"><summary>Get one good question every week</summary>${newsletterForm("inline")}</details></div></div></article>
${older || newer ? `<nav class="r-wrap r-prevnext" aria-label="More in ${e(section(p.category).title)}">${older ? `<a rel="prev" href="${href(older)}"><span>Previous</span><strong>${e(older.title)}</strong></a>` : "<span></span>"}${newer ? `<a rel="next" href="${href(newer)}"><span>Next</span><strong>${e(newer.title)}</strong></a>` : ""}</nav>` : ""}
${next.length ? `<section class="r-wrap r-sec" aria-labelledby="next-h"><h2 id="next-h">Read next</h2><ul class="r-next">${next.map(({ x, why: why2 }) => `<li><p class="r-why">${e(why2)}</p><h3><a href="${href(x)}">${e(x.title)}</a></h3>${byline(data2, x)}</li>`).join("")}</ul></section>` : ""}`;
    const abs = m.cover ? m.cover : `/resources/og/${section(p.category).art === "orbit" ? "community" : p.category}.png`;
    return {
      title: p.title,
      description: p.dek || p.title,
      metaTitle: m.seoTitle,
      metaDescription: m.seoDescription,
      crumbs,
      current: p.category,
      body: html,
      noBand: false,
      image: abs,
      published: p.date,
      modified: p.updated || p.date,
      noindex: preview || !p.reviewed || !!m.illustrative,
      private: preview,
      ld: { "@type": p.category === "perspectives" ? "OpinionNewsArticle" : p.category === "research" ? "Report" : "BlogPosting", headline: p.title.slice(0, 110), description: p.dek, datePublished: p.date, dateModified: p.updated || p.date, author: { "@type": a.kind === "person" ? "Person" : "Organization", name: a.name, url: `${ORIGIN}/resources/authors/${a.slug}` }, mainEntityOfPage: ORIGIN + pieceHref(p), image: ORIGIN + abs, articleSection: section(p.category).title, citation: m.sources.map((s) => s.url) }
    };
  }

  // ../site/src/resources/search.mjs
  var stop = new Set("a about am an and are as at be been can could do does for from get got had has have how i if in into is it its me my of on or should so than that the their them there these this to was we what when where which who why will with would you your some any more most just really want need".split(" "));
  var stem = (w) => w.length > 4 ? w.replace(/(ingly|edly|ing|ies|ed|es|s)$/, (m) => m === "ies" ? "y" : "") : w.length > 3 ? w.replace(/s$/, "") : w;
  var groups = [
    ["ai", "automation", "machine", "tool", "software", "robot", "generative"],
    ["job", "career", "role", "work", "occupation", "profession"],
    ["replace", "disappear", "risk", "lose", "exposed", "exposure", "displaced", "threat", "safe"],
    ["switch", "change", "changing", "transition", "move", "pivot", "direction"],
    ["fresher", "graduate", "student", "first", "entry", "beginner", "internship"],
    ["certificate", "certification", "course", "degree", "credential"],
    ["portfolio", "proof", "evidence", "project", "show", "demonstrate"],
    ["interview", "hire", "hiring", "recruiter", "employer"],
    ["choose", "decide", "decision", "compare", "pick", "choice"],
    ["learn", "study", "upskill", "skill", "practice", "time"]
  ].map((g) => g.map(stem));
  var terms = (q) => String(q || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w && !stop.has(w)).map(stem).slice(0, 12);
  var expand = (t) => [.../* @__PURE__ */ new Set([t, ...groups.filter((g) => g.includes(t)).flat()])];
  function fields(p, topics3) {
    const names = p.meta.topics.map((s) => topics3.find((t) => t.slug === s)?.title).join(" ");
    return [[p.title, 8], [p.meta.question, 6], [`${names} ${p.meta.tags?.join(" ")} ${p.meta.skills?.join(" ")} ${p.meta.careers?.join(" ")}`, 5], [`${p.dek} ${section(p.category).title} ${p.format}`, 3], [p.meta.takeaway, 2], [plain(p.body), 1]].map(([s, w]) => [new Set(terms2(s)), w]);
  }
  var terms2 = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean).map(stem);
  var times = { short: ["3 minutes or less", (m) => m <= 3], medium: ["4 to 6 minutes", (m) => m > 3 && m <= 6], long: ["7 minutes or more", (m) => m > 6] };
  function search(data2, { q = "", section: sec = "", format = "", topic = "", time = "", stage = "", sort = "" } = {}) {
    const pool = data2.pieces.filter((p) => (!sec || p.category === sec) && (!format || p.format === format) && (!topic || p.meta.topics.includes(topic)) && (!times[time] || times[time][1](p.minutes)) && (!stage || p.meta.audience.includes(stage)));
    const wanted = terms(q);
    let results = pool.map((p) => ({ p, score: 0 }));
    if (wanted.length) {
      const indexed = pool.map((p) => ({ p, f: fields(p, data2.topics) }));
      results = indexed.map(({ p, f }) => {
        let score = 0, hit = 0, direct = 0;
        for (const w of wanted) {
          let best = 0;
          for (const alt of expand(w)) for (const [set, weight] of f) if (set.has(alt) || alt.length > 3 && [...set].some((x) => x.startsWith(alt))) {
            const v = weight * (alt === w ? 1 : 0.35);
            if (v > best) best = v;
            if (alt === w) direct++;
          }
          if (best) hit++;
          score += best;
        }
        return { p, score: hit >= Math.ceil(wanted.length / 2) && (direct || hit > 1 || wanted.length === 1) ? score * (hit / wanted.length) : 0 };
      }).filter((r) => r.score > 0);
    } else if (q.trim()) results = [];
    const byDate = (a, b) => b.p.date.localeCompare(a.p.date);
    results.sort(sort === "oldest" ? (a, b) => -byDate(a, b) : sort === "newest" || !wanted.length ? byDate : (a, b) => b.score - a.score || byDate(a, b));
    return { results: results.map((r) => r.p), suggestion: !results.length && wanted.length ? correct(data2, q) : null };
  }
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let row2 = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = row2[0];
      row2[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const t = row2[j];
        row2[j] = Math.min(row2[j] + 1, row2[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = t;
      }
    }
    return row2[b.length];
  }
  function correct(data2, q) {
    const vocab = new Set(data2.pieces.flatMap((p) => `${p.title} ${p.meta.question} ${p.dek} ${p.meta.tags?.join(" ")}`.toLowerCase().match(/\p{L}{4,}/gu) || []));
    let changed = false;
    const words = q.toLowerCase().split(/\s+/).map((w) => {
      if (w.length < 4 || vocab.has(w) || stop.has(w)) return w;
      const best = [...vocab].map((v) => [v, distance(w, v)]).filter((x) => x[1] <= (w.length > 6 ? 2 : 1)).sort((a, b) => a[1] - b[1])[0];
      if (best) {
        changed = true;
        return best[0];
      }
      return w;
    });
    return changed ? words.join(" ") : null;
  }

  // ../site/src/resources/pages.mjs
  var total = (list3) => list3.reduce((n, p) => n + p.minutes, 0);
  var pathPieces = (data2, c) => c.items.map((s) => by(data2.pieces, s)).filter(Boolean);
  function home(ctx) {
    const { data: data2 } = ctx, all = data2.pieces;
    const description = "Articles, perspectives, research and playbooks on careers, capability and the changing world of work.";
    const base = { title: "Resources: ideas for working lives", description, items: all.slice(0, 20), noindex: !all.some((p) => p.reviewed) };
    if (!all.length) return { ...base, body: `<section class="r-wrap r-sec"><h1 class="r-h1">Nothing published yet</h1>${empty("New writing will appear here.", [["/career-discovery", "Explore careers"], ["/guides", "Quick guides"]])}</section>` };
    const lead = all.find((p) => p.featured) || all[0];
    const rest = all.filter((p) => p !== lead);
    const starts = stages.map((g) => {
      const c = data2.paths.find((x) => x.slug === g.path);
      return c && { ...g, slug: c.slug, list: pathPieces(data2, c).slice(0, 3) };
    }).filter((g) => g?.list.length);
    const guide = !starts.length ? picture(lead, true) : `<div class="r-guide" data-guide><h2 id="guide-h">Where are you right now?</h2><p>Pick one. We’ll show you what to read first.</p>
${starts.map((g) => `<details name="start" data-stage="${g.id}"><summary><strong>${e(g.need)}</strong><span>${e(g.hint)}</span></summary><div><ol>${g.list.map((x) => `<li data-slug="${x.slug}"><a href="${href(x)}">${e(x.title)}</a><span>${x.minutes} min read</span></li>`).join("")}</ol><p class="r-actions"><a class="pill dark" href="${href(g.list[0])}">Start with the first one</a><a class="text-link" href="/resources/reading-paths/${g.slug}">See the whole path</a></p></div></details>`).join("")}</div>`;
    const hero = `<section class="r-wrap r-hero" aria-labelledby="lead-h"><div class="r-hero-copy">${kicker(lead)}<h1 id="lead-h"><a href="${href(lead)}">${e(lead.title)}</a></h1><p class="r-dek">${e(lead.dek)}</p>${byline(data2, lead)}
<div class="r-actions"><a class="pill green" href="${href(lead)}">Read the story</a>${saveBtn(lead)}</div></div><div class="r-hero-try">${guide}</div></section>
<section class="r-wrap r-resume" data-resume hidden aria-label="Continue reading"></section>`;
    const questions = rest.filter((p) => p.meta.question && !["perspectives", "community-stories"].includes(p.category)).slice(0, 7);
    const first = questions[0] || lead;
    const ask = !questions.length ? "" : `<section class="r-wrap r-sec r-ask" aria-labelledby="ask-h"><div><h2 id="ask-h">Or start with a question</h2>
<ul class="r-questions">${questions.map((p) => `<li data-audience="${e(p.meta.audience.join(" "))}"><a href="${href(p)}" data-art="${e(cover(p))}" data-take="${e(p.meta.takeaway)}" data-label="${e(p.format)} \xB7 ${p.minutes} min">${e(p.meta.question)}</a></li>`).join("")}</ul>
${rest.length ? `<button type="button" class="text-cta" data-surprise data-links="${e(rest.map(href).join(" "))}" hidden>Show me something I would not have looked for →</button>` : ""}</div>
<div class="r-preview" data-preview aria-hidden="true">${picture(first)}<p class="r-kicker"><span data-plabel>${e(first.format)} \xB7 ${first.minutes} min</span></p><p data-ptake>${e(first.meta.takeaway)}</p></div></section>`;
    const opinions = all.filter((p) => p.category === "perspectives").slice(0, 2);
    const w = data2.weekly, reading = w && by(all, w.next);
    const views = opinions.length ? `<section class="r-views" aria-labelledby="views-h"><div class="r-wrap"><h2 id="views-h">Perspectives</h2><p class="r-sub">Signed arguments. Each one carries the strongest case against it.</p>
<div class="r-pair">${opinions.map((p) => `<article><h3><a href="${href(p)}">${e(p.title)}</a></h3><p>${e(p.dek)}</p>${p.meta.counter ? `<details><summary>The case against</summary><p>${e(p.meta.counter)}</p></details>` : ""}${byline(data2, p)}</article>`).join("")}</div>
${w ? `<div class="r-weekly" data-weekly><p class="r-kicker"><span>${e(w.label)}</span></p><h3>${e(w.question)}</h3><div class="r-seg" role="group" aria-label="Choose your answer">${w.sides.map((s) => `<button type="button" data-side="${s.id}" data-against="${e(s.against)}" aria-pressed="false">${e(s.label)}</button>`).join("")}</div><p data-reply aria-live="polite">Take a side and read the best argument against it. We don’t collect votes.</p>${reading ? `<a href="${href(reading)}">Read before you decide →</a>` : ""}</div>` : ""}</div></section>` : "";
    const latestList = rest.filter((p) => p.category !== "perspectives").slice(0, 5);
    const latest = latestList.length ? `<section class="r-wrap r-sec" aria-labelledby="latest-h"><h2 id="latest-h">Latest</h2>${rows(data2, latestList)}<p class="r-actions"><a class="outline" href="/resources/search">See everything</a></p></section>` : "";
    const books = all.filter((p) => p.category === "playbooks");
    const shelf = books.length ? `<section class="r-wrap r-sec" aria-labelledby="pb-h"><h2 id="pb-h">Playbooks to take with you</h2><ul class="r-shelf">${books.map((p) => `<li><div><h3><a href="${href(p)}">${e(p.title)}</a></h3><p>${e(p.meta.takeaway)}</p></div><a class="outline" href="${href(p)}">Preview</a></li>`).join("")}</ul></section>` : "";
    return { ...base, body: `<div class="r-wrap r-find">${searchForm(data2)}</div>${hero}${ask}${latest}${views}${shelf}` };
  }
  var pathCard = (c) => `<article data-path="${c.slug}"><h3><a href="/resources/reading-paths/${c.slug}">${e(c.title)}</a></h3><p>${e(c.line)}</p><ol>${c.list.map((p) => `<li data-slug="${p.slug}"><a href="${href(p)}">${e(p.title)}</a><span>${p.minutes} min</span></li>`).join("")}</ol><p class="r-progress" data-progress-path>${total(c.list)} minutes in all</p></article>`;
  function sectionPage(ctx, s) {
    const { data: data2 } = ctx;
    const list3 = s.slug === "articles" ? data2.pieces.filter((p) => p.category === "articles") : data2.pieces.filter((p) => p.category === s.slug);
    const [first, ...others] = list3;
    const extra = s.slug === "community-stories" ? `<p class="r-actions"><a class="pill green" href="/resources/community-stories/share">Share your story</a></p>` : s.slug === "articles" ? `<p class="r-actions"><a class="outline" href="/resources/search">Search and filter every piece</a></p>` : "";
    const aside = {
      "career-guides": `<section class="r-wrap r-sec"><h2>Start from a direction</h2><ul class="r-directions">${Object.entries(careerLinks).map(([k, v]) => `<li><a href="/career-paths/${k}">${v}</a><span>${list3.filter((p) => p.meta.careers?.includes(k)).length} related guides</span></li>`).join("")}<li><a href="/career-discovery">Not sure yet</a><span>Compare your interests</span></li></ul></section>`,
      research: `<section class="r-wrap r-sec r-evidence"><div><h2>One chart to start with</h2><p>Highlight each group to see what the headline figure leaves out.</p></div>${widgets.churn()}</section>`,
      "future-of-work": `<section class="r-wrap r-sec r-evidence"><div><h2>Begin with the tasks</h2><p>Choose a job and sort what is inside it.</p></div>${widgets.tasks("section-tasks")}</section>`,
      "community-stories": `<section class="r-wrap r-sec"><h2>How stories are published</h2><p class="r-sub">With written consent, checked with the person, and withdrawable before publication. Illustrative scenarios are labelled as such.</p></section>`
    }[s.slug] || "";
    return {
      title: s.title,
      description: s.line,
      current: s.slug,
      crumbs: [[s.title, `/resources/${s.slug}`]],
      items: list3,
      image: `/resources/og/${s.slug === "community-stories" ? "community" : s.slug}.png`,
      noindex: !list3.some((p) => p.reviewed),
      body: `${head(s.title, s.line, extra)}${first ? `<section class="r-wrap r-leadpiece">${picture(first, true)}<div>${kicker(first)}<h2><a href="${href(first)}">${e(first.title)}</a></h2><p>${e(first.dek)}</p>${byline(data2, first)}${saveBtn(first)}</div></section>` : `<section class="r-wrap r-sec">${empty("Nothing published in this section yet.")}</section>`}
${others.length ? `<section class="r-wrap r-sec"><h2>More in ${e(s.title)}</h2>${rows(data2, others)}</section>` : ""}${aside}`
    };
  }
  function searchPage(ctx) {
    const { data: data2, params } = ctx;
    const get = (k) => (params.get(k) || "").slice(0, 120);
    const f = { q: get("q"), section: get("section"), format: get("format"), topic: get("topic"), time: get("time"), stage: get("stage"), sort: get("sort") };
    const { results, suggestion } = search(data2, f);
    const per = 10, pages2 = Math.max(1, Math.ceil(results.length / per)), page = Math.min(pages2, Math.max(1, parseInt(get("page"), 10) || 1));
    const link2 = (change) => {
      const q = new URLSearchParams(Object.entries({ ...f, ...change }).filter(([, v]) => v));
      return "/resources/search" + (q.size ? "?" + q : "");
    };
    const select = (name, label, options, all) => `<div><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}"><option value="">${all}</option>${options.map(([v, t]) => `<option value="${e(v)}"${f[name] === v ? " selected" : ""}>${e(t)}</option>`).join("")}</select></div>`;
    const active = ["section", "format", "topic", "time", "stage"].filter((k) => f[k]).length;
    const formats = [...new Set(data2.pieces.map((p) => p.format))].sort().map((x) => [x, x]);
    const related2 = data2.topics.filter((t) => results.slice(0, 5).some((p) => p.meta.topics.includes(t.slug)) && t.slug !== f.topic);
    const nothing = `<div class="r-empty"><p>Nothing matches${f.q ? ` “${e(f.q)}”` : ""}${active ? " with these filters" : ""}.</p>
${suggestion ? `<p>Did you mean <a class="text-link" href="${e(link2({ q: suggestion, page: "" }))}">${e(suggestion)}</a>?</p>` : ""}${active ? `<p><a class="outline" href="${e(link2({ section: "", format: "", topic: "", time: "", stage: "", page: "" }))}">Clear the filters</a></p>` : ""}
<h2>Try a question</h2><ul>${data2.pieces.filter((p) => p.meta.question).slice(0, 5).map((p) => `<li><a href="${href(p)}">${e(p.meta.question)}</a></li>`).join("")}</ul><h2>Or follow a topic</h2><p class="r-actions">${data2.topics.map((t) => `<a class="outline" href="/resources/topics/${t.slug}">${e(t.title)}</a>`).join("")}</p></div>`;
    return {
      title: f.q ? `Search: ${f.q}` : "Search Resources",
      description: "Search Pathwisse Resources by question, topic, format, reading time and career stage.",
      noindex: true,
      crumbs: [["Search", "/resources/search"]],
      current: "search",
      resultCount: results.length,
      body: `<section class="r-wrap r-searchpage"><h1>Search</h1><form class="r-search" method="get" action="/resources/search" role="search" data-search><label for="r-q" class="sr">Search resources</label><input id="r-q" name="q" type="search" value="${e(f.q)}" maxlength="120" placeholder="For example: will AI change my job?" autocomplete="off"><button class="pill dark" type="submit">Search</button><div class="r-results" data-results aria-live="polite" hidden></div>
<details class="r-filters" data-filters${active ? " open" : ""}><summary>Filters${active ? ` (${active})` : ""}</summary><div>${select("section", "Section", sections.map((s) => [s.slug, s.title]), "All sections")}${select("format", "Content type", formats, "All types")}${select("topic", "Topic", data2.topics.map((t) => [t.slug, t.title]), "All topics")}${select("time", "Reading time", Object.entries(times).map(([k, v]) => [k, v[0]]), "Any length")}${select("stage", "Career stage", stages.map((s) => [s.id, s.label]), "Any stage")}${select("sort", "Sort by", [["newest", "Newest first"], ["oldest", "Oldest first"]], "Most relevant")}<button class="outline" type="submit">Apply</button></div></details></form>
<p class="r-count" role="status">${results.length} ${results.length === 1 ? "piece" : "pieces"}${f.q ? ` for “${e(f.q)}”` : ""}</p>
${results.length ? rows(data2, results.slice((page - 1) * per, page * per), 2) : nothing}
${pages2 > 1 ? `<nav class="pagination" aria-label="Result pages">${Array.from({ length: pages2 }, (_, i) => `<a class="outline" href="${e(link2({ page: String(i + 1) }))}"${i + 1 === page ? ' aria-current="page"' : ""}>${i + 1}</a>`).join("")}</nav>` : ""}
${related2.length && results.length ? `<p class="r-actions r-related"><span>Related topics</span>${related2.map((t) => `<a class="outline" href="/resources/topics/${t.slug}">${e(t.title)}</a>`).join("")}</p>` : ""}
<div class="r-recent" data-recent hidden></div></section>`
    };
  }
  function pathsIndex(ctx) {
    const list3 = ctx.data.paths.map((c) => ({ ...c, list: pathPieces(ctx.data, c) })).filter((c) => c.list.length);
    return {
      title: "Reading paths",
      description: "Short journeys through a career question, one piece after another.",
      current: "reading-paths",
      crumbs: [["Reading paths", "/resources/reading-paths"]],
      body: `${head("Reading paths", "Short journeys through a career question, one piece after another.")}<section class="r-wrap r-sec">${list3.length ? `<h2 class="sr">All paths</h2><div class="r-paths">${list3.map(pathCard).join("")}</div>` : empty("No reading paths are published yet.")}</section>`
    };
  }
  function pathPage(ctx, c) {
    const list3 = pathPieces(ctx.data, c);
    const other = ctx.data.paths.filter((x) => x.slug !== c.slug);
    return {
      title: c.title,
      description: c.line,
      current: "reading-paths",
      crumbs: [["Reading paths", "/resources/reading-paths"], [c.title, `/resources/reading-paths/${c.slug}`]],
      items: list3,
      body: `${head(c.title, c.line, `<p class="r-meta">${list3.length} pieces \xB7 ${total(list3)} minutes</p>`)}<section class="r-wrap r-journey" data-journey="${c.slug}">
<div class="r-meter" role="progressbar" aria-label="Path progress" aria-valuemin="0" aria-valuemax="${list3.length}" aria-valuenow="0"><i></i></div><p data-journey-status aria-live="polite">Not started. A piece counts as done when you reach the end of it.</p>
${list3.length ? `<p><a class="pill green" href="${href(list3[0])}" data-continue>Start the path</a></p><h2 class="sr">Steps</h2><ol class="r-journey-list">${list3.map((p) => `<li data-slug="${p.slug}" data-href="${href(p)}">${kicker(p)}<h3><a href="${href(p)}">${e(p.title)}</a></h3><p>${e(p.dek)}</p><p class="r-meta">${p.minutes} min<span data-done></span></p></li>`).join("")}</ol>` : empty("These pieces are not published yet.")}
<div class="r-complete" data-complete hidden><h2>Path complete</h2><p>Choose what to do with it.</p><p class="r-actions">${other.map((o) => `<a class="outline" href="/resources/reading-paths/${o.slug}">${e(o.title)}</a>`).join("")}<a class="pill green" href="/projects">Build something</a></p></div></section>`
    };
  }
  function topicsIndex(ctx) {
    const { data: data2 } = ctx;
    return {
      title: "Topics",
      description: "Follow a career question across articles, research, guides and playbooks.",
      current: "topics",
      crumbs: [["Topics", "/resources/topics"]],
      body: `${head("Topics", "Follow a question across formats.")}<section class="r-wrap r-sec"><ul class="r-topiclist">${data2.topics.map((t) => `<li><h2><a href="/resources/topics/${t.slug}">${e(t.title)}</a></h2><p class="r-bigq">${e(t.question)}</p><p class="r-meta">${data2.pieces.filter((p) => p.meta.topics.includes(t.slug)).length} pieces</p></li>`).join("")}</ul></section>`
    };
  }
  function topicPage(ctx, t) {
    const { data: data2 } = ctx, list3 = data2.pieces.filter((p) => p.meta.topics.includes(t.slug));
    const groups2 = sections.map((s) => [s, list3.filter((p) => p.category === s.slug)]).filter((g) => g[1].length);
    const careers = [...new Set(list3.flatMap((p) => p.meta.careers || []))], skills2 = [...new Set(list3.flatMap((p) => p.meta.skills || []))];
    return {
      title: t.title,
      description: `${t.question} Articles, evidence and practical guides.`,
      current: "topics",
      crumbs: [["Topics", "/resources/topics"], [t.title, `/resources/topics/${t.slug}`]],
      items: list3,
      noindex: !list3.some((p) => p.reviewed),
      body: `${head(t.title, t.question)}<section class="r-wrap r-sec">${groups2.length ? groups2.map(([s, ps]) => `<h2 class="r-group">${s.title}</h2>${rows(data2, ps)}`).join("") : empty("Nothing on this topic yet.")}</section><div class="r-wrap r-sec">${skillsAndCareers(careers, skills2)}</div>
<section class="r-wrap r-sec"><h2>Other topics</h2><p class="r-actions">${data2.topics.filter((x) => x.slug !== t.slug).map((x) => `<a class="outline" href="/resources/topics/${x.slug}">${e(x.title)}</a>`).join("")}</p></section>`
    };
  }
  function authorsIndex(ctx) {
    const { data: data2 } = ctx;
    return {
      title: "Authors and editorial desks",
      description: "Who writes Pathwisse Resources, and the rule each follows.",
      crumbs: [["Authors", "/resources/authors"]],
      body: `${head("Authors and desks", "Who writes this, and by what rule.")}<section class="r-wrap r-sec"><ul class="r-topiclist">${data2.authors.map((a) => `<li><h2><a href="/resources/authors/${a.slug}">${e(a.name)}</a></h2><p>${e(a.bio)}</p><p class="r-meta">${data2.pieces.filter((p) => p.author_slug === a.slug).length} publications</p></li>`).join("")}</ul></section>`
    };
  }
  function authorPage(ctx, a) {
    const { data: data2 } = ctx, list3 = data2.pieces.filter((p) => p.author_slug === a.slug);
    return {
      title: a.name,
      description: a.bio || `Writing by ${a.name}.`,
      crumbs: [["Authors", "/resources/authors"], [a.name, `/resources/authors/${a.slug}`]],
      items: list3,
      noindex: !list3.some((p) => p.reviewed),
      ld: { "@type": "ProfilePage", name: a.name, url: `${ORIGIN}/resources/authors/${a.slug}`, mainEntity: { "@type": a.kind === "person" ? "Person" : "Organization", name: a.name, description: a.bio } },
      body: `${head(a.name, a.bio, a.standard ? `<p class="r-take"><strong>Our rule</strong>${e(a.standard)}</p>` : "", `<p class="r-kicker"><span>${e(a.role)}</span></p>`)}<section class="r-wrap r-sec">${list3.length ? `<h2>Publications</h2>${rows(data2, list3)}` : empty("Nothing published yet.")}</section>`
    };
  }
  function savedPage(ctx) {
    const { data: data2, user, library: library2 } = ctx;
    const index = data2.pieces.map((p) => ({ s: p.slug, t: p.title, u: href(p), c: section(p.category).title, m: p.minutes, k: p.meta.topics }));
    return {
      title: "Your library",
      description: "Pieces you saved and paths you are reading.",
      noindex: true,
      private: true,
      current: "saved",
      crumbs: [["Saved", "/resources/saved"]],
      body: `${head("Your library", user ? `Signed in as ${user.email}.` : "Kept in this browser. Sign in to have it on every device.", user ? `<p class="r-actions"><button type="button" class="outline" data-signout>Sign out</button></p>` : `<p class="r-actions"><a class="outline" href="/resources/sign-in?next=/resources/saved">Sign in</a></p>`)}
<section class="r-wrap r-sec" data-library='${e(JSON.stringify(library2 || null))}'><h2>Saved</h2><div data-saved-list><div class="r-skel"></div><div class="r-skel"></div></div>
<noscript><p>Your library needs JavaScript. <a href="/resources">Browse Resources</a>.</p></noscript><h2 class="r-group">Because of what you saved</h2><div data-suggested></div>
<h2 class="r-group">Reading paths</h2><div class="r-paths">${data2.paths.map((c) => ({ ...c, list: pathPieces(data2, c) })).filter((c) => c.list.length).map(pathCard).join("")}</div></section><script type="application/json" id="r-index">${json(index)}<\/script>`
    };
  }
  function signInPage(ctx) {
    const { params, user, auth } = ctx;
    const next = safeNext(params.get("next"));
    return {
      title: "Sign in",
      description: "Sign in to keep your reading library across devices.",
      noindex: true,
      private: true,
      noBand: true,
      crumbs: [["Sign in", "/resources/sign-in"]],
      body: `<section class="r-wrap r-narrow"><h1>Keep your library</h1><p class="r-dek">${params.get("save") ? "Sign in and the piece you chose will be saved." : "Sign in to have saved pieces and reading progress on every device."}</p>
${user ? `<p>You are signed in as ${e(user.email)}.</p><p class="r-actions"><a class="pill green" href="${e(next)}">Continue</a><button type="button" class="outline" data-signout>Sign out</button></p>` : !auth ? `<p class="r-flag"><strong>Accounts aren’t connected yet.</strong> Your library still works in this browser.</p><p class="r-actions"><a class="pill green" href="${e(next)}">Go back</a></p>` : `<form class="r-form" data-signin data-next="${e(next)}" data-save-slug="${e((params.get("save") || "").slice(0, 100))}"><label for="si-email">Email</label><input id="si-email" name="email" type="email" required autocomplete="email" maxlength="254">
<label for="si-pass">${auth === "local" ? "Studio key (staff only, readers leave blank)" : "Password"}</label><input id="si-pass" name="password" type="password" ${auth === "local" ? "" : 'required minlength="8"'} autocomplete="current-password" maxlength="128">
<div class="r-actions"><button class="pill green" type="submit">Sign in</button>${auth === "supabase" ? '<button class="outline" type="submit" name="create" value="1">Create account</button>' : ""}<a href="${e(next)}">Continue without signing in</a></div><p class="form-status" role="alert" data-form-status></p></form>`}
<noscript><p>Signing in needs JavaScript.</p></noscript></section>`
    };
  }
  var safeNext = (v) => typeof v === "string" && /^\/resources(?:\/[a-z0-9\/-]*)?(?:\?[a-z0-9=&_-]*)?$/i.test(v) && !v.includes("//") ? v : "/resources/saved";
  function newsletterPage(ctx) {
    const latest = ctx.data.pieces.slice(0, 2), w = ctx.data.weekly;
    return {
      title: "The weekly letter",
      description: "One question about work, two things worth reading and one thing to try. Once a week.",
      noBand: true,
      crumbs: [["Newsletter", "/resources/newsletter"]],
      body: `<section class="r-wrap r-narrow"><h1>One good question, every week</h1><p class="r-dek">One question about work, two things worth reading and one thing to try.</p>${newsletterForm("page")}
<p class="r-meta">You confirm by email before anything is sent. Every letter has an unsubscribe link. <a href="/privacy">Privacy</a></p>
<h2>The kind of thing it holds</h2>${w ? `<p class="r-bigq">${e(w.question)}</p>` : ""}<ul>${latest.map((p) => `<li><a class="text-link" href="${href(p)}">${e(p.title)}</a></li>`).join("")}</ul></section>`
    };
  }
  function tokenPage(ctx, kind) {
    const token = (ctx.params.get("token") || "").slice(0, 100), confirm = kind === "confirm";
    return {
      title: confirm ? "Confirm your subscription" : "Unsubscribe",
      description: confirm ? "Confirm the weekly letter." : "Stop the weekly letter.",
      noindex: true,
      private: true,
      noBand: true,
      crumbs: [["Newsletter", "/resources/newsletter"], [confirm ? "Confirm" : "Unsubscribe", `/resources/newsletter/${kind}`]],
      body: `<section class="r-wrap r-narrow"><h1>${confirm ? "One click to confirm" : "Stop the weekly letter?"}</h1>
${token ? `<p>${confirm ? "Press the button to start receiving it." : "Press the button and we will stop sending it."}</p><form class="r-form" data-token="${kind}"><input type="hidden" name="token" value="${e(token)}"><button class="pill green" type="submit">${confirm ? "Confirm subscription" : "Unsubscribe"}</button><p class="form-status" role="status" data-form-status></p></form>` : `<p>This page needs the link from your email.</p>`}
<p class="r-actions"><a class="outline" href="/resources">Back to Resources</a><a class="outline" href="/resources/newsletter">Newsletter</a></p></section>`
    };
  }
  function sharePage() {
    const field = (name, label, required = true) => `<label for="s-${name}">${label}</label><textarea id="s-${name}" name="${name}" rows="4" maxlength="2000"${required ? " required" : ""}></textarea>`;
    return {
      title: "Share your story",
      description: "Tell us about a career attempt, including what did not work.",
      noindex: true,
      noBand: true,
      crumbs: [["Community Stories", "/resources/community-stories"], ["Share your story", "/resources/community-stories/share"]],
      current: "community-stories",
      body: `<section class="r-wrap r-narrow"><h1>Tell us about the attempt, including what failed</h1><p class="r-dek">Only the editors see this. Nothing is published without your written consent.</p>
<form class="r-form" data-story><label for="s-name">Your name</label><input id="s-name" name="name" required maxlength="120" autocomplete="name"><label for="s-email">Email</label><input id="s-email" name="email" type="email" required maxlength="254" autocomplete="email">
${field("situation", "Where were you, and what did you want?")}${field("tried", "What did you try first?")}${field("failed", "What did not work?", false)}${field("advice", "What would you tell someone at the same point?", false)}
<label class="r-check"><input type="checkbox" name="consent" required> You may read this and contact me about it.</label><button class="pill green" type="submit">Send to the editors</button><p class="form-status" role="status" data-form-status></p></form></section>`
    };
  }
  function policyPage() {
    const block = (h, items) => `<h2 id="${anchor(h)}">${h}</h2><ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
    return {
      title: "Editorial standards and principles",
      description: "How Pathwisse Resources chooses, checks, labels and corrects what it publishes.",
      crumbs: [["Editorial policy", "/resources/editorial-policy"]],
      body: `<section class="r-wrap r-narrow r-prose"><h1>Editorial standards</h1><p>Resources exists to help people decide something about their working lives. These rules apply to everything published here.</p>
${block("What we publish", ["Each piece answers a question and says who the answer is for.", "Advice says when it does not apply.", "Opinions are labelled, carry the strongest case against, and say what would change our mind."])}
${block("Evidence", ["Every figure links to its publisher.", "Forecasts are attributed to whoever made them.", "We say what a study cannot tell you."])}
${block("Honesty", ["We do not invent people, quotes, testimonials or placement results.", "Made-up scenarios are labelled illustrative and are not indexed by search engines.", "Community stories are published only with written consent."])}
${block("Review and corrections", ["A piece awaiting editorial review says so and is hidden from search engines.", "Material changes update the “updated” date.", 'Send a correction through the <a href="/contact">contact page</a>.'])}
${block("Reader data", ["Saved pieces stay in your browser unless you sign in.", "We count reads and searches without identifying you. Search wording is stored with emails and long numbers removed."])}
<p><a href="/resources">Back to Resources</a></p></section>`
    };
  }
  function notFound(ctx) {
    return {
      status: 404,
      title: "Page not found",
      description: "This resource does not exist.",
      noindex: true,
      body: `<section class="r-wrap r-narrow"><h1>This piece is not here</h1><p>It may have moved, or it was never published.</p>${searchForm(ctx.data)}<h2>Start here instead</h2><ul>${ctx.data.pieces.slice(0, 4).map((p) => `<li><a class="text-link" href="${href(p)}">${e(p.title)}</a></li>`).join("")}</ul><p class="r-actions"><a class="pill green" href="/resources">Go to Resources</a></p></section>`
    };
  }

  // ../site/src/resources/render.mjs
  function seedSnapshot() {
    const d = seedData();
    return {
      pieces: d.pieces.filter((p) => isLive(p)).map((p) => ({ ...p, date: p.published_at.slice(0, 10), updated: p.updated_at.slice(0, 10), minutes: minutes(p) })).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)),
      authors: d.authors,
      topics: d.topics,
      paths: d.paths,
      weekly: d.settings[0].value
    };
  }
  var staticPages = { search: searchPage, saved: savedPage, "sign-in": signInPage, newsletter: newsletterPage, "editorial-policy": policyPage, topics: topicsIndex, authors: authorsIndex, "reading-paths": pathsIndex };
  function pageFor(ctx) {
    const parts = ctx.path.split("/").filter(Boolean).slice(1);
    const [one, two] = parts, { data: data2 } = ctx;
    if (!parts.length) return home(ctx);
    if (parts.length === 1) return section(one) ? sectionPage(ctx, section(one)) : Object.hasOwn(staticPages, one) ? staticPages[one](ctx) : null;
    if (parts.length !== 2) return null;
    if (one === "newsletter") return ["confirm", "unsubscribe"].includes(two) ? tokenPage(ctx, two) : null;
    if (one === "community-stories" && two === "share") return sharePage(ctx);
    if (section(one)) {
      const p = data2.pieces.find((x) => x.slug === two && x.category === one);
      return p ? articlePage(ctx, p) : null;
    }
    const find = (list3) => list3.find((x) => x.slug === two);
    if (one === "topics") return find(data2.topics) ? topicPage(ctx, find(data2.topics)) : null;
    if (one === "authors") return find(data2.authors) ? authorPage(ctx, find(data2.authors)) : null;
    if (one === "reading-paths") return find(data2.paths) ? pathPage(ctx, find(data2.paths)) : null;
    return null;
  }
  function resourceRoutes() {
    const d = seedSnapshot();
    return [
      "/resources",
      ...sections.map((s) => `/resources/${s.slug}`),
      ...d.pieces.map(pieceHref),
      ...["reading-paths", "topics", "authors", "search", "saved", "sign-in", "newsletter", "newsletter/confirm", "newsletter/unsubscribe", "editorial-policy", "community-stories/share"].map((x) => `/resources/${x}`),
      ...d.paths.map((x) => `/resources/reading-paths/${x.slug}`),
      ...d.topics.map((x) => `/resources/topics/${x.slug}`),
      ...d.authors.map((x) => `/resources/authors/${x.slug}`)
    ];
  }
  function indexableRoutes(data2 = seedSnapshot()) {
    const live = data2.pieces.filter((p) => p.reviewed && !p.meta.illustrative);
    const has = (f) => live.some(f);
    return [
      "/resources/reading-paths",
      "/resources/topics",
      "/resources/authors",
      "/resources/newsletter",
      "/resources/editorial-policy",
      ...sections.filter((s) => has((p) => p.category === s.slug)).map((s) => `/resources/${s.slug}`),
      ...live.map(pieceHref),
      ...data2.paths.map((x) => `/resources/reading-paths/${x.slug}`),
      ...data2.topics.filter((t) => has((p) => p.meta.topics.includes(t.slug))).map((x) => `/resources/topics/${x.slug}`),
      ...data2.authors.filter((a) => has((p) => p.author_slug === a.slug)).map((x) => `/resources/authors/${x.slug}`)
    ];
  }
  function sitemap(data2) {
    const live = data2.pieces.filter((p) => p.reviewed);
    return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/resources", ...indexableRoutes(data2)].map((p) => {
      const x = live.find((y) => pieceHref(y) === p);
      return `<url><loc>${ORIGIN}${p}</loc>${x ? `<lastmod>${x.updated}</lastmod>` : ""}</url>`;
    }).join("")}</urlset>`;
  }
  function feed(data2) {
    const list3 = data2.pieces.filter((p) => p.reviewed && !p.meta.illustrative).slice(0, 30);
    return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Pathwisse Resources</title><link>${ORIGIN}/resources</link><description>Ideas for working lives</description>${list3.map((a) => `<item><title>${e(a.title)}</title><link>${ORIGIN}${pieceHref(a)}</link><guid>${ORIGIN}${pieceHref(a)}</guid><pubDate>${(/* @__PURE__ */ new Date(a.date + "T00:00:00Z")).toUTCString()}</pubDate><description>${e(a.dek)}</description></item>`).join("")}</channel></rss>`;
  }

  // ../site/src/resources/auth.mjs
  var cookie = (name, value, secure, age) => `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? "; Secure" : ""}`;
  var sessionCookies = (s, secure) => [cookie("pw_res", s?.access || "", secure, s ? 60 * 60 * 24 * 30 : 0), cookie("pw_res_r", s?.refresh || "", secure, s?.refresh ? 60 * 60 * 24 * 30 : 0)];

  // ../site/src/resources/studio.mjs
  var studioViews = {
    pieces: { title: "Pieces", role: "author" },
    edit: { title: "Editor", role: "author", hidden: true },
    media: { title: "Media", role: "author" },
    paths: { title: "Reading paths", role: "editor" },
    authors: { title: "Authors & desks", role: "editor" },
    topics: { title: "Topics", role: "editor" },
    settings: { title: "Weekly question", role: "editor" },
    submissions: { title: "Story submissions", role: "editor" },
    feedback: { title: "Reader feedback", role: "editor" },
    analytics: { title: "Performance", role: "editor" },
    subscribers: { title: "Subscribers", role: "admin" },
    members: { title: "Team & roles", role: "admin" },
    redirects: { title: "Redirects", role: "admin" }
  };
  function studioPage(ctx, view, arg, info) {
    const { user } = ctx;
    const config = { view, arg: arg || null, user: { email: user.email, role: user.role }, sections: sections.map((s) => [s.slug, s.title]), stages: stages.map((s) => [s.id, s.label]), careers: Object.entries(careerLinks), skills: Object.entries(skillLinks), widgets: widgetNames };
    const links = Object.entries(studioViews).filter(([, v]) => !v.hidden && rank(user.role) >= rank(v.role));
    const note = info.store === "memory" ? "Local preview: changes are saved to .data/resources.json on this computer." : "";
    const outbox = view === "subscribers" && info.outbox ? `<details class="r-outbox"><summary>Local outbox (${info.outbox.length}): emails that would have been sent</summary>${info.outbox.slice().reverse().map((m) => `<pre>To: ${e(m.to)}
Subject: ${e(m.subject)}

${e(m.text)}</pre>`).join("") || "<p>Nothing yet.</p>"}</details>` : "";
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${studioViews[view].title} \xB7 Studio | Pathwisse</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/resources.css"><link rel="stylesheet" href="/studio.css"><script defer src="/studio.js"><\/script></head>
<body class="resources studio"><a class="s-skip" href="#app">Skip to content</a><header class="s-head"><a href="/resources/studio" class="r-wordmark">Studio</a><p>${e(user.email)} \xB7 ${e(user.role)}</p><a href="/resources">View publication</a><button type="button" class="outline" data-signout>Sign out</button></header>
<div class="s-layout"><nav class="s-nav" aria-label="Studio"><ul>${links.map(([k, v]) => `<li><a href="/resources/studio/${k}"${k === view || view === "edit" && k === "pieces" ? ' aria-current="page"' : ""}>${v.title}</a></li>`).join("")}</ul></nav>
<main id="app" class="s-main"><h1>${studioViews[view].title}</h1>${note ? `<p class="s-note">${note}</p>` : ""}<p class="s-toast" role="status" aria-live="polite"></p><div data-view><div class="r-skel"></div><div class="r-skel"></div></div>${outbox}</main></div>
<script type="application/json" id="s-config">${json(config)}<\/script></body></html>`;
  }

  // ../site/src/resources/http.mjs
  var json2 = (value, status2 = 200, headers = {}) => Response.json(value, { status: status2, headers: { "Cache-Control": "no-store", ...headers } });
  var out = (body2, status2, type, cache = "no-store", headers = {}) => new Response(body2, { status: status2, headers: { "Content-Type": type, "Cache-Control": cache, ...headers } });
  var caches = /* @__PURE__ */ new WeakMap();
  async function load(store2) {
    if (store2.kind !== "supabase") return snapshot(store2);
    const hit = caches.get(store2);
    if (hit && Date.now() - hit.at < 3e4) return hit.data;
    const data2 = await snapshot(store2);
    caches.set(store2, { at: Date.now(), data: data2 });
    return data2;
  }
  async function body(req, max) {
    if (req.headers.get("origin") !== new URL(req.url).origin || !req.headers.get("content-type")?.startsWith("application/json")) fail(403, "Invalid origin or content type.");
    if (Number(req.headers.get("content-length")) > max) fail(413, "That is too large.");
    const raw = await req.text();
    if (raw.length > max) fail(413, "That is too large.");
    try {
      const v = JSON.parse(raw);
      if (v && typeof v === "object" && !Array.isArray(v)) return v;
    } catch {
    }
    return fail(400, "Invalid JSON.");
  }
  async function handleResources(req, deps2) {
    const u = new URL(req.url), path = u.pathname.replace(/\/$/, "") || "/";
    if (path !== "/sitemap.xml" && !/^\/(api\/)?resources(\/|$)/.test(path)) return null;
    if (/^\/resources\/(art|og)\//.test(path)) return null;
    const api = path.startsWith("/api/");
    try {
      if (api) return await apiRoute(req, deps2, path.slice("/api/resources/".length), u);
      if (req.method !== "GET" && req.method !== "HEAD") return json2({ error: "Method not allowed" }, 405);
      return await pageRoute(req, deps2, path, u);
    } catch (err) {
      const status2 = err instanceof AppError ? err.status : 503;
      if (!(err instanceof AppError)) console.error(JSON.stringify({ event: "resources_error", path, error: err?.message }));
      const message = err instanceof AppError ? err.message : "Something failed on our side. Nothing you entered was lost from your screen.";
      if (api) return json2({ error: message }, status2);
      return out(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${status2} | Pathwisse</title><body style="font-family:Arial;max-width:36rem;margin:15vh auto;padding:0 24px;color:#132B4F"><h1>${status2 === 404 ? "Not found" : "We could not load this"}</h1><p>${e(message)}</p><p><a href="/resources">Go to Resources</a></p></body></html>`, status2, "text/html; charset=utf-8");
    }
  }
  async function session(req, deps2) {
    if (!deps2.auth) return { user: null };
    return deps2.auth.user(req, deps2.store).catch(() => ({ user: null }));
  }
  var withCookies = (res, renewed, url) => {
    if (renewed) for (const c of sessionCookies(renewed, url.protocol === "https:")) res.headers.append("Set-Cookie", c);
    return res;
  };
  async function pageRoute(req, deps2, path, u) {
    const { store: store2, shell } = deps2;
    if (path === "/sitemap.xml") return deps2.siteSitemap(await load(store2).catch(() => void 0));
    if (path === "/resources/feed.xml") return out(feed(await load(store2)), 200, "application/rss+xml; charset=utf-8", "public, max-age=600");
    if (path === "/resources/sitemap.xml") return out(sitemap(await load(store2)), 200, "application/xml; charset=utf-8", "public, max-age=600");
    let m;
    if (m = path.match(/^\/resources\/media\/([a-z0-9-]{1,60})$/)) {
      const media = await store2.get("media", { id: m[1] });
      if (!media) fail(404, "No such image.");
      return out(Uint8Array.from(atob(media.data), (c) => c.charCodeAt(0)), 200, media.mime, "public, max-age=86400");
    }
    const data2 = await load(store2);
    if (m = path.match(/^\/resources\/downloads\/([a-z0-9-]+)\.md$/)) {
      const p = data2.pieces.find((x) => x.slug === m[1] && x.meta.template);
      if (!p) fail(404, "No such download.");
      await recordEvent(store2, { type: "download", slug: p.slug }).catch(() => {
      });
      return out(p.meta.template + `

From Pathwisse Resources: https://pathwisse.com${pieceHref(p)}
`, 200, "text/markdown; charset=utf-8", "no-store", { "Content-Disposition": `attachment; filename="${p.slug}.md"` });
    }
    const { user, renewed } = await session(req, deps2);
    const ctx = { path, params: u.searchParams, shell, data: data2, user, auth: deps2.auth?.kind || null };
    if (path === "/resources/studio" || path.startsWith("/resources/studio/")) {
      if (!user) return new Response(null, { status: 302, headers: { Location: "/resources/sign-in?next=" + encodeURIComponent(path), "Cache-Control": "no-store" } });
      if (rank(user.role) < rank("author")) return out(document2(ctx, { status: 403, title: "No studio access", description: "Studio is for editorial staff.", noindex: true, private: true, noBand: true, body: '<section class="r-wrap r-narrow"><h1>Studio is for the editorial team</h1><p>Ask an admin to give your account a role.</p><p><a class="pill green" href="/resources">Back to Resources</a></p></section>' }), 403, "text/html; charset=utf-8");
      if (m = path.match(/^\/resources\/studio\/preview\/([a-z0-9-]+)$/)) {
        const p = await readPiece(store2, user, m[1]);
        const view2 = { ...p, date: (p.published_at || p.publish_at || p.updated_at).slice(0, 10), updated: p.updated_at.slice(0, 10), minutes: minutes(p) };
        const preview = { ...ctx, data: { ...data2, pieces: [view2, ...data2.pieces.filter((x) => x.slug !== p.slug)] } };
        return withCookies(out(document2(preview, articlePage(preview, view2, { preview: true })), 200, "text/html; charset=utf-8"), renewed, u);
      }
      const [view = "pieces", arg] = path.split("/").slice(3);
      if (!studioViews[view] || rank(user.role) < rank(studioViews[view].role)) fail(404, "No such studio page.");
      return withCookies(out(studioPage(ctx, view, arg, { store: store2.kind, outbox: deps2.mailer?.outbox }), 200, "text/html; charset=utf-8"), renewed, u);
    }
    if (path === "/resources/saved") ctx.library = user ? await library(store2, user) : null;
    if (path === "/resources/sign-in" && u.searchParams.get("next")?.startsWith("/resources/studio")) {
      if (user) return new Response(null, { status: 302, headers: { Location: "/resources/studio", "Cache-Control": "no-store" } });
    }
    let page = pageFor(ctx);
    if (!page) {
      const moved = await redirectFor(store2, data2, path);
      if (moved) return new Response(null, { status: 301, headers: { Location: moved + u.search, "Cache-Control": "no-store" } });
      page = notFound(ctx);
    }
    if (path === "/resources/search" && u.searchParams.get("q") && req.method === "GET") await recordSearch(store2, u.searchParams.get("q"), page.resultCount).catch(() => {
    });
    const cacheable = !user && !renewed && !page.private && (page.status || 200) === 200;
    return withCookies(out(document2(ctx, page), page.status || 200, "text/html; charset=utf-8", cacheable ? "public, max-age=60" : "private, no-store", { Vary: "Cookie" }), renewed, u);
  }
  var legacy = { community: "community-stories" };
  async function redirectFor(store2, data2, path) {
    const saved = await store2.get("redirects", { from_path: path }).catch(() => null);
    if (saved) return saved.to_path;
    let m;
    if ((m = path.match(/^\/resources\/category\/([a-z-]+)$/)) && section(legacy[m[1]] || m[1])) return `/resources/${legacy[m[1]] || m[1]}`;
    if (m = path.match(/^\/resources\/([a-z0-9-]+)$/)) {
      const p = data2.pieces.find((x) => x.slug === m[1]);
      if (p) return pieceHref(p);
    }
    return null;
  }
  async function apiRoute(req, deps2, route2, u) {
    const { store: store2, auth, mailer } = deps2, method = req.method;
    const secure = u.protocol === "https:";
    const limited = async (name2) => {
      const ok = await deps2.limit(name2 + ":" + (req.headers.get("CF-Connecting-IP") || "local"), req);
      if (ok === null) fail(503, "This service is not configured yet.");
      if (!ok) fail(429, "Too many attempts. Wait a minute and try again.");
    };
    if (route2 === "suggest" && method === "GET") {
      const data2 = await load(store2), q = (u.searchParams.get("q") || "").slice(0, 120);
      const item2 = (p) => ({ title: p.title, url: pieceHref(p), section: section(p.category).title, question: p.meta.question });
      return json2({ results: q.trim() ? search(data2, { q }).results.slice(0, 5).map(item2) : [], questions: data2.pieces.filter((p) => p.meta.question).slice(0, 4).map(item2) });
    }
    if (route2 === "newsletter" && method === "POST") {
      const b = await body(req, 1e3);
      await limited("news");
      await subscribe(store2, mailer, u.origin, b);
      return json2({ pending: true }, 202);
    }
    if ((route2 === "newsletter/confirm" || route2 === "newsletter/unsubscribe") && method === "POST") {
      const b = await body(req, 500);
      await limited("news-token");
      await (route2.endsWith("confirm") ? confirmSubscription : unsubscribe)(store2, b.token);
      return json2({ ok: true });
    }
    if (route2 === "events" && method === "POST") {
      const b = await body(req, 500);
      if (store2.kind === "seed") return json2({ ok: false }, 202);
      await limited("event");
      await recordEvent(store2, b);
      return json2({ ok: true }, 202);
    }
    if (route2 === "feedback" && method === "POST") {
      const b = await body(req, 2e3);
      await limited("feedback");
      await feedback(store2, b);
      return json2({ ok: true }, 201);
    }
    if (route2 === "stories" && method === "POST") {
      const b = await body(req, 12e3);
      await limited("story");
      await submitStory(store2, b);
      return json2({ ok: true }, 201);
    }
    if (route2 === "session") {
      if (!auth) fail(503, "Accounts are not connected yet.");
      if (method === "POST") {
        const b = await body(req, 1e3);
        await limited("session");
        const r = await auth.signIn(b, store2);
        const res = json2(r.pending ? { pending: true } : { ok: true });
        if (r.session) for (const c of sessionCookies(r.session, secure)) res.headers.append("Set-Cookie", c);
        return res;
      }
      if (method === "DELETE") {
        if (req.headers.get("origin") !== u.origin) fail(403, "Invalid origin.");
        await auth.signOut(req);
        const res = json2({ ok: true });
        for (const c of sessionCookies(null, secure)) res.headers.append("Set-Cookie", c);
        return res;
      }
    }
    const { user, renewed } = await session(req, deps2);
    const reply = (v, s) => withCookies(json2(v, s), renewed, u);
    if (route2 === "me" && method === "GET") return reply({ user: user && { email: user.email, name: user.name, role: user.role } });
    if (route2 === "library") {
      if (method === "GET") return reply(await library(store2, user));
      if (method === "PUT") return reply(await updateLibrary(store2, user, await body(req, 3e4)));
    }
    const parts = route2.split("/");
    if (parts[0] !== "studio") fail(404, "Not found.");
    if (!user) fail(401, "Your session ended. Sign in again; your text stays on this screen.");
    if (rank(user.role) < rank("author")) fail(403, "Studio is for the editorial team.");
    if (method !== "GET" && req.headers.get("origin") !== u.origin) fail(403, "Invalid origin.");
    const [, name, id2, action2] = parts;
    const done = (v, s = 200) => {
      caches.delete(store2);
      return reply(v, s);
    };
    if (name === "preview" && method === "POST") {
      const b = await body(req, 8e4);
      return reply({ html: render(String(b.body || ""), widgets) });
    }
    if (name === "pieces") {
      if (!id2 && method === "GET") return reply({ rows: (await listPieces(store2, user)).map(({ body: _, ...p }) => p) });
      if (!id2 && method === "POST") return done(await createPiece(store2, user, await body(req, 15e4)), 201);
      if (id2 && !action2 && method === "GET") return reply(await readPiece(store2, user, id2));
      if (id2 && !action2 && method === "PUT") return done(await savePiece(store2, user, id2, await body(req, 15e4)));
      if (action2 === "transition" && method === "POST") return done(await transition(store2, user, id2, await body(req, 1e3)));
      if (action2 === "revisions" && method === "GET") return reply({ rows: (await revisions(store2, user, id2)).map(({ snapshot: _, ...r }) => r) });
      if (action2 === "restore" && method === "POST") return done(await restore(store2, user, id2, await body(req, 1e3)));
    }
    if (name === "media") {
      if (method === "GET") return reply({ rows: await listMedia(store2, user) });
      if (method === "POST") return done(await addMedia(store2, user, await body(req, 15e5)), 201);
    }
    if (name === "import" && method === "POST") {
      await body(req, 100);
      return done(await importStarters(store2, user));
    }
    if (collectionNames.includes(name)) {
      if (method === "GET") return reply({ rows: await readCollection(store2, user, name) });
      if (method === "PUT") return done(await writeCollection(store2, user, name, await body(req, 2e4)));
      if (method === "DELETE") {
        const b = await body(req, 500);
        await deleteFrom(store2, user, name, String(b.key));
        return done({ ok: true });
      }
    }
    if (["analytics", "submissions", "feedback", "subscribers"].includes(name) && method === "GET") {
      const r = await report(store2, user, name);
      return reply(Array.isArray(r) ? { rows: r } : r);
    }
    fail(404, "Not found.");
  }

  // ../site/src/pricing.mjs
  var SALES_OPEN = false;
  var plans = [
    { code: "free", name: "Free", price: 0, list: 0, cycle: "Free forever", line: "Find your direction before you pay for anything.", cta: "Start free" },
    { code: "monthly", name: "Monthly", price: 1626, list: 2e3, per: "/month", cycle: "Billed every month", line: "For a focused stretch of learning.", cta: "Choose monthly" },
    { code: "yearly", name: "Yearly", price: 4889, list: 1626 * 12, per: "/year", cycle: "Billed once a year", line: "Time to learn, build and show your work.", cta: "Choose yearly", best: true },
    { code: "lifetime", name: "Lifetime", price: 22e3, list: 3e4, per: " once", cycle: "One-time payment", line: "For people who keep returning to learn.", cta: "Choose lifetime" }
  ];
  var plan = (code) => plans.find((p) => p.code === code);
  var rupees = (n) => "\u20B9" + n.toLocaleString("en-IN");
  function saving(p) {
    if (p.code === "monthly") return `Save ${((1 - p.price / p.list) * 100).toFixed(1)}% on the ${rupees(p.list)} list price`;
    if (p.code === "yearly") return `Save about ${Math.round((1 - p.price / p.list) * 100)}% compared with 12 monthly payments`;
    if (p.code === "lifetime") return `Save ${rupees(p.list - p.price)} on the list price`;
    return "No card needed";
  }
  var costFor = (p, months) => p.code === "monthly" ? p.price * months : p.code === "yearly" ? p.price * Math.ceil(months / 12) : p.price;
  var paid = (v) => [false, v, v, v];
  var features = [
    ["Find a direction", [
      ["Career discovery", "Compare roles by the work they involve", ["Included", "Included", "Included", "Included"]],
      ["Career guidance", "Help choosing what to do next", ["Articles and guides", "Guidance for your goal", "Guidance for your goal", "Guidance for your goal"]],
      ["Personalised learning paths", "An ordered plan for your goal", ["Preview one path", true, true, true]]
    ]],
    ["Learn", [
      ["Interactive learning", "Lessons you work through, not only watch", ["Sample lessons", true, true, true]],
      ["Customised learning content", "Adjusted to your level and goal", paid(true)],
      ["AI learning assistance", "Ask for explanations and feedback", paid("Fair-use limit")]
    ]],
    ["Practise and build", [
      ["Interactive practice labs", "Try ideas in a safe workspace", ["Sample labs", true, true, true]],
      ["Job simulations", "Rehearse decisions from real roles", ["One sample", true, true, true]],
      ["Real-world projects", "Make work you can show", paid(true)]
    ]],
    ["People", [
      ["Community access", "Learn alongside others", ["Read and ask", "Full", "Full", "Full"]],
      ["Live mentorship", "Scheduled group sessions, limited seats", [false, "Group sessions", "Group sessions", "First 12 months"]]
    ]],
    ["Show what you can do", [
      ["Skill assessments", "Check where you stand", ["Basic", true, true, true]],
      ["Capability verification", "Reviewed evidence of a skill", paid(true)],
      ["Progress and analytics", "See what moved and what is next", ["Basic", "Detailed", "Detailed", "Detailed"]],
      ["Portfolio building", "Collect projects in one place", paid(true)]
    ]]
  ];
  var faqs = [
    ["Billing", "When am I charged?", "Monthly renews every month and yearly renews every year until you cancel. Lifetime is paid once."],
    ["Cancel", "Can I cancel?", "Yes. Cancelling stops the next renewal, and you keep access until the period you paid for ends."],
    ["Refunds", "Can I get a refund?", "The refund policy is being finalised. It will be shown here and at checkout before payments open."],
    ["Upgrades", "Can I move to a bigger plan?", "Yes. Before you confirm, checkout will show exactly what you pay now and what happens to unused time."],
    ["Access", "What does lifetime mean?", "Access for as long as Pathwisse offers the service, under the lifetime terms shown at checkout. Live mentorship is included for the first 12 months."],
    ["Manage", "Where do I manage my plan?", "In your account, under Billing: your plan, renewal date, invoices and cancellation."],
    ["Tax", "Is GST included?", "Being confirmed. The final amount, including any tax, will be shown before you pay."]
  ];

  // ../site/src/pricing-pages.mjs
  var e2 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var tick = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m3 8.5 3.2 3L13 4.5"/></svg>';
  var cell = (v) => v === true ? `<span class="yes">${tick}<span class="sr">Included</span></span>` : v === false ? '<span class="no"><span aria-hidden="true">\u2013</span><span class="sr">Not included</span></span>' : e2(v);
  function document_({ path, title, description, noindex, body: body2, shell, jsonLd, css = "pricing", js = "pricing" }) {
    const url = "https://pathwisse.com" + path;
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e2(title)} | Pathwisse</title>
<meta name="description" content="${e2(description)}"><link rel="canonical" href="${url}"><meta property="og:title" content="${e2(title)} | Pathwisse"><meta property="og:description" content="${e2(description)}"><meta property="og:url" content="${url}">${noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">${[.../* @__PURE__ */ new Set(["tokens", "home", "site", "header", "pricing", css])].map((n) => `<link rel="stylesheet" href="/${n}.css">`).join("")}
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}<\/script>` : ""}</head>
<body class="pw">${shell.header}<main id="main">${body2}</main>${shell.footer}<script src="/header.js" defer><\/script><script src="/${js}.js" defer><\/script></body></html>`;
  }
  var card = (p) => `<article class="plan${p.best ? " best" : ""}" data-plan="${p.code}">
<h3>${p.name}${p.best ? " <em>Best value</em>" : ""}</h3><p class="plan-line">${p.line}</p>
<p class="plan-price">${p.list > p.price ? `<s><span class="sr">Compared with </span>${rupees(p.list)}</s>` : '<s class="none" aria-hidden="true">&nbsp;</s>'}<strong>${rupees(p.price)}</strong><span>${p.per || ""}</span></p>
<p class="plan-save">${saving(p)}</p><p class="plan-cycle">${p.cycle}${p.code === "yearly" ? ` \xB7 works out to ${rupees(Math.round(p.price / 12))} a month` : ""}</p>
<a class="pill ${p.best ? "green" : p.price ? "dark" : "line"}" href="${p.price ? `/pricing/checkout?plan=${p.code}` : "/signup"}">${p.cta}</a></article>`;
  function pricing() {
    const months = 12;
    const rows2 = plans.filter((p) => p.price).map((p) => `<li data-bar="${p.code}" data-price="${p.price}"><span>${p.name}</span><i><b></b></i><output>${rupees(costFor(p, months))}</output></li>`).join("");
    return `<section class="wrap phero"><h1>Invest in what you can do.</h1><p>Explore careers, learn by doing, build work you can show and get feedback from people. Choose how long you want to keep going.</p></section>
<section class="wrap pick" aria-labelledby="pick-h"><div class="pick-ask"><h2 id="pick-h">How long do you expect to keep learning?</h2><p class="pick-n"><output id="months-out">12 months</output></p>
<label class="sr" for="months">Months</label><input id="months" type="range" min="1" max="60" value="12">
<p class="quick">${[[3, "3 months"], [12, "1 year"], [24, "2 years"], [60, "5 years"]].map(([m, t]) => `<button type="button" data-months="${m}">${t}</button>`).join("")}</p></div>
<div><ul class="bars">${rows2}</ul><p class="pick-say" id="pick-say" aria-live="polite">Over 12 months, Yearly costs the least: ${rupees(4889)}.</p><p class="small">Total paid at today\u2019s prices. Free stays ${rupees(0)} with fewer features.</p></div></section>
<section class="wrap" aria-label="Plans"><div class="plans">${plans.map(card).join("")}</div><p class="small center">Prices in Indian rupees. ${SALES_OPEN ? "" : "Paid plans are not on sale yet: tax and refund terms are being finalised."}</p></section>
<section class="wrap sec" aria-labelledby="cmp-h"><div class="sec-head"><h2 id="cmp-h">Compare what you get</h2><label class="switch"><input type="checkbox" id="diff"> Show only what differs from Free</label></div>
<div class="tabs" role="group" aria-label="Plan to compare with Free">${plans.slice(1).map((p) => `<button type="button" data-col="${p.code}" aria-pressed="${p.code === "yearly"}">${p.name}</button>`).join("")}</div>
<div class="matrix-box"><table class="matrix" data-show="yearly"><thead><tr><th scope="col">Feature</th>${plans.map((p) => `<th scope="col" class="c-${p.code}">${p.name}<small>${rupees(p.price)}${p.per || ""}</small></th>`).join("")}</tr></thead>
${features.map(([group, list3]) => `<tbody><tr class="group"><th scope="colgroup" colspan="5">${group}</th></tr>${list3.map(([name, hint, values]) => `<tr data-same="${values.every((v) => v === values[0])}"><th scope="row">${name}<small>${hint}</small></th>${values.map((v, i) => `<td class="c-${plans[i].code}">${cell(v)}</td>`).join("")}</tr>`).join("")}</tbody>`).join("")}</table></div>
<p class="small">Monthly and Yearly include the same things; only the price and billing differ. AI help and live sessions have limits, shown before you buy.</p></section>
<section class="pband"><div class="wrap"><h2>One thing leads to the next</h2><ol class="loop">${[["Learn", "Work through a lesson and ask when you are stuck."], ["Practise", "Try a decision in a lab or job simulation."], ["Build", "Turn it into a project with a real brief."], ["Get feedback", "Bring it to a mentor session or the community."], ["Show it", "Add the reviewed work to your portfolio."]].map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol></div></section>
<section class="wrap sec faq" aria-labelledby="faq-h"><h2 id="faq-h">Before you pay</h2><div>${faqs.map(([, q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}<p><a class="text-link" href="/contact?topic=billing">Ask us about billing</a></p></div></section>
<section class="wrap end"><h2>Start with what you want to be able to do.</h2><p>The free plan is enough to find a direction and try the work.</p><p class="actions-row"><a class="pill green" href="/signup">Start free</a><a class="pill line" href="/contact">Talk to us</a></p></section>`;
  }
  var summary = (p) => `<aside class="summary"><h2>Your order</h2><dl><dt>Plan</dt><dd>${p.name}</dd><dt>Billing</dt><dd>${p.cycle}</dd><dt>Price</dt><dd>${rupees(p.price)}${p.per}</dd><dt>Tax</dt><dd>Shown before you pay</dd></dl><p class="total"><span>Due today</span><strong>${rupees(p.price)}</strong></p></aside>`;
  function checkout(p) {
    const terms3 = p.code === "lifetime" ? "I understand this is a one-time payment under the lifetime access terms." : `I understand this renews ${p.code === "monthly" ? "every month" : "every year"} at ${rupees(p.price)} until I cancel.`;
    return `<section class="wrap flow"><div><p><a class="text-link" href="/pricing">\u2190 All plans</a></p><h1>Check your plan</h1><p class="lead">Nothing is charged until you confirm on the payment screen.</p>
<fieldset class="swap"><legend>Plan</legend>${plans.filter((x) => x.price).map((x) => `<a href="/pricing/checkout?plan=${x.code}"${x.code === p.code ? ' aria-current="true"' : ""}><strong>${x.name}</strong><span>${rupees(x.price)}${x.per}</span></a>`).join("")}</fieldset>
<div class="step"><h2>Your account</h2><p>Sign in or create an account so the plan is attached to you.</p><p class="actions-row"><a class="pill line" href="/login">Log in</a><a class="pill line" href="/signup">Create account</a></p></div>
<form class="step" data-coupon><h2>Coupon</h2><div class="row"><label class="sr" for="coupon">Coupon code</label><input id="coupon" name="coupon" maxlength="40" autocomplete="off" placeholder="Code"><button class="pill line" type="submit">Apply</button></div><p role="status" data-coupon-out></p></form>
<div class="step"><label class="consent"><input type="checkbox" data-agree> <span>${terms3}</span></label><button type="button" class="pill green wide" data-pay ${SALES_OPEN ? "" : "disabled"}>Continue to payment</button>${SALES_OPEN ? "" : '<p class="small">Payments are not open yet. <a href="/contact?topic=billing">Ask us to tell you when they are</a>.</p>'}</div></div>${summary(p)}</section>`;
  }
  var states = {
    confirming: ["Confirming your payment", "This usually takes a few seconds. Keep this page open. If you close it, your account will still update once the payment is confirmed.", [], "wait"],
    success: ["You\u2019re in. Your plan is active.", "Your invoice is in your account and on its way to your email.", [["/login", "Go to my dashboard", "green"], ["/pricing/status?state=invoice", "View invoice", "line"]], "ok"],
    failed: ["The payment did not go through", "You have not been given access. If money left your account, do not pay again: contact us with the payment reference and we will check it.", [["/pricing/checkout?plan=yearly", "Try again", "green"], ["/contact?topic=billing", "Get help", "line"]], "bad"],
    interrupted: ["You have an unfinished checkout", "You chose Yearly. Continuing picks up the same order, so you are not charged twice.", [["/pricing/checkout?plan=yearly", "Continue checkout", "green"], ["/pricing", "Choose a different plan", "line"]], "wait"],
    active: ["You already have a plan", "Your Yearly plan is active. To change it, start from Billing so you can see what happens to time you have already paid for.", [["/login", "Manage my plan", "green"], ["/pricing", "Compare plans", "line"]], "ok"],
    expired: ["Your plan has ended", "Your saved work is still in your account. Renew to open paid learning again.", [["/pricing/checkout?plan=yearly", "Renew yearly", "green"], ["/pricing", "See all plans", "line"]], "wait"],
    cancel: ["Cancel your plan?", "You keep access until the end of the period you paid for. You will not be charged again.", [["/pricing/status?state=cancelled", "Cancel renewal", "line"], ["/pricing/status?state=active", "Keep my plan", "green"]], "wait"],
    cancelled: ["Renewal cancelled", "Your access continues until the date shown in Billing. You can restart any time before then.", [["/pricing", "Back to pricing", "line"]], "ok"],
    invoice: ["Invoice", "Invoices are created by the payment system after a confirmed payment. The number, tax lines and seller details appear here once GST treatment is confirmed.", [["/pricing/status?state=success", "Back", "line"]], "wait"]
  };
  function status(key) {
    const [title, text2, actions, tone] = states[key];
    return `<section class="wrap state" data-tone="${tone}"><span class="mark" aria-hidden="true">${tone === "ok" ? "\u2713" : tone === "bad" ? "!" : "\u2026"}</span><h1>${title}</h1><p class="lead">${text2}</p><p class="actions-row">${actions.map(([u, t, c]) => `<a class="pill ${c}" href="${u}">${t}</a>`).join("")}</p></section>`;
  }
  var topics2 = [
    ["general", "General", "Choosing a career or plan", "What to learn, or which plan fits"],
    ["billing", "Billing", "Payments and billing", "A charge, an invoice, cancelling"],
    ["mentorship", "Mentorship", "Mentorship", "Sessions and feedback"],
    ["institutions", "Institutions", "My college or institute", "Bring Pathwisse to students"],
    ["companies", "Companies", "Hiring or partnership", "Work with learners on real problems"],
    ["idea", "Product idea", "An idea or a problem", "Something we should fix or build"]
  ];
  function contact(params) {
    const chosen = topics2.find((t) => t[0] === params.get("topic"))?.[0] || "";
    return `<section class="wrap contact"><div><h1>How can we help?</h1><p class="lead">Pick what it\u2019s about and write to us. We reply by email.</p>
<div class="answers"><h2>You may not need to write</h2><ul><li><a href="/pricing">Compare plans and billing answers</a></li><li><a href="/career-discovery">Find a career direction</a></li><li><a href="/help">Help centre</a></li><li><a href="/login">Log in to your account</a></li></ul></div></div>
<form class="cform" data-contact novalidate><fieldset><legend>What is it about?</legend><div class="topics">${topics2.map(([id2, value, label, hint]) => `<label><input type="radio" name="topic" value="${value}" data-id="${id2}"${chosen === id2 ? " checked" : ""} required><span><strong>${label}</strong><small>${hint}</small></span></label>`).join("")}</div><p class="err" data-err="topic"></p></fieldset>
<div class="two"><p><label for="c-name">Your name</label><input id="c-name" name="name" maxlength="80" autocomplete="name" required><span class="err" data-err="name"></span></p><p><label for="c-email">Email</label><input id="c-email" name="email" type="email" maxlength="254" autocomplete="email" required><span class="err" data-err="email"></span></p></div>
<p><label for="c-msg">Your message</label><textarea id="c-msg" name="message" rows="6" minlength="10" maxlength="1800" required aria-describedby="c-help"></textarea><span class="small" id="c-help">Please don\u2019t include passwords or card numbers.</span><span class="err" data-err="message"></span></p>
<p><label class="consent"><input type="checkbox" name="consent" required> <span>Pathwisse may email me about this message.</span></label><span class="err" data-err="consent"></span></p>
<button class="pill green wide" type="submit">Send message</button><p role="status" class="form-out" data-out></p></form>
<div class="sent" data-sent hidden tabindex="-1"><span class="mark" aria-hidden="true">\u2713</span><h2>Message received</h2><p>We\u2019ll reply to <strong data-sent-to></strong>.</p><p class="actions-row"><a class="pill line" href="/contact">Send another</a><a class="pill green" href="/resources">Read while you wait</a></p></div></section>`;
  }
  function renderPricingPages(path, params = new URLSearchParams(), shell, { preview = false } = {}) {
    if (path === "/pricing") return document_({
      path,
      shell,
      title: "Pricing",
      description: "Pathwisse plans for students and working professionals: Free, Monthly, Yearly and Lifetime. Compare what each includes.",
      noindex: params.size > 0,
      body: pricing(),
      jsonLd: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.filter((f) => !["Refunds", "Tax"].includes(f[0])).map(([, q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
    });
    if (path === "/pricing/checkout") {
      const p = plan(params.get("plan"));
      return document_({ path, shell, title: "Checkout", description: "Review your Pathwisse plan before paying.", noindex: true, body: checkout(p?.price ? p : plan("yearly")) });
    }
    if (path === "/pricing/status" && preview && Object.hasOwn(states, params.get("state") || "")) return document_({ path, shell, title: states[params.get("state")][0], description: "Payment status.", noindex: true, body: status(params.get("state")) });
    if (path === "/contact") return document_({ path, shell, title: "Contact us", description: "Contact Pathwisse about careers, plans, billing, mentorship, colleges or partnerships.", noindex: false, body: contact(params) });
    return null;
  }

  // ../site/src/work.mjs
  var tracks = [
    {
      key: "growth",
      role: "Growth marketing",
      map: "Career map stage 3 \xB7 Run a campaign",
      budget: 1e5,
      unit: "\u20B9",
      boss: "Meera, Head of Marketing (simulated)",
      tickets: [["GRW-14", "Plan the launch campaign", "now"], ["GRW-15", "Read the week one results", "next"], ["GRW-16", "Fix a leaking signup page", "next"]],
      ask: "We launch the free trial on Monday. You have \u20B91,00,000. Bring us at least 300 signups and keep the cost per signup under \u20B9350."
    },
    {
      key: "product",
      role: "Product manager",
      map: "Career map stage 3 \xB7 Plan a release",
      budget: 20,
      boss: "Arjun, Engineering lead (simulated)",
      tickets: [["PRD-08", "Choose what ships this sprint", "now"], ["PRD-09", "Write the release note", "next"], ["PRD-10", "Call five users who left", "next"]],
      ask: "New users drop off in onboarding. We have 20 points of engineering time. Pick the work that helps the most and still fits."
    },
    {
      key: "ai",
      role: "AI engineer",
      map: "Career map stage 3 \xB7 Ship a retrieval feature",
      budget: 2,
      boss: "Kavya, Product manager (simulated)",
      tickets: [["AI-21", "Make the help assistant faster", "now"], ["AI-22", "Add an evaluation set", "next"], ["AI-23", "Handle questions it cannot answer", "next"]],
      ask: "Answers take too long. Get the response time under 2 seconds without answer quality falling below 80."
    }
  ];
  var kinds = { startup: "Startup", enterprise: "Enterprise", local: "Local business" };
  var projects = [
    {
      id: "bakery",
      kind: "local",
      title: "Help a neighbourhood bakery take orders online",
      who: "A family bakery",
      weeks: 4,
      team: "2 students",
      roles: "Product, marketing",
      problem: "Orders arrive by phone and chat. Some are lost, and nobody knows what sells on which day.",
      deliver: ["A simple order form the staff can run", "A one-page weekly sales view", "A short handover guide"]
    },
    {
      id: "onboarding",
      kind: "startup",
      title: "Find why new users stop after sign-up",
      who: "An early-stage software startup",
      weeks: 6,
      team: "3 students",
      roles: "Product, design, data",
      problem: "Many people create an account and never finish setting it up. The team has guesses but no evidence.",
      deliver: ["Interviews with real users", "A funnel showing where people leave", "Two tested changes"]
    },
    {
      id: "support",
      kind: "enterprise",
      title: "Sort support requests so urgent ones are seen first",
      who: "A large services company",
      weeks: 8,
      team: "4 students",
      roles: "AI, data, product",
      problem: "Every request joins one queue. Urgent problems wait behind routine questions.",
      deliver: ["A labelled sample with personal details removed", "A tested sorting method with its error rate", "A plan for human review"]
    }
  ];
  var challenges = [
    {
      id: "returns",
      title: "Cut product returns for an online clothing store",
      by: "A late-stage retail startup",
      format: "7-day challenge",
      team: "Solo or up to 3",
      tag: "Product and data",
      problem: "Too many orders come back, mostly for size. Each return costs delivery both ways and the item often cannot be resold at full price.",
      context: ["Shoppers choose a size from one generic chart.", "Most orders are placed on phones.", "The team cannot add a new step that slows checkout."],
      data: ["Sample orders and return reasons, with no personal details", "The current size chart and product page", "A recorded walkthrough with the company team"],
      submit: ["A two-page proposal", "A prototype or mock-up", "How you would measure whether it worked"],
      judge: [["Understands the cause", 30], ["Practical to build", 30], ["Evidence and measurement", 25], ["Clear communication", 15]]
    },
    {
      id: "footfall",
      title: "Bring weekday customers to a local caf\xE9",
      by: "An independent caf\xE9",
      format: "48-hour challenge",
      team: "Solo or pairs",
      tag: "Marketing",
      problem: "Weekends are full. Tuesday to Thursday afternoons are nearly empty.",
      context: ["The monthly marketing budget is ₹8,000.", "One owner and two staff; no time for daily posting.", "Most regulars live within two kilometres."],
      data: ["Hourly sales for eight weeks", "The menu with margins", "Photos of the space"],
      submit: ["A four-week plan with costs", "Three sample messages", "What you would stop doing if it fails"],
      judge: [["Fits the budget", 30], ["Fits the staff", 25], ["Likely effect", 30], ["Clarity", 15]]
    },
    {
      id: "invoices",
      title: "Read supplier invoices without retyping them",
      by: "A manufacturing enterprise",
      format: "14-day hackathon",
      team: "2 to 4",
      tag: "AI and engineering",
      problem: "Staff type invoice details by hand. Mistakes delay payments.",
      context: ["Invoices arrive as scans and photos in several layouts.", "A person must be able to check every extracted field.", "Nothing may leave the company’s approved systems."],
      data: ["Made-up invoices that match real layouts", "The fields that matter", "Rules for flagging doubtful values"],
      submit: ["A working demo", "Accuracy on the test set", "A note on where it fails"],
      judge: [["Accuracy", 35], ["Human review flow", 25], ["Reliability", 25], ["Explanation", 15]]
    }
  ];

  // ../site/src/work-pages.mjs
  var e3 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var list2 = (items) => `<ul class="ticks">${items.map((x) => `<li>${e3(x)}</li>`).join("")}</ul>`;
  var sample = '<span class="sample">Sample</span>';
  var sub = (current) => `<nav class="wrap subnav" aria-label="Experience">${[["/experience", "Overview"], ["/job-simulations", "Job simulations"], ["/challenges", "Challenges"], ["/projects", "Company projects"], ["/experience/companies", "For companies"]].map(([u, t]) => `<a href="${u}"${u === current ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  var head2 = (title, lead, extra = "") => `<section class="wrap phero"><h1>${title}</h1><p>${lead}</p>${extra}</section>`;
  var rungs = [
    ["/job-simulations", "Simulate", "Job simulations", "Tickets picked from your career map, a budget to manage and people to keep informed.", [["The problem", "Made up, shaped like the job"], ["Who sees it", "You and your reviewer"], ["Open to", "Anyone on a career map"]], "Try a ticket"],
    ["/challenges", "Compete", "Company challenges", "A company shares a problem. Many people solve it, alone or in teams, before a deadline.", [["The problem", "From a company"], ["Who sees it", "Judges, including the company"], ["Open to", "Anyone who registers"]], "See challenges"],
    ["/projects", "Deliver", "Company projects", "A small team works with a business on something it needs, with supervision.", [["The problem", "Live, with real users"], ["Who sees it", "The business that asked"], ["Open to", "Students selected for it"]], "See projects"]
  ];
  function hub() {
    return `${sub("/experience")}${head2("Get experience before the job title.", "Start in a simulated job. Take on a company’s problem. Then work on a project a business is waiting for.")}
<section class="wrap"><ol class="rungs">${rungs.map(([u, verb, name, text2, facts, cta], i) => `<li style="--i:${i}"><div><p class="verb">${verb}</p><h2>${name}</h2><p>${text2}</p></div><dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl><a class="pill ${i ? "line" : "green"}" href="${u}">${cta}</a></li>`).join("")}</ol>
<p class="small center">You can start anywhere you meet the entry need. Each step leaves work you can add to your portfolio.</p></section>
<section class="pband"><div class="wrap"><h2>Where the problems come from</h2><div class="from">${[["Startups", "From first product to scaling up: research, growth, building."], ["Enterprises", "A contained problem inside a team, with its rules and reviews."], ["Local businesses", "Practical needs: orders, customers, records, a website."]].map(([t, d]) => `<div><h3>${t}</h3><p>${d}</p></div>`).join("")}</div><p class="actions-row" style="margin-top:28px"><a class="pill light" href="/experience/companies">Bring us a problem</a></p></div></section>
<div class="tail"></div>`;
  }
  function simulations() {
    return `${sub("/job-simulations")}${head2("Do the job for a day.", "Your career map decides your ticket. You work it at a simulated desk: read the request, spend the budget, then tell your manager what happened.", '<p class="small">Pick a career below and finish the open ticket. Companies, people and results are simulated.</p>')}
<section class="wrap" data-desk data-tracks="${e3(JSON.stringify(Object.fromEntries(tracks.map((t) => [t.key, t]))))}"><div class="roles" role="group" aria-label="Career">${tracks.map((t, i) => `<button type="button" data-role="${t.key}" aria-pressed="${!i}">${t.role}</button>`).join("")}</div>
<div class="desk">
<div class="bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><strong>Your workspace</strong><span data-map>${tracks[0].map}</span></div>
<aside class="tickets" aria-label="Your tickets"><h2>Assigned to you</h2><ul data-tickets>${tracks[0].tickets.map(([id2, t, s]) => `<li data-s="${s}"><span>${id2}</span>${t}<em>${s === "now" ? "Open" : "Later"}</em></li>`).join("")}</ul></aside>
<div class="window">
<div class="msg"><p class="from-line" data-boss>${tracks[0].boss}</p><p data-ask>${tracks[0].ask}</p></div>
<div class="steps" role="group" aria-label="Ticket steps"><button type="button" data-step="work" aria-pressed="true">1. Do the work</button><button type="button" data-step="update" aria-pressed="false">2. Update your manager</button></div>
<div data-panel="work"><div data-controls></div><div class="meters" data-meters aria-live="polite"></div><p class="verdict" data-verdict aria-live="polite"></p><button type="button" class="pill green" data-next>Write the update</button></div>
<div data-panel="update" hidden><label for="upd">Your update</label><textarea id="upd" rows="6" maxlength="1200" placeholder="What did you decide? What numbers support it? What could go wrong? What happens next?"></textarea>
<ul class="checks" data-checks aria-live="polite"><li data-c="decision">Says what you decided</li><li data-c="number">Gives a number</li><li data-c="risk">Names a risk</li><li data-c="next">States the next step</li></ul>
<p class="small">These checks look for words, not quality. A reviewer judges the work.</p><p class="actions-row"><button type="button" class="pill line" data-draft>Start me off</button><button type="button" class="pill green" data-send>Send update</button></p>
<div class="reply" data-reply role="status" hidden></div></div>
<noscript><p>Turn on JavaScript to work the ticket.</p></noscript></div></div></section>
<section class="wrap sec"><h2>What a ticket asks of you</h2><ol class="loop light">${[["Read", "Work out what is really being asked."], ["Plan", "Choose within a budget of money, time or points."], ["Do", "Use the tools and see the effect of your choices."], ["Report", "Tell the people waiting what you did and what is next."]].map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol></section><div class="end"><h2>Ready for someone else’s problem?</h2><a class="pill green" href="/challenges">See company challenges</a></div>`;
  }
  function challengeList() {
    return `${sub("/challenges")}${head2("Solve a problem a company has.", "Each challenge states the problem, what you get to work with and how it is judged, before you commit.")}
<section class="wrap cards">${challenges.map((c) => `<article><p>${sample}<span>${c.format}</span></p><h2><a href="/challenges?id=${c.id}">${c.title}</a></h2><p class="who">${c.by}</p><p>${c.problem}</p><dl><dt>Skills</dt><dd>${c.tag}</dd><dt>Team</dt><dd>${c.team}</dd></dl></article>`).join("")}</section>
<p class="wrap small center">These are examples of the format. No challenge is open for entries yet.</p><div class="tail"></div>`;
  }
  function challengeDetail(c, state) {
    if (state === "submitted") return `<section class="wrap state" data-tone="ok"><span class="mark" aria-hidden="true">✓</span><h1>Submission received</h1><p class="lead">You can edit it until the deadline. Results and feedback appear here after judging.</p><p class="actions-row"><a class="pill green" href="/challenges?id=${c.id}">Back to the challenge</a><a class="pill line" href="/challenges">All challenges</a></p></section>`;
    const block = (id2, title, body2) => `<section id="${id2}" class="block"><h2>${title}</h2>${body2}</section>`;
    return `${sub("/challenges")}<section class="wrap phero"><p><a class="text-link" href="/challenges">← All challenges</a></p><h1>${c.title}</h1><p>${c.by} \xB7 ${c.format} \xB7 ${c.team} ${sample}</p></section>
<div class="wrap brief"><nav aria-label="On this page">${[["problem", "Problem"], ["context", "Context"], ["data", "What you get"], ["submit", "What to submit"], ["judge", "Judging"], ["rules", "Timeline and rules"]].map(([i, t]) => `<a href="#${i}">${t}</a>`).join("")}</nav><div>
${block("problem", "The problem", `<p class="lead">${c.problem}</p>`)}${block("context", "What you should know", list2(c.context))}${block("data", "What you get", list2(c.data))}${block("submit", "What to submit", list2(c.submit))}
${block("judge", "How it is judged", `<ul class="weights">${c.judge.map(([t, w]) => `<li><span>${t}</span><i><b style="width:${w * 2}%"></b></i><output>${w}%</output></li>`).join("")}</ul>`)}
${block("rules", "Timeline and rules", `<ol class="time">${["Register and read the brief", "Ask the company your questions", "Submit your work", "Judging and written feedback"].map((x) => `<li>${x}</li>`).join("")}</ol><p>Dates, rewards and who owns the submitted work are agreed with the company and shown here before registration opens.</p>`)}
<section class="block enter"><h2>Submit your work</h2><label for="s-link">Link to your work</label><input id="s-link" type="url" placeholder="https://" disabled><button type="button" class="pill green" disabled>Register to enter</button><p class="small">Entries are not open for this sample. <a href="/contact?topic=general">Ask to hear about open challenges</a>.</p></section></div></div><div class="tail"></div>`;
  }
  function projectList(params) {
    const kind = Object.hasOwn(kinds, params.get("kind") || "") ? params.get("kind") : "";
    return `${sub("/projects")}${head2("Build something a business is waiting for.", "Small supervised teams, a defined outcome and a fixed number of weeks.")}
<div class="wrap chips" role="group" aria-label="Type of business">${[["", "All"], ...Object.entries(kinds)].map(([k, t]) => `<a href="/projects${k ? "?kind=" + k : ""}"${k === kind ? ' aria-current="true"' : ""}>${t}</a>`).join("")}</div>
<section class="wrap cards">${projects.filter((p) => !kind || p.kind === kind).map((p) => `<article><p>${sample}<span>${kinds[p.kind]}</span></p><h2><a href="/projects?id=${p.id}">${p.title}</a></h2><p class="who">${p.who}</p><p>${p.problem}</p><dl><dt>Length</dt><dd>${p.weeks} weeks</dd><dt>Team</dt><dd>${p.team}</dd></dl></article>`).join("")}</section>
<section class="wrap sec"><h2>How you get on a project</h2><ol class="loop light">${[["Show readiness", "Finish a simulation or share related work."], ["Apply", "Say why this problem and how many hours you have."], ["Get matched", "A small team with a mentor and a company contact."], ["Check in weekly", "Show progress, hear changes, adjust."], ["Hand over", "Deliver, get written feedback, add it to your portfolio."]].map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol></section><div class="tail"></div>`;
  }
  function projectDetail(p) {
    return `${sub("/projects")}<section class="wrap phero"><p><a class="text-link" href="/projects">← All projects</a></p><h1>${p.title}</h1><p>${p.who} \xB7 ${kinds[p.kind]} ${sample}</p></section>
<div class="wrap flow"><div><section class="block"><h2>The problem</h2><p class="lead">${p.problem}</p></section><section class="block"><h2>What the team delivers</h2>${list2(p.deliver)}</section>
<section class="block"><h2>Week by week</h2><ol class="time"><li>Week 1: understand the problem and agree what done means</li><li>Weeks 2 to ${p.weeks - 1}: build, test and check in every week</li><li>Week ${p.weeks}: hand over and get feedback</li></ol></section>
<section class="block"><h2>Before you join</h2><p>Confidentiality, ownership of the work, any payment and whether you may show it in your portfolio are agreed in writing for each project.</p></section></div>
<aside class="summary"><h2>At a glance</h2><dl><dt>Length</dt><dd>${p.weeks} weeks</dd><dt>Team</dt><dd>${p.team}</dd><dt>Roles</dt><dd>${p.roles}</dd><dt>Support</dt><dd>Mentor and company contact</dd></dl><button type="button" class="pill green wide" disabled>Apply</button><p class="small">Applications are not open for this sample.</p></aside></div>`;
  }
  var companyFit = [
    ["A good fit", ["You run a startup or growing business of about 10 to 100 people", "You have a useful piece of work nobody has time for", "One person can decide, and can give an hour a week", "You may want to hire interns or junior people"]],
    ["Not a fit yet", ["The work is urgent, or your live product depends on it", "It needs real customer data that cannot be removed or replaced", "The request is a whole product, not one problem", "Nobody on your side can answer questions"]]
  ];
  var companyWork = [
    ["Internal tools", "Replace a spreadsheet or a chat group with a simple tool your staff can run."],
    ["Dashboards and reports", "Bring scattered numbers into one view, with a note on what they mean."],
    ["AI assistants", "Sort requests, draft replies or search documents, with a person checking."],
    ["Prototypes", "Turn one idea into something you can put in front of customers."],
    ["User research", "Talk to users, find where they get stuck and suggest what to change."],
    ["Testing", "Check a product or feature step by step and report what breaks."]
  ];
  var companyTerms = [
    ["What does it cost?", "We agree the price with you after we understand the problem, and before any work starts."],
    ["Who owns the work?", "Ownership, confidentiality and whether students may show the work are agreed in writing for each project."],
    ["Who checks the students’ work?", "Every team is supervised. You see progress each week, so problems show up early."],
    ["Can we hire someone from the team?", "Yes, you can talk to students about a role after the project. Neither side is obliged to."],
    ["What happens after I send a brief?", "We read it and reply by email. If it fits, we set up a short call to agree the scope. If it doesn’t, we tell you."]
  ];
  var companySizes = ["1 to 9", "10 to 100", "101 to 500", "More than 500"];
  function companies() {
    return `${sub("/experience/companies")}${head2("Hand us the work your team never gets to.", "A supervised student team takes on one clear problem and hands over something you can use. Most projects are planned for 4 to 8 weeks.", '<p class="actions-row"><a class="pill green" href="#brief">Share a problem</a><a class="pill line" href="/projects">See sample projects</a></p>')}
<section class="wrap fit" aria-label="Is this right for you?">${companyFit.map(([t, items], i) => `<div${i ? "" : ' class="yes"'}><h2>${t}</h2>${list2(items)}</div>`).join("")}</section>
<section class="wrap sec"><h2>Work that suits a student team</h2><div class="suits">${companyWork.map(([t, d]) => `<div><h3>${t}</h3><p>${d}</p></div>`).join("")}</div></section>
<section class="pband"><div class="wrap"><h2>How a project runs</h2><ol class="loop">${[["Share", "Send the problem using the form below."], ["Scope", "We agree one outcome, the length and the terms."], ["Match", "We pick a small team and a supervisor."], ["Build", "You see progress and give feedback each week."], ["Hand over", "You get the work and a guide to using it."]].map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol></div></section>
<section class="wrap sec brief-head" id="brief"><h2>Tell us the problem</h2><p class="lead">A few lines are enough. The preview shows the brief as students would read it.</p></section>
<div class="wrap make"><form class="cform" data-brief novalidate>
<fieldset><legend>Your business</legend><div class="chips pick-kind">${Object.entries(kinds).map(([k, t], i) => `<label><input type="radio" name="kind" value="${t}"${i ? "" : " checked"}><span>${t}</span></label>`).join("")}</div></fieldset>
<fieldset><legend>How many people work there?</legend><div class="chips pick-kind">${companySizes.map((t, i) => `<label><input type="radio" name="size" value="${t}"${i === 1 ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>
<fieldset><legend>What do you want?</legend><div class="chips pick-kind"><label><input type="radio" name="format" value="Company project" checked><span>A team to work on it</span></label><label><input type="radio" name="format" value="Company challenge"><span>A challenge many can enter</span></label></div></fieldset>
<p><label for="b-title">The problem in one line</label><input id="b-title" name="title" maxlength="100" placeholder="Orders get lost between phone and chat"></p>
<p><label for="b-problem">What happens today?</label><textarea id="b-problem" name="problem" rows="3" maxlength="600"></textarea></p>
<p><label for="b-done">What would a good result look like?</label><textarea id="b-done" name="done" rows="2" maxlength="300"></textarea></p>
<div class="two"><p><label for="b-name">Your name</label><input id="b-name" name="name" maxlength="80" autocomplete="name"></p><p><label for="b-email">Work email</label><input id="b-email" name="email" type="email" maxlength="254" autocomplete="email"></p></div>
<p><label for="b-company">Company name or website</label><input id="b-company" name="company" maxlength="120" autocomplete="organization"></p>
<label class="consent"><input type="checkbox" name="time" value="yes"> <span>Someone here can give the team an hour a week.</span></label>
<label class="consent"><input type="checkbox" name="consent"> <span>Pathwisse may email me about this brief.</span></label>
<button class="pill green wide" type="submit">Send brief</button><p class="small">Don’t include confidential data. We agree terms before anything is shared with students.</p><p class="form-out" role="status" data-out></p><button class="pill line" type="button" data-copy hidden>Copy my brief</button></form>
<aside class="preview-brief" aria-label="Preview of your brief"><p class="small">Preview</p><p class="who"><span data-v="format">Company project</span> \xB7 <span data-v="kind">Startup</span></p><h2 data-v="title">Your problem appears here</h2><h3>What happens today</h3><p data-v="problem">Not described yet.</p><h3>A good result</h3><p data-v="done">Not described yet.</p></aside></div>
<section class="wrap sec faq"><div><h2>Before you decide</h2></div><div>${companyTerms.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section><div class="tail"></div>`;
  }
  function renderWorkPages(path, params = new URLSearchParams(), shell, { preview = false } = {}) {
    const page = (title, description, body2, noindex = false) => document_({ path, shell, title, description, noindex: noindex || params.size > 0, body: body2, css: "work", js: "work" });
    if (path === "/experience") return page("Experience", "Job simulations, company challenges and supervised company projects for students and working professionals.", hub());
    if (path === "/job-simulations") return page("Job simulations", "Work a ticket from your career map at a simulated desk, manage a budget and update your manager.", simulations());
    if (path === "/experience/companies") return page("Student project teams for startups and growing businesses", "Hand one contained problem to a supervised student team: internal tools, dashboards, AI assistants, prototypes, research and testing.", companies());
    if (path === "/challenges") {
      const c = challenges.find((x) => x.id === params.get("id"));
      return page(c ? c.title : "Company challenges", "Challenge statements from companies, with context, deliverables and judging.", c ? challengeDetail(c, preview ? params.get("state") : "") : challengeList(), Boolean(c));
    }
    if (path === "/projects") {
      const p = projects.find((x) => x.id === params.get("id"));
      return page(p ? p.title : "Company projects", "Supervised projects with startups, enterprises and local businesses.", p ? projectDetail(p) : projectList(params), Boolean(p));
    }
    return null;
  }

  // ../site/src/resources/mail.mjs
  function outboxMailer(log = () => {
  }) {
    const outbox = [];
    return { kind: "outbox", outbox, async send(m) {
      outbox.push({ ...m, at: (/* @__PURE__ */ new Date()).toISOString() });
      if (outbox.length > 50) outbox.shift();
      log(m);
    } };
  }

  export { handleResources, renderPricingPages, renderWorkPages, memoryStore, seedData, seedSnapshot, outboxMailer, tables, resourceRoutes, indexableRoutes, sitemap as resourcesSitemap, feed, ORIGIN, pieceHref, sections as resourceSections, AppError };
