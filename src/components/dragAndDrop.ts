import type { Suits } from "../engine/legacy/types/enums";

export type DragSource =
  { source: "draw" } | { source: "tableau"; column: number; cardIndex: number };

export type DropTarget =
  { target: "foundation"; suit: Suits } | { target: "tableau"; column: number };
