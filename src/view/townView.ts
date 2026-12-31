import { BatchedMesh, type Material, Matrix4 } from 'three';
import type { Item } from '../game/catalogue';
import type { PlacedItem } from '../game/game';
import { type Hex, hexKey } from '../game/hex';
import type { Ground } from './ground';
import { hexToWorld, rotationToAngle } from './layout';
import { isRoadModel, type ModelLibrary, type ModelPart } from './models';

interface StandingPart {
  readonly part: ModelPart;
  readonly instance: number;
  /** Set only on parts that turn. */
  readonly spin: Spin | undefined;
}

interface StandingItem {
  readonly placed: PlacedItem;
  readonly isRoad: boolean;
  readonly parts: readonly StandingPart[];
  /** Where the Item is now, which differs from where it rests while it lands. */
  readonly base: Matrix4;
  /** Keeps neighbouring windmills from turning in step. */
  readonly phase: number;
  /** Seconds since it was dropped. */
  age: number;
  touchedDown: boolean;
}

interface Spin {
  readonly name: string;
  /** Turns about the part's own axle, which runs through its origin in the kit. */
  readonly rotate: (matrix: Matrix4, angle: number) => Matrix4;
  /** Radians per second. */
  readonly speed: number;
}

const SPINS: readonly Spin[] = [
  { name: 'windmill_top_fan', rotate: (matrix, angle) => matrix.makeRotationZ(angle), speed: 0.7 },
  { name: 'lumbermill_saw', rotate: (matrix, angle) => matrix.makeRotationX(angle), speed: 1.1 },
];

/** From being dropped to touching the ground. */
export const FALL_SECONDS = 0.2;
const SETTLE_SECONDS = 0.25;
const DROP = 1.2;
const ROAD_DROP = 0.5;
/**
 * A Road's surface is beneath the grass. It touches down just above, so that it is
 * never hidden by grass that has yet to be cut away, then sinks into the opening.
 */
const ROAD_TOUCHDOWN = 0.07;
const SQUASH = 0.2;

const INITIAL_CAPACITY = 512;

/**
 * Draws the Town. Every model shares one material, so the whole Town is a single
 * batch in which copies of an Item share geometry.
 */
export class TownView {
  readonly mesh: BatchedMesh;
  /** Called as a dropped Item first touches the ground. */
  onLand: (hex: Hex, item: Item) => void = () => {};
  private readonly geometryIds = new Map<ModelPart, number>();
  private readonly standing = new Map<string, StandingItem>();
  private readonly landing = new Set<StandingItem>();
  private readonly turning = new Set<StandingItem>();
  private readonly matrix = new Matrix4();
  private readonly turn = new Matrix4();
  private seconds = 0;

  constructor(
    private readonly models: ModelLibrary,
    private readonly ground: Ground,
  ) {
    const parts = models.names.flatMap((name) => models.parts(name));
    const sum = (count: (part: ModelPart) => number) =>
      parts.reduce((total, part) => total + count(part), 0);
    this.mesh = new BatchedMesh(
      INITIAL_CAPACITY,
      sum(({ geometry }) => geometry.getAttribute('position').count),
      sum(({ geometry }) => geometry.getIndex()!.count),
      models.material as Material,
    );
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; // Items are culled one by one instead.
    for (const part of parts) this.geometryIds.set(part, this.mesh.addGeometry(part.geometry));
  }

  /**
   * Brings what is shown into line with the Town, adding and removing only what
   * changed. With `animate`, new Items drop into place.
   */
  sync(town: readonly PlacedItem[], { animate = false }: { animate?: boolean } = {}): void {
    const present = new Set(town);
    let roadsChanged = false;
    for (const [key, item] of this.standing) {
      if (present.has(item.placed)) continue;
      // Instance ids are reused, so nothing may go on moving a deleted one.
      this.landing.delete(item);
      this.turning.delete(item);
      for (const { instance } of item.parts) this.mesh.deleteInstance(instance);
      this.standing.delete(key);
      roadsChanged ||= item.isRoad;
    }
    for (const placed of town) {
      const key = hexKey(placed.hex);
      if (this.standing.has(key)) continue;
      const item = this.stand(placed, animate);
      this.standing.set(key, item);
      roadsChanged ||= item.isRoad;
    }
    if (roadsChanged) this.cutOutRoads();
  }

  /** Call every frame to move Items that are landing and parts that turn. */
  update(seconds: number): void {
    this.seconds += seconds;
    for (const item of this.landing) {
      item.age += seconds;
      this.pose(item);
      if (item.age >= FALL_SECONDS + SETTLE_SECONDS) this.landing.delete(item);
      if (item.touchedDown || item.age < FALL_SECONDS) continue;
      item.touchedDown = true;
      if (item.isRoad) this.cutOutRoads();
      this.onLand(item.placed.hex, item.placed.item);
    }
    for (const item of this.turning) {
      for (const part of item.parts) if (part.spin) this.posePart(item, part);
    }
  }

  private stand(placed: PlacedItem, animate: boolean): StandingItem {
    const { model } = placed.item;
    const parts = this.models.parts(model).map((part) => {
      if (this.mesh.instanceCount >= this.mesh.maxInstanceCount) {
        this.mesh.setInstanceCount(this.mesh.maxInstanceCount * 2);
      }
      return {
        part,
        instance: this.mesh.addInstance(this.geometryIds.get(part)!),
        spin: SPINS.find(({ name }) => part.name.includes(name)),
      };
    });
    const item: StandingItem = {
      placed,
      isRoad: isRoadModel(model),
      parts,
      base: new Matrix4(),
      phase: Math.random() * Math.PI * 2,
      age: animate ? 0 : Infinity,
      touchedDown: !animate,
    };
    if (animate) this.landing.add(item);
    if (parts.some(({ spin }) => spin)) this.turning.add(item);
    this.pose(item);
    return item;
  }

  private pose(item: StandingItem): void {
    const { hex, rotation } = item.placed;
    const { x, z } = hexToWorld(hex);
    const fallen = Math.min(item.age / FALL_SECONDS, 1);
    const settled = Math.min(Math.max(item.age - FALL_SECONDS, 0) / SETTLE_SECONDS, 1);
    const still = (1 - settled) ** 2;
    const above = 1 - fallen ** 2;

    item.base.makeRotationY(rotationToAngle(rotation));
    if (item.isRoad) {
      item.base.setPosition(x, (ROAD_DROP - ROAD_TOUCHDOWN) * above + ROAD_TOUCHDOWN * still, z);
    } else {
      // One dying wobble: down into a squash, a little past upright, then still.
      const squash = SQUASH * Math.sin(settled * Math.PI * 2) * still;
      const width = 1 + squash * 0.4;
      item.base
        .multiply(this.matrix.makeScale(width, 1 - squash, width))
        .setPosition(x, DROP * above, z);
    }
    for (const part of item.parts) this.posePart(item, part);
  }

  private posePart(item: StandingItem, { part, instance, spin }: StandingPart): void {
    this.matrix.multiplyMatrices(item.base, part.matrix);
    if (spin) {
      this.matrix.multiply(spin.rotate(this.turn, item.phase + this.seconds * spin.speed));
    }
    this.mesh.setMatrixAt(instance, this.matrix);
  }

  /** Opens the grass over every Road, except any still in the air. */
  private cutOutRoads(): void {
    const roads = [...this.standing.values()].filter((item) => item.isRoad && item.touchedDown);
    this.ground.setRoads(roads.map(({ placed }) => placed.hex));
  }
}
