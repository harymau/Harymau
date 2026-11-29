import "server-only";
import { cookies, headers } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, isLang, translator, type Lang } from "./core";

/** Language from the cookie set by the switcher, else the browser's Accept-Language, else Indonesian. */
export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(c)) return c;
  const al = (await headers()).get("accept-language")?.toLowerCase() ?? "";
  if (/^(en)\b/.test(al) && !al.includes("id")) return "en";
  return DEFAULT_LANG;
}

export async function getT() {
  const lang = await getLang();
  return { lang, t: translator(lang) };
}
