import { RotateCcw, Undo } from "lucide-react";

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
}: GameActionsProps) => (
  <div className="game-actions">
    <button
      type="button"
      onClick={onUndo}
      className="button button--outline"
      disabled={!canUndo}
      data-testid="undo"
    >
      <Undo />
      Undo
    </button>
    <button
      type="button"
      onClick={onRestart}
      className="button button--outline"
      data-testid="restart"
    >
      <RotateCcw />
      Restart
    </button>
    <button
      type="button"
      onClick={onNewGame}
      className="button button--primary"
      data-testid="new-game"
    >
      New Game
    </button>
  </div>
);

export default GameActions;
