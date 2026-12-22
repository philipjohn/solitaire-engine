import { Card } from "./Card";
import { Locations, Ranks, Colours } from "./enums";

export class CardPile {
  location: Locations;
  cards: Card[];

  constructor(location: Locations, cards: Card[] = []) {
    this.location = location;
    this.cards = cards;
  }

  getTopCard(): Card | null {
    return this.cards.length > 0 ? this.cards[this.cards.length - 1] : null;
  }

  canAccept(card: Card): boolean {
    const topCard = this.getTopCard();

    switch (this.location) {
      case Locations.FOUNDATION_HEARTS:
      case Locations.FOUNDATION_DIAMONDS:
      case Locations.FOUNDATION_CLUBS:
      case Locations.FOUNDATION_SPADES:
        // Foundation piles: same suit, ascending order (A to K)
        if (!topCard) {
          return card.rank === Ranks.ACE;
        }
        return card.suit === topCard.suit && card.rank === topCard.rank + 1;

      case Locations.TABLEAU:
        // Tableau piles: alternating colors, descending order
        if (!topCard) {
          return card.rank === Ranks.KING;
        }
        return card.colour !== topCard.colour && card.rank === topCard.rank - 1;

      case Locations.DRAW:
        // Draw pile doesn't accept cards from gameplay
        return false;

      case Locations.STOCK:
        // Stock pile doesn't accept cards from gameplay
        return false;

      default:
        return false;
    }
  }

  clone(): CardPile {
    const clonedCards = this.cards.map(
      (card) =>
        new Card(
          card.rank,
          card.suit,
          card.location,
          card.position,
          card.faceUp,
        ),
    );
    return new CardPile(this.location, clonedCards);
  }
}
