
import { GameState } from '../../types/GameState';
import { Move } from '../../types/Move';

export interface SearchNode {
  state: GameState;
  gCost: number; // Cost from start
  hCost: number; // Heuristic cost to goal
  fCost: number; // Total cost (g + h)
  parent: SearchNode | null;
  move: Move | null;
}
