
import { CardPosition } from './CardPosition';
import { Card } from './Card';

export class Move {
  from: CardPosition;
  to: CardPosition;
  cards: Card[];

  constructor(from: CardPosition, to: CardPosition, cards: Card[]) {
    this.from = from;
    this.to = to;
    this.cards = cards;
  }
}
