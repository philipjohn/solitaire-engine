import { GameState } from "./types/GameState";
import { Move } from "./types/Move";
import { AStarCore } from "./search/AStarCore";
import { RouteCounter } from "./search/RouteCounter";
import { PathReconstruction } from "./search/PathReconstruction";

// Re-export SearchNode for backwards compatibility
export type { SearchNode } from "./search/SearchNode";

export class AStarSearch {
  // Main search methods
  static aStarSearch(initialState: GameState): Move[] | null {
    // For backwards compatibility, we'll use the synchronous version
    return AStarCore.aStarSearchSync(initialState, 5000);
  }

  static async aStarSearchOptimized(
    initialState: GameState,
    maxIterations: number = 5000,
  ): Promise<Move[] | null> {
    return AStarCore.aStarSearchOptimized(initialState, maxIterations);
  }

  // Route counting methods
  static countWinningRoutes(initialState: GameState): number {
    return RouteCounter.countWinningRoutesOptimized(initialState, 2000);
  }

  static countWinningRoutesOptimized(
    initialState: GameState,
    maxStates: number = 1000,
  ): number {
    return RouteCounter.countWinningRoutesOptimized(initialState, maxStates);
  }

  // Path reconstruction method (kept for backwards compatibility)
  static reconstructPath = PathReconstruction.reconstructPath;
}
