import { arNum } from "./bidi";

// Counting words in Arabic: the noun changes with the number, and a phrase built from digits alone reads wrong.
// 1 takes the singular with the word "واحدة", 2 the dual, 3 to 10 the plural, 11 and up the singular accusative.

/** Pages, for counts that follow "حوالي" and take the genitive: صفحة واحدة، صفحتين، ٣ صفحات، ٢٠ صفحة. */
export function pagesAr(n: number) {
  if (n === 1) return "صفحة واحدة";
  if (n === 2) return "صفحتين";
  if (n >= 3 && n <= 10) return `${arNum(n)} صفحات`;
  return `${arNum(n)} صفحة`;
}

/** Alerts, for counts that are the subject of the sentence: تنبيه واحد، تنبيهان، ٥ تنبيهات، ٢٠ تنبيهًا. */
export function alertsAr(n: number) {
  if (n === 1) return "تنبيه واحد";
  if (n === 2) return "تنبيهان";
  if (n >= 3 && n <= 10) return `${arNum(n)} تنبيهات`;
  return `${arNum(n)} تنبيهًا`;
}

/** Days after a verb or "بعد", which take the genitive: يوم واحد، يومين، ٣ أيام، ١٥ يوم. */
export function daysGenAr(n: number) {
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومين";
  if (n >= 3 && n <= 10) return `${arNum(n)} أيام`;
  return `${arNum(n)} يوم`;
}

/** How many times: مرة واحدة، مرتين، ٣ مرات، ٢٠ مرة. */
export function timesAr(n: number) {
  if (n === 1) return "مرة واحدة";
  if (n === 2) return "مرتين";
  if (n >= 3 && n <= 10) return `${arNum(n)} مرات`;
  return `${arNum(n)} مرة`;
}

/** A count of adhkar: ذكر واحد، ذكران، ٨ أذكار، ٢٠ ذكرًا. */
export function adhkarAr(n: number) {
  if (n === 1) return "ذكر واحد";
  if (n === 2) return "ذكران";
  if (n >= 3 && n <= 10) return `${arNum(n)} أذكار`;
  return `${arNum(n)} ذكرًا`;
}

/** Minutes late: دقيقة واحدة، دقيقتين، ٣ دقائق، ٢٠ دقيقة. */
export function minutesAr(n: number) {
  if (n === 1) return "دقيقة واحدة";
  if (n === 2) return "دقيقتين";
  if (n >= 3 && n <= 10) return `${arNum(n)} دقائق`;
  return `${arNum(n)} دقيقة`;
}

/** A whole number as the reader's language writes it: ٤٨٥٧١٤ in Arabic, 485,714 in English.
 * Arabic takes no thousands separator at all: the app's font draws U+066C (the Arabic separator) the same shape as a comma,
 * and a comma beside the real decimal separator on the same screen (٢٫٥٪ on the zakat screen) reads as a decimal point. A
 * rule that cannot be misread beats a rule that is right only in the characters. English keeps its grouping.
 * Formatting in English and swapping the digits afterwards is what put a Latin comma inside Arabic-Indic digits before. */
export function groupNum(n: number, lang: "ar" | "en") {
  return Math.round(n).toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" });
}
