import {
  FOUNDATION_IDS,
  FOUNDATION_SUIT,
  type Piles,
  suitColour,
} from "@/engine";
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
import SuitIcon from "./SuitIcon";

interface FoundationPilesProps {
  piles: Piles;
  pick: Pick | null;
  handlers: BoardHandlers;
}

const FoundationPiles = ({ piles, pick, handlers }: FoundationPilesProps) => (
  <div className="pile-row">
    {FOUNDATION_IDS.map((id) => {
      const cards = piles[id].cards;
      const index = cards.length - 1;
      const top = cards[index];
      const suit = FOUNDATION_SUIT[id];
      return (
        <div
          key={id}
          data-testid={`pile-${id}`}
          onClick={() => {
            handlers.onPileClick(id);
          }}
          onDragOver={allowDrop}
          onDrop={(e) => {
            const dropped = readDrag(e);
            if (dropped) handlers.onDrop(dropped, id);
          }}
        >
          {top === undefined ? (
            <EmptyPile>
              <span className={`suit--${suitColour(suit)}`}>
                <SuitIcon suit={suit} size={20} />
              </span>
            </EmptyPile>
          ) : (
            <PlayingCard
              card={top}
              faceUp
              selected={isPicked(pick, id, index)}
              onClick={() => {
                handlers.onCardClick(id, index);
              }}
              onDragStart={(e) => {
                startDrag(e, { from: id, index });
              }}
            />
          )}
        </div>
      );
    })}
  </div>
);

export default FoundationPiles;
