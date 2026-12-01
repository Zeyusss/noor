import { Link } from "react-router-dom";
import { AlertHealthBanner } from "./NativeAlerts";
import { isNative, nativePrefs, normPrefs } from "./native";
import BackButton from "../../shared/components/BackButton";
import { useEffect, useState } from "react";
import { METHODS, PRAYERS, dayKey, ddmmyyyy, fetchDay, fmtLeft, fmtTime, nextPrayer, prayerStore, usePrayerStore, type Day } from "./prayer";
import { IconPin } from "../../shared/components/Icons";
import CityPicker from "./CityPicker";
import { cityLabel } from "./cities";
import { useI18n } from "../../shared/i18n/index";

const nameKey = { Fajr: "pFajr", Sunrise: "pSunrise", Dhuhr: "pDhuhr", Asr: "pAsr", Maghrib: "pMaghrib", Isha: "pIsha" } as const;

export default function Prayer() {
  const { t, lang } = useI18n();
  const s = usePrayerStore();
  const [pick, setPick] = useState(false);
  const alertsOn = normPrefs(nativePrefs.use()).on;
  const [net, setNet] = useState<"ok" | "loading" | "failed">("loading");
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(id); }, []);

  // fetch today and tomorrow for the saved place and method; saved copies keep the screen working offline
  const key = s.loc ? `${s.loc.lat},${s.loc.lon},${s.method}` : "";
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!s.loc) return;
    const ctl = new AbortController(); setNet("loading");
    Promise.all([0, 1].map((o) => fetchDay(s.loc!, s.method, ddmmyyyy(o), ctl.signal))).then(() => setNet("ok")).catch((e) => { if (e?.name !== "AbortError") setNet("failed"); });
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const today: Day | undefined = s.loc ? s.days[dayKey(s.loc, s.method, ddmmyyyy(0))] : undefined;
  const tomorrow: Day | undefined = s.loc ? s.days[dayKey(s.loc, s.method, ddmmyyyy(1))] : undefined;
  const next = today ? nextPrayer(today, tomorrow) : null;
  const nf = (x: string) => (lang === "ar" ? x.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : x);
  const methodLabel = (m: (typeof METHODS)[number]) => (lang === "ar" ? m.ar : m.en);

  return (
    <main className="flex-1 pb-8">
      <header className="relative px-4 pb-2 pt-5 text-center">
        <BackButton to="/" />
        <h1 className="page-title pt-1">{t("prayerTitle")}</h1>
        {s.loc && (
          <span className="mx-auto mt-1 inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-card px-3 py-1 text-sm text-brown">
            <IconPin className="size-4" />{cityLabel(s.loc, lang) ?? `${s.loc.lat.toFixed(2)}, ${s.loc.lon.toFixed(2)}`}
          </span>
        )}
        {today && <p className="mt-2 text-xs text-muted">{nf(today.hijri.day)} {lang === "ar" ? today.hijri.month.ar : today.hijri.month.en} {nf(today.hijri.year)}</p>}
      </header>
      <AlertHealthBanner />

      {!s.loc && (
        <div className="card mx-4 mt-4 p-5">
          <p className="mb-3 text-center text-ink">{lang === "ar" ? "اختر مدينتك لحساب مواقيت الصلاة. نحتاج اسم المدينة فقط، ولا حاجة إلى إذن الموقع." : "Pick your city to calculate prayer times. Only the city name is needed, no location permission."}</p>
          <CityPicker />
        </div>
      )}

      {s.loc && !today && (net === "failed"
        ? <div className="card m-4 p-6 text-center"><p className="mb-3 text-muted">{t("prayerFailed")}</p><button onClick={() => setAttempt((n) => n + 1)} className="rounded-full bg-brown px-6 py-2 text-white">{t("retry")}</button></div>
        : <div role="status" aria-label={t("loading")} className="space-y-3 p-4">{[0, 1, 2].map((i) => <div key={i} className="card h-16 animate-pulse" />)}</div>)}

      {today && next && (
        <>
          <section className="pat-card mx-4 mt-3 rounded-[var(--radius-card)] px-6 py-6 text-center" aria-label={t("nextPrayer")}>
            <p className="text-sm" style={{ color: "#dcc596" }}>{t("nextPrayer")}{next.tomorrow ? (lang === "ar" ? " · غدًا" : " · tomorrow") : ""}</p>
            <p className="kufi text-4xl" style={{ color: "#f0c874" }}>{t(nameKey[next.name])}</p>
            <p className="text-xl">{fmtTime(next.time, lang)}</p>
            <p className="mt-1 text-sm opacity-90">{t("inTime")} {fmtLeft(next.left, lang)}</p>
          </section>
          <ul className="mx-4 mt-3 space-y-2">
            {PRAYERS.map((p) => {
              const on = next.name === p && !next.tomorrow;
              return (
                <li key={p} className={`flex items-center justify-between rounded-[var(--radius-card)] border px-4 py-3 ${on ? "border-gold bg-gold/15" : "card"}`} aria-current={on ? "true" : undefined}>
                  <span className={`font-bold ${on ? "text-brown" : "text-ink"}`}>{t(nameKey[p])}</span>
                  <span className="font-semibold text-ink" dir="ltr">{fmtTime(today.timings[p], lang)}</span>
                </li>
              );
            })}
          </ul>
          {net === "failed" && <p role="status" className="mx-4 mt-2 text-center text-xs text-muted">{t("prayerOfflineNote")}</p>}
        </>
      )}

      {s.loc && (
        <section className="card mx-4 mt-4 space-y-3 p-4">
          <label className="block text-sm">{t("prayerMethod")}
            <select value={s.method} onChange={(e) => prayerStore.setMethod(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-gold/40 bg-card px-3 py-2 text-sm text-ink">
              {METHODS.map((m) => <option key={m.id} value={m.id}>{methodLabel(m)}</option>)}
            </select>
          </label>
          <button onClick={() => setPick((v) => !v)} className="min-h-11 w-full rounded-full border border-gold/40 py-2 text-sm font-semibold text-brown">
            {lang === "ar" ? "تغيير المدينة" : "Change city"}
          </button>
          {pick && <CityPicker onDone={() => setPick(false)} />}
          {isNative ? (
            <div className="space-y-2 text-center">
              <p className="text-xs text-muted">{alertsOn
                ? (lang === "ar" ? "تنبيهات الأذان مفعّلة. يُرفع الأذان في وقته حتى لو كان التطبيق مغلقًا. يمكنك تغيير الصوت من الإعدادات." : "Adhan alerts are on. The adhan rings on time even when the app is closed. You can change the voice in Settings.")
                : (lang === "ar" ? "الأذان غير مفعّل. فعّله من الإعدادات > الأذان والتنبيهات ليُرفع في وقته حتى لو كان التطبيق مغلقًا." : "The adhan is off. Turn it on in Settings > Adhan and alerts, and it rings on time even when the app is closed.")}</p>
              <Link to="/more/settings" className="inline-flex min-h-11 items-center justify-center rounded-full border border-gold/40 px-5 text-sm font-semibold text-brown">{alertsOn ? (lang === "ar" ? "إعدادات الأذان" : "Adhan settings") : (lang === "ar" ? "تفعيل الأذان" : "Turn on the adhan")}</Link>
            </div>
          ) : <p className="text-center text-xs text-muted">{t("prayerNoAdhan")}</p>}
        </section>
      )}
    </main>
  );
}
