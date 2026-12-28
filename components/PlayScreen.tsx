"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { isBlankGuess } from "@/game/answers";
import { ANSWER_DELAY_MS, GUESS_SECONDS, HURRY_SECONDS, LEVEL_UP_MS, NEXT_DELAY_MS, POINTS } from "@/game/config";
import type { AnswerReply, RunView } from "@/game/view";
import BurningMatch from "./BurningMatch";
import LevelUpScreen from "./LevelUpScreen";
import MatchbookCover from "./MatchbookCover";
import { prefersReducedMotion, wait } from "./motion";
import { useKeyboardSpace } from "./useKeyboardSpace";
import WinFire from "./WinFire";

type Props = {
  run: RunView;
  /** These ask the server, which checks the answer and keeps the score. */
  onAnswer: (guess: string, secondsLeft: number, asTyped: boolean) => Promise<AnswerReply>;
  onTimeUp: () => Promise<RunView>;
  onNext: () => Promise<RunView>;
  onPause: () => Promise<RunView>;
  onResume: () => Promise<RunView>;
  onUpdate: (run: RunView) => void;
  /** Leaves the game for the start screen. */
  onHome: () => void;
};

/** What the player just pressed, while the server replies and before the screen changes. */
type Pending = { kind: "answer"; guess: string; shown: number } | { kind: "late" } | { kind: "next" | "pause" | "resume" };

const HEADLINES = { right: "Grabbed it!", wrong: "Not quite", late: "Time’s up" };

/** Stops a held-down Enter from answering and then skipping past the result. */
const ignoreHeldKey = (event: KeyboardEvent) => {
  if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
};

/** Whole seconds until a time, rounded up so the clock only says 0 when the time is gone. */
const timeUntil = (time: number) => Math.max(0, Math.ceil((time - Date.now()) / 1000));

/**
 * The rounds of one game. It stays in place from round to round, because replacing the text box
 * would close a phone's keyboard and resize the whole screen.
 */
export default function PlayScreen({ run, onAnswer, onTimeUp, onNext, onPause, onResume, onUpdate, onHome }: Props) {
  const [guess, setGuess] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [failed, setFailed] = useState(false);
  /** The spelling the server thinks was meant, until the player picks one or edits their guess. */
  const [suggestion, setSuggestion] = useState<string | null>(null);
  /** Set when a guess looks misspelled, but not close enough to suggest a name. Cleared once they edit it. */
  const [checkSpelling, setCheckSpelling] = useState<{ extraSeconds: number } | null>(null);
  const seconds = GUESS_SECONDS[run.mode];
  const [deadline, setDeadline] = useState(() => Date.now() + seconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(seconds);
  /** Milliseconds that were left on the clock at the pause, or null while playing. */
  const [pausedWith, setPausedWith] = useState<number | null>(null);
  const paused = pausedWith !== null;
  const keyboardSpace = useKeyboardSpace();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const suggestionRef = useRef<HTMLButtonElement>(null);

  const { mode, roundNumber } = run;
  const answered = run.result !== null;
  const outOfTime = secondsLeft === 0 && !answered;
  /** On a phone, the text box keeps the keyboard open through the result, so the layout holds still. */
  const holdKeyboard = mode === "type" && !paused && keyboardSpace !== null;
  const asking = !answered && !outOfTime;

  /** Shows the press for at least a beat, then the server's reply. Extra presses during the wait are ignored. */
  async function send(next: Pending, delay: number, request: () => Promise<AnswerReply>) {
    if (pending) return;
    setPending(next);
    setFailed(false);
    try {
      const [reply] = await Promise.all([request(), wait(prefersReducedMotion() ? 0 : delay)]);
      if ("suggestion" in reply) {
        setSuggestion(reply.suggestion);
      } else if ("checkSpelling" in reply) {
        const later = deadline + reply.checkSpelling.extraSeconds * 1000;
        setCheckSpelling(reply.checkSpelling);
        setDeadline(later);
        setSecondsLeft(timeUntil(later));
      } else {
        onUpdate(reply.run);
        // The clock ticks on while the server checks. Set it back to the time they answered.
        if (next.kind === "answer") setSecondsLeft(next.shown);
        if (reply.run.result) {
          setGuess("");
          setSuggestion(null);
          setCheckSpelling(null);
        }
        if (reply.run.roundNumber !== roundNumber) {
          setGuess("");
          setDeadline(Date.now() + seconds * 1000);
          setSecondsLeft(seconds);
        }
      }
    } catch {
      setFailed(true);
    }
    setPending(null);
  }

  const submitAnswer = (text: string, asTyped = false) =>
    send({ kind: "answer", guess: text, shown: secondsLeft }, ANSWER_DELAY_MS, () => onAnswer(text, secondsLeft, asTyped));

  const sendTimeUp = () => send({ kind: "late" }, 0, async () => ({ run: await onTimeUp() }));

  const endLevelUp = useRef(() => {});

  /** The next round is only asked for once the level message is done, so its clock hasn't started yet. */
  const goToNext = () =>
    send({ kind: "next" }, run.levelUp ? 0 : NEXT_DELAY_MS, async () => {
      if (run.levelUp) {
        await new Promise<void>((done) => {
          endLevelUp.current = done;
          setTimeout(done, LEVEL_UP_MS);
        });
      }
      return { run: await onNext() };
    });

  /** The clock stops at the press, and only starts again once the server has restarted its own. */
  function pause() {
    const left = Math.max(0, deadline - Date.now());
    if (answered) return setPausedWith(left);
    send({ kind: "pause" }, 0, async () => {
      const next = await onPause();
      if (next.paused) {
        setPausedWith(left);
        setSecondsLeft(Math.ceil(left / 1000));
      }
      return { run: next };
    });
  }

  function resume() {
    if (answered) return setPausedWith(null);
    send({ kind: "resume" }, 0, async () => {
      const next = await onResume();
      setDeadline(Date.now() + (pausedWith ?? 0));
      setPausedWith(null);
      return { run: next };
    });
  }

  // Counts from the clock, not from ticks, so it stays right if the phone sleeps. It stops at the answer.
  useEffect(() => {
    if (answered || paused) return;
    const timer = setInterval(() => setSecondsLeft(timeUntil(deadline)), 200);
    return () => clearInterval(timer);
  }, [answered, deadline, paused]);

  // A guess already on its way gets its reply first. After a failure, the player retries with a button.
  useEffect(() => {
    if (outOfTime && !pending && !failed) sendTimeUp();
  });

  /** A tap outside the text box would close the phone's keyboard. The tap itself still works. */
  function keepKeyboard(event: MouseEvent) {
    if (holdKeyboard && !(event.target instanceof HTMLInputElement)) event.preventDefault();
  }

  // The button just pressed disappears on each step, so move focus on for keyboard players.
  useEffect(() => {
    if (holdKeyboard) return inputRef.current?.focus();
    (paused ? resumeRef : run.result ? nextRef : mode === "type" ? inputRef : headingRef).current?.focus();
  }, [roundNumber, run.result, mode, paused]);

  useEffect(() => {
    if (suggestion && !holdKeyboard) suggestionRef.current?.focus();
  }, [suggestion]);

  useEffect(() => {
    if (checkSpelling) inputRef.current?.focus();
  }, [checkSpelling]);

  if (run.levelUp && pending?.kind === "next") {
    return <LevelUpScreen level={run.levelUp} onSkip={() => endLevelUp.current()} />;
  }

  return (
    <main
      className="screen"
      data-keyboard={keyboardSpace !== null}
      style={keyboardSpace ?? undefined}
      onKeyDown={ignoreHeldKey}
      onMouseDown={keepKeyboard}
    >
      <div className="column play" data-pending={pending?.kind} data-result={run.result} data-paused={paused}>
        <div className="status-bar">
          <div>
            <h1 ref={headingRef} tabIndex={-1}>Matchbook {roundNumber}</h1>
            <p>Score {run.score.toLocaleString("en-US")}</p>
          </div>
          <span
            role="timer"
            aria-label={`${secondsLeft} seconds left`}
            className="seconds"
            data-hurry={!answered && secondsLeft <= HURRY_SECONDS[run.mode]}
            data-pulse={!answered && !paused && !outOfTime && secondsLeft <= HURRY_SECONDS[run.mode]}
          >
            {secondsLeft}
          </span>
          <div className="lives">
            <p>Lives {run.lives}</p>
            {!paused && (
              <button className="pause-button" aria-label="Pause" onClick={pause}>
                <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
                  <path d="M3 2v12M11 2v12" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <BurningMatch key={roundNumber} seconds={seconds} secondsLeft={secondsLeft} deadline={deadline} paused={paused} out={answered || outOfTime} />

        <div className="tablecloth">
          {/* Hidden while paused, so a pause can't be used to study the picture. */}
          {paused ? <p className="paused-sign">Paused</p> : <MatchbookCover key={roundNumber} src={run.cover} />}
        </div>

        <div className="answers">
          {paused ? (
            <>
              <button ref={resumeRef} className="main-button" onClick={resume}>Keep playing</button>
              <button className="ghost-button" onClick={onHome}>Return home</button>
              <p className="note">Going home ends this game, and its score won’t be saved.</p>
            </>
          ) : (
            <>
              {asking && mode === "choice" && (
                <div className="choices" key={roundNumber}>
                  {run.choices.map((name) => (
                    <button
                      key={name}
                      className="choice"
                      data-picked={pending?.kind === "answer" && pending.guess === name}
                      onClick={() => submitAnswer(name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}

              {mode === "type" && (asking || holdKeyboard) && (
                <form
                  className="guess-form"
                  data-away={!asking}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (answered) return void goToNext();
                    if (outOfTime) return;
                    if (isBlankGuess(guess)) return;
                    // Sending the same guess again after the spelling note means they're sure of it.
                    submitAnswer(guess, checkSpelling !== null);
                  }}
                >
                  <input
                    ref={inputRef}
                    aria-label={answered ? "Press Enter to go on" : "Your guess"}
                    placeholder="Restaurant name"
                    maxLength={60}
                    value={guess}
                    onChange={(event) => {
                      // Not readOnly, which can close a phone's keyboard.
                      if (pending || !asking) return;
                      setGuess(event.target.value);
                      setSuggestion(null);
                      setCheckSpelling(null);
                    }}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                  />
                  <button type="submit" tabIndex={asking ? undefined : -1}>Guess</button>
                </form>
              )}

              {asking && checkSpelling && (
                <p className="spelling-note" role="alert">
                  <strong>Check your spelling{checkSpelling.extraSeconds > 0 && ` · +${checkSpelling.extraSeconds} seconds`}</strong>
                  Fix it, or press Guess again to keep it.
                </p>
              )}

              {asking && suggestion && (
                <div className="suggestion" role="group" aria-labelledby="suggestion-question">
                  <p id="suggestion-question">Did you mean <strong>{suggestion}</strong>?</p>
                  <button ref={suggestionRef} className="main-button" onClick={() => submitAnswer(suggestion)}>
                    Yes, guess {suggestion}
                  </button>
                  <button className="ghost-button" onClick={() => submitAnswer(guess, true)}>
                    No, keep “{guess.trim()}”
                  </button>
                </div>
              )}

              {outOfTime && failed && (
                <button className="main-button" onClick={sendTimeUp}>Try again</button>
              )}

              <div role="status">
                {run.result && run.answer && (
                  <div className={`banner ${run.result}`} data-fast={(run.won?.bonus ?? 0) > 0}>
                    <strong>{HEADLINES[run.result]}{run.won && ` +${run.won.base + run.won.bonus}`}</strong>
                    <span>{run.answer.name} · {run.answer.neighborhood}</span>
                    {run.won && (
                      <small>
                        {run.won.bonus > 0
                          ? `${run.won.base} points + ${run.won.bonus} for speed`
                          : `Answer in under ${POINTS[mode].within} seconds for +${POINTS[mode].bonus}`}
                      </small>
                    )}
                    {run.won && <WinFire fast={run.won.bonus > 0} />}
                  </div>
                )}
              </div>
              {run.result && (
                <button
                  ref={nextRef}
                  className="main-button"
                  onClick={goToNext}
                >
                  {run.isLast ? "See your haul" : "Next matchbook"}
                </button>
              )}
            </>
          )}
          <p className="form-error" role="alert">
            {failed && "That didn’t go through. Check your connection and try again."}
          </p>
        </div>
      </div>
    </main>
  );
}
