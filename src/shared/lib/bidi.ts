/** A value that sits inside Arabic prose (a number, a sign, a range, a time, a coordinate) wrapped so the browser lays it
 * out left to right. Without this an RTL paragraph moves the neutral characters around: "±5°" comes out as "5°±" and
 * "30.04, 31.24" comes out reversed. The marks are invisible; the order is the same in both languages. */
export const ltr = (v: string | number) => "\u2066" + String(v) + "\u2069";
