"use client";

import { useState } from "react";
import { LIT_MS } from "@/game/config";
import type { AnswerMode, RunView } from "@/game/view";
import { wait } from "./motion";
import ModePicker from "./ModePicker";
import Striker from "./Striker";

type Props = {
  mode: AnswerMode;
  onModeChange: (mode: AnswerMode) => void;
  /** Asks the server for a new game. */
  onStart: () => Promise<RunView>;
  onReady: (run: RunView) => void;
};

/** One closed matchbook: the cover on top, and the striker flap along the bottom. */
export default function StartScreen({ mode, onModeChange, onStart, onReady }: Props) {
  const [lit, setLit] = useState(false);
  /** Goes up after a failed start, which hands the player a fresh match. */
  const [failures, setFailures] = useState(0);

  async function start() {
    setLit(true);
    try {
      const [run] = await Promise.all([onStart(), wait(LIT_MS)]);
      onReady(run);
    } catch {
      setLit(false);
      setFailures((count) => count + 1);
    }
  }

  return (
    <main className="screen start-screen">
      <div className="column start">
        <div className="front-cover">
          <div className="cover-title">
            <h1><span>Three</span> <span>Strikes</span></h1>
            <p>Name the restaurant from the matchbook. How far can you get?</p>
          </div>
          <ModePicker mode={mode} onChange={onModeChange} disabled={lit} />
          <p className="form-error" role="alert">
            {failures > 0 && !lit && "The game didn’t start. Check your connection and try again."}
          </p>
        </div>
        <Striker key={failures} lit={lit} onStrike={start} />
      </div>
    </main>
  );
}
