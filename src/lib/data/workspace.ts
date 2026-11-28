import "server-only";
import { features } from "@/config/env";
import { currentUser } from "@/lib/supabase/server";
import { birthProfileSchema } from "@/lib/validation/birth";
import { getProfile, listProfiles, type StoredProfile } from "./profiles";

/**
 * The dashboard runs in two modes:
 *  - live: Supabase configured and a user is signed in (all data persisted, RLS enforced);
 *  - demo: Supabase not configured — fictional sample profiles calculated on the fly, read-only.
 */
export type Workspace = { mode: "live"; email: string | null } | { mode: "demo" };

export async function workspace(): Promise<Workspace> {
  if (!features.supabase) return { mode: "demo" };
  const u = await currentUser();
  return { mode: "live", email: u?.email ?? null };
}

const now = "2026-01-01T00:00:00.000Z";
export const DEMO_PROFILES: StoredProfile[] = [
  {
    id: "demo-alex",
    label: "Demo · Alex Sample",
    createdAt: now,
    updatedAt: now,
    form: birthProfileSchema.parse({
      label: "Demo · Alex Sample", fullName: "Alex Sample", preferredName: "Alex", date: "1990-06-15", time: "08:45", timeAccuracy: "exact",
      timezone: "Asia/Jakarta", latitude: -6.9175, longitude: 107.6191, coordinatesSource: "manual", city: "Bandung", region: "West Java", country: "Indonesia",
      formattedAddress: "Bandung, West Java, Indonesia", sex: null, interests: ["career", "relationships"],
    }),
  },
  {
    id: "demo-rina",
    label: "Demo · Rina Contoh (near Li Chun)",
    createdAt: now,
    updatedAt: now,
    form: birthProfileSchema.parse({
      label: "Demo · Rina Contoh (near Li Chun)", fullName: "Rina Contoh", date: "1985-02-03", time: "23:20", timeAccuracy: "estimated",
      timezone: "Asia/Jakarta", latitude: -7.7956, longitude: 110.3695, coordinatesSource: "manual", city: "Yogyakarta", country: "Indonesia",
      formattedAddress: "Yogyakarta, Indonesia", sex: "female", preferredLanguage: "id", interests: ["all"],
    }),
  },
];

export async function loadProfiles(): Promise<{ ws: Workspace; profiles: StoredProfile[] }> {
  const ws = await workspace();
  if (ws.mode === "demo") return { ws, profiles: DEMO_PROFILES };
  return { ws, profiles: await listProfiles() };
}

export async function loadProfile(id: string): Promise<{ ws: Workspace; profile: StoredProfile | null }> {
  const ws = await workspace();
  if (ws.mode === "demo") return { ws, profile: DEMO_PROFILES.find((p) => p.id === id) ?? null };
  try {
    return { ws, profile: await getProfile(id) };
  } catch {
    return { ws, profile: null };
  }
}
