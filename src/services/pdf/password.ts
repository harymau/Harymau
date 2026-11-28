import { randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

/** Human-friendly PDF password, e.g. "K7QM-4XPA-ZR9D" (~60 bits). */
export function generatePdfPassword(): string {
  return Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")).join("-");
}

export const newOrderRef = () => `BI-${Date.now().toString(36).toUpperCase()}-${Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
