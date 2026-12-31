import { CASTLE, type Item, ITEMS } from './catalogue';
import { drawItem, type Random } from './draw';
import { type Hex, hexKey, neighbours, ORIGIN } from './hex';

export interface PlacedItem {
  readonly item: Item;
  readonly hex: Hex;
  /** Sixty-degree steps, from 0 to 5. */
  readonly rotation: number;
}

/** A game as plain data. The Castle is left out because every Town has it. */
export interface Snapshot {
  readonly version: 1;
  /** In the order they were placed. */
  readonly placed: readonly {
    readonly id: string;
    readonly q: number;
    readonly r: number;
    readonly rotation: number;
  }[];
  readonly next: string;
  readonly rotation: number;
  readonly canUndo: boolean;
  readonly held: string | null;
}

const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === 'object' && data !== null;

const isInteger = (data: unknown): data is number => Number.isInteger(data);

const isRotation = (data: unknown): data is number => isInteger(data) && data >= 0 && data <= 5;

/** The Castle is not found, as it can never be placed, next or held. */
const findItem = (id: unknown): Item | undefined => ITEMS.find((item) => item.id === id);

/** All the rules and state of the game, with no knowledge of how it is shown. */
export class Game {
  private readonly placed: PlacedItem[] = [{ item: CASTLE, hex: ORIGIN, rotation: 0 }];
  private readonly occupied = new Set([hexKey(ORIGIN)]);
  /** The Next Item an Undo displaced, kept so that Undo cannot change what is drawn. */
  private held: Item | null = null;
  private currentRotation = 0;

  /** A new town. Only `restore` gives `next`, as a restored game has already made its Draw. */
  constructor(
    private readonly random: Random = Math.random,
    private next: Item = drawItem(random),
  ) {}

  /** Rebuilds a game from a snapshot, or returns null for anything that could not be one. */
  static restore(data: unknown, random?: Random): Game | null {
    if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.placed)) return null;
    const next = findItem(data.next);
    const held = data.held === null ? null : findItem(data.held);
    if (!next || held === undefined || !isRotation(data.rotation)) return null;
    const game = new Game(random, next);
    for (const entry of data.placed as unknown[]) {
      if (!isRecord(entry)) return null;
      const { q, r, rotation } = entry;
      const item = findItem(entry.id);
      if (!item || !isInteger(q) || !isInteger(r) || !isRotation(rotation)) return null;
      const hex = { q, r };
      if (!game.isValid(hex)) return null;
      game.add({ item, hex, rotation });
    }
    game.currentRotation = data.rotation;
    game.held = held;
    // Undo follows from the rest, so a snapshot that disagrees was not made by this game.
    return data.canUndo === game.canUndo ? game : null;
  }

  get town(): readonly PlacedItem[] {
    return this.placed;
  }

  get nextItem(): Item {
    return this.next;
  }

  /** The Rotation the Next Item will be placed with. */
  get rotation(): number {
    return this.currentRotation;
  }

  rotate(direction: 1 | -1): void {
    this.currentRotation = (this.currentRotation + direction + 6) % 6;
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
    this.add({ item: this.next, hex, rotation: this.currentRotation });
    this.next = this.held ?? drawItem(this.random, this.next);
    this.held = null;
    return true;
  }

  private add(placed: PlacedItem): void {
    this.occupied.add(hexKey(placed.hex));
    this.placed.push(placed);
  }

  get canUndo(): boolean {
    return this.held === null && this.placed.length > 1;
  }

  undo(): boolean {
    if (!this.canUndo) return false;
    const last = this.placed.pop()!;
    this.occupied.delete(hexKey(last.hex));
    this.held = this.next;
    this.next = last.item;
    this.currentRotation = last.rotation;
    return true;
  }

  snapshot(): Snapshot {
    return {
      version: 1,
      placed: this.placed
        .slice(1)
        .map(({ item, hex, rotation }) => ({ id: item.id, q: hex.q, r: hex.r, rotation })),
      next: this.next.id,
      rotation: this.currentRotation,
      canUndo: this.canUndo,
      held: this.held?.id ?? null,
    };
  }
}
