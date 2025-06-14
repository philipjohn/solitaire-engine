import { GameState } from '../types/GameState';
import { Move } from '../types/Move';
import { SolitaireController } from './SolitaireController';
import { PriorityQueue } from '../utils/PriorityQueue';

interface SearchNode {
  state: GameState;
  gCost: number; // Cost from start
  hCost: number; // Heuristic cost to goal
  fCost: number; // Total cost (g + h)
  parent: SearchNode | null;
  move: Move | null;
}

export class AStarSearch {
  // Memoization cache for state evaluations
  private static heuristicCache = new Map<string, number>();
  private static routeCache = new Map<string, number>();
  
  // Clear caches periodically to prevent memory leaks
  private static lastClearTime = Date.now();
  private static readonly CACHE_CLEAR_INTERVAL = 60000; // 1 minute
  
  static aStarSearch(initialState: GameState): Move[] | null {
    // For backwards compatibility, we'll use the synchronous version
    return this.aStarSearchSync(initialState, 5000);
  }
  
  static async aStarSearchOptimized(initialState: GameState, maxIterations: number = 5000): Promise<Move[] | null> {
    console.log('Starting optimized A* search...');
    
    this.clearCachesIfNeeded();
    
    // If already won, return empty solution
    if (SolitaireController.isWinState(initialState)) {
      console.log('Initial state is already a win state');
      return [];
    }

    const openSet = new PriorityQueue<SearchNode>();
    const closedSet = new Set<string>();
    const visitedStates = new Map<string, number>();
    
    const startNode: SearchNode = {
      state: initialState,
      gCost: 0,
      hCost: this.getCachedHeuristic(initialState),
      fCost: 0,
      parent: null,
      move: null
    };
    startNode.fCost = startNode.gCost + startNode.hCost;
    
    openSet.enqueue(startNode, startNode.fCost);
    
    let iterations = 0;
    let bestScore = startNode.hCost;
    let stagnantIterations = 0;
    const maxStagnantIterations = Math.min(500, maxIterations / 10);
    
    console.log(`Initial heuristic score: ${startNode.hCost}`);
    
    while (!openSet.isEmpty() && iterations < maxIterations) {
      iterations++;
      
      // Yield control periodically to prevent UI blocking
      if (iterations % 100 === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      
      const currentNode = openSet.dequeue();
      if (!currentNode) break;
      
      const stateHash = SolitaireController.hashState(currentNode.state);
      
      // Skip if we've already processed this state with a better path
      if (visitedStates.has(stateHash)) {
        const previousGCost = visitedStates.get(stateHash)!;
        if (currentNode.gCost >= previousGCost) {
          continue;
        }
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
        console.log(`Early termination: no progress for ${maxStagnantIterations} iterations`);
        break;
      }
      
      // Check if we've reached the goal
      if (SolitaireController.isWinState(currentNode.state)) {
        console.log(`Solution found in ${iterations} iterations!`);
        return this.reconstructPath(currentNode);
      }
      
      // Generate and prioritize moves more efficiently
      const legalMoves = SolitaireController.getLegalMoves(currentNode.state);
      const prioritizedMoves = this.prioritizeMovesOptimized(legalMoves, currentNode.state);
      
      // Limit number of moves explored per node to prevent explosion
      const movesToExplore = prioritizedMoves.slice(0, Math.min(10, prioritizedMoves.length));
      
      for (const move of movesToExplore) {
        const newState = SolitaireController.applyMove(currentNode.state, move);
        const newStateHash = SolitaireController.hashState(newState);
        
        // Skip if already visited with better path
        if (visitedStates.has(newStateHash)) {
          const previousGCost = visitedStates.get(newStateHash)!;
          if (currentNode.gCost + 1 >= previousGCost) {
            continue;
          }
        }
        
        const gCost = currentNode.gCost + 1;
        const hCost = this.getCachedHeuristic(newState);
        const fCost = gCost + hCost;
        
        const successorNode: SearchNode = {
          state: newState,
          gCost,
          hCost,
          fCost,
          parent: currentNode,
          move
        };
        
        openSet.enqueue(successorNode, fCost);
      }
    }
    
    console.log(`Search completed after ${iterations} iterations. No solution found.`);
    console.log(`States explored: ${closedSet.size}`);
    console.log(`Best score achieved: ${bestScore}`);
    
    return null;
  }

  // Synchronous version for backwards compatibility
  static aStarSearchSync(initialState: GameState, maxIterations: number = 5000): Move[] | null {
    console.log('Starting synchronous A* search...');
    
    this.clearCachesIfNeeded();
    
    // If already won, return empty solution
    if (SolitaireController.isWinState(initialState)) {
      console.log('Initial state is already a win state');
      return [];
    }

    const openSet = new PriorityQueue<SearchNode>();
    const closedSet = new Set<string>();
    const visitedStates = new Map<string, number>();
    
    const startNode: SearchNode = {
      state: initialState,
      gCost: 0,
      hCost: this.getCachedHeuristic(initialState),
      fCost: 0,
      parent: null,
      move: null
    };
    startNode.fCost = startNode.gCost + startNode.hCost;
    
    openSet.enqueue(startNode, startNode.fCost);
    
    let iterations = 0;
    let bestScore = startNode.hCost;
    let stagnantIterations = 0;
    const maxStagnantIterations = Math.min(500, maxIterations / 10);
    
    console.log(`Initial heuristic score: ${startNode.hCost}`);
    
    while (!openSet.isEmpty() && iterations < maxIterations) {
      iterations++;
      
      const currentNode = openSet.dequeue();
      if (!currentNode) break;
      
      const stateHash = SolitaireController.hashState(currentNode.state);
      
      // Skip if we've already processed this state with a better path
      if (visitedStates.has(stateHash)) {
        const previousGCost = visitedStates.get(stateHash)!;
        if (currentNode.gCost >= previousGCost) {
          continue;
        }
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
        console.log(`Early termination: no progress for ${maxStagnantIterations} iterations`);
        break;
      }
      
      // Check if we've reached the goal
      if (SolitaireController.isWinState(currentNode.state)) {
        console.log(`Solution found in ${iterations} iterations!`);
        return this.reconstructPath(currentNode);
      }
      
      // Generate and prioritize moves more efficiently
      const legalMoves = SolitaireController.getLegalMoves(currentNode.state);
      const prioritizedMoves = this.prioritizeMovesOptimized(legalMoves, currentNode.state);
      
      // Limit number of moves explored per node to prevent explosion
      const movesToExplore = prioritizedMoves.slice(0, Math.min(10, prioritizedMoves.length));
      
      for (const move of movesToExplore) {
        const newState = SolitaireController.applyMove(currentNode.state, move);
        const newStateHash = SolitaireController.hashState(newState);
        
        // Skip if already visited with better path
        if (visitedStates.has(newStateHash)) {
          const previousGCost = visitedStates.get(newStateHash)!;
          if (currentNode.gCost + 1 >= previousGCost) {
            continue;
          }
        }
        
        const gCost = currentNode.gCost + 1;
        const hCost = this.getCachedHeuristic(newState);
        const fCost = gCost + hCost;
        
        const successorNode: SearchNode = {
          state: newState,
          gCost,
          hCost,
          fCost,
          parent: currentNode,
          move
        };
        
        openSet.enqueue(successorNode, fCost);
      }
    }
    
    console.log(`Search completed after ${iterations} iterations. No solution found.`);
    console.log(`States explored: ${closedSet.size}`);
    console.log(`Best score achieved: ${bestScore}`);
    
    return null;
  }

  static countWinningRoutes(initialState: GameState): number {
    return this.countWinningRoutesOptimized(initialState, 2000);
  }

  // Optimized route counting with limits and memoization
  static countWinningRoutesOptimized(initialState: GameState, maxStates: number = 1000): number {
    console.log('Starting optimized route counting...');
    
    this.clearCachesIfNeeded();
    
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
      if (this.routeCache.has(stateHash)) {
        return this.routeCache.get(stateHash)!;
      }
      
      // If already calculated in this run, return cached result
      if (visitedStates.has(stateHash)) {
        return visitedStates.get(stateHash)!;
      }
      
      // If this is a win state, we found one route
      if (SolitaireController.isWinState(state)) {
        visitedStates.set(stateHash, 1);
        this.routeCache.set(stateHash, 1);
        return 1;
      }
      
      let routesFromThisState = 0;
      const legalMoves = SolitaireController.getLegalMoves(state);
      
      // Limit moves explored to prevent explosion
      const movesToExplore = this.prioritizeMovesOptimized(legalMoves, state)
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
      this.routeCache.set(stateHash, routesFromThisState);
      return routesFromThisState;
    };
    
    const totalRoutes = exploreRoutes(initialState, 0);
    
    console.log(`Total winning routes found: ${totalRoutes}`);
    console.log(`States explored: ${statesExplored}`);
    
    return totalRoutes;
  }
  
  private static getCachedHeuristic(state: GameState): number {
    const hash = SolitaireController.hashState(state);
    if (this.heuristicCache.has(hash)) {
      return this.heuristicCache.get(hash)!;
    }
    
    const heuristic = SolitaireController.evaluateHeuristic(state);
    this.heuristicCache.set(hash, heuristic);
    return heuristic;
  }
  
  private static clearCachesIfNeeded(): void {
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
  
  private static prioritizeMovesOptimized(moves: Move[], state: GameState): Move[] {
    // More efficient move prioritization
    return moves.sort((a, b) => {
      const aScore = this.scoreMoveImportanceOptimized(a, state);
      const bScore = this.scoreMoveImportanceOptimized(b, state);
      return bScore - aScore;
    });
  }
  
  private static scoreMoveImportanceOptimized(move: Move, state: GameState): number {
    let score = 0;
    
    // Heavily prioritize foundation moves
    if (move.to.location.startsWith('FOUNDATION_')) {
      score += 1000;
    }
    
    // Prioritize moves that reveal face-down cards
    if (move.from.location === 'TABLEAU') {
      const column = state.tableau[move.from.column];
      const remainingCards = column.cards.slice(0, move.from.position);
      if (remainingCards.length > 0 && !remainingCards[remainingCards.length - 1].faceUp) {
        score += 500;
      }
    }
    
    // Prefer moves involving higher-value cards
    if (move.cards.length > 0) {
      score += move.cards[0].rank * 10;
    }
    
    // Prefer moves that create empty tableau spaces
    if (move.from.location === 'TABLEAU') {
      const column = state.tableau[move.from.column];
      if (move.from.position === 0 && column.cards.length === move.cards.length) {
        score += 200; // This will create an empty space
      }
    }
    
    return score;
  }
  
  static reconstructPath(goalNode: SearchNode): Move[] {
    const path: Move[] = [];
    let currentNode: SearchNode | null = goalNode;
    
    while (currentNode && currentNode.move) {
      path.unshift(currentNode.move);
      currentNode = currentNode.parent;
    }
    
    console.log(`Solution path reconstructed with ${path.length} moves`);
    return path;
  }
}
