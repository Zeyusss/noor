// Tajweed colours. The rule markers come from the alquran.cloud "quran-tajweed" edition (format "[n[text]").
// The reader keeps showing the default Uthmani text; the markers are only used to decide which letters get a colour,
// so the ayah text, numbers, copy and tafsir never change. If the two texts cannot be matched well, the ayah stays plain.
import { Fragment, useEffect, useMemo } from "react";
import { makeStore } from "../../shared/lib/store";
import { useResolvedTheme } from "../../shared/lib/theme";
import { RULE_CODES, isColour, legendRows, overridesCss, resolve, type Overrides, type Theme } from "./tajweedColours";

export const tajweedOn = makeStore<boolean>("qk.tajweed", false);
/** The reader's own colours, per rule and per theme. Empty means the printed mushaf key is used. */
export const tajweedColours = makeStore<Overrides>("qk.tjColours", {});

/** Set one rule's colour in one theme, or put the printed colour back with `null`. */
export function setRuleColour(code: string, theme: Theme, hex: string | null) {
  const next: Overrides = { ...tajweedColours.get() };
  const entry = { ...(next[code] ?? {}) };
  if (hex && isColour(hex)) entry[theme] = hex.toLowerCase();
  else delete entry[theme];
  if (Object.keys(entry).length) next[code] = entry;
  else delete next[code];
  tajweedColours.set(next);
}

/** Put every rule back on the printed colour. */
export function resetColours() {
  tajweedColours.set({});
}

/** Writes the reader's colours into the page as CSS variables. The printed defaults stay in the stylesheet. */
export function TajweedColourStyle() {
  const overrides = tajweedColours.use();
  useEffect(() => {
    const id = "tj-colours";
    let el = document.getElementById(id) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = overridesCss(overrides);
  }, [overrides]);
  return null;
}

type Rule = { code: string; ar: string; en: string; v: string; legend: boolean };
// Rule names follow the guide at legacy.alquran.cloud/tajweed-guide. Colours are tuned for contrast on this app's light and dark pages.
export const RULES: Rule[] = [
  { code: "n", ar: "مد طبيعي (حركتان)", en: "Normal madd (2)", v: "n", legend: true },
  { code: "p", ar: "مد جائز (٢ أو ٤ أو ٦)", en: "Permissible madd (2/4/6)", v: "p", legend: true },
  { code: "o", ar: "مد واجب (٤ أو ٥)", en: "Obligatory madd (4-5)", v: "o", legend: true },
  { code: "m", ar: "مد لازم (٦)", en: "Necessary madd (6)", v: "m", legend: true },
  { code: "g", ar: "غنة (حركتان)", en: "Ghunnah (2)", v: "g", legend: true },
  { code: "q", ar: "قلقلة", en: "Qalqalah", v: "q", legend: true },
  { code: "f", ar: "إخفاء", en: "Ikhfa", v: "f", legend: true },
  { code: "c", ar: "إخفاء شفوي", en: "Ikhfa shafawi", v: "c", legend: true },
  { code: "i", ar: "إقلاب", en: "Iqlab", v: "i", legend: true },
  { code: "a", ar: "إدغام بغنة", en: "Idgham with ghunnah", v: "a", legend: true },
  { code: "u", ar: "إدغام بغير غنة", en: "Idgham without ghunnah", v: "u", legend: true },
  { code: "w", ar: "إدغام شفوي", en: "Idgham shafawi", v: "w", legend: true },
  { code: "d", ar: "إدغام متجانسين", en: "Idgham mutajanisayn", v: "d", legend: true },
  { code: "b", ar: "إدغام متقاربين", en: "Idgham mutaqaribayn", v: "d", legend: false },
  { code: "h", ar: "همزة وصل", en: "Hamzat wasl", v: "s", legend: false },
  { code: "s", ar: "حرف لا يُنطق", en: "Silent letter", v: "s", legend: false },
  { code: "l", ar: "لام شمسية", en: "Lam shamsiyyah", v: "s", legend: false },
];
const VAR: Record<string, string> = Object.fromEntries(RULES.map((r) => [r.code, r.v]));
// One entry per colour the reader can change: the rules that share it, named together the way the printed key names them
// ("ikhfa" and "ghunnah" are one green there, and everything written but not pronounced is one grey).
export const COLOUR_ROWS: { code: string; ar: string; en: string }[] = RULE_CODES.map((code) => {
  const shared = RULES.filter((r) => r.v === code);
  return { code, ar: shared.map((r) => r.ar).join("، "), en: shared.map((r) => r.en).join(", ") };
});

const MARK = /\[([a-z])(?::\d+)?\[([^\]]*)\]/g;

/** Rule code for every character of the tajweed edition's own text ("" = no rule). */
function parse(marked: string): { text: string; rule: string[] } {
  let text = ""; const rule: string[] = []; let last = 0;
  for (const m of marked.matchAll(MARK)) {
    const plain = marked.slice(last, m.index); text += plain; for (let i = 0; i < plain.length; i++) rule.push("");
    text += m[2]; for (let i = 0; i < m[2].length; i++) rule.push(m[1]);
    last = (m.index ?? 0) + m[0].length;
  }
  const rest = marked.slice(last); text += rest; for (let i = 0; i < rest.length; i++) rule.push("");
  return { text, rule };
}

/** For each character of `shown`, the index of the matching character in `other` (or -1), by longest common subsequence. */
function align(shown: string, other: string): { map: number[]; same: number } {
  const n = shown.length, m = other.length, w = m + 1;
  const dp = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i * w + j] = shown[i] === other[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
  const map = new Array<number>(n).fill(-1);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (shown[i] === other[j]) { map[i] = j; i++; j++; }
    else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) i++; else j++;
  }
  return { map, same: dp[0] };
}

export type Piece = { text: string; v: string };

/** Split `shown` (the default text) into runs, each with a colour key ("" = plain). Returns null when it cannot be matched well. */
export function colorize(shown: string, marked: string | undefined): Piece[] | null {
  if (!marked || !shown) return null;
  const { text, rule } = parse(marked);
  const { map, same } = align(shown, text);
  if (same < shown.length * 0.85 || same < text.length * 0.85) return null;
  // characters with no partner (a mark the other edition spells differently) take the colour of the letter before them, when both neighbours agree
  const code = map.map((j) => (j >= 0 ? rule[j] : null));
  for (let i = 0; i < code.length; i++) if (code[i] === null) {
    let a = i - 1; while (a >= 0 && code[a] === null) a--;
    let b = i + 1; while (b < code.length && code[b] === null) b++;
    const l = a >= 0 ? code[a] : ""; const r = b < code.length ? code[b] : "";
    code[i] = l === r ? l : shown[i] === " " ? "" : l;
  }
  const out: Piece[] = [];
  for (let i = 0; i < shown.length; i++) {
    const v = code[i] ? VAR[code[i] as string] ?? "" : "";
    const last = out[out.length - 1];
    if (last && last.v === v) last.text += shown[i]; else out.push({ text: shown[i], v });
  }
  return out;
}

/** The ayah text, with rule colours when a match is available. Same characters either way. */
export function TajweedText({ text, marked }: { text: string; marked: string | undefined }) {
  const pieces = useMemo(() => colorize(text, marked), [text, marked]);
  if (!pieces) return <>{text}</>;
  return <>{pieces.map((p, i) => (p.v ? <span key={i} className={`tj tj-${p.v}`}>{p.text}</span> : <Fragment key={i}>{p.text}</Fragment>))}</>;
}

export function TajweedLegend({ lang }: { lang: string }) {
  const theme = useResolvedTheme();
  const colours = resolve(tajweedColours.use(), theme);
  const name = (code: string) => {
    const row = COLOUR_ROWS.find((r) => r.code === code);
    return row ? (lang === "ar" ? row.ar : row.en) : code;
  };
  const rows = legendRows(colours, RULE_CODES);
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-ink" aria-label={lang === "ar" ? "دليل ألوان التجويد" : "Tajweed colour guide"}>
      {rows.map((r) => (
        <li key={r.hex} className="flex items-center gap-2">
          <span aria-hidden className="tj-dot" style={{ background: r.hex }} />
          {r.codes.map(name).join(lang === "ar" ? "، " : ", ")}
        </li>
      ))}
    </ul>
  );
}
