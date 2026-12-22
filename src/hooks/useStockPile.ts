import { SolitaireController, Card } from "../engine/legacy";
import { Locations } from "../engine/legacy/types/enums";
import { GameState } from "../engine/legacy/types/GameState";
import { Move } from "../engine/legacy/types/Move";
import { CardPosition } from "../engine/legacy/types/CardPosition";

export const useStockPile = (
  gameState: GameState,
  applyMoveWithHistory: (move: Move) => void,
) => {
  const handleStockClick = () => {
    if (gameState.stock.cards.length === 0 && gameState.draw.cards.length > 0) {
      console.log("Cycling draw cards back to stock");

      // Create a move to cycle draw cards back to stock
      const cardsToMove = [...gameState.draw.cards].reverse().map((card) => {
        return new Card(card.rank, card.suit, Locations.STOCK, 0, false);
      });

      const move = new Move(
        new CardPosition(Locations.DRAW, 0),
        new CardPosition(Locations.STOCK, 0),
        cardsToMove,
      );

      // Apply this special move directly without adding to history
      // since cycling is not a regular gameplay move that should be undoable
      applyMoveWithHistory(move);
      return;
    }

    // Find the stock-to-draw move (which now handles 3-card draw)
    const legalMoves = SolitaireController.getLegalMoves(gameState);
    const stockMove = legalMoves.find(
      (move) =>
        move.from.location === Locations.STOCK &&
        move.to.location === Locations.DRAW,
    );

    if (stockMove) {
      console.log(`Drawing ${String(stockMove.cards.length)} cards from stock`);
      applyMoveWithHistory(stockMove);
    } else {
      console.log("No cards in stock to draw");
    }
  };

  return { handleStockClick };
};
