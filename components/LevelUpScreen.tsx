"use client";

import type { Level } from "@/game/config";
import ScreenHeading from "./ScreenHeading";

const LEVELS: Level[] = ["easy", "medium", "hard"];
const NOTES: Partial<Record<Level, string>> = {
  medium: "From here on, you only see part of the matchbook.",
  hard: "Now you only get one small detail.",
};

type Props = { level: Level; onSkip: () => void };

/** A short stop between levels, with one more match lit each time. It moves on by itself, or with a tap. */
export default function LevelUpScreen({ level, onSkip }: Props) {
  const lit = LEVELS.indexOf(level) + 1;
  return (
    <main className="screen level-up-screen" onClick={onSkip} onKeyDown={(event) => !event.repeat && event.key === "Enter" && onSkip()}>
      <div className="level-up">
        <svg width="168" height="132" viewBox="0 0 168 132" aria-hidden="true">
          {LEVELS.map((name, i) => (
            <g key={name} transform={`translate(${34 + i * 50} 0) rotate(${(i - 1) * 7} 0 132)`}>
              <path d="M0 58v70" stroke="#eeb283" strokeWidth="8" strokeLinecap="round" />
              <ellipse cy="54" rx="8" ry="11" fill={i < lit ? "#1b1415" : "#c93a2b"} />
              {i < lit && (
                <g className={i === lit - 1 ? "new-flame" : undefined}>
                  <path d="M0 60C-15 60-20 46-15 34C-11 24-4 20-3 6C8 14 18 30 17 43C16 54 9 60 0 60Z" fill="#fb9a20" />
                  <path d="M0 58C-9 58-12 49-8 41C-5 35 0 32 1 23C8 31 11 38 10 46C9 54 5 58 0 58Z" fill="#ffd93d" />
                </g>
              )}
            </g>
          ))}
        </svg>
        <ScreenHeading>You made it to {level}</ScreenHeading>
        <p className="lead">{NOTES[level]}</p>
      </div>
    </main>
  );
}
