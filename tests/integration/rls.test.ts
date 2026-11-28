import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

/**
 * Executes the real migration in an embedded PostgreSQL and verifies Row Level
 * Security with the same `authenticated` role + auth.uid() model Supabase uses.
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
    create role authenticated nologin; create role anon nologin;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true),'')::uuid $$;
  `);
  const root = path.resolve(import.meta.dirname, "../../supabase");
  await db.exec(fs.readFileSync(path.join(root, "migrations/20261128000001_init.sql"), "utf8"));
  await db.exec(fs.readFileSync(path.join(root, "seed.sql"), "utf8"));
  await db.exec(`
    grant usage on schema public to authenticated, anon;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    grant usage on schema auth to authenticated;
    insert into auth.users(id, email) values ('${A}', 'a@example.com'), ('${B}', 'b@example.com');
    insert into public.birth_profiles(user_id, full_name, birth_date, time_accuracy, timezone) values
      ('${A}', 'Alice', '1990-01-01', 'exact', 'UTC'), ('${B}', 'Bob', '1991-02-02', 'unknown', 'UTC');
  `);
});

describe("Supabase RLS", () => {
  it("auto-creates profile rows", async () => {
    expect((await db.query("select count(*)::int as n from public.profiles")).rows[0]).toEqual({ n: 2 });
  });
  it("users only see their own birth profiles", async () => {
    const rows = await asUser<{ full_name: string }>(A, "select full_name from public.birth_profiles");
    expect(rows.map((r) => r.full_name)).toEqual(["Alice"]);
  });
  it("users cannot insert profiles for someone else", async () => {
    await expect(asUser(A, `insert into public.birth_profiles(user_id, full_name, birth_date, time_accuracy, timezone) values ('${B}','X','2000-01-01','exact','UTC')`)).rejects.toThrow();
  });
  it("users cannot write orders (server-side only)", async () => {
    await expect(asUser(A, `insert into public.orders(order_ref,user_id,report_id,product_id,amount,currency,provider) values ('x','${A}',gen_random_uuid(),'full_report_pdf',1,'IDR','mock')`)).rejects.toThrow();
  });
  it("users cannot promote themselves to admin", async () => {
    await expect(asUser(A, `update public.profiles set role='admin' where id='${A}'`)).rejects.toThrow(/admin/);
  });
  it("reference data is readable", async () => {
    const rows = await asUser<{ n: number }>(A, "select count(*)::int as n from public.system_registry");
    expect(rows[0].n).toBeGreaterThan(10);
  });
  it("premium report sections are hidden until paid", async () => {
    await db.exec(`
      insert into public.calculation_runs(id,user_id,birth_profile_id,input_hash,engine_version,options,context,completeness)
        select '11111111-1111-1111-1111-111111111111','${A}',id,'h','1','{}','{}','{}' from public.birth_profiles where user_id='${A}';
      insert into public.interpretation_reports(id,user_id,birth_profile_id,run_id,title)
        select '22222222-2222-2222-2222-222222222222','${A}',birth_profile_id,id,'R' from public.calculation_runs;
      insert into public.report_sections(report_id,user_id,section_key,title,position,is_premium) values
        ('22222222-2222-2222-2222-222222222222','${A}','summary','Summary',1,false),
        ('22222222-2222-2222-2222-222222222222','${A}','career','Career',2,true);
    `);
    expect((await asUser<{ section_key: string }>(A, "select section_key from public.report_sections")).map((r) => r.section_key)).toEqual(["summary"]);
    await db.exec(`insert into public.orders(order_ref,user_id,report_id,product_id,amount,currency,provider,status) values ('o1','${A}','22222222-2222-2222-2222-222222222222','full_report_pdf',49000,'IDR','mock','paid')`);
    expect((await asUser(A, "select section_key from public.report_sections")).length).toBe(2);
    expect((await asUser(B, "select section_key from public.report_sections")).length).toBe(0);
  });
});
