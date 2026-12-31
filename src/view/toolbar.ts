/** The small buttons at the top right, and the question asked before a New town. */
export class Toolbar {
  onUndo: () => void = () => {};
  onMute: () => void = () => {};
  onNewTown: () => void = () => {};
  private readonly undo: HTMLButtonElement;
  private readonly mute: HTMLButtonElement;
  private readonly dialog: HTMLDialogElement;

  constructor(root: HTMLElement, dialog: HTMLDialogElement) {
    this.undo = root.querySelector<HTMLButtonElement>('[data-action="undo"]')!;
    this.mute = root.querySelector<HTMLButtonElement>('[data-action="mute"]')!;
    this.dialog = dialog;
    this.undo.addEventListener('click', () => this.onUndo());
    this.mute.addEventListener('click', () => this.onMute());
    root.querySelector('[data-action="new-town"]')!.addEventListener('click', () => {
      dialog.returnValue = ''; // Otherwise Escape would repeat the last answer.
      dialog.showModal();
    });
    dialog.addEventListener('close', () => {
      if (dialog.returnValue === 'confirm') this.onNewTown();
    });
  }

  get asking(): boolean {
    return this.dialog.open;
  }

  setCanUndo(canUndo: boolean): void {
    this.undo.disabled = !canUndo;
  }

  setMuted(muted: boolean): void {
    this.mute.setAttribute('aria-pressed', String(muted));
    this.mute.title = muted ? 'Turn sound on' : 'Mute';
  }
}
