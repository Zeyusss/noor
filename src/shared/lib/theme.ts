import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { makeStore } from "./store";

export type ThemeMode = "auto" | "light" | "dark";
/** Light is the default. "auto" follows the device. */
export const themeMode = makeStore<ThemeMode>("qk.theme", "auto");

const mq = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
const isDark = (m: ThemeMode) => m === "dark" || (m === "auto" && !!mq?.matches);

/** Whole-app text size: 1, 1.15 or 1.3 times. */
export const textScale = makeStore<number>("qk.textScale", 1);
const applyScale = () => document.documentElement.style.setProperty("--text-scale", String(textScale.get()));
export function setTextScale(n: number) { textScale.set(n); applyScale(); }

function apply() {
  const dark = isDark(themeMode.get());
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#17110d" : "#C79A4B");
  // Android: the status and navigation bar icons follow the app theme, not the phone theme (light icons on a light page are invisible)
  if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
}

/** Call once before the first render. */
export function initTheme() {
  apply(); applyScale();
  mq?.addEventListener("change", apply);
}
export function setTheme(m: ThemeMode) { themeMode.set(m); apply(); }
