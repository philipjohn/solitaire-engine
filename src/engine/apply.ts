import { type Card, colour } from "./cards";
import type { Move } from "./moves";
import {
  FOUNDATION_IDS,
  type FoundationId,
  PILE_IDS,
  type PileId,
  type Pile,
  type Piles,
  TABLEAU_IDS,
  type TableauId,
} from "./piles";
import type { State } from "./state";

/** Why `apply` rejected a move. A closed list, so callers can rely on it. */
export type RejectReason =
  | "stock-empty"
  | "stock-not-empty"
  | "waste-empty"
  | "recycle-limit-reached"
  /** Not a move: an unknown type or pile id, or an index that isn't a whole number. */
  | "malformed-move"
  | "same-pile"
  /** Cards can't be taken from the stock; draw instead. */
  | "invalid-source"
  /** Cards can't be put on the stock or the waste. */
  | "invalid-target"
  /** The source pile has no card at that index. */
  | "index-out-of-range"
  | "card-face-down"
  /** Only one card at a time leaves the waste or a foundation, or goes to a foundation. */
  | "only-top-card"
  /** The cards moving from a column aren't built down in alternating colours. */
  | "not-a-run"
  | "foundation-to-tableau-not-allowed"
  /** The card isn't the next one of the foundation's suit. */
  | "foundation-rejects"
  /** The card isn't one rank lower and the other colour, or not a king on an empty column. */
  | "tableau-rejects";

export type ApplyResult =
  | { readonly ok: true; readonly state: State }
  | { readonly ok: false; readonly reason: RejectReason };

/**
 * Applies a move if it is legal under the state's rules, returning the new
 * state, or rejects it with a reason. Never changes the state it is given.
 */
export function apply(state: State, move: Move): ApplyResult {
  const reason = rejection(state, move);
  if (reason !== undefined) return { ok: false, reason };
  switch (move.type) {
    case "draw":
      return accepted(draw(state));
    case "recycle":
      return accepted(recycle(state));
    case "move":
      return accepted(moveCards(state, move.from, move.index, move.to));
  }
}

/**
 * Why `apply` would reject the move, or `undefined` if it is legal. Cheaper
 * than `apply`, since it builds no new state.
 */
export function rejection(state: State, move: Move): RejectReason | undefined {
  // Checked at runtime because moves can come from outside TypeScript, such
  // as a save.
  switch (move.type) {
    case "draw":
      return state.piles.stock.cards.length === 0 ? "stock-empty" : undefined;
    case "recycle":
      return recycleRejection(state);
    case "move":
      return moveRejection(state, move.from, move.index, move.to);
    default:
      return "malformed-move";
  }
}

function recycleRejection(state: State): RejectReason | undefined {
  const { stock, waste } = state.piles;
  if (stock.cards.length > 0) return "stock-not-empty";
  if (waste.cards.length === 0) return "waste-empty";
  const limit = state.rules.recycleLimit;
  if (limit !== null && state.recycles >= limit) return "recycle-limit-reached";
  return undefined;
}

function moveRejection(
  state: State,
  from: PileId,
  index: number,
  to: PileId,
): RejectReason | undefined {
  if (!isPileId(from) || !isPileId(to) || !Number.isInteger(index)) {
    return "malformed-move";
  }
  if (from === to) return "same-pile";
  if (from === "stock") return "invalid-source";
  if (to === "stock" || to === "waste") return "invalid-target";
  const source = state.piles[from];
  const first = source.cards[index];
  if (first === undefined || index < 0) return "index-out-of-range";
  if (index < source.faceDown) return "card-face-down";
  const count = source.cards.length - index;
  if (count > 1 && (!isTableauId(from) || isFoundationId(to))) {
    return "only-top-card";
  }
  if (!isRun(source.cards, index)) return "not-a-run";
  const target = state.piles[to];
  if (isFoundationId(to)) {
    return fitsFoundation(first, to, target) ? undefined : "foundation-rejects";
  }
  if (isFoundationId(from) && !state.rules.foundationToTableau) {
    return "foundation-to-tableau-not-allowed";
  }
  return fitsTableau(first, target) ? undefined : "tableau-rejects";
}

/** Turns cards from the stock onto the waste. */
function draw(state: State): State {
  const { stock, waste } = state.piles;
  const remaining = Math.max(stock.cards.length - state.rules.drawCount, 0);
  // Turned one at a time, so the last card turned ends on top of the waste.
  const turned = stock.cards.slice(remaining).reverse();
  return withPiles(state, {
    stock: faceDownPile(stock.cards.slice(0, remaining)),
    waste: faceUpPile([...waste.cards, ...turned]),
  });
}

/** Turns the waste over: its bottom card, the first drawn, ends on top. */
function recycle(state: State): State {
  return {
    ...withPiles(state, {
      stock: faceDownPile([...state.piles.waste.cards].reverse()),
      waste: faceUpPile([]),
    }),
    recycles: state.recycles + 1,
  };
}

function moveCards(
  state: State,
  from: PileId,
  index: number,
  to: PileId,
): State {
  const source = state.piles[from];
  const target = state.piles[to];
  const left = source.cards.slice(0, index);
  return withPiles(state, {
    // Turns over a face-down card that the move leaves on top.
    [from]: {
      cards: left,
      faceDown: Math.min(source.faceDown, Math.max(left.length - 1, 0)),
    },
    [to]: {
      cards: [...target.cards, ...source.cards.slice(index)],
      faceDown: target.faceDown,
    },
  });
}

/**
 * Whether each card from `index` up is one rank lower than the card under
 * it, in the other colour.
 */
function isRun(cards: readonly Card[], index: number): boolean {
  for (let i = index + 1; i < cards.length; i++) {
    const card = cards[i];
    const below = cards[i - 1];
    if (card === undefined || below === undefined) return false;
    if (!stacksOn(card, below)) return false;
  }
  return true;
}

function stacksOn(card: Card, below: Card): boolean {
  return card.rank === below.rank - 1 && colour(card) !== colour(below);
}

function fitsFoundation(card: Card, id: FoundationId, pile: Pile): boolean {
  return card.suit === id.charAt(1) && card.rank === pile.cards.length + 1;
}

function fitsTableau(card: Card, pile: Pile): boolean {
  const top = pile.cards[pile.cards.length - 1];
  return top === undefined ? card.rank === 13 : stacksOn(card, top);
}

function isPileId(value: unknown): value is PileId {
  return PILE_IDS.some((id) => id === value);
}

function isTableauId(id: PileId): id is TableauId {
  return TABLEAU_IDS.some((tableau) => tableau === id);
}

function isFoundationId(id: PileId): id is FoundationId {
  return FOUNDATION_IDS.some((foundation) => foundation === id);
}

function accepted(state: State): ApplyResult {
  return { ok: true, state };
}

function withPiles(state: State, changed: Partial<Piles>): State {
  return { ...state, piles: { ...state.piles, ...changed } };
}

function faceDownPile(cards: readonly Card[]): Pile {
  return { cards, faceDown: cards.length };
}

function faceUpPile(cards: readonly Card[]): Pile {
  return { cards, faceDown: 0 };
}
