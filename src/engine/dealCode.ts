import { type Card, cardCode, parseCardCode } from "./cards";

/**
 * Why a deal code didn't parse. `position` counts cards from 0, so the card
 * at position `n` starts at character `2n`.
 */
export type DealCodeError =
  | { readonly kind: "wrong-length"; readonly length: number }
  | {
      readonly kind: "invalid-card";
      readonly position: number;
      readonly text: string;
    }
  | {
      readonly kind: "duplicate-card";
      readonly position: number;
      readonly card: string;
    };

export type ParseDealCodeResult =
  | { readonly ok: true; readonly deck: readonly Card[] }
  | { readonly ok: false; readonly error: DealCodeError };

const DECK_SIZE = 52;

/**
 * Reads a deal code: 52 two-character card codes (rank `A23456789TJQK`, then
 * suit `CDHS`, upper case) with no separators. Anything but exactly the 52
 * distinct cards is rejected with the first problem found.
 */
export function parseDealCode(code: string): ParseDealCodeResult {
  if (code.length !== DECK_SIZE * 2) {
    return { ok: false, error: { kind: "wrong-length", length: code.length } };
  }
  const deck: Card[] = [];
  const seen = new Set<string>();
  for (let position = 0; position < DECK_SIZE; position++) {
    const text = code.slice(position * 2, position * 2 + 2);
    const card = parseCardCode(text);
    if (card === undefined) {
      return { ok: false, error: { kind: "invalid-card", position, text } };
    }
    if (seen.has(text)) {
      return {
        ok: false,
        error: { kind: "duplicate-card", position, card: text },
      };
    }
    seen.add(text);
    deck.push(card);
  }
  return { ok: true, deck };
}

/** Writes a deck as its deal code, card by card in deck order. */
export function serialiseDealCode(deck: readonly Card[]): string {
  return deck.map(cardCode).join("");
}
