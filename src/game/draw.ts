import { type Item, ITEMS } from './catalogue';

/** Returns a number from 0 up to, but not including, 1. */
export type Random = () => number;

/** Makes a Draw. `previous` is the Item placed just before, if any. */
export function drawItem(random: Random, _previous?: Item): Item {
  return ITEMS[Math.floor(random() * ITEMS.length)]!;
}
