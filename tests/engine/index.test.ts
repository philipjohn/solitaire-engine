import { describe, expect, it } from "vitest";
import * as engine from "@/engine";

describe("the engine entry", () => {
  it("exports the public API and nothing else", () => {
    expect(Object.keys(engine).sort()).toEqual(
      [
        // Games
        "createGame",
        "play",
        "undo",
        "canUndo",
        // The reducer and its queries
        "apply",
        "legalMoves",
        "status",
        "isWon",
        "safeAutoMoves",
        // Rules, cards, piles, deal codes and seeds
        "rules",
        "cardCode",
        "parseCardCode",
        "colour",
        "suitColour",
        "SUITS",
        "RANKS",
        "PILE_IDS",
        "TABLEAU_IDS",
        "FOUNDATION_IDS",
        "FOUNDATION_SUIT",
        "isPileId",
        "isTableauId",
        "isFoundationId",
        "parseDealCode",
        "dealCodeFromSeed",
        // Saves
        "save",
        "load",
        "SAVE_VERSION",
        // The solver
        "checkSolvable",
        "createSolver",
        "hint",
        "createHinter",
        "winnableDeal",
        "createWinnableDealSearch",
      ].sort(),
    );
  });
});
