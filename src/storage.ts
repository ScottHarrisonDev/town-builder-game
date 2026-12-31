import { Game } from './game/game';

const TOWN_KEY = 'town-builder.town';
/** Kept apart from the Town so that the choice survives a New town. */
const MUTED_KEY = 'town-builder.muted';

/** Browsers may block storage or run out of room, and play should carry on regardless. */
function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not save ${key}`, error);
  }
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export const saveGame = (game: Game): void => write(TOWN_KEY, game.snapshot());

/** Null when there is no save, or none that can be used. */
export const loadGame = (): Game | null => Game.restore(read(TOWN_KEY));

/** Calls back when another tab saves the Town. Browsers never report a tab's own saves to it. */
export function onSavedElsewhere(callback: () => void): void {
  addEventListener('storage', (event) => {
    if (event.key === TOWN_KEY) callback();
  });
}

export const saveMuted = (muted: boolean): void => write(MUTED_KEY, muted);

export const loadMuted = (): boolean => read(MUTED_KEY) === true;
