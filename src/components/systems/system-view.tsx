import type { SystemResult } from "@/modules/core/types";
import { getSystem } from "@/modules/registry";
type Lang = "id" | "en";
const tt = (lang: Lang) => (id: string, en: string) => (lang === "en" ? en : id);
import type { WesternData } from "@/modules/astrology-western";
import type { JyotishData } from "@/modules/jyotish";
import type { BaziData } from "@/modules/bazi";
import type { ZiWeiData } from "@/modules/zi-wei-dou-shu";
import type { KuaData } from "@/modules/feng-shui-kua";
import type { NineStarData } from "@/modules/nine-star-ki";
import type { HumanDesignData } from "@/modules/human-design";
import type { NumerologyData } from "@/modules/numerology";
import type { PrimbonData } from "@/modules/primbon";
import type { MayanData } from "@/modules/mayan-calendar";
import type { TarotData } from "@/modules/tarot";
import type { ChineseZodiacData } from "@/modules/chinese-calendar/zodiac-system";
import type { NameAnalysisData } from "@/modules/name-analysis";
import { STAR_NAMES } from "@/modules/nine-star-ki";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { KeyValue, Notice } from "@/components/ui/misc";
import { WesternWheel } from "@/components/charts/western-wheel";
import { BaziPillars, SouthIndianChart, ZiWeiGrid, elementClass } from "@/components/charts/grids";
import { BodyGraph, KuaCompass, LoShuGrid, MoonPhaseIcon, TarotCard } from "@/components/charts/symbols";
import { ElementsRadar, SimpleBars } from "@/components/charts/recharts";
import { cn } from "@/lib/ui/cn";
import { aL, eL, pL } from "@/modules/core/i18n";
import { AlertTriangle, BookOpen, Calculator, Clock } from "lucide-react";

const Table = ({ head, rows, className }: { head: string[]; rows: (React.ReactNode)[][]; className?: string }) => (
  <div className={cn("overflow-x-auto rounded-lg border border-line glass", className)}>
    <table className="w-full text-left text-sm">
      <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted">
        <tr>{head.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-line/70">{r.map((c, j) => <td key={j} className="px-3 py-2 align-top">{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);

export function MethodologyPanel({ systemId, lang = "id" }: { systemId: string; lang?: Lang }) {
  const def = getSystem(systemId);
  const t = tt(lang);
  if (!def) return null;
  const m = def.methodology;
  return (
    <details className="group rounded-lg border border-line bg-white/[0.03] px-4 py-3 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-ink-2">
        <BookOpen className="h-4 w-4 text-violet-300" /> {t("Metodologi, konvensi & referensi", "Methodology, conventions & references")} {lang === "id" && <span className="text-[11px] text-muted">(teks teknis berbahasa Inggris)</span>}
        <span className="ml-auto text-xs text-muted">v{def.version}</span>
      </summary>
      <div className="mt-3 space-y-3 text-ink-2">
        <p>{m.summary}</p>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted">{t("Konvensi", "Conventions")}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">{m.conventions.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted">{t("Rumus", "Formula")}</p>
          <ul className="mt-1 space-y-1 font-mono text-xs">{m.formula.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted">{t("Referensi", "References")}</p>
          <ul className="mt-1 space-y-1">
            {m.references.map((r) => (
              <li key={r.title} className="flex flex-wrap items-center gap-2">
                {r.url ? <a className="text-calc underline-offset-2 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> : <span>{r.title}</span>}
                <Badge className={r.verification === "documented" ? "border-emerald-400/30 text-emerald-300" : "border-amber-400/30 text-amber-300"}>{r.verification === "documented" ? t("terdokumentasi", "documented") : t("menunggu verifikasi", "pending verification")}</Badge>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted">{t("Batasan", "Limitations")}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">{m.limitations.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </div>
    </details>
  );
}

function Body({ r, lang }: { r: SystemResult; lang: Lang }) {
  const d = r.data as unknown;
  const en = lang === "en";
  const t = tt(lang);
  const pId = (x: string) => pL(en, x), eId = (x: string) => eL(en, x), aId = (x: string) => aL(en, x);
  switch (r.systemId) {
    case "western": {
      const w = d as WesternData;
      return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_1fr]">
          <div className="flex justify-center"><WesternWheel data={w} /></div>
          <div className="space-y-4">
            <Table
              head={[t("Titik", "Point"), t("Posisi", "Position"), t("Rumah", "House"), ""]}
              rows={[...w.points, ...(w.angles ? [w.angles.ascendant, w.angles.midheaven] : [])].map((p) => [
                <span key="n" className="font-medium">{pId(p.name)}</span>,
                p.formatted,
                p.house ?? "—",
                p.retrograde && p.name !== "North Node" ? <Badge key="r" className="border-rose-400/30 text-rose-300">Rx</Badge> : "",
              ])}
            />
            <p className="text-xs text-muted">{t("Sistem rumah", "House system")}: {w.houseSystem ?? t("tidak dihitung", "not calculated")} · {t("Penguasa chart", "Chart ruler")}: {w.chartRuler ? `${pId(w.chartRuler.traditional)}${w.chartRuler.modern ? ` (modern: ${pId(w.chartRuler.modern)})` : ""}` : "—"} · {t("Kemiringan ekliptika", "Obliquity")} {w.obliquity.toFixed(4)}°</p>
            <Table head={[t("Aspek", "Aspect"), "Orb"]} rows={w.aspects.slice(0, 14).map((a) => [`${pId(a.a)} ${a.type.toLowerCase()} ${pId(a.b)}`, `${a.orb}°`])} />
          </div>
        </div>
      );
    }
    case "jyotish": {
      const j = d as JyotishData;
      return (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <SouthIndianChart data={j} />
            <SouthIndianChart data={j} title="Navamsa (D9)" useNavamsa />
          </div>
          <Table head={["Graha", "Sidereal", "Nakshatra", "Pada", "Bhava", "D9"]} rows={[...(j.lagna ? [j.lagna] : []), ...j.grahas].map((g) => [<span key="n" className="font-medium">{g.name}{g.retrograde && !["Rahu", "Ketu"].includes(g.name) ? " ℞" : ""}</span>, g.formatted, g.nakshatra, g.pada, g.house ?? "—", g.navamsa])} />
          <div>
            <p className="mb-2 text-sm font-medium">Mahadasha Vimshottari</p>
            <div className="flex overflow-hidden rounded-lg border border-line">
              {j.dasha.mahadashas.map((m, i) => (
                <div key={m.lord} className={cn("min-w-0 flex-1 border-r border-line px-2 py-2 text-center text-[11px] last:border-r-0", i % 2 ? "bg-white/[0.04]" : "bg-white/[0.02]", j.dasha.current?.maha === m.lord && "bg-violet-500/25")} style={{ flexGrow: Number(m.end.slice(0, 4)) - Number(m.start.slice(0, 4)) }}>
                  <div className="font-semibold text-ink">{m.lord}</div>
                  <div className="truncate text-muted">{m.start.slice(0, 4)}–{m.end.slice(0, 4)}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{t("Sisa saat lahir", "Balance at birth")}: {j.dasha.balanceYears.toFixed(2)} {t("tahun periode", "years of the period of")} {j.moonNakshatra.lord}. Ayanamsa {j.ayanamsa.name} {j.ayanamsa.formatted}.</p>
          </div>
        </div>
      );
    }
    case "bazi": {
      const b = d as BaziData;
      return (
        <div className="space-y-6">
          <BaziPillars data={b} lang={lang} />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-line glass p-3">
              <p className="mb-1 text-sm font-medium">{t("Sebaran Lima Unsur", "Five Elements distribution")}</p>
              <ElementsRadar visible={b.elementsVisible} weighted={b.elementsWithHidden} />
            </div>
            <div className="space-y-3">
              <Table head={[t("Interaksi", "Interaction"), t("Antara", "Between"), "Detail"]} rows={b.interactions.length ? b.interactions.map((i) => [i.kind, i.between, i.detail]) : [[t("Tidak ada", "None"), "", ""]]} />
              <Notice>{t("Yong Shen (unsur pembantu) sengaja tidak ditetapkan — butuh analisis kekuatan lengkap.", "Yong Shen (useful element) is deliberately not determined — it requires a full strength analysis.")}</Notice>
            </div>
          </div>
          {b.luckPillars ? (
            <div>
              <p className="mb-2 text-sm font-medium">{t("Pilar Keberuntungan", "Luck Pillars")} (大运) — {b.luckDirection === "forward" ? t("maju", "forward") : t("mundur", "backward")}, {t("mulai usia", "starting age")} {b.luckStart?.years} {t("th", "y")} {b.luckStart?.months} {t("bln", "m")}</p>
              <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
                {b.luckPillars.map((l) => (
                  <div key={l.startAge} className="rounded-lg border border-line glass p-2 text-center">
                    <div className="font-semibold text-2xl">{l.hanzi}</div>
                    <div className="text-[11px] text-ink-2">{l.pillar}</div>
                    <div className="text-[10px] text-muted">{t("usia", "age")} {l.startAge} · {l.startYear}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">{t("Awal dihitung dari", "Start counted from")} {b.luckStart?.fromJie}, {b.luckStart?.daysToJie} {t("hari", "days")} ÷ 3.</p>
            </div>
          ) : null}
          <KeyValue items={[[t("Pilar tahunan ", "Annual pillar ") + b.annual.year, `${b.annual.pillar} ${b.annual.hanzi}`], [t("Hubungan dengan Day Master", "Relation to Day Master"), b.annual.tenGod], [t("Pergantian hari", "Day boundary"), b.conventions.dayBoundary === "midnight" ? t("tengah malam", "midnight") : t("pukul 23.00", "23:00")], [t("Dasar waktu", "Time basis"), b.conventions.correctedLocalTime ?? (b.conventions.solarTime === "clock" ? t("jam sipil", "civil clock") : t("waktu matahari sejati", "true solar time"))]]} />
        </div>
      );
    }
    case "zi-wei": {
      const z = d as ZiWeiData;
      return (
        <div className="space-y-4">
          <ZiWeiGrid data={z} lang={lang} />
          <p className="text-xs text-muted">{t("Empat Transformasi (batang tahun)", "Four Transformations (year stem)")}: {z.transformations.map((x) => `${x.star} ${x.type.split(" ")[1] ?? x.type}`).join(" · ")}</p>
        </div>
      );
    }
    case "kua": {
      const k = d as KuaData;
      return (
        <div className="grid items-center gap-6 md:grid-cols-[280px_1fr]">
          <KuaCompass data={k} />
          <div className="space-y-3">
            <KeyValue items={[["Kua", k.kua], ["Trigram", k.trigram], [t("Unsur", "Element"), eId(k.element)], [t("Kelompok", "Group"), k.group.startsWith("East") ? t("Timur", "East") : t("Barat", "West")], [t("Tahun matahari", "Solar year"), k.solarYear]]} />
            <Table head={[t("Menguntungkan", "Favourable"), t("Arah", "Direction")]} rows={k.favorable.map((f) => [f.name, f.direction])} />
            <Table head={[t("Kurang menguntungkan", "Unfavourable"), t("Arah", "Direction")]} rows={k.unfavorable.map((f) => [f.name, f.direction])} />
          </div>
        </div>
      );
    }
    case "nine-star-ki": {
      const n = d as NineStarData;
      return (
        <div className="grid gap-6 md:grid-cols-[240px_1fr]">
          <div className="space-y-2">
            <LoShuGrid highlight={[n.mainStar, n.characterStar]} center={n.mainStar} />
            <p className="text-xs text-muted">{t("Chart kelahiran dengan bintang utama di tengah (urutan flying star).", "Natal chart with the main star in the centre (flying-star order).")}</p>
          </div>
          <div className="space-y-3">
            <KeyValue items={[[t("Bintang utama", "Main star"), STAR_NAMES[n.mainStar].name], [t("Bintang karakter", "Character star"), STAR_NAMES[n.characterStar].name], [t("Bintang energi", "Energy star"), t("belum dihitung", "not calculated")], [`${t("Bintang tahun", "Year star")} ${n.annual.year}`, n.annual.name]]} />
            <SimpleBars data={n.monthly.map((m) => ({ month: (en ? ["Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan"] : ["Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des", "Jan"])[m.monthIndex], star: m.star }))} xKey="month" yKey="star" height={170} color="#c4b5fd" />
            <p className="text-xs text-muted">{t("Bintang bulanan", "Monthly stars")} {n.annual.year} ({t("bulan matahari mulai ±4 Feb", "solar months start ~4 Feb")}).</p>
          </div>
        </div>
      );
    }
    case "human-design": {
      const h = d as HumanDesignData;
      return (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <BodyGraph data={h} />
          <div className="space-y-3">
            <Notice tone="warn" title={t("Eksperimental", "Experimental")}>{t("Belum divalidasi terhadap program BodyGraph referensi; memakai mean lunar node.", "Not yet validated against reference BodyGraph software; uses the mean lunar node.")}</Notice>
            <KeyValue items={[[t("Tipe", "Type"), h.type], [t("Strategi", "Strategy"), h.strategy], [t("Otoritas", "Authority"), h.authority], [t("Profil", "Profile"), h.profile], [t("Definisi", "Definition"), h.definition], ["Cross", `${h.incarnationCross.angle} ${h.incarnationCross.gates}`]]} />
            <p className="text-xs text-muted">Channel: {h.channels.join(", ") || t("tidak ada", "none")} · {t("Tanggal desain", "Design date")} {h.designDateUTC.slice(0, 16).replace("T", " ")} UTC</p>
            <Table head={[t("Benda langit", "Body"), "Personality", "Design"]} rows={h.personality.map((p, i) => [pId(p.body), `${p.gate}.${p.line}`, `${h.design[i].gate}.${h.design[i].line}`])} />
          </div>
        </div>
      );
    }
    case "numerology": {
      const n = d as NumerologyData;
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(n.pythagorean).map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line glass p-3 text-center">
                <div className="text-[11px] uppercase tracking-wide text-muted">{k}</div>
                <div className={cn("font-semibold text-4xl", [11, 22, 33].includes(v.value) ? "text-violet-300" : "text-ink")}>{v.value}</div>
                <div className="truncate text-[10px] text-muted" title={v.steps}>{v.compound !== v.value ? `${v.compound}/${v.value}` : " "}</div>
              </div>
            ))}
          </div>
          <KeyValue items={[[t("Angka nama (Kasdim)", "Name number (Chaldean)"), `${n.chaldean.expression.compound}/${n.chaldean.expression.value}`], [`${t("Tahun Pribadi", "Personal Year")} ${n.cycles.year}`, n.cycles.personalYear], [t("Huruf Y dihitung sebagai", "Letter Y treated as"), n.yTreatment === "vowel" ? t("vokal", "vowel") : t("konsonan", "consonant")]]} />
          <SimpleBars data={n.cycles.personalMonths.map((m) => ({ month: m.month, value: m.value }))} xKey="month" yKey="value" height={160} />
        </div>
      );
    }
    case "primbon": {
      const p = d as PrimbonData;
      return (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-violet-400/40 bg-violet-500/10 p-5 text-center md:col-span-1">
            <div className="text-[11px] uppercase tracking-[0.2em] text-violet-200">Weton</div>
            <div className="mt-1 font-semibold text-3xl">{p.weton}</div>
            <div className="mt-2 text-sm text-ink-2">Neptu {p.saptawara.neptu} + {p.pasaran.neptu} = <b>{p.neptu}</b></div>
          </div>
          <div className="md:col-span-2">
            <KeyValue items={[["Saptawara", `${p.saptawara.name} (${p.saptawara.neptu})`], ["Pancawara / pasaran", `${p.pasaran.name} (${p.pasaran.neptu})`], ["Wuku", `${p.wuku.name} (${p.wuku.index}/30)`], [t("Pergantian hari", "Day boundary"), t("tengah malam (sipil)", "civil midnight")], [t("Tanggal yang dipakai", "Date used"), p.civilDateUsed]]} />
          </div>
        </div>
      );
    }
    case "mayan": {
      const m = d as MayanData;
      return <KeyValue items={[["Long Count", m.longCount], ["Tzolk'in", `${m.tzolkin.number} ${m.tzolkin.sign}`], ["Haab'", `${m.haab.day} ${m.haab.month}`], [t("Konstanta korelasi", "Correlation constant"), m.correlation], [t("Hari sejak penciptaan", "Days since creation"), m.days.toLocaleString(en ? "en-US" : "id-ID")]]} />;
    }
    case "tarot": {
      const tr = d as TarotData;
      return <div className="flex flex-wrap gap-4">{tr.cards.map((c) => <TarotCard key={c.number} number={c.number} name={c.name} />)}</div>;
    }
    case "moon-phase": {
      const m = d as { angle: number; phase: string; illumination: number };
      return (
        <div className="flex items-center gap-5">
          <MoonPhaseIcon angle={m.angle} size={80} />
          <KeyValue className="flex-1" items={[[t("Fase", "Phase"), m.phase], [t("Sudut Matahari–Bulan", "Sun–Moon angle"), `${m.angle.toFixed(1)}°`], [t("Iluminasi", "Illumination"), `${Math.round(m.illumination * 100)}%`]]} />
        </div>
      );
    }
    case "chinese-zodiac": {
      const z = d as ChineseZodiacData;
      return (
        <div className="grid gap-4 md:grid-cols-2">
          <div className={cn("rounded-xl border p-5", elementClass(z.lunarNewYearConvention.element))}>
            <div className="text-[11px] uppercase tracking-[0.2em] opacity-70">{t("Konvensi Imlek", "Lunar New Year convention")}</div>
            <div className="mt-1 font-semibold text-3xl">{en ? `${z.lunarNewYearConvention.element} ${z.lunarNewYearConvention.animal}` : `Shio ${aId(z.lunarNewYearConvention.animal)} ${eId(z.lunarNewYearConvention.element)}`}</div>
            <div className="text-sm opacity-80">{t("Imlek", "Lunar New Year")} {z.lunarNewYearConvention.newYearDay}</div>
          </div>
          <div className="rounded-xl border border-line glass p-5">
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted">{t("Konvensi Li Chun (matahari)", "Li Chun convention (solar)")}</div>
            <div className="mt-1 font-semibold text-3xl">{en ? `${z.liChunConvention.element} ${z.liChunConvention.animal}` : `Shio ${aId(z.liChunConvention.animal)} ${eId(z.liChunConvention.element)}`}</div>
            <div className="text-sm text-muted">{t("Tanggal Imlek: bulan", "Lunar date: month")} {z.lunarDate.month}{z.lunarDate.leap ? t(" (kabisat)", " (leap)") : ""}, {t("hari", "day")} {z.lunarDate.day}</div>
          </div>
        </div>
      );
    }
    case "name-analysis": {
      const n = d as NameAnalysisData;
      return <KeyValue items={[...(n.abjad ? [["Abjad " + n.abjad.input, n.abjad.total] as [string, React.ReactNode]] : []), ...(n.gematria ? [["Gematria " + n.gematria.input, n.gematria.total] as [string, React.ReactNode]] : [])]} />;
    }
  }
  return <KeyValue items={Object.entries(r.highlights)} />;
}

export function SystemView({ r, compact = false, lang = "id" }: { r: SystemResult; compact?: boolean; lang?: Lang }) {
  const t = tt(lang);
  const usable = (r.status === "available" || r.status === "partial") && r.data != null;
  return (
    <section id={r.systemId} className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-semibold">{r.name}</h2>
        <StatusBadge status={r.status} />
        {r.timeSensitive && <Badge className="border-amber-400/30 text-amber-300"><Clock className="h-3 w-3" /> {t("sensitif waktu", "time-sensitive")}</Badge>}
        <span className="ml-auto text-xs text-muted">{r.family} · v{r.version}</span>
      </div>
      <p className="text-sm text-ink-2">{r.summary}</p>
      {usable ? <Body r={r} lang={lang} /> : r.missing && r.missing.length > 0 ? <Notice title={t("Perlu data tambahan", "Requires more data")}>{r.missing.join(", ")}</Notice> : null}
      {!compact && r.arithmetic?.length ? (
        <details className="rounded-lg border border-line glass px-4 py-3 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-ink-2"><Calculator className="h-4 w-4 text-violet-300" /> {t("Tampilkan perhitungan", "Show calculation")}</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 font-mono text-xs text-ink-2">{r.arithmetic.map((a) => <li key={a}>{a}</li>)}</ol>
        </details>
      ) : null}
      {r.warnings.length > 0 && (
        <ul className="space-y-1 text-xs text-amber-300">
          {r.warnings.map((w) => (
            <li key={w} className="flex gap-2"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{w}</li>
          ))}
        </ul>
      )}
      {!compact && r.missing && r.missing.length > 0 && usable && <p className="text-xs text-muted">{t("Belum dihitung", "Not calculated")}: {r.missing.join(", ")}</p>}
      {!compact && <MethodologyPanel systemId={r.systemId} lang={lang} />}
    </section>
  );
}
