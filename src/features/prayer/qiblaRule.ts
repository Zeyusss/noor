/** How close counts as facing the Qibla. A phone's compass, with no calibration step, is not good to a few degrees: the
 * old 3-degree window claimed a precision the hardware cannot back, so the ring turns green within 10 instead, and the
 * screen says the compass is approximate rather than claiming the reader is facing the Kaaba. */
export const ALIGNED_DEG = 10;
/** `diff` is the signed difference between the phone's heading and the Qibla bearing, or null when there is no reading. */
export const isAligned = (diff: number | null) => diff !== null && Math.abs(diff) <= ALIGNED_DEG;
