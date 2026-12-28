"use client";

import { useEffect, useState } from "react";
import { flameSize, matchShape } from "./matchShape";
import { prefersReducedMotion } from "./motion";
import { useBoxSize } from "./useBoxSize";

type Props = {
  seconds: number;
  secondsLeft: number;
  /** When the time runs out, in milliseconds. It moves later if the player gets extra time. */
  deadline: number;
  /** Holds the flame where it is. */
  paused: boolean;
  out: boolean;
};

/** From the end of the row to the middle of the head, in pixels. */
const HEAD_AT = 12;
/** From the bottom of the row to the middle of the stick. The rest of the row is for the flame. */
const STICK_UP = 11;

/** The countdown as a lit match lying across the top. It burns from its head, on the right, to the left, and goes up in smoke when the round is answered. */
export default function BurningMatch({ seconds, secondsLeft, deadline, paused, out }: Props) {
  const { ref, width, height } = useBoxSize<HTMLDivElement>();
  /** From 0 to 1, updated every frame so the burn is smooth. */
  const [smooth, setSmooth] = useState<number | null>(null);

  useEffect(() => {
    if (out || paused || prefersReducedMotion()) return;
    let frame = requestAnimationFrame(function burn() {
      const burned = Math.min(1, Math.max(0, 1 - (deadline - Date.now()) / (seconds * 1000)));
      // Extra time slides the flame back along the stick, rather than jumping.
      setSmooth((last) => Math.max(burned, (last ?? 0) - 0.01));
      frame = requestAnimationFrame(burn);
    });
    return () => cancelAnimationFrame(frame);
  }, [out, seconds, deadline, paused]);

  const burned = smooth ?? 1 - secondsLeft / seconds;
  const { front, blackened, wood, char, ridge, head } = matchShape(HEAD_AT, width, burned);
  const stickY = height - STICK_UP;
  const size = (flameSize(burned) * height) / 72;
  // The stick is drawn upright and turned on its side, but the flame and smoke always rise.
  const onItsSide = `translate(${width} ${stickY}) rotate(90)`;
  const flameAt = `translate(${width - front} ${stickY + 4}) scale(${size})`;

  return (
    <div ref={ref} className="burning-match" data-out={out} aria-hidden="true">
      {width > 0 && (
        <svg width={width} height={height}>
          <defs>
            <linearGradient id="wood" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#f6c79c" />
              <stop offset="0.6" stopColor="#eeb283" />
              <stop offset="1" stopColor="#cf8c5e" />
            </linearGradient>
            <linearGradient id="fire" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f0641e" />
              <stop offset="0.55" stopColor="#fb9a20" />
              <stop offset="1" stopColor="#ffc52e" />
            </linearGradient>
            {/* Red-hot just above the burning edge, cooling to black. */}
            <linearGradient id="ember" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={front - 48} y2={front + 4}>
              <stop offset="0" stopColor="#e8321a" stopOpacity="0" />
              <stop offset="0.6" stopColor="#e8321a" />
              <stop offset="1" stopColor="#ff7a1f" />
            </linearGradient>
          </defs>
          {!out && (
            <g transform={flameAt}>
              <g className="burn-flame">
                <path d="M0 6C-20 6-31-8-27-27C-23-43-9-50-8-73C-7-84 0-93 7-100C6-83 15-75 22-58C31-38 32-14 19-2C13 4 7 6 0 6Z" fill="url(#fire)" />
                <path d="M-1 4C-15 4-22-7-19-22C-16-35-5-41-3-60C2-67 4-70 5-76C8-58 21-44 21-24C21-8 13 4-1 4Z" fill="#ffd93d" />
              </g>
            </g>
          )}
          <g transform={onItsSide}>
            <path d={wood} fill="url(#wood)" />
            <path d={char} className="char" />
            <path d={ridge} fill="none" stroke="#6f6466" strokeWidth="1.4" strokeLinecap="round" />
            <path d={head} className="char" />
            <path d={head} fill="#c93a2b" opacity={1 - blackened} />
            <ellipse cx="-3" cy={HEAD_AT - 4} rx="1.8" ry="3" fill="#fff" opacity="0.22" />
            {!out && <path d={ridge} fill="none" stroke="url(#ember)" strokeWidth="3.4" strokeLinecap="round" />}
          </g>
          {!out && (
            <>
              {/* A smaller tongue of flame licks across the front of the stick. */}
              <g transform={flameAt}>
                <path className="burn-flame lick" d="M-14 3C-22-6-20-17-11-25C-3-31 8-33 9-48C20-34 20-17 13-7C7 2-4 8-14 3Z" fill="#fb8a1e" />
                <path className="burn-flame lick" d="M-10 1C-15-6-12-13-5-18C1-22 6-24 7-32C14-22 13-11 8-4C3 3-4 5-10 1Z" fill="#ffe45c" />
              </g>
            </>
          )}
          {out && (
            <g transform={`translate(${Math.max(width - front, 14)} ${stickY - 2}) scale(0.6)`}>
              <g className="burn-smoke" fill="none" stroke="#c3c8d4" strokeLinecap="round">
                <path d="M2-4C-16-10-16-26-3-26C9-26 8-12-2-14" strokeWidth="6" />
                <path d="M4-24C18-30 16-46 4-45C-6-44-4-34 4-36" strokeWidth="4.5" />
                <path d="M3-46C-6-52 8-58 1-68" strokeWidth="2.5" />
              </g>
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
