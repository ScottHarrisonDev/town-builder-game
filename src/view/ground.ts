import {
  type BufferGeometry,
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  NotEqualStencilFunc,
  ReplaceStencilOp,
  type Vector3,
} from 'three';
import type { Hex } from '../game/hex';
import { CORNER, hexToWorld } from './layout';
import { GRASS_UV } from './models';

const RADIUS = 500;
/** Just below the surface of a Road, which is 0.05 beneath the grass. */
const UNDERLAY_DEPTH = -0.07;
const INITIAL_CAPACITY = 256;

/**
 * Endless grass. It uses the kit's own material, so it matches the grass built
 * into Road models exactly. Roads sit slightly below the surface, so the plane is
 * cut away over their Hexes with the stencil buffer.
 */
export class Ground {
  readonly group = new Group();
  private readonly plane: Mesh;
  private readonly underlay: Mesh;
  private cutouts: InstancedMesh;

  constructor(kitMaterial: MeshStandardMaterial) {
    const geometry = grassDisc();

    const material = kitMaterial.clone();
    material.stencilWrite = true;
    material.stencilRef = 1;
    material.stencilFunc = NotEqualStencilFunc;
    this.plane = new Mesh(geometry, material);
    this.plane.renderOrder = -1;
    this.plane.receiveShadow = true;

    // Fills the hairline step where a Road runs out into open grass.
    this.underlay = new Mesh(geometry, kitMaterial);
    this.underlay.position.y = UNDERLAY_DEPTH;
    this.underlay.receiveShadow = true;

    this.cutouts = createCutouts(INITIAL_CAPACITY);
    this.group.add(this.cutouts, this.plane, this.underlay);
  }

  setRoads(hexes: readonly Hex[]): void {
    if (hexes.length > this.cutouts.instanceMatrix.count) {
      this.group.remove(this.cutouts);
      this.cutouts.dispose();
      this.cutouts = createCutouts(hexes.length * 2);
      this.group.add(this.cutouts);
    }
    const matrix = new Matrix4();
    hexes.forEach((hex, i) => {
      const { x, z } = hexToWorld(hex);
      this.cutouts.setMatrixAt(i, matrix.makeTranslation(x, 0, z));
    });
    this.cutouts.count = hexes.length;
    this.cutouts.instanceMatrix.needsUpdate = true;
  }

  /** Slide the disc along beneath the camera so its rim is never seen. */
  follow(focus: Vector3): void {
    this.plane.position.set(focus.x, 0, focus.z);
    this.underlay.position.set(focus.x, UNDERLAY_DEPTH, focus.z);
  }
}

function grassDisc(): BufferGeometry {
  const geometry = new CircleGeometry(RADIUS, 48).rotateX(-Math.PI / 2);
  const count = geometry.getAttribute('position').count;
  const uvs = Array.from({ length: count }, () => GRASS_UV).flat();
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return geometry;
}

function createCutouts(capacity: number): InstancedMesh {
  // Slightly small, so the plane overlaps each Road's rim instead of leaving a crack.
  const geometry = new CircleGeometry(CORNER * 0.998, 6, Math.PI / 6).rotateX(-Math.PI / 2);
  const material = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  material.stencilWrite = true;
  material.stencilRef = 1;
  material.stencilZPass = ReplaceStencilOp;
  const cutouts = new InstancedMesh(geometry, material, capacity);
  cutouts.count = 0;
  cutouts.renderOrder = -2;
  cutouts.frustumCulled = false;
  return cutouts;
}
