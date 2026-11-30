export interface Asma { name: string; transliteration: string; number: number; en: { meaning: string } }
export async function loadAsma(): Promise<Asma[]> {
  const key = "qk.asma";
  try {
    const res = await fetch("https://api.aladhan.com/v1/asmaAlHusna", { signal: AbortSignal.timeout(10000) });
    const j = await res.json();
    if (!res.ok || j.code !== 200) throw new Error("asma");
    try { localStorage.setItem(key, JSON.stringify(j.data)); } catch { /* full */ }
    return j.data as Asma[];
  } catch (e) {
    const hit = localStorage.getItem(key);
    if (hit) return JSON.parse(hit) as Asma[];
    throw e;
  }
}
