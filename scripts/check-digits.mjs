// Fails when an Arabic screen shows a number in Latin digits. The app counts in Arabic-Indic digits everywhere the user
// reads a number, and a second formatting path is how "7 آيات" ended up under a line that said "٧".
//   node scripts/check-digits.mjs            (starts its own preview server on a free port)
//   NOOR_NO_SERVER=1 node scripts/check-digits.mjs   (uses an already-running server)
// Exits 1 on any Latin digit in the Arabic UI, and 2 when the app itself did not load.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const BASE = "/noor";
const ROUTES = ["/", "/quran", "/surah/25", "/favorites", "/memorized", "/khatma", "/more/qada", "/more/tasbih", "/downloads", "/more/names", "/more/calendar", "/more/settings", "/more/zakat", "/audio", "/prayer"];
const PORT = Number(process.env.NOOR_PORT || 4641);
const CDP = Number(process.env.NOOR_CDP || 9641);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let srv = null;
const health = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}${BASE}/`)).status; } catch { return 0; } };
if (!process.env.NOOR_NO_SERVER) {
  srv = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore", detached: true });
  for (let i = 0; i < 40; i++) { if ((await health()) === 200) break; await sleep(400); }
}
if ((await health()) !== 200) {
  console.error("the preview server did not answer - the check did not run");
  process.exit(2);
}

const chrome = spawn(process.env.NOOR_CHROME || "google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + CDP, "--user-data-dir=/tmp/noor-digits-" + process.pid, "about:blank"], { stdio: "ignore" });
let tab = null;
for (let i = 0; i < 40; i++) { try { tab = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json(); break; } catch { await sleep(400); } }
if (!tab) { console.error("chrome did not start - the check did not run"); chrome.kill(); process.exit(2); }
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (m, p = {}) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

const SEED = [
  "localStorage.clear();",
  "localStorage.setItem('qk.onboard',JSON.stringify({done:true,step:0}));",
  "localStorage.setItem('qk.lang','ar');",
  "localStorage.setItem('qk.theme',JSON.stringify('light'));",
  "localStorage.setItem('qk.prayer',JSON.stringify({loc:{lat:30.0444,lon:31.2357,tz:'Africa/Cairo',city:'القاهرة'},method:5,school:0,adj:0,tune:{Fajr:0,Dhuhr:0,Asr:0,Maghrib:0,Isha:0},days:{}}));",
  "localStorage.setItem('qk.lastRead',JSON.stringify({surah:25,ayah:74,name:'الفرقان'}));",
  "localStorage.setItem('qk.memorized',JSON.stringify({'23':[100]}));",
  "localStorage.setItem('qk.favorites',JSON.stringify({ayahs:[{surah:2,ayah:255,name:'البقرة'}],surahs:[{surah:36,count:83,name:'يس'}],audio:[]}));",
  "localStorage.setItem('qk.khatma',JSON.stringify({days:30,start:new Date().toISOString(),done:[0,1,2],kind:'days'}));",
].join("\n");

await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}/` }); await sleep(1200);
await ev(SEED);

const SCAN = `(() => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const s = (n.textContent || '').trim();
    if (!s || !/[0-9]/.test(s)) continue;
    const el = n.parentElement; if (!el) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (!(document.body.innerText || '').includes(s)) continue;
    out.push(s.slice(0, 60));
  }
  return JSON.stringify(out.slice(0, 5));
})()`;

let bad = 0, checked = 0;
for (const route of ROUTES) {
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}${route}` }); await sleep(1500);
  const text = await ev("(document.body.innerText || '').trim().length");
  if (!text || text < 40) { console.error(`${route}: no page text (did the app load?)`); bad++; continue; }
  checked++;
  const rows = JSON.parse((await ev(SCAN)) || "[]");
  if (rows.length) { console.error(`${route}: Latin digits in the Arabic UI -> ${rows.join(" | ")}`); bad += rows.length; }
}
ws.close(); chrome.kill(); if (srv) { try { process.kill(-srv.pid); } catch { /* gone */ } }
console.log(`${checked} of ${ROUTES.length} screens checked, ${bad} Latin digit${bad === 1 ? "" : "s"}`);
process.exit(bad ? 1 : 0);
