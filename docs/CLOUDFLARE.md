# Deploying to Cloudflare Workers

Use the Workers Paid plan. Checking a password takes more processor time than the free plan allows per request.

## Preview first

`npm run deploy:preview` publishes a separate Worker, `pathwisse-public-website-preview`, on a `workers.dev` address. It leaves the main Worker and your domain alone. With no database it shows the website; the studio and forms say they are not connected.

## Database

1. Create a PostgreSQL database. On Neon, use the pooled connection string and end it with `sslmode=verify-full`. On Supabase, use the **session pooler** connection string.
2. From a trusted computer, with `DATABASE_URL` set to it, run `npm run cms:setup` and then `npm run cms:create-admin`.
3. Give the Worker the same address. Type it at the prompt, never into a file:

```sh
npx wrangler secret put DATABASE_URL --env=""
```

If the database is on Neon, [NEON.md](NEON.md) covers picture storage and AI suggestions too.

Hyperdrive is optional and makes connections faster. Create it with `--caching-disabled`, because its default cache would show editors old content, then add it to `wrangler.jsonc` as the `HYPERDRIVE` binding.

## Email and address

Set `RESEND_API_KEY`, `MAIL_FROM` and `SITE_URL` the same way. The Worker's own timer sends newsletters every minute they are due, so `CRON_SECRET` is not needed.

## Go live

1. `npm run deploy`
2. Open `/health`, then sign in at `/admin`, publish a test article and send a test newsletter.
3. In Cloudflare, under the Worker's **Domains & Routes**, add your domain. This is the step that moves visitors.

To go back, choose an earlier version under the Worker's **Deployments**.
