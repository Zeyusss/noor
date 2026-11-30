// Gold 8-point star frame with a small open-book icon inside.
export default function Emblem({ size = 72 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <defs>
        <linearGradient id="emg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e2bd72" /><stop offset="1" stopColor="var(--gold-dark)" />
        </linearGradient>
      </defs>
      <path d="M50 3l12 17 21-3-3 21 17 12-17 12 3 21-21-3-12 17-12-17-21 3 3-21-17-12 17-12-3-21 21 3z"
        fill="var(--card)" stroke="url(#emg)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 14l9 12 15-2-2 15 12 9-12 9 2 15-15-2-9 12-9-12-15 2 2-15-12-9 12-9-2-15 15 2z"
        fill="none" stroke="var(--gold)" strokeOpacity=".5" strokeWidth="1.4" strokeLinejoin="round" />
      <g fill="none" stroke="url(#emg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 66V37M50 37c-6-5-14-6-21-4v26c7-2 15-1 21 4M50 37c6-5 14-6 21-4v26c-7-2-15-1-21 4" />
      </g>
    </svg>
  );
}
