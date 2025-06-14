
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameState } from '../types/GameState';
import { SolitaireController } from '../engine';

interface AIAssistantProps {
  gameState: GameState;
  onFindSolution: () => void;
  isSearching: boolean;
  isWin: boolean;
  solution: any[] | null;
}

const AIAssistant = ({ gameState, onFindSolution, isSearching, isWin, solution }: AIAssistantProps) => {
  const getSolutionText = () => {
    if (isWin) {
      return 'Game Won!';
    }
    if (isSearching) {
      return 'Searching...';
    }
    if (solution === null) {
      return 'Click "Find Solution" to analyze';
    }
    if (solution.length === 0) {
      return 'No solution found';
    }
    return `${solution.length} moves`;
  };

  const getSolutionColor = () => {
    if (isWin) return 'text-green-400';
    if (solution === null) return 'text-gray-400';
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
          <Button 
            onClick={onFindSolution} 
            disabled={isSearching || isWin}
            variant="outline"
            className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            {isSearching ? 'Searching...' : isWin ? 'Game Complete' : 'Find Solution'}
          </Button>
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
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIAssistant;
