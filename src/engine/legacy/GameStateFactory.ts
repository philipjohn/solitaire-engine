import { GameState } from "./types/GameState";
import { Card } from "./types/Card";
import { CardPile } from "./types/CardPile";
import { Locations, Ranks, Suits } from "./types/enums";

export class GameStateFactory {
  static createNewGame(): GameState {
    // Create a full deck of cards
    const deck = this.createDeck();

    // Shuffle the deck
    this.shuffleDeck(deck);

    // Initialize tableau with 7 columns
    const tableau: CardPile[] = [];
    let deckIndex = 0;

    for (let col = 0; col < 7; col++) {
      const cards: Card[] = [];
      for (let row = 0; row <= col; row++) {
        const card = deck[deckIndex++];
        card.location = Locations.TABLEAU;
        card.position = row;
        card.faceUp = row === col; // Only top card is face up
        cards.push(card);
      }
      tableau.push(new CardPile(Locations.TABLEAU, cards));
    }

    // Remaining cards go to stock
    const stockCards = deck.slice(deckIndex).map((card) => {
      card.location = Locations.STOCK;
      card.faceUp = false;
      return card;
    });

    return {
      stock: new CardPile(Locations.STOCK, stockCards),
      draw: new CardPile(Locations.DRAW, []),
      tableau,
      foundations: {
        [Locations.FOUNDATION_HEARTS]: new CardPile(
          Locations.FOUNDATION_HEARTS,
          [],
        ),
        [Locations.FOUNDATION_DIAMONDS]: new CardPile(
          Locations.FOUNDATION_DIAMONDS,
          [],
        ),
        [Locations.FOUNDATION_CLUBS]: new CardPile(
          Locations.FOUNDATION_CLUBS,
          [],
        ),
        [Locations.FOUNDATION_SPADES]: new CardPile(
          Locations.FOUNDATION_SPADES,
          [],
        ),
      },
    };
  }

  private static createDeck(): Card[] {
    const deck: Card[] = [];

    for (const suit of Object.values(Suits)) {
      for (const rank of Object.values(Ranks)) {
        if (typeof rank === "number") {
          deck.push(new Card(rank, suit));
        }
      }
    }

    return deck;
  }

  private static shuffleDeck(deck: Card[]): void {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }
}
