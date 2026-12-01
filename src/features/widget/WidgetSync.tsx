import { useEffect } from "react";
import { usePrayerStore } from "../prayer/prayer";
import { syncWidget, widgetAvailable } from "./widget";

/** Keeps the home-screen widgets' saved times and supplications up to date. Renders nothing. */
export function WidgetSync() {
  const ps = usePrayerStore();
  const key = `${ps.loc?.lat},${ps.loc?.lon},${ps.method},${ps.school},${ps.adj}`;
  useEffect(() => {
    if (!widgetAvailable) return;
    let t = 0;
    const run = () => { clearTimeout(t); t = window.setTimeout(() => { syncWidget().catch(() => {}); }, 2500); };
    run();
    const vis = () => { if (document.visibilityState === "visible") run(); };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); clearTimeout(t); };
  }, [key]);
  return null;
}
