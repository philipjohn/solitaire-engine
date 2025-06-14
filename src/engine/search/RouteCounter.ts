
import { GameState } from '../../types/GameState';
import { SolitaireController } from '../SolitaireController';
import { SearchCache } from './SearchCache';
import { MovePrioritization } from './MovePrioritization';

export class RouteCounter {
  static countWinningRoutesOptimized(initialState: GameState, maxStates: number = 1000): number {
    console.log('Starting optimized route counting...');
    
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
      if (visitedStates.has(stateHash)) {
        return visitedStates.get(stateHash)!;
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
      const movesToExplore = MovePrioritization.prioritizeMovesOptimized(legalMoves, state)
        .slice(0, Math.min(8, legalMoves.length));
      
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
    
    console.log(`Total winning routes found: ${totalRoutes}`);
    console.log(`States explored: ${statesExplored}`);
    
    return totalRoutes;
  }
}
