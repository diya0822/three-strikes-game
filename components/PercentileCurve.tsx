"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { MAX_POINTS } from "@/game/config";
import { percentBeaten, wholePercent, type ScoreCounts } from "@/game/percentile";
import { useBoxSize } from "./useBoxSize";

type Props = {
  counts: ScoreCounts;
  /** Left out on the leaderboard for the mode they didn't play. */
  playerScore?: number;
};

/** The curve is drawn through a score every this many points, and labeled every AXIS_STEP. */
const STOP_STEP = 50;
const AXIS_STEP = 500;
const HEIGHT = 190;
const EDGE = { top: 30, right: 14, bottom: 24, left: 40 };

type Point = { x: number; y: number };

/** A smooth line through the points that never dips, because a higher score never beats fewer players. */
function smoothLine(points: Point[]): string {
  const slopes = points.slice(1).map((point, i) => (point.y - points[i].y) / (point.x - points[i].x));
  const tangents = points.map((_, i) => {
    const [before, after] = [slopes[i - 1] ?? 0, slopes[i] ?? 0];
    return before * after > 0 ? (2 * before * after) / (before + after) : 0;
  });
  return points.reduce((path, { x, y }, i) => {
    if (i === 0) return `M${x} ${y}`;
    const last = points[i - 1];
    const third = (x - last.x) / 3;
    return `${path}C${last.x + third} ${last.y + tangents[i - 1] * third} ${x - third} ${y - tangents[i] * third} ${x} ${y}`;
  }, "");
}

/** What share of players each score beats, with the player marked on the curve. */
export default function PercentileCurve({ counts, playerScore }: Props) {
  const others = counts.reduce((sum, count) => sum + count.players, 0) - (playerScore === undefined ? 0 : 1);
  if (others > 0) return <Curve counts={counts} playerScore={playerScore} others={others} />;
  return (
    <section className="curve-card">
      <h2>You’re the first one here</h2>
      <p>Your place on the curve shows up once someone else finishes a game.</p>
    </section>
  );
}

function Curve({ counts, playerScore, others }: Props & { others: number }) {
  const { ref, width } = useBoxSize<HTMLDivElement>();
  /** The score being pointed at, or null to show the player's own. */
  const [pointed, setPointed] = useState<number | null>(null);

  const isPlayer = playerScore !== undefined;
  // The player's own score is one of the stops, so their dot sits right on the line.
  const stops = [...new Set([...Array.from({ length: MAX_POINTS / STOP_STEP + 1 }, (_, i) => i * STOP_STEP), playerScore ?? 0])]
    .sort((a, b) => a - b);
  const percentAt = (score: number) => percentBeaten(counts, score, playerScore);

  const xOf = (score: number) => EDGE.left + (score / MAX_POINTS) * (width - EDGE.left - EDGE.right);
  const yOf = (percent: number) => EDGE.top + (1 - percent / 100) * (HEIGHT - EDGE.top - EDGE.bottom);
  const at = (score: number) => ({ x: xOf(score), y: yOf(percentAt(score)) });
  const base = yOf(0);

  const beaten = isPlayer ? wholePercent(percentAt(playerScore)) : 0;
  const people = `${others.toLocaleString("en-US")} ${isPlayer ? "other " : ""}${others === 1 ? "player" : "players"}`;
  const heading = !isPlayer
    ? "How scores compare"
    : beaten > 0
      ? `You beat ${beaten}% of players`
      : "Everyone else tied or beat you";

  const shown = pointed ?? playerScore ?? null;
  const spot = shown === null ? null : at(shown);
  const label =
    shown === null ? "" : pointed === null ? `You: ${shown.toLocaleString("en-US")}` : `${shown.toLocaleString("en-US")} beats ${wholePercent(percentAt(shown))}%`;
  // The curve only ever rises, so up and to the left of the dot is clear. Near the left edge, go higher instead.
  const labelAt = !spot
    ? null
    : spot.x > EDGE.left + 100
      ? { x: spot.x - 4, y: spot.y - 13, textAnchor: "end" as const }
      : { x: EDGE.left + 6, y: spot.y - 24, textAnchor: "start" as const };

  function point(event: PointerEvent) {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left - EDGE.left) / (width - EDGE.left - EDGE.right);
    const score = share * MAX_POINTS;
    setPointed(stops.reduce((best, stop) => (Math.abs(stop - score) < Math.abs(best - score) ? stop : best)));
  }

  function step(event: KeyboardEvent) {
    const change = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!change) return;
    event.preventDefault();
    setPointed(stops[Math.min(stops.length - 1, Math.max(0, stops.indexOf(shown ?? 0) + change))]);
  }

  const line = width > 0 ? smoothLine(stops.map(at)) : "";

  return (
    <section className="curve-card">
      <h2>{heading}</h2>
      <p>Percent of players each score beats, out of {people}</p>
      <div
        ref={ref}
        className="curve"
        role="slider"
        tabIndex={0}
        aria-label="Score"
        aria-valuemin={0}
        aria-valuemax={MAX_POINTS}
        aria-valuenow={shown ?? 0}
        aria-valuetext={`A score of ${shown ?? 0} beats ${wholePercent(percentAt(shown ?? 0))}% of players`}
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={() => setPointed(null)}
        onKeyDown={step}
        onBlur={() => setPointed(null)}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {[0, 50, 100].map((percent) => (
              <g key={percent}>
                <line className="curve-grid" x1={EDGE.left} x2={width - EDGE.right} y1={yOf(percent)} y2={yOf(percent)} />
                <text x={EDGE.left - 8} y={yOf(percent) + 4} textAnchor="end">{percent}%</text>
              </g>
            ))}
            {stops.filter((score) => score % AXIS_STEP === 0).map((score) => (
              <text key={score} x={xOf(score)} y={HEIGHT - 5} textAnchor={score === MAX_POINTS ? "end" : "middle"}>
                {score.toLocaleString("en-US")}
              </text>
            ))}
            <path className="curve-fill" d={`${line}L${xOf(MAX_POINTS)} ${base}L${xOf(0)} ${base}Z`} />
            <path className="curve-line" d={line} pathLength={1} />
            {spot && labelAt && (
              <>
                <line className="curve-drop" x1={spot.x} x2={spot.x} y1={spot.y} y2={base} />
                <circle className="curve-dot" cx={spot.x} cy={spot.y} r="7" />
                <text className="curve-label" {...labelAt}>{label}</text>
              </>
            )}
          </svg>
        )}
      </div>
      <p className="curve-axis">Points</p>
    </section>
  );
}
