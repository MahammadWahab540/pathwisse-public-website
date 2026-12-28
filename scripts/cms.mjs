// Usage: node scripts/cms.mjs setup | create-admin | reset-password
// Reads DATABASE_URL. Passwords are typed at the prompt, or read from CMS_PASSWORD for automation.
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { database } from '../src/db.mjs';
import { migrate, seed, createUser, checkNew } from '../src/cms/setup.mjs';
import { hashPassword } from '../src/cms/util.mjs';

const [, , command] = process.argv;
if (!process.env.DATABASE_URL) { console.error('Set DATABASE_URL first. For local work use DATABASE_URL=pglite:./.data/db'); process.exit(1); }
const sql = f => readFile(new URL('../db/' + f, import.meta.url), 'utf8');
const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = async (label, env) => process.env[env] || (await rl.question(label)).trim();
async function secret(label) {
  if (process.env.CMS_PASSWORD) return process.env.CMS_PASSWORD;
  process.stdout.write(label);
  const write = rl._writeToOutput; rl._writeToOutput = () => {};
  const v = await rl.question(''); rl._writeToOutput = write; process.stdout.write('\n');
  return v;
}
const db = await database(process.env);
try {
  if (command === 'setup') {
    await migrate(db, { base: await sql('0002_aws_postgres.sql'), cms: await sql('0003_cms.sql') });
    console.log(await seed(db) ? 'Tables are ready and the site content is loaded.' : 'Tables are up to date. Content was already loaded, so it was left alone.');
  } else if (command === 'create-admin') {
    await createUser(db, { email: await ask('Email: ', 'CMS_EMAIL'), name: await ask('Name: ', 'CMS_NAME'), password: await secret('Password (12 characters or more): '), role: 'admin' });
    console.log('Admin account created. Sign in at /admin.');
  } else if (command === 'reset-password') {
    const email = (await ask('Email: ', 'CMS_EMAIL')).toLowerCase(), password = await secret('New password: ');
    checkNew(password);
    const { rows } = await db.query('update pw_cms_users set password_hash = $2, active = true where email = $1 returning id', [email, await hashPassword(password)]);
    if (!rows.length) throw Error('No account has that email.');
    await db.query('delete from pw_cms_sessions where user_id = $1', [rows[0].id]);
    console.log('Password changed. Every open session was signed out.');
  } else { console.error('Commands: setup, create-admin, reset-password'); process.exitCode = 1; }
} catch (e) { console.error(e.message); process.exitCode = 1; }
rl.close(); await db.close();
