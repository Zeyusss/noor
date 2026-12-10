import BackButton from "../../shared/components/BackButton";
import { useEffect, useRef, useState } from "react";
import { qiblaService } from "../quran/quranService";
import { useCompass } from "./useCompass";
import CompassDial from "./CompassDial";
import { ALIGNED_DEG, isAligned } from "./qiblaRule";
import { confident, trustOf, type SensorTrust } from "./compassRule";
import { ltr } from "../../shared/lib/bidi";
import CityPicker from "./CityPicker";
import { cityLabel } from "./cities";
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
  const loc: Loc = ps.loc ? (qibla === null ? { status: "loading" } : { status: "ready", lat: ps.loc.lat, lon: ps.loc.lon, qibla, city: cityLabel(ps.loc, lang) }) : { status: "none" };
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
  const live = compass.status === "live" && raw !== null && !!ready;
  const diff = live && ready ? ((ready.qibla - raw! + 540) % 360) - 180 : null; // + means turn right
  const aligned = isAligned(diff);
  // What the screen may claim: a steady, backed reading, or a plain statement that it cannot be trusted.
  const trust: SensorTrust = trustOf({ accuracy: compass.accuracy, spreadDeg: compass.spreadDeg, relativeOnly: compass.status === "relative" });
  const sure = compass.status === "live" && confident(trust);
  const wasAligned = useRef(false);
  useEffect(() => { if (aligned && !wasAligned.current) navigator.vibrate?.(40); wasAligned.current = aligned; }, [aligned]);
  const ar = lang === "ar";
  const nf = (n: number) => Math.round(n).toLocaleString(ar ? "ar-EG" : "en-US", { useGrouping: false });

  return (
    <main className="flex-1 pb-6">
      <header className="relative px-6 pb-3 pt-8 text-center">
        <BackButton to="/" className="absolute start-4 top-8" />
        <h1 className="page-title">{t("qiblaTitle")}</h1>
        <button onClick={() => setChange((v) => !v)} aria-label={t("qiblaChangeCity")} className="mx-auto mt-1 inline-flex items-center gap-1.5 min-h-11 rounded-full border border-gold/40 bg-card px-4 py-1 text-xs text-brown">
          <Pin />{loc.status === "loading" ? t("locating") : ready ? (ready.city ?? ltr(`${ready.lat.toFixed(2)}, ${ready.lon.toFixed(2)}`)) : t("yourCity")}
        </button>
      </header>

      {(loc.status === "none" || change) && (
        <div className="card mx-4 mb-3 p-3">
          <p className="mb-2 text-center text-sm text-ink">{t("qiblaPickCity")}</p>
          <CityPicker compact onDone={() => setChange(false)} />
        </div>
      )}

      <section className={`px-6 transition-opacity ${ready ? "" : "opacity-40"}`}>
        <CompassDial aligned={aligned && sure} heading={heading} qibla={ready?.qibla ?? 0} confident={sure} labels={lang === "ar" ? ["شمال", "شرق", "جنوب", "غرب"] : ["N", "E", "S", "W"]} />
      </section>

      {ready && (
        <>
          <div className="mx-4 mt-5 grid grid-cols-2 gap-3">
            <div className="card p-3 text-center">
              <p className="text-xs text-muted">{t("dirCard")}</p>
              <p className="text-xl font-bold text-ink" dir="ltr">{ltr(`${nf(ready.qibla)}°`)}</p>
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
            {compass.status === "relative" && (<><p className="mb-3 text-ink">{ar ? "الهاتف بيدّي اتجاه نسبي مش مربوط بالشمال، فمش هينفع تحدّد بيه القبلة." : "This phone reports a relative heading that is not tied to north, so it cannot show the Qibla."}</p><button onClick={compass.start} className="rounded-full bg-brown px-6 py-2 text-white">{t("retry")}</button></>)}
            {compass.status === "live" && diff !== null && !sure && (
              <div>
                <p className="text-base font-bold text-ink">
                  {trust === "unstable"
                    ? (ar ? "قراءة البوصلة متقلبة. ثبّت الهاتف بعيد عن المعادن، وحرّكه على شكل ٨ مرة، وبعدها اقرأ الاتجاه." : "The compass keeps jumping. Hold the phone still and away from metal, move it in a figure 8 once, then read the direction.")
                    : trust === "coarse"
                      ? (ar ? `دقة البوصلة ${ltr(`±${nf(compass.accuracy!)}°`)}، فالاتجاه تقريبي. راجع ناحية القبلة بنفسك.` : `The compass is accurate to about ${ltr(`±${nf(compass.accuracy!)}°`)}, so this direction is rough. Check the Qibla direction yourself.`)
                      : (ar ? "الهاتف مش بيقول دقة بوصلته، فالاتجاه ده تقدير مش قياس. راجع ناحية القبلة بنفسك." : "This phone does not report how accurate its compass is, so this is an estimate, not a measurement. Check the Qibla direction yourself.")}
                </p>
                <p className="mt-1 text-xs text-muted" dir="ltr">{ar ? "اتجاه الهاتف" : "Phone heading"} <span className="inline-block min-w-[2.6em] text-center tabular-nums">{ltr(`${nf(raw!)}°`)}</span> · {ar ? "القبلة" : "Qibla"} <span className="inline-block min-w-[2.6em] text-center tabular-nums">{ltr(`${nf(ready!.qibla)}°`)}</span></p>
              </div>
            )}
            {compass.status === "live" && diff !== null && sure && (
              <div>
                <p className={`text-base font-bold ${aligned ? "text-green" : "text-ink"}`}>
                  {aligned ? (ar ? "قريب من اتجاه القبلة. بوصلة الهاتف تقريبية، فتأكد من الاتجاه بعينك." : "Close to the Qibla. A phone compass is approximate, so check the direction with your eyes.")
                    : diff > 0 ? (ar ? `لفّ الهاتف يمينًا ${ltr(`${nf(diff)}°`)}` : `Turn right ${nf(diff)}°`) : (ar ? `لفّ الهاتف يسارًا ${ltr(`${nf(-diff)}°`)}` : `Turn left ${nf(-diff)}°`)}
                </p>
                <p className="mt-1 text-xs text-muted" dir="ltr">{ar ? "اتجاه الهاتف" : "Phone heading"} <span className="inline-block min-w-[2.6em] text-center tabular-nums">{ltr(`${nf(raw!)}°`)}</span> · {ar ? "القبلة" : "Qibla"} <span className="inline-block min-w-[2.6em] text-center tabular-nums">{ltr(`${nf(ready!.qibla)}°`)}</span>{compass.accuracy !== null ? ` · ${ar ? "دقة القراءة" : "reading"} ${ltr(`±${nf(compass.accuracy)}°`)}` : ""}</p>
              </div>
            )}
          </div>

          <div className="card mx-4 mt-3 p-4 text-sm">
            <h2 className="mb-2 font-bold text-brown">{ar ? "كيف تستخدم البوصلة" : "How to use the compass"}</h2>
            <ul className="space-y-1.5 text-xs leading-relaxed text-ink">
              <li>{ar ? "١. أمسك الهاتف مسطّحًا (أفقيًا) وبعيدًا عن المعادن والمغناطيس والغطاء المغناطيسي." : "1. Hold the phone flat and away from metal, magnets and magnetic cases."}</li>
              <li>{ar ? "٢. المثلث الثابت في الأعلى يمثل اتجاه أعلى الهاتف. أدر الهاتف حتى تصبح رسمة الكعبة تحته." : "2. The fixed triangle on top is where the phone points. Turn until the Kaaba icon sits under it."}</li>
              <li>{ar ? `٣. عند الاقتراب من الاتجاه (${nf(ALIGNED_DEG)} درجات أو أقل) يتحول الإطار للأخضر ويهتز الهاتف اهتزازة خفيفة.` : `3. When you are within ${ALIGNED_DEG} degrees the ring turns green and the phone buzzes briefly.`}</li>
              <li>{ar ? "٤. إذا لم يكن الاتجاه دقيقًا: حرّك الهاتف في الهواء على شكل الرقم ٨ عدة مرات لمعايرة الحساس." : "4. If it seems off, move the phone in a figure 8 in the air a few times to calibrate the sensor."}</li>
            </ul>
          </div>
        </>
      )}
    </main>
  );
}
