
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
  static aStarSearch(initialState: GameState): Move[] | null {
    console.log('Starting A* search...');
    
    // If already won, return empty solution
    if (SolitaireController.isWinState(initialState)) {
      console.log('Initial state is already a win state');
      return [];
    }

    const openSet = new PriorityQueue<SearchNode>();
    const closedSet = new Set<string>();
    const visitedStates = new Map<string, number>(); // Track visited states with their g-cost
    
    const startNode: SearchNode = {
      state: initialState,
      gCost: 0,
      hCost: SolitaireController.evaluateHeuristic(initialState),
      fCost: 0,
      parent: null,
      move: null
    };
    startNode.fCost = startNode.gCost + startNode.hCost;
    
    openSet.enqueue(startNode, startNode.fCost);
    
    let iterations = 0;
    const maxIterations = 10000; // Increased limit
    let bestScore = startNode.hCost;
    let stagnantIterations = 0;
    const maxStagnantIterations = 1000;
    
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
      
      // Check for progress
      if (currentNode.hCost > bestScore) {
        bestScore = currentNode.hCost;
        stagnantIterations = 0;
        console.log(`Progress: iteration ${iterations}, best score: ${bestScore}`);
      } else {
        stagnantIterations++;
      }
      
      // Early termination if no progress for too long
      if (stagnantIterations > maxStagnantIterations) {
        console.log(`Early termination: no progress for ${maxStagnantIterations} iterations`);
        break;
      }
      
      // Check if we've reached the goal
      if (SolitaireController.isWinState(currentNode.state)) {
        console.log(`Solution found in ${iterations} iterations!`);
        return this.reconstructPath(currentNode);
      }
      
      // Generate successors with better pruning
      const legalMoves = SolitaireController.getLegalMoves(currentNode.state);
      
      // Prioritize moves that seem more promising
      const prioritizedMoves = this.prioritizeMoves(legalMoves, currentNode.state);
      
      for (const move of prioritizedMoves) {
        const newState = SolitaireController.applyMove(currentNode.state, move);
        const newStateHash = SolitaireController.hashState(newState);
        
        // Skip if we've already visited this state with a better path
        if (visitedStates.has(newStateHash)) {
          const previousGCost = visitedStates.get(newStateHash)!;
          if (currentNode.gCost + 1 >= previousGCost) {
            continue;
          }
        }
        
        const gCost = currentNode.gCost + 1; // Each move has cost 1
        const hCost = SolitaireController.evaluateHeuristic(newState);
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
    
    // No solution found within reasonable time/space constraints
    return null;
  }

  // New method to count all possible winning routes
  static countWinningRoutes(initialState: GameState): number {
    console.log('Starting route counting search...');
    
    // If already won, there's 1 way (already there)
    if (SolitaireController.isWinState(initialState)) {
      console.log('Initial state is already a win state');
      return 1;
    }

    const visitedStates = new Map<string, number>(); // Track visited states and their route counts
    let totalRoutes = 0;
    
    const exploreRoutes = (state: GameState, depth: number): number => {
      // Prevent infinite recursion
      if (depth > 100) return 0;
      
      const stateHash = SolitaireController.hashState(state);
      
      // If we've already calculated routes for this state, return cached result
      if (visitedStates.has(stateHash)) {
        return visitedStates.get(stateHash)!;
      }
      
      // If this is a win state, we found one route
      if (SolitaireController.isWinState(state)) {
        visitedStates.set(stateHash, 1);
        return 1;
      }
      
      let routesFromThisState = 0;
      const legalMoves = SolitaireController.getLegalMoves(state);
      
      // Explore each possible move
      for (const move of legalMoves) {
        const newState = SolitaireController.applyMove(state, move);
        const routesFromNewState = exploreRoutes(newState, depth + 1);
        routesFromThisState += routesFromNewState;
      }
      
      // Cache the result
      visitedStates.set(stateHash, routesFromThisState);
      return routesFromThisState;
    };
    
    totalRoutes = exploreRoutes(initialState, 0);
    
    console.log(`Total winning routes found: ${totalRoutes}`);
    console.log(`States explored: ${visitedStates.size}`);
    
    return totalRoutes;
  }
  
  private static prioritizeMoves(moves: Move[], state: GameState): Move[] {
    // Sort moves to prioritize foundation moves and revealing face-down cards
    return moves.sort((a, b) => {
      const aScore = this.scoreMoveImportance(a, state);
      const bScore = this.scoreMoveImportance(b, state);
      return bScore - aScore; // Higher score first
    });
  }
  
  private static scoreMoveImportance(move: Move, state: GameState): number {
    let score = 0;
    
    // Prioritize moves to foundations
    if (move.to.location.startsWith('FOUNDATION_')) {
      score += 100;
    }
    
    // Prioritize moves that reveal face-down cards
    if (move.from.location === 'TABLEAU') {
      const column = state.tableau[move.from.column];
      const remainingCards = column.cards.slice(0, move.from.position);
      if (remainingCards.length > 0 && !remainingCards[remainingCards.length - 1].faceUp) {
        score += 50;
      }
    }
    
    // Slightly prefer moves involving higher-value cards
    if (move.cards.length > 0) {
      score += move.cards[0].rank;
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
