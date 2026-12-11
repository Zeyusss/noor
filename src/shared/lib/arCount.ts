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
