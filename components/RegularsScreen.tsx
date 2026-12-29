"use client";

import { useState } from "react";
import { LEADERBOARD_SIZE } from "@/game/config";
import { percentBeaten, wholePercent } from "@/game/percentile";
import type { AnswerMode, RunView } from "@/game/view";
import type { Boards } from "@/server/store";
import { countTap } from "./countTap";
import ModeToggle from "./ModeToggle";
import PercentileCurve from "./PercentileCurve";
import ScreenHeading from "./ScreenHeading";
import ShareGamePair from "./ShareGamePair";

type Props = {
  boards: Boards;
  /** The game just played. The leaderboard for its mode shows first. */
  run: RunView;
  /** Gets the percent of players beaten, for the picture. */
  onShare: (beaten: number) => void;
  onAgain: () => void;
};

export default function RegularsScreen({ boards, run, onShare, onAgain }: Props) {
  const [mode, setMode] = useState<AnswerMode>(run.mode);
  const { rows, counts } = boards[mode];
  // Their game counts for the percentile even if they skipped posting it.
  const playerScore = mode === run.mode ? run.score : undefined;

  return (
    <main className="screen regulars-screen">
      <div className="column long">
        <ScreenHeading>Regulars</ScreenHeading>
        <p className="note" id="board-label">Top matchbook grabbers</p>
        <ModeToggle mode={mode} onChange={setMode} labelledBy="board-label" />
        <button
          className="main-button play-again"
          onClick={() => {
            countTap(run.id, "play-again");
            onAgain();
          }}
        >
          Play again
        </button>
        {counts.length > 0 && (
          <PercentileCurve key={mode} counts={counts} playerScore={playerScore} />
        )}
        {playerScore !== undefined && (
          <ShareGamePair run={run}>
            <button
              className="main-button"
              onClick={() => {
                countTap(run.id, "share-results");
                onShare(wholePercent(percentBeaten(counts, playerScore, playerScore)));
              }}
            >
              Share results
            </button>
          </ShareGamePair>
        )}
        {rows.length === 0 && (
          <p className="empty-board">
            {counts.length > 0 ? "No names on this board yet." : "No scores here yet. Play this mode to be the first."}
          </p>
        )}
        {rows.length > 0 && (
          <table className="board">
            <thead>
              <tr>
                <th scope="col" aria-label="Rank">#</th>
                <th scope="col">Name</th>
                <th scope="col">Points</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                // A player outside the top scores gets their own row at the end, set apart by a dashed line.
                <tr key={row.id} data-player={row.isPlayer} data-apart={row.rank > LEADERBOARD_SIZE}>
                  <td>{row.rank}</td>
                  <td>
                    <strong>{row.name}{row.isPlayer && " (you)"}</strong> {row.handle && <small>{row.handle}</small>}
                  </td>
                  <td>{row.score.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
