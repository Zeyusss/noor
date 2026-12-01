import { isNative } from "../../prayer/native";
import { dayDate, pagesOf, planToday, portion, type Plan } from "./khatma";

// Daily reminder for the khatma. Uses local notifications, scheduled 30 days ahead each time the app opens or the plan changes.
// Ids start at KH so they never clash with prayer alerts.
const KH = 1900000000, AHEAD = 30;
const lang = () => (localStorage.getItem("qk.lang") === "en" ? "en" : "ar");
const plugin = async () => ({ LN: (await import("@capacitor/local-notifications")).LocalNotifications });

export async function syncKhatmaReminder(plan: Plan | null, names: string[] | null, counts: number[] | null) {
  if (!isNative) return;
  const { LN } = await plugin();
  try { const pending = (await LN.getPending()).notifications.filter((n) => n.id >= KH); if (pending.length) await LN.cancel({ notifications: pending.map((n) => ({ id: n.id })) }); } catch { /* nothing pending */ }
  if (!plan || !plan.remind?.on || !names || !counts) return;
  if ((await LN.checkPermissions()).display !== "granted") return;
  const [h, m] = plan.remind.t.split(":").map(Number), ar = lang() === "ar", now = Date.now(), di0 = planToday(plan), set = new Set(plan.done);
  const items = [];
  for (let k = 0; k < AHEAD; k++) {
    const d = new Date(); d.setHours(h, m, 0, 0); d.setDate(d.getDate() + k);
    if (d.getTime() <= now) continue;
    const di = Math.round((new Date(new Date(d).setHours(0, 0, 0, 0)).getTime() - dayDate(plan, 0).getTime()) / 864e5);
    if (di < 0 || di >= plan.days || (k === 0 && di === di0 && set.has(di))) continue;
    const pt = portion(counts, plan.days, di), nm = (n: number) => names[n - 1];
    items.push({ id: KH + di, schedule: { at: d, allowWhileIdle: true }, title: ar ? "ورد اليوم" : "Today's reading",
      body: ar ? `${nm(pt.from.surah)} ${pt.from.ayah} ← ${nm(pt.to.surah)} ${pt.to.ayah} · حوالي ${pagesOf(pt.count)} صفحة` : `${nm(pt.from.surah)} ${pt.from.ayah} to ${nm(pt.to.surah)} ${pt.to.ayah} · about ${pagesOf(pt.count)} pages`, smallIcon: "ic_stat_noor" });
  }
  if (items.length) await LN.schedule({ notifications: items });
}
