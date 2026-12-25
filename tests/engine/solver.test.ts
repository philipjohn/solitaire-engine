import { describe, expect, it } from "vitest";
import { createGame, type Game, play } from "@/engine/game";
import type { Move } from "@/engine/moves";
import {
  checkSolvable,
  createHinter,
  createSolver,
  createWinnableDealSearch,
  hint,
  type Verdict,
  winnableDeal,
} from "@/engine/solver";
import { status } from "@/engine/status";
import { dealCodeOf } from "./fixtures";

/**
 * Every column, read from the top card down, is a run of one suit that goes
 * straight up to its foundation; the stock then turns the rest in order.
 */
const TRIVIAL = dealCodeOf(
  [
    "5S",
    "8D 7D",
    "TC 9C 8C",
    "4S 3S 2S AS",
    "5H 4H 3H 2H AH",
    "6D 5D 4D 3D 2D AD",
    "7C 6C 5C 4C 3C 2C AC",
  ],
  "JC QC KC 9D TD JD QD KD 6H 7H 8H 9H TH JH QH KH 6S 7S 8S 9S TS JS QS KS",
);

/**
 * No move but a draw or a recycle is ever legal: the aces and every black
 * card that could go on a column's top card are face down, and the top
 * cards are all red, so none goes on another.
 */
const UNSOLVABLE = dealCodeOf(
  [
    "2D",
    "AD 2H",
    "AH AC 3D",
    "AS 2C 2S 3H",
    "QC QS JC JS KD",
    "3C 4C 5C 6C 7C KH",
    "8C 9C 3S 4S 5S 6S QD",
  ],
  "7S 8S 9S TS KS TC KC 4D 5D 6D 7D 8D 9D TD JD 4H 5H 6H 7H 8H 9H TH JH QH",
);

/** Plays every move through `play`, failing on the first one it rejects. */
function replay(game: Game, moves: readonly Move[]): Game {
  return moves.reduce((current, move) => {
    const result = play(current, move);
    if (!result.ok) throw new Error(`Rejected ${JSON.stringify(move)}`);
    return result.game;
  }, game);
}

describe("checkSolvable", () => {
  it("solves a trivially winnable deal with a line that wins", () => {
    const game = createGame({ deal: TRIVIAL });
    const verdict = checkSolvable(game.state, 1000);
    if (verdict.result !== "solved") throw new Error(verdict.result);
    expect(status(replay(game, verdict.moves).state)).toBe("won");
  });

  it.each([1, 3] as const)(
    "finds a hand-built deal unsolvable in draw %i",
    (drawCount) => {
      const game = createGame({ deal: UNSOLVABLE, rules: { drawCount } });
      expect(checkSolvable(game.state, 1000)).toEqual({ result: "unsolvable" });
    },
  );

  it("returns unknown when the budget is too small", () => {
    const game = createGame({ deal: TRIVIAL });
    expect(checkSolvable(game.state, 1)).toEqual({ result: "unknown" });
    expect(checkSolvable(game.state, 0)).toEqual({ result: "unknown" });
    const stuck = createGame({ deal: UNSOLVABLE });
    expect(checkSolvable(stuck.state, 1)).toEqual({ result: "unknown" });
  });

  it("solves a position that is already won with no moves", () => {
    const game = createGame({ deal: TRIVIAL });
    const verdict = checkSolvable(game.state, 1000);
    if (verdict.result !== "solved") throw new Error(verdict.result);
    const won = replay(game, verdict.moves);
    expect(checkSolvable(won.state, 0)).toEqual({
      result: "solved",
      moves: [],
    });
  });

  it.each([-1, 1.5, Number.NaN, Infinity])(
    "rejects a budget of %d",
    (budget) => {
      const game = createGame({ deal: TRIVIAL });
      expect(() => checkSolvable(game.state, budget)).toThrow(RangeError);
    },
  );

  // Random seeds may come back unknown, so only their solved lines are
  // checked, and "unsolvable" is never asserted for them.
  it.each([
    { drawCount: 1 },
    { drawCount: 3 },
    { drawCount: 1, recycleLimit: 2, foundationToTableau: false },
  ] as const)(
    "gives a winning line on random seeds whenever it solves one (%o)",
    (rules) => {
      let solved = 0;
      for (let seed = 0; seed < 10; seed++) {
        const game = createGame({ seed, rules });
        const verdict = checkSolvable(game.state, 2000);
        if (verdict.result !== "solved") continue;
        solved++;
        expect(status(replay(game, verdict.moves).state)).toBe("won");
      }
      // Otherwise the test checks nothing.
      expect(solved).toBeGreaterThan(0);
    },
    60_000,
  );
});

describe("createSolver", () => {
  it("reaches the same verdict in steps as in one go", () => {
    const { state } = createGame({ seed: 1 });
    const whole = checkSolvable(state, 2000);
    const solver = createSolver(state);
    let verdict: Verdict = { result: "unknown" };
    for (let i = 0; i < 20 && verdict.result === "unknown"; i++) {
      verdict = solver.step(100);
    }
    expect(whole.result).toBe("solved");
    expect(verdict).toEqual(whole);
  });

  it("keeps returning its verdict once it has one", () => {
    const { state } = createGame({ deal: UNSOLVABLE });
    const solver = createSolver(state);
    expect(solver.step(1000)).toEqual({ result: "unsolvable" });
    expect(solver.step(0)).toEqual({ result: "unsolvable" });
  });

  it("returns unknown after it is cancelled", () => {
    const { state } = createGame({ deal: TRIVIAL });
    const solver = createSolver(state);
    expect(solver.step(1)).toEqual({ result: "unknown" });
    solver.cancel();
    expect(solver.step(1000)).toEqual({ result: "unknown" });
  });

  it("leaves no shared state when one solver is stepped, then cancelled", () => {
    const { state } = createGame({ seed: 1 });
    const alone = checkSolvable(state, 2000);
    const first = createSolver(state);
    const second = createSolver(state);
    first.step(500);
    second.step(300);
    first.cancel();
    let verdict = second.step(0);
    for (let i = 0; i < 17 && verdict.result === "unknown"; i++) {
      verdict = second.step(100);
    }
    expect(verdict).toEqual(alone);
    expect(checkSolvable(state, 2000)).toEqual(alone);
  });
});

describe("hint", () => {
  it("gives the first move of a winning line on a solvable deal", () => {
    const game = createGame({ deal: TRIVIAL });
    const given = hint(game.state, 1000);
    if (given.result !== "solved" || given.move === null) {
      throw new Error(given.result);
    }
    // Played, the move leaves a position that is still won in the end.
    const after = replay(game, [given.move]);
    const rest = checkSolvable(after.state, 1000);
    if (rest.result !== "solved") throw new Error(rest.result);
    expect(status(replay(after, rest.moves).state)).toBe("won");
  });

  it("finds a hand-built deal unsolvable, with no move", () => {
    const { state } = createGame({ deal: UNSOLVABLE });
    expect(hint(state, 1000)).toEqual({ result: "unsolvable" });
  });

  it("gives no move for a position that is already won", () => {
    const game = createGame({ deal: TRIVIAL });
    const verdict = checkSolvable(game.state, 1000);
    if (verdict.result !== "solved") throw new Error(verdict.result);
    const won = replay(game, verdict.moves);
    expect(hint(won.state, 0)).toEqual({ result: "solved", move: null });
  });

  it("returns unknown when the budget is too small", () => {
    const { state } = createGame({ deal: TRIVIAL });
    expect(hint(state, 1)).toEqual({ result: "unknown" });
  });

  it("reaches the same hint in steps, and unknown once cancelled", () => {
    const { state } = createGame({ deal: TRIVIAL });
    const stepped = createHinter(state);
    let result = stepped.step(1);
    expect(result).toEqual({ result: "unknown" });
    for (let i = 0; i < 100 && result.result === "unknown"; i++) {
      result = stepped.step(10);
    }
    expect(result).toEqual(hint(state, 1000));

    const cancelled = createHinter(state);
    expect(cancelled.step(1)).toEqual({ result: "unknown" });
    cancelled.cancel();
    expect(cancelled.step(1000)).toEqual({ result: "unknown" });
  });
});

describe("winnableDeal", () => {
  it("deals the same winnable game from the same starting seed", () => {
    const first = winnableDeal({ seed: 0 }, 50_000);
    if (first.result !== "solved") throw new Error(first.result);
    expect(winnableDeal({ seed: 0 }, 50_000)).toEqual(first);
    const game = createGame({ deal: first.deal });
    expect(createGame({ seed: first.seed }).deal).toBe(first.deal);
    expect(status(replay(game, first.moves).state)).toBe("won");
  }, 60_000);

  it("returns unknown when the budget is too small", () => {
    expect(winnableDeal({ seed: 0 }, 0)).toEqual({ result: "unknown" });
    expect(winnableDeal({ seed: 0 }, 1)).toEqual({ result: "unknown" });
  });

  it("finds the same deal in steps as in one go", () => {
    const options = {
      seed: 7,
      rules: { drawCount: 3 },
      budgetPerDeal: 500,
    } as const;
    const whole = winnableDeal(options, 200_000);
    expect(whole.result).toBe("solved");
    const search = createWinnableDealSearch(options);
    let verdict = search.step(1);
    for (let i = 0; i < 2000 && verdict.result === "unknown"; i++) {
      verdict = search.step(137);
    }
    expect(verdict).toEqual(whole);
    expect(search.step(0)).toEqual(whole);
  }, 60_000);

  it("returns unknown after it is cancelled", () => {
    const search = createWinnableDealSearch({ seed: 0 });
    expect(search.step(1)).toEqual({ result: "unknown" });
    search.cancel();
    expect(search.step(50_000)).toEqual({ result: "unknown" });
  });

  it("wraps from the last seed to 0", () => {
    // Under these options seeds 2³² − 1, 0 and 1 have no verdict within
    // 200 iterations, and seed 2 is solved in 103.
    const options = { rules: { drawCount: 3 }, budgetPerDeal: 200 } as const;
    const last = winnableDeal({ ...options, seed: 0xffffffff }, 10_000);
    if (last.result !== "solved") throw new Error(last.result);
    expect(last.seed).toBe(2);
    expect(last).toEqual(winnableDeal({ ...options, seed: 0 }, 10_000));
  });

  it("accepts the smallest budget per deal that can win", () => {
    expect(() =>
      createWinnableDealSearch({ seed: 0, budgetPerDeal: 52 }),
    ).not.toThrow();
  });

  // The same options as the wrap test: seeds 2³² − 1, 0 and 1 have no
  // verdict within 200 iterations, and seed 2 is solved in 103.
  it("gives up after maxSeeds seeds without a winnable deal", () => {
    const options = {
      seed: 0xffffffff,
      rules: { drawCount: 3 },
      budgetPerDeal: 200,
    } as const;
    const search = createWinnableDealSearch({ ...options, maxSeeds: 3 });
    expect(search.step(10_000)).toEqual({ result: "gaveUp", seeds: 3 });
    expect(search.step(0)).toEqual({ result: "gaveUp", seeds: 3 });
    const fourth = winnableDeal({ ...options, maxSeeds: 4 }, 10_000);
    expect(fourth.result === "solved" && fourth.seed).toBe(2);
  });

  it("gives up as soon as the last seed's check ends", () => {
    // Three checks of 200 iterations, plus two deals after the first.
    const options = {
      seed: 0xffffffff,
      rules: { drawCount: 3 },
      budgetPerDeal: 200,
      maxSeeds: 3,
    } as const;
    const search = createWinnableDealSearch(options);
    expect(search.step(601)).toEqual({ result: "unknown" });
    expect(search.step(1)).toEqual({ result: "gaveUp", seeds: 3 });
    expect(winnableDeal(options, 602)).toEqual({
      result: "gaveUp",
      seeds: 3,
    });
  });

  it("keeps the rules it started with if the caller changes them", () => {
    // Under draw one, seed 1 is solved in 156 iterations; under draw three
    // the first winnable seed within 200 is 2.
    const rules: { drawCount: 1 | 3 } = { drawCount: 3 };
    const options = { seed: 0xffffffff, rules, budgetPerDeal: 200 };
    const search = createWinnableDealSearch(options);
    expect(search.step(1)).toEqual({ result: "unknown" });
    rules.drawCount = 1;
    const found = search.step(10_000);
    expect(found.result === "solved" && found.seed).toBe(2);
  });

  it("returns unknown once cancelled, even after giving up", () => {
    const search = createWinnableDealSearch({
      seed: 0xffffffff,
      rules: { drawCount: 3 },
      budgetPerDeal: 200,
      maxSeeds: 1,
    });
    expect(search.step(200)).toEqual({ result: "gaveUp", seeds: 1 });
    search.cancel();
    expect(search.step(200)).toEqual({ result: "unknown" });
  });

  it.each([
    [{ seed: -1 }],
    [{ seed: 2 ** 32 }],
    [{ seed: 0, budgetPerDeal: 0 }],
    [{ seed: 0, budgetPerDeal: 1.5 }],
    [{ seed: 0, budgetPerDeal: 51 }],
    [{ seed: 0, maxSeeds: 0 }],
    [{ seed: 0, maxSeeds: 1.5 }],
    [{ seed: 0, rules: { drawCount: 2 as 1 } }],
  ])("rejects invalid options %o", (options) => {
    expect(() => createWinnableDealSearch(options)).toThrow(RangeError);
  });
});
