// Builds a PNG card for one ayah, in the app's brown and gold look. The ayah text, surah name and number are passed in
// from the API data already on screen; nothing is typed here. Everything is drawn on the phone, nothing is uploaded.
const W = 1080;
const GOLD = "#c79a4b", GOLD_LIGHT = "#f0c874", CREAM = "#f7ead2", SAND = "#dcc596", BROWN = "#4c3423";
const QURAN = '"Amiri Quran", serif', UI = 'Cairo, "Segoe UI", Tahoma, sans-serif';

export interface CardInput { text: string; surahName: string; ayah: number }

const arDigits = (n: number) => n.toLocaleString("ar-EG", { useGrouping: false });

function lattice(ctx: CanvasRenderingContext2D, h: number) {
  const s = 52; ctx.save(); ctx.globalAlpha = 0.13; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.3;
  for (let y = 0; y < h + s; y += s) for (let x = 0; x < W + s; x += s) {
    ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s, y + s / 2); ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x, y + s / 2); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function frame(ctx: CanvasRenderingContext2D, h: number) {
  const round = (inset: number, r: number) => { ctx.beginPath(); ctx.roundRect(inset, inset, W - inset * 2, h - inset * 2, r); };
  ctx.save(); ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.85; ctx.lineWidth = 3; round(34, 30); ctx.stroke();
  ctx.globalAlpha = 0.4; ctx.lineWidth = 1.5; round(52, 22); ctx.stroke(); ctx.restore();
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

export async function renderCard({ text, surahName, ayah }: CardInput): Promise<Blob> {
  const len = text.length;
  const size = len <= 60 ? 88 : len <= 110 ? 72 : len <= 220 ? 58 : len <= 380 ? 46 : 38;
  const lh = Math.round(size * 2.05);
  const label = `${surahName} · الآية ${arDigits(ayah)}`;
  // the fonts must be loaded with this exact text, or the canvas would draw it with a fallback font
  await Promise.all([
    document.fonts.load(`${size}px "Amiri Quran"`, text), document.fonts.load(`700 46px Cairo`, "نور"), document.fonts.load(`42px "Amiri Quran"`, label),
    document.fonts.load(`${size}px "Amiri Quran"`, arDigits(ayah)),
  ]);
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `${size}px ${QURAN}`; probe.direction = "rtl";
  const lines = wrap(probe, text, W - 2 * 130);
  const top = 250, bottom = 330;
  const h = Math.max(1080, top + lines.length * lh + bottom);

  const c = document.createElement("canvas"); c.width = W; c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = BROWN; ctx.fillRect(0, 0, W, h);
  lattice(ctx, h); frame(ctx, h);

  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = GOLD_LIGHT; ctx.font = `700 52px ${UI}`; ctx.fillText("نور", W / 2, 150);
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.7; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2 - 200, 190); ctx.lineTo(W / 2 - 18, 190); ctx.moveTo(W / 2 + 18, 190); ctx.lineTo(W / 2 + 200, 190); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(W / 2, 190); ctx.rotate(Math.PI / 4); ctx.fillStyle = GOLD; ctx.fillRect(-6, -6, 12, 12); ctx.restore();

  // centre the block of lines between the header and the footer
  const blockH = lines.length * lh; const y0 = top + (h - top - bottom - blockH) / 2;
  ctx.fillStyle = CREAM; ctx.font = `${size}px ${QURAN}`;
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, y0 + lh * (i + 0.72)));

  const fy = h - 215;
  star(ctx, W / 2, fy, 34);
  ctx.fillStyle = GOLD_LIGHT; ctx.font = `34px ${QURAN}`; ctx.textBaseline = "middle"; ctx.fillText(arDigits(ayah), W / 2, fy + 2);
  ctx.textBaseline = "alphabetic"; ctx.fillStyle = SAND; ctx.font = `42px ${QURAN}`; ctx.fillText(label, W / 2, h - 110);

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
