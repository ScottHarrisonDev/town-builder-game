import { type Camera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { Hex } from '../game/hex';
import { worldToHex } from './layout';

const GROUND = new Plane(new Vector3(0, 1, 0), 0);
/** Movement beyond this many pixels makes a press a drag, not a click. */
const CLICK_SLOP = 5;
/** Beyond this the ground is lost in haze. */
const REACH = 160;

/** Works out which Hex the mouse is pointing at, and tells clicks from drags. */
export class Aim {
  /** Called with the Hex under the cursor when the player left-clicks. */
  onClick: (hex: Hex) => void = () => {};
  private readonly raycaster = new Raycaster();
  private pointer: Vector2 | null = null;
  private press: { x: number; y: number; moved: boolean } | null = null;
  private dragging = false;

  constructor(
    private readonly camera: Camera,
    private readonly canvas: HTMLCanvasElement,
  ) {
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener('pointerleave', () => (this.pointer = null));
    canvas.addEventListener('pointermove', (event) => {
      this.moveTo(event);
      if (this.press && this.travelled(event) > CLICK_SLOP) this.press.moved = true;
      this.dragging = (event.buttons & ~1) !== 0;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.moveTo(event);
      // A press only counts as a click if no other button is involved. On a Mac,
      // Ctrl makes it a right click.
      this.press =
        event.button === 0 && event.buttons === 1 && !event.ctrlKey
          ? { x: event.clientX, y: event.clientY, moved: false }
          : null;
    });
    canvas.addEventListener('pointerup', (event) => {
      this.dragging = false;
      const press = this.press;
      this.press = null;
      if (event.button !== 0 || !press || press.moved) return;
      this.moveTo(event);
      const hex = this.hex();
      if (hex) this.onClick(hex);
    });
    canvas.addEventListener('pointercancel', () => {
      this.press = null;
      this.pointer = null;
      this.dragging = false;
    });
  }

  /** The Hex being aimed at, or null when the cursor is elsewhere or moving the camera. */
  hex(): Hex | null {
    if (!this.pointer || this.dragging) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const point = this.raycaster.ray.intersectPlane(GROUND, new Vector3());
    if (!point || point.distanceTo(this.raycaster.ray.origin) > REACH) return null;
    return worldToHex(point.x, point.z);
  }

  private moveTo(event: PointerEvent): void {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    this.pointer = new Vector2(
      ((event.clientX - left) / width) * 2 - 1,
      1 - ((event.clientY - top) / height) * 2,
    );
  }

  private travelled(event: PointerEvent): number {
    return this.press ? Math.hypot(event.clientX - this.press.x, event.clientY - this.press.y) : 0;
  }
}
