import { Ranks, Suits, Colours, Locations } from "./enums";

export class Card {
  rank: Ranks;
  suit: Suits;
  location: Locations;
  position: number;
  faceUp: boolean;

  constructor(
    rank: Ranks,
    suit: Suits,
    location: Locations = Locations.STOCK,
    position: number = 0,
    faceUp: boolean = false,
  ) {
    this.rank = rank;
    this.suit = suit;
    this.location = location;
    this.position = position;
    this.faceUp = faceUp;
  }

  getColour(): Colours {
    return this.suit === Suits.HEARTS || this.suit === Suits.DIAMONDS
      ? Colours.RED
      : Colours.BLACK;
  }

  get colour(): Colours {
    return this.getColour();
  }

  toString(): string {
    const rankNames = {
      [Ranks.ACE]: "A",
      [Ranks.TWO]: "2",
      [Ranks.THREE]: "3",
      [Ranks.FOUR]: "4",
      [Ranks.FIVE]: "5",
      [Ranks.SIX]: "6",
      [Ranks.SEVEN]: "7",
      [Ranks.EIGHT]: "8",
      [Ranks.NINE]: "9",
      [Ranks.TEN]: "10",
      [Ranks.JACK]: "J",
      [Ranks.QUEEN]: "Q",
      [Ranks.KING]: "K",
    };

    const suitSymbols = {
      [Suits.HEARTS]: "♥",
      [Suits.DIAMONDS]: "♦",
      [Suits.CLUBS]: "♣",
      [Suits.SPADES]: "♠",
    };

    return `${rankNames[this.rank]}${suitSymbols[this.suit]}`;
  }

  isValid(): boolean {
    return (
      Object.values(Ranks).includes(this.rank) &&
      Object.values(Suits).includes(this.suit)
    );
  }

  static fromString(str: string): Card {
    const rankMap: { [key: string]: Ranks } = {
      A: Ranks.ACE,
      "2": Ranks.TWO,
      "3": Ranks.THREE,
      "4": Ranks.FOUR,
      "5": Ranks.FIVE,
      "6": Ranks.SIX,
      "7": Ranks.SEVEN,
      "8": Ranks.EIGHT,
      "9": Ranks.NINE,
      "10": Ranks.TEN,
      J: Ranks.JACK,
      Q: Ranks.QUEEN,
      K: Ranks.KING,
    };

    const suitMap: { [key: string]: Suits } = {
      "♥": Suits.HEARTS,
      "♦": Suits.DIAMONDS,
      "♣": Suits.CLUBS,
      "♠": Suits.SPADES,
    };

    const suitSymbol = str.slice(-1);
    const rankStr = str.slice(0, -1);

    const rank = rankMap[rankStr];
    const suit = suitMap[suitSymbol];

    if (!rank || !suit) {
      throw new Error(`Invalid card string: ${str}`);
    }

    return new Card(rank, suit);
  }
}
