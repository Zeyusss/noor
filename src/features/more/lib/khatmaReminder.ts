import { isNative } from "../../prayer/native";
import { arNum } from "../../../shared/lib/bidi";
import { makeStore } from "../../../shared/lib/store";
import { quranService } from "../../quran/quranService";
import { dayDate, pagesOf, planToday, portion, type Plan } from "./khatma";

// Daily reminder for the khatma. Uses local notifications, scheduled 30 days ahead each time the app opens or the plan changes.
// The ids sit in their own block, apart from every prayer and dhikr alert.
// own id block (see the map in ../../prayer/alertList), and the block this file used before the move, so a reminder saved by an
// older build is cancelled rather than left to ring
const KH = 2000000000, LEGACY = 1900000000, BLOCK = 1000, AHEAD = 30;
const lang = () => (localStorage.getItem("qk.lang") === "en" ? "en" : "ar");
const plugin = async () => ({ LN: (await import("@capacitor/local-notifications")).LocalNotifications });

/** What happened the last time the reminder was synced, so the Khatma screen can say it when it did not get set. */
export type KhatmaReminderState = "ok" | "off" | "no-list" | "no-permission" | "failed";
export const khatmaReminderState = makeStore<KhatmaReminderState>("qk.khatmastate", "ok");

/** Which notice the Khatma screen shows about the reminder, if any. Pure, so the rule is tested without a phone. */
export function khatmaNotice(state: KhatmaReminderState, on: boolean, native: boolean, permission: string | null): "no-list" | "no-permission" | null {
  if (!on || !native) return null;
  if (state === "no-list") return "no-list";
  if (permission !== null && permission !== "granted") return "no-permission";
  return null;
}

export async function syncKhatmaReminder(plan: Plan | null, names: string[] | null, counts: number[] | null): Promise<KhatmaReminderState> {
  if (!isNative) return "off";
  const { LN } = await plugin();
  const pendingNow = async () => {
    try { return (await LN.getPending()).notifications.filter((n) => (n.id >= KH && n.id < KH + BLOCK) || (n.id >= LEGACY && n.id < LEGACY + BLOCK)); } catch { return []; }
  };
  // the reminder is off or the plan is gone: nothing should stay scheduled
  if (!plan || !plan.remind?.on) {
    const pending = await pendingNow();
    if (pending.length) await LN.cancel({ notifications: pending.map((n) => ({ id: n.id })) }).catch(() => {});
    return "off";
  }
  // the surah list is not here yet (first run without a connection). Fetch it here rather than giving up: the old list must not
  // be cancelled before a new one can be built, or the reminder disappears and nothing takes its place.
  if (!names || !counts) {
    try { const s = await quranService.listSurahs(); names = s.map((x) => x.name); counts = s.map((x) => x.numberOfAyahs); } catch { return "no-list"; }
  }
  if ((await LN.checkPermissions()).display !== "granted") return "no-permission";
  const [h, m] = plan.remind.t.split(":").map(Number), ar = lang() === "ar", now = Date.now(), di0 = planToday(plan), set = new Set(plan.done);
  const items = [];
  for (let k = 0; k < AHEAD; k++) {
    const d = new Date(); d.setHours(h, m, 0, 0); d.setDate(d.getDate() + k);
    if (d.getTime() <= now) continue;
    const di = Math.round((new Date(new Date(d).setHours(0, 0, 0, 0)).getTime() - dayDate(plan, 0).getTime()) / 864e5);
    if (di < 0 || di >= plan.days || (k === 0 && di === di0 && set.has(di))) continue;
    const pt = portion(counts, plan.days, di), nm = (n: number) => names[n - 1];
    items.push({ id: KH + di, schedule: { at: d, allowWhileIdle: true }, title: ar ? "ورد اليوم" : "Today's reading",
      body: ar ? `${nm(pt.from.surah)} ${arNum(pt.from.ayah)} إلى ${nm(pt.to.surah)} ${arNum(pt.to.ayah)} · حوالي ${arNum(pagesOf(pt.count))} صفحة` : `${nm(pt.from.surah)} ${pt.from.ayah} to ${nm(pt.to.surah)} ${pt.to.ayah} · about ${pagesOf(pt.count)} pages`, smallIcon: "ic_stat_noor" });
  }
  // schedule first, then drop only the ones this plan no longer uses: a failure in between leaves the old reminder in place
  const keep = new Set(items.map((i) => i.id));
  const stale = (await pendingNow()).filter((n) => !keep.has(n.id));
  if (stale.length) await LN.cancel({ notifications: stale.map((n) => ({ id: n.id })) }).catch(() => {});
  if (items.length) await LN.schedule({ notifications: items });
  return "ok";
}
