
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGameState } from '../hooks/useGameState';
import { SolitaireController } from '../engine/SolitaireController';
import { Locations } from '../types/enums';

// Don't mock the engine modules for this integration test
describe('useGameState Integration', () => {
  it('should undo only the last move without affecting other cards', async () => {
    const { result } = renderHook(() => useGameState());
    
    // Wait for initial state to settle
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const initialState = result.current.gameState;
    const initialStockCount = initialState.stock.cards.length;
    const initialDrawCount = initialState.draw.cards.length;
    
    // Apply first move (stock to draw)
    const firstMove = SolitaireController.getLegalMoves(initialState)
      .find(move => move.from.location === Locations.STOCK && move.to.location === Locations.DRAW);
    
    if (firstMove) {
      act(() => {
        result.current.applyMoveWithHistory(firstMove);
      });
      
      const stateAfterFirstMove = result.current.gameState;
      expect(stateAfterFirstMove.stock.cards.length).toBe(initialStockCount - firstMove.cards.length);
      expect(stateAfterFirstMove.draw.cards.length).toBe(initialDrawCount + firstMove.cards.length);
      expect(result.current.moveHistory.length).toBe(1);
      
      // Apply second move if possible
      const secondMove = SolitaireController.getLegalMoves(stateAfterFirstMove)[0];
      
      if (secondMove && secondMove.from.location !== Locations.STOCK) {
        act(() => {
          result.current.applyMoveWithHistory(secondMove);
        });
        
        expect(result.current.moveHistory.length).toBe(2);
        
        // Now undo - should only undo the second move
        act(() => {
          result.current.undo();
        });
        
        const stateAfterUndo = result.current.gameState;
        expect(result.current.moveHistory.length).toBe(1);
        
        // Should be back to state after first move only
        expect(stateAfterUndo.stock.cards.length).toBe(stateAfterFirstMove.stock.cards.length);
        expect(stateAfterUndo.draw.cards.length).toBe(stateAfterFirstMove.draw.cards.length);
        
        // All tableau piles should match first move state
        stateAfterUndo.tableau.forEach((pile, index) => {
          expect(pile.cards.length).toBe(stateAfterFirstMove.tableau[index].cards.length);
        });
      }
    }
  });

  it('should not add cycling moves to history', async () => {
    const { result } = renderHook(() => useGameState());
    
    // Wait for initial state to settle
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Manually set up state for cycling
    act(() => {
      const currentState = result.current.gameState;
      currentState.stock.cards = [];
      currentState.draw.cards = [currentState.draw.cards[0] || currentState.stock.cards[0]];
    });
    
    const initialHistoryLength = result.current.moveHistory.length;
    
    // Find cycling move
    const cyclingMove = SolitaireController.getLegalMoves(result.current.gameState)
      .find(move => move.from.location === Locations.DRAW && move.to.location === Locations.STOCK);
    
    if (cyclingMove) {
      act(() => {
        result.current.applyMoveWithHistory(cyclingMove);
      });
      
      // History should not have increased for cycling move
      expect(result.current.moveHistory.length).toBe(initialHistoryLength);
    }
  });

  it('should handle empty history undo gracefully', () => {
    const { result } = renderHook(() => useGameState());
    
    expect(result.current.moveHistory.length).toBe(0);
    
    // Should not crash when undoing with empty history
    act(() => {
      result.current.undo();
    });
    
    expect(result.current.moveHistory.length).toBe(0);
  });
});
