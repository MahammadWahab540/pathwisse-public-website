-- Content management for the public website: people, posts, pages, media, newsletters, enquiries.
-- Safe to run more than once. Runs after 0001 (Supabase) or 0002 (any other PostgreSQL).
begin;

create table if not exists public.pw_cms_users (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and length(email) between 3 and 254),
  name text not null check (length(name) between 1 and 120),
  role text not null default 'editor' check (role in ('admin','editor')),
  password_hash text not null,
  active boolean not null default true,
  must_change boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index if not exists pw_cms_users_email on public.pw_cms_users(email);
create table if not exists public.pw_cms_sessions (
  token_hash text primary key,
  user_id uuid not null references public.pw_cms_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists pw_cms_sessions_user on public.pw_cms_sessions(user_id);
-- Counts attempts per hashed key and time slot. Used for sign-in and every public form.
create table if not exists public.pw_cms_rate (
  key text not null, slot bigint not null, hits integer not null default 1, expires_at timestamptz not null, primary key (key, slot)
);

create table if not exists public.pw_cms_media (
  id uuid primary key default gen_random_uuid(),
  name text not null, alt text not null default '', mime text not null check (mime in ('image/webp','image/png','image/jpeg','image/gif')),
  size integer not null, width integer not null, height integer not null,
  bytes bytea not null, small bytea,
  created_by uuid references public.pw_cms_users(id) on delete set null, created_at timestamptz not null default now()
);
-- A picture is either here in bytes, or in object storage under these names.
alter table public.pw_cms_media alter column bytes drop not null, add column if not exists file text, add column if not exists small_file text;
create table if not exists public.pw_cms_authors (
  id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, role text not null default '', bio text not null default '',
  standard text not null default '', kind text not null default 'person' check (kind in ('person','desk')), photo jsonb, position integer not null default 0
);
create table if not exists public.pw_cms_categories (
  id uuid primary key default gen_random_uuid(), collection text not null check (collection in ('blog','resources')), slug text not null, name text not null,
  description text not null default '', label text not null default '', position integer not null default 0, unique (collection, slug)
);
create table if not exists public.pw_cms_tags (
  id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, question text not null default '', featured boolean not null default false, position integer not null default 0
);

-- "data" is what editors are working on. "live" is what visitors see. A post is public when
-- live is set, status is published or scheduled, and published_at has passed.
create table if not exists public.pw_cms_posts (
  id uuid primary key default gen_random_uuid(),
  collection text not null check (collection in ('blog','resources')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title text not null default '',
  status text not null default 'draft' check (status in ('draft','scheduled','published','archived')),
  data jsonb not null, live jsonb, live_slug text, live_collection text,
  published_at timestamptz, version integer not null default 1,
  created_by uuid references public.pw_cms_users(id) on delete set null, updated_by uuid references public.pw_cms_users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (status not in ('scheduled','published') or (live is not null and published_at is not null)),
  unique (collection, slug)
);
create index if not exists pw_cms_posts_live on public.pw_cms_posts(published_at) where live is not null;

create table if not exists public.pw_cms_pages (
  path text primary key check (path ~ '^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?$' and length(path) <= 160),
  title text not null, data jsonb not null, live jsonb, version integer not null default 1,
  published_at timestamptz, updated_by uuid references public.pw_cms_users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.pw_cms_revisions (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('post','page','newsletter')), ref text not null, data jsonb not null,
  note text not null default 'Saved', user_id uuid references public.pw_cms_users(id) on delete set null, created_at timestamptz not null default now()
);
create index if not exists pw_cms_revisions_ref on public.pw_cms_revisions(kind, ref, created_at desc);
create table if not exists public.pw_cms_blocks (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('banner','cta')), name text not null, title text not null default '', body text not null default '',
  link_label text not null default '', link_url text not null default '', tone text not null default 'navy', paths text[] not null default '{}',
  active boolean not null default false, starts_at timestamptz, ends_at timestamptz, version integer not null default 1, position integer not null default 0
);
create table if not exists public.pw_cms_paths (
  id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null, line text not null default '', items text[] not null default '{}', published boolean not null default true, position integer not null default 0
);
create table if not exists public.pw_cms_redirects (source text primary key, target text not null, created_at timestamptz not null default now());
create table if not exists public.pw_cms_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());

create table if not exists public.pw_cms_subscribers (
  id uuid primary key default gen_random_uuid(), email text unique not null check (email = lower(email) and length(email) between 3 and 254),
  status text not null default 'pending' check (status in ('pending','active','unsubscribed','bounced')),
  source text not null default '', confirm_hash text, confirm_expires timestamptz, unsubscribe_token text unique not null,
  created_at timestamptz not null default now(), confirmed_at timestamptz, unsubscribed_at timestamptz
);
create index if not exists pw_cms_subscribers_status on public.pw_cms_subscribers(status, created_at desc);
-- What each person agreed to, in the words they saw, and when. Never edited, only added to.
create table if not exists public.pw_cms_consent (
  id uuid primary key default gen_random_uuid(), subscriber_id uuid not null references public.pw_cms_subscribers(id) on delete cascade,
  event text not null check (event in ('requested','confirmed','unsubscribed','bounced','imported')), wording text not null default '', source text not null default '', at timestamptz not null default now()
);
create index if not exists pw_cms_consent_sub on public.pw_cms_consent(subscriber_id, at);
create table if not exists public.pw_cms_newsletters (
  id uuid primary key default gen_random_uuid(), title text not null default '', data jsonb not null, status text not null default 'draft' check (status in ('draft','scheduled','sending','sent','cancelled')),
  send_at timestamptz, sent_at timestamptz, version integer not null default 1,
  created_by uuid references public.pw_cms_users(id) on delete set null, updated_by uuid references public.pw_cms_users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.pw_cms_deliveries (
  newsletter_id uuid not null references public.pw_cms_newsletters(id) on delete cascade, subscriber_id uuid not null references public.pw_cms_subscribers(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','sending','sent','failed','skipped')), batch uuid, claimed_at timestamptz, error text, sent_at timestamptz,
  primary key (newsletter_id, subscriber_id)
);
create index if not exists pw_cms_deliveries_queue on public.pw_cms_deliveries(newsletter_id, status);
-- Email that could not be sent because no email service is connected. Admins can read it in the CMS.
create table if not exists public.pw_cms_outbox (id uuid primary key default gen_random_uuid(), recipient text not null, subject text not null, body text not null, created_at timestamptz not null default now());

create table if not exists public.pw_cms_demos (
  id uuid primary key default gen_random_uuid(), slot timestamptz not null, zone text not null default 'Asia/Kolkata', audience text not null check (audience in ('business','education')),
  name text not null, email text not null, phone text not null default '', job_title text not null default '', organisation text not null, size text not null default '', interests jsonb not null default '[]', message text not null default '',
  status text not null default 'new' check (status in ('new','confirmed','done','cancelled')), created_at timestamptz not null default now()
);
create unique index if not exists pw_cms_demos_slot on public.pw_cms_demos(slot) where status <> 'cancelled';
create table if not exists public.pw_cms_feedback (id uuid primary key default gen_random_uuid(), slug text not null, useful boolean not null, note text not null default '', created_at timestamptz not null default now());
create table if not exists public.pw_cms_events (type text not null check (type in ('view','complete','share','download','save','search')), slug text not null, day date not null default current_date, hits integer not null default 1, primary key (type, slug, day));
create table if not exists public.pw_cms_audit (id uuid primary key default gen_random_uuid(), user_id uuid, user_name text not null default '', action text not null, ref text not null default '', at timestamptz not null default now());
create index if not exists pw_cms_audit_at on public.pw_cms_audit(at desc);

-- Enquiries keep their table and gain what the team needs to work through them.
alter table public.pw_public_inquiries add column if not exists name text not null default '';
alter table public.pw_public_inquiries add column if not exists organisation text not null default '';
alter table public.pw_public_inquiries add column if not exists status text not null default 'new';
alter table public.pw_public_inquiries drop constraint if exists pw_public_inquiries_topic_check;
alter table public.pw_public_inquiries add constraint pw_public_inquiries_topic_check check (topic in ('General','Product idea','Institutions','Companies','Mentorship','Payments','Story'));
alter table public.pw_public_inquiries drop constraint if exists pw_public_inquiries_message_check;
alter table public.pw_public_inquiries add constraint pw_public_inquiries_message_check check (length(message) between 10 and 9000);
alter table public.pw_public_inquiries drop constraint if exists pw_public_inquiries_status_check;
alter table public.pw_public_inquiries add constraint pw_public_inquiries_status_check check (status in ('new','open','done'));

-- Only the server's own database role may touch these tables, also on Supabase.
do $$ declare t text; r text; begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename like 'pw\_cms\_%' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public', t);
    foreach r in array array['anon','authenticated'] loop
      if exists (select 1 from pg_roles where rolname = r) then execute format('revoke all on public.%I from %I', t, r); end if;
    end loop;
  end loop;
end $$;
-- Supabase opens new tables to its public API roles. Close the earlier tables there too: they hold enquiries and
-- waitlist addresses. Published content stays readable where 0001 added a policy for it.
do $$ declare t text; r text; begin
  foreach r in array array['anon','authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      for t in select tablename from pg_tables where schemaname = 'public' and tablename like 'pw\_public\_%' loop
        execute format('alter table public.%I enable row level security', t);
        execute format('revoke insert, update, delete, truncate, references, trigger on public.%I from %I', t, r);
        if t <> 'pw_public_content' then execute format('revoke all on public.%I from %I', t, r); end if;
      end loop;
    end if;
  end loop;
end $$;
commit;
