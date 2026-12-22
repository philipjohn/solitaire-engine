import { Move } from "../types/Move";
import { GameState } from "../types/GameState";
import { Locations } from "../types/enums";

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- legacy static-only API, kept unchanged until #32 deletes legacy/
export class MovePrioritization {
  static prioritizeMovesOptimized(moves: Move[], state: GameState): Move[] {
    // More efficient move prioritization
    return moves.sort((a, b) => {
      const aScore = this.scoreMoveImportanceOptimized(a, state);
      const bScore = this.scoreMoveImportanceOptimized(b, state);
      return bScore - aScore;
    });
  }

  private static scoreMoveImportanceOptimized(
    move: Move,
    state: GameState,
  ): number {
    let score = 0;

    // Heavily prioritize foundation moves
    if (move.to.location.startsWith("FOUNDATION_")) {
      score += 1000;
    }

    // Prioritize moves that reveal face-down cards
    const fromColumn =
      move.from.location === Locations.TABLEAU
        ? state.tableau[move.from.column]
        : undefined;
    if (move.from.location === Locations.TABLEAU && fromColumn === undefined) {
      throw new RangeError(`No tableau column ${String(move.from.column)}`);
    }

    if (fromColumn) {
      const remainingCards = fromColumn.cards.slice(0, move.from.position);
      const exposedCard = remainingCards[remainingCards.length - 1];
      if (exposedCard && !exposedCard.faceUp) {
        score += 500;
      }
    }

    // Prefer moves involving higher-value cards
    const [firstCard] = move.cards;
    if (firstCard) {
      score += firstCard.rank * 10;
    }

    // Prefer moves that create empty tableau spaces
    if (fromColumn) {
      if (
        move.from.position === 0 &&
        fromColumn.cards.length === move.cards.length
      ) {
        score += 200; // This will create an empty space
      }
    }

    return score;
  }
}
