import { useState, useEffect, useCallback, useMemo } from "react";
import {
  GameStateFactory,
  SolitaireController,
  AStarSearch,
  Move,
} from "../engine/legacy";
import { GameState } from "../engine/legacy/types/GameState";

export const useGameState = () => {
  const [initialGameState, setInitialGameState] = useState<GameState | null>(
    null,
  );
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [solution, setSolution] = useState<any[] | null>(null);
  const [winningRoutes, setWinningRoutes] = useState<number | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingWinnableGame, setIsLoadingWinnableGame] = useState(true);

  // Memoize game state hash for performance
  const gameStateHash = useMemo(() => {
    return gameState ? SolitaireController.hashState(gameState) : null;
  }, [gameState]);

  // Function to find a winnable game with optimizations
  const findWinnableGame = useCallback(async () => {
    setIsLoadingWinnableGame(true);
    console.log("Searching for a winnable game...");

    let attempts = 0;
    const maxAttempts = 5; // Reduced from 10 to speed up initial load

    while (attempts < maxAttempts) {
      attempts++;
      console.log(`Attempt ${attempts} to find winnable game...`);

      const newGameState = GameStateFactory.createNewGame();

      // Quick heuristic check first - if the game looks very difficult, skip it
      const heuristic = SolitaireController.evaluateHeuristic(newGameState);
      if (heuristic < -30) {
        // Skip games that look very unpromising
        console.log(`Skipping game with poor heuristic: ${heuristic}`);
        continue;
      }

      // Check if this game has winning routes with limited exploration
      const routes = AStarSearch.countWinningRoutesOptimized(
        newGameState,
        1000,
      ); // Limit exploration
      console.log(`Game attempt ${attempts} has ${routes} winning routes`);

      if (routes > 0) {
        console.log(
          `Found winnable game on attempt ${attempts} with ${routes} routes!`,
        );
        setInitialGameState(newGameState);
        setGameState(newGameState);
        setWinningRoutes(routes);

        // Calculate solution in background with timeout
        setTimeout(async () => {
          const moves = await AStarSearch.aStarSearchOptimized(newGameState);
          setSolution(moves);
          console.log(
            "Solution calculated:",
            moves ? `${moves.length} moves` : "No solution",
          );
        }, 100);

        setIsLoadingWinnableGame(false);
        return;
      }
    }

    // If we couldn't find a winnable game, just use the last generated one
    console.log(
      `Could not find winnable game after ${maxAttempts} attempts, using fallback`,
    );
    const fallbackGame = GameStateFactory.createNewGame();
    setInitialGameState(fallbackGame);
    setGameState(fallbackGame);
    setWinningRoutes(0);
    setSolution(null);
    setIsLoadingWinnableGame(false);
  }, []);

  // Initialize with a winnable game on first load
  useEffect(() => {
    findWinnableGame();
  }, [findWinnableGame]);

  // Debounced solution calculation to prevent excessive recalculation
  useEffect(() => {
    if (!gameState || isLoadingWinnableGame || isSearching) return;

    // Don't recalculate if we already have results for this state
    if (solution !== null && winningRoutes !== null) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setIsSearching(true);
      console.log("Auto-calculating solution and winning routes...");

      // Use optimized search with limits
      setTimeout(async () => {
        try {
          const moves = await AStarSearch.aStarSearchOptimized(gameState);
          setSolution(moves);
          console.log(
            "Auto-solution calculated:",
            moves ? `${moves.length} moves` : "No solution",
          );

          const routes = AStarSearch.countWinningRoutesOptimized(
            gameState,
            500,
          ); // Limit exploration for auto-calc
          setWinningRoutes(routes);
          console.log("Winning routes calculated:", routes);
        } catch (error) {
          console.error("Auto-solution/routes calculation failed:", error);
          setSolution(null);
          setWinningRoutes(null);
        } finally {
          setIsSearching(false);
        }
      }, 50);
    }, 300); // Debounce by 300ms

    return () => clearTimeout(timeoutId);
  }, [gameStateHash, isLoadingWinnableGame, isSearching]);

  const newGame = useCallback(async () => {
    setMoveHistory([]);
    setSolution(null);
    setWinningRoutes(null);
    setIsSearching(false);
    await findWinnableGame();
  }, [findWinnableGame]);

  const restart = useCallback(() => {
    if (!initialGameState) return;

    setGameState(initialGameState);
    setMoveHistory([]);
    // Keep existing solution and routes since we're restarting the same game
  }, [initialGameState]);

  const undo = useCallback(() => {
    if (moveHistory.length === 0 || !initialGameState) {
      console.log("No moves to undo");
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
    console.log("Undid move, remaining moves:", newHistory.length);
  }, [moveHistory, initialGameState]);

  const applyMoveWithHistory = useCallback(
    (move: Move) => {
      if (!gameState) return;

      const newState = SolitaireController.applyMove(gameState, move);
      setGameState(newState);

      // Only add regular gameplay moves to history, not cycling moves
      if (!(move.from.location === "DRAW" && move.to.location === "STOCK")) {
        setMoveHistory((prev) => [...prev, move]);
      }

      // Clear solution and routes when state changes via move
      setSolution(null);
      setWinningRoutes(null);
    },
    [gameState],
  );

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
    applyMoveWithHistory,
  };
};
