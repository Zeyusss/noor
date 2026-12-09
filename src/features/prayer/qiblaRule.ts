/** How close counts as facing the Qibla. A phone's compass, with no calibration step, is not good to a few degrees: the
 * old 3-degree window claimed a precision the hardware cannot back, so the ring turns green within 10 instead, and the
 * screen says the compass is approximate rather than claiming the reader is facing the Kaaba. */
export const ALIGNED_DEG = 10;
/** `diff` is the signed difference between the phone's heading and the Qibla bearing, or null when there is no reading. */
export const isAligned = (diff: number | null) => diff !== null && Math.abs(diff) <= ALIGNED_DEG;

/** The on-screen angle of the dial's north mark, in degrees clockwise from the top of the dial. The dial turns with the
 * phone, so north sits at -heading. Measured against the built screen at heading 136: north 223, east 312, south 45,
 * west 136, which is this rule plus the one-degree rounding of the label's box. */
export const northScreenAngle = (heading: number) => ((-heading % 360) + 360) % 360;
