
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameState } from '../types/GameState';
import { SolitaireController } from '../engine';

interface AIAssistantProps {
  gameState: GameState;
  isSearching: boolean;
  isWin: boolean;
  solution: any[] | null;
}

const AIAssistant = ({ gameState, isSearching, isWin, solution }: AIAssistantProps) => {
  const getSolutionText = () => {
    if (isWin) {
      return 'Game Won!';
    }
    if (isSearching) {
      return 'Calculating...';
    }
    if (solution === null) {
      return 'Analyzing...';
    }
    if (solution.length === 0) {
      return 'No solution found';
    }
    return `${solution.length} moves to win`;
  };

  const getSolutionColor = () => {
    if (isWin) return 'text-green-400';
    if (isSearching || solution === null) return 'text-yellow-400';
    if (solution && solution.length === 0) return 'text-red-400';
    if (solution && solution.length > 0) return 'text-green-400';
    return 'text-red-400';
  };

  return (
    <Card className="bg-white/10 border-white/20 text-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">AI Assistant</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          <div className="text-sm space-y-1">
            <div className="flex justify-between">
              <span>Legal Moves:</span>
              <span className="font-semibold">
                {SolitaireController.getLegalMoves(gameState).length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Solution:</span>
              <span className={`font-semibold ${getSolutionColor()}`}>
                {getSolutionText()}
              </span>
            </div>
            {isWin && (
              <div className="text-green-400 text-center text-sm mt-2 font-semibold">
                🎉 Congratulations! 🎉
              </div>
            )}
            {isSearching && (
              <div className="text-yellow-400 text-center text-xs mt-2">
                Analyzing game state...
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIAssistant;
