/** The report of alerts that came due and never rang: an adhan the phone stopped, or reminders that never arrived. It is
 * kept on the phone until the user has seen it, because closing the app used to erase the one thing that said a reminder
 * was missed. Pure, so the rule is tested without a phone. */
export interface MissedAlerts { adhan: { n: number; prayer: string } | null; reminders: number }
export const NO_MISSED: MissedAlerts = { adhan: null, reminders: 0 };

/** What the report becomes after a sync: a fresh count replaces the old one, a sync that finds nothing keeps what the user
 * has not seen yet, and a fresh adhan count does not wipe an unseen reminder count (or the other way round). */
export function mergeMissed(prev: MissedAlerts, r: { missed?: number; missedPrayer?: string; missedReminders?: number }): MissedAlerts {
  const n = r.missed ?? 0, reminders = r.missedReminders ?? 0;
  if (n <= 0 && reminders <= 0) return prev;
  return { adhan: n > 0 ? { n, prayer: r.missedPrayer ?? "" } : prev.adhan, reminders: reminders > 0 ? reminders : prev.reminders };
}
