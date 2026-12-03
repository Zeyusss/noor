import type { CSSProperties } from "react";

/**
 * Ruled-line layout, like a printed mushaf: every text line gets the same fixed height and a thin gold rule under it.
 * Put this style on the block that holds the text. Everything inside it that is inline (spans, ornaments) must use
 * `RULED_INLINE` so a different font or a taller glyph cannot make one line taller than the others.
 */
export const ruled = (fs: number, ratio = 2.6): CSSProperties => {
  const lh = Math.round(fs * ratio);
  return {
    fontSize: fs, lineHeight: `${lh}px`,
    backgroundImage: `linear-gradient(to bottom, transparent ${lh - 1.5}px, color-mix(in srgb, var(--gold) 45%, transparent) ${lh - 1.5}px)`,
    backgroundSize: `100% ${lh}px`, backgroundAttachment: "local", paddingTop: 0, paddingBottom: 0,
  };
};
/** For inline children of a ruled block: zero line-height keeps the line box equal to the block's own line height. */
export const RULED_INLINE: CSSProperties = { lineHeight: 0 };
