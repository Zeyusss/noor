import egypt from "../../data/egypt-cities.json";
import { prayerStore, type Loc } from "./prayer";
import { qiblaService } from "../quran/quranService";

// City search: Open-Meteo Geocoding API (free, no key, https://open-meteo.com/en/docs/geocoding-api).
// The Egypt shortcuts in src/data/egypt-cities.json were downloaded from the same API by a script.
export interface City { name: string; sub: string; lat: number; lon: number; cc: string }

export const EGYPT: City[] = (egypt as { ar: string; en: string; lat: number; lon: number }[]).map((c) => ({ name: c.ar, sub: c.en, lat: c.lat, lon: c.lon, cc: "EG" }));

export async function searchCities(q: string, lang: string, signal?: AbortSignal): Promise<City[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=8&format=json&language=${lang === "ar" ? "ar" : "en"}&name=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error("search");
  const j = await res.json();
  return ((j.results ?? []) as { name: string; admin1?: string; country?: string; country_code?: string; latitude: number; longitude: number }[]).map((r) => ({
    name: r.name, sub: [r.admin1, r.country].filter(Boolean).join("، "), lat: r.latitude, lon: r.longitude, cc: r.country_code ?? "",
  }));
}

// Aladhan calculation method ids; the user can change the method in Settings
const METHOD_BY_COUNTRY: Record<string, number> = { EG: 5, SA: 4, TR: 13, US: 2, CA: 2, AE: 8, KW: 8, QA: 8, BH: 8, OM: 8, PK: 1, IN: 1, BD: 1 };

export function applyCity(c: City) {
  prayerStore.setLoc({ lat: c.lat, lon: c.lon, city: c.sub && c.cc !== "EG" ? `${c.name}، ${c.sub.split("، ").pop()}` : c.name });
  const m = METHOD_BY_COUNTRY[c.cc]; if (m) prayerStore.setMethod(m);
}

/** Optional: ask the device for its position (this is the only place that triggers the browser permission prompt). */
export function locateMe(lang: string): Promise<Loc> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      async (p) => { const l: Loc = { lat: p.coords.latitude, lon: p.coords.longitude }; l.city = await qiblaService.city(l.lat, l.lon, lang); prayerStore.setLoc(l); resolve(l); },
      (e) => reject(new Error(e.code === 1 ? "denied" : "failed")),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  });
}
