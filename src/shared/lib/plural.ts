/** "7 آيات" / "286 آية" / "7 verses". Arabic counts 3-10 take the plural, 11 and up take the singular. */
export function ayahCount(n: number, lang: "ar" | "en", nf?: (n: number) => string): string {
  // every caller that forgot a formatter printed Latin digits in an Arabic sentence: the default follows the language, so a
  // screen cannot show "7 آيات" next to "٧" in the line below it
  const f = nf ?? ((x: number) => x.toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" }));
  if (lang === "en") return `${f(n)} ${n === 1 ? "verse" : "verses"}`;
  const w = n === 1 || n === 2 ? "آية" : n >= 3 && n <= 10 ? "آيات" : "آية";
  return n === 2 ? "آيتان" : `${f(n)} ${w}`;
}
