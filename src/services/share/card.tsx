import { ImageResponse } from "next/og";
import type { CalculationRun } from "@/modules/core/types";
import { cardItems, SHARE_FORMATS, type ShareFormat } from "./items";

const NAVY = "#14213d";
const GOLD = "#c9a95c";
const SOFT = "#efe5cc";
const MUTED = "#9aa3b5";

export interface ShareCardOptions {
  format: ShareFormat;
  name: string;
  /** Birth date/time/place line; only included when the user opts in. */
  birthLine?: string | null;
  siteUrl: string;
}

export function renderShareCard(run: CalculationRun, opts: ShareCardOptions): ImageResponse {
  const f = SHARE_FORMATS[opts.format];
  const items = cardItems(run).slice(0, f.items);
  const landscape = opts.format === "landscape";
  const story = opts.format === "story";
  const cols = landscape ? 3 : 2;
  const L = {
    story: { pad: 80, name: 120, value: 46, label: 22, sub: 24, tilePad: "32px 30px", gap: 26, headTop: 130, gridTop: 80, brand: 30 },
    portrait: { pad: 72, name: 92, value: 40, label: 21, sub: 21, tilePad: "20px 24px", gap: 22, headTop: 48, gridTop: 40, brand: 26 },
    square: { pad: 64, name: 76, value: 36, label: 19, sub: 19, tilePad: "16px 22px", gap: 18, headTop: 32, gridTop: 30, brand: 24 },
    landscape: { pad: 56, name: 64, value: 30, label: 15, sub: 0, tilePad: "14px 18px", gap: 16, headTop: 28, gridTop: 28, brand: 22 },
  }[opts.format];
  const pad = L.pad;
  const nameSize = L.name;
  const valueSize = L.value;
  const tileGap = L.gap;
  const tileW = (f.width - pad * 2 - tileGap * (cols - 1)) / cols;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: `linear-gradient(160deg, ${NAVY} 0%, #1d2d52 60%, #2a2a3f 100%)`, color: "white", padding: pad, position: "relative" }}>
        {/* decorative orbit */}
        <div style={{ position: "absolute", right: -f.width * 0.25, top: -f.width * 0.25, width: f.width * 0.8, height: f.width * 0.8, borderRadius: 9999, border: `2px solid rgba(201,169,92,0.25)`, display: "flex" }} />
        <div style={{ position: "absolute", right: -f.width * 0.12, top: -f.width * 0.12, width: f.width * 0.54, height: f.width * 0.54, borderRadius: 9999, border: `2px solid rgba(201,169,92,0.15)`, display: "flex" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 40, height: 40, borderRadius: 9999, border: `3px solid ${GOLD}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 12, height: 12, borderRadius: 9999, background: GOLD, display: "flex" }} />
          </div>
          <div style={{ fontSize: L.brand, letterSpacing: 6, color: GOLD, display: "flex" }}>BIRTH INTELLIGENCE</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: L.headTop }}>
          <div style={{ fontSize: landscape ? 20 : 26, color: MUTED, letterSpacing: 4, display: "flex" }}>MY BIRTH PROFILE</div>
          <div style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.05, marginTop: 8, display: "flex" }}>{opts.name}</div>
          {opts.birthLine ? <div style={{ fontSize: landscape ? 22 : 30, color: SOFT, marginTop: 12, display: "flex" }}>{opts.birthLine}</div> : null}
          <div style={{ width: 96, height: 4, background: GOLD, marginTop: landscape ? 20 : 32, display: "flex" }} />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: tileGap, marginTop: L.gridTop }}>
          {items.map((it) => (
            <div key={it.systemId} style={{ width: tileW, display: "flex", flexDirection: "column", padding: L.tilePad, borderRadius: 20, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
              <div style={{ fontSize: L.label, color: GOLD, letterSpacing: 2, display: "flex" }}>{it.label.toUpperCase()}</div>
              <div style={{ fontSize: valueSize, fontWeight: 700, marginTop: 6, display: "flex" }}>{it.value}</div>
              {it.sub && !landscape ? <div style={{ fontSize: L.sub, color: MUTED, marginTop: 6, display: "flex" }}>{it.sub}</div> : null}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 6 }}>
          <div style={{ fontSize: landscape ? 16 : 22, color: MUTED, display: "flex" }}>Calculated across {run.results.filter((r) => r.status === "available" || r.status === "partial").length} traditions · symbolic & cultural, not a prediction</div>
          <div style={{ fontSize: landscape ? 20 : 28, color: SOFT, display: "flex" }}>{opts.siteUrl.replace(/^https?:\/\//, "")}</div>
        </div>
      </div>
    ),
    { width: f.width, height: f.height, headers: { "cache-control": "private, no-store" } },
  );
}
