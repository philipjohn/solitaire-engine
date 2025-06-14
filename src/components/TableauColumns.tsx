
import PlayingCard from './PlayingCard';
import { GameState } from '../types/GameState';

interface TableauColumnsProps {
  gameState: GameState;
  onCardDrop: (e: React.DragEvent, targetInfo: any) => void;
  onDragOver: (e: React.DragEvent) => void;
  onCardDragStart: (e: React.DragEvent, card: any, sourceInfo: any) => void;
}

const TableauColumns = ({ gameState, onCardDrop, onDragOver, onCardDragStart }: TableauColumnsProps) => {
  return (
    <div className="grid grid-cols-7 gap-2 px-2">
      {gameState.tableau.map((pile, index) => {
        const maxCards = Math.max(...gameState.tableau.map(p => p.cards.length));
        const minHeight = Math.max(112, 112 + (maxCards - 1) * 20); // Card height + stacking offset
        
        return (
          <div key={index} className="flex flex-col items-center">
            <div className="text-white text-sm font-semibold mb-2 text-center">
              {index + 1}
            </div>
            <div 
              className="relative w-20" 
              style={{ minHeight: `${minHeight}px` }}
              onDrop={(e) => onCardDrop(e, { target: 'tableau', column: index })}
              onDragOver={onDragOver}
            >
              {pile.cards.length === 0 ? (
                <PlayingCard placeholder placeholderText="K" />
              ) : (
                pile.cards.map((card, cardIndex) => (
                  <PlayingCard
                    key={cardIndex}
                    card={card}
                    className={`absolute ${card.faceUp ? 'cursor-move' : ''}`}
                    style={{ 
                      top: `${cardIndex * 20}px`,
                      zIndex: cardIndex
                    }}
                    draggable={card.faceUp}
                    onDragStart={(e) => card.faceUp && onCardDragStart(e, card, { source: 'tableau', column: index, cardIndex })}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TableauColumns;
