import { isPileId, type PileId } from "@/engine";

/** The cards picked up: those of `from` from `index` up. */
export interface Pick {
  readonly from: PileId;
  readonly index: number;
}

/** What the board reports back to the page. */
export interface BoardHandlers {
  onStockClick: () => void;
  /** A card was clicked: `index` is its position in the pile. */
  onCardClick: (pile: PileId, index: number) => void;
  /** A pile's empty space was clicked. */
  onPileClick: (pile: PileId) => void;
  onDrop: (pick: Pick, to: PileId) => void;
}

const DRAG_TYPE = "text/plain";

export function startDrag(e: React.DragEvent, pick: Pick): void {
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData(DRAG_TYPE, `${pick.from}:${String(pick.index)}`);
}

/** The pick being dropped, or `undefined` if the drag isn't one of ours. */
export function readDrag(e: React.DragEvent): Pick | undefined {
  const [from, index] = e.dataTransfer.getData(DRAG_TYPE).split(":");
  const position = Number(index);
  if (!isPileId(from) || !Number.isInteger(position)) return undefined;
  return { from, index: position };
}

/** Lets a pile accept drops. */
export function allowDrop(e: React.DragEvent): void {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
}

export function isPicked(
  pick: Pick | null,
  pile: PileId,
  index: number,
): boolean {
  return pick?.from === pile && index >= pick.index;
}
