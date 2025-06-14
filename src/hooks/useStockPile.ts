
import { SolitaireController, Card } from '../engine';
import { Locations } from '../types/enums';
import { GameState } from '../types/GameState';
import { Move } from '../types/Move';

export const useStockPile = (gameState: GameState, setGameState: (state: GameState) => void, applyMoveWithHistory: (move: Move) => void) => {
  const handleStockClick = () => {
    if (gameState.stock.cards.length === 0 && gameState.draw.cards.length > 0) {
      console.log('Cycling draw cards back to stock');
      const newState = SolitaireController.cloneState(gameState);
      
      newState.stock.cards = [...gameState.draw.cards].reverse().map(card => {
        return new Card(card.rank, card.suit, Locations.STOCK, 0, false);
      });
      newState.draw.cards = [];
      
      setGameState(newState);
      return;
    }

    const legalMoves = SolitaireController.getLegalMoves(gameState);
    const stockMove = legalMoves.find(move => 
      move.from.location === Locations.STOCK && move.to.location === Locations.DRAW
    );
    
    if (stockMove) {
      console.log('Drawing card from stock');
      applyMoveWithHistory(stockMove);
    } else {
      console.log('No cards in stock to draw');
    }
  };

  return { handleStockClick };
};
