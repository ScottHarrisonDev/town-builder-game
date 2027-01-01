/** The list of controls beneath the toolbar. Play carries on while it is open. */
export class ControlsPanel {
  constructor(
    private readonly root: HTMLElement,
    private readonly toggle: HTMLButtonElement,
  ) {
    toggle.addEventListener('click', () => (this.root.hidden ? this.open() : this.close()));
    root.querySelector('[data-action="close"]')!.addEventListener('click', () => this.close());
  }

  open(): void {
    this.setOpen(true);
  }

  close(): void {
    // Hiding a focused button would leave keyboard users with nowhere to carry on from.
    if (this.root.contains(document.activeElement)) this.toggle.focus();
    this.setOpen(false);
  }

  private setOpen(open: boolean): void {
    this.root.hidden = !open;
    this.toggle.setAttribute('aria-expanded', String(open));
  }
}
