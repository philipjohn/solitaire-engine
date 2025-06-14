
import { SolitaireController, Card } from '../engine';
import { Locations } from '../types/enums';
import { GameState } from '../types/GameState';
import { Move } from '../types/Move';
import { CardPosition } from '../types/CardPosition';

export const useStockPile = (gameState: GameState, applyMoveWithHistory: (move: Move) => void) => {
  const handleStockClick = () => {
    if (gameState.stock.cards.length === 0 && gameState.draw.cards.length > 0) {
      console.log('Cycling draw cards back to stock');
      
      // Create a move to cycle draw cards back to stock
      const cardsToMove = [...gameState.draw.cards].reverse().map(card => {
        return new Card(card.rank, card.suit, Locations.STOCK, 0, false);
      });
      
      const move = new Move(
        new CardPosition(Locations.DRAW, 0),
        new CardPosition(Locations.STOCK, 0),
        cardsToMove
      );
      
      // Apply the move using the same mechanism as other moves
      const newState = SolitaireController.cloneState(gameState);
      newState.stock.cards = cardsToMove;
      newState.draw.cards = [];
      
      // We need to manually apply this special move since it's not a regular game move
      applyMoveWithHistory(move);
      return;
    }

    // Find the stock-to-draw move (which now handles 3-card draw)
    const legalMoves = SolitaireController.getLegalMoves(gameState);
    const stockMove = legalMoves.find(move => 
      move.from.location === Locations.STOCK && move.to.location === Locations.DRAW
    );
    
    if (stockMove) {
      console.log(`Drawing ${stockMove.cards.length} cards from stock`);
      applyMoveWithHistory(stockMove);
    } else {
      console.log('No cards in stock to draw');
    }
  };

  return { handleStockClick };
};
