import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { cardCode, fullDeck } from "@/engine/cards";
import { parseDealCode } from "@/engine/dealCode";
import { canUndo, createGame, type Game, play, undo } from "@/engine/game";
import { legalMoves } from "@/engine/legalMoves";
import type { Move } from "@/engine/moves";
import { FOUNDATION_IDS, type FoundationId, TABLEAU_IDS } from "@/engine/piles";
import { rules } from "@/engine/rules";
import { dealCodeFromSeed } from "@/engine/seed";
import { initialState } from "@/engine/state";
import { status } from "@/engine/status";
import { anyDealCode, anyPicks, anyRules } from "./arbitraries";
import { dealCodeOf, ORDERED, parseOk } from "./fixtures";

describe("createGame", () => {
  it("starts a game from a deal code with no moves played", () => {
    const game = createGame({ deal: ORDERED, rules: { drawCount: 3 } });
    expect(game.deal).toBe(ORDERED);
    expect(game.rules).toEqual(rules({ drawCount: 3 }));
    expect(game.moves).toEqual([]);
    expect(game.state).toEqual(
      initialState(parseOk(ORDERED), rules({ drawCount: 3 })),
    );
  });

  it("fills in the default rules when none are given", () => {
    expect(createGame({ deal: ORDERED }).rules).toEqual(rules());
  });

  it("deals from a seed, keeping only the deal code it generates", () => {
    const game = createGame({ seed: 42 });
    expect(game.deal).toBe(dealCodeFromSeed(42));
    expect(game).not.toHaveProperty("seed");
  });

  it("rejects an invalid deal code", () => {
    expect(() => createGame({ deal: ORDERED.slice(2) })).toThrow(RangeError);
  });

  it("rejects a deal code that isn't a string", () => {
    // Cast because callers outside TypeScript, such as a save, can send this.
    expect(() => createGame({ deal: null as unknown as string })).toThrow(
      RangeError,
    );
    expect(() => createGame({ deal: 5 as unknown as string })).toThrow(
      RangeError,
    );
  });

  it("rejects any invalid deal code with a RangeError, and nothing else", async () => {
    // Arbitrary text, and valid codes with one character changed.
    const anyText = fc.oneof(
      fc.string({ maxLength: 120 }),
      fc
        .tuple(anyDealCode, fc.nat({ max: 103 }), fc.string({ maxLength: 2 }))
        .map(
          ([code, at, text]) => code.slice(0, at) + text + code.slice(at + 1),
        ),
    );
    await fc.assert(
      fc.property(anyText, (deal) => {
        const valid = parseDealCode(deal).ok;
        try {
          createGame({ deal });
        } catch (error) {
          expect(valid, deal).toBe(false);
          expect(error, deal).toBeInstanceOf(RangeError);
          return;
        }
        expect(valid, deal).toBe(true);
      }),
    );
  });

  it("rejects values that can't even be printed with a RangeError", () => {
    // An object with no prototype makes String() throw a TypeError.
    const bare = Object.create(null) as unknown;
    expect(() => createGame({ deal: bare as string })).toThrow(RangeError);
    expect(() => createGame({ seed: bare as number })).toThrow(RangeError);
    expect(() =>
      createGame({ deal: ORDERED, rules: { drawCount: bare as 1 } }),
    ).toThrow(RangeError);
    expect(() =>
      createGame({ deal: ORDERED, rules: { recycleLimit: bare as number } }),
    ).toThrow(RangeError);
    expect(() =>
      createGame({
        deal: ORDERED,
        rules: { foundationToTableau: bare as boolean },
      }),
    ).toThrow(RangeError);
  });

  it("rejects options that aren't an object with a TypeError", () => {
    for (const bad of [null, undefined, "AC2C", 5]) {
      expect(() => createGame(bad as unknown as { deal: string })).toThrow(
        /needs a deal code or a seed/,
      );
    }
  });

  it("rejects invalid rules", () => {
    expect(() =>
      createGame({ deal: ORDERED, rules: { drawCount: 2 as 1 } }),
    ).toThrow(RangeError);
  });

  it("rejects both a deal and a seed, or neither", () => {
    expect(() =>
      createGame({ deal: ORDERED, seed: 1 } as unknown as { deal: string }),
    ).toThrow(TypeError);
    expect(() => createGame({} as unknown as { deal: string })).toThrow(
      TypeError,
    );
  });

  it("is plain JSON-safe data", () => {
    const game = createGame({ seed: 7 });
    expect(JSON.parse(JSON.stringify(game))).toEqual(game);
  });
});

/** The game after a move the test expects to be legal. */
function played(game: Game, move: Move): Game {
  const result = play(game, move);
  if (!result.ok) throw new Error(`Expected ok, got ${result.reason}`);
  return result.game;
}

describe("play", () => {
  it("applies a legal move and records it", () => {
    const start = createGame({ deal: ORDERED });
    const game = played(start, { type: "draw" });
    expect(game.moves).toEqual([{ type: "draw" }]);
    expect(game.state.piles.waste.cards).toHaveLength(1);
    expect(game.state.piles.stock.cards).toHaveLength(23);
    expect(start.moves).toEqual([]);
  });

  it("records exactly the move it applied", () => {
    // A move from outside TypeScript whose fields change each time they are read.
    let reads = 0;
    const shifty = {
      get type() {
        reads++;
        return reads === 1 ? "draw" : "recycle";
      },
    } as unknown as Move;
    const game = played(createGame({ deal: ORDERED }), shifty);
    expect(game.moves).toEqual([{ type: "draw" }]);
    expect(game.state).toEqual(
      played(createGame({ deal: ORDERED }), { type: "draw" }).state,
    );
  });

  it("rejects a move that isn't an object as malformed", () => {
    const game = createGame({ deal: ORDERED });
    for (const bad of [null, undefined, 5]) {
      expect(play(game, bad as unknown as Move)).toEqual({
        ok: false,
        reason: "malformed-move",
      });
    }
  });

  it("rejects an illegal move with apply's reason", () => {
    const game = createGame({ deal: ORDERED });
    expect(play(game, { type: "recycle" })).toEqual({
      ok: false,
      reason: "stock-not-empty",
    });
  });
});

describe("undo", () => {
  it("does nothing at the start of the game", () => {
    const game = createGame({ deal: ORDERED });
    expect(canUndo(game)).toBe(false);
    expect(undo(game)).toEqual(game);
  });

  it("takes back the last move", () => {
    const start = createGame({ deal: ORDERED });
    const game = played(played(start, { type: "draw" }), { type: "draw" });
    expect(canUndo(game)).toBe(true);
    expect(undo(game)).toEqual(played(start, { type: "draw" }));
  });

  it("takes back a recycle, giving its pass back", () => {
    let game = createGame({ deal: ORDERED, rules: { recycleLimit: 1 } });
    for (let i = 0; i < 24; i++) game = played(game, { type: "draw" });
    const beforeRecycle = game;
    game = played(game, { type: "recycle" });
    expect(game.state.recycles).toBe(1);
    expect(play(played(game, { type: "draw" }), { type: "draw" }).ok).toBe(
      true,
    );

    const undone = undo(game);
    expect(undone).toEqual(beforeRecycle);
    expect(undone.state.recycles).toBe(0);
    expect(undone.state.piles.stock.cards).toHaveLength(0);
    expect(undone.state.piles.waste.cards).toHaveLength(24);
  });
});

/** Card codes in the order a foundation-only win plays them: by rank, then suit. */
const WIN_ORDER = "A23456789TJQK"
  .split("")
  .flatMap((rank) => ["C", "D", "H", "S"].map((suit) => `${rank}${suit}`));

/**
 * The aces to sixes in the stock, in play order; the rest in the tableau,
 * each column's top card played before the one under it.
 */
const EASY_WIN = (() => {
  const tableau = WIN_ORDER.slice(24);
  const columns = TABLEAU_IDS.map((_, col) => {
    const start = (col * (col + 1)) / 2;
    return tableau
      .slice(start, start + col + 1)
      .reverse()
      .join(" ");
  });
  return dealCodeOf(columns, WIN_ORDER.slice(0, 24).join(" "));
})();

function foundationFor(code: string): FoundationId {
  return FOUNDATION_IDS.find((id) => id === `F${code.charAt(1)}`)!;
}

/** EASY_WIN played to the win. */
function wonGame(): Game {
  let game = createGame({ deal: EASY_WIN });
  for (const code of WIN_ORDER.slice(0, 24)) {
    game = played(game, { type: "draw" });
    game = played(game, {
      type: "move",
      from: "waste",
      index: 0,
      to: foundationFor(code),
    });
  }
  TABLEAU_IDS.forEach((id, col) => {
    for (let index = col; index >= 0; index--) {
      const code = cardCode(game.state.piles[id].cards[index]!);
      game = played(game, {
        type: "move",
        from: id,
        index,
        to: foundationFor(code),
      });
    }
  });
  return game;
}

describe("undo after a win", () => {
  it("reopens the game", () => {
    const won = wonGame();
    expect(status(won.state)).toBe("won");
    const undone = undo(won);
    expect(status(undone.state)).toBe("playing");
    expect(undone.state.piles.FS.cards).toHaveLength(12);
    expect(undone.moves).toHaveLength(won.moves.length - 1);
    expect(played(undone, won.moves[won.moves.length - 1]!)).toEqual(won);
  });
});

describe("undo properties", () => {
  /** The games reached by playing each pick's choice of the legal moves. */
  function gamesFrom(start: Game, picks: readonly number[]): Game[] {
    const games = [start];
    let game = start;
    for (const pick of picks) {
      const moves = legalMoves(game.state);
      const move = moves[pick % moves.length];
      if (move === undefined) break;
      game = played(game, move);
      games.push(game);
    }
    return games;
  }

  it("undo exactly reverses play", async () => {
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (deal, r, picks) => {
        const games = gamesFrom(createGame({ deal, rules: r }), picks);
        for (let i = 1; i < games.length; i++) {
          expect(undo(games[i]!), `${deal} after ${String(i)} moves`).toEqual(
            games[i - 1],
          );
        }
      }),
    );
  });

  it("undoes all the way back to the deal, keeping 52 distinct cards", async () => {
    const deck = fullDeck().map(cardCode).sort();
    await fc.assert(
      fc.property(anyDealCode, anyRules, anyPicks, (deal, r, picks) => {
        const start = createGame({ deal, rules: r });
        let game = gamesFrom(start, picks).pop()!;
        while (canUndo(game)) {
          game = undo(game);
          const cards = Object.values(game.state.piles).flatMap((p) => p.cards);
          expect(cards.map(cardCode).sort(), deal).toEqual(deck);
        }
        expect(game, deal).toEqual(start);
      }),
    );
  });
});
