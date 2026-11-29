/** Indonesian display terms for calculated values. */
export const SIGN_ID: Record<string, string> = {
  Aries: "Aries", Taurus: "Taurus", Gemini: "Gemini", Cancer: "Cancer", Leo: "Leo", Virgo: "Virgo",
  Libra: "Libra", Scorpio: "Scorpio", Sagittarius: "Sagitarius", Capricorn: "Kaprikornus", Aquarius: "Akuarius", Pisces: "Pisces",
};
export const ELEMENT_ID: Record<string, string> = { Fire: "Api", Earth: "Tanah", Air: "Udara", Water: "Air", Wood: "Kayu", Metal: "Logam" };
export const ANIMAL_ID: Record<string, string> = {
  Rat: "Tikus", Ox: "Kerbau", Tiger: "Macan", Rabbit: "Kelinci", Dragon: "Naga", Snake: "Ular",
  Horse: "Kuda", Goat: "Kambing", Monkey: "Monyet", Rooster: "Ayam", Dog: "Anjing", Pig: "Babi",
};
export const PLANET_ID: Record<string, string> = {
  Sun: "Matahari", Moon: "Bulan", Mercury: "Merkurius", Venus: "Venus", Mars: "Mars", Jupiter: "Yupiter", Saturn: "Saturnus",
  Uranus: "Uranus", Neptune: "Neptunus", Pluto: "Pluto", "North Node": "Titik Simpul Utara", Ascendant: "Ascendant", Midheaven: "Midheaven",
};
export const sId = (s: string) => SIGN_ID[s] ?? s;
export const eId = (e: string) => ELEMENT_ID[e] ?? e;
export const aId = (a: string) => ANIMAL_ID[a] ?? a;
export const pId = (p: string) => PLANET_ID[p] ?? p;
