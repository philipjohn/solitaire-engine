import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { apply } from "@/engine/apply";
import { cardCode, fullDeck } from "@/engine/cards";
import { serialiseDealCode } from "@/engine/dealCode";
import { legalMoves } from "@/engine/legalMoves";
import type { Move } from "@/engine/moves";
import { FOUNDATION_IDS, FOUNDATION_SUIT, PILE_IDS } from "@/engine/piles";
import { type Rules, rules } from "@/engine/rules";
import { initialState, type State } from "@/engine/state";
import { parseOk } from "./fixtures";

// Deal codes rather than decks, so a failure prints the deal code.
const anyDealCode = fc
  .shuffledSubarray([...fullDeck()], { minLength: 52, maxLength: 52 })
  .map(serialiseDealCode);

const anyRules = fc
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
const anyPicks = fc.array(fc.nat(), { maxLength: 300, size: "max" });

/**
 * Plays a game from the deal code, each pick choosing one of the legal
 * moves, and calls `check` on every state reached. The deal code and the
 * moves so far are the failure message.
 */
function play(
  code: string,
  rulesUsed: Rules,
  picks: readonly number[],
  check: (state: State, message: string) => void,
): void {
  let state = initialState(parseOk(code), rulesUsed);
  // Built up move by move: re-serialising every move at each step is slow.
  let message = `${code} moves:`;
  check(state, message);
  for (const pick of picks) {
    const moves = legalMoves(state);
    const move = moves[pick % moves.length];
    if (move === undefined) return;
    const result = apply(state, move);
    message += ` ${JSON.stringify(move)}`;
    expect(result.ok, message).toBe(true);
    if (!result.ok) return;
    state = result.state;
    check(state, message);
  }
}

describe("move properties", () => {
  it("keeps all 52 distinct cards after any sequence of moves", async () => {
    const deck = fullDeck().map(cardCode).sort();
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (code, r, picks) => {
        play(code, r, picks, (state, message) => {
          const cards = PILE_IDS.flatMap((id) => state.piles[id].cards);
          expect(cards.map(cardCode).sort(), message).toEqual(deck);
        });
      }),
    );
  });

  it("applies every listed move with ok", async () => {
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (code, r, picks) => {
        play(code, r, picks, (state, message) => {
          for (const move of legalMoves(state)) {
            expect(apply(state, move).ok, message).toBe(true);
          }
        });
      }),
    );
  });

  it("lists every move that apply accepts", async () => {
    const anyMove: fc.Arbitrary<Move> = fc.oneof(
      fc.constant({ type: "draw" } as const),
      fc.constant({ type: "recycle" } as const),
      fc.record({
        type: fc.constant("move" as const),
        from: fc.constantFrom(...PILE_IDS),
        index: fc.integer({ min: -1, max: 20 }),
        to: fc.constantFrom(...PILE_IDS),
      }),
    );
    await fc.assert(
      fc.property(
        anyDealCode,
        anyRules,
        anyPicks,
        fc.array(anyMove, { minLength: 20, maxLength: 20 }),
        (code, r, picks, tries) => {
          play(code, r, picks, (state, message) => {
            const listed = legalMoves(state);
            for (const move of tries) {
              if (apply(state, move).ok) {
                expect(listed, message).toContainEqual(move);
              }
            }
          });
        },
      ),
    );
  });

  it("keeps every foundation ordered from the ace and in its own suit", async () => {
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (code, r, picks) => {
        play(code, r, picks, (state, message) => {
          for (const id of FOUNDATION_IDS) {
            const pile = state.piles[id];
            const expected = pile.cards.map((_, i) => ({
              rank: i + 1,
              suit: FOUNDATION_SUIT[id],
            }));
            expect(pile.cards, `${id} ${message}`).toEqual(expected);
            expect(pile.faceDown, `${id} ${message}`).toBe(0);
          }
        });
      }),
    );
  });

  it("keeps every state plain JSON-safe data", async () => {
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (code, r, picks) => {
        play(code, r, picks, (state, message) => {
          expect(JSON.parse(JSON.stringify(state)), message).toEqual(state);
        });
      }),
      { numRuns: 20 },
    );
  });
});
