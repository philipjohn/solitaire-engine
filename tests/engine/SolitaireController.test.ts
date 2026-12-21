import { describe, it, expect } from "vitest";
import { SolitaireController } from "@/engine/legacy/SolitaireController";
import { GameStateFactory } from "@/engine/legacy/GameStateFactory";
import { Card } from "@/engine/legacy/types/Card";
import { CardPile } from "@/engine/legacy/types/CardPile";
import { CardPosition } from "@/engine/legacy/types/CardPosition";
import { Move } from "@/engine/legacy/types/Move";
import { Locations, Ranks, Suits } from "@/engine/legacy/types/enums";

describe("SolitaireController", () => {
  describe("getMovableCards", () => {
    it("should find movable cards in draw pile", () => {
      const gameState = GameStateFactory.createNewGame();
      const drawCard = new Card(
        Ranks.ACE,
        Suits.HEARTS,
        Locations.DRAW,
        0,
        true,
      );
      gameState.draw.cards = [drawCard];

      const movableCards = SolitaireController.getMovableCards(gameState);
      expect(movableCards.some((cards) => cards.includes(drawCard))).toBe(true);
    });

    it("should find movable sequences in tableau", () => {
      const gameState = GameStateFactory.createNewGame();
      // Clear first column and add a valid sequence
      const redKing = new Card(
        Ranks.KING,
        Suits.HEARTS,
        Locations.TABLEAU,
        0,
        true,
      );
      const blackQueen = new Card(
        Ranks.QUEEN,
        Suits.SPADES,
        Locations.TABLEAU,
        1,
        true,
      );
      gameState.tableau[0].cards = [redKing, blackQueen];

      const movableCards = SolitaireController.getMovableCards(gameState);

      // Should find both single Queen and the King-Queen sequence
      expect(
        movableCards.some(
          (cards) => cards.length === 1 && cards[0] === blackQueen,
        ),
      ).toBe(true);
      expect(
        movableCards.some(
          (cards) => cards.length === 2 && cards[0] === redKing,
        ),
      ).toBe(true);
    });
  });

  describe("getLegalMoves", () => {
    it("should generate stock to draw move", () => {
      const gameState = GameStateFactory.createNewGame();
      const moves = SolitaireController.getLegalMoves(gameState);

      // Should have a move from stock to draw
      const stockMove = moves.find(
        (move) =>
          move.from.location === Locations.STOCK &&
          move.to.location === Locations.DRAW,
      );
      expect(stockMove).toBeDefined();
    });

    it("should generate moves to foundations", () => {
      const gameState = GameStateFactory.createNewGame();
      // Add an Ace to draw pile
      const ace = new Card(Ranks.ACE, Suits.HEARTS, Locations.DRAW, 0, true);
      gameState.draw.cards = [ace];

      const moves = SolitaireController.getLegalMoves(gameState);

      // Should have a move to foundation
      const foundationMove = moves.find(
        (move) => move.to.location === Locations.FOUNDATION_HEARTS,
      );
      expect(foundationMove).toBeDefined();
    });
  });

  describe("applyMove", () => {
    it("should apply stock to draw move correctly", () => {
      const gameState = GameStateFactory.createNewGame();
      const topStockCard = gameState.stock.getTopCard()!;

      const move = new Move(
        new CardPosition(Locations.STOCK, gameState.stock.cards.length - 1),
        new CardPosition(Locations.DRAW, 0),
        [topStockCard],
      );

      const newState = SolitaireController.applyMove(gameState, move);

      expect(newState.stock.cards).toHaveLength(
        gameState.stock.cards.length - 1,
      );
      expect(newState.draw.cards).toHaveLength(1);
      expect(newState.draw.cards[0].faceUp).toBe(true);
    });

    it("should flip exposed cards in tableau", () => {
      const gameState = GameStateFactory.createNewGame();
      // Set up a tableau column with face-down cards
      const faceDownCard = new Card(
        Ranks.KING,
        Suits.HEARTS,
        Locations.TABLEAU,
        0,
        false,
      );
      const faceUpCard = new Card(
        Ranks.QUEEN,
        Suits.SPADES,
        Locations.TABLEAU,
        1,
        true,
      );
      gameState.tableau[0].cards = [faceDownCard, faceUpCard];

      // Move the face-up card away
      const move = new Move(
        new CardPosition(Locations.TABLEAU, 1, 0),
        new CardPosition(Locations.TABLEAU, 0, 1),
        [faceUpCard],
      );

      const newState = SolitaireController.applyMove(gameState, move);

      // The previously face-down card should now be face-up
      expect(newState.tableau[0].cards[0].faceUp).toBe(true);
    });
  });

  describe("hashState", () => {
    it("should generate consistent hash for same state", () => {
      const gameState = GameStateFactory.createNewGame();
      const hash1 = SolitaireController.hashState(gameState);
      const hash2 = SolitaireController.hashState(gameState);

      expect(hash1).toBe(hash2);
    });

    it("should generate different hash for different states", () => {
      const gameState1 = GameStateFactory.createNewGame();
      const gameState2 = GameStateFactory.createNewGame();

      // Modify one state
      gameState2.stock.cards.pop();

      const hash1 = SolitaireController.hashState(gameState1);
      const hash2 = SolitaireController.hashState(gameState2);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe("isWinState", () => {
    it("should return false for initial state", () => {
      const gameState = GameStateFactory.createNewGame();
      expect(SolitaireController.isWinState(gameState)).toBe(false);
    });

    it("should return true when all cards in foundations", () => {
      const gameState = GameStateFactory.createNewGame();

      // Move all cards to foundations (simplified test)
      const allCards = [
        ...gameState.stock.cards,
        ...gameState.tableau.flatMap((pile) => pile.cards),
      ];

      // Clear other piles
      gameState.stock.cards = [];
      gameState.tableau.forEach((pile) => (pile.cards = []));

      // Add all cards to foundations (distribute evenly)
      const foundations = Object.values(gameState.foundations);
      allCards.forEach((card, index) => {
        foundations[index % 4].cards.push(card);
      });

      expect(SolitaireController.isWinState(gameState)).toBe(true);
    });
  });

  describe("evaluateHeuristic", () => {
    it("should return positive score for cards in foundations", () => {
      const gameState = GameStateFactory.createNewGame();
      const emptyScore = SolitaireController.evaluateHeuristic(gameState);

      // Add a card to foundation
      const ace = new Card(Ranks.ACE, Suits.HEARTS);
      gameState.foundations[Locations.FOUNDATION_HEARTS].cards.push(ace);

      const scoreWithFoundation =
        SolitaireController.evaluateHeuristic(gameState);
      expect(scoreWithFoundation).toBeGreaterThan(emptyScore);
    });
  });

  describe("cloneState", () => {
    it("should create deep copy of game state", () => {
      const gameState = GameStateFactory.createNewGame();
      const cloned = SolitaireController.cloneState(gameState);

      expect(cloned).not.toBe(gameState);
      expect(cloned.stock).not.toBe(gameState.stock);
      expect(cloned.tableau[0]).not.toBe(gameState.tableau[0]);

      // Modifying cloned state should not affect original
      cloned.stock.cards.pop();
      expect(cloned.stock.cards.length).not.toBe(gameState.stock.cards.length);
    });
  });
});
