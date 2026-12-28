# Neon

`neon.ts` lists what the site uses on Neon. The website's server is the only caller of the function.

| Service | Used for | Where |
| --- | --- | --- |
| Postgres | Articles, pages, people, subscribers, enquiries | `src/db.mjs`. On Cloudflare it goes through Hyperdrive. |
| Object Storage | Pictures from the studio, in the private `uploads` bucket | `functions/studio.mjs`, served by the site at `/media/…` |
| AI Gateway | **Suggest from the article** in the article editor | `functions/studio.mjs`, model named in `AI_MODEL` |
| Functions | `studio` holds the storage and AI keys, so the website does not | `functions/studio.mjs`, called from `src/cms/neon.mjs` |

The function has a public address, so it answers only requests that carry `STUDIO_SECRET`. The website sends the same value as `NEON_STUDIO_SECRET`.

## Settings for the website

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Pooled connection string, ending in `sslmode=verify-full` |
| `NEON_STUDIO_URL` | The function's address: `neon functions get studio` |
| `NEON_STUDIO_SECRET` | A long random value: `openssl rand -hex 24` |

For local work put them in `.env.local`, which git ignores, and run `node --env-file=.env.local src/server.mjs`.

## Changing something

1. `neon login`, then `neon link` to choose the project.
2. Put `NEON_STUDIO_SECRET` and `AI_MODEL` in `.env.local`.
3. `neon deploy --env .env.local`

After changing the secret, give the website the new value as well. Pictures uploaded before Neon was connected stay in PostgreSQL and keep working. Once pictures are in the bucket, the website needs both `NEON_STUDIO_` settings to show them.

## First admin

```sh
node --env-file=.env.local scripts/cms.mjs create-admin
```

## Costs

Postgres sleeps when nobody uses it. The live Worker's newsletter timer runs every minute and keeps it awake. The AI Gateway uses prepaid credits; without them the button says suggestions are not switched on.
