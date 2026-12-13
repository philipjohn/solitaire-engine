
import { Card } from '../engine/legacy/types/Card';
import { Suits } from '../engine/legacy/types/enums';
import { Heart, Diamond, Club, Spade } from 'lucide-react';
import { CSSProperties } from 'react';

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
  onDragStart
}: PlayingCardProps) => {
  const getSuitIcon = (suit: Suits) => {
    const iconProps = { size: 16, className: "inline" };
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
    return suit === Suits.HEARTS || suit === Suits.DIAMONDS ? 'text-red-600' : 'text-black';
  };

  const getRankSymbol = (rank: number) => {
    const rankMap: { [key: number]: string } = {
      1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7',
      8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K'
    };
    return rankMap[rank] || '';
  };

  if (placeholder) {
    return (
      <div className={`w-20 h-28 bg-green-800 border-2 border-green-600 rounded-lg border-dashed flex items-center justify-center ${className}`} style={style}>
        <div className="text-green-400 text-xs font-semibold">{placeholderText}</div>
      </div>
    );
  }

  if (faceDown || !card?.faceUp) {
    return (
      <div 
        className={`w-20 h-28 bg-blue-900 border-2 border-blue-700 rounded-lg flex items-center justify-center ${className}`} 
        style={style}
        draggable={draggable}
        onDragStart={onDragStart}
      >
        <div className="w-16 h-24 bg-blue-800 rounded border border-blue-600 flex items-center justify-center">
          <div className="text-blue-300 text-xs font-bold">♠♥♦♣</div>
        </div>
      </div>
    );
  }

  if (!card) {
    return (
      <div className={`w-20 h-28 bg-gray-200 border-2 border-gray-300 rounded-lg ${className}`} style={style} />
    );
  }

  const suitColor = getSuitColor(card.suit);
  const rankSymbol = getRankSymbol(card.rank);
  const suitIcon = getSuitIcon(card.suit);

  return (
    <div 
      className={`w-20 h-28 bg-white border-2 border-gray-300 rounded-lg shadow-sm flex flex-col relative ${className} ${draggable ? 'hover:shadow-lg transition-shadow' : ''}`} 
      style={style}
      draggable={draggable}
      onDragStart={onDragStart}
    >
      {/* Top left corner */}
      <div className={`absolute top-1 left-1 ${suitColor} text-xs font-bold leading-none`}>
        <div>{rankSymbol}</div>
        <div className="mt-0.5">{suitIcon}</div>
      </div>

      {/* Center suit symbol for face cards and aces */}
      <div className={`flex-1 flex items-center justify-center ${suitColor}`}>
        {(card.rank === 1 || card.rank >= 11) && (
          <div className="text-2xl">{suitIcon}</div>
        )}
        {card.rank >= 2 && card.rank <= 10 && (
          <div className="text-lg">{suitIcon}</div>
        )}
      </div>

      {/* Bottom right corner (upside down) */}
      <div className={`absolute bottom-1 right-1 ${suitColor} text-xs font-bold leading-none transform rotate-180`}>
        <div>{rankSymbol}</div>
        <div className="mt-0.5">{suitIcon}</div>
      </div>
    </div>
  );
};

export default PlayingCard;
