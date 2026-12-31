import { MOUSE, type PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const PAN_KEYS: Readonly<Record<string, readonly [right: number, forward: number]>> = {
  KeyW: [0, 1],
  KeyS: [0, -1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};
/** How far past the edge of the Town the camera may wander. */
const MARGIN = 12;

/** Right-drag orbits, middle-drag or WASD pans, the wheel zooms. */
export class CameraControls {
  private readonly orbit: OrbitControls;
  private readonly held = new Set<string>();
  private townRadius = 0;

  constructor(
    private readonly camera: PerspectiveCamera,
    canvas: HTMLCanvasElement,
  ) {
    camera.position.set(9, 10, 15);
    this.orbit = new OrbitControls(camera, canvas);
    this.orbit.target.set(0, 1, 0);
    this.orbit.mouseButtons = { LEFT: null, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.ROTATE };
    this.orbit.screenSpacePanning = false;
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.09;
    this.orbit.minDistance = 6;
    this.orbit.maxDistance = 60;
    this.orbit.minPolarAngle = 0.15;
    this.orbit.maxPolarAngle = 1.38;
    this.orbit.zoomSpeed = 0.8;

    // Otherwise a middle click starts the browser's own auto-scroll.
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 1) event.preventDefault();
    });
    addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code in PAN_KEYS) this.held.add(event.code);
    });
    addEventListener('keyup', (event) => this.held.delete(event.code));
    // Key releases are missed while another window has focus, and macOS hides
    // the release of any key let go while Cmd is down.
    addEventListener('blur', () => this.held.clear());
    addEventListener('keydown', (event) => {
      if (event.key === 'Meta') this.held.clear();
    });
  }

  get focus(): Vector3 {
    return this.orbit.target;
  }

  /** The compass direction the camera looks from, as an angle about the vertical. */
  get heading(): number {
    return this.orbit.getAzimuthalAngle();
  }

  /** Tell the camera how far the Town reaches from the Castle. */
  setTownRadius(radius: number): void {
    this.townRadius = radius;
  }

  recentre(): void {
    const offset = this.camera.position.clone().sub(this.orbit.target);
    this.orbit.target.set(0, 1, 0);
    this.camera.position.copy(this.orbit.target).add(offset);
  }

  update(seconds: number): void {
    this.panWithKeys(seconds);
    this.orbit.update();
    this.keepNearTown();
  }

  private panWithKeys(seconds: number): void {
    let right = 0;
    let forward = 0;
    for (const code of this.held) {
      const [x, z] = PAN_KEYS[code]!;
      right += x;
      forward += z;
    }
    if (!right && !forward) return;
    const ahead = this.orbit.target.clone().sub(this.camera.position).setY(0).normalize();
    const side = new Vector3(-ahead.z, 0, ahead.x);
    const speed = 0.9 * this.orbit.getDistance() * seconds;
    this.shift(
      ahead.multiplyScalar(forward).addScaledVector(side, right).normalize().multiplyScalar(speed),
    );
  }

  private keepNearTown(): void {
    const { x, z } = this.orbit.target;
    const limit = this.townRadius + MARGIN;
    const distance = Math.hypot(x, z);
    if (distance <= limit) return;
    const excess = limit / distance - 1;
    this.shift(new Vector3(x * excess, 0, z * excess));
  }

  private shift(by: Vector3): void {
    this.orbit.target.add(by);
    this.camera.position.add(by);
  }
}
