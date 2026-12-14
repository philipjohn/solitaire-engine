
import { CardPile } from './CardPile';
import { Locations } from './enums';

export interface GameState {
  stock: CardPile;
  draw: CardPile;
  tableau: CardPile[]; // 7 columns
  foundations: {
    [Locations.FOUNDATION_HEARTS]: CardPile;
    [Locations.FOUNDATION_DIAMONDS]: CardPile;
    [Locations.FOUNDATION_CLUBS]: CardPile;
    [Locations.FOUNDATION_SPADES]: CardPile;
  };
}
