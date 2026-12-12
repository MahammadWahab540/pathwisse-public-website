import pg from 'pg';

const { Pool } = pg;
const pools = new Map();

/** Returns a cached pg Pool for the given Postgres connection string. */
export function getPool(databaseUrl) {
  if (!databaseUrl) return null;
  if (!pools.has(databaseUrl)) {
    const cleanUrl = databaseUrl.replace(/([?&])sslmode=[^&]+&?/i, '$1').replace(/[?&]$/, '');
    pools.set(
      databaseUrl,
      new Pool({
        connectionString: cleanUrl,
        ssl: { rejectUnauthorized: false },
        max: 4,
        idleTimeoutMillis: 15000,
        connectionTimeoutMillis: 5000,
      }),
    );
  }
  return pools.get(databaseUrl);
}

/** Reads published CMS entries for a given section from pw_public_content. */
export async function queryContent(databaseUrl, section) {
  const pool = getPool(databaseUrl);
  if (!pool) return null;
  const { rows } = await pool.query(
    'select slug, title, description, status from public.pw_public_content where section = $1 and published = true order by title asc limit 500',
    [section],
  );
  return rows;
}

/** Inserts a validated public inquiry into pw_public_inquiries. */
export async function insertInquiry(databaseUrl, { email, message, topic }) {
  const pool = getPool(databaseUrl);
  if (!pool) throw new Error('Database not configured');
  await pool.query(
    'insert into public.pw_public_inquiries (email, message, topic, consent) values ($1, $2, $3, true)',
    [email, message, topic],
  );
}

/** Inserts or updates a programme waitlist signup in pw_public_waitlist. */
export async function insertWaitlist(databaseUrl, { email, programme, role }) {
  const pool = getPool(databaseUrl);
  if (!pool) throw new Error('Database not configured');
  await pool.query(
    'insert into public.pw_public_waitlist (email, programme, role) values ($1, $2, $3) on conflict (email, programme) do update set role = excluded.role',
    [email, programme, role],
  );
}

/** Checks Postgres connectivity for /health. */
export async function pingDatabase(databaseUrl) {
  const pool = getPool(databaseUrl);
  if (!pool) return false;
  await pool.query('select 1');
  return true;
}
