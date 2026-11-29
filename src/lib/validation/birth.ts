import { z } from "zod";
import { IANAZone } from "luxon";

export const birthProfileSchema = z
  .object({
    label: z.string().trim().max(80).default("Profil saya"),
    fullName: z.string().trim().min(1, "Nama lengkap wajib diisi").max(200),
    preferredName: z.string().trim().max(100).optional().nullable(),
    alternativeNames: z.array(z.string().trim().max(200)).max(5).default([]),
    previousName: z.string().trim().max(200).optional().nullable(),
    arabicName: z.string().trim().max(200).optional().nullable(),
    hebrewName: z.string().trim().max(200).optional().nullable(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Gunakan format YYYY-MM-DD").refine((d) => {
      const t = Date.parse(d + "T00:00:00Z");
      return !Number.isNaN(t) && new Date(t).toISOString().startsWith(d) && d >= "1800-01-01" && d <= "2100-12-31";
    }, "Tanggal tidak valid atau di luar rentang (1800–2100)"),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Gunakan format HH:mm").optional().nullable(),
    timeAccuracy: z.enum(["exact", "estimated", "unknown"]),
    sex: z.enum(["male", "female"]).optional().nullable(),
    country: z.string().trim().max(100).optional().nullable(),
    region: z.string().trim().max(100).optional().nullable(),
    city: z.string().trim().max(150).optional().nullable(),
    placeId: z.string().max(300).optional().nullable(),
    formattedAddress: z.string().max(300).optional().nullable(),
    latitude: z.number().min(-90).max(90).optional().nullable(),
    longitude: z.number().min(-180).max(180).optional().nullable(),
    coordinatesSource: z.enum(["google_places", "open_meteo", "manual"]).optional().nullable(),
    timezone: z.string().refine((z) => IANAZone.isValidZone(z), "Zona waktu IANA tidak dikenal"),
    currentResidence: z.string().trim().max(200).optional().nullable(),
    interests: z.array(z.enum(["career", "finance", "relationships", "family", "spirituality", "personal_development", "all"])).default(["all"]),
    preferredLanguage: z.enum(["en", "id"]).default("en"),
    reportDepth: z.enum(["summary", "standard", "deep"]).default("standard"),
  })
  .superRefine((v, ctx) => {
    if (v.timeAccuracy !== "unknown" && !v.time) ctx.addIssue({ code: "custom", path: ["time"], message: "Isi jam lahir atau tandai sebagai tidak diketahui" });
    if ((v.latitude == null) !== (v.longitude == null)) ctx.addIssue({ code: "custom", path: ["latitude"], message: "Lintang dan bujur harus diisi bersamaan" });
  });

export type BirthProfileForm = z.infer<typeof birthProfileSchema>;

import type { BirthInput } from "@/modules/core/types";
export const toBirthInput = (p: BirthProfileForm): BirthInput => ({
  fullName: p.fullName,
  preferredName: p.preferredName ?? null,
  alternativeNames: p.alternativeNames,
  date: p.date,
  time: p.timeAccuracy === "unknown" ? null : (p.time ?? null),
  timeAccuracy: p.timeAccuracy,
  timezone: p.timezone,
  latitude: p.latitude ?? null,
  longitude: p.longitude ?? null,
  sex: p.sex ?? null,
  arabicName: p.arabicName ?? null,
  hebrewName: p.hebrewName ?? null,
});

/** DB row (snake_case) → form shape */
export const rowToForm = (r: Record<string, unknown>): BirthProfileForm =>
  birthProfileSchema.parse({
    label: r.label ?? "Profil saya",
    fullName: r.full_name,
    preferredName: r.preferred_name,
    alternativeNames: r.alternative_names ?? [],
    previousName: r.previous_name,
    arabicName: r.arabic_name,
    hebrewName: r.hebrew_name,
    date: r.birth_date,
    time: typeof r.birth_time === "string" ? r.birth_time.slice(0, 5) : null,
    timeAccuracy: r.time_accuracy,
    sex: r.sex,
    country: r.country,
    region: r.region,
    city: r.city,
    placeId: r.place_id,
    formattedAddress: r.formatted_address,
    latitude: r.latitude,
    longitude: r.longitude,
    coordinatesSource: r.coordinates_source,
    timezone: r.timezone,
    currentResidence: r.current_residence,
    interests: (r.interests as string[] | null)?.length ? r.interests : ["all"],
    preferredLanguage: r.preferred_language ?? "en",
    reportDepth: r.report_depth ?? "standard",
  });

export const formToRow = (p: BirthProfileForm) => ({
  label: p.label,
  full_name: p.fullName,
  preferred_name: p.preferredName ?? null,
  alternative_names: p.alternativeNames,
  previous_name: p.previousName ?? null,
  arabic_name: p.arabicName ?? null,
  hebrew_name: p.hebrewName ?? null,
  birth_date: p.date,
  birth_time: p.timeAccuracy === "unknown" ? null : p.time,
  time_accuracy: p.timeAccuracy,
  sex: p.sex ?? null,
  country: p.country ?? null,
  region: p.region ?? null,
  city: p.city ?? null,
  place_id: p.placeId ?? null,
  formatted_address: p.formattedAddress ?? null,
  latitude: p.latitude ?? null,
  longitude: p.longitude ?? null,
  coordinates_source: p.coordinatesSource ?? null,
  timezone: p.timezone,
  current_residence: p.currentResidence ?? null,
  interests: p.interests,
  preferred_language: p.preferredLanguage,
  report_depth: p.reportDepth,
});
