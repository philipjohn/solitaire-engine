import { isPileId, type PileId, type Piles } from "@/engine";

/** The cards picked up: those of `from` from `index` up. */
export interface Pick {
  readonly from: PileId;
  readonly index: number;
}

/** What every part of the board is drawn from. */
export interface BoardProps {
  piles: Piles;
  /** The game's draw count, which is how many waste cards are fanned out. */
  drawCount: 1 | 3;
  pick: Pick | null;
  handlers: BoardHandlers;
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
  const match = /^(\w+):(\d+)$/.exec(e.dataTransfer.getData(DRAG_TYPE));
  const from = match?.[1];
  if (match === null || !isPileId(from)) return undefined;
  return { from, index: Number(match[2]) };
}

/** Makes a pile a target: picked cards are played onto it by click or drop. */
export function targetProps(pile: PileId, handlers: BoardHandlers) {
  return {
    "data-testid": `pile-${pile}`,
    onClick: () => {
      handlers.onPileClick(pile);
    },
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    },
    onDrop: (e: React.DragEvent) => {
      const dropped = readDrag(e);
      if (dropped) handlers.onDrop(dropped, pile);
    },
  };
}

export function isPicked(
  pick: Pick | null,
  pile: PileId,
  index: number,
): boolean {
  return pick?.from === pile && index >= pick.index;
}
