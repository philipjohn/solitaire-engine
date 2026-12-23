import { colour, suitColour } from "./cards";
import { legalMoves } from "./legalMoves";
import type { Move } from "./moves";
import { FOUNDATION_IDS, FOUNDATION_SUIT, isFoundationId } from "./piles";
import type { State } from "./state";

/**
 * The safe auto-moves in this state, in `legalMoves` order: legal moves to
 * a foundation that can never make the game harder to win. A card is safe
 * when it is an ace or a two, or when both foundations of the other colour
 * already hold the card one rank below it, so no card that could still be
 * built on it is left in play. The engine only lists them; it never plays
 * them.
 */
export function safeAutoMoves(state: State): Move[] {
  return legalMoves(state).filter((move) => {
    if (move.type !== "move" || !isFoundationId(move.to)) return false;
    const pile = state.piles[move.from];
    const card = pile.cards[move.index];
    if (card === undefined) return false;
    if (card.rank <= 2) return true;
    return FOUNDATION_IDS.every(
      (id) =>
        suitColour(FOUNDATION_SUIT[id]) === colour(card) ||
        state.piles[id].cards.length >= card.rank - 1,
    );
  });
}
