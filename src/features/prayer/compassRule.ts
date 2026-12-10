// What the qibla screen may claim about a heading. The aim is not to make a phone compass accurate; it is to stop
// stating a direction with confidence the sensor cannot back. A wrong qibla the user cannot detect is the worst
// defect this screen can carry. Everything here is pure, so the rule is tested without a phone.

export type SensorTrust = "good" | "coarse" | "unstable" | "unverified" | "relative";

/** The accuracy the phone reports, in degrees, above which the reading is only a rough direction. */
export const COARSE_DEG = 15;
/** The arc the last readings cover, in degrees, above which the phone is being moved or the sensor is fighting a magnet. */
export const SHAKY_DEG = 20;

/** `accuracy` is null when the phone does not report one (Android does not); `spreadDeg` is null until enough readings
 * have arrived to tell whether the heading is steady; `relativeOnly` means the platform gave a heading that is not tied
 * to north at all, which can never point at the Qibla. */
export function trustOf(o: { accuracy: number | null; spreadDeg: number | null; relativeOnly: boolean }): SensorTrust {
  if (o.relativeOnly) return "relative";
  if (o.spreadDeg !== null && o.spreadDeg > SHAKY_DEG) return "unstable";
  if (o.accuracy === null) return "unverified";
  return o.accuracy <= COARSE_DEG ? "good" : "coarse";
}

/** True only for the one state where the needle may be drawn without a caveat. */
export const confident = (t: SensorTrust) => t === "good";

/** The smallest arc that holds every reading, in degrees: 0 when they all agree, near 360 when they are all over the
 * dial. Null until there are enough readings to mean anything. */
export function spread(angles: number[]): number | null {
  if (angles.length < 3) return null;
  const a = angles.map((x) => ((x % 360) + 360) % 360).sort((p, q) => p - q);
  let gap = 360 - a[a.length - 1] + a[0];
  for (let i = 1; i < a.length; i++) gap = Math.max(gap, a[i] - a[i - 1]);
  return Math.round((360 - gap) * 10) / 10;
}
