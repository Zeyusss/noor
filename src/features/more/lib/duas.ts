// Quran supplications: only the references (surah, ayah) are listed here. The Arabic text of each one is read from the bundled Quran data.
export const DUA_REFS: [number, number][] = [
  [2, 127], [2, 128], [2, 201], [2, 250], [2, 286], [3, 8], [3, 16], [3, 147], [3, 193], [7, 23], [14, 40], [14, 41], [17, 24], [17, 80],
  [18, 10], [20, 25], [20, 114], [21, 83], [21, 87], [23, 97], [23, 98], [23, 118], [25, 74], [27, 19], [40, 7], [46, 15], [59, 10], [66, 8],
];
export const duaOfToday = () => DUA_REFS[Math.floor(Date.now() / 864e5) % DUA_REFS.length];

