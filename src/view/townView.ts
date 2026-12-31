import { BatchedMesh, type Material, Matrix4 } from 'three';
import type { PlacedItem } from '../game/game';
import { type Hex, hexKey } from '../game/hex';
import type { Ground } from './ground';
import { hexToWorld } from './layout';
import { isRoadModel, type ModelLibrary, type ModelPart } from './models';

interface StandingPart {
  readonly part: ModelPart;
  readonly instance: number;
}

interface StandingItem {
  readonly placed: PlacedItem;
  readonly parts: readonly StandingPart[];
}

const INITIAL_CAPACITY = 512;

/**
 * Draws the Town. Every model shares one material, so the whole Town is a single
 * batch in which copies of an Item share geometry.
 */
export class TownView {
  readonly mesh: BatchedMesh;
  private readonly geometryIds = new Map<ModelPart, number>();
  private readonly standing = new Map<string, StandingItem>();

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

  /** Brings what is shown into line with the Town, adding and removing only what changed. */
  sync(town: readonly PlacedItem[]): void {
    const present = new Set(town);
    let roadsChanged = false;
    for (const [key, item] of this.standing) {
      if (present.has(item.placed)) continue;
      for (const { instance } of item.parts) this.mesh.deleteInstance(instance);
      this.standing.delete(key);
      roadsChanged ||= isRoadModel(item.placed.item.model);
    }
    for (const placed of town) {
      const key = hexKey(placed.hex);
      if (this.standing.has(key)) continue;
      this.standing.set(key, this.stand(placed));
      roadsChanged ||= isRoadModel(placed.item.model);
    }
    if (roadsChanged) this.ground.setRoads(this.roadHexes());
  }

  private stand(placed: PlacedItem): StandingItem {
    const parts = this.models.parts(placed.item.model).map((part) => {
      if (this.mesh.instanceCount >= this.mesh.maxInstanceCount) {
        this.mesh.setInstanceCount(this.mesh.maxInstanceCount * 2);
      }
      return { part, instance: this.mesh.addInstance(this.geometryIds.get(part)!) };
    });
    const standing = { placed, parts };
    this.pose(standing);
    return standing;
  }

  private pose({ placed, parts }: StandingItem): void {
    const { x, z } = hexToWorld(placed.hex);
    const base = new Matrix4().makeTranslation(x, 0, z);
    for (const { part, instance } of parts) {
      this.mesh.setMatrixAt(instance, base.clone().multiply(part.matrix));
    }
  }

  private roadHexes(): Hex[] {
    return [...this.standing.values()]
      .filter(({ placed }) => isRoadModel(placed.item.model))
      .map(({ placed }) => placed.hex);
  }
}
