"use client";

import { useEffect, type CSSProperties } from "react";
import { BURNED_OUT_MS } from "@/game/config";
import { Flame, FlameColor } from "./Flame";
import ScreenHeading from "./ScreenHeading";

/** Flakes of ash. They're worked out from their number, not at random, so every render agrees. */
const ASH = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 4 + ((i * 5) % 8),
  delay: 1100 + ((i * 397) % 2300),
  time: 2600 + ((i * 211) % 1800),
  sway: (i % 2 ? 1 : -1) * (14 + ((i * 13) % 34)),
  turn: (i * 83) % 360,
  color: ["#8d8583", "#6b6462", "#b3aaa7", "#544e4c"][i % 4],
  /** A few are still glowing when they start to fall. */
  hot: i % 6 === 0,
}));

/** The last life: the flame gutters and dies, the light goes with it, and ash drifts down over black. */
export default function BurnedOutScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, BURNED_OUT_MS);
    return () => clearTimeout(timer);
    // Runs once: the countdown must not restart if the parent re-renders.
  }, []);

  return (
    <main className="screen burned-out-screen">
      <div className="burned-out" style={{ animationDuration: `${BURNED_OUT_MS}ms` }}>
        <div className="dying-match">
          <div className="last-light" />
          <svg width="120" height="230" viewBox="0 0 120 230" aria-hidden="true">
            <FlameColor id="last-flame" />
            <path d="M60 120v104" stroke="#d99f72" strokeWidth="11" strokeLinecap="round" />
            {/* The char creeps down the stick, which bends as it goes. */}
            <path className="creeping-char" d="M60 118c-5 14 5 24 0 40c-3 10 2 16 0 24" pathLength="1" fill="none" stroke="#1b1415" strokeWidth="13" strokeLinecap="round" />
            <ellipse cx="60" cy="114" rx="11" ry="15" fill="#2a2120" stroke="#4b4140" />
            <ellipse className="last-ember" cx="60" cy="114" rx="9" ry="13" fill="#ff5a1f" />
            <path className="last-smoke" d="M60 96C42 82 76 66 60 46C48 30 70 18 62 2" fill="none" stroke="#a39b99" strokeWidth="5" strokeLinecap="round" />
            <g transform="translate(60 120) scale(1.12)">
              <g className="dying-flame">
                <Flame fill="url(#last-flame)" />
              </g>
            </g>
          </svg>
        </div>
        <ScreenHeading>Burned out</ScreenHeading>
        <div className="ash" aria-hidden="true">
          {ASH.map(({ left, size, delay, time, sway, turn, color, hot }, i) => (
            <i
              key={i}
              data-hot={hot}
              style={{
                left: `${left}%`,
                width: size,
                height: size * 0.7,
                background: color,
                animationDelay: `${delay}ms`,
                animationDuration: `${time}ms`,
                "--sway": `${sway}px`,
                "--turn": `${turn}deg`,
              } as CSSProperties}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
