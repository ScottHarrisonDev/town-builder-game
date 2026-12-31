/** A Hex in axial coordinates. The Castle stands on the origin. */
export interface Hex {
  readonly q: number;
  readonly r: number;
}

export const ORIGIN: Hex = { q: 0, r: 0 };

const DIRECTIONS: readonly Hex[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export const hexKey = ({ q, r }: Hex): string => `${q},${r}`;

export const neighbours = ({ q, r }: Hex): Hex[] =>
  DIRECTIONS.map((step) => ({ q: q + step.q, r: r + step.r }));

/** Every Hex within `radius` steps of `centre`, including the centre itself. */
export function hexesWithin(centre: Hex, radius: number): Hex[] {
  const hexes: Hex[] = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      hexes.push({ q: centre.q + q, r: centre.r + r });
    }
  }
  return hexes;
}
