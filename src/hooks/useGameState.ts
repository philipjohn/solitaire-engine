import { useState, useEffect } from 'react';
import { GameStateFactory, SolitaireController, AStarSearch, Move } from '../engine';
import { GameState } from '../types/GameState';

export const useGameState = () => {
  const [initialGameState, setInitialGameState] = useState<GameState | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [solution, setSolution] = useState<any[] | null>(null);
  const [winningRoutes, setWinningRoutes] = useState<number | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingWinnableGame, setIsLoadingWinnableGame] = useState(true);

  // Function to find a winnable game
  const findWinnableGame = async () => {
    setIsLoadingWinnableGame(true);
    console.log('Searching for a winnable game...');
    
    let attempts = 0;
    const maxAttempts = 10; // Prevent infinite loop
    
    while (attempts < maxAttempts) {
      attempts++;
      console.log(`Attempt ${attempts} to find winnable game...`);
      
      const newGameState = GameStateFactory.createNewGame();
      
      // Check if this game has winning routes
      const routes = AStarSearch.countWinningRoutes(newGameState);
      console.log(`Game attempt ${attempts} has ${routes} winning routes`);
      
      if (routes > 0) {
        console.log(`Found winnable game on attempt ${attempts} with ${routes} routes!`);
        setInitialGameState(newGameState);
        setGameState(newGameState);
        setWinningRoutes(routes);
        
        // Also calculate the solution
        const moves = AStarSearch.aStarSearch(newGameState);
        setSolution(moves);
        console.log('Solution calculated:', moves ? `${moves.length} moves` : 'No solution');
        
        setIsLoadingWinnableGame(false);
        return;
      }
    }
    
    // If we couldn't find a winnable game after max attempts, just use the last one
    console.log(`Could not find winnable game after ${maxAttempts} attempts, using last generated game`);
    const fallbackGame = GameStateFactory.createNewGame();
    setInitialGameState(fallbackGame);
    setGameState(fallbackGame);
    setWinningRoutes(0);
    setSolution(null);
    setIsLoadingWinnableGame(false);
  };

  // Initialize with a winnable game on first load
  useEffect(() => {
    findWinnableGame();
  }, []);

  // Automatically calculate solution when game state changes significantly (but not for new games)
  useEffect(() => {
    if (!gameState || isLoadingWinnableGame) return;
    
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
    gameState?.stock.cards.length, 
    gameState?.draw.cards.length, 
    gameState?.tableau.map(pile => pile.cards.length).join(','), 
    gameState ? Object.values(gameState.foundations).map(pile => pile.cards.length).join(',') : ''
    // Removed isSearching from dependencies to prevent infinite loop
  ]);

  const newGame = async () => {
    setMoveHistory([]);
    setSolution(null);
    setWinningRoutes(null);
    setIsSearching(false);
    await findWinnableGame();
  };

  const restart = () => {
    if (!initialGameState) return;
    
    setGameState(initialGameState);
    setMoveHistory([]);
    // Keep existing solution and routes since we're restarting the same game
  };

  const undo = () => {
    if (moveHistory.length === 0 || !initialGameState) {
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
    if (!gameState) return;
    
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
    isLoadingWinnableGame,
    newGame,
    restart,
    undo,
    applyMoveWithHistory
  };
};
