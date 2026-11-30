// A number inside a gold 8-point star outline.
export default function OrnamentNumber({ n, size = 40 }: { n: number | string; size?: number }) {
  return (
    <span className="relative inline-grid place-items-center text-brown font-semibold" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        <path d="M50 4l12 17 21-3-3 21 17 12-17 12 3 21-21-3-12 17-12-17-21 3 3-21-17-12 17-12-3-21 21 3z"
          fill="var(--card)" stroke="var(--gold)" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="27" fill="none" stroke="var(--gold)" strokeOpacity=".4" strokeWidth="1.5" />
      </svg>
      <span className="relative">{n}</span>
    </span>
  );
}
