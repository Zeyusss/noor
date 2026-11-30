import { useCallback, useEffect, useRef, useState } from "react";

export type CompassStatus = "idle" | "needs-permission" | "denied" | "unsupported" | "live";

// Heading in degrees from true north, clockwise. iOS gives webkitCompassHeading; Android gives an absolute alpha.
export function useCompass() {
  const [status, setStatus] = useState<CompassStatus>("idle");
  const [heading, setHeading] = useState<number | null>(null);
  const cleanup = useRef<() => void>(() => {});

  const listen = useCallback(() => {
    cleanup.current();
    let got = false;
    const push = (h: number) => { got = true; setStatus("live"); setHeading(((h % 360) + 360) % 360); };
    const onAbs = (e: DeviceOrientationEvent) => { if (e.alpha !== null) push(360 - e.alpha); };
    const onRel = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      if (typeof e.webkitCompassHeading === "number") push(e.webkitCompassHeading);
      else if (e.absolute && e.alpha !== null) push(360 - e.alpha);
    };
    window.addEventListener("deviceorientationabsolute", onAbs as EventListener, true);
    window.addEventListener("deviceorientation", onRel as EventListener, true);
    const timer = setTimeout(() => { if (!got) setStatus("unsupported"); }, 2500);
    cleanup.current = () => {
      clearTimeout(timer);
      window.removeEventListener("deviceorientationabsolute", onAbs as EventListener, true);
      window.removeEventListener("deviceorientation", onRel as EventListener, true);
    };
  }, []);

  const start = useCallback(async () => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) { setStatus("unsupported"); return; }
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<"granted" | "denied"> };
    if (typeof D.requestPermission === "function") {
      try { const r = await D.requestPermission(); if (r !== "granted") { setStatus("denied"); return; } }
      catch { setStatus("denied"); return; }
    }
    listen();
  }, [listen]);

  // iOS needs a tap; elsewhere start listening right away.
  useEffect(() => {
    const D = typeof DeviceOrientationEvent !== "undefined" ? (DeviceOrientationEvent as unknown as { requestPermission?: unknown }) : null;
    if (!D) setStatus("unsupported");
    else if (typeof D.requestPermission === "function") setStatus("needs-permission");
    else listen();
    return () => cleanup.current();
  }, [listen]);

  return { status, heading, start };
}
