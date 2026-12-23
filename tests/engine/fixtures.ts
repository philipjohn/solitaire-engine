import { type Card, cardCode, parseCardCode } from "@/engine/cards";
import { parseDealCode } from "@/engine/dealCode";
import { PILE_IDS, type Pile, type PileId } from "@/engine/piles";
import { type Rules, rules } from "@/engine/rules";
import type { State } from "@/engine/state";

/** Cards in deck order: clubs, diamonds, hearts, spades, each ace to king. */
export const ORDERED =
  "AC2C3C4C5C6C7C8C9CTCJCQCKC" +
  "AD2D3D4D5D6D7D8D9DTDJDQDKD" +
  "AH2H3H4H5H6H7H8H9HTHJHQHKH" +
  "AS2S3S4S5S6S7S8S9STSJSQSKS";

/** Parses a deal code that the test knows is valid. */
export function parseOk(code: string): readonly Card[] {
  const result = parseDealCode(code);
  if (!result.ok) throw new Error(`Expected ${code} to parse`);
  return result.deck;
}

/** Card codes, bottom to top, separated by spaces; `[XX]` is face down. */
function pileFrom(text: string): Pile {
  const codes = text.split(" ").filter((code) => code !== "");
  const faceDown = codes.filter((code) => code.startsWith("[")).length;
  const cards = codes.map((code) => {
    const card = parseCardCode(code.replace(/[[\]]/g, ""));
    if (card === undefined) throw new Error(`Not a card code: ${code}`);
    return card;
  });
  return { cards, faceDown };
}

/** A pile as its card codes, bottom to top, with face-down cards in brackets. */
export function show(pile: Pile): string {
  return pile.cards
    .map((card, i) =>
      i < pile.faceDown ? `[${cardCode(card)}]` : cardCode(card),
    )
    .join(" ");
}

/**
 * A hand-built state. Piles not given are empty; the stock is always face
 * down, so its cards need no brackets.
 */
export function stateOf(
  piles: Partial<Record<PileId, string>>,
  options: { rules?: Rules; recycles?: number } = {},
): State {
  const all = Object.fromEntries(
    PILE_IDS.map((id) => [id, pileFrom(piles[id] ?? "")]),
  ) as Record<PileId, Pile>;
  all.stock = { ...all.stock, faceDown: all.stock.cards.length };
  return {
    rules: options.rules ?? rules(),
    piles: all,
    recycles: options.recycles ?? 0,
  };
}

/**
 * A hand-built deal code. `columns` gives T0…T6 as card codes bottom to top
 * (T0 one card, T6 seven); `stock` gives the other 24 in the order a draw 1
 * turns them, top card first.
 */
export function dealCodeOf(columns: readonly string[], stock: string): string {
  const split = (text: string) => text.split(" ").filter((c) => c !== "");
  const deck: string[] = [];
  columns.forEach((column, col) => {
    split(column).forEach((code, row) => {
      // Row r deals to columns r…6 and starts at position 7r - r(r-1)/2.
      deck[7 * row - (row * (row - 1)) / 2 + col - row] = code;
    });
  });
  deck.push(...split(stock));
  const code = deck.join("");
  parseOk(code);
  return code;
}
