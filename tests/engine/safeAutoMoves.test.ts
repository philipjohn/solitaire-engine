import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { createGame, play } from "@/engine/game";
import { legalMoves } from "@/engine/legalMoves";
import { isFoundationId } from "@/engine/piles";
import { rules } from "@/engine/rules";
import { safeAutoMoves } from "@/engine/safeAutoMoves";
import { anyDealCode, anyPicks, anyRules } from "./arbitraries";
import { stateOf } from "./fixtures";

const full = (suit: string, upTo = 13) =>
  "A23456789TJQK"
    .slice(0, upTo)
    .split("")
    .map((rank) => `${rank}${suit}`)
    .join(" ");

/**
 * Draw 3 with one recycle left: the stock turns TC, QC, JC. With KS still
 * in the waste, the next pass groups KC KS TC, so TC comes up; taking KS
 * first shifts the groups to KC TC QC and JC, and TC never comes up.
 */
function drawThreeEndgame(options: { stock: string; recycles: number }) {
  return stateOf(
    {
      stock: options.stock,
      waste: "KC KS",
      FC: full("C", 9),
      FD: full("D"),
      FH: full("H"),
      FS: full("S", 12),
    },
    {
      rules: rules({
        drawCount: 3,
        recycleLimit: 1,
        foundationToTableau: false,
      }),
      recycles: options.recycles,
    },
  );
}

describe("safeAutoMoves", () => {
  it("lists an ace from the waste or a column", () => {
    expect(safeAutoMoves(stateOf({ waste: "AS", T3: "KD AC" }))).toEqual([
      { type: "move", from: "waste", index: 0, to: "FS" },
      { type: "move", from: "T3", index: 1, to: "FC" },
    ]);
  });

  it("lists a two once its ace is up, whatever the other foundations hold", () => {
    expect(safeAutoMoves(stateOf({ FH: "AH", T0: "2H" }))).toEqual([
      { type: "move", from: "T0", index: 0, to: "FH" },
    ]);
  });

  it("leaves out a card that an opposite-colour card may still need to go on", () => {
    // The 2C, which could go on the 3H, isn't on its foundation yet.
    const state = stateOf({ FH: "AH 2H", FC: "AC", FS: "AS 2S", T0: "3H" });
    expect(legalMoves(state)).toContainEqual({
      type: "move",
      from: "T0",
      index: 0,
      to: "FH",
    });
    expect(safeAutoMoves(state)).toEqual([]);
  });

  it("lists a card once both opposite-colour foundations reach one below it", () => {
    const state = stateOf({ FH: "AH 2H", FC: "AC 2C", FS: "AS 2S", T0: "3H" });
    expect(safeAutoMoves(state)).toEqual([
      { type: "move", from: "T0", index: 0, to: "FH" },
    ]);
  });

  it("leaves out a draw-3 waste move that would shift the next pass", () => {
    const state = drawThreeEndgame({ stock: "JC QC TC", recycles: 0 });
    expect(legalMoves(state)).toContainEqual({
      type: "move",
      from: "waste",
      index: 1,
      to: "FS",
    });
    expect(safeAutoMoves(state)).toEqual([]);
  });

  it("lists a draw-3 waste move once no later pass can shift", () => {
    const move = { type: "move", from: "waste", index: 1, to: "FS" };
    // No recycle left.
    expect(
      safeAutoMoves(drawThreeEndgame({ stock: "JC QC TC", recycles: 1 })),
    ).toEqual([move]);
    // The stock is empty, so the next pass groups the same cards as before.
    expect(safeAutoMoves(drawThreeEndgame({ stock: "", recycles: 0 }))).toEqual(
      [move],
    );
  });

  it("with foundation→tableau, waits for the other same-colour suit to reach two below", () => {
    // A JD brought back onto the QC could take the TS, still in play.
    const piles = (spades: number) => ({
      FC: full("C", 11),
      FD: full("D", 11),
      FH: full("H", 11),
      FS: full("S", spades),
      T0: "QC",
    });
    const move = { type: "move", from: "T0", index: 0, to: "FC" };
    const returns = { rules: rules({ foundationToTableau: true }) };
    expect(safeAutoMoves(stateOf(piles(8), returns))).toEqual([]);
    expect(safeAutoMoves(stateOf(piles(10), returns))).toEqual([move]);
    // Without returns, a card on a foundation can never be needed again.
    expect(
      safeAutoMoves(
        stateOf(piles(8), { rules: rules({ foundationToTableau: false }) }),
      ),
    ).toEqual([move]);
  });

  it("leaves out a two whose ace is still out and an ace under another card", () => {
    expect(safeAutoMoves(stateOf({ T0: "2D", T1: "AS KD" }))).toEqual([]);
  });

  it("lists only legal moves to a foundation", async () => {
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (deal, r, picks) => {
        let game = createGame({ deal, rules: r });
        for (const pick of picks) {
          const legal = legalMoves(game.state);
          for (const move of safeAutoMoves(game.state)) {
            expect(legal, deal).toContainEqual(move);
            expect(move.type === "move" && isFoundationId(move.to)).toBe(true);
          }
          // A position can have no legal moves at all.
          const next = legal[pick % legal.length];
          if (next === undefined) break;
          const result = play(game, next);
          if (!result.ok) throw new Error(result.reason);
          game = result.game;
        }
      }),
      { numRuns: 50 },
    );
  });
});
