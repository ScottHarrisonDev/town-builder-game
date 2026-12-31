import { InstancedMesh, Matrix4, MeshBasicMaterial, RingGeometry } from 'three';
import { type Hex, hexesWithin } from '../game/hex';
import { CORNER, hexToWorld } from './layout';

/** How many Hexes out from the cursor outlines appear. */
const RADIUS = 2;
const CAPACITY = hexesWithin({ q: 0, r: 0 }, RADIUS).length;

/** Faint outlines on the valid Hexes around the cursor. */
export class HexOutlines {
  readonly mesh: InstancedMesh;

  constructor() {
    const ring = new RingGeometry(CORNER * 0.9, CORNER * 0.94, 6, 1, Math.PI / 6);
    this.mesh = new InstancedMesh(
      ring.rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: '#fffbe8', transparent: true, opacity: 0.5, depthWrite: false }),
      CAPACITY,
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.count = 0;
  }

  showAround(centre: Hex, isValid: (hex: Hex) => boolean): void {
    const hexes = hexesWithin(centre, RADIUS).filter(isValid);
    const matrix = new Matrix4();
    hexes.forEach((hex, i) => {
      const { x, z } = hexToWorld(hex);
      this.mesh.setMatrixAt(i, matrix.makeTranslation(x, 0.02, z));
    });
    this.mesh.count = hexes.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  hide(): void {
    this.mesh.count = 0;
  }
}
