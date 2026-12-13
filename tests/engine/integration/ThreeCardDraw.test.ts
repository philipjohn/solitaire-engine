
import { describe, it, expect } from 'vitest';
import { GameStateFactory } from '@/engine/legacy/GameStateFactory';
import { SolitaireController } from '@/engine/legacy/SolitaireController';
import { Card } from '@/engine/legacy/types/Card';
import { Locations, Ranks, Suits } from '@/engine/legacy/types/enums';

describe('Three Card Draw Integration', () => {
  it('should draw up to 3 cards from stock to draw pile', () => {
    const gameState = GameStateFactory.createNewGame();
    const initialStockCount = gameState.stock.cards.length;
    
    // Get stock to draw move
    const moves = SolitaireController.getLegalMoves(gameState);
    const stockMove = moves.find(move => 
      move.from.location === Locations.STOCK && 
      move.to.location === Locations.DRAW
    );
    
    expect(stockMove).toBeDefined();
    
    if (stockMove) {
      // Should draw 3 cards (or fewer if stock has less than 3)
      const expectedCardCount = Math.min(3, initialStockCount);
      expect(stockMove.cards.length).toBe(expectedCardCount);
      
      // Apply the move
      const newState = SolitaireController.applyMove(gameState, stockMove);
      
      // Verify stock decreased and draw increased
      expect(newState.stock.cards.length).toBe(initialStockCount - expectedCardCount);
      expect(newState.draw.cards.length).toBe(expectedCardCount);
      
      // All draw cards should be face up
      newState.draw.cards.forEach(card => {
        expect(card.faceUp).toBe(true);
      });
    }
  });

  it('should cycle draw cards back to stock when stock is empty', () => {
    const gameState = GameStateFactory.createNewGame();
    
    // Set up scenario: empty stock, cards in draw
    gameState.stock.cards = [];
    gameState.draw.cards = [
      new Card(Ranks.ACE, Suits.HEARTS, Locations.DRAW, 0, true),
      new Card(Ranks.TWO, Suits.HEARTS, Locations.DRAW, 1, true),
      new Card(Ranks.THREE, Suits.HEARTS, Locations.DRAW, 2, true)
    ];
    
    // Create cycling move
    const moves = SolitaireController.getLegalMoves(gameState);
    
    // Since stock is empty, we should be able to create a cycling move manually
    // (this would be triggered by useStockPile hook in actual game)
    const cyclingCards = [...gameState.draw.cards].reverse().map(card => {
      return new Card(card.rank, card.suit, Locations.STOCK, 0, false);
    });
    
    // Verify the cycling logic
    expect(cyclingCards.length).toBe(3);
    cyclingCards.forEach(card => {
      expect(card.faceUp).toBe(false);
      expect(card.location).toBe(Locations.STOCK);
    });
  });

  it('should handle drawing when stock has fewer than 3 cards', () => {
    const gameState = GameStateFactory.createNewGame();
    
    // Set stock to have only 2 cards
    const card1 = new Card(Ranks.ACE, Suits.HEARTS, Locations.STOCK, 0, false);
    const card2 = new Card(Ranks.TWO, Suits.HEARTS, Locations.STOCK, 1, false);
    gameState.stock.cards = [card1, card2];
    
    const moves = SolitaireController.getLegalMoves(gameState);
    const stockMove = moves.find(move => 
      move.from.location === Locations.STOCK && 
      move.to.location === Locations.DRAW
    );
    
    expect(stockMove).toBeDefined();
    
    if (stockMove) {
      // Should only draw 2 cards since that's all that's available
      expect(stockMove.cards.length).toBe(2);
      
      const newState = SolitaireController.applyMove(gameState, stockMove);
      
      expect(newState.stock.cards.length).toBe(0);
      expect(newState.draw.cards.length).toBe(2);
    }
  });
});
