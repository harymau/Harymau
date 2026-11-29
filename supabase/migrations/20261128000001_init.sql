-- Birth Intelligence — initial schema
--
-- Isolation: everything lives in its own schema `birth_intel` so this app can
-- share a Supabase project with other apps without touching their tables.
--   * no objects are created in `public`
--   * no triggers or functions are attached to `auth.users`
--   * user rows are created lazily by the app (see ensureUserRows)
-- After applying, add `birth_intel` to Project Settings → Data API → Exposed schemas.

create schema if not exists birth_intel;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function birth_intel.set_updated_at() returns trigger
language plpgsql set search_path = birth_intel, pg_temp as $$ begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
create table birth_intel.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function birth_intel.is_admin() returns boolean
language sql stable security definer set search_path = birth_intel as $$
  select exists (select 1 from birth_intel.profiles where id = auth.uid() and role = 'admin');
$$;

create table birth_intel.user_preferences (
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

create table birth_intel.birth_profiles (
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
create index birth_profiles_user_idx on birth_intel.birth_profiles(user_id) where deleted_at is null;
create trigger birth_profiles_updated before update on birth_intel.birth_profiles for each row execute function birth_intel.set_updated_at();

-- ---------------------------------------------------------------------------
-- System configuration
-- ---------------------------------------------------------------------------
create table birth_intel.system_registry (
  id text primary key,                  -- e.g. 'bazi'
  name text not null,
  family text not null,
  status text not null check (status in ('available','partial','requires_data','research_required','not_supported')),
  enabled boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);
create table birth_intel.calculation_systems (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references birth_intel.system_registry(id),
  requires_time boolean not null, requires_location boolean not null, requires_sex boolean not null,
  description text,
  unique (system_id)
);
create table birth_intel.calculation_versions (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references birth_intel.system_registry(id),
  version text not null,
  engine_version text not null,
  changelog text,
  released_at timestamptz not null default now(),
  unique (system_id, version)
);
create table birth_intel.system_methodologies (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references birth_intel.system_registry(id),
  version text not null,
  summary text not null,
  conventions jsonb not null default '[]',
  formula jsonb not null default '[]',
  limitations jsonb not null default '[]',
  unique (system_id, version)
);
create table birth_intel.system_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table birth_intel.ephemeris_metadata (
  id uuid primary key default gen_random_uuid(),
  name text not null, version text not null, frame text, url text,
  unique (name, version)
);
create table birth_intel.calculation_validation_cases (
  id uuid primary key default gen_random_uuid(),
  system_id text not null references birth_intel.system_registry(id),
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
create table birth_intel.calculation_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  birth_profile_id uuid not null references birth_intel.birth_profiles(id) on delete cascade,
  input_hash text not null,                 -- sha256(engine + input + options + system versions)
  engine_version text not null,
  options jsonb not null,
  context jsonb not null,
  completeness jsonb not null,
  status text not null default 'completed' check (status in ('queued','running','completed','failed')),
  created_at timestamptz not null default now(),
  unique (birth_profile_id, input_hash)
);
create index calculation_runs_user_idx on birth_intel.calculation_runs(user_id, created_at desc);
create table birth_intel.calculation_inputs (
  run_id uuid primary key references birth_intel.calculation_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  input jsonb not null
);
create table birth_intel.calculation_results (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references birth_intel.calculation_runs(id) on delete cascade,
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
create index calculation_results_run_idx on birth_intel.calculation_results(run_id);

-- ---------------------------------------------------------------------------
-- Research
-- ---------------------------------------------------------------------------
create table birth_intel.research_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,   -- null = global/scheduled
  birth_profile_id uuid references birth_intel.birth_profiles(id) on delete cascade,
  system_id text references birth_intel.system_registry(id),
  query text not null,
  provider text,
  status text not null default 'queued' check (status in ('queued','running','completed','failed','skipped')),
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create table birth_intel.research_sources (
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
create index research_sources_domain_idx on birth_intel.research_sources(domain);
create table birth_intel.research_claims (
  id uuid primary key default gen_random_uuid(),
  system_id text references birth_intel.system_registry(id),
  claim text not null,
  claim_type text not null check (claim_type in ('methodology','interpretation','history')),
  verification_status text not null default 'unverified' check (verification_status in ('verified','unverified','disputed')),
  created_at timestamptz not null default now()
);
create table birth_intel.research_source_claims (
  source_id uuid not null references birth_intel.research_sources(id) on delete cascade,
  claim_id uuid not null references birth_intel.research_claims(id) on delete cascade,
  extract text check (char_length(extract) <= 600),  -- short factual extract only
  supports boolean not null default true,
  primary key (source_id, claim_id)
);
create table birth_intel.research_systems (
  source_id uuid not null references birth_intel.research_sources(id) on delete cascade,
  system_id text not null references birth_intel.system_registry(id),
  primary key (source_id, system_id)
);
create table birth_intel.research_snapshots (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references birth_intel.research_sources(id) on delete cascade,
  content_hash text not null,
  http_status integer,
  taken_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------
create table birth_intel.interpretation_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  birth_profile_id uuid not null references birth_intel.birth_profiles(id) on delete cascade,
  run_id uuid not null references birth_intel.calculation_runs(id) on delete cascade,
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
create index interpretation_reports_user_idx on birth_intel.interpretation_reports(user_id, created_at desc);
create table birth_intel.report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references birth_intel.interpretation_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  version integer not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique (report_id, version)
);
create table birth_intel.report_sections (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references birth_intel.interpretation_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  section_key text not null,
  title text not null,
  position integer not null,
  statements jsonb not null default '[]',     -- [{text,label,systems[],citations[]}]
  unique (report_id, section_key)
);
create table birth_intel.report_citations (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references birth_intel.interpretation_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid references birth_intel.research_sources(id) on delete set null,
  methodology_system_id text,
  label text not null
);

-- ---------------------------------------------------------------------------
-- Operations
-- ---------------------------------------------------------------------------
create table birth_intel.processing_jobs (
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
create trigger processing_jobs_updated before update on birth_intel.processing_jobs for each row execute function birth_intel.set_updated_at();
create table birth_intel.scheduled_jobs (
  id text primary key,                 -- e.g. 'link-check'
  schedule text not null,
  last_run_at timestamptz,
  last_status text,
  last_error text
);
create table birth_intel.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table birth_intel.usage_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  route text not null,
  status integer,
  duration_ms integer,
  created_at timestamptz not null default now()
);
create index usage_logs_user_time_idx on birth_intel.usage_logs(user_id, created_at desc);
create table birth_intel.api_usage (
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
alter table birth_intel.profiles enable row level security;
alter table birth_intel.user_preferences enable row level security;
alter table birth_intel.birth_profiles enable row level security;
alter table birth_intel.calculation_runs enable row level security;
alter table birth_intel.calculation_inputs enable row level security;
alter table birth_intel.calculation_results enable row level security;
alter table birth_intel.interpretation_reports enable row level security;
alter table birth_intel.report_versions enable row level security;
alter table birth_intel.report_sections enable row level security;
alter table birth_intel.report_citations enable row level security;
alter table birth_intel.processing_jobs enable row level security;
alter table birth_intel.research_jobs enable row level security;
alter table birth_intel.research_sources enable row level security;
alter table birth_intel.research_claims enable row level security;
alter table birth_intel.research_source_claims enable row level security;
alter table birth_intel.research_systems enable row level security;
alter table birth_intel.research_snapshots enable row level security;
alter table birth_intel.system_registry enable row level security;
alter table birth_intel.calculation_systems enable row level security;
alter table birth_intel.calculation_versions enable row level security;
alter table birth_intel.system_methodologies enable row level security;
alter table birth_intel.system_settings enable row level security;
alter table birth_intel.ephemeris_metadata enable row level security;
alter table birth_intel.calculation_validation_cases enable row level security;
alter table birth_intel.scheduled_jobs enable row level security;
alter table birth_intel.audit_logs enable row level security;
alter table birth_intel.usage_logs enable row level security;
alter table birth_intel.api_usage enable row level security;

-- Own profile
create policy "profiles self read" on birth_intel.profiles for select using (id = auth.uid() or birth_intel.is_admin());
create policy "profiles self insert" on birth_intel.profiles for insert with check (id = auth.uid() and role = 'user');
create policy "profiles self update" on birth_intel.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create or replace function birth_intel.prevent_role_escalation() returns trigger
language plpgsql security definer set search_path = birth_intel as $$
begin
  if new.role is distinct from old.role and not birth_intel.is_admin() and auth.uid() is not null then
    raise exception 'role can only be changed by an admin';
  end if;
  return new;
end $$;
create trigger profiles_role_guard before update on birth_intel.profiles for each row execute function birth_intel.prevent_role_escalation();
create policy "prefs self" on birth_intel.user_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Owner-only tables (full CRUD for the owner)
create policy "birth_profiles owner" on birth_intel.birth_profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Owner read-only tables (writes happen server-side via the service role)
create policy "runs owner read" on birth_intel.calculation_runs for select using (user_id = auth.uid());
create policy "inputs owner read" on birth_intel.calculation_inputs for select using (user_id = auth.uid());
create policy "results owner read" on birth_intel.calculation_results for select using (user_id = auth.uid());
create policy "reports owner read" on birth_intel.interpretation_reports for select using (user_id = auth.uid());
create policy "report_versions owner read" on birth_intel.report_versions for select using (user_id = auth.uid());
create policy "report_citations owner read" on birth_intel.report_citations for select using (user_id = auth.uid());
create policy "jobs owner read" on birth_intel.processing_jobs for select using (user_id = auth.uid());
create policy "research_jobs owner read" on birth_intel.research_jobs for select using (user_id = auth.uid() or user_id is null);
create policy "sections owner read" on birth_intel.report_sections for select using (user_id = auth.uid());

-- Public reference data (read-only for everyone signed in or anonymous)
create policy "registry read" on birth_intel.system_registry for select using (true);
create policy "calc systems read" on birth_intel.calculation_systems for select using (true);
create policy "versions read" on birth_intel.calculation_versions for select using (true);
create policy "methodologies read" on birth_intel.system_methodologies for select using (true);
create policy "ephemeris read" on birth_intel.ephemeris_metadata for select using (true);
create policy "validation read" on birth_intel.calculation_validation_cases for select using (true);
create policy "sources read" on birth_intel.research_sources for select using (verification_status <> 'rejected' or birth_intel.is_admin());
create policy "claims read" on birth_intel.research_claims for select using (true);
create policy "source_claims read" on birth_intel.research_source_claims for select using (true);
create policy "research_systems read" on birth_intel.research_systems for select using (true);

-- Admin-only operational data
create policy "settings admin" on birth_intel.system_settings for all using (birth_intel.is_admin()) with check (birth_intel.is_admin());
create policy "snapshots admin" on birth_intel.research_snapshots for select using (birth_intel.is_admin());
create policy "scheduled admin" on birth_intel.scheduled_jobs for select using (birth_intel.is_admin());
create policy "audit admin" on birth_intel.audit_logs for select using (birth_intel.is_admin() or user_id = auth.uid());
create policy "usage admin" on birth_intel.usage_logs for select using (birth_intel.is_admin());
create policy "api_usage admin" on birth_intel.api_usage for select using (birth_intel.is_admin() or user_id = auth.uid());


-- ---------------------------------------------------------------------------
-- Delete only this app's data for the calling user (never the shared auth user)
-- ---------------------------------------------------------------------------
create or replace function birth_intel.delete_my_data() returns void
language plpgsql security definer set search_path = birth_intel as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  delete from birth_intel.processing_jobs where user_id = uid;
  delete from birth_intel.interpretation_reports where user_id = uid;
  delete from birth_intel.calculation_runs where user_id = uid;
  delete from birth_intel.research_jobs where user_id = uid;
  delete from birth_intel.birth_profiles where user_id = uid;
  delete from birth_intel.user_preferences where user_id = uid;
  delete from birth_intel.api_usage where user_id = uid;
  update birth_intel.audit_logs set user_id = null where user_id = uid;
  update birth_intel.usage_logs set user_id = null where user_id = uid;
  delete from birth_intel.profiles where id = uid;
end $$;

-- ---------------------------------------------------------------------------
-- Grants for the Data API (RLS above still decides which rows are visible)
-- ---------------------------------------------------------------------------
grant usage on schema birth_intel to anon, authenticated, service_role;
grant all on all tables in schema birth_intel to anon, authenticated, service_role;
grant all on all routines in schema birth_intel to anon, authenticated, service_role;
grant all on all sequences in schema birth_intel to anon, authenticated, service_role;
alter default privileges in schema birth_intel grant all on tables to anon, authenticated, service_role;
alter default privileges in schema birth_intel grant all on routines to anon, authenticated, service_role;
alter default privileges in schema birth_intel grant all on sequences to anon, authenticated, service_role;
