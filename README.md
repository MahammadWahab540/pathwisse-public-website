# Pathwisse public website — runnable implementation baseline

A separate public website built from the supplied homepage with 120 rendered routes, a shared visual system, interactive experiences, public API handlers and proposed Supabase schema. This is a candidate implementation, not a production-certified release.

## Run locally (Node 22+)

```sh
npm run dev
# Open http://127.0.0.1:4173
npm test
npm run build
```

The local preview, tests and static build do not require npm install. Use the Node server rather than double-clicking HTML: it serves assets, query-based catalogue filters, dynamic pages and API responses. `dist/` is the generated static output; a static-only host cannot execute server search and contact endpoints.

## Integration
Copy this folder into the existing repository as a separate public-site application, after reviewing `ARCHITECTURE.md`. The existing learner app remains unchanged. Review root `DESIGN.md` and `SITEMAP.md`. To deploy, first install exact declared dependencies and generate a lockfile, then run the Worker validation and deployment steps in an authorized environment. Do not deploy as-is to production. The local server intentionally disables live CMS and contact submissions.

Cloudflare Worker bindings: `ASSETS`, optional `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, server secret `SUPABASE_SERVICE_ROLE_KEY`; if approved, set `ENABLE_INQUIRIES=true` and configure `INQUIRY_RATE_LIMIT` binding. Do not expose the service role secret or enable the contact form without approved privacy and retention rules. API upstream is fixed to `https://app.pathwisse.com` and requires live verification. The schema is a proposal, not an applied migration.

## Browser verification
`python tests/browser.py` requires Python Playwright and Chromium. Set executable path in the script if different. Chromium is policy-blocked in the authoring environment; the suite was not completed. No claim of end-to-end production readiness is made.

## Publication status
Role, project, simulation and community examples are illustrative. Current pricing, legal language, startup listings, live mentorship and verification must be populated or approved by the owner. No fake testimonials or placement promises. Do not publish draft legal pages. No GitHub commit, live deployment, migration or account change has been performed.

## Experience, Pricing and Resources

`src/experience/engine.mjs` is a portable, Fetch-style engine ported from the Resources preview artifact. It renders `/experience`, `/job-simulations`, `/challenges`, `/projects`, `/experience/companies`, `/pricing`, `/pricing/checkout`, `/contact` and the whole `/resources` publication (articles, perspectives, research, playbooks, reading paths, topics, authors, search, saved library, newsletter, sign-in). `src/experience/index.mjs` wires it into the site with the shared header and footer. Detail pages such as `/job-simulations/:slug` still fall through to the existing renderer.

- Reads work everywhere. The content store is a read-only seed, so every write (newsletter, feedback, stories, save to account, studio) answers 503 "not available yet" instead of pretending to save.
- The editorial studio (`/resources/studio`) needs a signed-in editor. No auth is configured, so it redirects to sign-in and its API answers 401.
- `/pricing/status` and challenge submitted states are preview-only and return 404 here.
- Sample content is labelled illustrative; there are no testimonials.
