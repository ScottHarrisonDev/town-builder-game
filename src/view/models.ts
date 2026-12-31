import {
  type BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  ImageLoader,
  LoadingManager,
  Matrix4,
  type Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { APOTHEM } from './layout';

/** One rigid piece of a model. Most have one; windmills and the like have several. */
export interface ModelPart {
  readonly name: string;
  readonly geometry: BufferGeometry;
  /** Where the part sits within the model. */
  readonly matrix: Matrix4;
}

const ROAD_PREFIX = 'hex_road';

/** The kit's grass colour, as a position in its shared texture. */
export const GRASS_UV = [0.083, 0.576] as const;

/** The kit's grass is mustard under warm light, so its swatch is repainted greener. */
const GRASS_SWATCH = {
  x: 0,
  y: 0.5,
  width: 0.125,
  height: 0.25,
  light: '#b3dd62',
  dark: '#4c8a2c',
};

const TEXTURE = 'hexagons_medieval.png';
/** Stands in for the texture that every model names, so that it is not decoded for each one. */
const BLANK_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Loads the kit's models, which all share a single texture and so a single material. */
export class ModelLibrary {
  private constructor(
    private readonly models: ReadonlyMap<string, readonly ModelPart[]>,
    readonly material: MeshStandardMaterial,
  ) {}

  static async load(names: readonly string[]): Promise<ModelLibrary> {
    const path = `${import.meta.env.BASE_URL}models/`;
    const manager = new LoadingManager();
    manager.setURLModifier((url) => (url.endsWith(TEXTURE) ? BLANK_PIXEL : url));
    const loader = new GLTFLoader(manager).setPath(path);
    const loadingTexture = new ImageLoader().loadAsync(path + TEXTURE);
    const loadingModels = names.map(async (name) => {
      const { scene } = await loader.loadAsync(`${name}.gltf`);
      scene.updateMatrixWorld(true);
      const parts: ModelPart[] = [];
      scene.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        const geometry = name.startsWith(ROAD_PREFIX)
          ? squareOffRoad(mesh.geometry)
          : mesh.geometry;
        parts.push({ name: mesh.name, geometry, matrix: mesh.matrixWorld.clone() });
      });
      return [name, parts] as const;
    });
    const [image, ...entries] = await Promise.all([loadingTexture, ...loadingModels]);
    const material = new MeshStandardMaterial({ map: createTexture(image), roughness: 1 });
    return new ModelLibrary(new Map(entries), material);
  }

  parts(name: string): readonly ModelPart[] {
    const parts = this.models.get(name);
    if (!parts) throw new Error(`Model not loaded: ${name}`);
    return parts;
  }

  get names(): string[] {
    return [...this.models.keys()];
  }
}

/** The kit's texture, with its grass repainted. */
function createTexture(image: HTMLImageElement): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d')!;
  context.drawImage(image, 0, 0);

  const { x, y, width, height, light, dark } = GRASS_SWATCH;
  const top = y * canvas.height;
  const gradient = context.createLinearGradient(0, top, 0, top + height * canvas.height);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  context.fillStyle = gradient;
  context.fillRect(x, top, width * canvas.width, height * canvas.height);

  const texture = new CanvasTexture(canvas);
  texture.flipY = false; // As glTF expects.
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const LIP = 0.05;
const EDGE_NORMALS = [0, 60, 120, 180, 240, 300].map((degrees) => {
  const angle = (degrees * Math.PI) / 180;
  return { x: Math.cos(angle), z: Math.sin(angle) };
});

/**
 * Road models are free-standing tiles with deep sides and a sloping lip. Set into
 * a flat plane, that lip would show as a groove around every Road, so push the
 * rim of the grass out to the true hex edge and drop the buried sides. The kit's
 * shading of the flat grass is also slightly uneven, so make it exactly the plane's.
 */
function squareOffRoad(source: BufferGeometry): BufferGeometry {
  const position = source.getAttribute('position') as BufferAttribute;
  const normal = source.getAttribute('normal').clone() as BufferAttribute;
  const uv = source.getAttribute('uv').clone() as BufferAttribute;
  const index = source.getIndex();
  if (!index) throw new Error('Expected an indexed Road model');

  const points: number[] = [];
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i);
    const y = position.getY(i);
    let z = position.getZ(i);
    if (y > -0.001) {
      if (normal.getY(i) > 0.9) {
        normal.setXYZ(i, 0, 1, 0);
        uv.setXY(i, ...GRASS_UV);
      }
      const edges = EDGE_NORMALS.filter(
        (n) => Math.abs(x * n.x + z * n.z - (APOTHEM - LIP)) < 0.002,
      );
      if (edges.length > 1) {
        x *= APOTHEM / (APOTHEM - LIP);
        z *= APOTHEM / (APOTHEM - LIP);
      } else if (edges[0]) {
        x += edges[0].x * LIP;
        z += edges[0].z * LIP;
      }
    }
    points.push(x, y, z);
  }

  const triangles: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (corners.every((corner) => position.getY(corner) > -0.5)) triangles.push(...corners);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', normal);
  geometry.setAttribute('uv', uv);
  geometry.setIndex(triangles);
  return geometry;
}

export const isRoadModel = (name: string): boolean => name.startsWith(ROAD_PREFIX);
