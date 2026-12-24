import { apply } from "./apply";
import { type Card, RANKS, SUITS } from "./cards";
import { describe } from "./describe";
import { legalMoves } from "./legalMoves";
import type { Move } from "./moves";
import { FOUNDATION_IDS, type Pile, TABLEAU_IDS } from "./piles";
import { isProgressMove } from "./progress";
import { safeAutoMoves } from "./safeAutoMoves";
import type { State } from "./state";
import { isWon } from "./status";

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
   * Searches for up to `budget` more iterations (new positions reached) and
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
 * The verdict on a position within a budget of iterations (new positions
 * reached, never time). The same as one `step` of a new solver.
 */
export function checkSolvable(state: State, budget: number): Verdict {
  return createSolver(state).step(budget);
}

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
  // The search while it goes on, then its verdict. Each solver has its own,
  // so nothing is shared, and a verdict or a cancel drops the search.
  let phase:
    | { readonly kind: "searching"; readonly search: Search }
    | { readonly kind: "done"; readonly verdict: Verdict }
    | { readonly kind: "cancelled" } = isWon(start)
    ? { kind: "done", verdict: { result: "solved", moves: [] } }
    : { kind: "searching", search: newSearch(start) };

  return {
    step(budget) {
      if (!Number.isInteger(budget) || budget < 0) {
        throw new RangeError(
          `A budget must be a whole number ≥ 0, got ${describe(budget)}`,
        );
      }
      if (phase.kind === "cancelled") return { result: "unknown" };
      if (phase.kind === "done") return phase.verdict;
      const verdict = searchFor(phase.search, budget);
      if (verdict === undefined) return { result: "unknown" };
      phase = { kind: "done", verdict };
      return verdict;
    },
    cancel() {
      phase = { kind: "cancelled" };
    },
  };
}

interface Search {
  /** The search path, from the start position to the one being searched. */
  readonly path: Frame[];
  /** Keys of every position reached. */
  readonly seen: Set<string>;
}

/**
 * A search that starts at the position, with nothing searched yet: the
 * start is on the path, with its moves to try, and is already seen.
 */
function newSearch(start: State): Search {
  return {
    path: [{ state: start, via: null, moves: movesToTry(start), next: 0 }],
    seen: new Set([keyOf(start)]),
  };
}

/**
 * Searches until it reaches `budget` new positions, returning `undefined`
 * if it has no verdict by then.
 */
function searchFor(
  { path, seen }: Search,
  budget: number,
): Verdict | undefined {
  let iterations = 0;
  while (iterations < budget) {
    const frame = path[path.length - 1];
    if (frame === undefined) return { result: "unsolvable" };
    const move = frame.moves[frame.next++];
    if (move === undefined) {
      path.pop();
      continue;
    }
    const result = apply(frame.state, move);
    if (!result.ok) continue;
    const state = result.state;
    const key = keyOf(state);
    if (seen.has(key)) continue;
    seen.add(key);
    iterations++;
    if (isWon(state)) {
      const line = path.flatMap((f) => (f.via === null ? [] : [f.via]));
      return { result: "solved", moves: [...line, move] };
    }
    path.push({ state, via: move, moves: movesToTry(state), next: 0 });
  }
  return undefined;
}

/** The moves the search tries from a position, best first. */
function movesToTry(state: State): Move[] {
  const safe = safeAutoMoves(state)[0];
  if (safe !== undefined) return [safe];
  const progress: Move[] = [];
  const drawsAndRecycles: Move[] = [];
  const rest: Move[] = [];
  for (const move of legalMoves(state)) {
    if (move.type !== "move") drawsAndRecycles.push(move);
    else if (isProgressMove(state, move)) progress.push(move);
    else if (!isKingShuffle(state, move)) rest.push(move);
  }
  return [...progress, ...drawsAndRecycles, ...rest];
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

/**
 * A compact key that is the same for positions with the same future: the
 * columns are sorted, since which column holds what can't change the
 * verdict, and recycles are counted only when they are limited.
 */
function keyOf(state: State): string {
  const { piles, rules } = state;
  const columns = TABLEAU_IDS.map((id) => pileKey(piles[id])).sort();
  const foundations = FOUNDATION_IDS.map((id) =>
    countKey(piles[id].cards.length),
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

/** A pile's part of the key: its face-down count, then its cards. */
function pileKey(pile: Pile): string {
  return countKey(pile.faceDown) + cardsKey(pile.cards);
}

/** A count up to 13 as one character, from "0". */
function countKey(count: number): string {
  return String.fromCharCode(48 + count);
}

/**
 * One character per card, from "A" on: shorter than card codes, since the
 * key is built for every position reached.
 */
function cardsKey(cards: readonly Card[]): string {
  let key = "";
  for (const card of cards) {
    key += String.fromCharCode(
      64 + SUITS.indexOf(card.suit) * RANKS.length + card.rank,
    );
  }
  return key;
}
