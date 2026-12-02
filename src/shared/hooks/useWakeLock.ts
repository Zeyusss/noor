import { useEffect } from "react";
import { makeStore } from "../lib/store";

/** Optional: keep the screen on while a reading screen is open. Off by default. */
export const keepAwakeOn = makeStore<boolean>("qk.keepAwake", false);

const IDLE_MS = 10 * 60 * 1000;

/** Holds a screen wake lock while `enabled`, the page is visible and the user touched the screen in the last 10 minutes. Released as soon as any of those stops. Does nothing where the browser has no wake lock. */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    if (!enabled || !nav.wakeLock) return;
    let lock: { release: () => Promise<void> } | null = null, last = Date.now(), dead = false;
    const take = async () => {
      if (dead || lock || document.visibilityState !== "visible" || Date.now() - last > IDLE_MS) return;
      try { const l = await nav.wakeLock!.request("screen"); if (dead) { void l.release(); return; } lock = l; } catch { /* battery saver or no permission: the screen just dims as usual */ }
    };
    const drop = () => { const l = lock; lock = null; if (l) void l.release().catch(() => {}); };
    const touch = () => { last = Date.now(); void take(); };
    const vis = () => { if (document.visibilityState === "visible") void take(); else drop(); };
    const tick = window.setInterval(() => { if (Date.now() - last > IDLE_MS) drop(); }, 30000);
    document.addEventListener("visibilitychange", vis);
    for (const ev of ["touchstart", "pointerdown", "scroll", "keydown"]) window.addEventListener(ev, touch, { passive: true });
    void take();
    return () => {
      dead = true; clearInterval(tick); drop();
      document.removeEventListener("visibilitychange", vis);
      for (const ev of ["touchstart", "pointerdown", "scroll", "keydown"]) window.removeEventListener(ev, touch);
    };
  }, [enabled]);
}
