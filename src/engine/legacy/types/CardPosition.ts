
import { Locations } from './enums';

export class CardPosition {
  location: Locations;
  position: number;
  column: number;

  constructor(location: Locations, position: number, column: number = 0) {
    this.location = location;
    this.position = position;
    this.column = column;
  }

  getLocation(): Locations {
    return this.location;
  }

  getPosition(): number {
    return this.position;
  }

  getColumn(): number {
    return this.column;
  }
}
