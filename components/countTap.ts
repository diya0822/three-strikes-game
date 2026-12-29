import type { Tap } from "@/game/taps";

/** Counts a button press, once per game. It never holds up the button, and a failure is ignored. */
export function countTap(runId: string, tap: Tap) {
  try {
    navigator.sendBeacon("/api/tap", JSON.stringify({ runId, tap }));
  } catch {
    // The count isn't worth interrupting anyone for.
  }
}
