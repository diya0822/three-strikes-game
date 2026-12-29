"use client";

import { useEffect, useState } from "react";
import type { RunView } from "@/game/view";
import type { Tap } from "@/game/taps";
import { countTap } from "./countTap";
import ScreenHeading from "./ScreenHeading";
import { CARD, drawShareCard } from "./shareCard";

type Props = {
  run: RunView;
  /** Percent of players beaten. The picture leaves it out if it's 0. */
  beaten: number;
  onBack: () => void;
};

/** iPads call themselves Macs, but Macs don't have touch screens. */
const isIPhoneOrIPad = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** One story-sized picture of the results, ready to post. */
export default function ShareScreen({ run, beaten, onBack }: Props) {
  const [card, setCard] = useState<{ file: File; url: string; canShare: boolean; apple: boolean } | null>(null);
  const [problem, setProblem] = useState("");

  // Phones only open the share menu straight from a tap, so the picture has to be ready before then.
  useEffect(() => {
    let url = "";
    let gone = false;
    drawShareCard(run, beaten).then(
      (file) => {
        if (gone) return;
        url = URL.createObjectURL(file);
        setCard({ file, url, canShare: navigator.canShare?.({ files: [file] }) ?? false, apple: isIPhoneOrIPad() });
      },
      () => !gone && setProblem("The picture didn’t load. Go back and try again."),
    );
    return () => {
      gone = true;
      URL.revokeObjectURL(url);
    };
  }, [run, beaten]);

  async function share(tap: Tap) {
    if (!card) return;
    countTap(run.id, tap);
    setProblem("");
    try {
      await navigator.share({ files: [card.file] });
    } catch (error) {
      // Closing the share menu isn't a problem.
      if ((error as Error).name !== "AbortError") setProblem(`The menu didn’t open. ${card.apple ? "Press and hold the picture to save it" : "Save the picture instead"}.`);
    }
  }

  return (
    <main className="screen share-screen">
      <div className="column long">
        <div className="share-top">
          <ScreenHeading>Share your results</ScreenHeading>
          <button className="close-button" aria-label="Close and go back to the leaderboard" onClick={onBack}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="share-card" style={{ aspectRatio: `${CARD.width} / ${CARD.height}` }}>
          {card && (
            <img
              src={card.url}
              alt={`Three Strikes: ${run.score} points. Professional matchbook thief.`}
            />
          )}
        </div>
        <p className="form-error" role="alert">{problem}</p>
        <div className="bottom-actions">
          {card?.canShare && <button className="main-button" onClick={() => share("share-story")}>Share to story</button>}
          {/* iPhones put downloads in Files. Only their share menu, or holding the picture, can save to Photos. */}
          {card?.apple && card.canShare && (
            <button className="ghost-button" onClick={() => share("save-picture")}>Save picture</button>
          )}
          {card?.apple && (
            <p className="note save-note">
              {card.canShare ? "To save it to your photos, choose “Save Image”." : "Press and hold the picture to save it to your photos."}
            </p>
          )}
          {card && !card.apple && (
            <a className={card.canShare ? "ghost-button" : "main-button"} href={card.url} download={card.file.name} onClick={() => countTap(run.id, "save-picture")}>
              Save picture
            </a>
          )}
          <button className="link-button" onClick={onBack}>Back</button>
        </div>
      </div>
    </main>
  );
}
