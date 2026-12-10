import { useCallback, useEffect, useRef, useState } from "react";
import { spread } from "./compassRule";

export type CompassStatus = "idle" | "needs-permission" | "denied" | "unsupported" | "relative" | "live";

// Heading in degrees from true north, clockwise. iOS gives webkitCompassHeading; Android gives an absolute alpha.
// `accuracy` is how far the reading can be off, in degrees, and only when the device reports it (iOS does; Android does not).
// It stays null rather than being guessed: a made-up number would be a precision claim the phone cannot back.
export function useCompass() {
  const [status, setStatus] = useState<CompassStatus>("idle");
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  // how far apart the last readings are, so the screen can tell a steady phone from one being waved about
  const [spreadDeg, setSpreadDeg] = useState<number | null>(null);
  const recent = useRef<number[]>([]);
  const cleanup = useRef<() => void>(() => {});

  const listen = useCallback(() => {
    cleanup.current();
    let got = false;
    let relSeen = false;
    const push = (h: number, acc?: number) => {
      got = true; setStatus("live");
      const norm = ((h % 360) + 360) % 360;
      setHeading(norm);
      recent.current = [...recent.current, norm].slice(-12);
      setSpreadDeg(spread(recent.current));
      // -1 and anything negative mean "unknown" on iOS
      setAccuracy(typeof acc === "number" && acc > 0 && Number.isFinite(acc) ? Math.round(acc) : null);
    };
    const onAbs = (e: DeviceOrientationEvent) => { if (e.alpha !== null) push(360 - e.alpha); };
    const onRel = (e: DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number }) => {
      if (typeof e.webkitCompassHeading === "number") push(e.webkitCompassHeading, e.webkitCompassAccuracy);
      else if (e.absolute && e.alpha !== null) push(360 - e.alpha, e.webkitCompassAccuracy);
      // a heading that is not tied to north: the sensor works, but it cannot point at the Qibla
      else if (e.alpha !== null) relSeen = true;
    };
    window.addEventListener("deviceorientationabsolute", onAbs as EventListener, true);
    window.addEventListener("deviceorientation", onRel as EventListener, true);
    const timer = setTimeout(() => { if (!got) setStatus(relSeen ? "relative" : "unsupported"); }, 2500);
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

  return { status, heading, accuracy, spreadDeg, start };
}
