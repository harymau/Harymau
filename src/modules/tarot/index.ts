import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { digitSum } from "@/modules/core/math";

export const MAJOR_ARCANA = ["The Fool", "The Magician", "The High Priestess", "The Empress", "The Emperor", "The Hierophant", "The Lovers", "The Chariot", "Strength", "The Hermit", "Wheel of Fortune", "Justice", "The Hanged Man", "Death", "Temperance", "The Devil", "The Tower", "The Star", "The Moon", "The Sun", "Judgement", "The World"];

export function birthCards(year: number, month: number, day: number) {
  const steps: string[] = [];
  const total = month + day + year;
  steps.push(`${month} + ${day} + ${year} = ${total}`);
  let n = total;
  while (n > 22) {
    const next = digitSum(n);
    steps.push(`${String(n).split("").join(" + ")} = ${next}`);
    n = next;
  }
  const cards: number[] = [];
  if (n === 22) {
    cards.push(0);
    steps.push("22 → The Fool (0)");
    n = 4;
    steps.push("2 + 2 = 4");
  }
  cards.push(n);
  while (n > 9) {
    n = digitSum(n);
    cards.push(n);
  }
  return { cards: cards.map((c) => ({ number: c, name: MAJOR_ARCANA[c] })), steps };
}

export type TarotData = ReturnType<typeof birthCards>;

export const tarot: SystemDefinition<TarotData> = {
  id: "tarot",
  name: "Kartu Tarot Kelahiran",
  family: "Tarot",
  en: { name: "Tarot Birth Cards", family: "Tarot" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  methodology: {
    summary: "Birth card constellation using the month + day + year reduction popularised by Mary K. Greer (Tarot for Your Self).",
    conventions: ["Total reduced by digit sum until ≤ 22.", "22 is read as The Fool (0) then reduced to 4.", "Double-digit results 10–21 are paired with their digit sum."],
    formula: ["total = month + day + year", "reduce by digit sum while > 22"],
    references: [{ title: "Greer, M. K. Tarot for Your Self (1984)", verification: "pending" }],
    limitations: ["Other reductions exist (e.g. summing all digits); results can differ."],
  },
  calculate(ctx: CalcContext) {
    const r = birthCards(ctx.local.year, ctx.local.month, ctx.local.day);
    return {
      status: "available",
      data: r,
      summary: r.cards.map((c) => c.name).join(" / "),
      highlights: Object.fromEntries(r.cards.map((c, i) => [ctx.options.lang === "en" ? (i === 0 ? "Primary card" : `Card ${i + 1}`) : i === 0 ? "Kartu utama" : `Kartu ${i + 1}`, `${c.number} — ${c.name}`])),
      warnings: [],
      arithmetic: r.steps,
    };
  },
};
