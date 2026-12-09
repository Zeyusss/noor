// Narrow-width and dark-mode check of the built web app, in a real browser.
//
// Why this exists: an earlier version of this check used fixed sleeps and only asked "is anything overflowing".
// When the preview server was not up, the browser rendered the server's error page, which has no overflow, and the
// run printed "clean" for every screen. A result from a page that never loaded is worse than no result, because it
// reads as "the screen was checked". So this script waits for the server and the browser to answer, and it fails a
// route that does not render real text.
//
// Needs: a built `dist/` (npm run build), Node 18+, and google-chrome on PATH. No dependency is added.
//   node scripts/visual-check.mjs                 320px, dark, every route
//   node scripts/visual-check.mjs 390 light        another width and theme
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const WIDTH = Number(process.argv[2] || 320);
const THEME = process.argv[3] === "light" ? "light" : "dark";
// NOOR_PORT / NOOR_CDP / NOOR_BASE exist so the check itself can be pointed at a dead port or at a page that is not the
// app: a check nobody has seen fail is not evidence that it can fail.
const PORT = Number(process.env.NOOR_PORT || 4300 + (WIDTH % 50));
const CDP = Number(process.env.NOOR_CDP || 9400 + (WIDTH % 50));
const BASE = process.env.NOOR_BASE || "/noor";
const NO_SERVER = process.env.NOOR_NO_SERVER === "1"; // point the check at something else that is already listening
const ROOT = new URL("..", import.meta.url).pathname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!existsSync(ROOT + "dist/index.html")) { console.log("FAIL: no dist/ - run `npm run build` first"); process.exit(1); }

const srv = NO_SERVER ? { pid: 0 } : spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: ROOT, stdio: "ignore", detached: true });
let up = false;
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}${BASE}/`)).ok) { up = true; break; } } catch { /* not yet */ } await sleep(500); }
if (!up) { console.log("FAIL: the preview server did not answer - the check did not run"); process.exit(1); }

const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + CDP, "--user-data-dir=/tmp/noor-visual-" + process.pid, "about:blank"], { stdio: "ignore" });
let target = null;
for (let i = 0; i < 40; i++) { try { target = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json(); break; } catch { await sleep(500); } }
if (!target) { console.log("FAIL: the browser did not start - the check did not run"); try { process.kill(-srv.pid); } catch { } process.exit(1); }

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
const go = async (route, wait = 1400) => { await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}${route}` }); await sleep(wait); };

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: 800, deviceScaleFactor: 2, mobile: true });
await go("/", 2500);
await ev(`localStorage.setItem('qk.onboard',JSON.stringify({done:true,step:0}));localStorage.setItem('qk.lang','ar');localStorage.setItem('qk.theme',JSON.stringify('${THEME}'));'ok'`);

const routes = ["/", "/quran", "/surah/1", "/surah/2", "/more", "/more/settings", "/more/adhkar", "/more/adhkar/1", "/more/names", "/more/tasbih", "/prayer", "/khatma", "/more/duas", "/more/zakat", "/search", "/favorites", "/memorized", "/more/qada", "/more/calendar", "/more/ruqyah", "/more/delete-data", "/more/permissions", "/qibla", "/audio", "/downloads", "/language"];
let issues = 0;
for (const route of routes) {
  await go(route);
  const raw = await ev(`(() => {
    const d = document.documentElement, ov = Math.max(0, d.scrollWidth - d.clientWidth);
    const small = [...document.querySelectorAll('button,a,[role="button"],select,summary')]
      .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.height < 44; })
      .slice(0, 3).map((e) => Math.round(e.getBoundingClientRect().height) + ' [' + e.textContent.trim().slice(0, 14) + ']');
    const wide = [...document.querySelectorAll('*')]
      .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > d.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible'; })
      .slice(0, 2).map((e) => e.tagName + '.' + e.className.toString().slice(0, 20));
    const text = document.body.innerText.replace(/\\s+/g, ' ').trim();
    return JSON.stringify({ ov, small, wide, chars: text.length, head: text.slice(0, 26) });
  })()`);
  const o = JSON.parse(raw);
  const bad = [];
  if (o.chars < 40) bad.push("no page text (did the app load?)"); // this is the check that was missing
  if (o.ov > 0) bad.push("overflow " + o.ov + "px");
  if (o.small.length) bad.push("tap target under 44: " + o.small.join(", "));
  if (o.wide.length) bad.push("element past the edge: " + o.wide.join(", "));
  if (bad.length) { issues++; console.log(`${WIDTH} ${THEME} ${route} :: ${bad.join(" | ")}`); }
  else console.log(`${WIDTH} ${THEME} ${route} :: ok (${o.chars} chars, "${o.head}")`);
}
console.log(`console errors: ${errors.length ? errors.join(" ; ") : "none"}`);
console.log(`issues: ${issues} of ${routes.length}`);
ws.close(); chrome.kill(); try { process.kill(-srv.pid); } catch { }
process.exit(issues || errors.length ? 1 : 0);
