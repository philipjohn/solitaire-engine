import { CardPile } from "./CardPile";
import { Locations } from "./enums";

export type FoundationLocation =
  | Locations.FOUNDATION_HEARTS
  | Locations.FOUNDATION_DIAMONDS
  | Locations.FOUNDATION_CLUBS
  | Locations.FOUNDATION_SPADES;

export interface GameState {
  stock: CardPile;
  draw: CardPile;
  tableau: CardPile[]; // 7 columns
  foundations: Record<FoundationLocation, CardPile>;
}

/** The foundation keys, in the order every `GameState` is built with. */
export const FOUNDATION_LOCATIONS: readonly FoundationLocation[] = [
  Locations.FOUNDATION_HEARTS,
  Locations.FOUNDATION_DIAMONDS,
  Locations.FOUNDATION_CLUBS,
  Locations.FOUNDATION_SPADES,
];

export function isFoundationLocation(
  location: Locations,
): location is FoundationLocation {
  return (FOUNDATION_LOCATIONS as readonly Locations[]).includes(location);
}
