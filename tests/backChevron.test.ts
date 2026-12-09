import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The bidi algorithm mirrors the chevron inside an RTL paragraph, so the glyph that shows pointing right on
// an Arabic screen is U+2039. Swapping it for U+203A looks harmless in the source and flips the arrow on the phone.
test("the back button writes the chevron the bidi algorithm turns into a right arrow", () => {
  const src = readFileSync("src/shared/components/BackButton.tsx", "utf8");
  assert.match(src, /lang === "ar" \? "\u2039" : "\u203a"/, "Arabic must use U+2039 and English U+203A");
});
