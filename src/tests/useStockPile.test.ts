
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useStockPile } from '../hooks/useStockPile';
import { GameStateFactory } from '../engine/GameStateFactory';
import { Card } from '../types/Card';
import { Locations, Ranks, Suits } from '../types/enums';

describe('useStockPile', () => {
  describe('handleStockClick', () => {
    it('should draw cards from stock when stock has cards', () => {
      const gameState = GameStateFactory.createNewGame();
      const mockApplyMove = vi.fn();
      
      const { result } = renderHook(() => useStockPile(gameState, mockApplyMove));
      
      act(() => {
        result.current.handleStockClick();
      });
      
      // Should call applyMoveWithHistory with a stock-to-draw move
      expect(mockApplyMove).toHaveBeenCalledTimes(1);
      const move = mockApplyMove.mock.calls[0][0];
      expect(move.from.location).toBe(Locations.STOCK);
      expect(move.to.location).toBe(Locations.DRAW);
    });

    it('should cycle draw cards back to stock when stock is empty', () => {
      const gameState = GameStateFactory.createNewGame();
      
      // Empty stock and add cards to draw
      gameState.stock.cards = [];
      gameState.draw.cards = [
        new Card(Ranks.ACE, Suits.HEARTS, Locations.DRAW, 0, true),
        new Card(Ranks.TWO, Suits.HEARTS, Locations.DRAW, 1, true)
      ];
      
      const mockApplyMove = vi.fn();
      
      const { result } = renderHook(() => useStockPile(gameState, mockApplyMove));
      
      act(() => {
        result.current.handleStockClick();
      });
      
      // Should call applyMoveWithHistory with a draw-to-stock cycling move
      expect(mockApplyMove).toHaveBeenCalledTimes(1);
      const move = mockApplyMove.mock.calls[0][0];
      expect(move.from.location).toBe(Locations.DRAW);
      expect(move.to.location).toBe(Locations.STOCK);
      expect(move.cards.length).toBe(2);
    });

    it('should do nothing when both stock and draw are empty', () => {
      const gameState = GameStateFactory.createNewGame();
      
      // Empty both stock and draw
      gameState.stock.cards = [];
      gameState.draw.cards = [];
      
      const mockApplyMove = vi.fn();
      
      const { result } = renderHook(() => useStockPile(gameState, mockApplyMove));
      
      act(() => {
        result.current.handleStockClick();
      });
      
      // Should not call applyMoveWithHistory
      expect(mockApplyMove).not.toHaveBeenCalled();
    });
  });
});
