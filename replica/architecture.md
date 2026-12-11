# Pathwisse Blog Architecture (`/blog`, inspired by `posthog.com/blog`)

## 1. Stack (One-Line Choices)
- **Web App:** Native ESM SSR (`src/render.mjs` + `src/build.mjs`) — zero-dependency, fast HTML generation with 69 static + dynamic routes.
- **Runtime / Hosting:** Cloudflare Workers (`src/worker.ts` + `wrangler.jsonc`) — edge SSR + static asset binding (`ASSETS`).
- **Styling:** Centralised CSS tokens (`public/tokens.css`) + `public/site.css` + floating capsule header (`public/header.css`).
- **Database / CMS:** Supabase Postgres (`pw_public_content` in `db/0001_public_website.sql`) with Row-Level Security (`status = 'published'` for anonymous reads).
- **Search / Filtering:** Bounded query-parameter filtering (`?category=...&q=...&page=...`) via `searchCatalog('blog', ...)` in `src/catalog.mjs`.

## 2. Schema (`blog_posts` / `pw_public_content` extension)
```sql
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  category text not null check (category in ('Engineering', 'Product & Growth', 'Guides', 'Company')),
  title text not null,
  description text not null,
  body_text text not null,
  reading_minutes integer not null default 4 check (reading_minutes between 1 and 60),
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_blog_posts_published on public.blog_posts (status, category, published_at desc);
```
- **Access Rule:** Public reads allowed only when `status = 'published'`; writes restricted to `service_role` in Supabase RLS.

## 3. API Contracts
| Method & Path | What it does | Who can call it | Input | Output | Flow |
|---|---|---|---|---|---|
| `GET /blog` | Renders the PostHog-inspired editorial blog index | Public | `?category`, `?q`, `?page` | `text/html` (200) | `service.mjs` -> `cms('blog')` -> `renderBlog()` |
| `GET /api/public/catalog/blog` | Returns paginated editorial preview posts | Public | `q`, `category`, `page`, `limit` | JSON `{items, total, page}` | `service.mjs` -> `searchCatalog('blog', ...)` |
| `GET /api/public/content/blog` | Returns live published CMS posts if configured | Public | — | JSON `{items, source}` or `503` | `service.mjs` -> Supabase REST `/rest/v1/pw_public_content` |

## 4. Parts That Bite
- **XSS / Untrusted CMS Copy:** All CMS titles, descriptions, and bodies are HTML-escaped via `escape()` in `src/render.mjs`.
- **Query Parameter Bounds:** `q` and `category` capped at `100` chars; `page` clamped `1..1000` to prevent abuse.
- **No Fabricated Proof:** Editorial previews avoid unverified author attributions, fake metrics, or external endorsements.

## 5. Build Order
1. **Vertical Slice (Done):** `blogPosts` data in `src/catalog.mjs` + `renderBlog()` in `src/render.mjs` + `.blog-*` tokens in `public/site.css`.
2. **CMS Hydration (Ready):** Connect `SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY` to hydrate live `pw_public_content` rows below/into `/blog`.
3. **Individual Post Routes (`/blog/:slug`):** Extend `dynamic` routes in `src/catalog.mjs` once full MDX/article bodies are approved.
