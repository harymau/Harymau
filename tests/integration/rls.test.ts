import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

/**
 * Applies the real migration to an embedded PostgreSQL that already contains
 * "another app" in the public schema, then checks isolation and Row Level
 * Security with the same authenticated role + auth.uid() model Supabase uses.
 */
const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
let db: PGlite;

const asUser = async <T>(uid: string, sql: string, params: unknown[] = []) => {
  await db.exec(`set role authenticated; select set_config('request.uid', '${uid}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role;");
  }
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated nologin; create role anon nologin; create role service_role nologin;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true),'')::uuid $$;
    -- another app already using the same project
    create table public.profiles(id uuid primary key, username text);
    create table public.audit_logs(id serial primary key, note text);
    create function public.is_admin() returns boolean language sql as $$ select true $$;
    insert into public.profiles values ('${A}', 'other-app-user');
  `);
  const root = path.resolve(import.meta.dirname, "../../supabase");
  await db.exec(fs.readFileSync(path.join(root, "migrations/20261128000001_init.sql"), "utf8"));
  await db.exec(fs.readFileSync(path.join(root, "seed.sql"), "utf8"));
  await db.exec(`
    grant usage on schema auth to authenticated;
    insert into auth.users(id, email) values ('${A}', 'a@example.com'), ('${B}', 'b@example.com');
  `);
  // the app creates its own rows lazily (no auth trigger)
  for (const u of [A, B]) {
    await asUser(u, `insert into birth_intel.profiles(id) values ('${u}')`);
    await asUser(u, `insert into birth_intel.user_preferences(user_id) values ('${u}')`);
  }
  await asUser(A, `insert into birth_intel.birth_profiles(user_id, full_name, birth_date, time_accuracy, timezone) values ('${A}', 'Alice', '1990-01-01', 'exact', 'UTC')`);
  await asUser(B, `insert into birth_intel.birth_profiles(user_id, full_name, birth_date, time_accuracy, timezone) values ('${B}', 'Bob', '1991-02-02', 'unknown', 'UTC')`);
});

describe("Isolation from other apps in the same Supabase project", () => {
  it("creates nothing in the public schema and leaves existing objects intact", async () => {
    const t = await db.query<{ table_name: string }>("select table_name from information_schema.tables where table_schema = 'public' order by 1");
    expect(t.rows.map((r) => r.table_name)).toEqual(["audit_logs", "profiles"]);
    expect((await db.query("select username from public.profiles")).rows).toEqual([{ username: "other-app-user" }]);
    expect((await db.query<{ r: boolean }>("select public.is_admin() as r")).rows[0].r).toBe(true);
  });
  it("attaches no trigger to auth.users", async () => {
    const r = await db.query("select tgname from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal");
    expect(r.rows).toEqual([]);
  });
  it("deleting my data keeps the shared auth user", async () => {
    await asUser(B, "select birth_intel.delete_my_data()");
    expect((await db.query("select count(*)::int as n from birth_intel.birth_profiles where user_id = $1", [B])).rows[0]).toEqual({ n: 0 });
    expect((await db.query("select count(*)::int as n from auth.users where id = $1", [B])).rows[0]).toEqual({ n: 1 });
    await asUser(B, `insert into birth_intel.profiles(id) values ('${B}')`);
  });
});

describe("Row Level Security", () => {
  it("users only see their own birth profiles", async () => {
    const rows = await asUser<{ full_name: string }>(A, "select full_name from birth_intel.birth_profiles");
    expect(rows.map((r) => r.full_name)).toEqual(["Alice"]);
  });
  it("users cannot insert profiles for someone else", async () => {
    await expect(asUser(A, `insert into birth_intel.birth_profiles(user_id, full_name, birth_date, time_accuracy, timezone) values ('${B}','X','2000-01-01','exact','UTC')`)).rejects.toThrow();
  });
  it("users cannot create an admin profile row", async () => {
    await db.exec(`delete from birth_intel.profiles where id = '${A}'`);
    await expect(asUser(A, `insert into birth_intel.profiles(id, role) values ('${A}', 'admin')`)).rejects.toThrow();
    await asUser(A, `insert into birth_intel.profiles(id) values ('${A}')`);
  });
  it("users cannot promote themselves to admin", async () => {
    await expect(asUser(A, `update birth_intel.profiles set role='admin' where id='${A}'`)).rejects.toThrow(/admin/);
  });
  it("users cannot write calculation results (server-side only)", async () => {
    await expect(asUser(A, `insert into birth_intel.calculation_results(run_id,user_id,system_id,system_version,status) values (gen_random_uuid(),'${A}','x','1','available')`)).rejects.toThrow();
  });
  it("reference data is readable", async () => {
    const rows = await asUser<{ n: number }>(A, "select count(*)::int as n from birth_intel.system_registry");
    expect(rows[0].n).toBeGreaterThan(10);
  });
  it("report sections and versions are visible to their owner only", async () => {
    await db.exec(`
      insert into birth_intel.calculation_runs(id,user_id,birth_profile_id,input_hash,engine_version,options,context,completeness)
        select '11111111-1111-1111-1111-111111111111','${A}',id,'h','1','{}','{}','{}' from birth_intel.birth_profiles where user_id='${A}';
      insert into birth_intel.interpretation_reports(id,user_id,birth_profile_id,run_id,title)
        select '22222222-2222-2222-2222-222222222222','${A}',birth_profile_id,id,'R' from birth_intel.calculation_runs;
      insert into birth_intel.report_sections(report_id,user_id,section_key,title,position) values
        ('22222222-2222-2222-2222-222222222222','${A}','summary','Summary',1);
      insert into birth_intel.report_versions(report_id,user_id,version,content) values ('22222222-2222-2222-2222-222222222222','${A}',1,'{}');
    `);
    expect((await asUser(A, "select section_key from birth_intel.report_sections")).length).toBe(1);
    expect((await asUser(A, "select version from birth_intel.report_versions")).length).toBe(1);
    expect((await asUser(B, "select section_key from birth_intel.report_sections")).length).toBe(0);
    expect((await asUser(B, "select version from birth_intel.report_versions")).length).toBe(0);
  });
});
