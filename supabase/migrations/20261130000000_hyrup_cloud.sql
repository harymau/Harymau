-- Hyrup cloud: cloud saves (by secret code) and a global hall of fame.
-- Tables are closed to the anon/authenticated roles (RLS on, no policies);
-- the browser only reaches them through the functions below.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.hyrup_saves (
  code_hash text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.hyrup_saves enable row level security;

create table if not exists public.hyrup_fame (
  id bigint generated always as identity primary key,
  name text not null,
  years text not null,
  age int not null,
  job text not null,
  worth numeric not null,
  cause text not null,
  julukan text,
  generation int not null default 1,
  created_at timestamptz not null default now()
);
alter table public.hyrup_fame enable row level security;
create index if not exists hyrup_fame_worth on public.hyrup_fame (worth desc);
create index if not exists hyrup_fame_age on public.hyrup_fame (age desc);
create index if not exists hyrup_fame_created on public.hyrup_fame (created_at desc);

revoke all on public.hyrup_saves, public.hyrup_fame from anon, authenticated;

-- Upload a save. The code is a long random secret held by the player; only its hash is stored.
create or replace function public.hyrup_save_put(p_code text, p_data jsonb)
returns timestamptz
language plpgsql security definer set search_path = public, extensions, pg_temp
as $$
declare t timestamptz := now();
begin
  if p_code is null or length(p_code) < 20 or length(p_code) > 64 then raise exception 'kode tidak valid'; end if;
  if p_data is null or octet_length(p_data::text) > 3000000 then raise exception 'data terlalu besar'; end if;
  insert into hyrup_saves (code_hash, data, updated_at)
  values (encode(digest(p_code, 'sha256'), 'hex'), p_data, t)
  on conflict (code_hash) do update set data = excluded.data, updated_at = t;
  return t;
end $$;

create or replace function public.hyrup_save_get(p_code text)
returns table (data jsonb, updated_at timestamptz)
language sql stable security definer set search_path = public, extensions, pg_temp
as $$
  select s.data, s.updated_at from hyrup_saves s
  where p_code is not null and length(p_code) between 20 and 64
    and s.code_hash = encode(digest(p_code, 'sha256'), 'hex');
$$;

-- Record a finished life on the global board.
create or replace function public.hyrup_fame_add(p_name text, p_years text, p_age int, p_job text, p_worth numeric, p_cause text, p_julukan text, p_generation int)
returns void
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if p_age < 0 or p_age > 130 or p_generation < 1 or p_generation > 1000 then raise exception 'data tidak valid'; end if;
  insert into hyrup_fame (name, years, age, job, worth, cause, julukan, generation)
  values (left(coalesce(p_name, '?'), 60), left(coalesce(p_years, ''), 20), p_age, left(coalesce(p_job, ''), 60),
          least(greatest(coalesce(p_worth, 0), -1e15), 1e15), left(coalesce(p_cause, ''), 80), left(p_julukan, 60), p_generation);
end $$;

create or replace function public.hyrup_fame_top(p_sort text default 'kaya', p_limit int default 30)
returns setof public.hyrup_fame
language sql stable security definer set search_path = public, pg_temp
as $$
  select * from hyrup_fame
  order by case when p_sort = 'kaya' then worth end desc nulls last,
           case when p_sort = 'umur' then age end desc nulls last,
           created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 50);
$$;

revoke all on function public.hyrup_save_put(text, jsonb), public.hyrup_save_get(text),
  public.hyrup_fame_add(text, text, int, text, numeric, text, text, int), public.hyrup_fame_top(text, int) from public;
grant execute on function public.hyrup_save_put(text, jsonb), public.hyrup_save_get(text),
  public.hyrup_fame_add(text, text, int, text, numeric, text, text, int), public.hyrup_fame_top(text, int) to anon, authenticated;
