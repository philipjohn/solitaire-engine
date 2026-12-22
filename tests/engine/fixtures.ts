import type { Card } from "@/engine/cards";
import { parseDealCode } from "@/engine/dealCode";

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
