import { describe, expect, it } from "vitest";
import { apply, type ApplyResult, type RejectReason } from "@/engine/apply";
import type { Move } from "@/engine/moves";
import { rules } from "@/engine/rules";
import { initialState, type State } from "@/engine/state";
import { ORDERED, parseOk, show, stateOf } from "./fixtures";

/** The state after a move the test expects to be legal. */
function applied(result: ApplyResult): State {
  if (!result.ok) throw new Error(`Expected ok, got ${result.reason}`);
  return result.state;
}

describe("initialState", () => {
  it("lays out the deal under the given rules with no recycles used", () => {
    const state = initialState(parseOk(ORDERED), rules({ drawCount: 3 }));
    expect(state.rules).toEqual(rules({ drawCount: 3 }));
    expect(state.recycles).toBe(0);
    expect(show(state.piles.T1)).toBe("[2C] 8C");
    expect(state.piles.stock.cards).toHaveLength(24);
  });
});

describe("apply: draw", () => {
  it("turns the stock's top card onto the waste in draw 1", () => {
    const state = applied(
      apply(stateOf({ stock: "AC 2C 3C", waste: "KD" }), { type: "draw" }),
    );
    expect(show(state.piles.stock)).toBe("[AC] [2C]");
    expect(show(state.piles.waste)).toBe("KD 3C");
  });

  it("turns three cards in draw 3, the third card down ending on top", () => {
    const state = applied(
      apply(
        stateOf({ stock: "AC 2C 3C 4C" }, { rules: rules({ drawCount: 3 }) }),
        {
          type: "draw",
        },
      ),
    );
    expect(show(state.piles.stock)).toBe("[AC]");
    expect(show(state.piles.waste)).toBe("4C 3C 2C");
  });

  it("turns what is left when draw 3 finds fewer than three cards", () => {
    const state = applied(
      apply(stateOf({ stock: "AC 2C" }, { rules: rules({ drawCount: 3 }) }), {
        type: "draw",
      }),
    );
    expect(show(state.piles.stock)).toBe("");
    expect(show(state.piles.waste)).toBe("2C AC");
  });

  it("rejects a draw from an empty stock", () => {
    expect(apply(stateOf({ waste: "AC" }), { type: "draw" })).toEqual({
      ok: false,
      reason: "stock-empty",
    });
  });

  it("never changes the state it is given", () => {
    const state = stateOf({ stock: "AC 2C 3C" });
    const before = JSON.stringify(state);
    apply(state, { type: "draw" });
    expect(JSON.stringify(state)).toBe(before);
  });
});

describe("apply: recycle", () => {
  it("turns the waste over into a face-down stock, the first card drawn on top", () => {
    // The waste's bottom card, AC, was drawn first.
    const state = applied(
      apply(stateOf({ waste: "AC 2C 3C" }), { type: "recycle" }),
    );
    expect(show(state.piles.stock)).toBe("[3C] [2C] [AC]");
    expect(show(state.piles.waste)).toBe("");
    expect(state.recycles).toBe(1);
  });

  it("restores the stock's order after a full pass of draws", () => {
    let state = stateOf(
      { stock: "AC 2C 3C 4C" },
      { rules: rules({ drawCount: 3 }) },
    );
    const before = state.piles.stock;
    state = applied(apply(state, { type: "draw" }));
    state = applied(apply(state, { type: "draw" }));
    state = applied(apply(state, { type: "recycle" }));
    expect(state.piles.stock).toEqual(before);
  });

  it("rejects a recycle while the stock still has cards", () => {
    expect(
      apply(stateOf({ stock: "AC", waste: "2C" }), { type: "recycle" }),
    ).toEqual({ ok: false, reason: "stock-not-empty" });
  });

  it("rejects a recycle with nothing in the waste", () => {
    expect(apply(stateOf({}), { type: "recycle" })).toEqual({
      ok: false,
      reason: "waste-empty",
    });
  });

  it("allows as many recycles as the limit and rejects the next", () => {
    const limited = rules({ recycleLimit: 2 });
    expect(
      apply(stateOf({ waste: "AC" }, { rules: limited, recycles: 1 }), {
        type: "recycle",
      }).ok,
    ).toBe(true);
    expect(
      apply(stateOf({ waste: "AC" }, { rules: limited, recycles: 2 }), {
        type: "recycle",
      }),
    ).toEqual({ ok: false, reason: "recycle-limit-reached" });
  });

  it("allows no recycle at all with a limit of 0", () => {
    expect(
      apply(stateOf({ waste: "AC" }, { rules: rules({ recycleLimit: 0 }) }), {
        type: "recycle",
      }),
    ).toEqual({ ok: false, reason: "recycle-limit-reached" });
  });

  it("allows recycles without limit by default", () => {
    expect(
      apply(stateOf({ waste: "AC" }, { recycles: 1000 }), { type: "recycle" })
        .ok,
    ).toBe(true);
  });
});

describe("apply: moving cards", () => {
  it("moves the waste's top card onto a tableau card one rank higher of the other colour", () => {
    const state = applied(
      apply(stateOf({ waste: "AC 9H", T0: "TS" }), {
        type: "move",
        from: "waste",
        index: 1,
        to: "T0",
      }),
    );
    expect(show(state.piles.waste)).toBe("AC");
    expect(show(state.piles.T0)).toBe("TS 9H");
  });

  it("moves a run between columns and turns over the card it uncovers", () => {
    const state = applied(
      apply(stateOf({ T0: "[AC] [2D] 9H 8S 7D", T1: "[KC] TC" }), {
        type: "move",
        from: "T0",
        index: 2,
        to: "T1",
      }),
    );
    expect(show(state.piles.T0)).toBe("[AC] 2D");
    expect(show(state.piles.T1)).toBe("[KC] TC 9H 8S 7D");
  });

  it("moves a king and the run on it to an empty column", () => {
    const state = applied(
      apply(stateOf({ T0: "[AC] KH QS" }), {
        type: "move",
        from: "T0",
        index: 1,
        to: "T3",
      }),
    );
    expect(show(state.piles.T0)).toBe("AC");
    expect(show(state.piles.T3)).toBe("KH QS");
  });

  it("still allows a king with nothing under it to move to another empty column", () => {
    const state = applied(
      apply(stateOf({ T0: "KH" }), {
        type: "move",
        from: "T0",
        index: 0,
        to: "T1",
      }),
    );
    expect(show(state.piles.T0)).toBe("");
    expect(show(state.piles.T1)).toBe("KH");
  });

  it("builds a foundation up from its own suit's ace", () => {
    let state = stateOf({ waste: "AH", T2: "[3C] 2H" });
    state = applied(
      apply(state, { type: "move", from: "waste", index: 0, to: "FH" }),
    );
    state = applied(
      apply(state, { type: "move", from: "T2", index: 1, to: "FH" }),
    );
    expect(show(state.piles.FH)).toBe("AH 2H");
    expect(show(state.piles.T2)).toBe("3C");
  });

  it("allows a foundation's top card back to the tableau by default", () => {
    const state = applied(
      apply(stateOf({ FD: "AD 2D 3D", T4: "4S" }), {
        type: "move",
        from: "FD",
        index: 2,
        to: "T4",
      }),
    );
    expect(show(state.piles.FD)).toBe("AD 2D");
    expect(show(state.piles.T4)).toBe("4S 3D");
  });

  it("rejects foundation→tableau when the rules forbid it", () => {
    const state = stateOf(
      { FD: "AD 2D 3D", T4: "4S" },
      { rules: rules({ foundationToTableau: false }) },
    );
    expect(
      apply(state, { type: "move", from: "FD", index: 2, to: "T4" }),
    ).toEqual({ ok: false, reason: "foundation-to-tableau-not-allowed" });
  });
});

describe("apply: rejected card moves", () => {
  const state = stateOf({
    stock: "5C",
    waste: "AC 2S",
    T0: "[KD] [QC] 9H 8S 9C",
    T1: "TS",
    T2: "",
    T3: "8D",
    FH: "AH",
  });
  const cases: [string, Move, RejectReason][] = [
    [
      "an unknown pile",
      { type: "move", from: "T9" as "T0", index: 0, to: "T1" },
      "malformed-move",
    ],
    [
      "a fractional index",
      { type: "move", from: "waste", index: 0.5, to: "T1" },
      "malformed-move",
    ],
    [
      "an unknown move type",
      { type: "shuffle" } as unknown as Move,
      "malformed-move",
    ],
    [
      "a pile onto itself",
      { type: "move", from: "T0", index: 4, to: "T0" },
      "same-pile",
    ],
    [
      "cards from the stock",
      { type: "move", from: "stock", index: 0, to: "T2" },
      "invalid-source",
    ],
    [
      "cards onto the waste",
      { type: "move", from: "T1", index: 0, to: "waste" },
      "invalid-target",
    ],
    [
      "cards onto the stock",
      { type: "move", from: "T1", index: 0, to: "stock" },
      "invalid-target",
    ],
    [
      "an index past the top",
      { type: "move", from: "T1", index: 1, to: "T2" },
      "index-out-of-range",
    ],
    [
      "a negative index",
      { type: "move", from: "T1", index: -1, to: "T2" },
      "index-out-of-range",
    ],
    [
      "from an empty pile",
      { type: "move", from: "T2", index: 0, to: "T1" },
      "index-out-of-range",
    ],
    [
      "a face-down card",
      { type: "move", from: "T0", index: 1, to: "T2" },
      "card-face-down",
    ],
    [
      "two cards from the waste",
      { type: "move", from: "waste", index: 0, to: "T2" },
      "only-top-card",
    ],
    [
      "two cards to a foundation",
      { type: "move", from: "T0", index: 3, to: "FH" },
      "only-top-card",
    ],
    [
      "a broken run",
      { type: "move", from: "T0", index: 2, to: "T1" },
      "not-a-run",
    ],
    [
      "a card out of order to a foundation",
      { type: "move", from: "waste", index: 1, to: "FS" },
      "foundation-rejects",
    ],
    [
      "a card of the same colour",
      { type: "move", from: "T0", index: 4, to: "T1" },
      "tableau-rejects",
    ],
    [
      "a card that isn't one rank lower",
      { type: "move", from: "T3", index: 0, to: "T1" },
      "tableau-rejects",
    ],
    [
      "a non-king to an empty column",
      { type: "move", from: "T1", index: 0, to: "T2" },
      "tableau-rejects",
    ],
  ];

  it.each([null, "draw", 3, {}])(
    "rejects %j, which is not a move at all",
    (notAMove) => {
      expect(apply(state, notAMove as unknown as Move)).toEqual({
        ok: false,
        reason: "malformed-move",
      });
    },
  );

  it.each(cases)("rejects %s", (_, move, reason) => {
    expect(apply(state, move)).toEqual({ ok: false, reason });
  });

  it("rejects the wrong suit's ace on an empty foundation", () => {
    expect(
      apply(stateOf({ waste: "AC" }), {
        type: "move",
        from: "waste",
        index: 0,
        to: "FD",
      }),
    ).toEqual({ ok: false, reason: "foundation-rejects" });
  });

  it("rejects a card on a foundation that isn't the next rank", () => {
    expect(
      apply(stateOf({ waste: "3H", FH: "AH" }), {
        type: "move",
        from: "waste",
        index: 0,
        to: "FH",
      }),
    ).toEqual({ ok: false, reason: "foundation-rejects" });
  });
});
