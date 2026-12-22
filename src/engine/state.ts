import type { Card } from "./cards";
import { layOutDeal } from "./layout";
import type { Piles } from "./piles";
import type { Rules } from "./rules";

/**
 * Everything `apply` and `legalMoves` need to know about a position: the
 * rules, every pile and the number of recycles used so far. Plain, readonly
 * and JSON-safe.
 */
export interface State {
  readonly rules: Rules;
  readonly piles: Piles;
  /** Recycles made so far; each counts as a pass against the recycle limit. */
  readonly recycles: number;
}

/** The state at the start of a deal (a deck in deal-code order). */
export function initialState(deck: readonly Card[], rules: Rules): State {
  return { rules, piles: layOutDeal(deck), recycles: 0 };
}
