import { rejection } from "./apply";
import type { Move } from "./moves";
import { FOUNDATION_IDS, type PileId, TABLEAU_IDS } from "./piles";
import type { State } from "./state";

const SOURCES: readonly PileId[] = ["waste", ...TABLEAU_IDS, ...FOUNDATION_IDS];
const TARGETS: readonly PileId[] = [...FOUNDATION_IDS, ...TABLEAU_IDS];

/**
 * Every move `apply` accepts in this state, in a fixed order: draw, recycle,
 * then card moves by source pile (waste, T0…T6, FC…FS), bottom card first,
 * and by target (foundations, then T0…T6). A king with nothing under it
 * moving to another empty column is listed: it is legal, though it achieves
 * nothing.
 */
export function legalMoves(state: State): Move[] {
  const candidates: Move[] = [{ type: "draw" }, { type: "recycle" }];
  for (const from of SOURCES) {
    const pile = state.piles[from];
    for (let index = pile.faceDown; index < pile.cards.length; index++) {
      for (const to of TARGETS) {
        candidates.push({ type: "move", from, index, to });
      }
    }
  }
  // Checked by the same rules as `apply`, so the list can't disagree with it.
  return candidates.filter((move) => rejection(state, move) === undefined);
}
