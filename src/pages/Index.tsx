
import { useState } from 'react';
import { GameStateFactory, SolitaireController, AStarSearch, Move, CardPosition, Locations } from '../engine';
import GameHeader from '../components/GameHeader';
import GameBoard from '../components/GameBoard';
import GameActions from '../components/GameActions';
import GameStats from '../components/GameStats';
import AIAssistant from '../components/AIAssistant';
import HeuristicPanel from '../components/HeuristicPanel';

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

    try {
      // Get all legal moves from current state
      const legalMoves = SolitaireController.getLegalMoves(gameState);
      
      // Find a matching move based on the drag/drop action
      const matchingMove = legalMoves.find(move => {
        // Check if this move matches what the user is trying to do
        return isMatchingMove(move, draggedCard, targetInfo);
      });

      if (matchingMove) {
        console.log('Applying move:', matchingMove);
        const newState = SolitaireController.applyMove(gameState, matchingMove);
        setGameState(newState);
      } else {
        console.log('Invalid move - no legal move found for this action');
      }
    } catch (error) {
      console.error('Error applying move:', error);
    }
    
    setDraggedCard(null);
  };

  const isMatchingMove = (move: Move, draggedCard: any, targetInfo: any): boolean => {
    const { card, sourceInfo } = draggedCard;
    
    // Check if the card being moved matches
    if (move.cards.length === 0 || move.cards[0].rank !== card.rank || move.cards[0].suit !== card.suit) {
      return false;
    }

    // Check source location match
    if (sourceInfo.source === 'tableau' && move.from.location !== Locations.TABLEAU) {
      return false;
    }
    if (sourceInfo.source === 'draw' && move.from.location !== Locations.DRAW) {
      return false;
    }
    if (sourceInfo.source === 'tableau' && move.from.column !== sourceInfo.column) {
      return false;
    }

    // Check target location match
    if (targetInfo.target === 'foundation') {
      const foundationLocation = getFoundationLocation(targetInfo.suit);
      return move.to.location === foundationLocation;
    }
    
    if (targetInfo.target === 'tableau') {
      return move.to.location === Locations.TABLEAU && move.to.column === targetInfo.column;
    }

    return false;
  };

  const getFoundationLocation = (suit: string): Locations => {
    switch (suit) {
      case 'HEARTS': return Locations.FOUNDATION_HEARTS;
      case 'DIAMONDS': return Locations.FOUNDATION_DIAMONDS;
      case 'CLUBS': return Locations.FOUNDATION_CLUBS;
      case 'SPADES': return Locations.FOUNDATION_SPADES;
      default: throw new Error('Invalid suit');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleStockClick = () => {
    // Get legal moves and find stock to draw move
    const legalMoves = SolitaireController.getLegalMoves(gameState);
    const stockMove = legalMoves.find(move => 
      move.from.location === Locations.STOCK && move.to.location === Locations.DRAW
    );
    
    if (stockMove) {
      console.log('Drawing card from stock');
      const newState = SolitaireController.applyMove(gameState, stockMove);
      setGameState(newState);
    } else {
      console.log('No cards in stock to draw');
    }
  };

  const isWin = SolitaireController.isWinState(gameState);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-800 to-green-900 p-4">
      <div className="max-w-7xl mx-auto">
        <GameHeader />

        <GameBoard 
          gameState={gameState}
          onStockClick={handleStockClick}
          onCardDragStart={handleCardDragStart}
          onCardDrop={handleCardDrop}
          onDragOver={handleDragOver}
        />

        <GameActions 
          onUndo={undo}
          onRestart={restart}
          onNewGame={newGame}
        />

        {/* Stats and AI Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <GameStats gameState={gameState} isWin={isWin} />
          <AIAssistant 
            gameState={gameState}
            onFindSolution={findSolution}
            isSearching={isSearching}
            isWin={isWin}
            solution={solution}
          />
          <HeuristicPanel gameState={gameState} />
        </div>
      </div>
    </div>
  );
};

export default Index;
