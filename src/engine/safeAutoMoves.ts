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
 * built on it is left in play.
 *
 * In draw 3, a move from the waste is left out while the stock still has
 * cards and another recycle is allowed: taking a card out of the waste
 * shifts how the next pass groups the cards, which can bury a card that
 * would otherwise come up.
 *
 * The engine only lists them; it never plays them.
 */
export function safeAutoMoves(state: State): Move[] {
  return legalMoves(state).filter((move) => {
    if (move.type !== "move" || !isFoundationId(move.to)) return false;
    if (move.from === "waste" && shiftsNextPass(state)) return false;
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

/** Whether taking a card out of the waste now changes a later draw 3 pass. */
function shiftsNextPass(state: State): boolean {
  const { drawCount, recycleLimit } = state.rules;
  if (drawCount === 1 || state.piles.stock.cards.length === 0) return false;
  return recycleLimit === null || state.recycles < recycleLimit;
}
