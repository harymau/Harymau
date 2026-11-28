"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Hint, Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/ui/cn";
import { Loader2, MapPin, Search } from "lucide-react";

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
  label: "My profile", fullName: "", preferredName: "", previousName: "", arabicName: "", hebrewName: "",
  date: "", time: "", timeAccuracy: "exact", sex: "", country: "", region: "", city: "", placeId: "", formattedAddress: "",
  latitude: "", longitude: "", coordinatesSource: "", timezone: "", currentResidence: "", interests: ["all"], preferredLanguage: "en", reportDepth: "standard",
};

export function toPayload(v: BirthFormValues) {
  const num = (s: string) => (s.trim() === "" ? null : Number(s));
  return {
    label: v.label || "My profile",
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
  ["career", "Career"], ["finance", "Finance"], ["relationships", "Relationships"], ["family", "Family"], ["spirituality", "Spirituality"], ["personal_development", "Personal development"], ["all", "All"],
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
  const [v, setV] = useState<BirthFormValues>({ ...EMPTY_FORM, ...initial });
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
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch(`/api/geocode?q=${encodeURIComponent(q)}&session=${session.current}`);
        const j = await r.json();
        setSugs(j.ok ? j.data : []);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q, v.formattedAddress]);

  async function choose(s: Suggestion) {
    setSugs([]);
    let d = s.details;
    if (!d) {
      const r = await fetch(`/api/geocode/details?placeId=${encodeURIComponent(s.id)}&session=${session.current}`);
      const j = await r.json();
      if (!j.ok) return setError("Could not load place details. Enter coordinates manually.");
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
    if (!v.fullName.trim() || !v.date || !v.timezone) return setError("Full name, date of birth and time zone are required.");
    if (v.timeAccuracy !== "unknown" && !v.time) return setError("Enter the birth time or mark it as unknown.");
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
      <div className="space-y-8">
        <fieldset className="space-y-4">
          <legend className="mb-2 font-serif text-xl">Identity</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {!compact && <Field label="Profile label" hint="For your own reference, e.g. “Me” or “Mother”."><Input value={v.label} onChange={(e) => set("label", e.target.value)} /></Field>}
            <Field label="Full legal name *" hint="Every letter is used by numerology; spell it as on your birth certificate."><Input required value={v.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" /></Field>
            <Field label="Preferred / everyday name" hint="Used for display and optional name comparison."><Input value={v.preferredName} onChange={(e) => set("preferredName", e.target.value)} /></Field>
            {!compact && <Field label="Previous name (optional)"><Input value={v.previousName} onChange={(e) => set("previousName", e.target.value)} /></Field>}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 font-serif text-xl">Date & time of birth</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Date of birth *" hint="Gregorian civil date at the birthplace."><Input type="date" required value={v.date} min="1800-01-01" max="2100-12-31" onChange={(e) => set("date", e.target.value)} /></Field>
            <Field label="Birth time accuracy *" hint="Never guessed: unknown time disables time-dependent systems.">
              <Select value={v.timeAccuracy} onChange={(e) => set("timeAccuracy", e.target.value as BirthFormValues["timeAccuracy"])}>
                <option value="exact">Exact (certificate / record)</option>
                <option value="estimated">Estimated</option>
                <option value="unknown">Unknown</option>
              </Select>
            </Field>
            <Field label={`Local clock time${v.timeAccuracy === "unknown" ? "" : " *"}`} hint="As shown on local clocks at the time; converted using historical time-zone rules.">
              <Input type="time" value={v.time} disabled={v.timeAccuracy === "unknown"} onChange={(e) => set("time", e.target.value)} />
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 font-serif text-xl">Place of birth</legend>
          <div className="relative">
            <Field label="Search birthplace" hint="Google Places when configured, otherwise the free Open-Meteo geocoder. Coordinates and their source are saved.">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input className="pl-9" placeholder="e.g. Arjasari, Bandung" value={q} onChange={(e) => setQ(e.target.value)} />
                {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" />}
              </div>
            </Field>
            {sugs.length > 0 && (
              <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-line bg-white shadow-lg">
                {sugs.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => choose(s)} className="flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-sm hover:bg-paper">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                      <span>{s.label}<span className="ml-2 text-[10px] uppercase text-muted">{s.source.replace("_", " ")}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Latitude" hint="Decimal degrees, south negative."><Input inputMode="decimal" value={v.latitude} onChange={(e) => { set("latitude", e.target.value); set("coordinatesSource", "manual"); }} /></Field>
            <Field label="Longitude" hint="Decimal degrees, west negative."><Input inputMode="decimal" value={v.longitude} onChange={(e) => { set("longitude", e.target.value); set("coordinatesSource", "manual"); }} /></Field>
            <Field label="Time zone (IANA) *" hint="Offsets valid on the birth date are applied automatically.">
              <Select value={v.timezone} onChange={(e) => set("timezone", e.target.value)} required>
                <option value="">Select…</option>
                {zones.map((z) => <option key={z} value={z}>{z}</option>)}
              </Select>
            </Field>
          </div>
          {!compact && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Country"><Input value={v.country} onChange={(e) => set("country", e.target.value)} /></Field>
              <Field label="Province / state"><Input value={v.region} onChange={(e) => set("region", e.target.value)} /></Field>
              <Field label="City / district"><Input value={v.city} onChange={(e) => set("city", e.target.value)} /></Field>
            </div>
          )}
          {v.coordinatesSource && <Hint>Coordinate source: {v.coordinatesSource.replace("_", " ")}</Hint>}
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 font-serif text-xl">Method-specific & preferences</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Sex (only where a method requires it)" hint="Used solely by Feng Shui Kua and BaZi/Zi Wei luck direction. Leave blank to disable those parts.">
              <Select value={v.sex} onChange={(e) => set("sex", e.target.value as BirthFormValues["sex"])}>
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </Select>
            </Field>
            <Field label="Report language">
              <Select value={v.preferredLanguage} onChange={(e) => set("preferredLanguage", e.target.value as "en" | "id")}>
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
              </Select>
            </Field>
            <Field label="Report depth">
              <Select value={v.reportDepth} onChange={(e) => set("reportDepth", e.target.value as BirthFormValues["reportDepth"])}>
                <option value="summary">Summary</option>
                <option value="standard">Standard</option>
                <option value="deep">Deep</option>
              </Select>
            </Field>
          </div>
          {!compact && (
            <>
              <div>
                <p className="mb-2 text-sm font-medium text-ink-2">Areas of interest</p>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map(([k, l]) => {
                    const on = v.interests.includes(k);
                    return (
                      <button type="button" key={k} onClick={() => set("interests", on ? v.interests.filter((x) => x !== k) : [...v.interests.filter((x) => (k === "all" ? false : x !== "all")), k])} className={cn("cursor-pointer rounded-full border px-3 py-1 text-xs", on ? "border-gold bg-gold-soft text-trad" : "border-line bg-white text-muted hover:text-ink")}>
                        {l}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name in Arabic script (optional)" hint="Enables Abjad. Latin names are never auto-transliterated."><Input dir="rtl" value={v.arabicName} onChange={(e) => set("arabicName", e.target.value)} /></Field>
                <Field label="Name in Hebrew script (optional)" hint="Enables Gematria with your chosen spelling."><Input dir="rtl" value={v.hebrewName} onChange={(e) => set("hebrewName", e.target.value)} /></Field>
                <Field label="Current residence (optional)"><Input value={v.currentResidence} onChange={(e) => set("currentResidence", e.target.value)} /></Field>
              </div>
            </>
          )}
        </fieldset>

        {error && <p className="rounded-md border border-[#e8c9c9] bg-[#fbf0f0] px-3 py-2 text-sm text-[#8a2f2f]">{error}</p>}
        <Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} {submitLabel}
        </Button>
      </div>

      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Data completeness</p>
          <p className="mt-1 font-serif text-4xl">{score}<span className="text-base text-muted">/100</span></p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-2"><div className="h-full bg-gold transition-all" style={{ width: `${score}%` }} /></div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">Shows how many systems can be calculated. A higher score does not make any interpretation more accurate.</p>
        </div>
        <div className="rounded-xl border border-line bg-paper-2/60 p-5 text-xs leading-relaxed text-ink-2">
          <p className="mb-1 font-medium">Privacy</p>
          Birth data is private by default, protected by row-level security, and can be edited or deleted at any time.
        </div>
      </aside>
    </form>
  );
}
