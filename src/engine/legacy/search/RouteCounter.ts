import { GameState } from "../types/GameState";
import { SolitaireController } from "../SolitaireController";
import { SearchCache } from "./SearchCache";
import { MovePrioritization } from "./MovePrioritization";

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- legacy static-only API, kept unchanged until #32 deletes legacy/
export class RouteCounter {
  static countWinningRoutesOptimized(
    initialState: GameState,
    maxStates = 1000,
  ): number {
    console.log("Starting optimized route counting...");

    SearchCache.clearCachesIfNeeded();

    if (SolitaireController.isWinState(initialState)) {
      return 1;
    }

    const visitedStates = new Map<string, number>();
    let statesExplored = 0;

    const exploreRoutes = (state: GameState, depth: number): number => {
      // Prevent infinite recursion and limit exploration
      if (depth > 50 || statesExplored >= maxStates) return 0;

      statesExplored++;

      const stateHash = SolitaireController.hashState(state);

      // Check cache first
      const cachedResult = SearchCache.getCachedRoutes(stateHash);
      if (cachedResult !== undefined) {
        return cachedResult;
      }

      // If already calculated in this run, return cached result
      const visitedResult = visitedStates.get(stateHash);
      if (visitedResult !== undefined) {
        return visitedResult;
      }

      // If this is a win state, we found one route
      if (SolitaireController.isWinState(state)) {
        visitedStates.set(stateHash, 1);
        SearchCache.setCachedRoutes(stateHash, 1);
        return 1;
      }

      let routesFromThisState = 0;
      const legalMoves = SolitaireController.getLegalMoves(state);

      // Limit moves explored to prevent explosion
      const movesToExplore = MovePrioritization.prioritizeMovesOptimized(
        legalMoves,
        state,
      ).slice(0, Math.min(8, legalMoves.length));

      // Explore each possible move
      for (const move of movesToExplore) {
        if (statesExplored >= maxStates) break;

        const newState = SolitaireController.applyMove(state, move);
        const routesFromNewState = exploreRoutes(newState, depth + 1);
        routesFromThisState += routesFromNewState;
      }

      // Cache the result
      visitedStates.set(stateHash, routesFromThisState);
      SearchCache.setCachedRoutes(stateHash, routesFromThisState);
      return routesFromThisState;
    };

    const totalRoutes = exploreRoutes(initialState, 0);

    console.log(`Total winning routes found: ${String(totalRoutes)}`);
    console.log(`States explored: ${String(statesExplored)}`);

    return totalRoutes;
  }
}
