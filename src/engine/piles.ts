import type { Card, Suit } from "./cards";

export type TableauId = "T0" | "T1" | "T2" | "T3" | "T4" | "T5" | "T6";

/** Each foundation is named by its suit: clubs, diamonds, hearts, spades. */
export type FoundationId = "FC" | "FD" | "FH" | "FS";

/** The one way to name a pile. */
export type PileId = "stock" | "waste" | TableauId | FoundationId;

export const TABLEAU_IDS: readonly TableauId[] = [
  "T0",
  "T1",
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
];

export const FOUNDATION_IDS: readonly FoundationId[] = ["FC", "FD", "FH", "FS"];

/** The suit each foundation takes. */
export const FOUNDATION_SUIT: Readonly<Record<FoundationId, Suit>> = {
  FC: "C",
  FD: "D",
  FH: "H",
  FS: "S",
};

export const PILE_IDS: readonly PileId[] = [
  "stock",
  "waste",
  ...TABLEAU_IDS,
  ...FOUNDATION_IDS,
];

/**
 * A pile's cards, listed bottom to top: the last card is the top card. The
 * first `faceDown` cards are face down and the rest face up. Face-down cards
 * only ever sit under face-up ones, so a count is enough.
 */
export interface Pile {
  readonly cards: readonly Card[];
  readonly faceDown: number;
}

/** Every pile on the table, by id. Plain, readonly and JSON-safe. */
export type Piles = Readonly<Record<PileId, Pile>>;

export function isPileId(value: unknown): value is PileId {
  return PILE_IDS.some((id) => id === value);
}

export function isTableauId(id: PileId): id is TableauId {
  return TABLEAU_IDS.some((tableau) => tableau === id);
}

export function isFoundationId(id: PileId): id is FoundationId {
  return FOUNDATION_IDS.some((foundation) => foundation === id);
}
