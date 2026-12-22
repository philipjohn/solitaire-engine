import { GameState } from "../types/GameState";
import { SolitaireController } from "../SolitaireController";

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- legacy static-only API, kept unchanged until #32 deletes legacy/
export class SearchCache {
  private static heuristicCache = new Map<string, number>();
  private static routeCache = new Map<string, number>();
  private static lastClearTime = Date.now();
  private static readonly CACHE_CLEAR_INTERVAL = 60000; // 1 minute

  static getCachedHeuristic(state: GameState): number {
    const hash = SolitaireController.hashState(state);
    const cached = this.heuristicCache.get(hash);
    if (cached !== undefined) {
      return cached;
    }

    const heuristic = SolitaireController.evaluateHeuristic(state);
    this.heuristicCache.set(hash, heuristic);
    return heuristic;
  }

  static getCachedRoutes(stateHash: string): number | undefined {
    return this.routeCache.get(stateHash);
  }

  static setCachedRoutes(stateHash: string, routes: number): void {
    this.routeCache.set(stateHash, routes);
  }

  static clearCachesIfNeeded(): void {
    const now = Date.now();
    if (now - this.lastClearTime > this.CACHE_CLEAR_INTERVAL) {
      // Clear caches if they get too large to prevent memory leaks
      if (this.heuristicCache.size > 1000) {
        this.heuristicCache.clear();
      }
      if (this.routeCache.size > 500) {
        this.routeCache.clear();
      }
      this.lastClearTime = now;
    }
  }
}
