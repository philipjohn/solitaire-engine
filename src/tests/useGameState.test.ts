
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGameState } from '../hooks/useGameState';
import { Move } from '../types/Move';
import { CardPosition } from '../types/CardPosition';
import { Card } from '../types/Card';
import { Locations, Ranks, Suits } from '../types/enums';

// Mock the engine modules to avoid heavy computation in tests
vi.mock('../engine', () => ({
  GameStateFactory: {
    createNewGame: vi.fn(() => ({
      stock: { cards: [{ rank: 'ACE', suit: 'HEARTS' }] },
      draw: { cards: [] },
      tableau: Array(7).fill({ cards: [] }),
      foundations: {
        [Locations.FOUNDATION_HEARTS]: { cards: [] },
        [Locations.FOUNDATION_DIAMONDS]: { cards: [] },
        [Locations.FOUNDATION_CLUBS]: { cards: [] },
        [Locations.FOUNDATION_SPADES]: { cards: [] }
      }
    }))
  },
  SolitaireController: {
    applyMove: vi.fn((state, move) => {
      // Create a more realistic mock that actually simulates state changes
      const newState = { 
        ...state, 
        modified: true,
        // Simulate some state change based on the move
        moveApplied: `${move.from.location}->${move.to.location}`
      };
      return newState;
    }),
    cloneState: vi.fn((state) => ({ ...state })),
    evaluateHeuristic: vi.fn(() => 10), // Mock heuristic function
    hashState: vi.fn((state) => 'mock-hash-' + Math.random()) // Mock hash function
  },
  AStarSearch: {
    aStarSearch: vi.fn(() => null),
    aStarSearchOptimized: vi.fn(() => Promise.resolve(null)),
    countWinningRoutesOptimized: vi.fn(() => 0)
  }
}));

describe('useGameState', () => {
  it('should initialize with a new game state', () => {
    const { result } = renderHook(() => useGameState());
    
    expect(result.current.gameState).toBeDefined();
    expect(result.current.moveHistory).toEqual([]);
    expect(result.current.solution).toBeNull();
    expect(result.current.isSearching).toBe(false);
  });

  it('should create new game', () => {
    const { result } = renderHook(() => useGameState());
    
    act(() => {
      result.current.newGame();
    });
    
    expect(result.current.moveHistory).toEqual([]);
    expect(result.current.solution).toBeNull();
  });

  it('should restart game', () => {
    const { result } = renderHook(() => useGameState());
    
    act(() => {
      result.current.restart();
    });
    
    expect(result.current.moveHistory).toEqual([]);
    expect(result.current.solution).toBeNull();
  });

  it('should apply moves with history for regular moves', () => {
    const { result } = renderHook(() => useGameState());
    
    // Wait for initial state to be set
    act(() => {
      // Trigger any initial setup if needed
    });
    
    const move = new Move(
      new CardPosition(Locations.STOCK, 0),
      new CardPosition(Locations.TABLEAU, 0, 0), // Changed to TABLEAU to ensure it's not a cycling move
      [new Card(Ranks.ACE, Suits.HEARTS)]
    );
    
    act(() => {
      result.current.applyMoveWithHistory(move);
    });
    
    expect(result.current.moveHistory).toHaveLength(1);
    expect(result.current.moveHistory[0]).toBe(move);
  });

  it('should not add cycling moves to history', () => {
    const { result } = renderHook(() => useGameState());
    
    const cyclingMove = new Move(
      new CardPosition(Locations.DRAW, 0),
      new CardPosition(Locations.STOCK, 0),
      [new Card(Ranks.ACE, Suits.HEARTS)]
    );
    
    act(() => {
      result.current.applyMoveWithHistory(cyclingMove);
    });
    
    // Cycling moves should not be added to history
    expect(result.current.moveHistory).toHaveLength(0);
  });

  it('should undo moves correctly', () => {
    const { result } = renderHook(() => useGameState());
    
    const move1 = new Move(
      new CardPosition(Locations.STOCK, 0),
      new CardPosition(Locations.TABLEAU, 0, 0), // Changed to TABLEAU
      [new Card(Ranks.ACE, Suits.HEARTS)]
    );
    
    const move2 = new Move(
      new CardPosition(Locations.TABLEAU, 0, 0), // Changed from DRAW
      new CardPosition(Locations.TABLEAU, 0, 1), // Changed target
      [new Card(Ranks.ACE, Suits.HEARTS)]
    );
    
    act(() => {
      result.current.applyMoveWithHistory(move1);
      result.current.applyMoveWithHistory(move2);
    });
    
    expect(result.current.moveHistory).toHaveLength(2);
    
    act(() => {
      result.current.undo();
    });
    
    expect(result.current.moveHistory).toHaveLength(1);
    expect(result.current.moveHistory[0]).toBe(move1);
  });

  it('should handle undo with no moves', () => {
    const { result } = renderHook(() => useGameState());
    
    act(() => {
      result.current.undo();
    });
    
    // Should not crash and history should remain empty
    expect(result.current.moveHistory).toHaveLength(0);
  });
});
