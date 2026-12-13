
import PlayingCard from './PlayingCard';
import { GameState } from '../engine/legacy/types/GameState';

interface StockAndDrawProps {
  gameState: GameState;
  onStockClick: () => void;
  onCardDragStart: (e: React.DragEvent, card: any, sourceInfo: any) => void;
}

const StockAndDraw = ({ gameState, onStockClick, onCardDragStart }: StockAndDrawProps) => {
  const drawCards = gameState.draw.cards;
  
  return (
    <div className="flex gap-4">
      {/* Stock Pile */}
      <div className="relative" onClick={onStockClick}>
        <PlayingCard 
          faceDown={gameState.stock.cards.length > 0}
          placeholder={gameState.stock.cards.length === 0}
          className="cursor-pointer hover:shadow-lg transition-shadow"
        />
      </div>

      {/* Draw Pile */}
      <div className="relative w-20 h-28">
        {drawCards.length === 0 ? (
          <PlayingCard 
            placeholder={true}
            className=""
          />
        ) : (
          drawCards.slice(-3).map((card, index) => (
            <PlayingCard 
              key={`draw-${card.rank}-${card.suit}-${index}`}
              card={card}
              draggable={index === drawCards.slice(-3).length - 1} // Only top card is draggable
              onDragStart={(e) => index === drawCards.slice(-3).length - 1 && onCardDragStart(e, card, { source: 'draw' })}
              className={`absolute ${index === drawCards.slice(-3).length - 1 ? "cursor-move" : ""}`}
              style={{
                position: 'absolute',
                left: `${index * 16}px`, // 0px, 16px, 32px offsets
                top: 0, // All cards at top: 0
                zIndex: index + 10,
              }}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default StockAndDraw;
