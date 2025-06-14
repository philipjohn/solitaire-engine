
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameState } from '../types/GameState';
import { SolitaireController } from '../engine';

interface AIAssistantProps {
  gameState: GameState;
  isSearching: boolean;
  isWin: boolean;
  solution: any[] | null;
  winningRoutes: number | null;
}

const AIAssistant = ({ gameState, isSearching, isWin, solution, winningRoutes }: AIAssistantProps) => {
  const getSolutionText = () => {
    if (isWin) {
      return 'Game Won!';
    }
    if (isSearching) {
      return 'Calculating...';
    }
    // Only show "Analyzing..." if we haven't received a solution result yet
    // Once we have a result (null or array), we should display it
    if (solution === null) {
      return 'No solution found';
    }
    if (solution && solution.length === 0) {
      return 'Already solved!';
    }
    if (solution && solution.length > 0) {
      if (winningRoutes !== null) {
        return `${winningRoutes} winning routes`;
      }
      return `${solution.length} moves to win`;
    }
    // This should only show during initial load before first search
    return 'Analyzing...';
  };

  const getSolutionColor = () => {
    if (isWin) return 'text-green-400';
    if (isSearching) return 'text-yellow-400';
    if (solution === null) return 'text-red-400';
    if (solution && solution.length === 0) return 'text-green-400';
    if (solution && solution.length > 0) return 'text-green-400';
    return 'text-yellow-400';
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
            {solution && solution.length > 0 && winningRoutes !== null && (
              <div className="flex justify-between text-xs text-gray-300">
                <span>Shortest Path:</span>
                <span>{solution.length} moves</span>
              </div>
            )}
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
