
import { useState, useEffect } from 'react';
import { GameStateFactory, SolitaireController, AStarSearch, Move } from '../engine';
import { GameState } from '../types/GameState';

export const useGameState = () => {
  const [initialGameState, setInitialGameState] = useState(() => GameStateFactory.createNewGame());
  const [gameState, setGameState] = useState(() => initialGameState);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [solution, setSolution] = useState<any[] | null>(null);
  const [winningRoutes, setWinningRoutes] = useState<number | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Automatically calculate solution when game state changes significantly
  useEffect(() => {
    const calculateSolutionAutomatically = async () => {
      if (isSearching) {
        console.log('Search already in progress, skipping...');
        return;
      }
      
      // Don't recalculate if we already have a solution and the game isn't significantly different
      if (solution !== null && winningRoutes !== null) {
        console.log('Solution and routes already exist, skipping recalculation...');
        return;
      }
      
      setIsSearching(true);
      console.log('Auto-calculating solution and winning routes...');
      
      // Use setTimeout to prevent blocking the UI
      setTimeout(() => {
        try {
          // First get a single solution path
          const moves = AStarSearch.aStarSearch(gameState);
          setSolution(moves);
          console.log('Auto-solution calculated:', moves ? `${moves.length} moves` : 'No solution');
          
          // Then count all possible winning routes
          const routes = AStarSearch.countWinningRoutes(gameState);
          setWinningRoutes(routes);
          console.log('Winning routes calculated:', routes);
        } catch (error) {
          console.error('Auto-solution/routes calculation failed:', error);
          setSolution(null);
          setWinningRoutes(null);
        } finally {
          setIsSearching(false);
        }
      }, 100);
    };

    calculateSolutionAutomatically();
  }, [
    gameState.stock.cards.length, 
    gameState.draw.cards.length, 
    gameState.tableau.map(pile => pile.cards.length).join(','), 
    Object.values(gameState.foundations).map(pile => pile.cards.length).join(',')
    // Removed isSearching from dependencies to prevent infinite loop
  ]);

  const newGame = () => {
    const newGameState = GameStateFactory.createNewGame();
    setInitialGameState(newGameState);
    setGameState(newGameState);
    setMoveHistory([]);
    setSolution(null);
    setWinningRoutes(null);
    setIsSearching(false);
  };

  const restart = () => {
    newGame();
  };

  const undo = () => {
    if (moveHistory.length === 0) {
      console.log('No moves to undo');
      return;
    }

    const newHistory = moveHistory.slice(0, -1);
    
    // Start from the original initial game state and replay all moves except the last one
    let newState = SolitaireController.cloneState(initialGameState);
    for (const move of newHistory) {
      newState = SolitaireController.applyMove(newState, move);
    }
    
    setGameState(newState);
    setMoveHistory(newHistory);
    // Clear solution and routes when state changes via undo
    setSolution(null);
    setWinningRoutes(null);
    console.log('Undid move, remaining moves:', newHistory.length);
  };

  const applyMoveWithHistory = (move: Move) => {
    const newState = SolitaireController.applyMove(gameState, move);
    setGameState(newState);
    
    // Only add regular gameplay moves to history, not cycling moves
    if (!(move.from.location === 'DRAW' && move.to.location === 'STOCK')) {
      setMoveHistory(prev => [...prev, move]);
    }
    
    // Clear solution and routes when state changes via move
    setSolution(null);
    setWinningRoutes(null);
  };

  return {
    gameState,
    moveHistory,
    solution,
    winningRoutes,
    isSearching,
    newGame,
    restart,
    undo,
    applyMoveWithHistory
  };
};
