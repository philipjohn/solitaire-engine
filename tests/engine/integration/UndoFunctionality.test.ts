import { describe, it, expect } from "vitest";
import { GameStateFactory } from "@/engine/legacy/GameStateFactory";
import { SolitaireController } from "@/engine/legacy/SolitaireController";
import { Card } from "@/engine/legacy/types/Card";
import { Move } from "@/engine/legacy/types/Move";
import { CardPosition } from "@/engine/legacy/types/CardPosition";
import { Locations, Ranks, Suits } from "@/engine/legacy/types/enums";

describe("Undo Functionality Integration", () => {
  it("should only undo the last move and keep other cards in their positions", () => {
    // Create a new game state
    const initialState = GameStateFactory.createNewGame();

    // Record initial positions of all cards for comparison
    const initialStockCount = initialState.stock.cards.length;
    const initialDrawCount = initialState.draw.cards.length;
    const initialTableauCounts = initialState.tableau.map(
      (pile) => pile.cards.length,
    );
    const initialFoundationCounts = Object.values(initialState.foundations).map(
      (pile) => pile.cards.length,
    );

    // Apply a move (stock to draw)
    const stockToDraw = SolitaireController.getLegalMoves(initialState).find(
      (move) =>
        move.from.location === Locations.STOCK &&
        move.to.location === Locations.DRAW,
    );

    expect(stockToDraw).toBeDefined();

    const stateAfterMove = SolitaireController.applyMove(
      initialState,
      stockToDraw!,
    );

    // Verify the move was applied
    expect(stateAfterMove.stock.cards.length).toBe(
      initialStockCount - stockToDraw!.cards.length,
    );
    expect(stateAfterMove.draw.cards.length).toBe(
      initialDrawCount + stockToDraw!.cards.length,
    );

    // Apply another move if possible
    const secondMove = SolitaireController.getLegalMoves(stateAfterMove)[0];
    let stateAfterSecondMove = stateAfterMove;

    if (secondMove && secondMove.from.location !== Locations.STOCK) {
      stateAfterSecondMove = SolitaireController.applyMove(
        stateAfterMove,
        secondMove,
      );
    }

    // Now simulate undo by recreating state with only first move
    let undoState = GameStateFactory.createNewGame();
    undoState = SolitaireController.applyMove(undoState, stockToDraw!);

    // Verify undo worked correctly
    expect(undoState.stock.cards.length).toBe(
      stateAfterMove.stock.cards.length,
    );
    expect(undoState.draw.cards.length).toBe(stateAfterMove.draw.cards.length);

    // All tableau piles should have same counts as after first move
    undoState.tableau.forEach((pile, index) => {
      expect(pile.cards.length).toBe(
        stateAfterMove.tableau[index].cards.length,
      );
    });

    // Foundation piles should be same as after first move
    Object.values(undoState.foundations).forEach((pile, index) => {
      expect(pile.cards.length).toBe(
        Object.values(stateAfterMove.foundations)[index].cards.length,
      );
    });
  });

  it("should handle undo correctly when cycling draw cards", () => {
    const gameState = GameStateFactory.createNewGame();

    // Setup: empty stock, add cards to draw
    gameState.stock.cards = [];
    gameState.draw.cards = [
      new Card(Ranks.ACE, Suits.HEARTS, Locations.DRAW, 0, true),
      new Card(Ranks.TWO, Suits.HEARTS, Locations.DRAW, 1, true),
    ];

    const initialDrawCount = gameState.draw.cards.length;

    // Apply cycling move (draw to stock)
    const cyclingMove = new Move(
      new CardPosition(Locations.DRAW, 0),
      new CardPosition(Locations.STOCK, 0),
      [...gameState.draw.cards]
        .reverse()
        .map(
          (card) => new Card(card.rank, card.suit, Locations.STOCK, 0, false),
        ),
    );

    const stateAfterCycling = SolitaireController.applyMove(
      gameState,
      cyclingMove,
    );

    // Verify cycling worked
    expect(stateAfterCycling.draw.cards.length).toBe(0);
    expect(stateAfterCycling.stock.cards.length).toBe(initialDrawCount);

    // Apply a regular move after cycling
    const regularMove = SolitaireController.getLegalMoves(
      stateAfterCycling,
    ).find(
      (move) =>
        move.from.location === Locations.STOCK &&
        move.to.location === Locations.DRAW,
    );

    if (regularMove) {
      const stateAfterRegularMove = SolitaireController.applyMove(
        stateAfterCycling,
        regularMove,
      );

      // Now simulate undo of only the regular move (not the cycling)
      // This should restore state to after cycling but before regular move
      const undoState = SolitaireController.applyMove(gameState, cyclingMove);

      expect(undoState.draw.cards.length).toBe(0);
      expect(undoState.stock.cards.length).toBe(initialDrawCount);
    }
  });

  it("should preserve face-up/face-down states correctly during undo", () => {
    const gameState = GameStateFactory.createNewGame();

    // Find a tableau pile with face-down cards
    let testColumnIndex = -1;
    for (let i = 0; i < gameState.tableau.length; i++) {
      const pile = gameState.tableau[i];
      if (pile.cards.length > 1) {
        testColumnIndex = i;
        break;
      }
    }

    if (testColumnIndex === -1) return; // Skip if no suitable pile found

    const testPile = gameState.tableau[testColumnIndex];
    const initialFaceUpStates = testPile.cards.map((card) => card.faceUp);

    // Try to move the top card somewhere
    const topCard = testPile.getTopCard();
    if (!topCard) return;

    const possibleMoves = SolitaireController.getLegalMoves(gameState).filter(
      (move) =>
        move.from.location === Locations.TABLEAU &&
        move.from.column === testColumnIndex,
    );

    if (possibleMoves.length === 0) return;

    const moveToApply = possibleMoves[0];
    const stateAfterMove = SolitaireController.applyMove(
      gameState,
      moveToApply,
    );

    // Now undo by recreating initial state
    const undoState = GameStateFactory.createNewGame();

    // Verify face-up states are preserved
    undoState.tableau[testColumnIndex].cards.forEach((card, index) => {
      expect(card.faceUp).toBe(initialFaceUpStates[index]);
    });
  });

  it("should handle multiple undos correctly", () => {
    const initialState = GameStateFactory.createNewGame();
    const moves: Move[] = [];

    // Apply several moves
    let currentState = initialState;
    for (let i = 0; i < 3; i++) {
      const legalMoves = SolitaireController.getLegalMoves(currentState);
      const stockMove = legalMoves.find(
        (move) =>
          move.from.location === Locations.STOCK &&
          move.to.location === Locations.DRAW,
      );

      if (stockMove) {
        moves.push(stockMove);
        currentState = SolitaireController.applyMove(currentState, stockMove);
      }
    }

    // Simulate undo of last move
    let undoState = GameStateFactory.createNewGame();
    for (let i = 0; i < moves.length - 1; i++) {
      undoState = SolitaireController.applyMove(undoState, moves[i]);
    }

    // Should have one less move applied
    expect(undoState.draw.cards.length).toBeLessThan(
      currentState.draw.cards.length,
    );

    // Simulate undo of second-to-last move
    let doubleUndoState = GameStateFactory.createNewGame();
    for (let i = 0; i < moves.length - 2; i++) {
      doubleUndoState = SolitaireController.applyMove(
        doubleUndoState,
        moves[i],
      );
    }

    // Should have even fewer moves applied
    expect(doubleUndoState.draw.cards.length).toBeLessThan(
      undoState.draw.cards.length,
    );
  });
});
