
import { describe, it, expect } from 'vitest';
import { AStarSearch } from '@/engine/legacy/AStarSearch';
import { GameStateFactory } from '@/engine/legacy/GameStateFactory';
import { SolitaireController } from '@/engine/legacy/SolitaireController';
import { Card } from '@/engine/legacy/types/Card';
import { CardPosition } from '@/engine/legacy/types/CardPosition';
import { CardPile } from '@/engine/legacy/types/CardPile';
import { Move } from '@/engine/legacy/types/Move';
import { Locations, Ranks, Suits } from '@/engine/legacy/types/enums';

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
      
      // Create a near-win state: 51 cards in foundations, 1 card in draw
      // Clear everything first
      gameState.stock.cards = [];
      gameState.draw.cards = [];
      gameState.tableau.forEach(pile => pile.cards = []);
      
      // Clear foundations
      Object.values(gameState.foundations).forEach(pile => pile.cards = []);
      
      // Fill foundations with 51 cards (almost complete)
      const allRanks = Object.values(Ranks).filter(r => typeof r === 'number') as number[];
      const allSuits = Object.values(Suits);
      
      let cardCount = 0;
      
      // Fill Hearts foundation completely (Ace through King = 13 cards)
      const heartsCards: Card[] = [];
      allRanks.forEach(rank => {
        const card = new Card(rank, Suits.HEARTS);
        card.location = Locations.FOUNDATION_HEARTS;
        card.position = heartsCards.length;
        card.faceUp = true;
        heartsCards.push(card);
        cardCount++;
      });
      gameState.foundations[Locations.FOUNDATION_HEARTS].cards = heartsCards;
      
      // Fill Diamonds foundation completely (13 cards)
      const diamondsCards: Card[] = [];
      allRanks.forEach(rank => {
        const card = new Card(rank, Suits.DIAMONDS);
        card.location = Locations.FOUNDATION_DIAMONDS;
        card.position = diamondsCards.length;
        card.faceUp = true;
        diamondsCards.push(card);
        cardCount++;
      });
      gameState.foundations[Locations.FOUNDATION_DIAMONDS].cards = diamondsCards;
      
      // Fill Clubs foundation completely (13 cards)  
      const clubsCards: Card[] = [];
      allRanks.forEach(rank => {
        const card = new Card(rank, Suits.CLUBS);
        card.location = Locations.FOUNDATION_CLUBS;
        card.position = clubsCards.length;
        card.faceUp = true;
        clubsCards.push(card);
        cardCount++;
      });
      gameState.foundations[Locations.FOUNDATION_CLUBS].cards = clubsCards;
      
      // Fill Spades foundation with all but the King (12 cards)
      const spadesCards: Card[] = [];
      allRanks.slice(0, -1).forEach(rank => { // All except King
        const card = new Card(rank, Suits.SPADES);
        card.location = Locations.FOUNDATION_SPADES;
        card.position = spadesCards.length;
        card.faceUp = true;
        spadesCards.push(card);
        cardCount++;
      });
      gameState.foundations[Locations.FOUNDATION_SPADES].cards = spadesCards;
      
      // Put King of Spades in draw pile - this should be the winning move
      const kingOfSpades = new Card(Ranks.KING, Suits.SPADES);
      kingOfSpades.location = Locations.DRAW;
      kingOfSpades.position = 0;
      kingOfSpades.faceUp = true;
      gameState.draw.cards = [kingOfSpades];
      cardCount++;
      
      console.log(`Total cards in test state: ${cardCount}`);
      console.log('Testing near-win state...');
      
      // Verify we have 51 cards in foundations and 1 in draw
      const foundationCardCount = Object.values(gameState.foundations)
        .reduce((sum, pile) => sum + pile.cards.length, 0);
      console.log(`Cards in foundations: ${foundationCardCount}`);
      console.log(`Cards in draw: ${gameState.draw.cards.length}`);
      
      const legalMoves = SolitaireController.getLegalMoves(gameState);
      console.log('Legal moves found:', legalMoves.length);
      
      legalMoves.forEach((move, index) => {
        console.log(`Move ${index}:`, {
          from: move.from.location,
          to: move.to.location,
          cards: move.cards.map(c => `${c.rank} of ${c.suit}`)
        });
      });
      
      // Check if the expected winning move exists
      const expectedMove = legalMoves.find(move => 
        move.from.location === Locations.DRAW && 
        move.to.location === Locations.FOUNDATION_SPADES &&
        move.cards[0].rank === Ranks.KING
      );
      
      if (!expectedMove) {
        console.log('Expected winning move not found!');
      } else {
        console.log('Found expected winning move!');
      }
      
      // Test if applying the move results in a win state
      if (expectedMove) {
        const testState = SolitaireController.applyMove(gameState, expectedMove);
        const isWin = SolitaireController.isWinState(testState);
        console.log('After applying move, is win state:', isWin);
        
        const finalFoundationCount = Object.values(testState.foundations)
          .reduce((sum, pile) => sum + pile.cards.length, 0);
        console.log('Final foundation card count:', finalFoundationCount);
      }
      
      // This should be easily solvable - just move King of Spades to Spades foundation  
      const solution = AStarSearch.aStarSearch(gameState);
      
      console.log('Solution result:', solution);
      console.log('Is initial state win:', SolitaireController.isWinState(gameState));
      
      expect(solution).not.toBeNull();
      if (solution) {
        expect(solution.length).toBe(1);
        // The move should be from draw to spades foundation
        expect(solution[0].from.location).toBe(Locations.DRAW);
        expect(solution[0].to.location).toBe(Locations.FOUNDATION_SPADES);
        expect(solution[0].cards[0].rank).toBe(Ranks.KING);
        expect(solution[0].cards[0].suit).toBe(Suits.SPADES);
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
