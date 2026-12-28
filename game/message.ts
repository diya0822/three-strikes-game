/** The text "Share the game" sends, before the link. */
export function shareMessage(count: number): string {
  return `Just played this matchbook guessing game and got ${count === 0 ? "none right lol" : `${count} right`}. Can you beat me?`;
}
