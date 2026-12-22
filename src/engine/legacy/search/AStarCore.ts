import { GameState } from "../types/GameState";
import { Move } from "../types/Move";
import { SolitaireController } from "../SolitaireController";
import { PriorityQueue } from "../utils/PriorityQueue";
import { SearchNode } from "./SearchNode";
import { SearchCache } from "./SearchCache";
import { MovePrioritization } from "./MovePrioritization";
import { PathReconstruction } from "./PathReconstruction";

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- legacy static-only API, kept unchanged until #32 deletes legacy/
export class AStarCore {
  static async aStarSearchOptimized(
    initialState: GameState,
    maxIterations = 5000,
  ): Promise<Move[] | null> {
    console.log("Starting optimized A* search...");

    SearchCache.clearCachesIfNeeded();

    // If already won, return empty solution
    if (SolitaireController.isWinState(initialState)) {
      console.log("Initial state is already a win state");
      return [];
    }

    const openSet = new PriorityQueue<SearchNode>();
    const closedSet = new Set<string>();
    const visitedStates = new Map<string, number>();

    const startNode: SearchNode = {
      state: initialState,
      gCost: 0,
      hCost: SearchCache.getCachedHeuristic(initialState),
      fCost: 0,
      parent: null,
      move: null,
    };
    startNode.fCost = startNode.gCost + startNode.hCost;

    openSet.enqueue(startNode, startNode.fCost);

    let iterations = 0;
    let bestScore = startNode.hCost;
    let stagnantIterations = 0;
    const maxStagnantIterations = Math.min(500, maxIterations / 10);

    console.log(`Initial heuristic score: ${String(startNode.hCost)}`);

    while (!openSet.isEmpty() && iterations < maxIterations) {
      iterations++;

      // Yield control periodically to prevent UI blocking
      if (iterations % 100 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      const currentNode = openSet.dequeue();
      if (!currentNode) break;

      const stateHash = SolitaireController.hashState(currentNode.state);

      // Skip if we've already processed this state with a better path
      const previousGCost = visitedStates.get(stateHash);
      if (previousGCost !== undefined && currentNode.gCost >= previousGCost) {
        continue;
      }

      visitedStates.set(stateHash, currentNode.gCost);
      closedSet.add(stateHash);

      // Check for progress with more aggressive pruning
      if (currentNode.hCost > bestScore) {
        bestScore = currentNode.hCost;
        stagnantIterations = 0;
      } else {
        stagnantIterations++;
      }

      // Early termination if no progress
      if (stagnantIterations > maxStagnantIterations) {
        console.log(
          `Early termination: no progress for ${String(maxStagnantIterations)} iterations`,
        );
        break;
      }

      // Check if we've reached the goal
      if (SolitaireController.isWinState(currentNode.state)) {
        console.log(`Solution found in ${String(iterations)} iterations!`);
        return PathReconstruction.reconstructPath(currentNode);
      }

      // Generate and prioritize moves more efficiently
      const legalMoves = SolitaireController.getLegalMoves(currentNode.state);
      const prioritizedMoves = MovePrioritization.prioritizeMovesOptimized(
        legalMoves,
        currentNode.state,
      );

      // Limit number of moves explored per node to prevent explosion
      const movesToExplore = prioritizedMoves.slice(
        0,
        Math.min(10, prioritizedMoves.length),
      );

      for (const move of movesToExplore) {
        const newState = SolitaireController.applyMove(currentNode.state, move);
        const newStateHash = SolitaireController.hashState(newState);

        // Skip if already visited with better path
        const previousGCost = visitedStates.get(newStateHash);
        if (
          previousGCost !== undefined &&
          currentNode.gCost + 1 >= previousGCost
        ) {
          continue;
        }

        const gCost = currentNode.gCost + 1;
        const hCost = SearchCache.getCachedHeuristic(newState);
        const fCost = gCost + hCost;

        const successorNode: SearchNode = {
          state: newState,
          gCost,
          hCost,
          fCost,
          parent: currentNode,
          move,
        };

        openSet.enqueue(successorNode, fCost);
      }
    }

    console.log(
      `Search completed after ${String(iterations)} iterations. No solution found.`,
    );
    console.log(`States explored: ${String(closedSet.size)}`);
    console.log(`Best score achieved: ${String(bestScore)}`);

    return null;
  }

  static aStarSearchSync(
    initialState: GameState,
    maxIterations = 5000,
  ): Move[] | null {
    console.log("Starting synchronous A* search...");

    SearchCache.clearCachesIfNeeded();

    // If already won, return empty solution
    if (SolitaireController.isWinState(initialState)) {
      console.log("Initial state is already a win state");
      return [];
    }

    const openSet = new PriorityQueue<SearchNode>();
    const closedSet = new Set<string>();
    const visitedStates = new Map<string, number>();

    const startNode: SearchNode = {
      state: initialState,
      gCost: 0,
      hCost: SearchCache.getCachedHeuristic(initialState),
      fCost: 0,
      parent: null,
      move: null,
    };
    startNode.fCost = startNode.gCost + startNode.hCost;

    openSet.enqueue(startNode, startNode.fCost);

    let iterations = 0;
    let bestScore = startNode.hCost;
    let stagnantIterations = 0;
    const maxStagnantIterations = Math.min(500, maxIterations / 10);

    console.log(`Initial heuristic score: ${String(startNode.hCost)}`);

    while (!openSet.isEmpty() && iterations < maxIterations) {
      iterations++;

      const currentNode = openSet.dequeue();
      if (!currentNode) break;

      const stateHash = SolitaireController.hashState(currentNode.state);

      // Skip if we've already processed this state with a better path
      const previousGCost = visitedStates.get(stateHash);
      if (previousGCost !== undefined && currentNode.gCost >= previousGCost) {
        continue;
      }

      visitedStates.set(stateHash, currentNode.gCost);
      closedSet.add(stateHash);

      // Check for progress with more aggressive pruning
      if (currentNode.hCost > bestScore) {
        bestScore = currentNode.hCost;
        stagnantIterations = 0;
      } else {
        stagnantIterations++;
      }

      // Early termination if no progress
      if (stagnantIterations > maxStagnantIterations) {
        console.log(
          `Early termination: no progress for ${String(maxStagnantIterations)} iterations`,
        );
        break;
      }

      // Check if we've reached the goal
      if (SolitaireController.isWinState(currentNode.state)) {
        console.log(`Solution found in ${String(iterations)} iterations!`);
        return PathReconstruction.reconstructPath(currentNode);
      }

      // Generate and prioritize moves more efficiently
      const legalMoves = SolitaireController.getLegalMoves(currentNode.state);
      const prioritizedMoves = MovePrioritization.prioritizeMovesOptimized(
        legalMoves,
        currentNode.state,
      );

      // Limit number of moves explored per node to prevent explosion
      const movesToExplore = prioritizedMoves.slice(
        0,
        Math.min(10, prioritizedMoves.length),
      );

      for (const move of movesToExplore) {
        const newState = SolitaireController.applyMove(currentNode.state, move);
        const newStateHash = SolitaireController.hashState(newState);

        // Skip if already visited with better path
        const previousGCost = visitedStates.get(newStateHash);
        if (
          previousGCost !== undefined &&
          currentNode.gCost + 1 >= previousGCost
        ) {
          continue;
        }

        const gCost = currentNode.gCost + 1;
        const hCost = SearchCache.getCachedHeuristic(newState);
        const fCost = gCost + hCost;

        const successorNode: SearchNode = {
          state: newState,
          gCost,
          hCost,
          fCost,
          parent: currentNode,
          move,
        };

        openSet.enqueue(successorNode, fCost);
      }
    }

    console.log(
      `Search completed after ${String(iterations)} iterations. No solution found.`,
    );
    console.log(`States explored: ${String(closedSet.size)}`);
    console.log(`Best score achieved: ${String(bestScore)}`);

    return null;
  }
}
