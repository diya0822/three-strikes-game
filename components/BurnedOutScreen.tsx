"use client";

import { useEffect } from "react";
import { BURNED_OUT_MS } from "@/game/config";
import ScreenHeading from "./ScreenHeading";

export default function BurnedOutScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, BURNED_OUT_MS);
    return () => clearTimeout(timer);
    // Runs once: the countdown must not restart if the parent re-renders.
  }, []);

  return (
    <main className="screen burned-out-screen">
      <div className="burned-out" style={{ animationDuration: `${BURNED_OUT_MS}ms` }}>
        <svg width="110" height="201" viewBox="0 0 60 110" aria-hidden="true">
          <path d="M30 50v58" stroke="#8a6a4a" strokeWidth="7" />
          <ellipse cx="30" cy="48" rx="8" ry="11" fill="#555" />
          <path className="smoke" d="M30 33c-12-10 10-16 0-30" fill="none" stroke="#bbb" strokeWidth="3" />
        </svg>
        <ScreenHeading>Burned out</ScreenHeading>
      </div>
    </main>
  );
}
