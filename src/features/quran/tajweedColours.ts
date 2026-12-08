// The colour key of the printed tajweed mushaf, and the reader's own overrides on top of it.
//
// The defaults follow the key of the printed tajweed mushaf (دار المعرفة, 1994), as its publisher explains it: the madds
// are four shades of red (dark red for the six-count necessary madd, crimson for the obligatory, orange for the
// permissible, cumin brown for the natural two-count), green is the ghunnah wherever it comes from, sky blue is
// qalqalah, and grey is what is written but not pronounced. Several rules therefore share one colour on purpose: the
// printed page tells them apart by the key under the text, not by the ink, and the reader's own colour is the escape
// hatch when a shared colour does not suit them.
//
// Nothing here touches React or the browser, so the tests can run it directly.
export type Theme = "light" | "dark";
/** Per rule and per theme, the colour the reader chose. A missing entry means the printed default is used. */
export type Overrides = Record<string, Partial<Record<Theme, string>>>;

/** The fourteen colours the reader can change: one per colour a rule can take. */
export const RULE_CODES = ["n", "p", "o", "m", "g", "q", "f", "c", "i", "a", "u", "w", "d", "s"];

/** Printed defaults. Kept in step with src/styles/index.css, which the build's colour check reads. */
export const CONVENTION: Record<string, Record<Theme, string>> = {
  // the four madds, four shades of red
  n: { light: "#82502a", dark: "#d7a86e" },
  p: { light: "#b45309", dark: "#ffa040" },
  o: { light: "#d42030", dark: "#fb6f6f" },
  m: { light: "#7a0f16", dark: "#ef9c96" },
  // ghunnah green: ghunnah, ikhfa, ikhfa shafawi
  g: { light: "#1f6b2a", dark: "#7fd08a" },
  f: { light: "#1f6b2a", dark: "#7fd08a" },
  c: { light: "#1f6b2a", dark: "#7fd08a" },
  // qalqalah sky blue
  q: { light: "#0d6f96", dark: "#6fc9ea" },
  // written but not pronounced: iqlab, the idghams, hamzat wasl, lam shamsiyyah
  i: { light: "#54595f", dark: "#8f9aa3" },
  a: { light: "#54595f", dark: "#8f9aa3" },
  u: { light: "#54595f", dark: "#8f9aa3" },
  w: { light: "#54595f", dark: "#8f9aa3" },
  d: { light: "#54595f", dark: "#8f9aa3" },
  s: { light: "#54595f", dark: "#8f9aa3" },
};

const HEX = /^#[0-9a-f]{6}$/;

/** A colour this app will accept: six hex digits, nothing else. Anything else is ignored, not repaired. */
export function isColour(v: unknown): v is string {
  return typeof v === "string" && HEX.test(v.toLowerCase());
}

/** The colour every rule shows in one theme: the reader's own where they set one, the printed default otherwise. */
export function resolve(overrides: Overrides, theme: Theme): Record<string, string> {
  const out: Record<string, string> = {};
  for (const code of RULE_CODES) {
    const own = overrides?.[code]?.[theme];
    out[code] = isColour(own) ? own.toLowerCase() : CONVENTION[code][theme];
  }
  return out;
}

/** CSS carrying only the reader's overrides, so the printed defaults stay in the stylesheet. Empty when nothing is set. */
export function overridesCss(overrides: Overrides): string {
  const block = (theme: Theme, selector: string) => {
    const rules = RULE_CODES.filter((c) => isColour(overrides?.[c]?.[theme])).map(
      (c) => `--tj-${c}:${(overrides[c][theme] as string).toLowerCase()}`,
    );
    return rules.length ? `${selector}{${rules.join(";")}}` : "";
  };
  return block("light", ":root") + block("dark", ':root[data-theme="dark"]');
}

/** One legend row per colour actually in use, in the order the rules are declared, naming every rule that shares it. */
export function legendRows(colours: Record<string, string>, codes: string[]): { hex: string; codes: string[] }[] {
  const rows: { hex: string; codes: string[] }[] = [];
  for (const code of codes) {
    const hex = colours[code] ?? "";
    const row = rows.find((r) => r.hex === hex);
    if (row) row.codes.push(code);
    else rows.push({ hex, codes: [code] });
  }
  return rows;
}
