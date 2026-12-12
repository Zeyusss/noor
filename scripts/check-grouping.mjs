// Fails when an Arabic screen groups a number with a thousands separator. The app's font draws U+066C (the Arabic
// separator) the same shape as a comma, so a grouped figure reads as a decimal point beside the real one (٢٫٥٪ on the
// zakat screen), and a Latin comma left inside Arabic-Indic digits reads as a wrong number. The rule is a screen rule,
// which is why this walks the built screens instead of testing the formatter: a formatter test passes while a screen
// prints a number some other way. The decimal separator (U+066B) is allowed and must stay.
//   node scripts/check-grouping.mjs                  (starts its own preview server on a free port)
//   NOOR_NO_SERVER=1 node scripts/check-grouping.mjs (uses an already-running server)
// Exits 1 on any separator inside a number in the Arabic UI, and 2 when the app itself did not load.
import { spawn } from "node:child_process";

const BASE = "/noor";
// every screen that can print a number of four digits or more, plus the ones a reader reaches first
const ROUTES = ["/", "/quran", "/surah/25", "/memorized", "/favorites", "/khatma", "/more/zakat", "/qibla", "/downloads", "/more/qada", "/more/tasbih", "/more/names", "/more/calendar", "/more/settings", "/audio", "/prayer"];
const PORT = Number(process.env.NOOR_PORT || 4642);
const CDP = Number(process.env.NOOR_CDP || 9642);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let srv = null;
const health = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}${BASE}/`)).status; } catch { return 0; } };
if (!process.env.NOOR_NO_SERVER) {
  srv = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore", detached: true });
  for (let i = 0; i < 40; i++) { if ((await health()) === 200) break; await sleep(400); }
}
if ((await health()) !== 200) { console.error("the preview server did not answer - the check did not run"); process.exit(2); }

const chrome = spawn(process.env.NOOR_CHROME || "google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + CDP, "--user-data-dir=/tmp/noor-grouping-" + process.pid, "about:blank"], { stdio: "ignore" });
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
  "localStorage.setItem('qk.khatma',JSON.stringify({days:30,start:new Date().toISOString(),done:[0,1,2],kind:'days'}));",
].join("\n");

await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}/` }); await sleep(1200);
await ev(SEED);

// a separator between two digits: the Arabic one, or a Latin comma sitting inside Arabic-Indic digits. U+066B is the
// decimal separator and is not in the set.
const SCAN = `(() => {
  const out = [];
  const re = /[٠-٩](\\u066C|,)[٠-٩]/;
  for (const el of document.querySelectorAll('p,span,div,label,button,a,td,li,h1,h2,h3')) {
    if (el.children.length) continue;
    const s = (el.textContent || '').trim();
    if (!s || !re.test(s)) continue;
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    out.push(s.slice(0, 50));
  }
  return JSON.stringify([...new Set(out)].slice(0, 5));
})()`;

// the zakat figures only exist once amounts are typed, so every screen that needs input gets it before the scan
const FILL = {
  "/more/zakat": `(() => { const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; const ins = [...document.querySelectorAll('input')]; [['5000',0],['600000',1]].forEach(([v,i]) => { if (ins[i]) { set.call(ins[i], v); ins[i].dispatchEvent(new Event('input', { bubbles: true })); } }); return 'ok'; })()`,
};

let bad = 0, checked = 0;
for (const route of ROUTES) {
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}${route}` }); await sleep(1500);
  const text = await ev("(document.body.innerText || '').trim().length");
  if (!text || text < 40) { console.error(`${route}: no page text (did the app load?)`); bad++; continue; }
  if (FILL[route]) { await ev(FILL[route]); await sleep(700); }
  checked++;
  const rows = JSON.parse((await ev(SCAN)) || "[]");
  if (rows.length) { console.error(`${route}: a thousands separator inside a number -> ${rows.join(" | ")}`); bad += rows.length; }
}
ws.close(); chrome.kill(); if (srv) { try { process.kill(-srv.pid); } catch { /* gone */ } }
console.log(`${checked} of ${ROUTES.length} screens checked, ${bad} grouped number${bad === 1 ? "" : "s"}`);
// the count is printed for a reader; the exit code is what a runner sees, and a check that finds something must fail there
process.exitCode = bad ? 1 : 0;
