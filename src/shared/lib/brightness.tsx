import { useEffect } from "react";
import { makeStore } from "./store";
import { isNative, setNativeBrightness } from "../../features/prayer/native";

/** In-app screen brightness. `null` = follow the phone. On Android it sets this window's own brightness (no permission needed, the phone setting is untouched); on the web it dims with a dark layer. */
export const brightness = makeStore<number | null>("qk.brightness", null);
export const B_MIN = 0.05;

/** Mounted once: applies the saved level. */
export function BrightnessApply() {
  const b = brightness.use();
  useEffect(() => { if (isNative) setNativeBrightness(b ?? -1); }, [b]);
  if (isNative || b === null || b >= 1) return null;
  return <div aria-hidden className="pointer-events-none fixed inset-0 z-[9999] bg-black" style={{ opacity: (1 - b) * 0.85 }} />;
}
