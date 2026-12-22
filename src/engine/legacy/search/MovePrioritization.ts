import { Move } from "../types/Move";
import { GameState } from "../types/GameState";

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
    if (move.from.location === "TABLEAU") {
      const column = state.tableau[move.from.column];
      const remainingCards = column.cards.slice(0, move.from.position);
      if (
        remainingCards.length > 0 &&
        !remainingCards[remainingCards.length - 1].faceUp
      ) {
        score += 500;
      }
    }

    // Prefer moves involving higher-value cards
    if (move.cards.length > 0) {
      score += move.cards[0].rank * 10;
    }

    // Prefer moves that create empty tableau spaces
    if (move.from.location === "TABLEAU") {
      const column = state.tableau[move.from.column];
      if (
        move.from.position === 0 &&
        column.cards.length === move.cards.length
      ) {
        score += 200; // This will create an empty space
      }
    }

    return score;
  }
}
