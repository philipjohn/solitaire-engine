import { GameState } from "./types/GameState";
import { Move } from "./types/Move";
import { Card } from "./types/Card";
import { CardPosition } from "./types/CardPosition";
import { CardPile } from "./types/CardPile";
import { Locations, Ranks, Suits } from "./types/enums";

export class SolitaireController {
  // Cache for expensive calculations
  private static moveCache = new Map<string, Move[]>();
  private static heuristicCache = new Map<string, number>();
  private static lastCacheClean = Date.now();

  static getMovableCards(state: GameState): Card[][] {
    const movableCards: Card[][] = [];

    // Check draw pile
    const drawTop = state.draw.getTopCard();
    if (drawTop && drawTop.faceUp) {
      movableCards.push([drawTop]);
    }

    // Check tableau columns
    state.tableau.forEach((pile, columnIndex) => {
      const cards = pile.cards;
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        if (card.faceUp) {
          // Get sequence of cards from this position to the end
          const sequence = cards.slice(i);
          if (this.isValidTableauSequence(sequence)) {
            movableCards.push(sequence);
          }
        }
      }
    });

    // Check foundation piles (only top card is movable)
    Object.values(state.foundations).forEach((pile) => {
      const topCard = pile.getTopCard();
      if (topCard) {
        movableCards.push([topCard]);
      }
    });

    return movableCards;
  }

  static getLegalMoves(state: GameState): Move[] {
    // Check cache first
    const stateHash = this.hashState(state);
    if (this.moveCache.has(stateHash)) {
      return this.moveCache.get(stateHash)!;
    }

    const moves: Move[] = [];
    const movableCardSequences = this.getMovableCards(state);

    movableCardSequences.forEach((cardSequence) => {
      const firstCard = cardSequence[0];

      // Try moving to tableau columns
      state.tableau.forEach((pile, columnIndex) => {
        if (pile.canAccept(firstCard)) {
          const fromPos = this.getCardPosition(state, firstCard);
          const toPos = new CardPosition(
            Locations.TABLEAU,
            pile.cards.length,
            columnIndex,
          );
          moves.push(new Move(fromPos, toPos, cardSequence));
        }
      });

      // Try moving to foundations (only single cards)
      if (cardSequence.length === 1) {
        const card = cardSequence[0];
        Object.entries(state.foundations).forEach(([location, pile]) => {
          if (pile.canAccept(card)) {
            const fromPos = this.getCardPosition(state, card);
            const toPos = new CardPosition(
              location as Locations,
              pile.cards.length,
            );
            moves.push(new Move(fromPos, toPos, [card]));
          }
        });
      }
    });

    // Add stock to draw move if stock has cards (3-card draw)
    if (state.stock.cards.length > 0) {
      const fromPos = new CardPosition(Locations.STOCK, 0);
      const toPos = new CardPosition(Locations.DRAW, state.draw.cards.length);

      // Draw up to 3 cards from stock to draw
      const cardsToDraw = Math.min(3, state.stock.cards.length);
      const cardsToMove = state.stock.cards.slice(-cardsToDraw);

      moves.push(new Move(fromPos, toPos, cardsToMove));
    }

    // Cache the result
    this.moveCache.set(stateHash, moves);
    this.cleanCacheIfNeeded();

    return moves;
  }

  static applyMove(state: GameState, move: Move): GameState {
    const newState = this.cloneState(state);

    // Handle cycling draw cards back to stock
    if (
      move.from.location === Locations.DRAW &&
      move.to.location === Locations.STOCK
    ) {
      // Clear draw pile and add cards to stock (reversed, face down)
      newState.draw.cards = [];
      newState.stock.cards = move.cards;
      return newState;
    }

    // Handle 3-card draw specifically
    if (
      move.from.location === Locations.STOCK &&
      move.to.location === Locations.DRAW
    ) {
      // Remove cards from stock (from the end)
      const cardsToDraw = move.cards.length;
      newState.stock.cards.splice(-cardsToDraw, cardsToDraw);

      // Add cards to draw pile (face up)
      const cardsToAdd = move.cards.map(
        (card) =>
          new Card(
            card.rank,
            card.suit,
            Locations.DRAW,
            newState.draw.cards.length,
            true,
          ),
      );
      newState.draw.cards.push(...cardsToAdd);
    } else {
      // Remove cards from source
      this.removeCardsFromSource(newState, move.from, move.cards);

      // Add cards to destination
      this.addCardsToDestination(newState, move.to, move.cards);
    }

    // Flip face-down cards that are now exposed
    this.flipExposedCards(newState);

    return newState;
  }

  static cloneState(state: GameState): GameState {
    return {
      stock: state.stock.clone(),
      draw: state.draw.clone(),
      tableau: state.tableau.map((pile) => pile.clone()),
      foundations: {
        [Locations.FOUNDATION_HEARTS]:
          state.foundations[Locations.FOUNDATION_HEARTS].clone(),
        [Locations.FOUNDATION_DIAMONDS]:
          state.foundations[Locations.FOUNDATION_DIAMONDS].clone(),
        [Locations.FOUNDATION_CLUBS]:
          state.foundations[Locations.FOUNDATION_CLUBS].clone(),
        [Locations.FOUNDATION_SPADES]:
          state.foundations[Locations.FOUNDATION_SPADES].clone(),
      },
    };
  }

  static hashState(state: GameState): string {
    const parts: string[] = [];

    parts.push(
      "S:" +
        state.stock.cards
          .map((c) => c.toString() + (c.faceUp ? "U" : "D"))
          .join(","),
    );
    parts.push("D:" + state.draw.cards.map((c) => c.toString()).join(","));

    state.tableau.forEach((pile, i) => {
      parts.push(
        `T${i}:` +
          pile.cards
            .map((c) => c.toString() + (c.faceUp ? "U" : "D"))
            .join(","),
      );
    });

    Object.entries(state.foundations).forEach(([loc, pile]) => {
      parts.push(`${loc}:` + pile.cards.map((c) => c.toString()).join(","));
    });

    return parts.join("|");
  }

  static isWinState(state: GameState): boolean {
    // Win condition: all cards are in foundation piles
    const totalFoundationCards = Object.values(state.foundations).reduce(
      (sum, pile) => sum + pile.cards.length,
      0,
    );

    return totalFoundationCards === 52;
  }

  static evaluateHeuristic(state: GameState): number {
    // Check cache first
    const stateHash = this.hashState(state);
    if (this.heuristicCache.has(stateHash)) {
      return this.heuristicCache.get(stateHash)!;
    }

    let score = 0;

    // Cards in foundations (heavily weighted)
    Object.values(state.foundations).forEach((pile) => {
      score += pile.cards.length * 15; // Increased weight
    });

    // Face-up cards in tableau (positive score)
    state.tableau.forEach((pile) => {
      pile.cards.forEach((card) => {
        if (card.faceUp) score += 3;
      });
    });

    // Empty tableau spots (very valuable)
    const emptyTableauSpots = state.tableau.filter(
      (pile) => pile.cards.length === 0,
    ).length;
    score += emptyTableauSpots * 10;

    // Cards in proper sequence in tableau (bonus)
    state.tableau.forEach((pile) => {
      for (let i = 0; i < pile.cards.length - 1; i++) {
        const current = pile.cards[i];
        const next = pile.cards[i + 1];
        if (
          current.faceUp &&
          next.faceUp &&
          current.colour !== next.colour &&
          current.rank === next.rank + 1
        ) {
          score += 2;
        }
      }
    });

    // Cards in stock/draw (negative score)
    score -= (state.stock.cards.length + state.draw.cards.length) * 0.5;

    // Cache the result
    this.heuristicCache.set(stateHash, score);
    this.cleanCacheIfNeeded();

    return score;
  }

  private static cleanCacheIfNeeded(): void {
    const now = Date.now();
    if (now - this.lastCacheClean > 30000) {
      // Clean every 30 seconds
      // Clear caches if they get too large
      if (this.moveCache.size > 500) {
        this.moveCache.clear();
      }
      if (this.heuristicCache.size > 500) {
        this.heuristicCache.clear();
      }
      this.lastCacheClean = now;
    }
  }

  private static isValidTableauSequence(cards: Card[]): boolean {
    if (cards.length === 1) return true;

    for (let i = 0; i < cards.length - 1; i++) {
      const current = cards[i];
      const next = cards[i + 1];

      if (current.colour === next.colour || current.rank !== next.rank + 1) {
        return false;
      }
    }

    return true;
  }

  private static getCardPosition(state: GameState, card: Card): CardPosition {
    // Search in draw pile
    const drawIndex = state.draw.cards.indexOf(card);
    if (drawIndex !== -1) {
      return new CardPosition(Locations.DRAW, drawIndex);
    }

    // Search in tableau
    for (
      let columnIndex = 0;
      columnIndex < state.tableau.length;
      columnIndex++
    ) {
      const pile = state.tableau[columnIndex];
      const cardIndex = pile.cards.indexOf(card);
      if (cardIndex !== -1) {
        return new CardPosition(Locations.TABLEAU, cardIndex, columnIndex);
      }
    }

    // Search in foundations
    for (const [location, pile] of Object.entries(state.foundations)) {
      const cardIndex = pile.cards.indexOf(card);
      if (cardIndex !== -1) {
        return new CardPosition(location as Locations, cardIndex);
      }
    }

    throw new Error("Card not found in game state");
  }

  private static removeCardsFromSource(
    state: GameState,
    from: CardPosition,
    cards: Card[],
  ): void {
    switch (from.location) {
      case Locations.STOCK:
        state.stock.cards.splice(from.position, cards.length);
        break;
      case Locations.DRAW:
        state.draw.cards.splice(from.position, cards.length);
        break;
      case Locations.TABLEAU:
        state.tableau[from.column].cards.splice(from.position, cards.length);
        break;
      default:
        if (from.location in state.foundations) {
          state.foundations[
            from.location as keyof typeof state.foundations
          ].cards.splice(from.position, cards.length);
        }
    }
  }

  private static addCardsToDestination(
    state: GameState,
    to: CardPosition,
    cards: Card[],
  ): void {
    const updatedCards = cards.map((card) => {
      const newCard = new Card(
        card.rank,
        card.suit,
        to.location,
        to.position,
        true,
      );
      return newCard;
    });

    switch (to.location) {
      case Locations.DRAW:
        state.draw.cards.push(...updatedCards);
        break;
      case Locations.TABLEAU:
        state.tableau[to.column].cards.push(...updatedCards);
        break;
      default:
        if (to.location in state.foundations) {
          state.foundations[
            to.location as keyof typeof state.foundations
          ].cards.push(...updatedCards);
        }
    }
  }

  private static flipExposedCards(state: GameState): void {
    state.tableau.forEach((pile) => {
      if (pile.cards.length > 0) {
        const topCard = pile.cards[pile.cards.length - 1];
        if (!topCard.faceUp) {
          topCard.faceUp = true;
        }
      }
    });
  }
}
