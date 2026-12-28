"use client";

import type { CSSProperties } from "react";
import type { Level } from "@/game/config";
import { Flame, FlameColor } from "./Flame";
import ScreenHeading from "./ScreenHeading";

const LEVELS: Level[] = ["easy", "medium", "hard"];
const NOTES: Partial<Record<Level, string>> = {
  medium: "From here on, you only see part of the matchbook.",
  hard: "Now you only get one small detail.",
};
/** How far each match leans, in degrees, for its flame to reach the next one. */
const LEAN = [34, 28];
/** Which way the sparks fly when a match catches. */
const SPARKS = [[-34, -18], [-22, -44], [-4, -58], [16, -50], [32, -28], [38, -4]];
/** Sizes for the flames along the bottom, repeated across the screen. */
const FIRE = [0.8, 1.05, 0.7, 1.15, 0.9, 0.75, 1.1];

type Props = { level: Level; onSkip: () => void };

/**
 * A short stop between levels: the last lit match leans over and lights the next one, the level lands, and fire
 * rises behind it, higher for level 3. It moves on by itself, or with a tap.
 */
export default function LevelUpScreen({ level, onSkip }: Props) {
  const newest = LEVELS.indexOf(level);
  return (
    <main
      className="screen level-up-screen"
      data-level={level}
      onClick={onSkip}
      onKeyDown={(event) => !event.repeat && event.key === "Enter" && onSkip()}
    >
      <svg className="level-fire" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <FlameColor id="level-flame" />
        <rect y="108" width="1440" height="12" fill="#ffc52e" />
        {Array.from({ length: 31 }, (_, i) => (
          <g key={i} transform={`translate(${i * 48} 116) scale(${FIRE[i % FIRE.length]})`}>
            <g className="burn-flame" style={{ animationDelay: `${(i % 4) * -110}ms` }}>
              <Flame fill="url(#level-flame)" />
            </g>
          </g>
        ))}
      </svg>
      <div className="level-up">
        <svg className="level-matches" width="168" height="132" viewBox="0 0 168 132" aria-hidden="true">
          {LEVELS.map((name, i) => (
            <g key={name} transform={`translate(${34 + i * 50} 0) rotate(${(i - 1) * 7} 0 132)`}>
              <g className={i === newest - 1 ? "lighting" : undefined} style={{ "--lean": `${LEAN[i]}deg` } as CSSProperties}>
                <path d="M0 58v70" stroke="#eeb283" strokeWidth="8" strokeLinecap="round" />
                <ellipse cy="54" rx="8" ry="11" fill="#c93a2b" />
                {i <= newest && <ellipse className={i === newest ? "charring" : undefined} cy="54" rx="8" ry="11" fill="#1b1415" />}
                {i <= newest && (
                  <g transform="translate(0 57) scale(.52)">
                    <g className={i === newest ? "new-flame" : undefined}>
                      <g className="burn-flame">
                        <Flame fill="url(#level-flame)" />
                      </g>
                    </g>
                  </g>
                )}
                {i === newest &&
                  SPARKS.map(([x, y]) => (
                    <circle
                      key={x}
                      className="catch-spark"
                      cy="46"
                      r="3"
                      fill="#ffd93d"
                      style={{ "--x": `${x}px`, "--y": `${y}px` } as CSSProperties}
                    />
                  ))}
              </g>
            </g>
          ))}
        </svg>
        <ScreenHeading>
          <span className="level-lead">You made it to</span> <span className="level-name">Level {newest + 1}</span>
        </ScreenHeading>
        <p className="lead">{NOTES[level]}</p>
      </div>
    </main>
  );
}
