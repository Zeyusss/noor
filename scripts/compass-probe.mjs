// Proves the two states on the built screen: a heading with no reported accuracy hides the needle and says it is an
// estimate; a heading with a good accuracy draws the needle and the turn instruction.
import { spawn } from "node:child_process";
const PORT = 4481, CDP = 9481, BASE = "/noor", ROOT = "/tmp/doc";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: ROOT, stdio: "ignore", detached: true });
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}${BASE}/`)).ok) break; } catch { } await sleep(400); }
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + CDP, "--user-data-dir=/tmp/noor-c-" + process.pid, "about:blank"], { stdio: "ignore" });
let t = null;
for (let i = 0; i < 40; i++) { try { t = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json(); break; } catch { await sleep(400); } }
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const w = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && w.has(m.id)) { w.get(m.id)(m); w.delete(m.id); } };
const send = (m, p = {}) => new Promise((r) => { const i = ++id; w.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.addScriptToEvaluateOnNewDocument", { source: "try{delete DeviceOrientationEvent.requestPermission}catch(e){}" });
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}/` }); await sleep(1600);
await ev(`localStorage.setItem('qk.onboard',JSON.stringify({done:true,step:0}));localStorage.setItem('qk.lang','ar');localStorage.setItem('qk.theme',JSON.stringify('light'));localStorage.setItem('qk.prayer',JSON.stringify({loc:{lat:30.0444,lon:31.2357,tz:"Africa/Cairo"},method:5,school:0,adj:0,tune:{Fajr:0,Dhuhr:0,Asr:0,Maghrib:0,Isha:0},days:{}}));'ok'`);
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}/qibla` }); await sleep(2000);
const probe = `(() => {
  const svg = document.querySelector('svg[role="img"]');
  const needle = svg ? svg.innerHTML.includes('M3 -6L8 -8.500V4.500L3 7Z') : null;
  const card = [...document.querySelectorAll('div')].map((d) => d.textContent.trim()).filter((x) => x.includes('البوصلة') || x.includes('تقدير'));
  return JSON.stringify({ needle, texts: card.slice(0, 3).map((s) => s.slice(0, 120)) });
})()`;
// steady heading, Android-style: no accuracy reported
for (let i = 0; i < 6; i++) { await ev(`window.dispatchEvent(Object.assign(new Event('deviceorientation'),{alpha:${100 + i * 0.2},absolute:true,webkitCompassAccuracy:-1}));'s'`); await sleep(120); }
console.log("NO-ACCURACY " + await ev(probe));
// same heading, iOS-style accuracy of 5 degrees
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${BASE}/qibla` }); await sleep(1800);
for (let i = 0; i < 6; i++) { await ev(`window.dispatchEvent(Object.assign(new Event('deviceorientation'),{webkitCompassHeading:${100 + i * 0.2},webkitCompassAccuracy:5,absolute:true,alpha:0}));'s'`); await sleep(120); }
console.log("ACCURACY-5 " + await ev(probe));
ws.close(); chrome.kill(); try { process.kill(-srv.pid); } catch { }
