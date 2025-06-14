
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
            {isSearching ? 'Searching...' : 'Find Solution'}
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
              <span className="font-semibold">
                {solution ? `${solution.length} moves` : 'None'}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIAssistant;
