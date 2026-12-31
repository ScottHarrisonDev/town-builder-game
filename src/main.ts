import './style.css';
import { CASTLE, ITEMS } from './game/catalogue';
import { Game } from './game/game';
import { Aim } from './view/aim';
import { CameraControls } from './view/cameraControls';
import { Ghost } from './view/ghost';
import { Ground } from './view/ground';
import { HexOutlines } from './view/hexOutlines';
import { hexToWorld } from './view/layout';
import { ModelLibrary } from './view/models';
import { NextItemBox } from './view/nextItemBox';
import { Stage } from './view/stage';
import { TownView } from './view/townView';

const element = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

async function start(): Promise<void> {
  const canvas = element<HTMLCanvasElement>('#scene');
  const models = await ModelLibrary.load([CASTLE, ...ITEMS].map((item) => item.model));

  const game = new Game();
  const stage = new Stage(canvas);
  const controls = new CameraControls(stage.camera, canvas);
  const ground = new Ground(models.material);
  const town = new TownView(models, ground);
  const ghost = new Ghost(models);
  const outlines = new HexOutlines();
  const aim = new Aim(stage.camera, canvas);
  const box = new NextItemBox(element('#next-item'));
  stage.scene.add(ground.group, town.mesh, ghost.group, outlines.mesh);

  /** Shows the game's current state. Call after anything changes it. */
  const refresh = () => {
    town.sync(game.town);
    ghost.setItem(game.nextItem);
    box.setItem(game.nextItem);
    controls.setTownRadius(
      Math.max(
        ...game.town.map(({ hex }) => {
          const { x, z } = hexToWorld(hex);
          return Math.hypot(x, z);
        }),
      ),
    );
  };

  aim.onClick = (hex) => {
    if (game.place(hex)) refresh();
  };

  const showAim = () => {
    const hex = aim.hex();
    if (hex) {
      ghost.showAt(hex, game.isValid(hex));
      outlines.showAround(hex, (near) => game.isValid(near));
    } else {
      ghost.hide();
      outlines.hide();
    }
  };

  refresh();
  element('#message').textContent = '';

  let previous = performance.now();
  stage.renderer.setAnimationLoop((now) => {
    const seconds = Math.min((now - previous) / 1000, 0.1);
    previous = now;
    controls.update(seconds);
    ground.follow(controls.focus);
    showAim();
    stage.render(controls.focus);
  });
}

start().catch((error: unknown) => {
  console.error(error);
  element('#message').textContent = 'Sorry, the game could not start. Try refreshing the page.';
});
