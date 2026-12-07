import { Capacitor } from "@capacitor/core";
import { idb } from "../../shared/lib/idb";
import { wipeNativeAlerts } from "../prayer/native";

/** Deletes everything Noor keeps on this device: saved settings and progress, offline copies, downloaded audio files and every scheduled alert. Nothing is sent anywhere.
 * Throws when something could not be deleted: the screen promises that everything is gone, so a failure has to reach it instead of
 * being reported as success with files left on the phone. Running it again after a failure is safe. */
export async function wipeAllData(): Promise<void> {
  const left: string[] = [];
  // 1) alerts first, so no alarm is left ringing for data that no longer exists
  await wipeNativeAlerts();
  // 2) downloaded audio files on the phone (Android app)
  if (Capacitor.isNativePlatform()) {
    try {
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      await Filesystem.rmdir({ path: "noor-audio", directory: Directory.Data, recursive: true });
    } catch {
      // nothing downloaded is fine; a folder that is still there is not
      try { const { Filesystem, Directory } = await import("@capacitor/filesystem"); await Filesystem.stat({ path: "noor-audio", directory: Directory.Data }); left.push("audio"); } catch { /* it is gone */ }
    }
  }
  // 3) offline cache (web audio, app files) and IndexedDB (downloaded text and download list)
  try { for (const k of await caches.keys()) await caches.delete(k); } catch { left.push("cache"); }
  await idb.wipe();
  // 4) the service worker of the web version (it is installed again on the next visit, and holds no data of its own)
  try { for (const r of await navigator.serviceWorker?.getRegistrations() ?? []) await r.unregister(); } catch { /* none */ }
  // 5) settings and progress
  try { localStorage.clear(); sessionStorage.clear(); } catch { left.push("settings"); }
  if (left.length) throw new Error("not deleted: " + left.join(", "));
}
