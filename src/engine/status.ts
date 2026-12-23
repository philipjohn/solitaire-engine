import { apply, rejection } from "./apply";
import { legalMoves } from "./legalMoves";
import { FOUNDATION_IDS } from "./piles";
import { isProgressMove } from "./progress";
import type { State } from "./state";

/**
 * - `won`: every foundation holds its 13 cards.
 * - `stuck`: no position reachable by draws and recycles alone, within the
 *   recycle limit, offers a progress move. A signal, not a proof that the
 *   game is lost, and it blocks nothing: a stuck game can still be played
 *   and undone.
 * - `playing`: anything else.
 */
export type Status = "playing" | "won" | "stuck";

const SUIT_SIZE = 13;

export function status(state: State): Status {
  if (
    FOUNDATION_IDS.every((id) => state.piles[id].cards.length === SUIT_SIZE)
  ) {
    return "won";
  }
  return isStuck(state) ? "stuck" : "playing";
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
    if (current.piles.stock.cards.length === 0) {
      if (recycled || rejection(current, { type: "recycle" }) !== undefined) {
        return true;
      }
      recycled = true;
    }
    const next = apply(current, {
      type: current.piles.stock.cards.length > 0 ? "draw" : "recycle",
    });
    if (!next.ok) return true;
    state = next.state;
  }
}
