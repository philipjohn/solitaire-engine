
import React, { useState, useEffect } from 'react';
import GameBoard from '@/components/GameBoard';
import GameHeader from '@/components/GameHeader';
import GameStats from '@/components/GameStats';
import GameActions from '@/components/GameActions';
import AIAssistant from '@/components/AIAssistant';
import { useGameState } from '@/hooks/useGameState';
import { Card } from '@/types/Card';
import { Move } from '@/types/Move';
import { SolitaireController } from '@/engine';

const Index = () => {
  const { 
    gameState, 
    moveHistory, 
    solution, 
    winningRoutes, 
    isSearching, 
    isLoadingWinnableGame,
    newGame, 
    restart, 
    undo, 
    applyMoveWithHistory 
  } = useGameState();

  const [selectedCards, setSelectedCards] = useState<Card[]>([]);
  const [isWin, setIsWin] = useState(false);

  useEffect(() => {
    if (gameState) {
      setIsWin(SolitaireController.isWinState(gameState));
    }
  }, [gameState]);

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
      <div className="min-h-screen bg-gradient-to-br from-green-800 via-green-600 to-green-400 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-2xl font-bold mb-4">
            Loading winnable game...
          </div>
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto"></div>
          <div className="text-green-100 mt-4">
            Finding a game with winning routes
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-800 via-green-600 to-green-400 p-4">
      <div className="max-w-6xl mx-auto">
        <GameHeader onNewGame={newGame} onRestart={restart} />
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-6">
          <div className="lg:col-span-3">
            <GameBoard 
              gameState={gameState}
              onCardMove={handleCardMove}
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
              onEmptySpaceClick={handleEmptySpaceClick}
            />
          </div>
          
          <div className="space-y-4">
            <GameStats 
              gameState={gameState}
              moveCount={moveHistory.length}
              isWin={isWin}
            />
            
            <AIAssistant 
              gameState={gameState}
              isSearching={isSearching}
              isWin={isWin}
              solution={solution}
              winningRoutes={winningRoutes}
            />
            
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
