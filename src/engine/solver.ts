import { apply } from "./apply";
import { type Card, RANKS, SUITS } from "./cards";
import { describe } from "./describe";
import { legalMoves } from "./legalMoves";
import type { Move } from "./moves";
import { FOUNDATION_IDS, type Pile, TABLEAU_IDS } from "./piles";
import { isProgressMove } from "./progress";
import { safeAutoMoves } from "./safeAutoMoves";
import type { State } from "./state";

/**
 * A solvability check's verdict on a position:
 *
 * - `solved`: `moves` is a winning line from the position, every move legal
 *   in turn. Empty if the position is already won.
 * - `unsolvable`: the search tried every position reachable from this one
 *   and none is won.
 * - `unknown`: the budget ran out first. It says nothing either way.
 */
export type Verdict =
  | { readonly result: "solved"; readonly moves: readonly Move[] }
  | { readonly result: "unsolvable" }
  | { readonly result: "unknown" };

/**
 * One solvability check, run in steps. Everything it remembers belongs to it
 * alone, so solvers never share state, and `cancel` drops it all.
 */
export interface Solver {
  /**
   * Searches for up to `budget` more iterations (positions expanded) and
   * returns the verdict: `unknown` while the search goes on, so `step` can
   * be called again. Once the verdict is `solved` or `unsolvable`, every
   * later step returns it again. After `cancel`, every step returns
   * `unknown`. Throws a `RangeError` if the budget isn't a whole number ≥ 0.
   */
  step(budget: number): Verdict;
  /** Stops the search for good and drops everything it remembers. */
  cancel(): void;
}

/**
 * The verdict on a position within a budget of iterations (positions
 * expanded, never time). The same as one `step` of a new solver.
 */
export function checkSolvable(state: State, budget: number): Verdict {
  return createSolver(state).step(budget);
}

const UNKNOWN: Verdict = { result: "unknown" };
const UNSOLVABLE: Verdict = { result: "unsolvable" };

/** A position on the search path, with the moves still to try from it. */
interface Frame {
  readonly state: State;
  /** The move that led here from the frame below; `null` at the start. */
  readonly via: Move | null;
  readonly moves: readonly Move[];
  next: number;
}

/**
 * Starts a solvability check of the position, searching nothing yet.
 *
 * The search is depth first and complete: it visits every reachable
 * position, each once, so it reports `unsolvable` only once it has run out
 * of positions. It prunes only moves that can't change the verdict: when a
 * safe auto-move is available it is the only move tried, and a king with
 * nothing under it never moves to another empty column. Otherwise progress
 * moves are tried first, then draws and recycles, then the rest.
 */
export function createSolver(start: State): Solver {
  let verdict: Verdict | undefined;
  let cancelled = false;
  // Keys of every position reached, kept per solver (never shared).
  let seen: Set<string> | undefined = new Set([keyOf(start)]);
  let stack: Frame[] | undefined = [];
  if (isWon(start)) {
    verdict = { result: "solved", moves: [] };
  } else {
    stack.push({ state: start, via: null, moves: movesToTry(start), next: 0 });
  }

  function release(): void {
    seen = undefined;
    stack = undefined;
  }

  function search(budget: number, path: Frame[], visited: Set<string>) {
    let iterations = 0;
    while (iterations < budget) {
      const frame = path[path.length - 1];
      if (frame === undefined) return UNSOLVABLE;
      const move = frame.moves[frame.next++];
      if (move === undefined) {
        path.pop();
        continue;
      }
      const result = apply(frame.state, move);
      if (!result.ok) continue;
      const state = result.state;
      const key = keyOf(state);
      if (visited.has(key)) continue;
      visited.add(key);
      iterations++;
      if (isWon(state)) {
        const moves = path.flatMap((f) => (f.via === null ? [] : [f.via]));
        return { result: "solved" as const, moves: [...moves, move] };
      }
      path.push({ state, via: move, moves: movesToTry(state), next: 0 });
    }
    return undefined;
  }

  return {
    step(budget) {
      if (!Number.isInteger(budget) || budget < 0) {
        throw new RangeError(
          `A budget must be a whole number ≥ 0, got ${describe(budget)}`,
        );
      }
      if (cancelled) return UNKNOWN;
      if (verdict !== undefined) return verdict;
      if (stack === undefined || seen === undefined) return UNKNOWN;
      verdict = search(budget, stack, seen);
      if (verdict === undefined) return UNKNOWN;
      release();
      return verdict;
    },
    cancel() {
      cancelled = true;
      verdict = undefined;
      release();
    },
  };
}

/** The moves the search tries from a position, best first. */
function movesToTry(state: State): Move[] {
  const safe = safeAutoMoves(state)[0];
  if (safe !== undefined) return [safe];
  const progress: Move[] = [];
  const turns: Move[] = [];
  const rest: Move[] = [];
  for (const move of legalMoves(state)) {
    if (move.type !== "move") turns.push(move);
    else if (isProgressMove(state, move)) progress.push(move);
    else if (!isKingShuffle(state, move)) rest.push(move);
  }
  return [...progress, ...turns, ...rest];
}

/** A king with nothing under it moving to another empty column. */
function isKingShuffle(state: State, move: Move): boolean {
  return (
    move.type === "move" &&
    move.index === 0 &&
    state.piles[move.from].faceDown === 0 &&
    state.piles[move.to].cards.length === 0
  );
}

function isWon(state: State): boolean {
  return FOUNDATION_IDS.every(
    (id) => state.piles[id].cards.length === RANKS.length,
  );
}

/**
 * A compact key that is the same for positions with the same future: the
 * columns are sorted, since which column holds what can't change the
 * verdict, and recycles are counted only when they are limited.
 */
function keyOf(state: State): string {
  const { piles, rules } = state;
  const columns = TABLEAU_IDS.map((id) => pileKey(piles[id])).sort();
  const foundations = FOUNDATION_IDS.map((id) =>
    String.fromCharCode(48 + piles[id].cards.length),
  ).join("");
  const recycles = rules.recycleLimit === null ? "" : String(state.recycles);
  return [
    foundations,
    cardsKey(piles.stock.cards),
    cardsKey(piles.waste.cards),
    ...columns,
    recycles,
  ].join("|");
}

function pileKey(pile: Pile): string {
  return String.fromCharCode(48 + pile.faceDown) + cardsKey(pile.cards);
}

/** One character per card. */
function cardsKey(cards: readonly Card[]): string {
  let key = "";
  for (const card of cards) {
    key += String.fromCharCode(
      64 + SUITS.indexOf(card.suit) * RANKS.length + card.rank,
    );
  }
  return key;
}
