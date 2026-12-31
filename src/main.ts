import './style.css';
import { Mesh } from 'three';
import { CameraControls } from './view/cameraControls';
import { Ground } from './view/ground';
import { ModelLibrary } from './view/models';
import { Stage } from './view/stage';

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const message = document.querySelector<HTMLElement>('#message')!;

const models = await ModelLibrary.load(['building_castle_blue']);
const stage = new Stage(canvas);
const controls = new CameraControls(stage.camera, canvas);
const ground = new Ground(models.material);
stage.scene.add(ground.group);
for (const part of models.parts('building_castle_blue')) {
  const castle = new Mesh(part.geometry, models.material);
  castle.castShadow = castle.receiveShadow = true;
  stage.scene.add(castle);
}
message.textContent = '';

let last = performance.now();
stage.renderer.setAnimationLoop((now) => {
  controls.update(Math.min((now - last) / 1000, 0.1));
  last = now;
  ground.follow(controls.focus);
  stage.render(controls.focus);
});
