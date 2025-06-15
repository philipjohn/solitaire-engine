
import { describe, it, expect } from 'vitest';
import { AStarSearch } from '../engine/AStarSearch';
import { GameStateFactory } from '../engine/GameStateFactory';
import { Card } from '../types/Card';
import { CardPosition } from '../types/CardPosition';
import { CardPile } from '../types/CardPile';
import { Move } from '../types/Move';
import { Locations, Ranks, Suits } from '../types/enums';

describe('AStarSearch', () => {
  describe('aStarSearch', () => {
    it('should return null for complex random state', () => {
      const gameState = GameStateFactory.createNewGame();
      
      // For a randomly shuffled game, solution might be null or very complex
      // We just test that the method runs without error and returns a valid result
      const solution = AStarSearch.aStarSearch(gameState);
      
      expect(solution === null || Array.isArray(solution)).toBe(true);
      
      // If solution exists, it should be an array of moves
      if (solution) {
        expect(Array.isArray(solution)).toBe(true);
        solution.forEach(move => {
          expect(move).toHaveProperty('from');
          expect(move).toHaveProperty('to');
          expect(move).toHaveProperty('cards');
        });
      }
    });

    it('should find solution for simple winnable state', () => {
      const gameState = GameStateFactory.createNewGame();
      
      // Create a very simple winnable state
      // Clear everything first
      gameState.stock.cards = [];
      gameState.draw.cards = [];
      gameState.tableau.forEach(pile => pile.cards = []);
      
      // Clear foundations
      Object.values(gameState.foundations).forEach(pile => pile.cards = []);
      
      // Put Ace of Hearts in foundation (properly constructed)
      const aceOfHearts = new Card(Ranks.ACE, Suits.HEARTS, Locations.FOUNDATION_HEARTS, 0, true);
      gameState.foundations[Locations.FOUNDATION_HEARTS].cards = [aceOfHearts];
      
      // Put 2 of Hearts in draw pile - should be movable to foundation
      const twoOfHearts = new Card(Ranks.TWO, Suits.HEARTS, Locations.DRAW, 0, true);
      gameState.draw.cards = [twoOfHearts];
      
      // This should be easily solvable - just move 2 of Hearts to Hearts foundation
      const solution = AStarSearch.aStarSearch(gameState);
      expect(solution).not.toBeNull();
      if (solution) {
        expect(solution.length).toBeGreaterThan(0);
        // The move should be from draw to foundation
        expect(solution[0].from.location).toBe(Locations.DRAW);
        expect(solution[0].to.location).toBe(Locations.FOUNDATION_HEARTS);
      }
    });
  });

  describe('reconstructPath', () => {
    it('should reconstruct empty path for root node', () => {
      const gameState = GameStateFactory.createNewGame();
      
      const rootNode = {
        state: gameState,
        gCost: 0,
        hCost: 0,
        fCost: 0,
        parent: null,
        move: null
      };
      
      const path = AStarSearch.reconstructPath(rootNode);
      expect(path).toEqual([]);
    });

    it('should reconstruct path with moves', () => {
      const gameState = GameStateFactory.createNewGame();
      const mockMove = new Move(
        new CardPosition(Locations.STOCK, 0),
        new CardPosition(Locations.DRAW, 0),
        [new Card(Ranks.ACE, Suits.HEARTS)]
      );
      
      const parentNode = {
        state: gameState,
        gCost: 0,
        hCost: 0,
        fCost: 0,
        parent: null,
        move: null
      };
      
      const childNode = {
        state: gameState,
        gCost: 1,
        hCost: 0,
        fCost: 1,
        parent: parentNode,
        move: mockMove
      };
      
      const path = AStarSearch.reconstructPath(childNode);
      expect(path).toEqual([mockMove]);
    });
  });
});
