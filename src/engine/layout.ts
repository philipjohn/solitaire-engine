import { type Card, DECK_SIZE } from "./cards";
import type { Pile, Piles } from "./piles";

const TABLEAU_COLUMNS = 7;
/** 7 + 6 + … + 1 */
const TABLEAU_CARDS = 28;
const EMPTY: Pile = { cards: [], faceDown: 0 };

/**
 * Lays a deck (in deal-code order) out on the table:
 *
 * - The first 28 cards go to the tableau row by row, left to right: one card
 *   to each of T0…T6, then one to each of T1…T6, and so on, until T0 has one
 *   card and T6 has seven. The last card dealt to each column is face up.
 * - The remaining 24 cards form the stock, face down. The first of them (the
 *   29th card of the deal code) is the top card, so it is the last card of
 *   the stock's bottom-to-top list.
 * - The waste and the four foundations start empty.
 */
export function layOutDeal(deck: readonly Card[]): Piles {
  if (deck.length !== DECK_SIZE) {
    throw new RangeError(
      `A deal needs ${String(DECK_SIZE)} cards, got ${String(deck.length)}`,
    );
  }
  const column = (col: number): Pile => {
    // Row r deals to columns r…6, so column `col` gets one card from each of
    // rows 0…col. Row r starts at deck position 7r - r(r-1)/2.
    const cards: Card[] = [];
    for (let row = 0; row <= col; row++) {
      const rowStart = TABLEAU_COLUMNS * row - (row * (row - 1)) / 2;
      const card = deck[rowStart + col - row];
      if (card !== undefined) cards.push(card);
    }
    return { cards, faceDown: col };
  };
  const stockCards = deck.slice(TABLEAU_CARDS).reverse();
  return {
    stock: { cards: stockCards, faceDown: stockCards.length },
    waste: EMPTY,
    T0: column(0),
    T1: column(1),
    T2: column(2),
    T3: column(3),
    T4: column(4),
    T5: column(5),
    T6: column(6),
    FC: EMPTY,
    FD: EMPTY,
    FH: EMPTY,
    FS: EMPTY,
  };
}
