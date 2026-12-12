-- AWS RDS PostgreSQL migration for Pathwisse Public Website
-- Idempotent schema and initial public CMS seed (no Supabase-specific roles).

begin;

create extension if not exists pgcrypto;

create table if not exists public.pw_public_domains (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  published boolean not null default false
);

create table if not exists public.pw_public_families (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.pw_public_domains(id),
  slug text unique not null,
  title text not null,
  published boolean not null default false
);

create table if not exists public.pw_public_roles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.pw_public_families(id),
  slug text unique not null,
  title text not null,
  description text not null default '',
  platform_slug text unique,
  published boolean not null default false,
  availability text not null default 'preview' check(availability in ('preview','upcoming','available'))
);

create table if not exists public.pw_public_skills (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  published boolean not null default false
);

create table if not exists public.pw_public_role_skills (
  role_id uuid not null references public.pw_public_roles(id) on delete cascade,
  skill_id uuid not null references public.pw_public_skills(id) on delete cascade,
  position integer not null check(position >= 0),
  primary key(role_id, skill_id)
);

create table if not exists public.pw_public_experiences (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  kind text not null check(kind in ('roadmap','lesson','simulation','project','lab','assessment','challenge')),
  title text not null,
  description text not null default '',
  platform_ref text,
  published boolean not null default false
);

create table if not exists public.pw_public_skill_experiences (
  skill_id uuid not null references public.pw_public_skills(id) on delete cascade,
  experience_id uuid not null references public.pw_public_experiences(id) on delete cascade,
  primary key(skill_id, experience_id)
);

create table if not exists public.pw_public_capability_definitions (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.pw_public_experiences(id),
  slug text unique not null,
  title text not null,
  evidence_requirements text not null,
  published boolean not null default false
);

create table if not exists public.pw_public_content (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('resources','guides','library','blog','insights','tools','startups','updates','ideas','institutions','companies','about','help','pricing','privacy','terms','refund-policy','community','mentorship')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check(length(title) between 1 and 180),
  description text not null check(length(description) between 1 and 4000),
  status text not null default 'preview' check(status in ('preview','upcoming','available','guide')),
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(section, slug)
);

create table if not exists public.pw_public_inquiries (
  id uuid primary key default gen_random_uuid(),
  email text not null check(length(email) between 3 and 254),
  message text not null check(length(message) between 10 and 2000),
  topic text not null check(topic in ('General','Product idea','Institutions','Companies','Mentorship')),
  consent boolean not null check(consent),
  created_at timestamptz not null default now()
);

create table if not exists public.pw_public_waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null check(length(email) between 3 and 254),
  programme text not null check(length(programme) between 2 and 140),
  role text not null default 'learner' check(role in ('student','professional','learner')),
  created_at timestamptz not null default now(),
  unique(email, programme)
);

create index if not exists pw_public_content_read on public.pw_public_content(section, title) where published;
create index if not exists pw_public_inquiries_created on public.pw_public_inquiries(created_at);
create index if not exists pw_public_waitlist_prog on public.pw_public_waitlist(programme, created_at);

insert into public.pw_public_content (section, slug, title, description, status, published) values
  ('blog', 'why-applied-proof-beats-static-resumes', 'Why applied proof beats static resumes', 'How interactive problem-solving, simulations, and reviewed deliverables give hiring teams clearer signal than keyword lists.', 'guide', true),
  ('blog', 'designing-role-aligned-learning-paths', 'Designing role-aligned learning paths', 'Connecting foundational concepts to real workplace trade-offs across engineering, product, and operations.', 'guide', true),
  ('guides', 'forward-deployed-engineering-field-guide', 'Forward Deployed Engineering field guide', 'Scoping ambiguous customer workflows, building rapid prototypes, and hardening systems for production.', 'available', true),
  ('guides', 'system-design-tradeoffs-primer', 'System design trade-offs primer', 'Reasoning from first principles about throughput, caching, queues, and incident recovery.', 'available', true),
  ('updates', 'aws-amplify-and-rds-backend-launch', 'Pathwisse public site and API backend on AWS', 'Static edge delivery via AWS Amplify paired with Serverless API Gateway, Lambda, and PostgreSQL on RDS.', 'available', true)
on conflict (section, slug) do nothing;

commit;
