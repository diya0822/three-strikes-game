import { isTap } from "@/game/taps";
import { saveTap } from "@/server/store";

/** Anyone can send anything here, so only known buttons on real, finished games are kept. */
export async function POST(request: Request) {
  const text = await request.text();
  let sent: { runId?: unknown; tap?: unknown } | null = null;
  try {
    if (text.length <= 200) sent = JSON.parse(text);
  } catch {
    // Not JSON.
  }
  if (typeof sent?.runId !== "string" || !isTap(sent.tap)) return new Response(null, { status: 400 });
  await saveTap(sent.runId, sent.tap);
  return new Response(null, { status: 204 });
}
