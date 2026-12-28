import { Flame, FlameColor } from "./Flame";

/** Where each flame stands along the banner, its size, and when it catches, in milliseconds. */
const FLAMES = [
  { x: 14, size: 1.05, delay: 60 },
  { x: 62, size: 1.3, delay: 20 },
  { x: 112, size: 1.1, delay: 70 },
  { x: 156, size: 1.45, delay: 0 },
  { x: 204, size: 1.2, delay: 50 },
  { x: 250, size: 1.4, delay: 10 },
  { x: 300, size: 1.1, delay: 80 },
  { x: 346, size: 1.25, delay: 30 },
];
const SPARKS = [
  { x: 48, delay: 260 },
  { x: 118, delay: 380 },
  { x: 182, delay: 220 },
  { x: 246, delay: 420 },
  { x: 318, delay: 300 },
];

/**
 * Fire for a right answer. One that earned the speed bonus goes up in flames that burn down to show "Grabbed it!".
 * Any other gets small flames flickering along the top edge. It plays once, and never blocks a tap.
 */
export default function WinFire({ fast }: { fast: boolean }) {
  return (
    <svg className="win-fire" viewBox="0 0 360 110" preserveAspectRatio="none" aria-hidden="true">
      <FlameColor id="win-fire" />
      {FLAMES.map(({ x, size, delay }) => (
        <g key={x} transform={fast ? `translate(${x} 104) scale(${size})` : `translate(${x} 0) scale(${size * 0.26})`}>
          <g className={fast ? "win-flame" : "win-flicker"} style={{ animationDelay: `${delay}ms` }}>
            <Flame fill="url(#win-fire)" />
          </g>
        </g>
      ))}
      {fast && SPARKS.map(({ x, delay }) => (
        <circle key={x} className="win-spark" cx={x} cy="40" r="3" fill="#ffc52e" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </svg>
  );
}
