// Builds a story-size PNG card (9:16) for one ayah, in the app's night look: warm black, gold glow, large calligraphy. The ayah text, translation, surah name and
// number are passed in from the API data already on screen; nothing is typed here. Everything is drawn on the phone, nothing is uploaded.
import { Capacitor } from "@capacitor/core";
import { makeStore } from "../../shared/lib/store";

const W = 1080, BASE_H = 1920;
const GOLD = "#c79a4b", GOLD_LIGHT = "#f0c874", CREAM = "#fbf1dc", SAND = "#dcc596";
const QURAN = '"Amiri Quran", serif', UI = 'Cairo, "Segoe UI", Tahoma, sans-serif';
export const APP_LINK = "zeyusss.github.io/noor";

/** Whether the card includes the translation (when one is chosen in the app). */
export const shareWithTranslation = makeStore<boolean>("qk.shareTr", true);

export interface CardInput { text: string; surahName: string; ayah: number; translation?: { text: string; dir: "rtl" | "ltr" } | null }

const arDigits = (n: number) => n.toLocaleString("ar-EG", { useGrouping: false });

function background(ctx: CanvasRenderingContext2D, h: number, cy: number) {
  ctx.fillStyle = "#120d0a"; ctx.fillRect(0, 0, W, h);
  const g = ctx.createRadialGradient(W / 2, cy, 40, W / 2, cy, 760);
  g.addColorStop(0, "rgba(212,169,90,.30)"); g.addColorStop(0.55, "rgba(212,169,90,.07)"); g.addColorStop(1, "rgba(212,169,90,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  const s = 52; ctx.save(); ctx.globalAlpha = 0.06; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.3;
  for (let y = 0; y < h + s; y += s) for (let x = 0; x < W + s; x += s) {
    ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s, y + s / 2); ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x, y + s / 2); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean); const lines: string[] = []; let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > maxW) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function renderCard({ text, surahName, ayah, translation }: CardInput): Promise<Blob> {
  const label = `${surahName} · الآية ${arDigits(ayah)}`;
  let tr = translation?.text.trim() ? translation : null;
  // the fonts must be loaded with this exact text, or the canvas would draw it with a fallback font
  await Promise.all([
    document.fonts.load(`104px "Amiri Quran"`, text), document.fonts.load(`46px "Amiri Quran"`, label),
    document.fonts.load("700 40px Cairo", "Noor · نور"),
    document.fonts.load("400 38px Cairo", (tr?.text ?? "") + APP_LINK + "Noor"),
  ]);
  const probe = document.createElement("canvas").getContext("2d")!;
  const TOP = 220, BOTTOM = 300, avail = BASE_H - TOP - BOTTOM;

  // Largest sizes that fit the 9:16 card. A very long ayah (like 2:282) would need tiny text with its translation, so the
  // translation is left off and the Arabic gets the room; if even the Arabic alone does not fit, the card grows taller.
  const sizes = [104, 88, 76, 66, 58, 50, 44, 40, 36];
  let size = 0, aLines: string[] = [], tLines: string[] = [], tf = 30, blockH = 0;
  const fit = (withTr: boolean, minSize: number) => {
    for (const s of sizes) {
      if (s < minSize) break;
      const f = Math.max(28, Math.min(40, Math.round(s * 0.38)));
      probe.direction = "rtl"; probe.font = `${s}px ${QURAN}`; const al = wrap(probe, text, W - 260);
      let tl: string[] = [];
      if (withTr && tr) { probe.direction = tr.dir; probe.font = `400 ${f}px ${UI}`; tl = wrap(probe, tr.dir === "rtl" ? tr.text : `\u201C${tr.text}\u201D`, W - 300); }
      const bh = al.length * Math.round(s * 2.05) + 150 + (withTr && tr ? 80 + tl.length * Math.round(f * 1.5) : 0);
      size = s; tf = f; aLines = al; tLines = tl; blockH = bh;
      if (bh <= avail) return true;
    }
    return false;
  };
  if (!fit(true, 44)) { tr = null; fit(false, 36); }
  const lh = Math.round(size * 2.05), tlh = Math.round(tf * 1.5);
  const H = Math.max(BASE_H, blockH + TOP + BOTTOM);

  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  let y = TOP + (H - TOP - BOTTOM - blockH) / 2;
  background(ctx, H, y + blockH / 2);

  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.direction = "rtl";
  ctx.save(); ctx.shadowColor = "rgba(240,200,116,.45)"; ctx.shadowBlur = 30; ctx.fillStyle = CREAM; ctx.font = `${size}px ${QURAN}`;
  aLines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + lh * (i + 0.7)));
  ctx.restore();
  y += aLines.length * lh;
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.8; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 40); ctx.lineTo(W / 2 + 90, y + 40); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = SAND; ctx.font = `46px ${QURAN}`; ctx.fillText(label, W / 2, y + 115);
  if (tr) {
    ctx.direction = tr.dir; ctx.fillStyle = "rgba(247,234,210,.78)"; ctx.font = `400 ${tf}px ${UI}`;
    tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 115 + 80 + tlh * (i + 0.7)));
  }

  // brand mark and link, so a screenshot still leads back to the app
  ctx.direction = "ltr";
  {
    const sc = 0.3, mx = W / 2 - 256 * sc, my = H - 345 - 150 * sc; // mark top sits above the name
    ctx.save(); ctx.translate(mx, my); ctx.scale(sc, sc);
    ctx.lineCap = "round"; ctx.lineWidth = 62; ctx.strokeStyle = SAND; ctx.stroke(new Path2D("M96 250C96 410 416 410 416 250"));
    ctx.fillStyle = GOLD_LIGHT; ctx.fill(new Path2D("M322.0 164.0L376.0 150.0L322.0 136.0ZM292.8 206.6L340.9 234.9L312.6 186.8ZM242.0 216.0L256.0 270.0L270.0 216.0ZM199.4 186.8L171.1 234.9L219.2 206.6ZM190.0 136.0L136.0 150.0L190.0 164.0ZM219.2 93.4L171.1 65.1L199.4 113.2ZM270.0 84.0L256.0 30.0L242.0 84.0ZM312.6 113.2L340.9 65.1L292.8 93.4Z")); ctx.beginPath(); ctx.arc(256, 150, 46, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = GOLD_LIGHT; ctx.font = `700 44px ${UI}`; ctx.fillText("Noor · نور", W / 2, H - 130);
  ctx.fillStyle = SAND; ctx.globalAlpha = 0.85; ctx.font = `400 28px ${UI}`; ctx.fillText(APP_LINK, W / 2, H - 85); ctx.globalAlpha = 1;

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png"));
}

/** Share the card through the phone's share sheet when it can send files, otherwise download it. */
export async function shareAyahCard(input: CardInput): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await renderCard(input);
  const name = `noor-ayah-${input.ayah}.png`;
  const file = new File([blob], name, { type: "image/png" });
  // Inside the Android app the WebView has no file sharing, so the PNG is written to the app cache and handed to Android's own share sheet
  // (that sheet is where "save" and every other choice live).
  if (Capacitor.isNativePlatform()) {
    try {
      const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
      const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
      const w = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });
      await Share.share({ files: [w.uri], dialogTitle: input.surahName });
      return "shared";
    } catch (e) { if (/cancel|dismiss/i.test(String((e as Error)?.message))) return "cancelled"; throw e; }
  }
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "shared"; }
    catch (e) { if ((e as DOMException).name === "AbortError") return "cancelled"; /* share failed: fall back to download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return "downloaded";
}
