# Pathwisse website and content studio

The public website, and the studio at `/admin` where the team edits it. One service renders both. It runs on Node, Cloudflare Workers or AWS Lambda, with PostgreSQL behind it.

## Run it

Node 22 or later.

```sh
npm ci
export DATABASE_URL=pglite:./.data/db MAIL_MODE=outbox   # a local database in a folder; emails are kept, not sent
npm run cms:setup          # creates the tables and loads the current site content
npm run cms:create-admin   # asks for an email, a name and a password
npm run dev                # http://127.0.0.1:4173, studio at /admin
```

Without `DATABASE_URL` the website still works from the content in the code. The studio, forms and newsletter then say they are not connected.

```sh
npm test               # pages, links, SEO, API, permissions, publishing, newsletters
npm run test:browser   # the studio and the public forms in a real browser (needs Playwright)
npm run build          # studio bundle and static pages in dist/
```

`TEST_DATABASE_URL=postgres://…` runs `tests/cms.test.mjs` on an **empty** PostgreSQL database instead of the embedded one.

## Settings

Set these on the host. Never commit them.

| Name | Needed for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Studio, forms, newsletter | PostgreSQL. Tested on 16 and on Neon 18. `DATABASE_SSL_CA` adds a private certificate. |
| `SITE_URL` | Links in emails | Such as `https://pathwisse.com` |
| `RESEND_API_KEY`, `MAIL_FROM` | Sending email | The sender domain must be verified in Resend. |
| `NEON_STUDIO_URL`, `NEON_STUDIO_SECRET` | Neon picture storage and AI suggestions | Optional. Without them pictures are kept in PostgreSQL and the suggestion button is hidden. See [docs/NEON.md](docs/NEON.md). |
| `CRON_SECRET` | Lambda or an outside timer | Call `POST /api/cron` with `Authorization: Bearer …` every minute. Node and Workers have their own timer. |
| `TRUST_PROXY=1` | Node behind a proxy | Reads the visitor address from the proxy, for rate limits. |
| `REBUILD_HOOK_URL` | Static hosting only | Called after each publish so the static pages are rebuilt. |
| `ALLOWED_ORIGIN` | Forms on another domain | One extra allowed origin. |

## Go live

1. Create a PostgreSQL database and set the variables above.
2. Run `npm run cms:setup` and `npm run cms:create-admin` once against it. Setup can be repeated safely and never overwrites content.
3. Deploy. Cloudflare: see [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md). Node: `npm run build`, then `npm start`. Lambda: `src/lambda.mjs`.
4. Sign in at `/admin`. In **Settings**, add your postal address (newsletters need it) and where notices should go.

`amplify.yml` publishes only the static pages in `dist/`. Static hosting alone cannot run the studio, search or forms, so point it at a running service or move to one of the hosts above.

## Before you publish

- The privacy policy, terms and refund policy are holding text. They need approved wording.
- Payments are not open. Checkout says so.
- Product illustrations, example companies and sample challenges are labelled as illustrative.
- Entries from the earlier `pw_public_content` table arrive as blog drafts, because they had no article text.

More: [ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN.md](DESIGN.md), [SITEMAP.md](SITEMAP.md), [the team guide](docs/STUDIO.md).
