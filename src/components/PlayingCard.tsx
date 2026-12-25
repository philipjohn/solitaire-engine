import type { CSSProperties } from "react";
import { type Card, cardCode, suitColour } from "@/engine";
import SuitIcon from "./SuitIcon";

const RANK_SYMBOLS = [
  "",
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

interface PlayingCardProps {
  card: Card;
  faceUp: boolean;
  selected?: boolean;
  style?: CSSProperties;
  onClick?: () => void;
  /** Makes the card draggable. */
  onDragStart?: (e: React.DragEvent) => void;
}

const PlayingCard = ({
  card,
  faceUp,
  selected = false,
  style,
  onClick,
  onDragStart,
}: PlayingCardProps) => {
  const handleClick = onClick
    ? (e: React.MouseEvent) => {
        // The card handles the click, not the pile under it.
        e.stopPropagation();
        onClick();
      }
    : undefined;

  if (!faceUp) {
    return (
      <div
        className="card card--back"
        style={style}
        // A face-down card's code stays hidden, even in the DOM.
        data-testid="card-face-down"
        onClick={handleClick}
      >
        <div className="card__back-inner">♠♥♦♣</div>
      </div>
    );
  }

  const rank = RANK_SYMBOLS[card.rank];
  const large = card.rank === 1 || card.rank >= 11;
  const draggable = onDragStart !== undefined;

  return (
    <div
      className={[
        "card card--face",
        `suit--${suitColour(card.suit)}`,
        draggable ? "is-draggable is-liftable" : "",
        selected ? "is-selected" : "",
      ].join(" ")}
      style={style}
      data-testid={`card-${cardCode(card)}`}
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={handleClick}
    >
      <div className="card__corner card__corner--top">
        <div>{rank}</div>
        <div className="card__corner-suit">
          <SuitIcon suit={card.suit} size={16} />
        </div>
      </div>
      <div className="card__center">
        <div
          className={`card__center-suit ${large ? "card__center-suit--large" : ""}`}
        >
          <SuitIcon suit={card.suit} size={16} />
        </div>
      </div>
      <div className="card__corner card__corner--bottom">
        <div>{rank}</div>
        <div className="card__corner-suit">
          <SuitIcon suit={card.suit} size={16} />
        </div>
      </div>
    </div>
  );
};

export default PlayingCard;
