// Narrow-width, large-font and dark-mode check of the built web app, in a real browser.
//
// Why this exists: an earlier version of this check used fixed sleeps and only asked "is anything overflowing".
// When the preview server was not up, the browser rendered the server's error page, which has no overflow, and the
// run printed "clean" for every screen. A result from a page that never loaded is worse than no result, because it
// reads as "the screen was checked". So this script waits for the server and the browser to answer, it fails a route
// that does not render real text, and it fails a run where the large-font setting did not actually apply.
//
// Needs: a built `dist/` (npm run build), Node 18+, and google-chrome on PATH. No dependency is added.
//   node scripts/visual-check.mjs                 320px, dark, every route, normal text
//   node scripts/visual-check.mjs 390 light        another width and theme
//   NOOR_MATRIX=1 node scripts/visual-check.mjs   every route x light/dark x normal/large text
// The NOOR_* variables exist so the check itself can be pointed at a dead port or at a page that is not the app:
// a check nobody has seen fail is not evidence that it can fail.
//
// The mutation, run on 2026-12-12:
//   NOOR_NO_SERVER=1 NOOR_PORT=4999 NOOR_CDP=9499 node scripts/visual-check.mjs 320 dark  -> FAIL, exit 1
//   node scripts/visual-check.mjs 320 dark                                              -> 26 of 26 screens ok, 0 issues, exit 0
// The first run found a defect in the check itself: with no server started, `process.kill(-0)` signalled this script's own
// process group, so the dead-port case killed its harness and hung instead of failing. stopServer() now kills only a server
// this script started.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const WIDTH = Number(process.argv[2] || 320);
const THEME = process.argv[3] === "light" ? "light" : "dark";
// NOOR_LANG=en runs the same matrix on the English UI, which is a supported language and had only ever been measured
// with the old fixed-sleep check.
const LANG = process.env.NOOR_LANG === "en" ? "en" : "ar";
const PORT = Number(process.env.NOOR_PORT || 4300 + (WIDTH % 50));
const CDP = Number(process.env.NOOR_CDP || 9400 + (WIDTH % 50));
const BASE = process.env.NOOR_BASE || "/noor";
const NO_SERVER = process.env.NOOR_NO_SERVER === "1";
const MATRIX = process.env.NOOR_MATRIX === "1";
const ROOT = new URL("..", import.meta.url).pathname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Only kill a server this script started. With NOOR_NO_SERVER=1 there is no server, and `process.kill(-0)` signals the whole
// process group - the script and the shell that ran it - so the dead-port test killed its own harness instead of failing.
const stopServer = () => { if (!NO_SERVER && srv.pid) { try { process.kill(-srv.pid); } catch { /* already gone */ } } };

const combos = MATRIX
  ? [{ theme: "light", scale: "1", font: 2 }, { theme: "light", scale: "1.3", font: 4 }, { theme: "dark", scale: "1", font: 2 }, { theme: "dark", scale: "1.3", font: 4 }]
  : [{ theme: THEME, scale: process.env.NOOR_SCALE || "1", font: Number(process.env.NOOR_FONT || 2) }];

if (!existsSync(ROOT + "dist/index.html")) { console.log("FAIL: no dist/ - run `npm run build` first"); process.exit(1); }

const srv = NO_SERVER ? { pid: 0 } : spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: ROOT, stdio: "ignore", detached: true });
let up = false;
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}${BASE}/`)).ok) { up = true; break; } } catch { /* not yet */ } await sleep(500); }
if (!up) { console.log("FAIL: the preview server did not answer - the check did not run"); stopServer(); process.exit(1); }

const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + CDP, "--user-data-dir=/tmp/noor-visual-" + process.pid, "about:blank"], { stdio: "ignore" });
let target = null;
for (let i = 0; i < 40; i++) { try { target = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json(); break; } catch { await sleep(500); } }
if (!target) { console.log("FAIL: the browser did not start - the check did not run"); stopServer(); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const waiting = new Map(); const errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errors.push(String(m.params.exceptionDetails.text).slice(0, 70));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("console:" + m.params.args.map((a) => String(a.value)).join(" ").slice(0, 70));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
const go = async (route, wait = 1300) => { await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}${route}` }); await sleep(wait); };

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: 800, deviceScaleFactor: 2, mobile: true });

const routes = ["/", "/quran", "/surah/1", "/surah/2", "/more", "/more/settings", "/more/adhkar", "/more/adhkar/1", "/more/names", "/more/tasbih", "/prayer", "/khatma", "/more/duas", "/more/zakat", "/search", "/favorites", "/memorized", "/more/qada", "/more/calendar", "/more/ruqyah", "/more/delete-data", "/more/permissions", "/qibla", "/audio", "/downloads", "/language"];
let issues = 0, runs = 0;
for (const combo of combos) {
  await go("/", 2400);
  const settings = JSON.stringify({ translation: null, reciter: { id: "ar.alafasy", name: "مشاري العفاسي", englishName: "Alafasy", lang: "ar", dir: "rtl" }, fullReciter: { id: "ar.alafasy", name: "مشاري العفاسي", englishName: "Alafasy", lang: "ar", dir: "rtl" }, fontStep: combo.font });
  await ev(`localStorage.setItem('qk.onboard',JSON.stringify({done:true,step:0}));localStorage.setItem('qk.lang','${LANG}');localStorage.setItem('qk.theme',JSON.stringify('${combo.theme}'));localStorage.setItem('qk.textScale','${combo.scale}');localStorage.setItem('qk.settings',${JSON.stringify(settings)});'ok'`);
  for (const route of routes) {
    await go(route);
    const raw = await ev(`(() => {
      const d = document.documentElement, ov = Math.max(0, d.scrollWidth - d.clientWidth);
      const small = [...document.querySelectorAll('button,a,[role="button"],select,summary')]
        .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.height < 44; })
        .slice(0, 3).map((e) => Math.round(e.getBoundingClientRect().height) + ' [' + e.textContent.trim().slice(0, 14) + ']');
      // An element inside an <svg> can sit past the edge while the drawing is clipped by the svg box on purpose.
      const wide = [...document.querySelectorAll('*')]
        .filter((e) => { if (e.closest('svg')) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.right > d.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible'; })
        .slice(0, 2).map((e) => e.tagName + '.' + e.className.toString().slice(0, 20));
      // Text hidden from sight on purpose for screen readers (a 1px clipped span) is not clipped text a reader loses.
      const clipped = [...document.querySelectorAll('h1,h2,h3,p,span,a,button,label,li,summary')]
        .filter((e) => { const b = e.getBoundingClientRect(); return !e.closest('svg') && b.width > 8 && b.height > 8 && e.children.length === 0 && (e.textContent || '').trim() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible'; })
        .slice(0, 2).map((e) => '[' + e.textContent.trim().slice(0, 16) + ']');
      const text = document.body.innerText.replace(/\\s+/g, ' ').trim();
      return JSON.stringify({ ov, small, wide, clipped, chars: text.length, scale: d.style.getPropertyValue('--text-scale').trim() });
    })()`);
    const o = JSON.parse(raw);
    const bad = [];
    if (o.chars < 40) bad.push("no page text (did the app load?)");
    if (combo.scale !== "1" && o.scale !== combo.scale) bad.push(`large text did not apply (--text-scale="${o.scale}")`);
    if (o.ov > 0) bad.push("overflow " + o.ov + "px");
    if (o.small.length) bad.push("tap target under 44: " + o.small.join(", "));
    if (o.wide.length) bad.push("element past the edge: " + o.wide.join(", "));
    if (o.clipped.length) bad.push("clipped text: " + o.clipped.join(", "));
    runs++;
    if (bad.length) { issues++; console.log(`${WIDTH} ${combo.theme} text x${combo.scale} font ${combo.font} ${route} :: ${bad.join(" | ")}`); }
    else if (!MATRIX) console.log(`${WIDTH} ${combo.theme} ${route} :: ok (${o.chars} chars)`);
  }
  if (MATRIX) console.log(`${WIDTH} ${combo.theme} text x${combo.scale} font ${combo.font} :: combo done`);
}
console.log(`console errors: ${errors.length ? errors.join(" ; ") : "none"}`);
console.log(`issues: ${issues} of ${runs}`);
ws.close(); chrome.kill(); stopServer();
process.exit(issues || errors.length ? 1 : 0);
