import { useState, useEffect } from 'react';
import { GameStateFactory, SolitaireController, AStarSearch, Move, CardPosition, Locations, Card } from '../engine';
import GameHeader from '../components/GameHeader';
import GameBoard from '../components/GameBoard';
import GameActions from '../components/GameActions';
import GameStats from '../components/GameStats';
import AIAssistant from '../components/AIAssistant';
import HeuristicPanel from '../components/HeuristicPanel';

const Index = () => {
  const [gameState, setGameState] = useState(() => GameStateFactory.createNewGame());
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [solution, setSolution] = useState<any[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [draggedCard, setDraggedCard] = useState<any>(null);

  // Automatically calculate solution when game state changes significantly
  useEffect(() => {
    const calculateSolutionAutomatically = async () => {
      if (isSearching) return;
      
      setIsSearching(true);
      console.log('Auto-calculating solution...');
      
      // Use setTimeout to prevent blocking the UI
      setTimeout(() => {
        try {
          const moves = AStarSearch.aStarSearch(gameState);
          setSolution(moves);
          console.log('Auto-solution calculated:', moves ? `${moves.length} moves` : 'No solution');
        } catch (error) {
          console.error('Auto-solution calculation failed:', error);
          setSolution(null);
        } finally {
          setIsSearching(false);
        }
      }, 100);
    };

    calculateSolutionAutomatically();
  }, [gameState.stock.cards.length, gameState.draw.cards.length, gameState.tableau.map(pile => pile.cards.length).join(','), Object.values(gameState.foundations).map(pile => pile.cards.length).join(',')]);

  const newGame = () => {
    const newGameState = GameStateFactory.createNewGame();
    setGameState(newGameState);
    setMoveHistory([]);
    setSolution(null);
    setIsSearching(false);
  };

  const restart = () => {
    // For now, restart is the same as new game
    newGame();
  };

  const undo = () => {
    if (moveHistory.length === 0) {
      console.log('No moves to undo');
      return;
    }

    // Get the last move and remove it from history
    const lastMove = moveHistory[moveHistory.length - 1];
    const newHistory = moveHistory.slice(0, -1);
    
    // Recreate the game state by replaying all moves except the last one
    let newState = GameStateFactory.createNewGame();
    for (const move of newHistory) {
      newState = SolitaireController.applyMove(newState, move);
    }
    
    setGameState(newState);
    setMoveHistory(newHistory);
    console.log('Undid move:', lastMove);
  };

  const applyMoveWithHistory = (move: Move) => {
    const newState = SolitaireController.applyMove(gameState, move);
    setGameState(newState);
    setMoveHistory(prev => [...prev, move]);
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
        applyMoveWithHistory(matchingMove);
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
    // If stock is empty, cycle draw cards back to stock
    if (gameState.stock.cards.length === 0 && gameState.draw.cards.length > 0) {
      console.log('Cycling draw cards back to stock');
      const newState = SolitaireController.cloneState(gameState);
      
      // Move all draw cards back to stock (face down) and clear draw pile
      newState.stock.cards = [...gameState.draw.cards].reverse().map(card => {
        return new Card(card.rank, card.suit, Locations.STOCK, 0, false);
      });
      newState.draw.cards = [];
      
      setGameState(newState);
      return;
    }

    // Get legal moves and find stock to draw move
    const legalMoves = SolitaireController.getLegalMoves(gameState);
    const stockMove = legalMoves.find(move => 
      move.from.location === Locations.STOCK && move.to.location === Locations.DRAW
    );
    
    if (stockMove) {
      console.log('Drawing card from stock');
      applyMoveWithHistory(stockMove);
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
