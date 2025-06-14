
import { Card } from '../types/Card';
import { Suits } from '../types/enums';
import { Heart, Diamond, Club, Spade } from 'lucide-react';
import PlayingCard from './PlayingCard';

interface FoundationPileProps {
  suit: Suits;
  topCard?: Card;
}

const FoundationPile = ({ suit, topCard }: FoundationPileProps) => {
  const getSuitIcon = (suit: Suits) => {
    const iconProps = { size: 24, className: "inline" };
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
    return suit === Suits.HEARTS || suit === Suits.DIAMONDS ? 'text-red-600' : 'text-gray-800';
  };

  if (topCard) {
    return <PlayingCard card={topCard} />;
  }

  const suitColor = getSuitColor(suit);
  const suitIcon = getSuitIcon(suit);

  return (
    <div className="w-20 h-28 bg-gray-100 border-2 border-gray-300 rounded-lg border-dashed flex flex-col items-center justify-center">
      <div className={`${suitColor} mb-1`}>
        {suitIcon}
      </div>
      <div className="text-gray-400 text-xs font-semibold">A</div>
    </div>
  );
};

export default FoundationPile;
