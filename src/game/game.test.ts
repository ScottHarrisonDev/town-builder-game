import { describe, expect, it } from 'vitest';
import { Game } from './game';

/** Randomness that repeats the given values forever. */
const sequence = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};

describe('a new game', () => {
  it('holds only the Castle, on the origin', () => {
    const game = new Game(sequence(0));
    expect(game.town.map(({ item, hex }) => [item.name, hex])).toEqual([
      ['Castle', { q: 0, r: 0 }],
    ]);
  });

  it('has a Next Item that is not the Castle', () => {
    for (const value of [0, 0.5, 0.999]) {
      expect(new Game(sequence(value)).nextItem.name).not.toBe('Castle');
    }
  });
});

describe('placing', () => {
  it('puts the Next Item on a Hex beside the Town and draws another', () => {
    const game = new Game(sequence(0, 0.5));
    const placed = game.nextItem;
    expect(game.place({ q: 1, r: 0 })).toBe(true);
    expect(game.town).toHaveLength(2);
    expect(game.town[1]).toMatchObject({ item: placed, hex: { q: 1, r: 0 } });
    expect(game.nextItem).not.toBe(placed);
  });

  it.each([
    ['the Castle’s Hex', { q: 0, r: 0 }],
    ['an occupied Hex', { q: 1, r: 0 }],
    ['a Hex two steps away', { q: -2, r: 0 }],
    ['a Hex that only looks adjacent', { q: -1, r: -1 }],
  ])('is refused on %s and changes nothing', (_, hex) => {
    const game = new Game(sequence(0, 0.5));
    game.place({ q: 1, r: 0 });
    const town = [...game.town];
    const next = game.nextItem;
    expect(game.isValid(hex)).toBe(false);
    expect(game.place(hex)).toBe(false);
    expect(game.town).toEqual(town);
    expect(game.nextItem).toBe(next);
  });

  it('is allowed on all six sides of the Castle', () => {
    const game = new Game();
    const sides = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] as const;
    expect(sides.every(([q, r]) => game.isValid({ q, r }))).toBe(true);
  });

  it('can build off an Item of any Kind', () => {
    const kinds = new Set<string>();
    for (const value of [0, 0.2, 0.4, 0.6, 0.8, 0.99]) {
      const game = new Game(sequence(value));
      kinds.add(game.nextItem.kind);
      game.place({ q: 1, r: 0 });
      expect(game.place({ q: 2, r: 0 })).toBe(true);
    }
    expect([...kinds].sort()).toEqual(['building', 'nature', 'road']);
  });
});
