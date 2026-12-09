import { Suspense, lazy } from "react";
import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import ErrorBoundary from "./shared/components/ErrorBoundary";
import TabBar from "./shared/components/TabBar";
import PrayerAlert from "./features/prayer/PrayerAlert";
import { NativeAlertSync } from "./features/prayer/NativeAlerts";
import Home from "./features/home/Home";
import Onboarding from "./features/onboarding/Onboarding";
import KhatmaTracker from "./features/more/KhatmaTracker";

// Only Home is in the first download. Every other screen is its own small file, fetched the first time it is opened.
const Language = lazy(() => import("./features/settings/Language"));
const SurahList = lazy(() => import("./features/quran/SurahList"));
const Surah = lazy(() => import("./features/quran/Surah"));
const Audio = lazy(() => import("./features/quran/Audio"));
const Favorites = lazy(() => import("./features/quran/Favorites"));
const Qibla = lazy(() => import("./features/prayer/Qibla"));
const Downloads = lazy(() => import("./features/downloads/Downloads"));
const Help = lazy(() => import("./features/settings/Help"));
const Privacy = lazy(() => import("./features/settings/Privacy"));
const DeleteData = lazy(() => import("./features/settings/DeleteData"));
const Sources = lazy(() => import("./features/settings/Sources"));
const Search = lazy(() => import("./features/quran/Search"));
const Prayer = lazy(() => import("./features/prayer/Prayer"));
const Ruqyah = lazy(() => import("./features/ruqyah/Ruqyah"));
const Tasbih = lazy(() => import("./features/adhkar/Tasbih"));
const Memorized = lazy(() => import("./features/quran/Memorized"));
const AdhkarIndex = lazy(() => import("./features/adhkar/Adhkar").then((m) => ({ default: m.AdhkarIndex })));
const AdhkarReader = lazy(() => import("./features/adhkar/Adhkar").then((m) => ({ default: m.AdhkarReader })));
const More = lazy(() => import("./features/more/More"));
const Calendar = lazy(() => import("./features/more/Calendar").then((m) => ({ default: m.Calendar })));
const Duas = lazy(() => import("./features/more/Duas").then((m) => ({ default: m.Duas })));
const Khatma = lazy(() => import("./features/more/Khatma").then((m) => ({ default: m.Khatma })));
const MoreSettings = lazy(() => import("./features/more/MoreSettings").then((m) => ({ default: m.MoreSettings })));
const Names = lazy(() => import("./features/more/Names").then((m) => ({ default: m.Names })));
const Permissions = lazy(() => import("./features/more/Permissions").then((m) => ({ default: m.Permissions })));
const Qada = lazy(() => import("./features/more/Qada").then((m) => ({ default: m.Qada })));
const Zakat = lazy(() => import("./features/more/Zakat").then((m) => ({ default: m.Zakat })));

const tabPaths = ["/", "/prayer", "/quran", "/khatma", "/more"];

/** Android back button: go back one screen inside the app; only leave the app from the Home screen. */
function BackHandler() {
  const nav = useNavigate(), loc = useLocation();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let off: (() => void) | undefined, dead = false;
    import("@capacitor/app").then(({ App: CapApp }) => CapApp.addListener("backButton", () => {
      if (runBackGuard()) return; // a sheet is open: back closes it, it does not leave the page
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (idx > 0) nav(-1);
      else if (loc.pathname !== "/") nav("/", { replace: true });
      else CapApp.exitApp();
    })).then((h) => { if (dead) h.remove(); else off = () => h.remove(); });
    return () => { dead = true; off?.(); };
  }, [nav, loc.pathname]);
  return null;
}

import { BrightnessApply } from "./shared/lib/brightness";
import { runBackGuard } from "./shared/lib/backGuard";

function Shell() {
  const { pathname } = useLocation();
  return (
    <div className="app-shell">
      <ErrorBoundary key={pathname}><Suspense fallback={<div role="status" aria-busy="true" className="flex-1" />}><Outlet /></Suspense></ErrorBoundary>
      <PrayerAlert />
      <NativeAlertSync />
      <BackHandler />
      <BrightnessApply />
      <Onboarding />
      <KhatmaTracker />
      {tabPaths.includes(pathname) && <TabBar />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="language" element={<Language />} />
          <Route path="quran" element={<SurahList />} />
          <Route path="surah/:id" element={<Surah />} />
          <Route path="audio" element={<Audio />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="qibla" element={<Qibla />} />
          <Route path="khatma" element={<Khatma />} />
          <Route path="downloads" element={<Downloads />} />
          <Route path="search" element={<Search />} />
          <Route path="prayer" element={<Prayer />} />
          <Route path="memorized" element={<Memorized />} />
          <Route path="more" element={<More />} />
          <Route path="more/ruqyah" element={<Ruqyah />} />
          <Route path="more/adhkar" element={<AdhkarIndex />} />
          <Route path="more/adhkar/:id" element={<AdhkarReader />} />
          <Route path="more/tasbih" element={<Tasbih />} />
          <Route path="more/names" element={<Names />} />
          <Route path="more/duas" element={<Duas />} />
          <Route path="more/khatma" element={<Khatma />} />
          <Route path="more/qada" element={<Qada />} />
          <Route path="more/delete-data" element={<DeleteData />} />
          <Route path="more/calendar" element={<Calendar />} />
          <Route path="more/zakat" element={<Zakat />} />
          <Route path="more/settings" element={<MoreSettings />} />
          <Route path="more/permissions" element={<Permissions />} />
          <Route path="help" element={<Help />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="sources" element={<Sources />} />
          <Route path="support" element={<Navigate to="/help" replace />} />
          <Route path="surahs" element={<Navigate to="/quran" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
