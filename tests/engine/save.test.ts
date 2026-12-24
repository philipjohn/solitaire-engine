import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { createGame, type Game, play } from "@/engine/game";
import { legalMoves } from "@/engine/legalMoves";
import { load, type Save, save } from "@/engine/save";
import { rules } from "@/engine/rules";
import { anyDealCode, anyPicks, anyRules } from "./arbitraries";
import { ORDERED } from "./fixtures";

/** Plays a legal move chosen by each pick, until a position has none. */
function playedOut(start: Game, picks: readonly number[]): Game {
  let game = start;
  for (const pick of picks) {
    const moves = legalMoves(game.state);
    const move = moves[pick % moves.length];
    if (move === undefined) break;
    const result = play(game, move);
    if (!result.ok) throw new Error(`Legal move rejected: ${result.reason}`);
    game = result.game;
  }
  return game;
}

describe("save and load", () => {
  it("reproduces the game, undo history included, through JSON", async () => {
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (deal, r, picks) => {
        const game = playedOut(createGame({ deal, rules: r }), picks);
        const text = JSON.stringify(save(game));
        expect(load(JSON.parse(text) as Save)).toEqual({ ok: true, game });
      }),
    );
  });

  it("fails on the first illegal move, giving its index and reason", () => {
    // A recycle while the stock still holds cards, after one legal draw.
    const saved = {
      version: 1,
      rules: rules(),
      deal: ORDERED,
      moves: [{ type: "draw" }, { type: "recycle" }, { type: "recycle" }],
    } as const;
    expect(load(saved)).toEqual({
      ok: false,
      error: { kind: "illegal-move", index: 1, reason: "stock-not-empty" },
    });
  });

  it("rejects a version it doesn't know", () => {
    const saved = save(createGame({ deal: ORDERED }));
    for (const version of [0, 2, "1", null, undefined]) {
      // Cast because saves come from outside TypeScript.
      const other = { ...saved, version } as unknown as Save;
      expect(load(other), String(version)).toEqual({
        ok: false,
        error: { kind: "unknown-version", version },
      });
    }
  });

  describe("a save that isn't one", () => {
    const valid = save(createGame({ deal: ORDERED }));
    // Cast because saves come from outside TypeScript.
    const loaded = (value: unknown) => load(value as Save);

    it("is malformed if it isn't an object", () => {
      for (const value of [null, undefined, 1, "save", [], () => valid]) {
        expect(loaded(value), typeof value).toEqual({
          ok: false,
          error: { kind: "malformed-save" },
        });
      }
    });

    it("is malformed if its moves aren't an array", () => {
      for (const moves of [undefined, null, {}, "draw"]) {
        expect(loaded({ ...valid, moves }), JSON.stringify(moves)).toEqual({
          ok: false,
          error: { kind: "malformed-save" },
        });
      }
    });

    it("has an invalid deal if the deal code is missing or doesn't parse", () => {
      for (const deal of [undefined, 5, ORDERED.slice(2), ORDERED + "AC"]) {
        expect(loaded({ ...valid, deal }), String(deal)).toEqual({
          ok: false,
          error: { kind: "invalid-deal", deal },
        });
      }
    });

    it("has invalid rules if any option is missing or out of range", () => {
      // Missing options are not filled in with defaults, which could change.
      const noDrawCount = {
        recycleLimit: valid.rules.recycleLimit,
        foundationToTableau: valid.rules.foundationToTableau,
      };
      for (const r of [
        undefined,
        [],
        noDrawCount,
        { ...valid.rules, drawCount: 2 },
        { ...valid.rules, recycleLimit: -1 },
        { ...valid.rules, foundationToTableau: "yes" },
      ]) {
        expect(loaded({ ...valid, rules: r }), JSON.stringify(r)).toEqual({
          ok: false,
          error: { kind: "invalid-rules", rules: r },
        });
      }
    });

    it("has an illegal move if a move is malformed", () => {
      const moves = [{ type: "draw" }, null];
      expect(loaded({ ...valid, moves })).toEqual({
        ok: false,
        error: { kind: "illegal-move", index: 1, reason: "malformed-move" },
      });
    });

    it("never makes load throw, whatever the JSON", async () => {
      const anySave = fc.oneof(
        fc.jsonValue(),
        fc.record(
          {
            version: fc.oneof(fc.constant(1), fc.jsonValue()),
            rules: fc.oneof(anyRules, fc.jsonValue()),
            deal: fc.oneof(anyDealCode, fc.jsonValue()),
            moves: fc.oneof(fc.array(fc.jsonValue()), fc.jsonValue()),
          },
          { requiredKeys: [] },
        ),
      );
      await fc.assert(
        fc.property(anySave, (value) => {
          expect(() => loaded(value), JSON.stringify(value)).not.toThrow();
        }),
      );
    });
  });
});
