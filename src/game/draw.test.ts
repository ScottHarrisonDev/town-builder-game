import { describe, expect, it } from 'vitest';
import type { Item } from './catalogue';
import { Game } from './game';

const DRAWS = 20_000;

/** Repeatable randomness (mulberry32), so that a failure is never down to luck. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

/** Every Next Item seen while building a Town in one long line. */
function play(random: () => number, draws: number): Item[] {
  const game = new Game(random);
  const drawn = [game.nextItem];
  for (let q = 1; q < draws; q++) {
    game.place({ q, r: 0 });
    drawn.push(game.nextItem);
  }
  return drawn;
}

describe('over many Draws', () => {
  const drawn = play(seeded(1), DRAWS);

  it('every one of the 51 Items turns up', () => {
    const items = [...new Set(drawn)];
    const count = (kind: string) => items.filter((item) => item.kind === kind).length;
    expect([count('building'), count('road'), count('nature')]).toEqual([17, 13, 21]);
    for (const key of ['id', 'name', 'model'] as const) {
      expect(new Set(items.map((item) => item[key])).size).toBe(51);
    }
  });

  it('neither the Castle nor a watermill turns up', () => {
    const models = drawn.map((item) => item.model).join();
    expect(models).not.toMatch(/castle|watermill/);
  });

  it('Kinds come out at 45% Building, 30% Road and 25% Nature', () => {
    const percentage = (kind: string) =>
      (100 * drawn.filter((item) => item.kind === kind).length) / DRAWS;
    expect(Math.abs(percentage('building') - 45)).toBeLessThan(2);
    expect(Math.abs(percentage('road') - 30)).toBeLessThan(2);
    expect(Math.abs(percentage('nature') - 25)).toBeLessThan(2);
  });

  it('only straights and bends follow themselves', () => {
    const repeated = drawn.filter((item, i) => item === drawn[i - 1]).map((item) => item.model);
    expect([...new Set(repeated)].sort()).toEqual(['hex_road_A', 'hex_road_B', 'hex_road_C']);
  });

  it('the Well is far rarer than any other Building', () => {
    const counts = new Map<string, number>();
    for (const { id, kind } of drawn) {
      if (kind === 'building') counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const well = counts.get('well')!;
    counts.delete('well');
    expect(Math.min(...counts.values())).toBeGreaterThan(3 * well);
  });

  it('homes, simple Roads and trees are common, mountains and big junctions rare', () => {
    /** Average number of Draws per Item among those whose model matches. */
    const frequency = (model: RegExp) => {
      const matches = drawn.filter((item) => model.test(item.model));
      return matches.length / new Set(matches).size;
    };
    expect(frequency(/home/)).toBeGreaterThan(4 * frequency(/^building(?!_home)/));
    expect(frequency(/road_[ABC]$/)).toBeGreaterThan(2 * frequency(/road_[D-L]$/));
    expect(frequency(/road_[D-G]$/)).toBeGreaterThan(1.5 * frequency(/road_[H-L]$/));
    expect(frequency(/^trees/)).toBeGreaterThan(2 * frequency(/^mountain/));
    expect(frequency(/^hills/)).toBeGreaterThan(1.5 * frequency(/^mountain/));
  });
});
