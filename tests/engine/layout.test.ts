import { describe, expect, it } from "vitest";
import { type Card, cardCode, fullDeck } from "@/engine/cards";
import { layOutDeal } from "@/engine/layout";
import { PILE_IDS, type Pile } from "@/engine/piles";
import { ORDERED, parseOk } from "./fixtures";

/** A pile as its card codes, bottom to top, with face-down cards in brackets. */
function show(pile: Pile): string {
  return pile.cards
    .map((card, i) =>
      i < pile.faceDown ? `[${cardCode(card)}]` : cardCode(card),
    )
    .join(" ");
}

describe("layOutDeal", () => {
  it("deals the tableau row by row and the rest to the stock, first card on top", () => {
    const piles = layOutDeal(parseOk(ORDERED));

    expect(Object.keys(piles).sort()).toEqual([...PILE_IDS].sort());
    expect(show(piles.T0)).toBe("AC");
    expect(show(piles.T1)).toBe("[2C] 8C");
    expect(show(piles.T2)).toBe("[3C] [9C] AD");
    expect(show(piles.T3)).toBe("[4C] [TC] [2D] 6D");
    expect(show(piles.T4)).toBe("[5C] [JC] [3D] [7D] TD");
    expect(show(piles.T5)).toBe("[6C] [QC] [4D] [8D] [JD] KD");
    expect(show(piles.T6)).toBe("[7C] [KC] [5D] [9D] [QD] [AH] 2H");
    // Bottom to top, so 3H, the 29th card of the code, is the top card.
    expect(show(piles.stock)).toBe(
      "[KS] [QS] [JS] [TS] [9S] [8S] [7S] [6S] [5S] [4S] [3S] [2S] [AS] " +
        "[KH] [QH] [JH] [TH] [9H] [8H] [7H] [6H] [5H] [4H] [3H]",
    );
    for (const id of ["waste", "FC", "FD", "FH", "FS"] as const) {
      expect(piles[id]).toEqual({ cards: [], faceDown: 0 });
    }
  });

  it("produces plain JSON-safe data", () => {
    const piles = layOutDeal(parseOk(ORDERED));
    expect(JSON.parse(JSON.stringify(piles))).toEqual(piles);
  });

  it("gives every empty pile its own arrays, shared with no other pile or deal", () => {
    const first = layOutDeal(parseOk(ORDERED));
    const second = layOutDeal(parseOk(ORDERED));
    const empties = [first, second].flatMap((piles) =>
      (["waste", "FC", "FD", "FH", "FS"] as const).map((id) => piles[id]),
    );
    expect(new Set(empties).size).toBe(10);
    expect(new Set(empties.map((pile) => pile.cards)).size).toBe(10);
  });

  it("refuses a deck that is not 52 cards", () => {
    expect(() => layOutDeal(fullDeck().slice(1))).toThrow(RangeError);
  });

  it("refuses a 52-slot deck with a card missing", () => {
    // 27 is T6's face-up card; 51 is the bottom of the stock.
    for (const missing of [0, 27, 51]) {
      const holey = new Array<Card>(52);
      parseOk(ORDERED).forEach((card, i) => {
        if (i !== missing) holey[i] = card;
      });
      expect(() => layOutDeal(holey), String(missing)).toThrow(RangeError);
    }
  });
});
