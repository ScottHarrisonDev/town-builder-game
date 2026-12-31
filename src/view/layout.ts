import type { Hex } from '../game/hex';

/** Centre to flat edge. The kit's hexes are 2 units across, with points along Z. */
export const APOTHEM = 1;
/** Centre to point. */
export const CORNER = 2 / Math.sqrt(3);

export const hexToWorld = ({ q, r }: Hex): { x: number; z: number } => ({
  x: 2 * APOTHEM * (q + r / 2),
  z: 1.5 * CORNER * r,
});

export function worldToHex(x: number, z: number): Hex {
  const r = z / (1.5 * CORNER);
  const q = x / (2 * APOTHEM) - r / 2;
  const s = -q - r;
  let hexQ = Math.round(q);
  let hexR = Math.round(r);
  const hexS = Math.round(s);
  // Rounding can break q + r + s = 0, so recompute whichever moved furthest.
  const errorQ = Math.abs(hexQ - q);
  const errorR = Math.abs(hexR - r);
  const errorS = Math.abs(hexS - s);
  if (errorQ > errorR && errorQ > errorS) hexQ = -hexR - hexS;
  else if (errorR > errorS) hexR = -hexQ - hexS;
  return { q: hexQ + 0, r: hexR + 0 }; // + 0 turns -0 into 0
}

/** The angle about the vertical for a Rotation. Each step turns 60° clockwise from above. */
export const rotationToAngle = (rotation: number): number => (-rotation * Math.PI) / 3;
