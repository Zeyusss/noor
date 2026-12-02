import { Capacitor } from "@capacitor/core";
import { idb } from "../../shared/lib/idb";
import { wipeNativeAlerts } from "../prayer/native";

/** Deletes everything Noor keeps on this device: saved settings and progress, offline copies, downloaded audio files and every scheduled alert. Nothing is sent anywhere. */
export async function wipeAllData(): Promise<void> {
  // 1) alerts first, so no alarm is left ringing for data that no longer exists
  await wipeNativeAlerts();
  // 2) downloaded audio files on the phone (Android app)
  if (Capacitor.isNativePlatform()) {
    try { const { Filesystem, Directory } = await import("@capacitor/filesystem"); await Filesystem.rmdir({ path: "noor-audio", directory: Directory.Data, recursive: true }); } catch { /* none downloaded */ }
  }
  // 3) offline cache (web audio, app files) and IndexedDB (downloaded text and download list)
  try { for (const k of await caches.keys()) await caches.delete(k); } catch { /* no Cache API */ }
  await idb.wipe();
  // 4) the service worker of the web version (it is installed again on the next visit)
  try { for (const r of await navigator.serviceWorker?.getRegistrations() ?? []) await r.unregister(); } catch { /* none */ }
  // 5) settings and progress
  try { localStorage.clear(); sessionStorage.clear(); } catch { /* blocked */ }
}
