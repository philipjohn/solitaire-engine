
import { Card } from '../engine/legacy/types/Card';
import { Suits } from '../engine/legacy/types/enums';
import { Heart, Diamond, Club, Spade } from 'lucide-react';
import PlayingCard from './PlayingCard';

interface FoundationPileProps {
  suit: Suits;
  topCard?: Card;
}

const FoundationPile = ({ suit, topCard }: FoundationPileProps) => {
  const getSuitIcon = (suit: Suits) => {
    const iconProps = { size: 20, className: "suit-icon" };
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
    return suit === Suits.HEARTS || suit === Suits.DIAMONDS ? 'suit--red' : 'suit--black';
  };

  if (topCard) {
    return <PlayingCard card={topCard} />;
  }

  const suitColor = getSuitColor(suit);
  const suitIcon = getSuitIcon(suit);

  return (
    <div className="card card--placeholder">
      <div className={suitColor}>
        {suitIcon}
      </div>
    </div>
  );
};

export default FoundationPile;
