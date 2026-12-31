import {
  DynamicDrawUsage,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  type Object3D,
} from 'three';

const MOTES_PER_PUFF = 14;
/** Enough for sixteen puffs at once. Beyond that the oldest motes are reused. */
const CAPACITY = MOTES_PER_PUFF * 16;
/** Where a puff starts and ends, measured from the centre of the Hex. */
const INNER = 0.6;
const OUTER = 1.2;

interface Mote {
  x: number;
  z: number;
  directionX: number;
  directionZ: number;
  size: number;
  reach: number;
  age: number;
  life: number;
}

/**
 * Puffs of dust from landing Items. The motes are solid and shrink away instead
 * of fading, which suits the kit and needs no sorting.
 */
export class Dust {
  readonly object: Object3D;
  private readonly mesh: InstancedMesh;
  private readonly motes: readonly Mote[];
  private readonly matrix = new Matrix4();
  private oldest = 0;

  constructor() {
    this.mesh = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      new MeshLambertMaterial({ color: '#efe3cb' }),
      CAPACITY,
    );
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.count = 0;
    this.object = this.mesh;
    this.motes = Array.from({ length: CAPACITY }, () => ({
      x: 0,
      z: 0,
      directionX: 0,
      directionZ: 0,
      size: 0,
      reach: 0,
      age: 0,
      life: 0,
    }));
  }

  puff(x: number, z: number): void {
    const turn = Math.random() * Math.PI * 2;
    for (let i = 0; i < MOTES_PER_PUFF; i++) {
      const mote = this.motes[this.oldest]!;
      this.oldest = (this.oldest + 1) % CAPACITY;
      const angle = turn + ((i + Math.random() * 0.7) / MOTES_PER_PUFF) * Math.PI * 2;
      mote.x = x;
      mote.z = z;
      mote.directionX = Math.cos(angle);
      mote.directionZ = Math.sin(angle);
      mote.size = 0.09 + Math.random() * 0.09;
      mote.reach = (OUTER - INNER) * (0.6 + Math.random() * 0.4);
      mote.age = 0;
      mote.life = 0.45 + Math.random() * 0.2;
    }
    this.mesh.visible = true;
  }

  update(seconds: number): void {
    if (!this.mesh.visible) return;
    let count = 0;
    for (const mote of this.motes) {
      if (mote.age >= mote.life) continue;
      mote.age += seconds;
      if (mote.age >= mote.life) continue;
      const progress = mote.age / mote.life;
      const slowing = 1 - (1 - progress) ** 3;
      const distance = INNER + mote.reach * slowing;
      // The square root makes motes billow up quickly and shrink away slowly.
      const size = mote.size * Math.sin(Math.PI * Math.sqrt(progress));
      this.matrix
        .makeScale(size, size * 0.75, size)
        .setPosition(
          mote.x + mote.directionX * distance,
          0.03 + 0.14 * slowing,
          mote.z + mote.directionZ * distance,
        );
      this.mesh.setMatrixAt(count++, this.matrix);
    }
    this.mesh.count = count;
    this.mesh.visible = count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
