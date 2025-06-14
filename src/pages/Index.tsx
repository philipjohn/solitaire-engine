
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameStateFactory, SolitaireController, AStarSearch } from '../engine';

const Index = () => {
  const [gameState, setGameState] = useState(() => GameStateFactory.createNewGame());
  const [solution, setSolution] = useState<any[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const newGame = () => {
    setGameState(GameStateFactory.createNewGame());
    setSolution(null);
  };

  const findSolution = async () => {
    setIsSearching(true);
    try {
      // Run A* search in a timeout to prevent UI blocking
      setTimeout(() => {
        const moves = AStarSearch.aStarSearch(gameState);
        setSolution(moves);
        setIsSearching(false);
      }, 100);
    } catch (error) {
      console.error('Search failed:', error);
      setIsSearching(false);
    }
  };

  const getGameStats = () => {
    const tableauCards = gameState.tableau.reduce((sum, pile) => sum + pile.cards.length, 0);
    const foundationCards = Object.values(gameState.foundations).reduce((sum, pile) => sum + pile.cards.length, 0);
    const stockCards = gameState.stock.cards.length;
    const drawCards = gameState.draw.cards.length;
    
    return { tableauCards, foundationCards, stockCards, drawCards };
  };

  const stats = getGameStats();
  const isWin = SolitaireController.isWinState(gameState);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-800 to-green-900 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">Solitaire Engine</h1>
          <p className="text-xl text-green-100">A* Search-Powered Solitaire Game Engine</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Game Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Tableau Cards:</span>
                  <span className="font-semibold">{stats.tableauCards}</span>
                </div>
                <div className="flex justify-between">
                  <span>Foundation Cards:</span>
                  <span className="font-semibold">{stats.foundationCards}</span>
                </div>
                <div className="flex justify-between">
                  <span>Stock Cards:</span>
                  <span className="font-semibold">{stats.stockCards}</span>
                </div>
                <div className="flex justify-between">
                  <span>Draw Cards:</span>
                  <span className="font-semibold">{stats.drawCards}</span>
                </div>
              </div>
              {isWin && (
                <div className="mt-4 p-2 bg-green-100 text-green-800 rounded text-center font-semibold">
                  🎉 Game Won! 🎉
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Game Control</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={newGame} className="w-full">
                New Game
              </Button>
              <Button 
                onClick={findSolution} 
                disabled={isSearching || isWin}
                variant="outline"
                className="w-full"
              >
                {isSearching ? 'Searching...' : 'Find Solution'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Heuristic Score:</span>
                  <span className="font-semibold">
                    {SolitaireController.evaluateHeuristic(gameState)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Legal Moves:</span>
                  <span className="font-semibold">
                    {SolitaireController.getLegalMoves(gameState).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Solution Found:</span>
                  <span className="font-semibold">
                    {solution ? `${solution.length} moves` : 'None'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Game Board</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 mb-4">
              {gameState.tableau.map((pile, index) => (
                <div key={index} className="bg-green-700 p-2 rounded min-h-[100px]">
                  <div className="text-white text-sm font-semibold mb-2">
                    Column {index + 1}
                  </div>
                  <div className="space-y-1">
                    {pile.cards.map((card, cardIndex) => (
                      <div
                        key={cardIndex}
                        className={`text-xs p-1 rounded ${
                          card.faceUp 
                            ? 'bg-white text-black' 
                            : 'bg-blue-900 text-white'
                        }`}
                      >
                        {card.faceUp ? card.toString() : '???'}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-gray-700 p-2 rounded">
                <div className="text-white text-sm font-semibold mb-2">Stock</div>
                <div className="text-white text-xs">{stats.stockCards} cards</div>
              </div>
              
              <div className="bg-gray-700 p-2 rounded">
                <div className="text-white text-sm font-semibold mb-2">Draw</div>
                <div className="text-white text-xs">
                  {gameState.draw.getTopCard()?.toString() || 'Empty'}
                </div>
              </div>

              {Object.entries(gameState.foundations).map(([location, pile]) => (
                <div key={location} className="bg-yellow-700 p-2 rounded">
                  <div className="text-white text-sm font-semibold mb-2">
                    {location.split('_')[1]}
                  </div>
                  <div className="text-white text-xs">
                    {pile.getTopCard()?.toString() || 'Empty'}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;
