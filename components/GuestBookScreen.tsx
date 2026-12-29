"use client";

import { useRef, useState, type FormEvent } from "react";
import { seeBoards, signGuestBook } from "@/app/actions";
import { HANDLE_MAX, NAME_MAX } from "@/game/config";
import type { RunView } from "@/game/view";
import type { Boards } from "@/server/store";
import { countTap } from "./countTap";
import ScreenHeading from "./ScreenHeading";

type Props = { run: RunView; onBoards: (boards: Boards) => void };

export default function GuestBookScreen({ run, onBoards }: Props) {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [error, setError] = useState("");
  const [posting, setPosting] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  async function post(event: FormEvent) {
    event.preventDefault();
    if (posting) return;
    if (!name.trim()) {
      setError("Add a name to post your score.");
      nameRef.current?.focus();
      return;
    }
    setPosting(true);
    setError("");
    try {
      const result = await signGuestBook(run.id, name, handle);
      if ("boards" in result) return onBoards(result.boards);
      setError(result.error);
    } catch {
      setError("Your score didn’t post. Check your connection and try again.");
    }
    setPosting(false);
  }

  /** Goes to the leaderboard without posting. */
  async function skip() {
    if (posting) return;
    countTap(run.id, "skip-name");
    setPosting(true);
    setError("");
    try {
      return onBoards(await seeBoards());
    } catch {
      setError("The leaderboard didn’t open. Check your connection and try again.");
    }
    setPosting(false);
  }

  return (
    <main className="screen guest-book-screen">
      <form className="column long" onSubmit={post} noValidate>
        <ScreenHeading>Add to the leaderboard</ScreenHeading>
        <p className="lead">You scored {run.score.toLocaleString("en-US")} points. No account or email needed.</p>
        <label className="field">
          Name
          <input
            ref={nameRef}
            value={name}
            maxLength={NAME_MAX}
            required
            autoComplete="nickname"
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
          />
        </label>
        <label className="field">
          Social handle (optional)
          <input
            value={handle}
            maxLength={HANDLE_MAX}
            placeholder="@yourhandle"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(event) => {
              setHandle(event.target.value);
              setError("");
            }}
          />
        </label>
        <p className="note">Names are public. Skip and your score still counts, just without a name.</p>
        <p className="form-error" role="alert">{error}</p>
        <div className="bottom-actions">
          <button className="main-button" type="submit" aria-disabled={posting}>
            {posting ? "Posting…" : "Post my score"}
          </button>
          <button className="link-button" type="button" onClick={skip}>Skip</button>
        </div>
      </form>
    </main>
  );
}
