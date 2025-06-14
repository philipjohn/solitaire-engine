
import { Move } from '../../types/Move';
import { SearchNode } from './SearchNode';

export class PathReconstruction {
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
