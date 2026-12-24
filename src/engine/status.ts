import { apply } from "./apply";
import { RANKS } from "./cards";
import { legalMoves } from "./legalMoves";
import { FOUNDATION_IDS } from "./piles";
import { isProgressMove } from "./progress";
import type { State } from "./state";

/**
 * - `won`: every foundation holds its 13 cards.
 * - `stuck`: no position reachable by draws and recycles alone, within the
 *   remaining recycle limit, offers a progress move. A signal, not a proof that the
 *   game is lost, and it blocks nothing: a stuck game can still be played
 *   and undone.
 * - `playing`: anything else.
 */
export type Status = "playing" | "won" | "stuck";

export function status(state: State): Status {
  if (isWon(state)) return "won";
  return isStuck(state) ? "stuck" : "playing";
}

/** Whether every foundation holds its 13 cards. */
export function isWon(state: State): boolean {
  return FOUNDATION_IDS.every(
    (id) => state.piles[id].cards.length === RANKS.length,
  );
}

/**
 * Draws and recycles lead along a single path, so this walks it. One
 * recycle is enough: every pass after a recycle turns the same cards in the
 * same order, so a second recycle reaches no position the first pass didn't.
 */
function isStuck(start: State): boolean {
  let state = start;
  let recycled = false;
  for (;;) {
    const current = state;
    if (legalMoves(current).some((move) => isProgressMove(current, move))) {
      return false;
    }
    const drawing = current.piles.stock.cards.length > 0;
    if (!drawing && recycled) return true;
    // Fails only when the stock is empty and a recycle isn't allowed.
    const next = apply(current, { type: drawing ? "draw" : "recycle" });
    if (!next.ok) return true;
    recycled ||= !drawing;
    state = next.state;
  }
}
