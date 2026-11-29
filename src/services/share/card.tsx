import { ImageResponse } from "next/og";
import type { CalculationRun } from "@/modules/core/types";
import { SHARE_FORMATS, shareCardData, type ShareFormat } from "./items";

export interface ShareCardOptions {
  format: ShareFormat;
  nickname?: string | null;
  siteUrl: string;
  lang?: "id" | "en";
}

const BAR = ["#f0abfc", "#c4b5fd", "#a5b4fc", "#93c5fd", "#7dd3fc", "#f9a8d4"];
const STAR_PATH = "M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0 Z";

function Star({ size, opacity = 1, style }: { size: number; opacity?: number; style?: Record<string, string | number> }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity, ...style }}>
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#c4b5fd" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </linearGradient>
      </defs>
      <path d={STAR_PATH} fill="url(#g)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.2" />
    </svg>
  );
}

export function renderShareCard(run: CalculationRun, opts: ShareCardOptions): ImageResponse {
  const f = SHARE_FORMATS[opts.format];
  const lang = opts.lang ?? run.options.lang ?? "id";
  const en = lang === "en";
  const d = shareCardData(run, opts.nickname, lang);
  const story = opts.format === "story";
  const square = opts.format === "square";
  const k = story ? 1.04 : square ? 0.78 : 0.86;
  const px = (n: number) => Math.round(n * k);
  const traits = square ? d.traits.slice(0, 4) : d.traits;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", position: "relative", background: "#07071a", color: "white", padding: px(80) }}>
        {/* aurora glows */}
        <div style={{ position: "absolute", left: -260, top: -220, width: 900, height: 900, borderRadius: 9999, background: "radial-gradient(circle, rgba(139,92,246,0.55) 0%, rgba(139,92,246,0) 65%)", display: "flex" }} />
        <div style={{ position: "absolute", right: -320, top: f.height * 0.3, width: 900, height: 900, borderRadius: 9999, background: "radial-gradient(circle, rgba(14,165,233,0.4) 0%, rgba(14,165,233,0) 65%)", display: "flex" }} />
        <div style={{ position: "absolute", left: -200, bottom: -300, width: 900, height: 900, borderRadius: 9999, background: "radial-gradient(circle, rgba(236,72,153,0.45) 0%, rgba(236,72,153,0) 65%)", display: "flex" }} />

        {/* brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: px(52), height: px(52), borderRadius: px(16), background: "linear-gradient(135deg, #f0abfc, #8b5cf6, #38bdf8)", display: "flex", alignItems: "center", justifyContent: "center" }}><Star size={px(30)} /></div>
          <div style={{ fontSize: px(30), fontWeight: 600, display: "flex" }}>Birth Intelligence</div>
        </div>

        {story && <Star size={260} opacity={0.95} style={{ position: "absolute", right: 70, top: 150 }} />}
        {story && <Star size={110} opacity={0.8} style={{ position: "absolute", right: 300, top: 120 }} />}
        {story && <Star size={70} opacity={0.6} style={{ position: "absolute", right: 120, top: 430 }} />}
        {/* glass card */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: px(story ? 250 : 50), padding: px(56), borderRadius: px(56), border: "2px solid rgba(255,255,255,0.22)", background: "linear-gradient(145deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 55%, rgba(255,255,255,0.09) 100%)", boxShadow: "0 40px 80px rgba(0,0,0,0.45)" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", padding: `${px(10)}px ${px(22)}px`, borderRadius: 9999, background: "rgba(196,181,253,0.18)", border: "1px solid rgba(196,181,253,0.5)", color: "#ddd6fe", fontSize: px(24), letterSpacing: 3 }}>{d.title.toUpperCase()}</div>
          </div>
          <div style={{ fontSize: px(84), fontWeight: 700, lineHeight: 1.05, marginTop: px(32), display: "flex", color: "#f5f3ff" }}>{d.archetype}</div>
          <div style={{ height: px(8), width: px(220), marginTop: px(28), borderRadius: 9999, background: "linear-gradient(90deg, #f0abfc, #a78bfa, #7dd3fc)", display: "flex" }} />
          <div style={{ fontSize: px(32), color: "#c9cadf", marginTop: px(26), display: "flex" }}>{d.tagline}</div>

          {/* trait bars */}
          <div style={{ display: "flex", flexDirection: "column", gap: px(22), marginTop: px(48) }}>
            {traits.map((t, i) => (
              <div key={t.label} style={{ display: "flex", alignItems: "center", gap: px(24) }}>
                <div style={{ width: px(210), fontSize: px(28), color: "#e4e4f2", display: "flex" }}>{t.label}</div>
                <div style={{ flex: 1, height: px(22), borderRadius: 9999, background: "rgba(255,255,255,0.1)", display: "flex" }}>
                  <div style={{ width: `${Math.max(8, t.score)}%`, height: "100%", borderRadius: 9999, background: `linear-gradient(90deg, ${BAR[i % BAR.length]}, rgba(255,255,255,0.85))`, display: "flex" }} />
                </div>
              </div>
            ))}
          </div>

          {/* keywords */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: px(14), marginTop: px(48) }}>
            {d.keywords.map((w) => (
              <div key={w} style={{ display: "flex", padding: `${px(12)}px ${px(26)}px`, borderRadius: 9999, background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", fontSize: px(28) }}>#{w}</div>
            ))}
          </div>
          {!square && (
            <div style={{ display: "flex", flexDirection: "column", gap: px(12), marginTop: px(40) }}>
              {(story ? d.strengths : d.strengths.slice(0, 1)).map((t) => (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: px(14), fontSize: px(27), color: "#d6d7ea" }}>
                  <Star size={px(22)} /> {t}
                </div>
              ))}
            </div>
          )}
          {story && d.elements && <div style={{ fontSize: px(25), color: "#a5a8c7", marginTop: px(22), display: "flex" }}>{d.elements}</div>}
        </div>

        {/* footer */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: px(8) }}>
          <div style={{ fontSize: px(30), fontWeight: 600, display: "flex" }}>{en ? "Discover yours" : "Temukan karaktermu"} → {opts.siteUrl.replace(/^https?:\/\//, "")}</div>
          <div style={{ fontSize: px(22), color: "#9295b2", display: "flex" }}>{en ? `Symbolic synthesis of ${d.systemsCount} traditions · not a prediction · no personal data` : `Sintesis simbolis dari ${d.systemsCount} tradisi · bukan ramalan · tanpa data pribadi`}</div>
        </div>
      </div>
    ),
    { width: f.width, height: f.height, headers: { "cache-control": "private, no-store" } },
  );
}
