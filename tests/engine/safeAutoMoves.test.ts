import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { createGame, play } from "@/engine/game";
import { legalMoves } from "@/engine/legalMoves";
import { isFoundationId } from "@/engine/piles";
import { safeAutoMoves } from "@/engine/safeAutoMoves";
import { stateOf } from "./fixtures";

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

  it("leaves out a two whose ace is still out and an ace under another card", () => {
    expect(safeAutoMoves(stateOf({ T0: "2D", T1: "AS KD" }))).toEqual([]);
  });

  it("lists only legal moves to a foundation", async () => {
    await fc.assert(
      fc.property(
        fc.nat({ max: 0xffffffff }),
        fc.array(fc.nat(), { maxLength: 200, size: "max" }),
        (seed, picks) => {
          let game = createGame({ seed });
          for (const pick of picks) {
            const legal = legalMoves(game.state);
            for (const move of safeAutoMoves(game.state)) {
              expect(legal, String(seed)).toContainEqual(move);
              expect(move.type === "move" && isFoundationId(move.to)).toBe(
                true,
              );
            }
            const result = play(game, legal[pick % legal.length]!);
            if (!result.ok) throw new Error(result.reason);
            game = result.game;
          }
        },
      ),
      { numRuns: 50 },
    );
  });
});
