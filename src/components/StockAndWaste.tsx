import { type BoardProps, isPicked, startDrag } from "./board";
import EmptyPile from "./EmptyPile";
import PlayingCard from "./PlayingCard";

const StockAndWaste = ({ piles, drawCount, pick, handlers }: BoardProps) => {
  const { stock, waste } = piles;
  const top = stock.cards[stock.cards.length - 1];
  const first = Math.max(waste.cards.length - drawCount, 0);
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
        className="waste"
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
