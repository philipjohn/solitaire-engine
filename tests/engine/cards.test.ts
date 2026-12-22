import { describe, expect, it } from "vitest";
import { cardCode, colour, fullDeck, parseCardCode } from "@/engine/cards";

describe("cards", () => {
  it("writes a card as its rank then suit character", () => {
    expect(cardCode({ rank: 1, suit: "S" })).toBe("AS");
    expect(cardCode({ rank: 10, suit: "H" })).toBe("TH");
    expect(cardCode({ rank: 13, suit: "C" })).toBe("KC");
    expect(cardCode({ rank: 7, suit: "D" })).toBe("7D");
  });

  it("reads a card code back into a card", () => {
    expect(parseCardCode("QD")).toEqual({ rank: 12, suit: "D" });
    expect(parseCardCode("2C")).toEqual({ rank: 2, suit: "C" });
  });

  it("rejects text that is not a card code", () => {
    for (const text of ["", "A", "1S", "AX", "as", "10H", "ASx"]) {
      expect(parseCardCode(text)).toBeUndefined();
    }
  });

  it("gives hearts and diamonds red, clubs and spades black", () => {
    expect(colour({ rank: 1, suit: "H" })).toBe("red");
    expect(colour({ rank: 1, suit: "D" })).toBe("red");
    expect(colour({ rank: 1, suit: "C" })).toBe("black");
    expect(colour({ rank: 1, suit: "S" })).toBe("black");
  });

  it("lists the 52 distinct cards, suit by suit from ace to king", () => {
    const deck = fullDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map(cardCode)).size).toBe(52);
    expect(deck.slice(0, 13).map(cardCode).join("")).toBe(
      "AC2C3C4C5C6C7C8C9CTCJCQCKC",
    );
    expect(deck.map(cardCode).at(-1)).toBe("KS");
  });
});
