// Ornate gold compass. The dial turns with the device; the needle sits at the Qibla bearing on the dial.
import { northScreenAngle } from "./qiblaRule";
export default function CompassDial({ heading, qibla, labels, aligned = false, confident = true }: { heading: number; qibla: number; labels: [string, string, string, string]; aligned?: boolean; confident?: boolean }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <svg viewBox="-112 -116 224 228" className="mx-auto w-full max-w-[300px] drop-shadow-[0_10px_18px_rgba(138,100,32,0.25)]" role="img" aria-label="compass">
      <defs>
        <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0d28e" /><stop offset=".5" stopColor="var(--gold)" /><stop offset="1" stopColor="var(--gold-dark)" />
        </linearGradient>
        <radialGradient id="face" cx=".5" cy=".4" r=".7"><stop offset="0" stopColor="var(--dial-1)" /><stop offset="1" stopColor="var(--dial-2)" /></radialGradient>
      </defs>
      <circle r="106" fill={aligned ? "#2f7a4f" : "url(#ring)"} style={{ transition: "fill .3s" }} />
      <circle r="99" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" />
      <circle r="94" fill="url(#face)" />
      <g transform={`rotate(${northScreenAngle(heading)})`} style={{ transition: "transform .25s linear" }}>
        {ticks.map((a) => (
          <line key={a} y1={-90} y2={a % 90 === 0 ? -80 : a % 15 === 0 ? -83 : -86} stroke="var(--gold-dark)" strokeOpacity={a % 15 === 0 ? 0.9 : 0.45} strokeWidth={a % 90 === 0 ? 1.8 : 0.8} transform={`rotate(${a})`} />
        ))}
        <path d="M0 -62l9 17 19-2-4 19 17 9-17 9 4 19-19-2-9 17-9-17-19 2 4-19-17-9 17-9-4-19 19 2z" fill="none" stroke="var(--gold)" strokeOpacity=".35" strokeWidth="1" />
        <circle r="48" fill="none" stroke="var(--gold)" strokeOpacity=".3" />
        {[["N", 0], ["E", 90], ["S", 180], ["W", 270]].map(([l, a], i) => (
          <g key={l as string} transform={`rotate(${a}) translate(0 -66)`}><g transform={`rotate(${-(a as number)})`}>
            <text textAnchor="middle" dominantBaseline="middle" fontSize={labels[i].length > 1 ? (l === "N" ? 11 : 10) : l === "N" ? 15 : 12} fontWeight="700" fill={l === "N" ? "var(--gold-dark)" : "var(--text)"} fontFamily="Cairo, sans-serif">{labels[i]}</text>
          </g></g>
        ))}
        {confident && <g transform={`rotate(${qibla})`}>
          <path d="M0 -58L8 0L0 10L-8 0Z" fill="url(#ring)" stroke="var(--gold-dark)" strokeWidth=".8" />
          <path d="M0 58L6 0L0 -4L-6 0Z" fill="var(--sand)" stroke="var(--gold)" strokeOpacity=".6" strokeWidth=".8" />
          <g transform="translate(-2.500 -69) scale(1.4)" strokeLinejoin="round">
            <path d="M3 -6L8 -8.500V4.500L3 7Z" fill="#17110b" stroke="var(--gold)" strokeWidth=".6" />
            <path d="M-9 -6L-4 -8.500H8L3 -6Z" fill="#41342a" stroke="var(--gold)" strokeWidth=".6" />
            <rect x="-9" y="-6" width="12" height="13" fill="#2b2118" stroke="var(--gold)" strokeWidth=".6" />
            <rect x="-9" y="-3.200" width="12" height="2.200" fill="var(--gold)" />
            <path d="M3 -3.200L8 -5.700V-3.500L3 -1Z" fill="var(--gold-dark)" />
            <rect x="-5.500" y="1.500" width="3.200" height="5.500" rx=".6" fill="var(--gold)" />
          </g>
        </g>}
      </g>
      {/* fixed marker: the top of the phone. When the Kaaba mark sits under it, you face the Qibla */}
      <path d="M0 -112L-7 -99H7z" fill={aligned ? "#2f7a4f" : "var(--gold-dark)"} stroke="var(--card)" strokeWidth="1.500" strokeLinejoin="round" />
      <circle r="6.500" fill="var(--card)" stroke="var(--gold-dark)" strokeWidth="2" />
    </svg>
  );
}
