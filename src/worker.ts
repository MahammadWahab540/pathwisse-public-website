import { Hono } from 'hono';
// @ts-expect-error The shared service is native ESM, tested directly under Node.
import { handle, scheduled } from './service.mjs';
// @ts-expect-error As above.
import { requestDatabase } from './db.mjs';

type Env = {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DATABASE_URL?: string; DATABASE_SSL_CA?: string; HYPERDRIVE?: { connectionString: string };
  NEON_STUDIO_URL?: string; NEON_STUDIO_SECRET?: string;
  SUPABASE_URL?: string; SUPABASE_PUBLISHABLE_KEY?: string; SUPABASE_SERVICE_ROLE_KEY?: string; ENABLE_INQUIRIES?: string;
  INQUIRY_RATE_LIMIT?: { limit(input: { key: string }): Promise<{ success: boolean }> };
  RESEND_API_KEY?: string; MAIL_FROM?: string; SITE_URL?: string; ALLOWED_ORIGIN?: string; CRON_SECRET?: string;
};
type Context = { waitUntil(work: Promise<unknown>): void };
// Workers cannot keep a database socket between requests, so each one gets its own, opened only if used.
const withDatabase = async <T>(env: Env, ctx: Context, run: (env: object) => Promise<T>) => {
  const url = env.HYPERDRIVE?.connectionString || env.DATABASE_URL;
  const DB = url ? requestDatabase(url, env) : undefined;
  try { return await run({ ...env, DB }); } finally { if (DB) ctx.waitUntil(DB.close()); }
};
const app = new Hono<{ Bindings: Env }>();
app.all('*', c => withDatabase(c.env, c.executionCtx, env =>
  handle(c.req.raw, { ...env, CLIENT_IP: c.req.header('CF-Connecting-IP') }, (path: string) => c.env.ASSETS.fetch(new Request(new URL(path, c.req.url))))));
export default { fetch: app.fetch, scheduled: (_: unknown, env: Env, ctx: Context) => withDatabase(env, ctx, e => scheduled(e)) };
