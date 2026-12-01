// Cover picture for the Android media notification and lock screen: the Noor star on the app's brown, with the surah name.
const cache = new Map<string, string>();

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  // eight-point star: two squares turned 45 degrees from each other
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i + (k ? Math.PI / 4 : 0) - Math.PI / 4;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
  }
}

export async function surahArtwork(name: string): Promise<string | null> {
  if (cache.has(name)) return cache.get(name)!;
  try {
    await document.fonts.load('96px "Amiri Quran"', name).catch(() => []);
    const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
    const ctx = c.getContext("2d"); if (!ctx) return null;
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "#5a3f2b"); g.addColorStop(1, "#3b281b");
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = "#c79a4b"; ctx.lineWidth = 6; ctx.strokeRect(18, 18, S - 36, S - 36);
    ctx.lineWidth = 2; ctx.strokeRect(30, 30, S - 60, S - 60);
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(199,154,75,0.55)";
    star(ctx, S / 2, S / 2, 215); star(ctx, S / 2, S / 2, 160);
    ctx.fillStyle = "#f0c874"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = "rtl";
    const label = name.replace("سُورَةُ", "").trim() || name;
    let size = 92; ctx.font = `${size}px "Amiri Quran", serif`;
    while (ctx.measureText(label).width > 270 && size > 36) { size -= 4; ctx.font = `${size}px "Amiri Quran", serif`; }
    ctx.fillText(label, S / 2, S / 2 + 6);
    const url = c.toDataURL("image/png"); cache.set(name, url); return url;
  } catch { return null; }
}
