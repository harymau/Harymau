"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Hint, Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/ui/cn";
import { Loader2, MapPin, Search } from "lucide-react";
import { useLang, useT } from "@/i18n/client";

export interface BirthFormValues {
  label: string;
  fullName: string;
  preferredName: string;
  previousName: string;
  arabicName: string;
  hebrewName: string;
  date: string;
  time: string;
  timeAccuracy: "exact" | "estimated" | "unknown";
  sex: "" | "male" | "female";
  country: string;
  region: string;
  city: string;
  placeId: string;
  formattedAddress: string;
  latitude: string;
  longitude: string;
  coordinatesSource: "" | "google_places" | "open_meteo" | "manual";
  timezone: string;
  currentResidence: string;
  interests: string[];
  preferredLanguage: "en" | "id";
  reportDepth: "summary" | "standard" | "deep";
}

export const EMPTY_FORM: BirthFormValues = {
  label: "Profil saya", fullName: "", preferredName: "", previousName: "", arabicName: "", hebrewName: "",
  date: "", time: "", timeAccuracy: "exact", sex: "", country: "", region: "", city: "", placeId: "", formattedAddress: "",
  latitude: "", longitude: "", coordinatesSource: "", timezone: "", currentResidence: "", interests: ["all"], preferredLanguage: "en", reportDepth: "standard",
};

export function toPayload(v: BirthFormValues) {
  const num = (s: string) => (s.trim() === "" ? null : Number(s));
  return {
    label: v.label || "Profil saya",
    fullName: v.fullName,
    preferredName: v.preferredName || null,
    previousName: v.previousName || null,
    arabicName: v.arabicName || null,
    hebrewName: v.hebrewName || null,
    date: v.date,
    time: v.timeAccuracy === "unknown" ? null : v.time || null,
    timeAccuracy: v.timeAccuracy,
    sex: v.sex || null,
    country: v.country || null,
    region: v.region || null,
    city: v.city || null,
    placeId: v.placeId || null,
    formattedAddress: v.formattedAddress || null,
    latitude: num(v.latitude),
    longitude: num(v.longitude),
    coordinatesSource: v.coordinatesSource || (v.latitude ? "manual" : null),
    timezone: v.timezone,
    currentResidence: v.currentResidence || null,
    interests: v.interests.length ? v.interests : ["all"],
    preferredLanguage: v.preferredLanguage,
    reportDepth: v.reportDepth,
  };
}

const INTERESTS = [
  ["career", "Karier", "Career"], ["finance", "Keuangan", "Finance"], ["relationships", "Hubungan", "Relationships"], ["family", "Keluarga", "Family"], ["spirituality", "Spiritualitas", "Spirituality"], ["personal_development", "Pengembangan diri", "Personal growth"], ["all", "Semua", "All"],
] as const;

interface Suggestion {
  id: string;
  label: string;
  source: string;
  details?: { latitude: number; longitude: number; timezone: string | null; country: string | null; region: string | null; city: string | null; formattedAddress: string; placeId: string; source: "google_places" | "open_meteo" };
}

function completenessOf(v: BirthFormValues) {
  const items = [
    [!!v.fullName.trim(), 15], [!!v.date, 25], [v.timeAccuracy === "exact" && !!v.time, 20], [v.timeAccuracy !== "unknown" && !!v.time, 5],
    [!!v.latitude && !!v.longitude, 15], [!!v.timezone, 10], [!!v.sex, 10],
  ] as const;
  return items.reduce((s, [p, w]) => s + (p ? w : 0), 0);
}

export function BirthForm({ initial, submitLabel, onSubmit, compact = false }: { initial?: Partial<BirthFormValues>; submitLabel: string; onSubmit: (payload: ReturnType<typeof toPayload>, values: BirthFormValues) => Promise<string | null | void>; compact?: boolean }) {
  const t = useT();
  const uiLang = useLang();
  const [v, setV] = useState<BirthFormValues>({ ...EMPTY_FORM, preferredLanguage: uiLang, label: uiLang === "en" ? "My profile" : "Profil saya", ...initial });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState(initial?.formattedAddress ?? "");
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const session = useRef(Math.random().toString(36).slice(2));
  const zones = useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    } catch {
      return ["UTC", "Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"];
    }
  }, []);
  const set = <K extends keyof BirthFormValues>(k: K, val: BirthFormValues[K]) => setV((s) => ({ ...s, [k]: val }));

  useEffect(() => {
    if (!q || q.length < 3 || q === v.formattedAddress) return setSugs([]);
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch(`/api/geocode?q=${encodeURIComponent(q)}&session=${session.current}`);
        const j = await r.json();
        setSugs(j.ok ? j.data : []);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [q, v.formattedAddress]);

  async function choose(s: Suggestion) {
    setSugs([]);
    let d = s.details;
    if (!d) {
      const r = await fetch(`/api/geocode/details?placeId=${encodeURIComponent(s.id)}&session=${session.current}`);
      const j = await r.json();
      if (!j.ok) return setError(t("Detail lokasi gagal dimuat. Isi koordinat secara manual.", "Could not load place details. Enter coordinates manually."));
      d = j.data;
    }
    setQ(d!.formattedAddress);
    setV((x) => ({
      ...x,
      placeId: d!.placeId, formattedAddress: d!.formattedAddress, latitude: d!.latitude.toFixed(5), longitude: d!.longitude.toFixed(5),
      country: d!.country ?? "", region: d!.region ?? "", city: d!.city ?? "", timezone: d!.timezone ?? x.timezone, coordinatesSource: d!.source,
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!v.fullName.trim() || !v.date || !v.timezone) return setError(t("Nama lengkap, tanggal lahir, dan zona waktu wajib diisi.", "Full name, birth date and time zone are required."));
    if (v.timeAccuracy !== "unknown" && !v.time) return setError(t("Isi jam lahir atau tandai sebagai tidak diketahui.", "Enter the birth time or mark it as unknown."));
    setBusy(true);
    try {
      const err = await onSubmit(toPayload(v), v);
      if (err) setError(err);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const score = completenessOf(v);

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_260px]">
      <div className="glass space-y-8 rounded-3xl border p-5 md:p-8">
        <fieldset className="space-y-4">
          <legend className="mb-2 text-lg font-semibold">{t("Identitas", "Identity")}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {!compact && <Field label={t("Label profil", "Profile label")} hint={t("Untuk penanda pribadi, misalnya “Saya” atau “Ibu”.", "A private tag, e.g. “Me” or “Mum”.")}><Input value={v.label} onChange={(e) => set("label", e.target.value)} /></Field>}
            <Field label={t("Nama lengkap sesuai akta *", "Full legal name *")} hint={t("Setiap huruf dipakai numerologi; tulis sesuai akta kelahiran.", "Every letter is used by numerology; write it as on the birth certificate.")}><Input required value={v.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" /></Field>
            <Field label={t("Nama panggilan", "Nickname")} hint={t("Untuk tampilan dan perbandingan nama (opsional).", "For display and name comparison (optional).")}><Input value={v.preferredName} onChange={(e) => set("preferredName", e.target.value)} /></Field>
            {!compact && <Field label={t("Nama sebelumnya (opsional)", "Previous name (optional)")}><Input value={v.previousName} onChange={(e) => set("previousName", e.target.value)} /></Field>}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 text-lg font-semibold">{t("Tanggal & jam lahir", "Birth date & time")}</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("Tanggal lahir *", "Date of birth *")} hint={t("Tanggal Masehi di tempat lahir.", "Gregorian date at the place of birth.")}><Input type="date" required value={v.date} min="1800-01-01" max="2100-12-31" onChange={(e) => set("date", e.target.value)} /></Field>
            <Field label={t("Ketepatan jam lahir *", "Birth-time accuracy *")} hint={t("Tidak pernah ditebak: jam tak diketahui menonaktifkan sistem berbasis waktu.", "Never guessed: an unknown time disables time-dependent systems.")}>
              <Select value={v.timeAccuracy} onChange={(e) => set("timeAccuracy", e.target.value as BirthFormValues["timeAccuracy"])}>
                <option value="exact">{t("Pasti (akta / catatan)", "Exact (certificate / record)")}</option>
                <option value="estimated">{t("Perkiraan", "Estimated")}</option>
                <option value="unknown">{t("Tidak diketahui", "Unknown")}</option>
              </Select>
            </Field>
            <Field label={`${t("Jam lahir lokal", "Local birth time")}${v.timeAccuracy === "unknown" ? "" : " *"}`} hint={t("Sesuai jam setempat saat itu; dikonversi dengan aturan zona waktu historis.", "Local clock time at that moment; converted with historical time-zone rules.")}>
              <Input type="time" value={v.time} disabled={v.timeAccuracy === "unknown"} onChange={(e) => set("time", e.target.value)} />
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 text-lg font-semibold">{t("Tempat lahir", "Place of birth")}</legend>
          <div className="relative">
            <Field label={t("Cari tempat lahir", "Search birthplace")} hint={t("Memakai Google Places bila dikonfigurasi, jika tidak memakai geocoder gratis Open-Meteo. Koordinat dan sumbernya disimpan.", "Uses Google Places when configured, otherwise the free Open-Meteo geocoder. Coordinates and their source are stored.")}>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input className="pl-9" placeholder={t("mis. Arjasari, Bandung", "e.g. Arjasari, Bandung")} value={q} onChange={(e) => setQ(e.target.value)} />
                {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" />}
              </div>
            </Field>
            {sugs.length > 0 && (
              <ul className="glass-strong absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-2xl border shadow-lg">
                {sugs.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => choose(s)} className="flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-sm hover:bg-white/10">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
                      <span>{s.label}<span className="ml-2 text-[10px] uppercase text-muted">{s.source.replace("_", " ")}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("Lintang", "Latitude")} hint={t("Derajat desimal, selatan bernilai negatif.", "Decimal degrees, south is negative.")}><Input inputMode="decimal" value={v.latitude} onChange={(e) => { set("latitude", e.target.value); set("coordinatesSource", "manual"); }} /></Field>
            <Field label={t("Bujur", "Longitude")} hint={t("Derajat desimal, barat bernilai negatif.", "Decimal degrees, west is negative.")}><Input inputMode="decimal" value={v.longitude} onChange={(e) => { set("longitude", e.target.value); set("coordinatesSource", "manual"); }} /></Field>
            <Field label={t("Zona waktu (IANA) *", "Time zone (IANA) *")} hint={t("Selisih waktu yang berlaku pada tanggal lahir diterapkan otomatis.", "The offset valid on the birth date is applied automatically.")}>
              <Select value={v.timezone} onChange={(e) => set("timezone", e.target.value)} required>
                <option value="">{t("Pilih…", "Choose…")}</option>
                {zones.map((z) => <option key={z} value={z}>{z}</option>)}
              </Select>
            </Field>
          </div>
          {!compact && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t("Negara", "Country")}><Input value={v.country} onChange={(e) => set("country", e.target.value)} /></Field>
              <Field label={t("Provinsi", "Region / province")}><Input value={v.region} onChange={(e) => set("region", e.target.value)} /></Field>
              <Field label={t("Kota / kabupaten", "City")}><Input value={v.city} onChange={(e) => set("city", e.target.value)} /></Field>
            </div>
          )}
          {v.coordinatesSource && <Hint>{t("Sumber koordinat", "Coordinate source")}: {v.coordinatesSource.replace("_", " ")}</Hint>}
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 text-lg font-semibold">{t("Data khusus metode & preferensi", "Method-specific data & preferences")}</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("Jenis kelamin (hanya untuk metode tertentu)", "Sex (only for certain methods)")} hint={t("Hanya dipakai Kua Feng Shui dan arah pilar BaZi/Zi Wei. Kosongkan untuk menonaktifkan bagian itu.", "Only used by Feng Shui Kua and BaZi/Zi Wei pillar direction. Leave empty to disable those parts.")}>
              <Select value={v.sex} onChange={(e) => set("sex", e.target.value as BirthFormValues["sex"])}>
                <option value="">{t("Tidak ingin menyebutkan", "Prefer not to say")}</option>
                <option value="male">{t("Laki-laki", "Male")}</option>
                <option value="female">{t("Perempuan", "Female")}</option>
              </Select>
            </Field>
            <Field label={t("Bahasa laporan", "Report language")}>
              <Select value={v.preferredLanguage} onChange={(e) => set("preferredLanguage", e.target.value as "en" | "id")}>
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
              </Select>
            </Field>
            <Field label={t("Kedalaman laporan", "Report depth")}>
              <Select value={v.reportDepth} onChange={(e) => set("reportDepth", e.target.value as BirthFormValues["reportDepth"])}>
                <option value="summary">{t("Ringkas", "Summary")}</option>
                <option value="standard">{t("Standar", "Standard")}</option>
                <option value="deep">{t("Mendalam", "Deep")}</option>
              </Select>
            </Field>
          </div>
          {!compact && (
            <>
              <div>
                <p className="mb-2 text-sm font-medium text-ink-2">{t("Bidang yang diminati", "Areas of interest")}</p>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map(([k, l, le]) => {
                    const on = v.interests.includes(k);
                    return (
                      <button type="button" key={k} onClick={() => set("interests", on ? v.interests.filter((x) => x !== k) : [...v.interests.filter((x) => (k === "all" ? false : x !== "all")), k])} className={cn("cursor-pointer rounded-full border px-3 py-1 text-xs", on ? "border-violet-400/60 bg-violet-500/20 text-violet-100" : "border-line glass text-muted hover:text-ink")}>
                        {uiLang === "en" ? le : l}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("Nama dalam aksara Arab (opsional)", "Name in Arabic script (optional)")} hint={t("Mengaktifkan Abjad. Nama Latin tidak pernah ditransliterasi otomatis.", "Enables Abjad. Latin names are never transliterated automatically.")}><Input dir="rtl" value={v.arabicName} onChange={(e) => set("arabicName", e.target.value)} /></Field>
                <Field label={t("Nama dalam aksara Ibrani (opsional)", "Name in Hebrew script (optional)")} hint={t("Mengaktifkan Gematria dengan ejaan pilihanmu.", "Enables Gematria with your chosen spelling.")}><Input dir="rtl" value={v.hebrewName} onChange={(e) => set("hebrewName", e.target.value)} /></Field>
                <Field label={t("Domisili saat ini (opsional)", "Current residence (optional)")}><Input value={v.currentResidence} onChange={(e) => set("currentResidence", e.target.value)} /></Field>
              </div>
            </>
          )}
        </fieldset>

        {error && <p className="rounded-md border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
        <Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} {submitLabel}
        </Button>
      </div>

      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        <div className="rounded-xl border border-line glass p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{t("Kelengkapan data", "Data completeness")}</p>
          <p className="mt-1 text-4xl font-semibold">{score}<span className="text-base text-muted">/100</span></p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-violet-400 to-sky-400 transition-all" style={{ width: `${score}%` }} /></div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">{t("Menunjukkan berapa banyak sistem yang bisa dihitung. Skor tinggi tidak membuat tafsiran lebih akurat.", "Shows how many systems can be calculated. A high score does not make interpretations more accurate.")}</p>
        </div>
        <div className="rounded-xl border border-line bg-white/[0.03] p-5 text-xs leading-relaxed text-ink-2">
          <p className="mb-1 font-medium">{t("Privasi", "Privacy")}</p>
          {t("Data kelahiran bersifat privat, dilindungi row-level security, dan bisa diubah atau dihapus kapan saja.", "Birth data is private, protected by row-level security, and can be edited or deleted at any time.")}
        </div>
      </aside>
    </form>
  );
}
