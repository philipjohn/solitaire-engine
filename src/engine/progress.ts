import type { Move } from "./moves";
import { isFoundationId, isTableauId } from "./piles";
import type { State } from "./state";

/**
 * Whether a legal move is a progress move (see the glossary): any move to a
 * foundation, any move from the waste to the tableau, or a tableau move that
 * turns over a face-down card or empties a column. A king with nothing under
 * it moving to another empty column, a foundation→tableau move, a tableau
 * move that reveals nothing, a draw and a recycle are not.
 *
 * The move must be one `apply` accepts in this state.
 */
export function isProgressMove(state: State, move: Move): boolean {
  if (move.type !== "move") return false;
  if (isFoundationId(move.to)) return true;
  if (move.from === "waste") return true;
  if (!isTableauId(move.from)) return false;
  const source = state.piles[move.from];
  const turnsOver = move.index > 0 && move.index === source.faceDown;
  const emptiesColumn =
    move.index === 0 && state.piles[move.to].cards.length > 0;
  return turnsOver || emptiesColumn;
}
