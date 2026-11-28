-- Birth Intelligence — initial schema
-- All user-owned rows are protected by Row Level Security.
-- Privileged writes (payments, research, jobs) run server-side with the service role.

-- gen_random_uuid() is built into PostgreSQL 13+ (Supabase runs 15+).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  language text not null default 'en' check (language in ('en','id')),
  report_depth text not null default 'standard' check (report_depth in ('summary','standard','deep')),
  ai_provider text not null default 'anthropic' check (ai_provider in ('anthropic','gemini','openai','none')),
  house_system text not null default 'placidus' check (house_system in ('placidus','whole_sign')),
  bazi_day_boundary text not null default 'midnight' check (bazi_day_boundary in ('midnight','zi23')),
  bazi_solar_time text not null default 'clock' check (bazi_solar_time in ('clock','true_solar')),
  numerology_y text not null default 'consonant' check (numerology_y in ('consonant','vowel')),
  updated_at timestamptz not null default now()
);

-- auto-create profile + preferences
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), new.raw_user_meta_data->>'avatar_url')
  on conflict do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.birth_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'My profile',
  full_name text not null,
  preferred_name text,
  alternative_names text[] not null default '{}',
  previous_name text,
  arabic_name text,
  hebrew_name text,
  birth_date date not null,
  birth_time time,
  time_accuracy text not null check (time_accuracy in ('exact','estimated','unknown')),
  sex text check (sex in ('male','female')),
  country text, region text, city text,
  place_id text,
  formatted_address text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  coordinates_source text,          -- e.g. 'google_places', 'open_meteo', 'manual'
  timezone text not null,           -- IANA id; historical offset resolved at calc time
  utc_offset_minutes integer,       -- offset in force at birth (derived, stored for audit)
  birth_utc timestamptz,            -- derived; original local time kept separately above
  current_residence text,
  interests text[] not null default '{}',
  preferred_language text not null default 'en',
  report_depth text not null default 'standard',
  deleted_at timestamptz,           -- soft delete (user can restore within 30 days)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index birth_profiles_user_idx on public.birth_profiles(user_id) where deleted_at is null;
create trigger birth_profiles_updated before update on public.birth_profiles for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- System configuration
-- ---------------------------------------------------------------------------
create table public.system_registry (
  id text primary key,                  -- e.g. 'bazi'
  name text not null,
  family text not null,
  status text not null check (status in ('available','partial','requires_data','research_required','not_supported')),
  enabled boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);
create table public.calculation_systems (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references public.system_registry(id),
  requires_time boolean not null, requires_location boolean not null, requires_sex boolean not null,
  description text,
  unique (system_id)
);
create table public.calculation_versions (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references public.system_registry(id),
  version text not null,
  engine_version text not null,
  changelog text,
  released_at timestamptz not null default now(),
  unique (system_id, version)
);
create table public.system_methodologies (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references public.system_registry(id),
  version text not null,
  summary text not null,
  conventions jsonb not null default '[]',
  formula jsonb not null default '[]',
  limitations jsonb not null default '[]',
  unique (system_id, version)
);
create table public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.ephemeris_metadata (
  id uuid primary key default gen_random_uuid(),
  name text not null, version text not null, frame text, url text,
  unique (name, version)
);
create table public.calculation_validation_cases (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references public.system_registry(id),
  description text not null,
  input jsonb not null,
  expected jsonb not null,
  source text not null,
  last_result text check (last_result in ('pass','fail','pending')) default 'pending',
  checked_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Calculations
-- ---------------------------------------------------------------------------
create table public.calculation_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  birth_profile_id uuid not null references public.birth_profiles(id) on delete cascade,
  input_hash text not null,                 -- sha256(engine + input + options + system versions)
  engine_version text not null,
  options jsonb not null,
  context jsonb not null,
  completeness jsonb not null,
  status text not null default 'completed' check (status in ('queued','running','completed','failed')),
  created_at timestamptz not null default now(),
  unique (birth_profile_id, input_hash)
);
create index calculation_runs_user_idx on public.calculation_runs(user_id, created_at desc);
create table public.calculation_inputs (
  run_id uuid primary key references public.calculation_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  input jsonb not null
);
create table public.calculation_results (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.calculation_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  system_id text not null,
  system_version text not null,
  status text not null,
  summary text,
  highlights jsonb not null default '{}',
  data jsonb,
  warnings jsonb not null default '[]',
  time_sensitive boolean not null default false,
  unique (run_id, system_id)
);
create index calculation_results_run_idx on public.calculation_results(run_id);

-- ---------------------------------------------------------------------------
-- Research
-- ---------------------------------------------------------------------------
create table public.research_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,   -- null = global/scheduled
  birth_profile_id uuid references public.birth_profiles(id) on delete cascade,
  system_id text references public.system_registry(id),
  query text not null,
  provider text,
  status text not null default 'queued' check (status in ('queued','running','completed','failed','skipped')),
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create table public.research_sources (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  domain text not null,
  title text,
  author text,
  published_at date,
  retrieved_at timestamptz not null default now(),
  last_checked_at timestamptz,
  http_status integer,
  is_broken boolean not null default false,
  category text not null check (category in ('A','B','C','D','E','F')),
  source_type text check (source_type in ('primary','secondary')),
  summary text,                       -- short summary, never the full article
  reliability jsonb not null default '{}',
  verification_status text not null default 'unverified' check (verification_status in ('verified','unverified','rejected')),
  content_hash text,
  created_at timestamptz not null default now()
);
create index research_sources_domain_idx on public.research_sources(domain);
create table public.research_claims (
  id uuid primary key default gen_random_uuid(),
  system_id text references public.system_registry(id),
  claim text not null,
  claim_type text not null check (claim_type in ('methodology','interpretation','history')),
  verification_status text not null default 'unverified' check (verification_status in ('verified','unverified','disputed')),
  created_at timestamptz not null default now()
);
create table public.research_source_claims (
  source_id uuid not null references public.research_sources(id) on delete cascade,
  claim_id uuid not null references public.research_claims(id) on delete cascade,
  extract text check (char_length(extract) <= 600),  -- short factual extract only
  supports boolean not null default true,
  primary key (source_id, claim_id)
);
create table public.research_systems (
  source_id uuid not null references public.research_sources(id) on delete cascade,
  system_id text not null references public.system_registry(id),
  primary key (source_id, system_id)
);
create table public.research_snapshots (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.research_sources(id) on delete cascade,
  content_hash text not null,
  http_status integer,
  taken_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------
create table public.interpretation_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  birth_profile_id uuid not null references public.birth_profiles(id) on delete cascade,
  run_id uuid not null references public.calculation_runs(id) on delete cascade,
  title text not null,
  kind text not null default 'natal' check (kind in ('natal','yearly')),
  target_year integer,
  language text not null default 'en',
  ai_provider text,
  ai_model text,
  status text not null default 'queued' check (status in ('queued','running','completed','failed')),
  progress jsonb not null default '[]',      -- real step log, never fake percentages
  error text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index interpretation_reports_user_idx on public.interpretation_reports(user_id, created_at desc);
create table public.report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.interpretation_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  version integer not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique (report_id, version)
);
create table public.report_sections (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.interpretation_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  section_key text not null,
  title text not null,
  position integer not null,
  statements jsonb not null default '[]',     -- [{text,label,systems[],citations[]}]
  is_premium boolean not null default false,
  unique (report_id, section_key)
);
create table public.report_citations (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.interpretation_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid references public.research_sources(id) on delete set null,
  methodology_system_id text,
  label text not null
);

-- ---------------------------------------------------------------------------
-- Commerce: paid, password-locked PDF exports
-- ---------------------------------------------------------------------------
create table public.products (
  id text primary key,                 -- e.g. 'full_report_pdf'
  name text not null,
  description text,
  amount integer not null check (amount >= 0),   -- minor units (IDR has 0 decimals)
  currency text not null default 'IDR',
  active boolean not null default true
);
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,      -- sent to the payment provider
  user_id uuid not null references auth.users(id) on delete cascade,
  report_id uuid not null references public.interpretation_reports(id) on delete cascade,
  product_id text not null references public.products(id),
  amount integer not null,
  currency text not null,
  provider text not null check (provider in ('midtrans','stripe','mock')),
  provider_session_id text,
  status text not null default 'pending' check (status in ('pending','paid','failed','expired','refunded')),
  pdf_password text,                   -- generated server-side; shown only to the owner
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id, created_at desc);
create index orders_report_idx on public.orders(report_id) where status = 'paid';
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  order_ref text,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  unique (provider, event_id)          -- idempotent webhook processing
);
create table public.pdf_downloads (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Operations
-- ---------------------------------------------------------------------------
create table public.processing_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('report')),
  subject_id uuid not null,            -- report id
  idempotency_key text not null unique,
  steps jsonb not null,                -- [{key,label,status,started_at,finished_at,error}]
  current_step integer not null default 0,
  status text not null default 'queued' check (status in ('queued','running','completed','failed','cancelled')),
  attempts integer not null default 0,
  locked_until timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger processing_jobs_updated before update on public.processing_jobs for each row execute function public.set_updated_at();
create table public.scheduled_jobs (
  id text primary key,                 -- e.g. 'link-check'
  schedule text not null,
  last_run_at timestamptz,
  last_status text,
  last_error text
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table public.usage_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  route text not null,
  status integer,
  duration_ms integer,
  created_at timestamptz not null default now()
);
create index usage_logs_user_time_idx on public.usage_logs(user_id, created_at desc);
create table public.api_usage (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  provider text not null,              -- anthropic, gemini, openai, brave, tavily, google_places ...
  kind text not null,                  -- ai, search, geocode
  input_tokens integer, output_tokens integer, requests integer not null default 1,
  cost_estimate_usd numeric(10,5),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.birth_profiles enable row level security;
alter table public.calculation_runs enable row level security;
alter table public.calculation_inputs enable row level security;
alter table public.calculation_results enable row level security;
alter table public.interpretation_reports enable row level security;
alter table public.report_versions enable row level security;
alter table public.report_sections enable row level security;
alter table public.report_citations enable row level security;
alter table public.orders enable row level security;
alter table public.pdf_downloads enable row level security;
alter table public.processing_jobs enable row level security;
alter table public.research_jobs enable row level security;
alter table public.research_sources enable row level security;
alter table public.research_claims enable row level security;
alter table public.research_source_claims enable row level security;
alter table public.research_systems enable row level security;
alter table public.research_snapshots enable row level security;
alter table public.system_registry enable row level security;
alter table public.calculation_systems enable row level security;
alter table public.calculation_versions enable row level security;
alter table public.system_methodologies enable row level security;
alter table public.system_settings enable row level security;
alter table public.ephemeris_metadata enable row level security;
alter table public.calculation_validation_cases enable row level security;
alter table public.products enable row level security;
alter table public.payment_events enable row level security;
alter table public.scheduled_jobs enable row level security;
alter table public.audit_logs enable row level security;
alter table public.usage_logs enable row level security;
alter table public.api_usage enable row level security;

-- Own profile
create policy "profiles self read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles self update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create or replace function public.prevent_role_escalation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_admin() and auth.uid() is not null then
    raise exception 'role can only be changed by an admin';
  end if;
  return new;
end $$;
create trigger profiles_role_guard before update on public.profiles for each row execute function public.prevent_role_escalation();
create policy "prefs self" on public.user_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Owner-only tables (full CRUD for the owner)
create policy "birth_profiles owner" on public.birth_profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Owner read-only tables (writes happen server-side via the service role)
create policy "runs owner read" on public.calculation_runs for select using (user_id = auth.uid());
create policy "inputs owner read" on public.calculation_inputs for select using (user_id = auth.uid());
create policy "results owner read" on public.calculation_results for select using (user_id = auth.uid());
create policy "reports owner read" on public.interpretation_reports for select using (user_id = auth.uid());
-- report_versions holds the full (premium) content: no user policy; the server reads it after ownership + payment checks.
create policy "report_citations owner read" on public.report_citations for select using (user_id = auth.uid());
create policy "orders owner read" on public.orders for select using (user_id = auth.uid());
create policy "downloads owner read" on public.pdf_downloads for select using (user_id = auth.uid());
create policy "jobs owner read" on public.processing_jobs for select using (user_id = auth.uid());
create policy "research_jobs owner read" on public.research_jobs for select using (user_id = auth.uid() or user_id is null);
-- Premium sections are readable only when the report has a paid order
create policy "sections owner read" on public.report_sections for select using (
  user_id = auth.uid() and (
    not is_premium or exists (select 1 from public.orders o where o.report_id = report_sections.report_id and o.user_id = auth.uid() and o.status = 'paid')
  )
);

-- Public reference data (read-only for everyone signed in or anonymous)
create policy "registry read" on public.system_registry for select using (true);
create policy "calc systems read" on public.calculation_systems for select using (true);
create policy "versions read" on public.calculation_versions for select using (true);
create policy "methodologies read" on public.system_methodologies for select using (true);
create policy "ephemeris read" on public.ephemeris_metadata for select using (true);
create policy "validation read" on public.calculation_validation_cases for select using (true);
create policy "products read" on public.products for select using (active);
create policy "sources read" on public.research_sources for select using (verification_status <> 'rejected' or public.is_admin());
create policy "claims read" on public.research_claims for select using (true);
create policy "source_claims read" on public.research_source_claims for select using (true);
create policy "research_systems read" on public.research_systems for select using (true);

-- Admin-only operational data
create policy "settings admin" on public.system_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "snapshots admin" on public.research_snapshots for select using (public.is_admin());
create policy "payment_events admin" on public.payment_events for select using (public.is_admin());
create policy "scheduled admin" on public.scheduled_jobs for select using (public.is_admin());
create policy "audit admin" on public.audit_logs for select using (public.is_admin() or user_id = auth.uid());
create policy "usage admin" on public.usage_logs for select using (public.is_admin());
create policy "api_usage admin" on public.api_usage for select using (public.is_admin() or user_id = auth.uid());

-- The pdf_password column is only exposed to the order owner through the orders policy above.
