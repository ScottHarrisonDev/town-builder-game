import { describe, expect, it } from 'vitest';
import { Game } from './game';

/** Repeatable randomness, so a failure can be reproduced. */
const seeded = (seed: number) => () => {
  // The mulberry32 generator.
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
};

const SEEDS = Array.from({ length: 200 }, (_, seed) => seed);

/** The first game that some seed brings to the wanted situation, whatever the Draw odds are. */
const findGame = (wanted: (game: Game) => boolean): Game => {
  for (const seed of SEEDS) {
    const game = new Game(seeded(seed));
    if (wanted(game)) return game;
  }
  throw new Error('No seed led to the wanted situation');
};

describe('a new game', () => {
  it('holds only the Castle, on the origin', () => {
    const game = new Game(seeded(1));
    expect(game.town.map(({ item, hex }) => [item.name, hex])).toEqual([
      ['Castle', { q: 0, r: 0 }],
    ]);
  });

  it('has a Next Item that is not the Castle', () => {
    for (const seed of SEEDS) {
      expect(new Game(seeded(seed)).nextItem.name).not.toBe('Castle');
    }
  });
});

describe('placing', () => {
  it('puts the Next Item on a Hex beside the Town and draws another', () => {
    // A simple Road may follow itself, so look for a game where the Next Item changes.
    const game = findGame((candidate) => {
      const placed = candidate.nextItem;
      expect(candidate.place({ q: 1, r: 0 })).toBe(true);
      expect(candidate.town).toHaveLength(2);
      expect(candidate.town[1]).toMatchObject({ item: placed, hex: { q: 1, r: 0 } });
      return candidate.nextItem !== placed;
    });
    expect(game.nextItem).not.toBe(game.town[1]!.item);
  });

  it.each([
    ['the Castle’s Hex', { q: 0, r: 0 }],
    ['an occupied Hex', { q: 1, r: 0 }],
    ['a Hex two steps away', { q: -2, r: 0 }],
    ['a Hex that only looks adjacent', { q: -1, r: -1 }],
  ])('is refused on %s and changes nothing', (_, hex) => {
    const game = new Game(seeded(1));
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
    for (const seed of SEEDS) {
      const game = new Game(seeded(seed));
      kinds.add(game.nextItem.kind);
      game.place({ q: 1, r: 0 });
      expect(game.place({ q: 2, r: 0 })).toBe(true);
    }
    expect([...kinds].sort()).toEqual(['building', 'nature', 'road']);
  });
});

describe('rotating', () => {
  it('steps through six Rotations one way and wraps', () => {
    const game = new Game(seeded(1));
    const seen = [game.rotation];
    for (let i = 0; i < 6; i++) {
      game.rotate(1);
      seen.push(game.rotation);
    }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 0]);
  });

  it('steps the other way too, wrapping below zero', () => {
    const game = new Game(seeded(1));
    const seen = [game.rotation];
    for (let i = 0; i < 6; i++) {
      game.rotate(-1);
      seen.push(game.rotation);
    }
    expect(seen).toEqual([0, 5, 4, 3, 2, 1, 0]);
  });

  it('is stored with the placed Item and carries over to the following one', () => {
    const game = new Game(seeded(1));
    game.rotate(1);
    game.rotate(1);
    game.place({ q: 1, r: 0 });
    expect(game.rotation).toBe(2);
    game.rotate(1);
    game.place({ q: 2, r: 0 });
    expect(game.town.map(({ rotation }) => rotation)).toEqual([0, 2, 3]);
  });
});

describe('undoing', () => {
  it('takes the last Item out of the Town and makes it the Next Item', () => {
    const game = new Game(seeded(1));
    game.place({ q: 1, r: 0 });
    const second = game.nextItem;
    game.place({ q: 2, r: 0 });
    expect(game.undo()).toBe(true);
    expect(game.town.map(({ hex }) => hex)).toEqual([
      { q: 0, r: 0 },
      { q: 1, r: 0 },
    ]);
    expect(game.nextItem).toBe(second);
  });

  it('empties the Hex, so what may be placed where is as it was', () => {
    const game = new Game(seeded(1));
    game.place({ q: 1, r: 0 });
    game.undo();
    expect(game.isValid({ q: 1, r: 0 })).toBe(true);
    expect(game.isValid({ q: 2, r: 0 })).toBe(false);
  });

  it('brings the displaced Next Item back after the next placement, without a Draw', () => {
    let randomNumbersUsed = 0;
    const random = seeded(1);
    const game = new Game(() => {
      randomNumbersUsed++;
      return random();
    });
    for (let q = 1; q <= 20; q++) {
      game.place({ q, r: 0 });
      const displaced = game.nextItem;
      const usedBefore = randomNumbersUsed;
      game.undo();
      game.place({ q, r: 0 });
      expect(game.nextItem).toBe(displaced);
      expect(randomNumbersUsed).toBe(usedBefore);
    }
  });

  it('makes fresh Draws again once the held Item has come back', () => {
    const undone = new Game(seeded(1));
    undone.place({ q: 1, r: 0 });
    undone.undo();
    const untouched = new Game(seeded(1));
    for (let q = 1; q <= 20; q++) {
      undone.place({ q, r: 0 });
      untouched.place({ q, r: 0 });
    }
    expect(undone.town).toEqual(untouched.town);
  });

  it('never takes the Castle', () => {
    const game = new Game(seeded(1));
    const next = game.nextItem;
    expect(game.canUndo).toBe(false);
    expect(game.undo()).toBe(false);
    expect(game.town.map(({ item }) => item.name)).toEqual(['Castle']);
    expect(game.nextItem).toBe(next);
  });

  it('reaches back one Item only, until something else is placed', () => {
    const game = new Game(seeded(1));
    game.place({ q: 1, r: 0 });
    game.place({ q: 2, r: 0 });
    expect(game.canUndo).toBe(true);
    game.undo();
    const next = game.nextItem;
    expect(game.canUndo).toBe(false);
    expect(game.undo()).toBe(false);
    expect(game.town).toHaveLength(2);
    expect(game.nextItem).toBe(next);

    game.place({ q: 2, r: 0 });
    expect(game.canUndo).toBe(true);
    expect(game.undo()).toBe(true);
  });

  it('turns back to the Rotation the Item had, whatever has been done since', () => {
    const game = new Game(seeded(1));
    game.rotate(-1);
    game.place({ q: 1, r: 0 });
    game.rotate(-1);
    game.rotate(-1);
    game.undo();
    expect(game.rotation).toBe(5);
  });

  it('leaves the other placed Items untouched and makes a new one on re-placing', () => {
    const game = new Game(seeded(1));
    game.place({ q: 1, r: 0 });
    game.place({ q: 2, r: 0 });
    const before = [...game.town];
    game.undo();
    game.place({ q: 2, r: 0 });
    expect(game.town[0]).toBe(before[0]);
    expect(game.town[1]).toBe(before[1]);
    expect(game.town[2]).toEqual(before[2]);
    expect(game.town[2]).not.toBe(before[2]);
  });
});

describe('a snapshot', () => {
  it('is plain data describing everything but the Castle', () => {
    const game = new Game(seeded(1));
    const first = game.nextItem;
    game.rotate(-1);
    game.place({ q: 1, r: 0 });
    const second = game.nextItem;
    game.rotate(-1);
    game.place({ q: 1, r: -1 });
    const third = game.nextItem;
    const snapshot = game.snapshot();
    expect(snapshot).toEqual({
      version: 1,
      placed: [
        { id: first.id, q: 1, r: 0, rotation: 5 },
        { id: second.id, q: 1, r: -1, rotation: 4 },
      ],
      next: third.id,
      rotation: 4,
      canUndo: true,
      held: null,
    });
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);

    game.undo();
    expect(game.snapshot()).toMatchObject({ next: second.id, canUndo: false, held: third.id });
  });
});

describe('restoring', () => {
  /** Plays a little, then returns the game beside its restored copy, with the same Draws to come. */
  const playThenRestore = (play: (game: Game) => void): [Game, Game] => {
    let random = seeded(1);
    const game = new Game(() => random());
    play(game);
    const saved: unknown = JSON.parse(JSON.stringify(game.snapshot()));
    random = seeded(2);
    const restored = Game.restore(saved, seeded(2));
    if (!restored) throw new Error('A genuine snapshot was refused');
    return [game, restored];
  };

  const everythingSeen = (game: Game) => ({
    town: [...game.town],
    nextItem: game.nextItem,
    rotation: game.rotation,
    canUndo: game.canUndo,
  });

  const playOn = (game: Game) => {
    const seen = [everythingSeen(game)];
    for (let r = 1; r <= 10; r++) {
      game.rotate(1);
      game.place({ q: 0, r });
      seen.push(everythingSeen(game));
    }
    return seen;
  };

  it('gives an identical game that plays on identically', () => {
    const [game, restored] = playThenRestore((played) => {
      played.rotate(1);
      played.place({ q: 1, r: 0 });
      played.rotate(1);
      played.place({ q: 2, r: 0 });
      played.rotate(1);
    });
    expect(everythingSeen(restored)).toEqual(everythingSeen(game));
    expect(playOn(restored)).toEqual(playOn(game));
  });

  it('keeps an available Undo', () => {
    const [game, restored] = playThenRestore((played) => {
      played.rotate(1);
      played.place({ q: 1, r: 0 });
      played.rotate(1);
    });
    expect(restored.undo()).toBe(true);
    game.undo();
    expect(playOn(restored)).toEqual(playOn(game));
  });

  it('keeps a held Item', () => {
    const [game, restored] = playThenRestore((played) => {
      played.place({ q: 1, r: 0 });
      played.place({ q: 2, r: 0 });
      played.undo();
    });
    expect(restored.canUndo).toBe(false);
    expect(playOn(restored)).toEqual(playOn(game));
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'town'],
    ['a number', 1],
    ['a list', []],
    ['an empty object', {}],
  ])('is refused for %s', (_, data) => {
    expect(Game.restore(data)).toBeNull();
  });


  /** A genuine snapshot with two placed Items, to be spoilt one part at a time. */
  const genuine = () => {
    const game = new Game(seeded(1));
    game.place({ q: 1, r: 0 });
    game.place({ q: 2, r: 0 });
    return game.snapshot();
  };

  it.each([
    ['an unknown version', { version: 2 }],
    ['a missing version', { version: undefined }],
  ])('is refused for %s', (_, spoilt) => {
    expect(Game.restore(genuine())).not.toBeNull();
    expect(Game.restore({ ...genuine(), ...spoilt })).toBeNull();
  });

  it.each([
    ['an unknown Next Item', { next: 'spaceship' }],
    ['the Castle as Next Item', { next: 'castle' }],
    ['a missing Next Item', { next: undefined }],
  ])('is refused for %s', (_, spoilt) => {
    expect(Game.restore({ ...genuine(), ...spoilt })).toBeNull();
  });

  it.each([
    ['an unknown held Item', { held: 'spaceship', canUndo: false }],
    ['the Castle as held Item', { held: 'castle', canUndo: false }],
    ['no word on a held Item', { held: undefined }],
  ])('is refused for %s', (_, spoilt) => {
    expect(Game.restore({ ...genuine(), ...spoilt })).toBeNull();
  });

  it.each([-1, 6, 1.5, NaN, '1', null, undefined])('is refused for a Rotation of %s', (rotation) => {
    expect(Game.restore({ ...genuine(), rotation })).toBeNull();
    const [first, second] = genuine().placed;
    expect(Game.restore({ ...genuine(), placed: [first, { ...second, rotation }] })).toBeNull();
  });

  it.each([
    ['nothing', null],
    ['text', 'cottage'],
    ['an unknown Item', { id: 'spaceship' }],
    ['the Castle', { id: 'castle' }],
    ['an Item on no Hex', { q: undefined }],
    ['an Item between Hexes', { q: 1.5 }],
    ['an Item on a Hex given as text', { q: '2' }],
    ['an Item on an occupied Hex', { q: 1 }],
    ['an Item on the Castle’s Hex', { q: 0 }],
    ['an Item that is not Connected', { q: 3 }],
  ])('is refused when the Town contains %s', (_, spoilt) => {
    const [first, second] = genuine().placed;
    const entry = typeof spoilt === 'object' && spoilt ? { ...second, ...spoilt } : spoilt;
    expect(Game.restore({ ...genuine(), placed: [first, entry] })).toBeNull();
  });

  it('is refused when an Item was placed before the one that Connected it', () => {
    const placed = [...genuine().placed].reverse();
    expect(Game.restore({ ...genuine(), placed })).toBeNull();
  });

  it.each([
    ['nothing has been placed', { placed: [], canUndo: true }],
    ['an Item is held', { held: genuine().next, canUndo: true }],
    ['it is not said plainly', { canUndo: 'yes' }],
  ])('is refused when Undo is available but %s', (_, spoilt) => {
    expect(Game.restore({ ...genuine(), ...spoilt })).toBeNull();
  });
});
