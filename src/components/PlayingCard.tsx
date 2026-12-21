import { Card } from "../engine/legacy/types/Card";
import { Suits } from "../engine/legacy/types/enums";
import { Heart, Diamond, Club, Spade } from "lucide-react";
import { CSSProperties } from "react";

interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  placeholder?: boolean;
  placeholderText?: string;
  className?: string;
  style?: CSSProperties;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
}

const PlayingCard = ({
  card,
  faceDown = false,
  placeholder = false,
  placeholderText,
  className = "",
  style,
  draggable = false,
  onDragStart,
}: PlayingCardProps) => {
  const getSuitIcon = (suit: Suits) => {
    const iconProps = { size: 16, className: "suit-icon" };
    switch (suit) {
      case Suits.HEARTS:
        return <Heart {...iconProps} fill="currentColor" />;
      case Suits.DIAMONDS:
        return <Diamond {...iconProps} fill="currentColor" />;
      case Suits.CLUBS:
        return <Club {...iconProps} fill="currentColor" />;
      case Suits.SPADES:
        return <Spade {...iconProps} fill="currentColor" />;
      default:
        return null;
    }
  };

  const getSuitColor = (suit: Suits) => {
    return suit === Suits.HEARTS || suit === Suits.DIAMONDS
      ? "suit--red"
      : "suit--black";
  };

  const getRankSymbol = (rank: number) => {
    const rankMap: { [key: number]: string } = {
      1: "A",
      2: "2",
      3: "3",
      4: "4",
      5: "5",
      6: "6",
      7: "7",
      8: "8",
      9: "9",
      10: "10",
      11: "J",
      12: "Q",
      13: "K",
    };
    return rankMap[rank] || "";
  };

  if (placeholder) {
    return (
      <div className={`card card--placeholder ${className}`} style={style}>
        <div className="card__placeholder-text">{placeholderText}</div>
      </div>
    );
  }

  if (faceDown || !card?.faceUp) {
    return (
      <div
        className={`card card--back ${className}`}
        style={style}
        draggable={draggable}
        onDragStart={onDragStart}
      >
        <div className="card__back-inner">♠♥♦♣</div>
      </div>
    );
  }

  if (!card) {
    return <div className={`card card--blank ${className}`} style={style} />;
  }

  const suitColor = getSuitColor(card.suit);
  const rankSymbol = getRankSymbol(card.rank);
  const suitIcon = getSuitIcon(card.suit);

  return (
    <div
      className={`card card--face ${suitColor} ${className} ${draggable ? "is-liftable" : ""}`}
      style={style}
      draggable={draggable}
      onDragStart={onDragStart}
    >
      {/* Top left corner */}
      <div className="card__corner card__corner--top">
        <div>{rankSymbol}</div>
        <div className="card__corner-suit">{suitIcon}</div>
      </div>

      {/* Center suit symbol for face cards and aces */}
      <div className="card__center">
        {(card.rank === 1 || card.rank >= 11) && (
          <div className="card__center-suit card__center-suit--large">
            {suitIcon}
          </div>
        )}
        {card.rank >= 2 && card.rank <= 10 && (
          <div className="card__center-suit">{suitIcon}</div>
        )}
      </div>

      {/* Bottom right corner (upside down) */}
      <div className="card__corner card__corner--bottom">
        <div>{rankSymbol}</div>
        <div className="card__corner-suit">{suitIcon}</div>
      </div>
    </div>
  );
};

export default PlayingCard;
