
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameStateFactory, SolitaireController, AStarSearch } from '../engine';
import { Undo, RotateCcw } from 'lucide-react';

const Index = () => {
  const [gameState, setGameState] = useState(() => GameStateFactory.createNewGame());
  const [solution, setSolution] = useState<any[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const newGame = () => {
    setGameState(GameStateFactory.createNewGame());
    setSolution(null);
  };

  const restart = () => {
    // For now, restart is the same as new game
    newGame();
  };

  const undo = () => {
    // TODO: Implement undo functionality
    console.log('Undo clicked - to be implemented');
  };

  const findSolution = async () => {
    setIsSearching(true);
    try {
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
    <div className="min-h-screen bg-gradient-to-br from-green-800 to-green-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Solitaire</h1>
          <p className="text-green-100">Klondike Solitaire with AI Engine</p>
        </div>

        {/* Game Board */}
        <div className="bg-green-700 rounded-lg p-6 mb-6 shadow-2xl">
          {/* Top Row: Stock, Draw, and Foundation Piles */}
          <div className="flex justify-between items-start mb-8">
            {/* Left Side: Stock and Draw */}
            <div className="flex gap-4">
              {/* Stock Pile */}
              <div className="w-20 h-28 bg-green-800 border-2 border-green-600 rounded-lg flex items-center justify-center relative">
                <div className="text-white text-xs font-semibold">Stock</div>
                {gameState.stock.cards.length > 0 && (
                  <div className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {gameState.stock.cards.length}
                  </div>
                )}
              </div>

              {/* Draw Pile */}
              <div className="w-20 h-28 bg-green-800 border-2 border-green-600 rounded-lg flex items-center justify-center relative">
                {gameState.draw.getTopCard() ? (
                  <div className="bg-white rounded p-1 text-center text-xs font-bold">
                    {gameState.draw.getTopCard()?.toString()}
                  </div>
                ) : (
                  <div className="text-white text-xs font-semibold">Draw</div>
                )}
              </div>
            </div>

            {/* Right Side: Foundation Piles */}
            <div className="flex gap-4">
              {/* Hearts Foundation */}
              <div className="w-20 h-28 bg-red-800 border-2 border-red-600 rounded-lg flex flex-col items-center justify-center">
                <div className="text-white text-xs font-semibold mb-1">♥</div>
                <div className="text-white text-xs">
                  {gameState.foundations.FOUNDATION_HEARTS.getTopCard()?.toString() || 'A'}
                </div>
              </div>

              {/* Diamonds Foundation */}
              <div className="w-20 h-28 bg-red-800 border-2 border-red-600 rounded-lg flex flex-col items-center justify-center">
                <div className="text-white text-xs font-semibold mb-1">♦</div>
                <div className="text-white text-xs">
                  {gameState.foundations.FOUNDATION_DIAMONDS.getTopCard()?.toString() || 'A'}
                </div>
              </div>

              {/* Clubs Foundation */}
              <div className="w-20 h-28 bg-gray-800 border-2 border-gray-600 rounded-lg flex flex-col items-center justify-center">
                <div className="text-white text-xs font-semibold mb-1">♣</div>
                <div className="text-white text-xs">
                  {gameState.foundations.FOUNDATION_CLUBS.getTopCard()?.toString() || 'A'}
                </div>
              </div>

              {/* Spades Foundation */}
              <div className="w-20 h-28 bg-gray-800 border-2 border-gray-600 rounded-lg flex flex-col items-center justify-center">
                <div className="text-white text-xs font-semibold mb-1">♠</div>
                <div className="text-white text-xs">
                  {gameState.foundations.FOUNDATION_SPADES.getTopCard()?.toString() || 'A'}
                </div>
              </div>
            </div>
          </div>

          {/* Tableau Columns */}
          <div className="grid grid-cols-7 gap-3">
            {gameState.tableau.map((pile, index) => (
              <div key={index} className="min-h-32">
                <div className="text-white text-sm font-semibold mb-2 text-center">
                  {index + 1}
                </div>
                <div className="space-y-1">
                  {pile.cards.length === 0 ? (
                    <div className="w-20 h-28 bg-green-800 border-2 border-green-600 rounded-lg border-dashed flex items-center justify-center">
                      <div className="text-green-400 text-xs">K</div>
                    </div>
                  ) : (
                    pile.cards.map((card, cardIndex) => (
                      <div
                        key={cardIndex}
                        className={`w-20 h-8 rounded flex items-center justify-center text-xs font-bold ${
                          card.faceUp 
                            ? 'bg-white text-black border border-gray-300' 
                            : 'bg-blue-900 text-white border border-blue-700'
                        }`}
                        style={{ 
                          marginTop: cardIndex === 0 ? '0' : '-20px',
                          position: 'relative',
                          zIndex: cardIndex
                        }}
                      >
                        {card.faceUp ? card.toString() : '???'}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4 mb-6">
          <Button 
            onClick={undo} 
            variant="outline" 
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <Undo className="w-4 h-4 mr-2" />
            Undo
          </Button>
          <Button 
            onClick={restart} 
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Restart
          </Button>
          <Button 
            onClick={newGame}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            New Game
          </Button>
        </div>

        {/* Stats and AI Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-white/10 border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Game Stats</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2 text-sm">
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

          <Card className="bg-white/10 border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">AI Assistant</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                <Button 
                  onClick={findSolution} 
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
        </div>
      </div>
    </div>
  );
};

export default Index;
