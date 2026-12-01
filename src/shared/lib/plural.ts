/** "7 آيات" / "286 آية" / "7 verses". Arabic counts 3-10 take the plural, 11 and up take the singular. */
export function ayahCount(n: number, lang: "ar" | "en", nf: (n: number) => string = String): string {
  if (lang === "en") return `${nf(n)} ${n === 1 ? "verse" : "verses"}`;
  const w = n === 1 || n === 2 ? "آية" : n >= 3 && n <= 10 ? "آيات" : "آية";
  return n === 2 ? "آيتان" : `${nf(n)} ${w}`;
}
