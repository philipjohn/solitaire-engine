import { describe, expect, it } from "vitest";
import { createGame, play } from "@/engine/game";
import { rules } from "@/engine/rules";
import { status } from "@/engine/status";
import { dealCodeOf, stateOf } from "./fixtures";

/**
 * Every top card red, so no column builds on another; the aces and the
 * black 9s to queens, the only cards that would fit, are face down. The
 * stock is red cards and black cards that fit nowhere.
 */
const STUCK_DEAL = dealCodeOf(
  [
    "KH",
    "AC KD",
    "AD AH QH",
    "AS QC JC QD",
    "QS JS TC 9C JH",
    "TS 9S 2C 3C 4C JD",
    "5C 6C 7C 8C KC 2S TH",
  ],
  "2H 3H 4H 5H 6H 7H 8H 9H 2D 3D 4D 5D 6D 7D 8D 9D TD " +
    "3S 4S 5S 6S 7S 8S KS",
);

describe("status", () => {
  it("is playing at the start of an ordinary deal", () => {
    expect(status(createGame({ seed: 1 }).state)).toBe("playing");
  });

  it("is won when every foundation holds its 13 cards", () => {
    const full = (suit: string) =>
      "A23456789TJQK"
        .split("")
        .map((rank) => `${rank}${suit}`)
        .join(" ");
    const state = stateOf({
      FC: full("C"),
      FD: full("D"),
      FH: full("H"),
      FS: full("S"),
    });
    expect(status(state)).toBe("won");
  });

  it("is stuck on a deal where no draw or recycle reaches a progress move", () => {
    const game = createGame({ deal: STUCK_DEAL });
    expect(status(game.state)).toBe("stuck");
    // A signal, not a block: the stuck game can still be played.
    expect(play(game, { type: "draw" }).ok).toBe(true);
  });

  it("is playing when a draw turns up a playable card", () => {
    expect(status(stateOf({ stock: "AS 5D", T0: "KH" }))).toBe("playing");
  });

  it("is playing when a card only comes up after a recycle", () => {
    // The ace is buried in the waste; after a recycle, draw 3 turns it last.
    const state = stateOf(
      { stock: "QD 9D", waste: "4D 5D AS 6D", T0: "KH" },
      { rules: rules({ drawCount: 3 }) },
    );
    expect(status(state)).toBe("playing");
  });

  it("is stuck when the only playable card needs a recycle the limit forbids", () => {
    const state = stateOf(
      { waste: "AS 5D", T0: "KH" },
      { rules: rules({ recycleLimit: 1 }), recycles: 1 },
    );
    expect(status(state)).toBe("stuck");
  });

  it("is playing when a move turns over a face-down card", () => {
    expect(status(stateOf({ T0: "[2S] QC", T1: "KH" }))).toBe("playing");
  });

  it("is playing when a move empties a column", () => {
    expect(status(stateOf({ T0: "QC", T1: "KH" }))).toBe("playing");
  });

  it("does not count a bare king moving to an empty column as progress", () => {
    expect(status(stateOf({ T0: "KC", T1: "QC" }))).toBe("stuck");
  });

  it("does not count a move that reveals nothing as progress", () => {
    expect(status(stateOf({ T0: "[2S] JD KD QC", T1: "KH" }))).toBe("stuck");
  });

  it("does not count a foundation-to-tableau move as progress", () => {
    expect(status(stateOf({ FH: "AH 2H 3H", T0: "4S", T1: "KH" }))).toBe(
      "stuck",
    );
  });
});
