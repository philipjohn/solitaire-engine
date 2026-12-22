import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { fullDeck } from "@/engine/cards";
import { parseDealCode, serialiseDealCode } from "@/engine/dealCode";

const ORDERED =
  "AC2C3C4C5C6C7C8C9CTCJCQCKC" +
  "AD2D3D4D5D6D7D8D9DTDJDQDKD" +
  "AH2H3H4H5H6H7H8H9HTHJHQHKH" +
  "AS2S3S4S5S6S7S8S9STSJSQSKS";

// Generates deal codes rather than decks, so a failure prints the deal code.
const anyDealCode = fc
  .shuffledSubarray([...fullDeck()], { minLength: 52, maxLength: 52 })
  .map(serialiseDealCode);

describe("deal codes", () => {
  it("parses a deal code into its 52 cards, in order", () => {
    const result = parseDealCode(ORDERED);
    expect(result).toEqual({ ok: true, deck: fullDeck() });
  });

  it("serialises a deck into a 104-character deal code", () => {
    expect(serialiseDealCode(fullDeck())).toBe(ORDERED);
  });

  it("round-trips any deck through serialise and parse", async () => {
    await fc.assert(
      fc.property(anyDealCode, (code) => {
        const deck = parseOk(code);
        expect(deck).toHaveLength(52);
        expect(serialiseDealCode(deck)).toBe(code);
        expect(parseDealCode(serialiseDealCode(deck))).toEqual({
          ok: true,
          deck,
        });
      }),
    );
  });

  it("rejects a code that is not 104 characters long", () => {
    expect(parseDealCode("")).toEqual({
      ok: false,
      error: { kind: "wrong-length", length: 0 },
    });
    expect(parseDealCode(ORDERED.slice(2))).toEqual({
      ok: false,
      error: { kind: "wrong-length", length: 102 },
    });
    expect(parseDealCode(`${ORDERED} `)).toEqual({
      ok: false,
      error: { kind: "wrong-length", length: 105 },
    });
  });

  it("rejects the first two characters that are not a card, by position", () => {
    const code = `${ORDERED.slice(0, 20)}1X${ORDERED.slice(22)}`;
    expect(parseDealCode(code)).toEqual({
      ok: false,
      error: { kind: "invalid-card", position: 10, text: "1X" },
    });
  });

  it("rejects lower-case codes", () => {
    expect(parseDealCode(ORDERED.toLowerCase())).toEqual({
      ok: false,
      error: { kind: "invalid-card", position: 0, text: "ac" },
    });
  });

  it("rejects a card that appears twice, at its second position", () => {
    // Replace KS (position 51) with a second AC.
    const code = `${ORDERED.slice(0, 102)}AC`;
    expect(parseDealCode(code)).toEqual({
      ok: false,
      error: { kind: "duplicate-card", position: 51, card: "AC" },
    });
  });

  it("rejects any duplicate in an otherwise valid deck", async () => {
    await fc.assert(
      fc.property(anyDealCode, fc.nat(51), fc.nat(51), (code, from, to) => {
        fc.pre(from !== to);
        const copy = [...parseOk(code)];
        copy[to] = copy[from]!;
        const result = parseDealCode(serialiseDealCode(copy));
        expect(result.ok).toBe(false);
        expect(!result.ok && result.error.kind).toBe("duplicate-card");
      }),
    );
  });
});

function parseOk(code: string) {
  const result = parseDealCode(code);
  if (!result.ok) throw new Error(`Expected ${code} to parse`);
  return result.deck;
}
