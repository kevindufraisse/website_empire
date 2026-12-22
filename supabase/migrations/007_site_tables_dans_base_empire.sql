-- 22 décembre 2026 : les tables du site vivent désormais dans la base Empire (projet
-- Pimsbis, aaaaktbefgvyokfrzrmb), plus dans le projet gratuit « Empire_forms »
-- (etnnvzhmdkuuwspzmyvn) qui se mettait en pause après 7 jours sans requête et perdait
-- les candidatures /candidature en silence.
--
-- Préfixe site_ parce que `leads` et `promo_deadlines` existent déjà dans la base Empire
-- avec un autre sens (CRM, compte à rebours des promos de l'app).
-- RLS activée sans règle : seule la clé service (routes Next.js) lit et écrit.
--
-- Appliquée sur Pimsbis par les migrations MCP `site_marketing_tables` et
-- `site_webinar_leads`. Ce fichier est la copie de référence ; les migrations 001 à 006
-- décrivent l'ancien projet et ne sont plus à jouer.

create table if not exists public.site_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  first_name text, last_name text, email text not null, phone text,
  hours_per_week text, budget text, has_created_content text, content_link text,
  haunting_project text, disc_role text, disc_obstacle text, friends_say text,
  social_link text, motivation text, referral_1 text, referral_2 text, referral_3 text,
  score integer, profile_color text, disc_profile text,
  step_completed integer not null default 1,
  status text not null default 'new'
);
create index if not exists idx_site_applications_email on public.site_applications (email);
create index if not exists idx_site_applications_created_at on public.site_applications (created_at desc);
alter table public.site_applications enable row level security;

create table if not exists public.site_certifications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  first_name text not null, last_name text not null, email text not null,
  tier text not null check (tier in ('bronze', 'silver', 'gold')),
  promotion text not null,
  verification_code text not null unique,
  issued_at timestamptz not null default now(),
  linkedin_url text, photo_url text
);
create index if not exists idx_site_certifications_code on public.site_certifications (verification_code);
create index if not exists idx_site_certifications_email_promo on public.site_certifications (email, promotion);
alter table public.site_certifications enable row level security;

create table if not exists public.site_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  first_name text, phone text, email text,
  source text not null default 'youtube'
);
create index if not exists idx_site_leads_created_at on public.site_leads (created_at desc);
alter table public.site_leads enable row level security;

create table if not exists public.site_payg_waitlist (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  first_name text not null, email text not null, phone text not null,
  platforms text[] not null, content_types text[] not null default '{}',
  pack_id text not null, credits_per_month integer not null, estimated_monthly_price integer not null,
  current_situation text,
  source text not null default 'payg_beta', emp text, user_agent text, ip text,
  constraint site_payg_waitlist_email_unique unique (email)
);
create index if not exists idx_site_payg_waitlist_created_at on public.site_payg_waitlist (created_at desc);
alter table public.site_payg_waitlist enable row level security;

create table if not exists public.site_promo_deadlines (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  promo_id text not null, fingerprint text not null,
  ip_address text, email text,
  deadline timestamptz not null,
  unique (promo_id, fingerprint)
);
create index if not exists idx_site_promo_deadlines_ip on public.site_promo_deadlines (promo_id, ip_address);
create index if not exists idx_site_promo_deadlines_email on public.site_promo_deadlines (promo_id, email);
alter table public.site_promo_deadlines enable row level security;

create table if not exists public.site_academy_waitlist (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  first_name text not null, email text not null, phone text,
  source text not null default 'academy_waitlist', lang text not null default 'fr',
  systeme_contact_id bigint, emp text, user_agent text, ip text,
  notified_at timestamptz,
  linkedin text, situation text, content_level text,
  constraint site_academy_waitlist_email_unique unique (email)
);
create index if not exists idx_site_academy_waitlist_created_at on public.site_academy_waitlist (created_at desc);
create index if not exists idx_site_academy_waitlist_pending on public.site_academy_waitlist (created_at) where notified_at is null;
alter table public.site_academy_waitlist enable row level security;

create table if not exists public.site_webinar_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null, first_name text, phone text, problematique text,
  source text not null default 'webinar_methode_gourou',
  systeme_contact_id bigint, user_agent text, ip text,
  constraint site_webinar_leads_email_source_unique unique (email, source)
);
create index if not exists idx_site_webinar_leads_created_at on public.site_webinar_leads (created_at desc);
alter table public.site_webinar_leads enable row level security;
