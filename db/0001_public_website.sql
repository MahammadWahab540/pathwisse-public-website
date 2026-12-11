-- Proposed additive migration; review against canonical platform taxonomy before applying.
-- New public content is separate from learner accounts, enrollment and billing.
begin;
create table public.pw_public_domains (
  id uuid primary key default gen_random_uuid(), slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text not null, published boolean not null default false
);
create table public.pw_public_families (
  id uuid primary key default gen_random_uuid(), domain_id uuid not null references public.pw_public_domains(id), slug text unique not null, title text not null, published boolean not null default false
);
create table public.pw_public_roles (
  id uuid primary key default gen_random_uuid(), family_id uuid not null references public.pw_public_families(id), slug text unique not null, title text not null, description text not null default '', platform_slug text unique, published boolean not null default false, availability text not null default 'preview' check(availability in ('preview','upcoming','available'))
);
create table public.pw_public_skills (
  id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null, description text not null default '', published boolean not null default false
);
create table public.pw_public_role_skills (
  role_id uuid not null references public.pw_public_roles(id) on delete cascade, skill_id uuid not null references public.pw_public_skills(id) on delete cascade, position integer not null check(position >= 0), primary key(role_id,skill_id)
);
create table public.pw_public_experiences (
  id uuid primary key default gen_random_uuid(), slug text unique not null, kind text not null check(kind in ('roadmap','lesson','simulation','project','lab','assessment','challenge')), title text not null, description text not null default '', platform_ref text, published boolean not null default false
);
create table public.pw_public_skill_experiences (
  skill_id uuid not null references public.pw_public_skills(id) on delete cascade, experience_id uuid not null references public.pw_public_experiences(id) on delete cascade, primary key(skill_id,experience_id)
);
-- This describes a capability definition, NOT a user credential or verification result.
create table public.pw_public_capability_definitions (
  id uuid primary key default gen_random_uuid(), experience_id uuid not null references public.pw_public_experiences(id), slug text unique not null, title text not null, evidence_requirements text not null, published boolean not null default false
);
create table public.pw_public_content (
  id uuid primary key default gen_random_uuid(), section text not null check (section in ('resources','guides','library','blog','insights','tools','startups','updates','ideas','institutions','companies','about','help','pricing','privacy','terms','refund-policy','community','mentorship')), slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text not null check(length(title) between 1 and 180), description text not null check(length(description) between 1 and 4000), status text not null default 'preview' check(status in ('preview','upcoming','available','guide')), published boolean not null default false, updated_at timestamptz not null default now(), unique(section,slug)
);
create table public.pw_public_inquiries (
  id uuid primary key default gen_random_uuid(), email text not null check(length(email) between 3 and 254), message text not null check(length(message) between 10 and 2000), topic text not null check(topic in ('General','Product idea','Institutions','Companies','Mentorship')), consent boolean not null check(consent), created_at timestamptz not null default now()
);
create index pw_public_content_read on public.pw_public_content(section,title) where published;
create index pw_public_inquiries_created on public.pw_public_inquiries(created_at);
-- Explicit grants; service-role writes are backend-only. No anonymous read of inquiries.
do $$ declare t text; begin
 foreach t in array array['pw_public_domains','pw_public_families','pw_public_roles','pw_public_skills','pw_public_role_skills','pw_public_experiences','pw_public_skill_experiences','pw_public_capability_definitions','pw_public_content','pw_public_inquiries'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;
-- CMS public read policy. Taxonomy tables are not exposed until platform reconciliation.
grant select (slug,section,title,description,status,published) on public.pw_public_content to anon,authenticated;
create policy pw_public_content_published on public.pw_public_content for select to anon,authenticated using (published = true);
commit;
