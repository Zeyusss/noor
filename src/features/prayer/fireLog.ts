/** One alert that fired on the phone: when it was due, when it actually fired, and what the phone was doing then. */
export type FireRow = { due: number; fired: number; kind: string; prayer: string; idle: boolean; screenOn: boolean };
/** Reads the phone's own log of the alerts that fired, newest first, exactly as the phone wrote it. Anything malformed is
 * dropped instead of drawn: a line from another build must not break the list. */
export function parseFireLog(raw: string): FireRow[] {
  return (raw || "").split("\n").map((l) => l.split("\t"))
    .filter((f) => f.length === 6 && /^\d+$/.test(f[0]) && /^\d+$/.test(f[1]) && f[2] !== ARM_FAIL)
    .map((f) => ({ due: Number(f[0]), fired: Number(f[1]), kind: f[2], prayer: f[3], idle: f[4] === "1", screenOn: f[5] === "1" }));
}
/** A time the phone tried to arm the next alert and could not: when, why, and how many alerts the list held. It shares
 * the fired-alert file, so `due` carries the count rather than a time, and it is kept out of the alert list above. */
export type ArmFailure = { at: number; error: string; count: number };
export const ARM_FAIL = "armfail";
export function parseArmFailures(raw: string): ArmFailure[] {
  return (raw || "").split("\n").map((l) => l.split("\t"))
    .filter((f) => f.length === 6 && /^\d+$/.test(f[0]) && /^\d+$/.test(f[1]) && f[2] === ARM_FAIL)
    .map((f) => ({ at: Number(f[1]), error: f[3] || "unknown", count: Number(f[0]) }));
}
/** How many of the stored alerts the screen draws. The phone keeps about a week (AdhanFireLog.KEEP) so that a reminder
 * that never arrived is still visible days later; drawing every one of them on a phone is not worth it. */
export const FIRE_ROWS_SHOWN = 60;
/** The newest rows, which is what the phone writes first. */
export const shownFireRows = <T,>(rows: T[]): T[] => rows.slice(0, FIRE_ROWS_SHOWN);
