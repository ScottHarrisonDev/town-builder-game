import { type Item, ITEMS, type Kind } from './catalogue';

/** Returns a number from 0 up to, but not including, 1. */
export type Random = () => number;

const KINDS: readonly { readonly kind: Kind; readonly weight: number }[] = [
  { kind: 'building', weight: 45 },
  { kind: 'road', weight: 30 },
  { kind: 'nature', weight: 25 },
];

/**
 * Makes a Draw. `previous` is the Item placed just before, if any. It is ruled out
 * only once a Kind is chosen, so that avoiding repeats leaves the mix of Kinds alone.
 */
export function drawItem(random: Random, previous?: Item): Item {
  const { kind } = pickWeighted(random, KINDS);
  return pickWeighted(
    random,
    ITEMS.filter((item) => item.kind === kind && (item.simpleRoad || item !== previous)),
  );
}

function pickWeighted<T extends { readonly weight: number }>(
  random: Random,
  options: readonly T[],
): T {
  let remaining = random() * options.reduce((total, { weight }) => total + weight, 0);
  // Rounding can leave a sliver beyond the last option, which then takes it.
  return options.find(({ weight }) => (remaining -= weight) < 0) ?? options.at(-1)!;
}
