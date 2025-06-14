
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameState } from '../types/GameState';

interface GameStatsProps {
  gameState: GameState;
  moveCount: number;
  isWin: boolean;
}

const GameStats = ({ gameState, moveCount, isWin }: GameStatsProps) => {
  const getGameStats = () => {
    const tableauCards = gameState.tableau.reduce((sum, pile) => sum + pile.cards.length, 0);
    const foundationCards = Object.values(gameState.foundations).reduce((sum, pile) => sum + pile.cards.length, 0);
    const stockCards = gameState.stock.cards.length;
    const drawCards = gameState.draw.cards.length;
    
    return { tableauCards, foundationCards, stockCards, drawCards };
  };

  const stats = getGameStats();

  return (
    <Card className="bg-white/10 border-white/20 text-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Game Stats</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Moves:</span>
            <span className="font-semibold">{moveCount}</span>
          </div>
          <div className="flex justify-between">
            <span>Tableau:</span>
            <span className="font-semibold">{stats.tableauCards}</span>
          </div>
          <div className="flex justify-between">
            <span>Foundation:</span>
            <span className="font-semibold">{stats.foundationCards}</span>
          </div>
          <div className="flex justify-between">
            <span>Stock:</span>
            <span className="font-semibold">{stats.stockCards}</span>
          </div>
          <div className="flex justify-between">
            <span>Draw:</span>
            <span className="font-semibold">{stats.drawCards}</span>
          </div>
        </div>
        {isWin && (
          <div className="mt-4 p-2 bg-green-500 text-white rounded text-center font-semibold">
            🎉 You Won! 🎉
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GameStats;
