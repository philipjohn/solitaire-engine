
import { describe, it, expect } from 'vitest';
import { CardPile } from '@/engine/legacy/types/CardPile';
import { Card } from '@/engine/legacy/types/Card';
import { Locations, Ranks, Suits } from '@/engine/legacy/types/enums';

describe('CardPile', () => {
  describe('constructor', () => {
    it('should create empty pile', () => {
      const pile = new CardPile(Locations.TABLEAU);
      expect(pile.location).toBe(Locations.TABLEAU);
      expect(pile.cards).toEqual([]);
    });

    it('should create pile with cards', () => {
      const cards = [new Card(Ranks.ACE, Suits.HEARTS)];
      const pile = new CardPile(Locations.TABLEAU, cards);
      expect(pile.cards).toEqual(cards);
    });
  });

  describe('getTopCard', () => {
    it('should return null for empty pile', () => {
      const pile = new CardPile(Locations.TABLEAU);
      expect(pile.getTopCard()).toBeNull();
    });

    it('should return top card', () => {
      const card1 = new Card(Ranks.ACE, Suits.HEARTS);
      const card2 = new Card(Ranks.TWO, Suits.HEARTS);
      const pile = new CardPile(Locations.TABLEAU, [card1, card2]);
      expect(pile.getTopCard()).toBe(card2);
    });
  });

  describe('canAccept - Foundation', () => {
    it('should accept Ace on empty foundation', () => {
      const pile = new CardPile(Locations.FOUNDATION_HEARTS);
      const ace = new Card(Ranks.ACE, Suits.HEARTS);
      expect(pile.canAccept(ace)).toBe(true);
    });

    it('should not accept non-Ace on empty foundation', () => {
      const pile = new CardPile(Locations.FOUNDATION_HEARTS);
      const two = new Card(Ranks.TWO, Suits.HEARTS);
      expect(pile.canAccept(two)).toBe(false);
    });

    it('should accept next rank same suit', () => {
      const ace = new Card(Ranks.ACE, Suits.HEARTS);
      const pile = new CardPile(Locations.FOUNDATION_HEARTS, [ace]);
      const two = new Card(Ranks.TWO, Suits.HEARTS);
      expect(pile.canAccept(two)).toBe(true);
    });

    it('should not accept wrong suit', () => {
      const ace = new Card(Ranks.ACE, Suits.HEARTS);
      const pile = new CardPile(Locations.FOUNDATION_HEARTS, [ace]);
      const two = new Card(Ranks.TWO, Suits.SPADES);
      expect(pile.canAccept(two)).toBe(false);
    });
  });

  describe('canAccept - Tableau', () => {
    it('should accept King on empty tableau', () => {
      const pile = new CardPile(Locations.TABLEAU);
      const king = new Card(Ranks.KING, Suits.HEARTS);
      expect(pile.canAccept(king)).toBe(true);
    });

    it('should not accept non-King on empty tableau', () => {
      const pile = new CardPile(Locations.TABLEAU);
      const queen = new Card(Ranks.QUEEN, Suits.HEARTS);
      expect(pile.canAccept(queen)).toBe(false);
    });

    it('should accept alternating color descending rank', () => {
      const redKing = new Card(Ranks.KING, Suits.HEARTS);
      const pile = new CardPile(Locations.TABLEAU, [redKing]);
      const blackQueen = new Card(Ranks.QUEEN, Suits.SPADES);
      expect(pile.canAccept(blackQueen)).toBe(true);
    });

    it('should not accept same color', () => {
      const redKing = new Card(Ranks.KING, Suits.HEARTS);
      const pile = new CardPile(Locations.TABLEAU, [redKing]);
      const redQueen = new Card(Ranks.QUEEN, Suits.DIAMONDS);
      expect(pile.canAccept(redQueen)).toBe(false);
    });
  });

  describe('clone', () => {
    it('should create deep copy', () => {
      const card = new Card(Ranks.ACE, Suits.HEARTS);
      const pile = new CardPile(Locations.TABLEAU, [card]);
      const cloned = pile.clone();
      
      expect(cloned).not.toBe(pile);
      expect(cloned.cards).not.toBe(pile.cards);
      expect(cloned.cards[0]).not.toBe(pile.cards[0]);
      expect(cloned.cards[0].rank).toBe(card.rank);
      expect(cloned.cards[0].suit).toBe(card.suit);
    });
  });
});
