import egypt from "../../data/egypt-cities.json";
import { prayerStore, type Loc } from "./prayer";

// City search: Egypt cities work offline from src/data/egypt-cities.json (GeoNames, CC BY 4.0, through the Open-Meteo Geocoding API:
// every Egyptian town with a recorded population of a thousand or more, plus the seat of every governorate and markaz, 230 places.
// The thirty-seven whose Arabic name GeoNames does not carry keep their Latin name, which is what the screen already shows for
// cities outside Egypt).
// Cities elsewhere use that API only while the user types a search (free, no key, https://open-meteo.com/en/docs/geocoding-api).
export interface City { name: string; sub: string; lat: number; lon: number; cc: string; tz?: string }

export const EGYPT: City[] = (egypt as { ar: string; en: string; lat: number; lon: number }[]).map((c) => ({ name: c.ar, sub: c.en, lat: c.lat, lon: c.lon, cc: "EG", tz: (c as { tz?: string }).tz }));

export async function searchCities(q: string, lang: string, signal?: AbortSignal): Promise<City[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=8&format=json&language=${lang === "ar" ? "ar" : "en"}&name=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error("search");
  const j = await res.json();
  return ((j.results ?? []) as { name: string; admin1?: string; country?: string; country_code?: string; latitude: number; longitude: number; timezone?: string }[]).map((r) => ({
    name: r.name, sub: [r.admin1, r.country].filter(Boolean).join("، "), lat: r.latitude, lon: r.longitude, cc: r.country_code ?? "", tz: r.timezone,
  }));
}

// Aladhan calculation method ids; the user can change the method in Settings
const METHOD_BY_COUNTRY: Record<string, number> = { EG: 5, SA: 4, TR: 13, US: 2, CA: 2, AE: 8, KW: 8, QA: 8, BH: 8, OM: 8, PK: 1, IN: 1, BD: 1 };

export function applyCity(c: City) {
  prayerStore.setLoc({ lat: c.lat, lon: c.lon, tz: c.tz, city: c.sub && c.cc !== "EG" ? `${c.name}، ${c.sub.split("، ").pop()}` : c.name });
  const m = METHOD_BY_COUNTRY[c.cc]; if (m) prayerStore.setMethod(m);
}

const km = (a: Loc, b: { lat: number; lon: number }) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
/** The saved city in the language of the screen: a city picked in Arabic shows as "Cairo" in English and the other way round. Cities outside the bundled list keep the name they were saved with. */
export function cityLabel(l: Loc | null | undefined, lang: string): string | null {
  const c = l?.city;
  if (!c) return null;
  const hit = EGYPT.find((e) => e.name === c || e.sub === c);
  if (hit) return lang === "ar" ? hit.name : hit.sub;
  if (c === "موقعك الحالي" || c === "Current location") return lang === "ar" ? "موقعك الحالي" : "Current location";
  return c;
}

/** Name for a position without asking any server: the nearest city of the bundled list when one is within 40 km. */
export function nearestCityName(l: Loc, lang: string): string {
  let best: City | null = null, d = 40;
  for (const c of EGYPT) { const k = km(l, c); if (k < d) { d = k; best = c; } }
  return best ? (lang === "ar" ? best.name : best.sub) : lang === "ar" ? "موقعك الحالي" : "Current location";
}

/** Optional: ask the device for its position (this is the only place that triggers the browser permission prompt). The position stays on the device. */
export function locateMe(lang: string): Promise<Loc> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    // the browser timeout only starts after the permission answer, so this guard makes sure the button never hangs
    const guard = setTimeout(() => reject(new Error("failed")), 30000);
    navigator.geolocation.getCurrentPosition(
      (p) => { clearTimeout(guard); const l: Loc = { lat: p.coords.latitude, lon: p.coords.longitude }; l.city = nearestCityName(l, lang); prayerStore.setLoc(l); resolve(l); },
      (e) => { clearTimeout(guard); reject(new Error(e.code === 1 ? "denied" : "failed")); },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  });
}

/** The app's WebView on Android 11 or lower cannot use the device location with approximate permission only (Capacitor asks for the precise one too), so the button is hidden there and the city list is used. */
export function canLocate(): boolean {
  const m = /Android (\d+)/.exec(navigator.userAgent);
  const isApp = typeof (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform === "function" && (window as unknown as { Capacitor: { isNativePlatform: () => boolean } }).Capacitor.isNativePlatform();
  return !(isApp && m && Number(m[1]) <= 11);
}
