
import { useState } from 'react';
import { GameStateFactory, SolitaireController, AStarSearch } from '../engine';
import GameHeader from '../components/GameHeader';
import GameBoard from '../components/GameBoard';
import GameActions from '../components/GameActions';
import GameStats from '../components/GameStats';
import AIAssistant from '../components/AIAssistant';
import HeuristicPanel from '../components/HeuristicPanel';

const Index = () => {
  const [gameState, setGameState] = useState(() => GameStateFactory.createNewGame());
  const [solution, setSolution] = useState<any[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [draggedCard, setDraggedCard] = useState<any>(null);

  const newGame = () => {
    setGameState(GameStateFactory.createNewGame());
    setSolution(null);
  };

  const restart = () => {
    // For now, restart is the same as new game
    newGame();
  };

  const undo = () => {
    // TODO: Implement undo functionality
    console.log('Undo clicked - to be implemented');
  };

  const findSolution = async () => {
    setIsSearching(true);
    try {
      setTimeout(() => {
        const moves = AStarSearch.aStarSearch(gameState);
        setSolution(moves);
        setIsSearching(false);
      }, 100);
    } catch (error) {
      console.error('Search failed:', error);
      setIsSearching(false);
    }
  };

  const handleCardDragStart = (e: React.DragEvent, card: any, sourceInfo: any) => {
    console.log('Drag started:', card, sourceInfo);
    setDraggedCard({ card, sourceInfo });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCardDrop = (e: React.DragEvent, targetInfo: any) => {
    e.preventDefault();
    console.log('Drop attempted:', draggedCard, targetInfo);
    
    if (!draggedCard) return;

    // TODO: Implement move validation and state update logic
    // This would involve checking if the move is legal using SolitaireController.getLegalMoves
    // and then applying the move using SolitaireController.applyMove
    
    setDraggedCard(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleStockClick = () => {
    // TODO: Implement stock to draw move
    console.log('Stock clicked - implement draw card');
  };

  const isWin = SolitaireController.isWinState(gameState);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-800 to-green-900 p-4">
      <div className="max-w-7xl mx-auto">
        <GameHeader />

        <GameBoard 
          gameState={gameState}
          onStockClick={handleStockClick}
          onCardDragStart={handleCardDragStart}
          onCardDrop={handleCardDrop}
          onDragOver={handleDragOver}
        />

        <GameActions 
          onUndo={undo}
          onRestart={restart}
          onNewGame={newGame}
        />

        {/* Stats and AI Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <GameStats gameState={gameState} isWin={isWin} />
          <AIAssistant 
            gameState={gameState}
            onFindSolution={findSolution}
            isSearching={isSearching}
            isWin={isWin}
            solution={solution}
          />
          <HeuristicPanel gameState={gameState} />
        </div>
      </div>
    </div>
  );
};

export default Index;
