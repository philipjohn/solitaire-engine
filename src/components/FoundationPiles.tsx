import FoundationPile from "./FoundationPile";
import { Suits } from "../engine/legacy/types/enums";
import { GameState } from "../engine/legacy/types/GameState";
import type { DropTarget } from "./dragAndDrop";

interface FoundationPilesProps {
  gameState: GameState;
  onCardDrop: (e: React.DragEvent, targetInfo: DropTarget) => void;
  onDragOver: (e: React.DragEvent) => void;
}

const FoundationPiles = ({
  gameState,
  onCardDrop,
  onDragOver,
}: FoundationPilesProps) => {
  return (
    <div className="pile-row">
      <div
        onDrop={(e) => {
          onCardDrop(e, { target: "foundation", suit: Suits.HEARTS });
        }}
        onDragOver={onDragOver}
      >
        <FoundationPile
          suit={Suits.HEARTS}
          topCard={
            gameState.foundations.FOUNDATION_HEARTS.getTopCard() ?? undefined
          }
        />
      </div>
      <div
        onDrop={(e) => {
          onCardDrop(e, { target: "foundation", suit: Suits.DIAMONDS });
        }}
        onDragOver={onDragOver}
      >
        <FoundationPile
          suit={Suits.DIAMONDS}
          topCard={
            gameState.foundations.FOUNDATION_DIAMONDS.getTopCard() ?? undefined
          }
        />
      </div>
      <div
        onDrop={(e) => {
          onCardDrop(e, { target: "foundation", suit: Suits.CLUBS });
        }}
        onDragOver={onDragOver}
      >
        <FoundationPile
          suit={Suits.CLUBS}
          topCard={
            gameState.foundations.FOUNDATION_CLUBS.getTopCard() ?? undefined
          }
        />
      </div>
      <div
        onDrop={(e) => {
          onCardDrop(e, { target: "foundation", suit: Suits.SPADES });
        }}
        onDragOver={onDragOver}
      >
        <FoundationPile
          suit={Suits.SPADES}
          topCard={
            gameState.foundations.FOUNDATION_SPADES.getTopCard() ?? undefined
          }
        />
      </div>
    </div>
  );
};

export default FoundationPiles;
