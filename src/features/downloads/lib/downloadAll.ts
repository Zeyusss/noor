// One "save the whole Quran" run. The screen promises "تم، القرآن كله الآن على جهازك" when it is over, so the run has to count
// what each download actually reported, not whether the surah list loaded. A download that failed, or that never started
// because the phone had no room, is a surah that is not on the device.
export type DownloadResult = "ok" | "failed" | "noSpace" | "busy";

export interface RunResult { fail: number; total: number; ok: boolean }

/** Ask for every item in turn and count the ones that did not arrive. A downloader that throws is a failure, not a success. */
export async function runDownloadAll<T>(
  list: readonly T[],
  one: (x: T) => Promise<DownloadResult>,
  onStep?: (done: number, fail: number) => void,
): Promise<RunResult> {
  let fail = 0;
  for (let i = 0; i < list.length; i++) {
    let r: DownloadResult = "failed";
    try { r = await one(list[i]); } catch { r = "failed"; }
    if (r !== "ok") fail++;
    onStep?.(i + 1, fail);
  }
  return { fail, total: list.length, ok: list.length > 0 && fail === 0 };
}
