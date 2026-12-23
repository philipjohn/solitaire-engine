/** Clubs, diamonds, hearts and spades, written as in a deal code. */
export type Suit = "C" | "D" | "H" | "S";

/** Ace is 1, jack 11, queen 12 and king 13. */
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export type Colour = "red" | "black";

/** A playing card. Plain, readonly and JSON-safe. */
export interface Card {
  readonly rank: Rank;
  readonly suit: Suit;
}

export const SUITS: readonly Suit[] = ["C", "D", "H", "S"];

export const RANKS: readonly Rank[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
];

/** The number of cards in a deck and in a deal. */
export const DECK_SIZE = 52;

const RANK_CHARS = "A23456789TJQK";

/** The card's two-character code: rank (`A23456789TJQK`) then suit (`CDHS`). */
export function cardCode(card: Card): string {
  return `${RANK_CHARS.charAt(card.rank - 1)}${card.suit}`;
}

/** Reads a two-character card code, or returns `undefined` if it isn't one. */
export function parseCardCode(text: string): Card | undefined {
  if (text.length !== 2) return undefined;
  const rank = RANKS[RANK_CHARS.indexOf(text.charAt(0))];
  const suit = SUITS.find((s) => s === text.charAt(1));
  if (rank === undefined || suit === undefined) return undefined;
  return { rank, suit };
}

export function colour(card: Card): Colour {
  return suitColour(card.suit);
}

export function suitColour(suit: Suit): Colour {
  return suit === "H" || suit === "D" ? "red" : "black";
}

/** The 52 distinct cards, suit by suit (`CDHS`), each from ace to king. */
export function fullDeck(): readonly Card[] {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));
}
