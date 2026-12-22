import { Undo, RotateCcw } from "lucide-react";

interface GameActionsProps {
  onUndo: () => void;
  onRestart: () => void;
  onNewGame: () => void;
  canUndo: boolean;
}

const GameActions = ({
  onUndo,
  onRestart,
  onNewGame,
  canUndo,
}: GameActionsProps) => {
  return (
    <div className="game-actions">
      <button
        type="button"
        onClick={onUndo}
        className="button button--outline"
        disabled={!canUndo}
      >
        <Undo />
        Undo
      </button>
      <button
        type="button"
        onClick={onRestart}
        className="button button--outline"
      >
        <RotateCcw />
        Restart
      </button>
      <button
        type="button"
        onClick={onNewGame}
        className="button button--primary"
      >
        New Game
      </button>
    </div>
  );
};

export default GameActions;
