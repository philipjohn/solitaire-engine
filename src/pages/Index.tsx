
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GameStateFactory, SolitaireController, AStarSearch } from '../engine';
import { Undo, RotateCcw } from 'lucide-react';
import { Suits } from '../types/enums';
import PlayingCard from '../components/PlayingCard';
import FoundationPile from '../components/FoundationPile';

const Index = () => {
  const [gameState, setGameState] = useState(() => GameStateFactory.createNewGame());
  const [solution, setSolution] = useState<any[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [draggedCard, setDraggedCard] = useState<any>(null);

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

  const handleCardDragStart = (e: React.DragEvent, card: any, sourceInfo: any) => {
    console.log('Drag started:', card, sourceInfo);
    setDraggedCard({ card, sourceInfo });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCardDrop = (e: React.DragEvent, targetInfo: any) => {
    e.preventDefault();
    console.log('Drop attempted:', draggedCard, targetInfo);
    
    if (!draggedCard) return;

    // TODO: Implement move validation and state update logic
    // This would involve checking if the move is legal using SolitaireController.getLegalMoves
    // and then applying the move using SolitaireController.applyMove
    
    setDraggedCard(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleStockClick = () => {
    // TODO: Implement stock to draw move
    console.log('Stock clicked - implement draw card');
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
              <div className="relative" onClick={handleStockClick}>
                <PlayingCard 
                  faceDown={gameState.stock.cards.length > 0}
                  placeholder={gameState.stock.cards.length === 0}
                  placeholderText="Stock"
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                />
              </div>

              {/* Draw Pile */}
              <div>
                <PlayingCard 
                  card={gameState.draw.getTopCard() || undefined}
                  placeholder={!gameState.draw.getTopCard()}
                  placeholderText="Draw"
                  draggable={!!gameState.draw.getTopCard()}
                  onDragStart={(e) => gameState.draw.getTopCard() && handleCardDragStart(e, gameState.draw.getTopCard(), { source: 'draw' })}
                  className={gameState.draw.getTopCard() ? "cursor-move" : ""}
                />
              </div>
            </div>

            {/* Right Side: Foundation Piles */}
            <div className="flex gap-4">
              <div 
                onDrop={(e) => handleCardDrop(e, { target: 'foundation', suit: Suits.HEARTS })}
                onDragOver={handleDragOver}
              >
                <FoundationPile 
                  suit={Suits.HEARTS} 
                  topCard={gameState.foundations.FOUNDATION_HEARTS.getTopCard() || undefined} 
                />
              </div>
              <div 
                onDrop={(e) => handleCardDrop(e, { target: 'foundation', suit: Suits.DIAMONDS })}
                onDragOver={handleDragOver}
              >
                <FoundationPile 
                  suit={Suits.DIAMONDS} 
                  topCard={gameState.foundations.FOUNDATION_DIAMONDS.getTopCard() || undefined} 
                />
              </div>
              <div 
                onDrop={(e) => handleCardDrop(e, { target: 'foundation', suit: Suits.CLUBS })}
                onDragOver={handleDragOver}
              >
                <FoundationPile 
                  suit={Suits.CLUBS} 
                  topCard={gameState.foundations.FOUNDATION_CLUBS.getTopCard() || undefined} 
                />
              </div>
              <div 
                onDrop={(e) => handleCardDrop(e, { target: 'foundation', suit: Suits.SPADES })}
                onDragOver={handleDragOver}
              >
                <FoundationPile 
                  suit={Suits.SPADES} 
                  topCard={gameState.foundations.FOUNDATION_SPADES.getTopCard() || undefined} 
                />
              </div>
            </div>
          </div>

          {/* Tableau Columns */}
          <div className="grid grid-cols-7 gap-2 px-2">
            {gameState.tableau.map((pile, index) => {
              const maxCards = Math.max(...gameState.tableau.map(p => p.cards.length));
              const minHeight = Math.max(112, 112 + (maxCards - 1) * 20); // Card height + stacking offset
              
              return (
                <div key={index} className="flex flex-col items-center">
                  <div className="text-white text-sm font-semibold mb-2 text-center">
                    {index + 1}
                  </div>
                  <div 
                    className="relative w-20" 
                    style={{ minHeight: `${minHeight}px` }}
                    onDrop={(e) => handleCardDrop(e, { target: 'tableau', column: index })}
                    onDragOver={handleDragOver}
                  >
                    {pile.cards.length === 0 ? (
                      <PlayingCard placeholder placeholderText="K" />
                    ) : (
                      pile.cards.map((card, cardIndex) => (
                        <PlayingCard
                          key={cardIndex}
                          card={card}
                          className={`absolute ${card.faceUp ? 'cursor-move' : ''}`}
                          style={{ 
                            top: `${cardIndex * 20}px`,
                            zIndex: cardIndex
                          }}
                          draggable={card.faceUp}
                          onDragStart={(e) => card.faceUp && handleCardDragStart(e, card, { source: 'tableau', column: index, cardIndex })}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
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
