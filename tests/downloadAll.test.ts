import { test } from "node:test";
import assert from "node:assert/strict";
import { runDownloadAll } from "../src/features/downloads/lib/downloadAll";

// The case the screen got wrong: a translation that is not bundled in the app, with the network blocked, so every surah fails.
const SURAHS = Array.from({ length: 114 }, (_, i) => i + 1);

test("runDownloadAll: every surah failing is not the whole Quran on the device", async () => {
  const r = await runDownloadAll(SURAHS, async () => "failed");
  assert.equal(r.fail, 114);
  assert.equal(r.ok, false, "the screen must not say the whole Quran is on the device");
});

test("runDownloadAll: a surah that did not fit is a failure too", async () => {
  const r = await runDownloadAll(SURAHS, async () => "noSpace");
  assert.equal(r.fail, 114);
  assert.equal(r.ok, false);
});

test("runDownloadAll: a downloader that throws counts as a failure, not a success", async () => {
  const r = await runDownloadAll(SURAHS, async (n) => { if (n === 7) throw new Error("network"); return "ok"; });
  assert.equal(r.fail, 1);
  assert.equal(r.ok, false);
});

test("runDownloadAll: one failed surah keeps the run from claiming success", async () => {
  const r = await runDownloadAll(SURAHS, async (n) => (n === 114 ? "failed" : "ok"));
  assert.equal(r.fail, 1);
  assert.equal(r.ok, false, "113 of 114 is not the whole Quran");
});

test("runDownloadAll: every surah arriving is success, and the steps count them once each", async () => {
  const steps: number[] = [];
  const r = await runDownloadAll(SURAHS, async () => "ok", (done) => steps.push(done));
  assert.equal(r.fail, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(steps, SURAHS, "the counter under the button goes 1 to 114, once each");
});

test("runDownloadAll: an empty list is not success either", async () => {
  const r = await runDownloadAll([], async () => "ok");
  assert.equal(r.ok, false);
});
