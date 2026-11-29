import type { WesternData } from "@/modules/astrology-western";
import { SIGN_GLYPHS } from "@/modules/core/zodiac";

const PLANET_GLYPH: Record<string, string> = {
  Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "♅", Neptune: "♆", Pluto: "♇", "North Node": "☊",
};
const ASPECT_COLOR: Record<string, string> = { Conjunction: "#c4b5fd", Opposition: "#fb7185", Square: "#fdba74", Trine: "#7dd3fc", Sextile: "#86efac" };
const ELEMENT_FILL = ["rgba(244,114,182,0.16)", "rgba(250,204,21,0.10)", "rgba(125,211,252,0.12)", "rgba(129,140,248,0.16)"]; // fire earth air water

export function WesternWheel({ data, size = 420 }: { data: WesternData; size?: number }) {
  const c = size / 2;
  const R = c - 6;
  const rSign = R - 30;
  const rHouse = rSign - 4;
  const rPlanet = rSign - 34;
  const rInner = rSign - 70;
  const asc = data.angles?.ascendant.longitude ?? 0;
  const pt = (lon: number, r: number) => {
    const t = ((180 + lon - asc) * Math.PI) / 180;
    return [c + r * Math.cos(t), c - r * Math.sin(t)] as const;
  };

  // spread planets that are too close
  const planets = [...data.points].sort((a, b) => a.longitude - b.longitude);
  const placed: { name: string; lon: number; disp: number; retro?: boolean }[] = [];
  for (const p of planets) {
    let disp = p.longitude;
    const prev = placed[placed.length - 1];
    if (prev && disp - prev.disp < 7) disp = prev.disp + 7;
    placed.push({ name: p.name, lon: p.longitude, disp, retro: p.retrograde });
  }

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[460px]" role="img" aria-label="Roda chart kelahiran astrologi Barat">
      <circle cx={c} cy={c} r={R} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.2)" />
      {Array.from({ length: 12 }, (_, i) => {
        const a0 = i * 30, a1 = (i + 1) * 30;
        const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, rSign), [x3, y3] = pt(a0, rSign);
        const [gx, gy] = pt(a0 + 15, (R + rSign) / 2);
        return (
          <g key={i}>
            <path d={`M${x0},${y0} A${R},${R} 0 0 0 ${x1},${y1} L${x2},${y2} A${rSign},${rSign} 0 0 1 ${x3},${y3} Z`} fill={ELEMENT_FILL[i % 4]} stroke="rgba(255,255,255,0.18)" strokeWidth={0.6} />
            <text x={gx} y={gy} textAnchor="middle" dominantBaseline="central" fontSize={15} fill="#e9e5ff" fontFamily="'Segoe UI Symbol','DejaVu Sans','Noto Sans Symbols',serif">{SIGN_GLYPHS[i] + "\uFE0E"}</text>
          </g>
        );
      })}
      <circle cx={c} cy={c} r={rSign} fill="rgba(10,10,35,0.55)" stroke="rgba(255,255,255,0.2)" />
      <circle cx={c} cy={c} r={rInner} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.15)" />
      {data.cusps?.map((cusp, i) => {
        const [x0, y0] = pt(cusp, rInner);
        const [x1, y1] = pt(cusp, rHouse);
        const next = data.cusps![(i + 1) % 12];
        const mid = cusp + (((next - cusp + 360) % 360) / 2);
        const [lx, ly] = pt(mid, rInner + 10);
        const angle = i === 0 || i === 3 || i === 6 || i === 9;
        return (
          <g key={i}>
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={angle ? "#c4b5fd" : "rgba(255,255,255,0.15)"} strokeWidth={angle ? 1.4 : 0.7} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central" fontSize={8} fill="#9295b2">{i + 1}</text>
          </g>
        );
      })}
      {data.aspects
        .filter((a) => a.a !== "Ascendant" && a.b !== "Ascendant" && a.a !== "Midheaven" && a.b !== "Midheaven" && a.type !== "Conjunction")
        .map((a, i) => {
          const pa = data.points.find((p) => p.name === a.a);
          const pb = data.points.find((p) => p.name === a.b);
          if (!pa || !pb) return null;
          const [x0, y0] = pt(pa.longitude, rInner - 2);
          const [x1, y1] = pt(pb.longitude, rInner - 2);
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={ASPECT_COLOR[a.type]} strokeOpacity={Math.max(0.25, 1 - a.orb / 8)} strokeWidth={0.9} />;
        })}
      {placed.map((p) => {
        const [x, y] = pt(p.disp, rPlanet);
        const [tx, ty] = pt(p.lon, rSign);
        const [ux, uy] = pt(p.lon, rSign - 6);
        return (
          <g key={p.name}>
            <line x1={tx} y1={ty} x2={ux} y2={uy} stroke="#c4b5fd" strokeWidth={1} />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={15} fill={p.name === "Sun" || p.name === "Moon" ? "#fcd34d" : "#f5f5fb"}>
              {(PLANET_GLYPH[p.name] ?? "•") + "\uFE0E"}
            </text>
            {p.retro && p.name !== "North Node" && (
              <text x={x + 8} y={y + 7} fontSize={7} fill="#fda4af">℞</text>
            )}
          </g>
        );
      })}
      {data.angles && (
        <>
          {(() => {
            const [x, y] = pt(data.angles.ascendant.longitude + 4, rInner - 14);
            return <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={9} fontWeight={600} fill="#f0abfc">ASC</text>;
          })()}
          {(() => {
            const [x, y] = pt(data.angles.midheaven.longitude + 4, rInner - 14);
            return <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={9} fontWeight={600} fill="#f0abfc">MC</text>;
          })()}
        </>
      )}
    </svg>
  );
}
