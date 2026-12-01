// Cover picture for the Android media notification and lock screen: the Noor mark on the app's brown, with the surah name.
const cache = new Map<string, string>();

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
    // the Noor mark: bowl in cream, sun in gold
    ctx.save(); const k = 0.62; ctx.translate(S / 2 - 256 * k, 80 - 24 * k); ctx.scale(k, k);
    ctx.strokeStyle = "#fbf1dc"; ctx.lineWidth = 62; ctx.lineCap = "round"; ctx.stroke(new Path2D("M96 250C96 410 416 410 416 250"));
    ctx.fillStyle = "#f0c874"; ctx.fill(new Path2D("M322.0 164.0L376.0 150.0L322.0 136.0ZM292.8 206.6L340.9 234.9L312.6 186.8ZM242.0 216.0L256.0 270.0L270.0 216.0ZM199.4 186.8L171.1 234.9L219.2 206.6ZM190.0 136.0L136.0 150.0L190.0 164.0ZM219.2 93.4L171.1 65.1L199.4 113.2ZM270.0 84.0L256.0 30.0L242.0 84.0ZM312.6 113.2L340.9 65.1L292.8 93.4Z")); ctx.beginPath(); ctx.arc(256, 150, 46, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#f0c874"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = "rtl";
    const label = name.replace("سُورَةُ", "").trim() || name;
    let size = 92; ctx.font = `${size}px "Amiri Quran", serif`;
    while (ctx.measureText(label).width > 270 && size > 36) { size -= 4; ctx.font = `${size}px "Amiri Quran", serif`; }
    ctx.fillText(label, S / 2, S / 2 + 110);
    const url = c.toDataURL("image/png"); cache.set(name, url); return url;
  } catch { return null; }
}
