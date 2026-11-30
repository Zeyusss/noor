import { makeStore } from "../../../shared/lib/store";
import type { Five } from "../../prayer/log";

// missed prayers to make up
export const qada = makeStore<Record<Five, number>>("qk.qada", { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 });

