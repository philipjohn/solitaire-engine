import { describe, it, expect } from "vitest";
import { GameStateFactory } from "@/engine/legacy/GameStateFactory";
import { Locations } from "@/engine/legacy/types/enums";

describe("GameStateFactory", () => {
  describe("createNewGame", () => {
    it("should create a valid initial game state", () => {
      const gameState = GameStateFactory.createNewGame();

      // Check tableau structure
      expect(gameState.tableau).toHaveLength(7);

      // Check that each tableau column has correct number of cards
      for (let i = 0; i < 7; i++) {
        expect(gameState.tableau[i]!.cards).toHaveLength(i + 1);
        // Only top card should be face up
        for (let j = 0; j < gameState.tableau[i]!.cards.length; j++) {
          const card = gameState.tableau[i]!.cards[j]!;
          expect(card.faceUp).toBe(j === i);
          expect(card.location).toBe(Locations.TABLEAU);
        }
      }

      // Check foundations are empty
      expect(
        gameState.foundations[Locations.FOUNDATION_HEARTS].cards,
      ).toHaveLength(0);
      expect(
        gameState.foundations[Locations.FOUNDATION_DIAMONDS].cards,
      ).toHaveLength(0);
      expect(
        gameState.foundations[Locations.FOUNDATION_CLUBS].cards,
      ).toHaveLength(0);
      expect(
        gameState.foundations[Locations.FOUNDATION_SPADES].cards,
      ).toHaveLength(0);

      // Check draw pile is empty
      expect(gameState.draw.cards).toHaveLength(0);

      // Check stock has remaining cards
      const totalTableauCards = 1 + 2 + 3 + 4 + 5 + 6 + 7; // 28 cards
      expect(gameState.stock.cards).toHaveLength(52 - totalTableauCards);

      // All stock cards should be face down
      gameState.stock.cards.forEach((card) => {
        expect(card.faceUp).toBe(false);
        expect(card.location).toBe(Locations.STOCK);
      });
    });

    it("should create game with all 52 unique cards", () => {
      const gameState = GameStateFactory.createNewGame();
      const allCards = [
        ...gameState.stock.cards,
        ...gameState.draw.cards,
        ...gameState.tableau.flatMap((pile) => pile.cards),
        ...Object.values(gameState.foundations).flatMap((pile) => pile.cards),
      ];

      expect(allCards).toHaveLength(52);

      // Check uniqueness by creating card identifiers
      const cardStrings = allCards.map(
        (card) => `${String(card.rank)}-${card.suit}`,
      );
      const uniqueCards = new Set(cardStrings);
      expect(uniqueCards.size).toBe(52);
    });

    it("should create consistent game states", () => {
      // Create multiple games and verify they have the same structure
      const game1 = GameStateFactory.createNewGame();
      const game2 = GameStateFactory.createNewGame();

      // Structure should be the same even if card distribution is different
      expect(game1.tableau.length).toBe(game2.tableau.length);
      expect(game1.stock.cards.length).toBe(game2.stock.cards.length);
      expect(Object.keys(game1.foundations).length).toBe(
        Object.keys(game2.foundations).length,
      );
    });
  });
});
