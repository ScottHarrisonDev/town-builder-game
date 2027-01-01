import './style.css';
import { CASTLE, ITEMS } from './game/catalogue';
import { Game } from './game/game';
import { hexKey } from './game/hex';
import { Sound } from './sound';
import { loadGame, loadMuted, onSavedElsewhere, saveGame, saveMuted } from './storage';
import { Aim } from './view/aim';
import { CameraControls } from './view/cameraControls';
import { Clouds } from './view/clouds';
import { ControlsPanel } from './view/controlsPanel';
import { Dust } from './view/dust';
import { Ghost } from './view/ghost';
import { Ground } from './view/ground';
import { HexOutlines } from './view/hexOutlines';
import { hexToWorld } from './view/layout';
import { ModelLibrary } from './view/models';
import { NextItemBox } from './view/nextItemBox';
import { Stage } from './view/stage';
import { Toolbar } from './view/toolbar';
import { FALL_SECONDS, TownView } from './view/townView';
import { Turn } from './view/turn';

const element = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

async function start(): Promise<void> {
  const canvas = element<HTMLCanvasElement>('#scene');
  const models = await ModelLibrary.load([
    ...[CASTLE, ...ITEMS].map((item) => item.model),
    'cloud_big',
    'cloud_small',
  ]);

  let game = loadGame() ?? new Game();
  const sound = new Sound(loadMuted());
  const turn = new Turn(game.rotation);

  const stage = new Stage(canvas);
  const controls = new CameraControls(stage.camera, canvas);
  const ground = new Ground(models.material);
  const town = new TownView(models, ground);
  const ghost = new Ghost(models);
  const outlines = new HexOutlines();
  const dust = new Dust();
  const clouds = new Clouds(models);
  const aim = new Aim(stage.camera, canvas);
  const box = new NextItemBox(element('#next-item'), models);
  const toolbar = new Toolbar(element('#toolbar'), element<HTMLDialogElement>('#new-town'));
  const controlsPanel = new ControlsPanel(
    element('#controls'),
    element<HTMLButtonElement>('#toolbar [data-action="controls"]'),
  );
  stage.scene.add(
    ground.group,
    town.mesh,
    ghost.group,
    outlines.mesh,
    dust.object,
    clouds.object,
  );

  /** Shows the game's current state. */
  const show = (options?: { animate: boolean }) => {
    town.sync(game.town, options);
    ghost.setItem(game.nextItem);
    box.setItem(game.nextItem);
    turn.to(game.rotation);
    toolbar.setCanUndo(game.canUndo);
    const distances = game.town.map(({ hex }) => {
      const { x, z } = hexToWorld(hex);
      return Math.hypot(x, z);
    });
    controls.setTownRadius(Math.max(...distances));
  };

  /** Shows and saves the result of something the player did. */
  const changed = () => {
    show({ animate: true });
    saveGame(game);
  };

  // Follow along, or this tab's next save would overwrite what the other one built.
  onSavedElsewhere(() => {
    const saved = loadGame();
    if (!saved) return;
    game = saved;
    show();
  });

  const undo = () => {
    if (game.undo()) changed();
  };

  /** The Hex just built on. The Ghost stays away until the cursor moves off it. */
  let justPlaced = '';

  aim.onClick = (hex) => {
    if (!game.place(hex)) return;
    justPlaced = hexKey(hex);
    sound.place(FALL_SECONDS);
    changed();
  };

  town.onLand = (hex) => {
    const { x, z } = hexToWorld(hex);
    dust.puff(x, z);
  };

  toolbar.onUndo = undo;
  toolbar.onMute = () => {
    sound.muted = !sound.muted;
    toolbar.setMuted(sound.muted);
    saveMuted(sound.muted);
  };
  toolbar.onNewTown = () => {
    game = new Game();
    show();
    saveGame(game);
    controls.recentre();
    controlsPanel.open();
  };

  addEventListener('keydown', (event) => {
    if (toolbar.asking || event.altKey) return;
    const key = event.key.toLowerCase();
    const command = event.ctrlKey || event.metaKey;
    if (command && !event.shiftKey && key === 'z') {
      event.preventDefault();
      if (!event.repeat) undo();
    } else if (!command && key === 'r' && !event.repeat) {
      game.rotate(event.shiftKey ? -1 : 1);
      sound.rotate();
      changed();
    } else if (key === 'escape') {
      controlsPanel.close();
    }
  });

  const showAim = () => {
    const hex = aim.hex();
    if (hex) {
      const valid = game.isValid(hex);
      if (valid || hexKey(hex) !== justPlaced) {
        justPlaced = '';
        ghost.showAt(hex, turn.angle, valid);
      } else {
        ghost.hide();
      }
      outlines.showAround(hex, (near) => game.isValid(near));
    } else {
      ghost.hide();
      outlines.hide();
    }
  };

  show();
  saveGame(game); // So a refresh before the first move keeps the same Next Item.
  toolbar.setMuted(sound.muted);
  if (game.town.length === 1) controlsPanel.open(); // Only the Castle, so it is still a new town.
  element('#message').textContent = '';
  if (import.meta.env.DEV) Object.assign(window, { stage, controls, town, game: () => game });

  let previous = performance.now();
  stage.renderer.setAnimationLoop((now) => {
    const seconds = Math.min((now - previous) / 1000, 0.1);
    previous = now;
    controls.update(seconds);
    turn.update(seconds);
    town.update(seconds);
    dust.update(seconds);
    clouds.update(seconds, controls.focus);
    ground.follow(controls.focus);
    showAim();
    stage.render(controls.focus);
    box.render(turn.angle, controls.heading);
  });
}

start().catch((error: unknown) => {
  console.error(error);
  element('#message').textContent = 'Sorry, the game could not start. Try refreshing the page.';
});
