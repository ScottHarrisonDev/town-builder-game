import { rotationToAngle } from './layout';

/** Higher settles faster. */
const SPEED = 16;
const FULL_TURN = Math.PI * 2;

/**
 * Eases an angle round to the current Rotation. The Ghost and the Next Item box
 * share one, so they can never disagree.
 */
export class Turn {
  angle = 0;

  constructor(private rotation: number) {
    this.angle = rotationToAngle(rotation);
  }

  to(rotation: number): void {
    this.rotation = rotation;
  }

  update(seconds: number): void {
    const target = rotationToAngle(this.rotation);
    const remaining = shortestWay(target - this.angle);
    this.angle =
      Math.abs(remaining) < 0.001
        ? target
        : this.angle + remaining * (1 - Math.exp(-SPEED * seconds));
  }
}

const shortestWay = (angle: number): number =>
  angle - FULL_TURN * Math.round(angle / FULL_TURN);
