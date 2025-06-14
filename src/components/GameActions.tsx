
import { Button } from '@/components/ui/button';
import { Undo, RotateCcw } from 'lucide-react';

interface GameActionsProps {
  onUndo: () => void;
  onRestart: () => void;
  onNewGame: () => void;
  canUndo: boolean;
}

const GameActions = ({ onUndo, onRestart, onNewGame, canUndo }: GameActionsProps) => {
  return (
    <div className="flex justify-center gap-4 mb-6">
      <Button 
        onClick={onUndo} 
        variant="outline" 
        className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        disabled={!canUndo}
      >
        <Undo className="w-4 h-4 mr-2" />
        Undo
      </Button>
      <Button 
        onClick={onRestart} 
        variant="outline"
        className="bg-white/10 border-white/20 text-white hover:bg-white/20"
      >
        <RotateCcw className="w-4 h-4 mr-2" />
        Restart
      </Button>
      <Button 
        onClick={onNewGame}
        className="bg-blue-600 hover:bg-blue-700 text-white"
      >
        New Game
      </Button>
    </div>
  );
};

export default GameActions;
