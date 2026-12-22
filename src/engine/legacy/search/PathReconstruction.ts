import { Move } from "../types/Move";
import { SearchNode } from "./SearchNode";

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- legacy static-only API, kept unchanged until #32 deletes legacy/
export class PathReconstruction {
  static reconstructPath(goalNode: SearchNode): Move[] {
    const path: Move[] = [];
    let currentNode: SearchNode | null = goalNode;

    while (currentNode?.move) {
      path.unshift(currentNode.move);
      currentNode = currentNode.parent;
    }

    console.log(
      `Solution path reconstructed with ${String(path.length)} moves`,
    );
    return path;
  }
}
