/** A value that sits inside Arabic prose (a number, a sign, a range, a time, a coordinate) wrapped so the browser lays it
 * out left to right. Without this an RTL paragraph moves the neutral characters around: "±5°" comes out as "5°±" and
 * "30.04, 31.24" comes out reversed. The marks are invisible; the order is the same in both languages. */
export const ltr = (v: string | number) => "\u2066" + String(v) + "\u2069";

/** Arabic-Indic digits for a count inside Arabic prose. Coordinates and phone numbers stay Latin, but a count or a verse
 * number that sits in an Arabic sentence is written the way the rest of the screen writes it. */
export const arNum = (v: string | number) => String(v).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
