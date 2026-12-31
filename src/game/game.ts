import { CASTLE, type Item } from './catalogue';
import { drawItem, type Random } from './draw';
import { type Hex, hexKey, neighbours, ORIGIN } from './hex';

export interface PlacedItem {
  readonly item: Item;
  readonly hex: Hex;
}

/** All the rules and state of the game, with no knowledge of how it is shown. */
export class Game {
  private readonly placed: PlacedItem[] = [{ item: CASTLE, hex: ORIGIN }];
  private readonly occupied = new Set([hexKey(ORIGIN)]);
  private next: Item;

  constructor(private readonly random: Random = Math.random) {
    this.next = drawItem(this.random);
  }

  get town(): readonly PlacedItem[] {
    return this.placed;
  }

  get nextItem(): Item {
    return this.next;
  }

  /** Whether a Hex is empty and Connected to the Town. */
  isValid(hex: Hex): boolean {
    return (
      !this.occupied.has(hexKey(hex)) &&
      neighbours(hex).some((neighbour) => this.occupied.has(hexKey(neighbour)))
    );
  }

  /** Places the Next Item and draws another. Refused, changing nothing, if the Hex is not valid. */
  place(hex: Hex): boolean {
    if (!this.isValid(hex)) return false;
    this.occupied.add(hexKey(hex));
    this.placed.push({ item: this.next, hex });
    this.next = drawItem(this.random, this.next);
    return true;
  }
}
