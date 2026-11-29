/** Two supported interface languages. Indonesian is the default. */
export type Lang = "id" | "en";
export const LANGS: Lang[] = ["id", "en"];
export const DEFAULT_LANG: Lang = "id";
export const LANG_COOKIE = "bi_lang";
export type T = (id: string, en: string) => string;
export const translator = (lang: Lang): T => (id, en) => (lang === "en" ? en : id);
export const isLang = (x: unknown): x is Lang => x === "id" || x === "en";
