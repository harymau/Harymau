import { tr } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { moonPhaseAngle } from "@/services/astronomy/ephemeris";

const PHASES = ["Bulan Baru", "Sabit Awal", "Kuartal Pertama", "Cembung Awal", "Purnama", "Cembung Akhir", "Kuartal Akhir", "Sabit Akhir"];
const PHASES_EN = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];

export const phaseName = (angle: number, en = false) => (en ? PHASES_EN : PHASES)[Math.floor(((angle + 22.5) % 360) / 45)];

export const moonPhase: SystemDefinition<{ angle: number; phase: string; illumination: number }> = {
  id: "moon-phase",
  name: "Fase Bulan saat Lahir",
  family: "Astronomi",
  en: { name: "Moon Phase at Birth", family: "Astronomy" },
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
    const t = tr(ctx);
    const en = ctx.options.lang === "en";
    const angle = moonPhaseAngle(ctx.utc);
    const illumination = (1 - Math.cos((angle * Math.PI) / 180)) / 2;
    return {
      status: "available",
      data: { angle, phase: phaseName(angle, en), illumination },
      summary: `${phaseName(angle, en)} (${Math.round(illumination * 100)}% ${t("terang", "lit")})`,
      highlights: { [t("Fase", "Phase")]: phaseName(angle, en), [t("Sudut Matahari–Bulan", "Sun–Moon angle")]: `${angle.toFixed(1)}°`, [t("Iluminasi", "Illumination")]: `${Math.round(illumination * 100)}%` },
      warnings: ctx.hasTime ? [] : [t("Jam lahir tidak diketahui: fase dihitung untuk pukul 12.00.", "Birth time unknown: phase computed for local noon.")],
    };
  },
};
