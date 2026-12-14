
import { useState } from 'react';
import GameBoard from '@/components/GameBoard';
import GameHeader from '@/components/GameHeader';
import GameActions from '@/components/GameActions';
import { useGameState } from '@/hooks/useGameState';
import { Card } from '@/engine/legacy/types/Card';
import { Move } from '@/engine/legacy/types/Move';

const Index = () => {
  const { 
    gameState, 
    moveHistory, 
    isLoadingWinnableGame,
    newGame, 
    restart, 
    undo, 
    applyMoveWithHistory 
  } = useGameState();

  const [selectedCards, setSelectedCards] = useState<Card[]>([]);

  const handleCardMove = (move: Move) => {
    applyMoveWithHistory(move);
    setSelectedCards([]);
  };

  const handleCardSelect = (card: Card) => {
    if (selectedCards.length > 0 && selectedCards[0] === card) {
      setSelectedCards([]); // Deselect if same card is clicked again
    } else {
      setSelectedCards([card]);
    }
  };

  const handleEmptySpaceClick = () => {
    setSelectedCards([]);
  };

  // Show loading screen while searching for winnable game
  if (isLoadingWinnableGame || !gameState) {
    return (
      <div className="loading">
        <div>
          <div className="loading__title">
            Loading winnable game...
          </div>
          <div className="loading__spinner"></div>
          <div className="loading__hint">
            Finding a game with winning routes
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page__inner">
        <GameHeader onNewGame={newGame} onRestart={restart} />
        
        <div className="page__layout">
          <div className="page__main">
            <GameBoard 
              gameState={gameState}
              onCardMove={handleCardMove}
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
              onEmptySpaceClick={handleEmptySpaceClick}
            />
          </div>
          
          <div>
            <GameActions 
              onUndo={undo}
              canUndo={moveHistory.length > 0}
              onNewGame={newGame}
              onRestart={restart}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
