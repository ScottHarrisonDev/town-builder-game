import {
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  type Object3D,
  Vector3,
} from 'three';
import type { ModelLibrary } from './models';

const COUNT = 7;
/** How far from the focus clouds reach. They shrink to nothing before the edge. */
const REACH = 40;
const EDGE = 12;
/** Clear of the Castle's flag, yet low enough to be seen by a camera looking down. */
const LOWEST = 6;
const HIGHEST = 11;
const WIND = { x: 0.85, z: 0.3 };

interface Cloud {
  readonly mesh: InstancedMesh;
  readonly index: number;
  readonly position: Vector3;
  readonly turn: Matrix4;
  readonly size: number;
  readonly pace: number;
  /** From 0 to 1: how far this cloud has eased into view. */
  shown: number;
}

/**
 * Clouds drifting past the Town. The camera always looks down, so clouds have to
 * float below it to be seen at all. To stay out of the way, any that would cover
 * the middle of the view shrink until they have passed.
 */
export class Clouds {
  readonly object: Object3D;
  private readonly clouds: readonly Cloud[];
  private readonly meshes: readonly InstancedMesh[];
  /** Where the camera was last frame. */
  private readonly eye = new Vector3(0, 100, 0);
  private readonly matrix = new Matrix4();
  private readonly scale = new Vector3();

  constructor(models: ModelLibrary) {
    // Sharing the kit's own material would make three.js swap shader variants every frame.
    const material = models.material.clone();
    this.meshes = ['cloud_big', 'cloud_small'].map((name) => {
      const part = models.parts(name)[0]!;
      const mesh = new InstancedMesh(part.geometry, material, COUNT);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      return mesh;
    });
    this.meshes[0]!.onBeforeRender = (_renderer, _scene, camera) => {
      this.eye.setFromMatrixPosition(camera.matrixWorld);
    };
    this.object = new Group().add(...this.meshes);

    this.clouds = Array.from({ length: COUNT }, (_, i) => {
      const mesh = this.meshes[i % this.meshes.length]!;
      // Golden-angle steps scatter the clouds without letting them bunch up.
      const angle = i * 2.4 + Math.random();
      const distance = REACH * Math.sqrt((i + 0.5) / COUNT);
      return {
        mesh,
        index: mesh.count++,
        position: new Vector3(
          Math.cos(angle) * distance,
          MathUtils.randFloat(LOWEST, HIGHEST),
          Math.sin(angle) * distance,
        ),
        turn: new Matrix4().makeRotationY(MathUtils.randFloatSpread(0.8)),
        size: MathUtils.randFloat(1.1, 1.6),
        pace: MathUtils.randFloat(0.8, 1.2),
        shown: 0,
      };
    });
  }

  update(seconds: number, focus: Vector3): void {
    const easing = 1 - Math.exp(-3 * seconds);
    for (const cloud of this.clouds) {
      const { position } = cloud;
      position.x = wrap(position.x + WIND.x * cloud.pace * seconds, focus.x);
      position.z = wrap(position.z + WIND.z * cloud.pace * seconds, focus.z);
      cloud.shown += (this.clearance(position, focus) - cloud.shown) * easing;

      const fromFocus = Math.hypot(position.x - focus.x, position.z - focus.z);
      const edge = 1 - MathUtils.smoothstep(fromFocus, REACH - EDGE, REACH);
      this.scale.setScalar(cloud.size * cloud.shown * edge);
      this.matrix.copy(cloud.turn).scale(this.scale).setPosition(position);
      cloud.mesh.setMatrixAt(cloud.index, this.matrix);
    }
    for (const mesh of this.meshes) mesh.instanceMatrix.needsUpdate = true;
  }

  /** 0 for a cloud that is in the player's way, 1 for one well clear. */
  private clearance(cloud: Vector3, focus: Vector3): number {
    const { eye } = this;
    const fromEye = MathUtils.smoothstep(cloud.distanceTo(eye), 7, 14);
    if (eye.y <= cloud.y) return fromEye;
    // Follow the line of sight through the cloud to the ground it would hide.
    const along = eye.y / (eye.y - cloud.y);
    const x = eye.x + (cloud.x - eye.x) * along;
    const z = eye.z + (cloud.z - eye.z) * along;
    const kept = Math.max(7, 0.38 * eye.distanceTo(focus));
    const hidden = Math.hypot(x - focus.x, z - focus.z);
    return fromEye * MathUtils.smoothstep(hidden, kept, kept * 1.5);
  }
}

/** Moves a coordinate by whole widths of the cloudy area until it is within reach of `centre`. */
const wrap = (value: number, centre: number): number =>
  value - 2 * REACH * Math.round((value - centre) / (2 * REACH));
