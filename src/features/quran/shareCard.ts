// Builds a story-size PNG card (9:16) for one ayah, in the app's brown and gold look. The ayah text, translation, surah name and
// number are passed in from the API data already on screen; nothing is typed here. Everything is drawn on the phone, nothing is uploaded.
import { makeStore } from "../../shared/lib/store";

const W = 1080, BASE_H = 1920;
const GOLD = "#c79a4b", GOLD_LIGHT = "#f0c874", CREAM = "#f7ead2", SAND = "#dcc596";
const QURAN = '"Amiri Quran", serif', UI = 'Cairo, "Segoe UI", Tahoma, sans-serif';
export const APP_LINK = "zeyusss.github.io/noor";

/** Whether the card includes the translation (when one is chosen in the app). */
export const shareWithTranslation = makeStore<boolean>("qk.shareTr", true);

export interface CardInput { text: string; surahName: string; ayah: number; translation?: { text: string; dir: "rtl" | "ltr" } | null }

const arDigits = (n: number) => n.toLocaleString("ar-EG", { useGrouping: false });

function lattice(ctx: CanvasRenderingContext2D, h: number) {
  const s = 52; ctx.save(); ctx.globalAlpha = 0.12; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.3;
  for (let y = 0; y < h + s; y += s) for (let x = 0; x < W + s; x += s) {
    ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s, y + s / 2); ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x, y + s / 2); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function frame(ctx: CanvasRenderingContext2D, h: number) {
  ctx.save(); ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.85; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(40, 40, W - 80, h - 80, 34); ctx.stroke();
  ctx.globalAlpha = 0.4; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(60, 60, W - 120, h - 120, 24); ctx.stroke(); ctx.restore();
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = GOLD_LIGHT; ctx.fillStyle = "rgba(240,200,116,.12)"; ctx.lineWidth = 3;
  for (let k = 0; k < 2; k++) { ctx.save(); ctx.rotate((k * Math.PI) / 4); ctx.beginPath(); ctx.rect(-r, -r, r * 2, r * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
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
    document.fonts.load(`88px "Amiri Quran"`, text + arDigits(ayah)), document.fonts.load(`44px "Amiri Quran"`, label),
    document.fonts.load("700 64px Cairo", "نور"), document.fonts.load("600 36px Cairo", "Noor · نور"),
    document.fonts.load("400 38px Cairo", (tr?.text ?? "") + APP_LINK),
  ]);
  const probe = document.createElement("canvas").getContext("2d")!;
  const TOP = 300, BOTTOM = 340, avail = BASE_H - TOP - BOTTOM;

  // Largest sizes that fit the 9:16 card. A very long ayah (like 2:282) would need tiny text with its translation, so the
  // translation is left off and the Arabic gets the room; if even the Arabic alone does not fit, the card grows taller.
  const sizes = [88, 76, 66, 58, 50, 44, 40, 36];
  let size = 0, aLines: string[] = [], tLines: string[] = [], tf = 30, blockH = 0;
  const fit = (withTr: boolean, minSize: number) => {
    for (const s of sizes) {
      if (s < minSize) break;
      const f = Math.max(28, Math.min(40, Math.round(s * 0.44)));
      probe.direction = "rtl"; probe.font = `${s}px ${QURAN}`; const al = wrap(probe, text, W - 260);
      let tl: string[] = [];
      if (withTr && tr) { probe.direction = tr.dir; probe.font = `400 ${f}px ${UI}`; tl = wrap(probe, tr.dir === "rtl" ? tr.text : `\u201C${tr.text}\u201D`, W - 300); }
      const bh = al.length * Math.round(s * 2.05) + 40 + 70 + 110 + (withTr && tr ? 70 + tl.length * Math.round(f * 1.5) : 0);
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
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5a3d27"); g.addColorStop(1, "#3a2617");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  lattice(ctx, H); frame(ctx, H);

  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.direction = "rtl";
  ctx.fillStyle = GOLD_LIGHT; ctx.font = `700 64px ${UI}`; ctx.fillText("نور", W / 2, 200);

  let y = TOP + (H - TOP - BOTTOM - blockH) / 2;
  ctx.fillStyle = CREAM; ctx.font = `${size}px ${QURAN}`;
  aLines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + lh * (i + 0.7)));
  y += aLines.length * lh + 40;
  star(ctx, W / 2, y, 34);
  ctx.fillStyle = GOLD_LIGHT; ctx.font = `34px ${QURAN}`; ctx.textBaseline = "middle"; ctx.fillText(arDigits(ayah), W / 2, y + 2); ctx.textBaseline = "alphabetic";
  ctx.fillStyle = SAND; ctx.font = `44px ${QURAN}`; ctx.fillText(label, W / 2, y + 110);
  if (tr) {
    ctx.direction = tr.dir; ctx.fillStyle = "rgba(247,234,210,.88)"; ctx.font = `400 ${tf}px ${UI}`;
    tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 110 + 70 + tlh * (i + 0.7)));
  }

  // brand mark and link, so a screenshot still leads back to the app
  ctx.direction = "ltr";
  ctx.fillStyle = "rgba(240,200,116,.14)"; ctx.beginPath(); ctx.roundRect(W / 2 - 260, H - 250, 520, 100, 50); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = GOLD_LIGHT; ctx.font = `600 36px ${UI}`; ctx.fillText("Noor · نور", W / 2, H - 200);
  ctx.fillStyle = SAND; ctx.font = `400 26px ${UI}`; ctx.fillText(APP_LINK, W / 2, H - 165);

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png"));
}

/** Share the card through the phone's share sheet when it can send files, otherwise download it. */
export async function shareAyahCard(input: CardInput): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await renderCard(input);
  const name = `noor-ayah-${input.ayah}.png`;
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "shared"; }
    catch (e) { if ((e as DOMException).name === "AbortError") return "cancelled"; /* share failed: fall back to download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return "downloaded";
}
