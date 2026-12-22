import type { PileId } from "./piles";

/**
 * One change to the game, as pure data: it names piles and positions, never
 * cards, so the cards that move are always read from the state.
 *
 * - `draw` turns cards from the stock onto the waste.
 * - `recycle` turns the waste back over to form a new stock.
 * - `move` moves the cards of `from` starting at `index` (counted from the
 *   bottom, so the top card is at `length - 1`) onto `to`.
 */
export type Move =
  | { readonly type: "draw" }
  | { readonly type: "recycle" }
  | {
      readonly type: "move";
      readonly from: PileId;
      readonly index: number;
      readonly to: PileId;
    };
