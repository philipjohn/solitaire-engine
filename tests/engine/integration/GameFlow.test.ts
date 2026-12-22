import { describe, it, expect } from "vitest";
import { GameStateFactory } from "@/engine/legacy/GameStateFactory";
import { SolitaireController } from "@/engine/legacy/SolitaireController";
import { Card } from "@/engine/legacy/types/Card";
import { Locations, Ranks, Suits } from "@/engine/legacy/types/enums";

describe("Game Flow Integration", () => {
  it("should handle complete game flow from start to moves", () => {
    // Create new game
    const gameState = GameStateFactory.createNewGame();

    // Verify initial state
    expect(gameState.stock.cards.length).toBeGreaterThan(0);
    expect(gameState.draw.cards.length).toBe(0);
    expect(gameState.tableau.length).toBe(7);

    // Get initial legal moves
    const initialMoves = SolitaireController.getLegalMoves(gameState);
    expect(initialMoves.length).toBeGreaterThan(0);

    // Apply first move (should be stock to draw)
    const stockMove = initialMoves.find(
      (move) =>
        move.from.location === Locations.STOCK &&
        move.to.location === Locations.DRAW,
    );

    if (stockMove) {
      const newState = SolitaireController.applyMove(gameState, stockMove);

      // Verify move was applied correctly
      expect(newState.stock.cards.length).toBe(
        gameState.stock.cards.length - 1,
      );
      expect(newState.draw.cards.length).toBe(1);
      expect(newState.draw.cards[0]!.faceUp).toBe(true);

      // Verify we can get new moves from the updated state
      const newMoves = SolitaireController.getLegalMoves(newState);
      expect(Array.isArray(newMoves)).toBe(true);
    }
  });

  it("should handle foundation building sequence", () => {
    const gameState = GameStateFactory.createNewGame();

    // Clear draw pile and add an Ace
    gameState.draw.cards = [
      new Card(Ranks.ACE, Suits.HEARTS, Locations.DRAW, 0, true),
    ];

    // Should be able to move Ace to foundation
    const moves = SolitaireController.getLegalMoves(gameState);
    const aceMove = moves.find(
      (move) =>
        move.to.location === Locations.FOUNDATION_HEARTS &&
        move.cards[0]!.rank === Ranks.ACE,
    );

    expect(aceMove).toBeDefined();

    if (aceMove) {
      const newState = SolitaireController.applyMove(gameState, aceMove);
      expect(
        newState.foundations[Locations.FOUNDATION_HEARTS].cards.length,
      ).toBe(1);
      expect(
        newState.foundations[Locations.FOUNDATION_HEARTS].cards[0]!.rank,
      ).toBe(Ranks.ACE);
    }
  });

  it("should handle tableau building sequence", () => {
    const gameState = GameStateFactory.createNewGame();

    // Set up a scenario: King on empty tableau spot
    gameState.tableau[0]!.cards = []; // Empty first column
    gameState.draw.cards = [
      new Card(Ranks.KING, Suits.HEARTS, Locations.DRAW, 0, true),
    ];

    const moves = SolitaireController.getLegalMoves(gameState);
    const kingMove = moves.find(
      (move) =>
        move.to.location === Locations.TABLEAU &&
        move.to.column === 0 &&
        move.cards[0]!.rank === Ranks.KING,
    );

    expect(kingMove).toBeDefined();

    if (kingMove) {
      const newState = SolitaireController.applyMove(gameState, kingMove);
      expect(newState.tableau[0]!.cards.length).toBe(1);
      expect(newState.tableau[0]!.cards[0]!.rank).toBe(Ranks.KING);
    }
  });
});
