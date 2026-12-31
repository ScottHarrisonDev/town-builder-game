import type { Item } from '../game/catalogue';

/** The square box at the top left that shows what the player places next. */
export class NextItemBox {
  private readonly name: HTMLElement;

  constructor(root: HTMLElement) {
    this.name = root.querySelector<HTMLElement>('.next-item__name')!;
  }

  setItem(item: Item): void {
    this.name.textContent = item.name;
  }
}
