"use client";

import { useState, type ReactNode } from "react";
import { SHARE_ADDRESS } from "@/game/config";
import { shareMessage } from "@/game/message";
import type { RunView } from "@/game/view";
import { countTap } from "./countTap";

type Props = {
  run: RunView;
  /** The button that goes beside it. */
  children: ReactNode;
};

/** A button that sends friends a message with the score and a link to play, next to one other button. */
export default function ShareGamePair({ run, children }: Props) {
  const [note, setNote] = useState("");

  async function sendGame() {
    const text = shareMessage(run.pocketed.length);
    const url = SHARE_ADDRESS ? `https://${SHARE_ADDRESS}` : window.location.origin;
    setNote("");
    countTap(run.id, "share-game");

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text, url });
        return countTap(run.id, "share-game-sent");
      } catch (error) {
        // Closing the share menu isn't a problem.
        if ((error as Error).name === "AbortError") return;
      }
    }
    // Without a share menu, phones open a text message and computers copy it.
    const message = `${text} ${url}`;
    if (window.matchMedia("(pointer: coarse)").matches) {
      window.location.href = `sms:?&body=${encodeURIComponent(message)}`;
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      setNote("Message copied. Paste it anywhere to send it.");
    } catch {
      setNote(`Copy this to send it: ${message}`);
    }
  }

  return (
    <div className="share-buttons">
      <div className="button-pair">
        {children}
        <button className="ghost-button share-game" onClick={sendGame}>Share the game</button>
      </div>
      <p className="note" role="status">{note}</p>
    </div>
  );
}
