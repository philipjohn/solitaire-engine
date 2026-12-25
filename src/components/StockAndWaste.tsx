import type { Piles } from "@/engine";
import { type BoardHandlers, isPicked, type Pick, startDrag } from "./board";
import EmptyPile from "./EmptyPile";
import PlayingCard from "./PlayingCard";

/** How many waste cards are fanned out, as a draw 3 turns them. */
const FANNED = 3;

interface StockAndWasteProps {
  piles: Piles;
  pick: Pick | null;
  handlers: BoardHandlers;
}

const StockAndWaste = ({ piles, pick, handlers }: StockAndWasteProps) => {
  const { stock, waste } = piles;
  const top = stock.cards[stock.cards.length - 1];
  const first = Math.max(waste.cards.length - FANNED, 0);
  const topIndex = waste.cards.length - 1;

  return (
    <div className="pile-row">
      <div
        className="stock is-clickable"
        data-testid="pile-stock"
        onClick={handlers.onStockClick}
      >
        {top === undefined ? (
          <EmptyPile>↻</EmptyPile>
        ) : (
          <PlayingCard card={top} faceUp={false} />
        )}
      </div>

      <div
        className="draw-pile"
        data-testid="pile-waste"
        onClick={() => {
          handlers.onPileClick("waste");
        }}
      >
        {waste.cards.length === 0 ? (
          <EmptyPile />
        ) : (
          waste.cards.slice(first).map((card, offset) => {
            const index = first + offset;
            const isTop = index === topIndex;
            return (
              <PlayingCard
                key={index}
                card={card}
                faceUp
                selected={isPicked(pick, "waste", index)}
                style={{
                  position: "absolute",
                  left: `${String(offset * 16)}px`,
                  top: 0,
                  zIndex: offset + 10,
                }}
                onClick={
                  isTop
                    ? () => {
                        handlers.onCardClick("waste", index);
                      }
                    : undefined
                }
                onDragStart={
                  isTop
                    ? (e) => {
                        startDrag(e, { from: "waste", index });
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
};

export default StockAndWaste;
