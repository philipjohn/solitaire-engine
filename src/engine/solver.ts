import { apply } from "./apply";
import { type Card, RANKS, SUITS } from "./cards";
import { describe } from "./describe";
import { createGame } from "./game";
import { legalMoves } from "./legalMoves";
import type { Move } from "./moves";
import { FOUNDATION_IDS, type Pile, TABLEAU_IDS } from "./piles";
import { isProgressMove } from "./progress";
import type { Rules } from "./rules";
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
 * One search, run in steps, that ends in a verdict `V` (a solvability
 * check's `Verdict` unless said otherwise). Everything it remembers belongs
 * to it alone, so solvers never share state, and `cancel` drops it all.
 */
export interface Solver<V = Verdict> {
  /**
   * Searches for up to `budget` more iterations (as each solver counts
   * them) and returns the verdict: `unknown` while the search goes on, so
   * `step` can be called again. Once the verdict is anything else, every
   * later step returns it again. After `cancel`, every step returns
   * `unknown`. Throws a `RangeError` if the budget isn't a whole number ≥ 0.
   */
  step(budget: number): V;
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

/**
 * A hint's verdict on a position, from a solvability check of it:
 *
 * - `solved`: `move` is the first move of a winning line, or `null` if the
 *   position is already won.
 * - `unsolvable` and `unknown`: as for a solvability check. A hint never
 *   guesses, so neither comes with a move.
 */
export type Hint =
  | { readonly result: "solved"; readonly move: Move | null }
  | { readonly result: "unsolvable" }
  | { readonly result: "unknown" };

/**
 * A hint for a position within a budget of iterations, as for
 * `checkSolvable`. The same as one `step` of a new hinter.
 */
export function hint(state: State, budget: number): Hint {
  return createHinter(state).step(budget);
}

/**
 * Starts a hint for the position, searching nothing yet: a solver whose
 * verdict is a hint, stepped and cancelled as `createSolver`'s is.
 */
export function createHinter(start: State): Solver<Hint> {
  const solver = createSolver(start);
  return {
    step(budget) {
      const verdict = solver.step(budget);
      return verdict.result === "solved"
        ? { result: "solved", move: verdict.moves[0] ?? null }
        : verdict;
    },
    cancel() {
      solver.cancel();
    },
  };
}

/** How to look for a winnable deal. */
export interface WinnableDealOptions {
  /** The first seed to try, a uint32; later seeds count up from it. */
  readonly seed: number;
  /** The rules to deal and check under. Rules not given take defaults. */
  readonly rules?: Partial<Rules>;
  /**
   * The most iterations spent checking one deal before moving on to the
   * next seed: a whole number ≥ 52, since every winning line plays at least
   * 52 moves, each to a new position. Defaults to 2000.
   */
  readonly budgetPerDeal?: number;
  /**
   * The most seeds to try before giving up: a whole number ≥ 1. Defaults
   * to 1000.
   */
  readonly maxSeeds?: number;
}

/** Fewer iterations than this can't solve a deal: one per card played up. */
const MIN_BUDGET_PER_DEAL = 52;

/**
 * A winnable deal search's verdict:
 *
 * - `solved`: `seed` gives the winnable deal `deal`, and `moves` is a
 *   winning line from its start.
 * - `gaveUp`: none of the `seeds` seeds tried gave a winnable deal.
 * - `unknown`: the budget ran out before either.
 */
export type WinnableDeal =
  | {
      readonly result: "solved";
      readonly seed: number;
      readonly deal: string;
      readonly moves: readonly Move[];
    }
  | { readonly result: "gaveUp"; readonly seeds: number }
  | { readonly result: "unknown" };

/**
 * A winnable deal within a budget of iterations, from the options' seed.
 * The same as one `step` of a new winnable deal search.
 */
export function winnableDeal(
  options: WinnableDealOptions,
  budget: number,
): WinnableDeal {
  return createWinnableDealSearch(options).step(budget);
}

/**
 * Starts a search for a winnable deal, checking nothing yet. It tries
 * seeds in turn from the options' seed, counting up and wrapping from
 * 2³² − 1 to 0, and moves on from a seed once its deal is unsolvable or
 * has used `budgetPerDeal` iterations without a verdict, and gives up once
 * `maxSeeds` seeds have had their checks. So the same
 * options always give the same winnable deal, whatever the steps.
 *
 * Its iterations are those of the checks, plus one for each deal dealt
 * after the first, so every step makes progress.
 *
 * Throws a `RangeError` for an invalid seed, rules, `budgetPerDeal` or
 * `maxSeeds`.
 */
export function createWinnableDealSearch(
  options: WinnableDealOptions,
): Solver<WinnableDeal> {
  const { rules, budgetPerDeal = 2000, maxSeeds = 1000 } = options;
  if (!Number.isInteger(budgetPerDeal) || budgetPerDeal < MIN_BUDGET_PER_DEAL) {
    throw new RangeError(
      `A budget per deal must be a whole number ≥ ${String(MIN_BUDGET_PER_DEAL)}, got ${describe(budgetPerDeal)}`,
    );
  }
  if (!Number.isInteger(maxSeeds) || maxSeeds < 1) {
    throw new RangeError(
      `The most seeds to try must be a whole number ≥ 1, got ${describe(maxSeeds)}`,
    );
  }
  const first = createGame({ seed: options.seed, rules });
  // The first game's own copy of the rules, checked and complete, so a
  // caller changing their rules object can't change later deals.
  const startCheck = (seed: number): DealCheck => {
    const game = createGame({ seed, rules: first.rules });
    return { seed, deal: game.deal, search: newSearch(game.state) };
  };
  let phase:
    | {
        readonly kind: "searching";
        /** The deal being checked; `null` once it is done with. */
        current: DealCheck | null;
        nextSeed: number;
        /** Seeds dealt so far, the current one included. */
        seeds: number;
      }
    | { readonly kind: "done"; readonly verdict: WinnableDeal }
    | { readonly kind: "cancelled" } = {
    kind: "searching",
    current: {
      seed: options.seed,
      deal: first.deal,
      search: newSearch(first.state),
    },
    nextSeed: (options.seed + 1) >>> 0,
    seeds: 1,
  };

  return {
    step(budget) {
      checkBudget(budget);
      if (phase.kind === "cancelled") return { result: "unknown" };
      if (phase.kind === "done") return phase.verdict;
      let left = budget;
      while (left > 0) {
        if (phase.current === null) {
          phase.current = startCheck(phase.nextSeed);
          phase.nextSeed = (phase.nextSeed + 1) >>> 0;
          phase.seeds++;
          left--;
          continue;
        }
        const { seed, search } = phase.current;
        const before = search.iterations;
        // A fresh deal is never won, so its check has to search.
        const verdict = searchFor(
          search,
          Math.min(left, budgetPerDeal - before),
        );
        left -= search.iterations - before;
        if (verdict?.result === "solved") {
          const found: WinnableDeal = {
            result: "solved",
            seed,
            deal: phase.current.deal,
            moves: verdict.moves,
          };
          phase = { kind: "done", verdict: found };
          return found;
        }
        if (verdict !== undefined || search.iterations >= budgetPerDeal) {
          if (phase.seeds >= maxSeeds) {
            const gaveUp: WinnableDeal = { result: "gaveUp", seeds: maxSeeds };
            phase = { kind: "done", verdict: gaveUp };
            return gaveUp;
          }
          phase.current = null;
        }
      }
      return { result: "unknown" };
    },
    cancel() {
      phase = { kind: "cancelled" };
    },
  };
}

/** Throws a `RangeError` if a step's budget isn't a whole number ≥ 0. */
function checkBudget(budget: number): void {
  if (!Number.isInteger(budget) || budget < 0) {
    throw new RangeError(
      `A budget must be a whole number ≥ 0, got ${describe(budget)}`,
    );
  }
}

/** A deal being checked by a winnable deal search. */
interface DealCheck {
  readonly seed: number;
  readonly deal: string;
  readonly search: Search;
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
      checkBudget(budget);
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
  /** Iterations so far: new positions reached, the start not included. */
  iterations: number;
}

/**
 * A search that starts at the position, with nothing searched yet: the
 * start is on the path, with its moves to try, and is already seen.
 */
function newSearch(start: State): Search {
  return {
    path: [{ state: start, via: null, moves: movesToTry(start), next: 0 }],
    seen: new Set([keyOf(start)]),
    iterations: 0,
  };
}

/**
 * Searches until it reaches `budget` new positions, returning `undefined`
 * if it has no verdict by then.
 */
function searchFor(search: Search, budget: number): Verdict | undefined {
  const { path, seen } = search;
  const stop = search.iterations + budget;
  while (search.iterations < stop) {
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
    search.iterations++;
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
