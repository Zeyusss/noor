import { DIGITS, DIGIT_H } from "./digitPaths";

// A number inside a gold 8-point star outline. The digits are drawn as outlines (see digitPaths.ts) and centred by their ink,
// so they are optically in the middle of the star: same height for every number, centred sideways by the shape and not by the text box.
export default function OrnamentNumber({ n, size = 40 }: { n: number | string; size?: number }) {
  const s = String(n);
  const chars = [...s].filter((c) => DIGITS[c]);
  let x = 0; const placed = chars.map((c) => { const p = { c, x }; x += DIGITS[c].adv; return p; });
  const first = placed[0], last = placed[placed.length - 1];
  const ink0 = first ? first.x + DIGITS[first.c].x0 : 0, ink1 = last ? last.x + DIGITS[last.c].x1 : 0;
  const k = 0.034; // font units to the 100-wide drawing: the old 34% of the badge size font
  const tx = 50 - ((ink0 + ink1) / 2) * k, ty = 50.4 + (DIGIT_H / 2) * k;
  return (
    <span className="relative inline-grid place-items-center text-brown" style={{ width: size, height: size }} role="img" aria-label={s}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        <path d="M50 4l12 17 21-3-3 21 17 12-17 12 3 21-21-3-12 17-12-17-21 3 3-21-17-12 17-12-3-21 21 3z"
          fill="var(--card)" stroke="var(--gold)" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="27" fill="none" stroke="var(--gold)" strokeOpacity=".4" strokeWidth="1.5" />
        <g transform={`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k})`} fill="currentColor">
          {placed.map((p, i) => <path key={i} d={DIGITS[p.c].d} transform={`translate(${p.x} 0)`} />)}
        </g>
      </svg>
    </span>
  );
}
