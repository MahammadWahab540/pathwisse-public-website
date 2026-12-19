# Pathwisse Microfrontend, Attribution & Payment Integration Guide

**Architectural principle:** Independent deployment. Shared infrastructure. Unified user experience.

---

## 1. Repository Audit Summary

| Repository | Local Path | Role | Runtime / Stack |
|---|---|---|---|
| `MahammadWahab540/pathwisse-public-website` | `pathwisse-website/` | Independently deployable public marketing & discovery MFE (`pathwisse.com`) | Native ESM SSR + static build (`dist/`), Hono Worker / AWS Lambda / Node server |
| `MahammadWahab540/pathwisse-platform` | `pathwisse-app/` | Core multi-zone MFE monorepo (`apps/web`, `apps/blog`, `apps/admin`, `apps/billing`, `packages/db`, `packages/ui`) | Next.js App Router, Drizzle ORM, PostgreSQL, Razorpay (INR + 18% GST) |
| `MahammadWahab540/pathwisse_platfrom_V2` | Remote reference (`ARCHITECTURE.md`) | Legacy/V2 learner app (`app.pathwisse.com`, React 18 / Hono Worker / WorkOS) | Not checked out locally; keep public links pointing to `https://app.pathwisse.com` |

### Existing Mechanisms Reused (No Parallel Systems)
- **Authentication / Session:** Signed HTTP-only cookies (`pw_user_session`, `pw_session`, `pw_admin_session`) verified with HMAC-SHA256 + `crypto.timingSafeEqual` in `pathwisse-app/apps/billing/src/lib/session.ts`. Public website never collects passwords.
- **Payments & Entitlements:** Razorpay INR + Indian GST (`SAC 999293`) implemented in `pathwisse-app/apps/billing` (`POST /api/checkout/session`, `POST /api/checkout/verify`, `POST /api/webhooks/razorpay`). PostgreSQL `orders`, `subscriptions`, `invoices`, and `webhook_events` remain the single source of truth.
- **MFE Discovery:**
  - Public website: `GET /api/public/mfe/manifest.json`, `public/microfrontend.js` (`<pathwisse-logo-wall>`, `window.PathwisseMFE`).
  - Core platform: `GET /api/mfe/manifest.json` (`apps/web/src/app/api/mfe/manifest.json/route.ts`).
- **CSP Compliance:** Public website serves all CSS, fonts, icons, images, and scripts from `'self'` (`stitch.css`, `fonts.css`, `buttons.css`, `header.css`, `attribution.js`).

---

## 2. Microfrontend Integration Contracts

### Route Ownership
| Path / Domain | Owner |
|---|---|
| `pathwisse.com/` (`/*` marketing, `/career-paths/*`, `/skills/*`, `/roadmaps/*`, `/experience`, `/pricing`, `/resources`, `/blog`) | `pathwisse-public-website` |
| `billing.pathwisse.com` (`/checkout`, `/checkout/success`, `/checkout/failure`, `/account`, `/account/billing`, `/api/checkout/*`, `/api/webhooks/razorpay`) | `pathwisse-app/apps/billing` |
| `app.pathwisse.com` (`/auth/login`, `/auth/signup`, `/landing/:slug`, `/roadmap/:id`, `/workspace/:id`) | Learner Platform (`pathwisse_platfrom_V2` / `apps/web`) |
| `admin.pathwisse.com` (`/admin/*`) | `pathwisse-app/apps/admin` |

### Manifest Endpoints
- **Public Website:** `GET /api/public/mfe/manifest.json`
  - Exposes `name`, `version`, `mode`, `entry`, `components`, `routes`, `attribution` (`pw_attr` contract), and `billing` (Razorpay endpoints on `billing.pathwisse.com`).
- **Core Platform:** `GET /api/mfe/manifest.json`
  - Exposes `zones` (`web`, `blog`, `admin`, `billing`, `public-website`), `attribution` (`pw_attr` contract), and `session` (HTTP-only HMAC-SHA256 cookie contract).

---

## 3. UTM Tracking & Cross-Subdomain Attribution (`pw_attr`)

Implemented in `pathwisse-website/public/attribution.js` and consumed server-side in `pathwisse-app/apps/billing/src/lib/attribution.ts`.

### Cookie Specification
| Property | Value |
|---|---|
| Name | `pw_attr` |
| Format | `encodeURIComponent(JSON.stringify({ v: 1, first, last }))` |
| Domain | `.pathwisse.com` on `pathwisse.com` / `*.pathwisse.com`; host-only on `localhost` / `127.0.0.1` |
| Path | `/` |
| Max-Age | `7776000` (90 days) |
| SameSite | `Lax` |
| Secure | Set when `location.protocol === 'https:'` |
| Consent | Skips writing cookie when `pw_consent=declined` cookie or `window.PATHWISSE_ANALYTICS_CONSENT === false` |

### Captured Fields (per touch, max 200 chars each)
- `utm_source`
- `utm_medium`
- `utm_campaign`
- `utm_content`
- `utm_term`
- `referrer` (external origin/path only; same-origin referrers ignored)
- `landing_page` (`pathname + search`)
- `ts` (ISO-8601 timestamp)

### Attribution Rules
- **First-touch (`first`)**: Written once when no `first` touch exists; never overwritten on subsequent visits.
- **Last-touch (`last`)**: Updated whenever a visit contains any `utm_*` query parameter or an external referrer.
- **Outbound propagation**: Clicks on links to `app.pathwisse.com`, `billing.pathwisse.com`, `/auth/*`, `/checkout`, or `/account` automatically append missing attribution parameters without overwriting existing query parameters or fragments.

---

## 4. Payment & Entitlement Integration Flow

```text
Visitor lands on pathwisse.com?utm_source=...&utm_campaign=...
  └─ public/attribution.js writes pw_attr (Domain=.pathwisse.com; SameSite=Lax; Secure; 90d)
       └─ User clicks Signup / Checkout → navigates to app.pathwisse.com / billing.pathwisse.com
            └─ Browser sends pw_attr cookie (and URL params as fallback)
                 └─ POST billing.pathwisse.com/api/checkout/session
                      ├─ Verifies HMAC-SHA256 session cookie (pw_user_session / pw_session / pw_admin_session)
                      ├─ Parses pw_attr via parseAttributionFromRequest()
                      ├─ Flattens attribution into Razorpay notes (<= 255 chars/value: utm_*, ft_utm_*, referrer, landing_page)
                      └─ Creates Razorpay order/subscription + inserts DB row with notes
                           ├─ Client verifies via POST /api/checkout/verify (HMAC signature check)
                           └─ Razorpay webhook POST /api/webhooks/razorpay
                                ├─ Timing-safe HMAC-SHA256 verification (RAZORPAY_WEBHOOK_SECRET)
                                ├─ Idempotent deduplication via webhook_events.event_id (UNIQUE)
                                ├─ Updates orders / subscriptions status (paid, active, halted, cancelled, refunded)
                                └─ Generates idempotent 18% GST invoice (SAC 999293)
```

### Security & Failure Handling
- **Webhook verification:** Constant-time HMAC-SHA256 check (`401` on invalid signature, `503` if secret missing).
- **Idempotency:** `webhook_events.event_id` unique index deduplicates retried deliveries (`{ ok: true, deduplicated: true }`); invoice creation checks existing `orderId` / `subscriptionId`.
- **Single source of truth:** Public website never mutates payment state or stores local entitlements.

---

## 5. Environment Variables

### `pathwisse-website`
| Variable | Required | Purpose |
|---|---|---|
| `PORT` | Optional (default `4173`) | Local preview server port |
| `DATABASE_URL` | Optional | AWS RDS PostgreSQL connection string for CMS / inquiries / waitlist |
| `ENABLE_INQUIRIES` | Optional (default off) | Enables `POST /api/public/inquiries` |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Optional | Legacy Supabase CMS/inquiry adapter |

### `pathwisse-app/apps/billing`
| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (RDS) |
| `AUTH_SESSION_SECRET` | Yes (>= 16 chars) | Shared HMAC-SHA256 secret for `pw_user_session` / `pw_session` / `pw_admin_session` |
| `NEXT_PUBLIC_APP_ORIGIN` | Yes | Origin for login redirects (e.g., `https://app.pathwisse.com`) |
| `RAZORPAY_KEY_ID` | Yes | Razorpay public key ID |
| `RAZORPAY_KEY_SECRET` | Yes | Razorpay secret for order/subscription creation & checkout signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | Yes | Secret for `POST /api/webhooks/razorpay` HMAC verification |
| `ALLOW_DEV_USER_SESSION` | Dev only | Enables local dev learner fallback when `NODE_ENV !== 'production'` |

---

## 6. Verification Checklist

1. **Public Website (`pathwisse-website`)**:
   - `npm test` — route rendering, header, logo wall, API validation, CSP, attribution cookie & URL propagation tests.
   - `npm run build` — generates static `dist/` (120 HTML routes).
2. **Core Platform (`pathwisse-app`)**:
   - `node --import ./tests/ts-loader.mjs --test tests/*.test.ts` — Razorpay signature & GST breakdown tests, attribution cookie sanitization & note flattening tests.
3. **Manual E2E Cross-Subdomain Check**:
   - Visit `https://pathwisse.com/?utm_source=linkedin&utm_campaign=launch` → confirm `pw_attr` cookie set on `.pathwisse.com`.
   - Navigate to `/?utm_source=newsletter` → confirm `first.utm_source === 'linkedin'` and `last.utm_source === 'newsletter'`.
   - Proceed to checkout → confirm `orders.notes` and Razorpay notes contain `utm_*`, `ft_utm_*`, `referrer`, and `landing_page`.
   - Replay Razorpay webhook event ID → confirm `{ ok: true, deduplicated: true }`.
