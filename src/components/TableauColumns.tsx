import PlayingCard from "./PlayingCard";
import { GameState } from "../engine/legacy/types/GameState";

interface TableauColumnsProps {
  gameState: GameState;
  onCardDrop: (e: React.DragEvent, targetInfo: any) => void;
  onDragOver: (e: React.DragEvent) => void;
  onCardDragStart: (e: React.DragEvent, card: any, sourceInfo: any) => void;
}

const TableauColumns = ({
  gameState,
  onCardDrop,
  onDragOver,
  onCardDragStart,
}: TableauColumnsProps) => {
  const calculateCardOffset = (cards: any[], cardIndex: number): number => {
    let offset = 0;
    for (let i = 0; i < cardIndex; i++) {
      // Face-down cards have smaller offset (8px), face-up cards have larger offset (24px)
      offset += cards[i].faceUp ? 24 : 8;
    }
    return offset;
  };

  return (
    <div className="tableau">
      {gameState.tableau.map((pile, index) => {
        const cards = pile.cards;
        const maxOffset = calculateCardOffset(cards, cards.length);
        const minHeight = Math.max(112, 112 + maxOffset); // Card height + total stacking offset

        return (
          <div key={index} className="tableau__column">
            <div
              className="tableau__stack"
              style={{ minHeight: `${minHeight}px` }}
              onDrop={(e) =>
                onCardDrop(e, { target: "tableau", column: index })
              }
              onDragOver={onDragOver}
            >
              {cards.length === 0 ? (
                <PlayingCard placeholder placeholderText="K" />
              ) : (
                cards.map((card, cardIndex) => (
                  <PlayingCard
                    key={`${card.rank}-${card.suit}-${cardIndex}`}
                    card={card}
                    className={card.faceUp ? "is-draggable" : ""}
                    style={{
                      top: `${calculateCardOffset(cards, cardIndex)}px`,
                      zIndex: cardIndex + 10,
                      position: "absolute",
                    }}
                    draggable={card.faceUp}
                    onDragStart={(e) =>
                      card.faceUp &&
                      onCardDragStart(e, card, {
                        source: "tableau",
                        column: index,
                        cardIndex,
                      })
                    }
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TableauColumns;
