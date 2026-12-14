
interface GameHeaderProps {
  onNewGame: () => void;
  onRestart: () => void;
}

const GameHeader = ({ onNewGame, onRestart }: GameHeaderProps) => {
  return (
    <div className="game-header">
      <h1 className="game-header__title">Solitaire</h1>
      <p className="game-header__subtitle">Klondike Solitaire with AI Engine</p>
    </div>
  );
};

export default GameHeader;
