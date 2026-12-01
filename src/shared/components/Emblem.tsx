// Noor mark: the letter nun as a bowl, its dot a sun with eight rays.
const BOWL = "M96 250C96 410 416 410 416 250";
const RAYS = "M322.0 164.0L376.0 150.0L322.0 136.0ZM292.8 206.6L340.9 234.9L312.6 186.8ZM242.0 216.0L256.0 270.0L270.0 216.0ZM199.4 186.8L171.1 234.9L219.2 206.6ZM190.0 136.0L136.0 150.0L190.0 164.0ZM219.2 93.4L171.1 65.1L199.4 113.2ZM270.0 84.0L256.0 30.0L242.0 84.0ZM312.6 113.2L340.9 65.1L292.8 93.4Z";
export default function Emblem({ size = 72 }: { size?: number }) {
  return (
    <svg viewBox="56 24 400 388" width={size} height={size * 388 / 400} aria-hidden>
      <path d={BOWL} fill="none" stroke="var(--brown)" strokeWidth="62" strokeLinecap="round" />
      <path d={RAYS} fill="var(--gold)" />
      <circle cx="256" cy="150" r="46" fill="var(--gold)" />
    </svg>
  );
}
