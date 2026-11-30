import BackButton from "../../shared/components/BackButton";
import { useEffect, useRef, useState } from "react";
import { qiblaService } from "../quran/quranService";
import { useCompass } from "./useCompass";
import CompassDial from "./CompassDial";
import CityPicker from "./CityPicker";
import { usePrayerStore } from "./prayer";
import { useI18n, type Key } from "../../shared/i18n/index";

const KAABA = { lat: 21.4225, lon: 39.8262 };
const rad = (d: number) => (d * Math.PI) / 180;
function distanceKm(lat: number, lon: number) {
  const dLat = rad(KAABA.lat - lat), dLon = rad(KAABA.lon - lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
const names: Key[] = ["dN", "dNE", "dE", "dSE", "dS", "dSW", "dW", "dNW"];
const dirName = (deg: number): Key => names[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

type Loc = { status: "none" } | { status: "loading" } | { status: "ready"; lat: number; lon: number; qibla: number; city: string | null };

const Pin = () => (<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21s-6-5.500-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11z" /><circle cx="12" cy="10" r="2.200" /></svg>);

export default function Qibla() {
  const { t, lang } = useI18n();
  const ps = usePrayerStore();
  const [qibla, setQibla] = useState<number | null>(null);
  const lat = ps.loc?.lat, lon = ps.loc?.lon;
  useEffect(() => {
    setQibla(null);
    if (lat === undefined || lon === undefined) return;
    let live = true;
    qiblaService.bearing(lat, lon).then((q) => live && setQibla(q));
    return () => { live = false; };
  }, [lat, lon]);
  const loc: Loc = ps.loc ? (qibla === null ? { status: "loading" } : { status: "ready", lat: ps.loc.lat, lon: ps.loc.lon, qibla, city: ps.loc.city ?? null }) : { status: "none" };
  const [change, setChange] = useState(false);
  const compass = useCompass();
  const unwrapped = useRef(0);

  // keep the dial turning the short way round
  const raw = compass.heading;
  if (raw !== null) {
    const diff = ((raw - unwrapped.current) % 360 + 540) % 360 - 180;
    unwrapped.current += diff;
  }
  const heading = raw === null ? 0 : unwrapped.current;
  const ready = loc.status === "ready" ? loc : null;

  return (
    <main className="flex-1 pb-6">
      <header className="relative px-6 pb-3 pt-8 text-center">
        <BackButton to="/" className="absolute start-4 top-8" />
        <h1 className="page-title">{t("qiblaTitle")}</h1>
        <button onClick={() => setChange((v) => !v)} aria-label={t("qiblaChangeCity")} className="mx-auto mt-1 inline-flex items-center gap-1.5 min-h-11 rounded-full border border-gold/40 bg-card px-4 py-1 text-xs text-brown">
          <Pin />{loc.status === "loading" ? t("locating") : ready ? (ready.city ?? `${ready.lat.toFixed(2)}, ${ready.lon.toFixed(2)}`) : t("yourCity")}
        </button>
      </header>

      {(loc.status === "none" || change) && (
        <div className="card mx-4 mb-4 p-4">
          <p className="mb-3 text-center text-sm text-ink">{t("qiblaPickCity")}</p>
          <CityPicker onDone={() => setChange(false)} />
        </div>
      )}

      <section className="px-6">
        <CompassDial heading={heading} qibla={ready?.qibla ?? 0} labels={lang === "ar" ? ["شمال", "شرق", "جنوب", "غرب"] : ["N", "E", "S", "W"]} />
      </section>

      {ready && (
        <>
          <div className="mx-4 mt-5 grid grid-cols-2 gap-3">
            <div className="card p-3 text-center">
              <p className="text-xs text-muted">{t("dirCard")}</p>
              <p className="text-xl font-bold text-ink" dir="ltr">{Math.round(ready.qibla)}°</p>
              <p className="text-xs text-brown">{t(dirName(ready.qibla))}</p>
            </div>
            <div className="card p-3 text-center">
              <p className="text-xs text-muted">{t("distCard")}</p>
              <p className="text-xl font-bold text-ink" dir="ltr">{Math.round(distanceKm(ready.lat, ready.lon)).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</p>
              <p className="text-xs text-brown">{t("km")}</p>
            </div>
          </div>

          <div className="card mx-4 mt-3 p-4 text-center text-sm" aria-live="polite">
            {compass.status === "needs-permission" && (<><p className="mb-3 text-muted">{t("compassNeeds")}</p><button onClick={compass.start} className="min-h-11 rounded-full bg-brown px-6 py-2 font-semibold text-white">{t("enableCompass")}</button></>)}
            {compass.status === "denied" && (<><p className="mb-3 text-ink">{t("compassDenied")}</p><button onClick={compass.start} className="rounded-full bg-brown px-6 py-2 text-white">{t("retry")}</button></>)}
            {compass.status === "unsupported" && (<><p className="mb-3 text-ink">{t("compassUnsupported")}</p><button onClick={compass.start} className="rounded-full bg-brown px-6 py-2 text-white">{t("retry")}</button></>)}
            {compass.status === "idle" && <p className="text-muted">{t("compassNeeds")}</p>}
            {compass.status === "live" && <p className="text-muted">{t("faceHint")}</p>}
          </div>
        </>
      )}
    </main>
  );
}
