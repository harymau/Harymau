// Cloud saves and global hall of fame over Supabase's REST API (no SDK needed).
import { SUPABASE_URL, SUPABASE_KEY } from "./cloud-config.js";

const CODE = "hyrup.cloud.v1";
const OPTS = "hyrup.cloudopts.v1";
const KEYS = ["hyrup.save.v1", "hyrup.makam.v1", "hyrup.achv.v1", "hyrup.julukan.v1", "hyrup.tantangan.v1", "hyrup.snap.v1", "hyrup.slots.v1"];

export const enabled = () => Boolean(SUPABASE_URL && SUPABASE_KEY);

async function rpc(fn, body) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || `HTTP ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ignore */ } };

/** Random secret like HYR-7K2Q-…; shown to the player so they can restore on another device. */
function newCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(20));
  const s = [...b].map((x) => abc[x % abc.length]).join("");
  return `HYR-${s.match(/.{4}/g).join("-")}`;
}
export const normalize = (c) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^HYR/, "");
const wire = (c) => `HYR${normalize(c)}`;

export function code() {
  let c = get(CODE);
  if (!c) { c = newCode(); put(CODE, c); }
  return c;
}
export function opts() {
  try { return { auto: true, fame: true, ...(JSON.parse(get(OPTS)) ?? {}) }; } catch { return { auto: true, fame: true }; }
}
export function setOpt(k, v) { put(OPTS, JSON.stringify({ ...opts(), [k]: v })); }

export const status = { last: null, busy: false, error: null };

export async function upload() {
  if (!enabled()) return null;
  status.busy = true;
  try {
    const data = Object.fromEntries(KEYS.map((k) => [k, get(k)]));
    status.last = await rpc("hyrup_save_put", { p_code: wire(code()), p_data: data });
    status.error = null;
    return status.last;
  } catch (e) { status.error = e.message; throw e; } finally { status.busy = false; }
}

/** Restores every Hyrup key from the cloud copy of `c`; returns false when the code has no save. */
export async function restore(c) {
  if (normalize(c).length < 20) throw new Error("Kode harus 20 huruf/angka setelah HYR.");
  const rows = await rpc("hyrup_save_get", { p_code: wire(c) });
  if (!rows?.length) return false;
  for (const k of KEYS) put(k, rows[0].data[k] ?? null);
  put(CODE, `HYR-${normalize(c).match(/.{4}/g).join("-")}`);
  status.last = rows[0].updated_at;
  return true;
}

let timer = null;
/** Debounced background upload after the game saves. */
export function scheduleUpload() {
  if (!enabled() || !opts().auto) return;
  clearTimeout(timer);
  timer = setTimeout(() => upload().catch(() => {}), 4000);
}

export async function submitFame(o) {
  if (!enabled() || !opts().fame) return;
  await rpc("hyrup_fame_add", {
    p_name: o.name, p_years: o.years, p_age: o.age, p_job: o.job, p_worth: Math.round(o.worth),
    p_cause: o.cause, p_julukan: o.julukan?.label ?? null, p_generation: o.generation ?? 1,
  });
}
export const topFame = (sort) => rpc("hyrup_fame_top", { p_sort: sort, p_limit: 30 });
