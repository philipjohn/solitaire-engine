import { describe, expect, it } from "vitest";
import { legalMoves } from "@/engine/legalMoves";
import { rules } from "@/engine/rules";
import { stateOf } from "./fixtures";

describe("legalMoves", () => {
  it("lists the draw and every card move the state allows", () => {
    const state = stateOf({
      stock: "2D",
      waste: "AH",
      T0: "[5C] 9H",
      T1: "TS",
      T2: "[3C] KD QS",
    });
    expect(legalMoves(state)).toEqual([
      { type: "draw" },
      { type: "move", from: "waste", index: 0, to: "FH" },
      { type: "move", from: "T0", index: 1, to: "T1" },
      { type: "move", from: "T2", index: 1, to: "T3" },
      { type: "move", from: "T2", index: 1, to: "T4" },
      { type: "move", from: "T2", index: 1, to: "T5" },
      { type: "move", from: "T2", index: 1, to: "T6" },
    ]);
  });

  it("lists a recycle when the stock is empty and the limit allows it", () => {
    expect(legalMoves(stateOf({ waste: "5C" }))).toEqual([{ type: "recycle" }]);
    expect(
      legalMoves(
        stateOf(
          { waste: "5C" },
          { rules: rules({ recycleLimit: 1 }), recycles: 1 },
        ),
      ),
    ).toEqual([]);
  });

  it("lists a king with nothing under it moving to another empty column", () => {
    const moves = legalMoves(
      stateOf({ T0: "KS", T1: "4C", T2: "4D", T3: "4H", T4: "4S", T5: "2C" }),
    );
    expect(moves).toEqual([{ type: "move", from: "T0", index: 0, to: "T6" }]);
  });

  it("lists foundation→tableau moves only when the rules allow them", () => {
    const piles = { FD: "AD 2D 3D", T4: "4S" };
    const move = { type: "move", from: "FD", index: 2, to: "T4" };
    expect(legalMoves(stateOf(piles))).toContainEqual(move);
    expect(
      legalMoves(
        stateOf(piles, { rules: rules({ foundationToTableau: false }) }),
      ),
    ).not.toContainEqual(move);
  });
});
