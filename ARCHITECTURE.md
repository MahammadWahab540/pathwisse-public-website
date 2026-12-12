# Pathwisse public website architecture

## Repository audit
Repository: `MahammadWahab540/pathwisse_platfrom_V2`, default branch `main`. Read through GitHub connector (read access succeeded; no files changed).
- `apps/web/package.json`: React 18, React Router, Vite, Tailwind, shared design tokens/UI/contracts.
- `apps/web/src/App.tsx`: `/` is WelcomePage, `/projects` and `/community` redirect to learner workspace; `/auth/login`, `/auth/signup`, `/auth/callback`, `/landing/:slug`, `/account`, `/roadmap/:roadmapId`, `/workspace/:roadmapId` are established routes.
- `apps/api/src/index.ts`: Hono, existing auth utilities, admin curriculum, projects, media, community, labs, account and roadmap services.
- `apps/api/src/routes/catalog.ts`: active canonical career/skill catalogue and slug lookup.
- `apps/api/src/routes/roadmaps.ts`: public overview; authenticated enrollment/progress and workspace endpoints.
- `apps/api/src/utils/authSession.ts`: existing WorkOS-derived session validation with cookie and bearer support, platform/institution roles.
- `wrangler.jsonc`: existing Worker serves learner app assets and `/api/*`; observability enabled.

## Boundary and stack decision
Deploy public website separately on `pathwisse.com`; keep learner app on `app.pathwisse.com`. No replacement of learner routes, session store, content, or billing. This package uses native ESM server-rendered HTML and progressive enhancement, with a TypeScript Hono Worker adapter. This is a deliberate deviation from preferred React/Vite/Tailwind because the original HTML is directly reusable and package registry access was unavailable. No new package lock can be verified here. A later integration can use React islands or port the shared templates into the existing monorepo; do not silently change the learner app's `/` route.

## Microfrontend Architecture
This repository operates both as an independently deployable Cloudflare Worker microfrontend (`pathwisse.com`) and as a composable Web Component host:
- **Route-level composition:** Deploy behind Cloudflare Workers / router rules so public routes (`/`, `/career-paths/*`, `/skills/*`, `/job-simulations/*`, `/projects/*`, `/labs/*`, `/pricing`) resolve here while authenticated workspace routes live on `app.pathwisse.com`.
- **Component-level composition:** `public/microfrontend.js` registers `<pathwisse-logo-wall>` (Shadow DOM isolated with `tokens.css` + `home.css`) and exposes `window.PathwisseMFE.mountLogoWall(target, { baseUrl })`.
- **Discovery manifest:** `GET /api/public/mfe/manifest.json` exposes component metadata and public routes for host shell integration.

## Runtime
`src/catalog.mjs` — route registry, role/skill/experience model, filters and local preview data.
`src/render.mjs` — shared layouts, catalogue, role/skill/roadmap/project/lab/simulation templates, SEO and sitemap.
`src/service.mjs` — Fetch API-compatible request handling, security headers, input validation, catalog APIs, explicit error status, CMS reads, opt-in inquiry submissions and upstream adapter.
`src/worker.ts` — Hono Worker adapter. `src/server.mjs` — dependency-free local Node preview. `src/build.mjs` — static generation.
`public/site.js` — native interactive controls, browser-local persistence, opt-in live catalogue fetch and contact form.

## API contracts
| Endpoint | Auth/access | Behavior |
|---|---|---|
| GET /health | Public | Runtime status; not a dependency readiness probe |
| GET /api/public/catalog/:section | Public | Preview search, category, page, limit |
| GET /api/public/content/:section | Public | Published CMS entries through Supabase publishable key and RLS |
| GET /api/public/platform/catalog/:type | Public | Existing active canonical career/skill catalogue |
| GET /api/public/platform/catalog/:type/:slug | Public | Existing canonical item |
| GET /api/public/platform/roadmap/:slug | Public | Existing roadmap overview; no user data forwarded |
| POST /api/public/inquiries | Same-origin, limited | Validates input and consent, rate limiter, server-only DB insert; disabled unless explicitly configured |

Platform proxy uses fixed allowlisted endpoints and does not forward cookies, auth tokens or arbitrary URLs. Actual live domain/API behavior is not verified. WorkOS login/signup uses top-level navigation to existing app routes; no duplicate credential collection. Dodo payment checkout is not implemented; pricing links to the existing account page, not an assumed checkout. Existing pricing entitlement and billing behavior must be confirmed before launch.

## Data model
Career domain → career family → role ↔ skill ↔ learning experience → capability definition. `db/0001_public_website.sql` is a proposed additive schema with explicit grants and RLS, not an applied migration. Verify against canonical taxonomy; ideally map existing identifiers and avoid creating a competing source of truth. User verification and authenticated learning progress remain in the learner platform. New content is readable only if published; service role writes only. No anonymous inquiry reads. The CMS read API is connected in source and mocked in tests; a dedicated admin editor and taxonomy runtime mapping are not yet implemented. Use authorized database/admin tooling for content publication until integration with existing Admin Studio is complete.

## Security and data handling
Escaped text rendering, no arbitrary HTML in CMS, restrictive resource policy (inline style/script allowance remains for original preview/JSON-LD), origin validation, bounded request values, server-only service secret, request IDs and redacted structured errors. Production inquiry flag defaults off; requires a Cloudflare rate-limit binding and approved consent/retention policy. Local saves/notes are device-only, not synced, not credentials or verified capability. No new analytics tracking is installed. Worker observability is configured; external error monitoring and analytics are pending integration and consent review.

## Verification and release gates
- Local generation and 10 automated Node tests passed, including 120-route rendering, internal href validation, search/filter/pagination, 404, input validation, CSP/header checks, disabled integrations, mocked CMS and inquiry success, and safe CMS text rendering.
- Browser test suite included, but Chromium administrator policy blocked navigation in this environment. No verified responsive screenshots or browser E2E result.
- The Hono Worker has not been compiled/deployed; package dependencies could not be downloaded. No live Supabase migrations, RLS tests, WorkOS login, Dodo checkout, upstream API, monitoring or accessibility audit performed.
- Launch gates: review canonical taxonomy and API origin; install dependencies and commit a lockfile; typecheck and Worker dry run; apply migration only after database review; verify real published content and admin permissions; run browser and accessibility checks; approve legal pages, pricing and marketing claims; configure analytics/error monitoring; validate auth and payments in the existing app; confirm DNS and rollback plan. Do not enable inquiries without retention policy and rate limiting.
