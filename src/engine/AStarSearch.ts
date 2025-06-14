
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
    const maxIterations = 5000; // Reduced for performance
    let bestScore = startNode.hCost;
    
    console.log(`Initial heuristic score: ${startNode.hCost}`);
    
    while (!openSet.isEmpty() && iterations < maxIterations) {
      iterations++;
      
      const currentNode = openSet.dequeue();
      if (!currentNode) break;
      
      const stateHash = SolitaireController.hashState(currentNode.state);
      
      if (closedSet.has(stateHash)) {
        continue;
      }
      
      closedSet.add(stateHash);
      
      // Track progress
      if (currentNode.hCost > bestScore) {
        bestScore = currentNode.hCost;
        console.log(`Progress: iteration ${iterations}, best score: ${bestScore}`);
      }
      
      // Check if we've reached the goal
      if (SolitaireController.isWinState(currentNode.state)) {
        console.log(`Solution found in ${iterations} iterations!`);
        return this.reconstructPath(currentNode);
      }
      
      // Generate successors
      const legalMoves = SolitaireController.getLegalMoves(currentNode.state);
      
      for (const move of legalMoves) {
        const newState = SolitaireController.applyMove(currentNode.state, move);
        const newStateHash = SolitaireController.hashState(newState);
        
        if (closedSet.has(newStateHash)) {
          continue;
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
    
    // No solution found
    return null;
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
