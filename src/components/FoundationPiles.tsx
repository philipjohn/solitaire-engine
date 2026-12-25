import { FOUNDATION_IDS, FOUNDATION_SUIT, suitColour } from "@/engine";
import { type BoardProps, isPicked, startDrag, targetProps } from "./board";
import EmptyPile from "./EmptyPile";
import PlayingCard from "./PlayingCard";
import SuitIcon from "./SuitIcon";

const FoundationPiles = ({ piles, pick, handlers }: BoardProps) => (
  <div className="pile-row">
    {FOUNDATION_IDS.map((id) => {
      const cards = piles[id].cards;
      const index = cards.length - 1;
      const top = cards[index];
      const suit = FOUNDATION_SUIT[id];
      return (
        <div key={id} {...targetProps(id, handlers)}>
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
