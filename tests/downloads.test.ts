import { test } from "node:test";
import assert from "node:assert/strict";
import { audioBytes, audioUrlsOf, bitrateOf, itemId, sizeIsEstimate, textPathsFor } from "../src/features/downloads/lib/downloadMath";

const FULL = "https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/2.mp3";
const AYAH = "https://cdn.islamic.network/quran/audio/64/ar.alafasy/262.mp3";

test("bitrateOf reads the bitrate out of the address", () => {
  assert.equal(bitrateOf(FULL), 128);
  assert.equal(bitrateOf(AYAH), 64);
});

test("bitrateOf falls back to 128 when the address does not say", () => {
  assert.equal(bitrateOf("https://example.invalid/audio/file.mp3"), 128);
});

test("audioBytes is the size of that many seconds at that bitrate", () => {
  // 128 kbps is 16 kB a second, 64 kbps is 8 kB a second
  assert.equal(audioBytes(10, FULL), 160_000);
  assert.equal(audioBytes(10, AYAH), 80_000);
  assert.equal(audioBytes(0, FULL), 0);
});

test("audioBytes rounds to whole bytes, never a fraction", () => {
  const n = audioBytes(7.3, AYAH);
  assert.equal(Number.isInteger(n), true);
  assert.equal(n, Math.round((7.3 * 64 * 1000) / 8));
});

test("a text download takes the Arabic and the chosen translation", () => {
  assert.deepEqual(textPathsFor(2, "en.sahih"), ["/surah/2/quran-uthmani", "/surah/2/en.sahih"]);
});

test("a text download without a translation takes the Arabic only", () => {
  assert.deepEqual(textPathsFor(2, "none"), ["/surah/2/quran-uthmani"]);
});

test("a download's id carries its kind and edition, so a new reciter never overwrites the old one", () => {
  assert.equal(itemId(2, "full", "ar.alafasy"), "full:2:ar.alafasy");
  assert.notEqual(itemId(2, "full", "ar.alafasy"), itemId(2, "full", "ar.husary"));
  assert.notEqual(itemId(2, "full", "ar.alafasy"), itemId(2, "text", "ar.alafasy"));
});

test("audioUrlsOf keeps the order and drops the ayahs with no audio", () => {
  assert.deepEqual(audioUrlsOf([{ audio: "a" }, {}, { audio: "b" }, { audio: null }]), ["a", "b"]);
  assert.deepEqual(audioUrlsOf([]), []);
});

test("sizeIsEstimate: the whole-surah file on the web is an estimate, the phone reads the real size", () => {
  assert.equal(sizeIsEstimate("full", false), true, "the web works the size out from the length at the bitrate");
  assert.equal(sizeIsEstimate("full", true), false, "the Android app reads the file it saved");
  assert.equal(sizeIsEstimate("audio", false), true, "verse-by-verse audio is always estimated");
  assert.equal(sizeIsEstimate("audio", true), true, "the verse-by-verse size is an estimate wherever it is listed");
  assert.equal(sizeIsEstimate("text", false), false, "the text size is the JSON that was written");
});
