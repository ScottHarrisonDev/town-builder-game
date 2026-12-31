import {
  Box3,
  CircleGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Item } from '../game/catalogue';
import { CORNER } from './layout';
import { GRASS_UV, isRoadModel, type ModelLibrary } from './models';

const FIELD_OF_VIEW = 28;
/** How far the view looks down on the Item. */
const ELEVATION = 0.55;
/** Breathing space round the Item. */
const PADDING = 1.04;

/** The square box at the top left that shows what the player places next. */
export class NextItemBox {
  private readonly name: HTMLElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  private readonly turntable = new Group();
  private readonly turf: Mesh;
  private readonly sun = new DirectionalLight('#ffe9c9', 2.8);
  private readonly centre = new Vector3();
  private distance = 1;
  private item: Item | null = null;
  /** What was last drawn, so an unchanged view costs nothing. */
  private drawn = '';

  constructor(
    root: HTMLElement,
    private readonly models: ModelLibrary,
  ) {
    this.name = root.querySelector<HTMLElement>('.next-item__name')!;
    const canvas = root.querySelector('canvas')!;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const { clientWidth, clientHeight } = canvas;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();

    this.turf = new Mesh(turfHex(), models.material);
    this.scene.add(new HemisphereLight('#e3f0ff', '#b9b07c', 2), this.sun, this.turntable);
  }

  setItem(item: Item): void {
    if (item === this.item) return;
    this.item = item;
    this.drawn = '';
    this.name.textContent = item.name;

    this.turntable.clear();
    if (!isRoadModel(item.model)) this.turntable.add(this.turf);
    for (const part of this.models.parts(item.model)) {
      const mesh = new Mesh(part.geometry, this.models.material);
      mesh.applyMatrix4(part.matrix);
      this.turntable.add(mesh);
    }
    this.frame();
  }

  /** `heading` is the main camera's compass direction, so both views face the same way. */
  render(angle: number, heading: number): void {
    const view = `${angle.toFixed(3)} ${heading.toFixed(3)}`;
    if (view === this.drawn) return;
    this.drawn = view;

    this.turntable.rotation.y = angle;
    const level = Math.cos(ELEVATION) * this.distance;
    this.camera.position.set(
      Math.sin(heading) * level,
      this.centre.y + Math.sin(ELEVATION) * this.distance,
      Math.cos(heading) * level,
    );
    this.camera.lookAt(this.centre);
    // Lit from over the viewer's left shoulder, whichever way they are facing.
    this.sun.position.set(Math.sin(heading - 0.7), 1.1, Math.cos(heading - 0.7));
    this.renderer.render(this.scene, this.camera);
  }

  /** Stands the camera back far enough to fit the Item in any Rotation. */
  private frame(): void {
    this.turntable.rotation.y = 0;
    const bounds = new Box3().setFromObject(this.turntable);
    const reach = Math.max(-bounds.min.x, bounds.max.x, -bounds.min.z, bounds.max.z, CORNER);
    const height = bounds.max.y;
    this.centre.set(0, height / 2, 0);
    const halfView = (FIELD_OF_VIEW * Math.PI) / 360;
    // Seen from above, the turf takes up less of the height than its full width.
    const halfHeight =
      (height / 2) * Math.cos(ELEVATION) + reach * Math.sin(ELEVATION);
    const halfWidth = reach / this.camera.aspect;
    this.distance = (Math.max(halfHeight, halfWidth) * PADDING) / Math.tan(halfView) + reach * 0.6;
  }
}

function turfHex(): CircleGeometry {
  const geometry = new CircleGeometry(CORNER, 6, Math.PI / 6);
  geometry.rotateX(-Math.PI / 2);
  const count = geometry.getAttribute('position').count;
  const uvs = Array.from({ length: count }, () => GRASS_UV).flat();
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return geometry;
}
