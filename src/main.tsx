try { localStorage.removeItem("qk.stopMark"); } catch { /* ignore */ }
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cairo/400.css";
import "@fontsource/cairo/600.css";
import "@fontsource/cairo/700.css";
import "@fontsource/amiri-quran/400.css";
import { registerSW } from "virtual:pwa-register";
import "./styles/index.css";
import App from "./App";
import ErrorBoundary from "./shared/components/ErrorBoundary";
import { I18nProvider } from "./shared/i18n/index";
import { PlayerProvider } from "./features/quran/player";
import { initTheme } from "./shared/lib/theme";

initTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode><ErrorBoundary home={false}><I18nProvider><PlayerProvider><App /></PlayerProvider></I18nProvider></ErrorBoundary></StrictMode>,
);

// Save the offline copy only after the first screen is up and the page has finished loading.
window.addEventListener("load", () => setTimeout(() => registerSW({ immediate: true }), 3000));
