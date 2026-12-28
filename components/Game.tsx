"use client";

import { useState } from "react";
import { giveUpRound, goToNextRound, pauseRound, resumeRound, startGame, submitAnswer } from "@/app/actions";
import type { AnswerMode, RunView } from "@/game/view";
import type { Boards } from "@/server/store";
import BurnedOutScreen from "./BurnedOutScreen";
import GuestBookScreen from "./GuestBookScreen";
import PlayScreen from "./PlayScreen";
import RegularsScreen from "./RegularsScreen";
import ResultsScreen from "./ResultsScreen";
import ShareScreen from "./ShareScreen";
import StartScreen from "./StartScreen";

export default function Game() {
  /** null while the player is on the start screen, the only place the answer mode can change. */
  const [run, setRun] = useState<RunView | null>(null);
  const [mode, setMode] = useState<AnswerMode>("type");
  /** True once the Burned out screen has had its five seconds. */
  const [burnedOut, setBurnedOut] = useState(false);
  /** True once they leave the results. Posting or skipping there opens the leaderboard. */
  const [signing, setSigning] = useState(false);
  const [boards, setBoards] = useState<Boards | null>(null);

  /** Set while the share screen is open. `beaten` is null until the score is on the leaderboard. */
  const [sharing, setSharing] = useState<{ beaten: number | null } | null>(null);

  function startOver() {
    setRun(null);
    setBurnedOut(false);
    setSigning(false);
    setBoards(null);
  }

  if (!run) {
    return <StartScreen mode={mode} onModeChange={setMode} onStart={() => startGame(mode)} onReady={setRun} />;
  }
  if (run.status === "playing") {
    return (
      <PlayScreen
        key={run.roundNumber}
        run={run}
        onAnswer={(guess, secondsLeft, asTyped) => submitAnswer(run.id, run.roundNumber, guess, secondsLeft, asTyped)}
        onTimeUp={() => giveUpRound(run.id, run.roundNumber)}
        onNext={() => goToNextRound(run.id, run.roundNumber)}
        onPause={() => pauseRound(run.id, run.roundNumber)}
        onResume={() => resumeRound(run.id, run.roundNumber)}
        onUpdate={setRun}
        onHome={startOver}
      />
    );
  }
  if (run.lives <= 0 && !burnedOut) return <BurnedOutScreen onDone={() => setBurnedOut(true)} />;
  if (sharing) return <ShareScreen run={run} beaten={sharing.beaten} onBack={() => setSharing(null)} />;
  if (boards) {
    return (
      <RegularsScreen boards={boards} run={run} onShare={(beaten) => setSharing({ beaten })} onAgain={startOver} />
    );
  }
  if (signing) return <GuestBookScreen run={run} onBoards={setBoards} />;
  return <ResultsScreen run={run} onSeeBoards={() => setSigning(true)} />;
}
