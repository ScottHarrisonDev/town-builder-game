import { Color, Group, Mesh, type MeshStandardMaterial } from 'three';
import type { Item } from '../game/catalogue';
import type { Hex } from '../game/hex';
import { hexToWorld } from './layout';
import type { ModelLibrary } from './models';

const VALID = new Color('#ffffff');
const INVALID = new Color('#ff5a4d');
/** Lifts Roads, which sit slightly below the surface, clear of the grass. */
const HOVER = 0.08;

/** The translucent preview of the Next Item on the Hex being aimed at. */
export class Ghost {
  readonly group = new Group();
  private readonly material: MeshStandardMaterial;
  private item: Item | null = null;

  constructor(private readonly models: ModelLibrary) {
    this.material = models.material.clone();
    this.material.transparent = true;
    this.material.opacity = 0.68;
    this.group.visible = false;
    this.group.renderOrder = 2;
  }

  setItem(item: Item): void {
    if (item === this.item) return;
    this.item = item;
    this.group.clear();
    for (const part of this.models.parts(item.model)) {
      const mesh = new Mesh(part.geometry, this.material);
      mesh.applyMatrix4(part.matrix);
      this.group.add(mesh);
    }
  }

  showAt(hex: Hex, angle: number, valid: boolean): void {
    const { x, z } = hexToWorld(hex);
    this.group.position.set(x, HOVER, z);
    this.group.rotation.y = angle;
    this.material.color.copy(valid ? VALID : INVALID);
    this.material.emissive.copy(INVALID);
    this.material.emissiveIntensity = valid ? 0 : 0.55;
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
  }
}
