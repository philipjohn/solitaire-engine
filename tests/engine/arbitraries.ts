import * as fc from "fast-check";
import { fullDeck } from "@/engine/cards";
import { serialiseDealCode } from "@/engine/dealCode";
import { rules } from "@/engine/rules";

// Deal codes rather than decks or seeds, so a failure prints the deal code.
export const anyDealCode = fc
  .shuffledSubarray([...fullDeck()], { minLength: 52, maxLength: 52 })
  .map(serialiseDealCode);

export const anyRules = fc
  .record({
    drawCount: fc.constantFrom(1 as const, 3 as const),
    recycleLimit: fc.option(fc.nat({ max: 3 })),
    foundationToTableau: fc.boolean(),
  })
  .map(rules);

/**
 * Picks used to choose each move from the legal moves, by position. Sized
 * "max" so games run long enough to reach foundations and recycles, rather
 * than fast-check's usual handful of elements.
 */
export const anyPicks = fc.array(fc.nat(), { maxLength: 300, size: "max" });
