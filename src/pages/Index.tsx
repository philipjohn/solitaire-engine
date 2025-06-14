
import { SolitaireController } from '../engine';
import GameHeader from '../components/GameHeader';
import GameBoard from '../components/GameBoard';
import GameActions from '../components/GameActions';
import GameStats from '../components/GameStats';
import AIAssistant from '../components/AIAssistant';
import HeuristicPanel from '../components/HeuristicPanel';
import { useGameState } from '../hooks/useGameState';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { useStockPile } from '../hooks/useStockPile';

const Index = () => {
  const {
    gameState,
    solution,
    isSearching,
    newGame,
    restart,
    undo,
    applyMoveWithHistory
  } = useGameState();

  const {
    handleCardDragStart,
    handleCardDrop,
    handleDragOver
  } = useDragAndDrop(gameState, applyMoveWithHistory);

  const { handleStockClick } = useStockPile(gameState, () => {}, applyMoveWithHistory);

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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <GameStats gameState={gameState} isWin={isWin} />
          <AIAssistant 
            gameState={gameState}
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
