import { cn } from "@/lib/ui/cn";
import type { KuaData } from "@/modules/feng-shui-kua";
import type { HumanDesignData } from "@/modules/human-design";
import { CENTERS, CHANNELS, centerOfGate } from "@/modules/human-design";

const DIR_ANGLE: Record<string, number> = { N: 90, NE: 45, E: 0, SE: -45, S: -90, SW: -135, W: 180, NW: 135 };

export function KuaCompass({ data, size = 260 }: { data: KuaData; size?: number }) {
  const c = size / 2;
  const r = c - 8;
  const good = new Map(data.favorable.map((f) => [f.direction, f.name.split(" (")[0]]));
  const bad = new Map(data.unfavorable.map((f) => [f.direction, f.name.split(" (")[0]]));
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[280px]" role="img" aria-label="Kompas arah Kua">
      {Object.entries(DIR_ANGLE).map(([d, a]) => {
        const a0 = ((a - 22.5) * Math.PI) / 180, a1 = ((a + 22.5) * Math.PI) / 180;
        const p = (ang: number, rr: number) => [c + rr * Math.cos(ang), c - rr * Math.sin(ang)];
        const [x0, y0] = p(a0, r), [x1, y1] = p(a1, r);
        const isGood = good.has(d);
        const [lx, ly] = p((a * Math.PI) / 180, r * 0.66);
        const [nx, ny] = p((a * Math.PI) / 180, r * 0.88);
        return (
          <g key={d}>
            <path d={`M${c},${c} L${x0},${y0} A${r},${r} 0 0 0 ${x1},${y1} Z`} fill={isGood ? "rgba(52,211,153,0.18)" : "rgba(251,113,133,0.16)"} stroke="rgba(7,7,26,0.9)" strokeWidth={2} />
            <text x={nx} y={ny} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700} fill="#f5f5fb">{d}</text>
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central" fontSize={8.5} fill={isGood ? "#a7f3d0" : "#fecdd3"}>{good.get(d) ?? bad.get(d)}</text>
          </g>
        );
      })}
      <circle cx={c} cy={c} r={r * 0.3} fill="url(#kuaG)" />
      <defs><linearGradient id="kuaG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#a78bfa" /><stop offset="100%" stopColor="#38bdf8" /></linearGradient></defs>
      <text x={c} y={c - 6} textAnchor="middle" fontSize={22} fill="#fff" fontFamily="serif">{data.kua}</text>
      <text x={c} y={c + 13} textAnchor="middle" fontSize={8} fill="#efe5cc">{data.trigram}</text>
    </svg>
  );
}

const LO_SHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
export function LoShuGrid({ highlight = [], center }: { highlight?: number[]; center?: number }) {
  // When a center star is given, render the "flying" chart: each palace = standard + (center − 5)
  const shift = center ? center - 5 : 0;
  return (
    <div className="grid w-full max-w-[220px] grid-cols-3 overflow-hidden rounded-lg border border-white/15 glass">
      {LO_SHU.flat().map((n, i) => {
        const v = ((n - 1 + shift + 9) % 9) + 1;
        return (
          <div key={i} className={cn("flex aspect-square items-center justify-center border border-white/10 text-2xl font-medium", highlight.includes(v) ? "bg-violet-500/25 text-violet-100" : "text-ink-2")}>{v}</div>
        );
      })}
    </div>
  );
}

const CENTER_POS: Record<string, [number, number, "tri-up" | "tri-down" | "square" | "diamond" | "tri-left" | "tri-right"]> = {
  Head: [150, 40, "tri-up"],
  Ajna: [150, 105, "tri-down"],
  Throat: [150, 175, "square"],
  G: [150, 250, "diamond"],
  Heart: [210, 285, "tri-up"],
  Sacral: [150, 345, "square"],
  Spleen: [60, 335, "tri-right"],
  "Solar Plexus": [240, 335, "tri-left"],
  Root: [150, 420, "square"],
};

export function BodyGraph({ data }: { data: HumanDesignData }) {
  const defined = new Set(data.definedCenters);
  const gates = new Set(data.definedGates);
  const shape = (name: string) => {
    const [x, y, kind] = CENTER_POS[name];
    const s = 30;
    const fill = defined.has(name) ? "#a78bfa" : "rgba(255,255,255,0.06)";
    const props = { fill, stroke: "rgba(255,255,255,0.6)", strokeWidth: 1.2 };
    switch (kind) {
      case "tri-up": return <polygon points={`${x},${y - s} ${x - s},${y + s * 0.7} ${x + s},${y + s * 0.7}`} {...props} />;
      case "tri-down": return <polygon points={`${x - s},${y - s * 0.7} ${x + s},${y - s * 0.7} ${x},${y + s}`} {...props} />;
      case "tri-left": return <polygon points={`${x + s * 0.7},${y - s} ${x + s * 0.7},${y + s} ${x - s},${y}`} {...props} />;
      case "tri-right": return <polygon points={`${x - s * 0.7},${y - s} ${x - s * 0.7},${y + s} ${x + s},${y}`} {...props} />;
      case "diamond": return <polygon points={`${x},${y - s} ${x + s},${y} ${x},${y + s} ${x - s},${y}`} {...props} />;
      default: return <rect x={x - s * 0.85} y={y - s * 0.85} width={s * 1.7} height={s * 1.7} rx={5} {...props} />;
    }
  };
  return (
    <svg viewBox="0 0 300 470" className="h-auto w-full max-w-[280px]" role="img" aria-label="BodyGraph Human Design (sederhana)">
      {CHANNELS.map(([a, b]) => {
        const ca = CENTER_POS[centerOfGate(a)], cb = CENTER_POS[centerOfGate(b)];
        const full = gates.has(a) && gates.has(b);
        const half = gates.has(a) || gates.has(b);
        return <line key={`${a}-${b}`} x1={ca[0]} y1={ca[1]} x2={cb[0]} y2={cb[1]} stroke={full ? "#f0abfc" : half ? "rgba(240,171,252,0.35)" : "rgba(255,255,255,0.1)"} strokeWidth={full ? 4 : 2.5} strokeLinecap="round" />;
      })}
      {Object.keys(CENTERS).map((n) => (
        <g key={n}>
          {shape(n)}
          <text x={CENTER_POS[n][0]} y={CENTER_POS[n][1] + 3} textAnchor="middle" fontSize={8} fill={defined.has(n) ? "#fff" : "#9295b2"}>{n === "Solar Plexus" ? "SP" : n}</text>
        </g>
      ))}
    </svg>
  );
}

export function MoonPhaseIcon({ angle, size = 64 }: { angle: number; size?: number }) {
  const r = size / 2 - 2;
  const c = size / 2;
  const k = Math.cos((angle * Math.PI) / 180); // 1 new, -1 full
  const waxing = angle < 180;
  const rx = Math.abs(k) * r;
  // lit part
  const sweepOuter = waxing ? 1 : 0;
  const sweepInner = k > 0 ? (waxing ? 0 : 1) : waxing ? 1 : 0;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden>
      <circle cx={c} cy={c} r={r} fill="#1e1b4b" />
      <path d={`M${c},${c - r} A${r},${r} 0 0 ${sweepOuter} ${c},${c + r} A${rx},${r} 0 0 ${sweepInner} ${c},${c - r}`} fill="#ede9fe" />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#a78bfa" strokeWidth={1} />
    </svg>
  );
}

export function TarotCard({ number, name }: { number: number; name: string }) {
  const roman = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"][number];
  return (
    <div className="flex aspect-[2/3] w-32 flex-col items-center justify-between rounded-xl border-2 border-violet-300/60 bg-gradient-to-b from-indigo-900/80 to-violet-900/60 p-3 ring-iridescent text-center text-white shadow-md">
      <span className="text-lg font-semibold text-violet-200">{roman}</span>
      <svg viewBox="0 0 40 40" className="h-12 w-12 text-violet-300" aria-hidden>
        <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" />
        <path d="M20 6 L23 17 L34 20 L23 23 L20 34 L17 23 L6 20 L17 17 Z" fill="currentColor" opacity="0.7" />
      </svg>
      <span className="text-sm font-medium leading-tight">{name}</span>
    </div>
  );
}
