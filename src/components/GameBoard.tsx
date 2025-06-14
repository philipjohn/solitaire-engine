
import StockAndDraw from './StockAndDraw';
import FoundationPiles from './FoundationPiles';
import TableauColumns from './TableauColumns';
import { GameState } from '../types/GameState';

interface GameBoardProps {
  gameState: GameState;
  onStockClick: () => void;
  onCardDragStart: (e: React.DragEvent, card: any, sourceInfo: any) => void;
  onCardDrop: (e: React.DragEvent, targetInfo: any) => void;
  onDragOver: (e: React.DragEvent) => void;
}

const GameBoard = ({ gameState, onStockClick, onCardDragStart, onCardDrop, onDragOver }: GameBoardProps) => {
  return (
    <div className="bg-green-700 rounded-lg p-6 mb-6 shadow-2xl">
      {/* Top Row: Stock, Draw, and Foundation Piles */}
      <div className="flex justify-between items-start mb-8">
        {/* Left Side: Stock and Draw */}
        <StockAndDraw 
          gameState={gameState}
          onStockClick={onStockClick}
          onCardDragStart={onCardDragStart}
        />

        {/* Right Side: Foundation Piles */}
        <FoundationPiles 
          gameState={gameState}
          onCardDrop={onCardDrop}
          onDragOver={onDragOver}
        />
      </div>

      {/* Tableau Columns */}
      <TableauColumns 
        gameState={gameState}
        onCardDrop={onCardDrop}
        onDragOver={onDragOver}
        onCardDragStart={onCardDragStart}
      />
    </div>
  );
};

export default GameBoard;
