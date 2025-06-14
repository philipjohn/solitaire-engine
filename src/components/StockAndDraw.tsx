
import PlayingCard from './PlayingCard';
import { GameState } from '../types/GameState';

interface StockAndDrawProps {
  gameState: GameState;
  onStockClick: () => void;
  onCardDragStart: (e: React.DragEvent, card: any, sourceInfo: any) => void;
}

const StockAndDraw = ({ gameState, onStockClick, onCardDragStart }: StockAndDrawProps) => {
  return (
    <div className="flex gap-4">
      {/* Stock Pile */}
      <div className="relative" onClick={onStockClick}>
        <PlayingCard 
          faceDown={gameState.stock.cards.length > 0}
          placeholder={gameState.stock.cards.length === 0}
          placeholderText="Stock"
          className="cursor-pointer hover:shadow-lg transition-shadow"
        />
      </div>

      {/* Draw Pile */}
      <div>
        <PlayingCard 
          card={gameState.draw.getTopCard() || undefined}
          placeholder={!gameState.draw.getTopCard()}
          placeholderText="Draw"
          draggable={!!gameState.draw.getTopCard()}
          onDragStart={(e) => gameState.draw.getTopCard() && onCardDragStart(e, gameState.draw.getTopCard(), { source: 'draw' })}
          className={gameState.draw.getTopCard() ? "cursor-move" : ""}
        />
      </div>
    </div>
  );
};

export default StockAndDraw;
