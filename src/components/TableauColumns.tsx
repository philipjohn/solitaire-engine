import { type Pile, type Piles, TABLEAU_IDS } from "@/engine";
import {
  allowDrop,
  type BoardHandlers,
  isPicked,
  type Pick,
  readDrag,
  startDrag,
} from "./board";
import EmptyPile from "./EmptyPile";
import PlayingCard from "./PlayingCard";

const CARD_HEIGHT = 112;
const FACE_DOWN_OFFSET = 8;
const FACE_UP_OFFSET = 24;

/** How far down the column the card at `index` sits. */
function offsetOf(pile: Pile, index: number): number {
  const faceDown = Math.min(index, pile.faceDown);
  return faceDown * FACE_DOWN_OFFSET + (index - faceDown) * FACE_UP_OFFSET;
}

interface TableauColumnsProps {
  piles: Piles;
  pick: Pick | null;
  handlers: BoardHandlers;
}

const TableauColumns = ({ piles, pick, handlers }: TableauColumnsProps) => (
  <div className="tableau">
    {TABLEAU_IDS.map((id) => {
      const pile = piles[id];
      const height = CARD_HEIGHT + offsetOf(pile, pile.cards.length);
      return (
        <div key={id} className="tableau__column">
          <div
            className="tableau__stack"
            data-testid={`pile-${id}`}
            style={{ minHeight: `${String(height)}px` }}
            onClick={() => {
              handlers.onPileClick(id);
            }}
            onDragOver={allowDrop}
            onDrop={(e) => {
              const dropped = readDrag(e);
              if (dropped) handlers.onDrop(dropped, id);
            }}
          >
            {pile.cards.length === 0 ? (
              <EmptyPile>K</EmptyPile>
            ) : (
              pile.cards.map((card, index) => {
                const faceUp = index >= pile.faceDown;
                return (
                  <PlayingCard
                    key={index}
                    card={card}
                    faceUp={faceUp}
                    selected={isPicked(pick, id, index)}
                    style={{
                      position: "absolute",
                      top: `${String(offsetOf(pile, index))}px`,
                      zIndex: index + 10,
                    }}
                    onClick={() => {
                      handlers.onCardClick(id, index);
                    }}
                    onDragStart={
                      faceUp
                        ? (e) => {
                            startDrag(e, { from: id, index });
                          }
                        : undefined
                    }
                  />
                );
              })
            )}
          </div>
        </div>
      );
    })}
  </div>
);

export default TableauColumns;
