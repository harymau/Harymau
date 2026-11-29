import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { moonPhaseAngle } from "@/services/astronomy/ephemeris";

const PHASES = ["Bulan Baru", "Sabit Awal", "Kuartal Pertama", "Cembung Awal", "Purnama", "Cembung Akhir", "Kuartal Akhir", "Sabit Akhir"];

export const phaseName = (angle: number) => PHASES[Math.floor(((angle + 22.5) % 360) / 45)];

export const moonPhase: SystemDefinition<{ angle: number; phase: string; illumination: number }> = {
  id: "moon-phase",
  name: "Fase Bulan saat Lahir",
  family: "Astronomi",
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  optional: { time: true },
  methodology: {
    summary: "Elongation of the Moon from the Sun in ecliptic longitude at the birth instant (astronomical fact).",
    conventions: ["Eight phases of 45° centred on 0°, 45°, 90° …", "Illumination = (1 − cos angle) / 2"],
    formula: ["angle = λ_moon − λ_sun (mod 360)"],
    references: [{ title: "Astronomy Engine — MoonPhase()", url: "https://github.com/cosinekitty/astronomy", verification: "documented" }],
    limitations: ["Without birth time the angle can be off by up to ±6°."],
  },
  calculate(ctx: CalcContext) {
    const angle = moonPhaseAngle(ctx.utc);
    const illumination = (1 - Math.cos((angle * Math.PI) / 180)) / 2;
    return {
      status: "available",
      data: { angle, phase: phaseName(angle), illumination },
      summary: `${phaseName(angle)} (${Math.round(illumination * 100)}% terang)`,
      highlights: { Fase: phaseName(angle), "Sudut Matahari–Bulan": `${angle.toFixed(1)}°`, Iluminasi: `${Math.round(illumination * 100)}%` },
      warnings: ctx.hasTime ? [] : ["Jam lahir tidak diketahui: fase dihitung untuk pukul 12.00."],
    };
  },
};
