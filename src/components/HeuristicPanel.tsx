
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameState } from '../types/GameState';
import { SolitaireController } from '../engine';

interface HeuristicPanelProps {
  gameState: GameState;
}

const HeuristicPanel = ({ gameState }: HeuristicPanelProps) => {
  return (
    <Card className="bg-white/10 border-white/20 text-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Heuristic</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-center">
          <div className="text-2xl font-bold mb-2">
            {SolitaireController.evaluateHeuristic(gameState)}
          </div>
          <div className="text-sm text-gray-300">
            Current Score
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default HeuristicPanel;
