
interface GameHeaderProps {
  onNewGame: () => void;
  onRestart: () => void;
}

const GameHeader = ({ onNewGame, onRestart }: GameHeaderProps) => {
  return (
    <div className="text-center mb-6">
      <h1 className="text-3xl font-bold text-white mb-2">Solitaire</h1>
      <p className="text-green-100">Klondike Solitaire with AI Engine</p>
    </div>
  );
};

export default GameHeader;
