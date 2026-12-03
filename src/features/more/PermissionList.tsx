import { useEffect, useState } from "react";
import { useL } from "../../shared/components/SubPage";
import { askNotifications, batteryUnrestricted, isNative, openAppSettings, openBattery, openExactSettings, permissionState } from "../prayer/native";

type Geo = "granted" | "denied" | "prompt" | "unknown";

/** Every permission the Android app uses: what it is for, its state, and a button to grant it or open the system setting. Nothing is requested here that the app did not already use. */
export function PermissionList() {
  const { L } = useL();
  const [perm, setPerm] = useState<{ notifications: string; exact: boolean } | null>(null);
  const [battery, setBattery] = useState<boolean | null>(null);
  const [geo, setGeo] = useState<Geo>("unknown");
  const refresh = () => {
    if (!isNative) return;
    permissionState().then(setPerm).catch(() => {});
    batteryUnrestricted().then(setBattery).catch(() => {});
    try { navigator.permissions?.query({ name: "geolocation" as PermissionName }).then((r) => setGeo(r.state as Geo)).catch(() => {}); } catch { /* not supported */ }
  };
  useEffect(() => {
    refresh();
    const v = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", v);
    return () => document.removeEventListener("visibilitychange", v);
  }, []);

  type Item = { k: string; title: string; why: string; state: string; ok: boolean | null; btn?: string; act?: () => void };
  const asked = (st: string | undefined) => st === "granted" ? L("مسموح", "Allowed") : st === "denied" ? L("مرفوض", "Refused") : L("لم تُطلب بعد", "Not asked yet");
  const items: Item[] = [
    { k: "notif", title: L("الإشعارات", "Notifications"), why: L("لإظهار الأذان والتذكيرات في وقتها. الأذان والتنبيه المنطوق قبل الصلاة يعملان بصوت المنبّه، فيُسمعان حتى لو الهاتف على الصامت (يلزم أن يكون صوت المنبّه مرفوعًا).", "To show the adhan and reminders on time. The adhan and the spoken heads-up play on the alarm volume, so you hear them even on silent (keep the alarm volume up)."),
      state: asked(perm?.notifications), ok: perm ? perm.notifications === "granted" : null, btn: L("سماح", "Allow"),
      act: () => { askNotifications().then((g) => { if (!g) openAppSettings(); refresh(); }).catch(() => openAppSettings()); } },
    { k: "exact", title: L("المنبّهات الدقيقة", "Exact alarms"), why: L("ليبدأ الأذان في الدقيقة المحددة دون تأخير.", "So the adhan starts on the exact minute."),
      state: perm ? (perm.exact ? L("مسموح", "Allowed") : L("غير مسموح", "Not allowed")) : "", ok: perm ? perm.exact : null, btn: L("فتح الإعداد", "Open setting"), act: () => { openExactSettings().catch(() => {}); } },
    { k: "battery", title: L("البطارية بدون قيود", "Unrestricted battery"), why: L("حتى لا يؤخر الهاتف الأذان وهو مقفول (شاومي وأوبو وسامسونج).", "So the phone does not delay the adhan while locked (Xiaomi, Oppo, Samsung)."),
      state: battery === null ? "" : battery ? L("بدون قيود", "Unrestricted") : L("بقيود", "Restricted"), ok: battery, btn: L("فتح الإعداد", "Open setting"), act: () => openBattery() },
    { k: "geo", title: L("الموقع التقريبي", "Approximate location"), why: L("اختياري. لتحديد مدينتك للمواقيت والقبلة، ولا يغادر هاتفك. يمكنك اختيار مدينة بدله.", "Optional. To find your city for prayer times and Qibla; it never leaves your phone. You can pick a city instead."),
      state: geo === "granted" ? L("مسموح", "Allowed") : geo === "denied" ? L("مرفوض", "Refused") : geo === "prompt" ? L("لم يُطلب بعد", "Not asked yet") : L("يُطلب عند أول استخدام", "Asked on first use"),
      ok: geo === "granted" ? true : geo === "denied" ? false : null, btn: L("إعدادات التطبيق", "App settings"), act: () => openAppSettings() },
  ];
  const auto: [string, string][] = [
    [L("الإنترنت", "Internet"), L("لبثّ التلاوة وتحميلها.", "To stream and download recitation.")],
    [L("الاهتزاز", "Vibration"), L("اهتزاز خفيف في السبحة والتنبيهات.", "A light buzz in the tasbih and alerts.")],
    [L("تشغيل صوت في الخلفية", "Background audio"), L("لتشغيل الأذان والذكر المنطوق والشاشة مقفولة.", "To play the adhan and spoken dhikr with the screen locked.")],
    [L("إبقاء الهاتف مستيقظًا لحظة التنبيه", "Stay awake at alert time"), L("ليكتمل صوت الأذان دون انقطاع.", "So the adhan plays through without cutting off.")],
    [L("العمل بعد إعادة التشغيل", "Run after restart"), L("لإعادة ضبط المنبّهات بعد إعادة تشغيل الهاتف.", "To set the alarms again after the phone restarts.")],
  ];
  const ua = navigator.userAgent;
  const oem: "xiaomi" | "oppo" | "samsung" | null = !isNative ? null : /xiaomi|redmi|poco|\bmiui\b|\bmi \d/i.test(ua) ? "xiaomi" : /oppo|realme|\bRMX\d|\bCPH\d/i.test(ua) ? "oppo" : /\bSM-[A-Z]\d|\bsamsung\b/i.test(ua) ? "samsung" : null;
  const oemSteps: Record<string, [string, string]> = {
    xiaomi: [L("شاومي / ريدمي / بوكو", "Xiaomi / Redmi / POCO"), L("اضغط مطوّلًا على أيقونة التطبيق ثم «معلومات التطبيق»: فعّل «التشغيل التلقائي» (Autostart)، واجعل «توفير البطارية» بلا قيود، وثبّت التطبيق في قائمة التطبيقات الأخيرة حتى لا يُغلق.", "Long-press the app icon, App info: turn on Autostart, set Battery saver to No restrictions, and lock the app in recents so it is not killed.")],
    oppo: [L("أوبو / ريلمي", "Oppo / Realme"), L("الإعدادات > البطارية > إدارة بطارية التطبيقات > نور: اسمح بالنشاط في الخلفية وبالتشغيل التلقائي، وثبّت التطبيق في قائمة التطبيقات الأخيرة.", "Settings > Battery > App battery management > Noor: allow background activity and auto-launch, and lock the app in recents.")],
    samsung: [L("سامسونج", "Samsung"), L("الإعدادات > التطبيقات > نور > البطارية > «بلا قيود»، ومن إعدادات البطارية أضِف نور إلى «التطبيقات التي لا تنام أبدًا».", "Settings > Apps > Noor > Battery > Unrestricted, and in the battery settings add Noor to Never sleeping apps.")],
  };
  const badge = (ok: boolean | null, text: string) => text ? <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${ok === true ? "bg-green/10 text-green" : ok === false ? "bg-gold/25 text-[#7a4a10]" : "bg-beige text-muted"}`}>{text}</span> : null;
  return (
    <div className="space-y-2.5">
      {items.map((it) => (
        <div key={it.k} className="rounded-2xl border border-line bg-card p-3">
          <div className="flex items-start justify-between gap-2"><span className="text-sm font-bold text-ink">{it.title}</span>{badge(it.ok, it.state)}</div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{it.why}</p>
          {it.ok !== true && it.act && <button type="button" onClick={it.act} className="mt-2 min-h-10 rounded-full bg-brown px-4 text-sm font-bold text-white">{it.btn}</button>}
        </div>))}
      {oem && (
        <div className="rounded-2xl border border-line bg-card p-3">
          <p className="text-sm font-bold text-ink">{L("مهم لهاتفك", "Important for your phone")}: {oemSteps[oem][0]}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{oemSteps[oem][1]}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{L("أسماء القوائم تختلف حسب إصدار النظام؛ إن لم تجد الخطوة كما هي، فابحث عنها في الإعدادات باسم قريب.", "Menu names differ by system version; if a step is not exactly there, look for a similar name in Settings.")}</p>
          <button type="button" onClick={() => openAppSettings()} className="mt-2 min-h-10 rounded-full bg-brown px-4 text-sm font-bold text-white">{L("فتح إعدادات التطبيق", "Open app settings")}</button>
        </div>)}
      <div className="rounded-2xl border border-line bg-card p-3">
        <p className="text-sm font-bold text-ink">{L("تُمنح تلقائيًا عند التثبيت", "Granted automatically at install")}</p>
        <p className="mt-0.5 text-xs text-muted">{L("لا تسألك أندرويد عنها ولا تحتاج إلى زر.", "Android does not ask about these and no button is needed.")}</p>
        <ul className="mt-2 space-y-1.5">{auto.map(([t, w]) => <li key={t} className="text-xs leading-relaxed"><b className="text-ink">{t}:</b> <span className="text-muted">{w}</span></li>)}</ul>
      </div>
    </div>
  );
}
