
import StockAndDraw from './StockAndDraw';
import FoundationPiles from './FoundationPiles';
import TableauColumns from './TableauColumns';
import { GameState } from '../engine/legacy/types/GameState';
import { Card } from '../engine/legacy/types/Card';
import { Move } from '../engine/legacy/types/Move';

interface GameBoardProps {
  gameState: GameState;
  onCardMove: (move: Move) => void;
  selectedCards: Card[];
  onCardSelect: (card: Card) => void;
  onEmptySpaceClick: () => void;
}

const GameBoard = ({ gameState, onCardMove, selectedCards, onCardSelect, onEmptySpaceClick }: GameBoardProps) => {
  // For now, we'll use placeholder handlers for the drag and drop functionality
  const handleStockClick = () => {
    // TODO: Implement stock click logic
  };

  const handleCardDragStart = (e: React.DragEvent, card: any, sourceInfo: any) => {
    // TODO: Implement drag start logic
  };

  const handleCardDrop = (e: React.DragEvent, targetInfo: any) => {
    // TODO: Implement drop logic
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div className="bg-green-700 rounded-lg p-6 mb-6 shadow-2xl">
      {/* Top Row: Stock, Draw, and Foundation Piles */}
      <div className="flex justify-between items-start mb-8">
        {/* Left Side: Stock and Draw */}
        <StockAndDraw 
          gameState={gameState}
          onStockClick={handleStockClick}
          onCardDragStart={handleCardDragStart}
        />

        {/* Right Side: Foundation Piles */}
        <FoundationPiles 
          gameState={gameState}
          onCardDrop={handleCardDrop}
          onDragOver={handleDragOver}
        />
      </div>

      {/* Tableau Columns */}
      <TableauColumns 
        gameState={gameState}
        onCardDrop={handleCardDrop}
        onDragOver={handleDragOver}
        onCardDragStart={handleCardDragStart}
      />
    </div>
  );
};

export default GameBoard;
