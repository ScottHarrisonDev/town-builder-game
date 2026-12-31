/** The game's sounds, generated so there are no audio files to load. */
export class Sound {
  private context: AudioContext | null = null;
  /** Everything plays through this. Null until the first sound and after muting. */
  private output: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private isMuted: boolean;

  constructor(muted: boolean) {
    this.isMuted = muted;
  }

  get muted(): boolean {
    return this.isMuted;
  }

  set muted(muted: boolean) {
    this.isMuted = muted;
    if (!muted || !this.context || !this.output) return;
    // Discarding the output keeps a ringing sound from returning if unmuted at
    // once. The very short fade avoids a click.
    this.output.gain.setTargetAtTime(0, this.context.currentTime, 0.005);
    this.output = null;
  }

  /**
   * A soft wooden thunk, `delay` seconds from now. Call it from the click itself:
   * some browsers only let audio begin during one.
   */
  place(delay = 0): void {
    const audio = this.ready();
    if (!audio) return;
    const { context, output } = audio;
    const now = context.currentTime + delay;
    const pitch = vary(0.08);

    const body = context.createOscillator();
    body.frequency.setValueAtTime(210 * pitch, now);
    body.frequency.exponentialRampToValueAtTime(85 * pitch, now + 0.09);
    body.connect(envelope(context, output, now, 0.45, 0.22));
    body.start(now);
    body.stop(now + 0.25);

    const knock = context.createBufferSource();
    knock.buffer = this.noise ??= createNoise(context);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 650 * pitch;
    filter.Q.value = 1.2;
    knock.connect(filter).connect(envelope(context, output, now, 0.35, 0.06));
    knock.start(now);
  }

  /** A light tick. */
  rotate(): void {
    const audio = this.ready();
    if (!audio) return;
    const { context, output } = audio;
    const now = context.currentTime;
    const pitch = vary(0.06);

    const tick = context.createOscillator();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(1900 * pitch, now);
    tick.frequency.exponentialRampToValueAtTime(1200 * pitch, now + 0.03);
    tick.connect(envelope(context, output, now, 0.07, 0.035));
    tick.start(now);
    tick.stop(now + 0.05);
  }

  /** Null when nothing should or can be heard: sound is a nicety, so failures are ignored. */
  private ready(): { context: AudioContext; output: GainNode } | null {
    if (this.isMuted) return null;
    // Browsers warn about audio that starts before the player has done anything.
    if (navigator.userActivation?.hasBeenActive === false) return null;
    try {
      this.context ??= new AudioContext();
    } catch {
      return null;
    }
    if (this.context.state !== 'running') this.context.resume().catch(() => {});
    if (!this.output) {
      this.output = this.context.createGain();
      this.output.connect(this.context.destination);
    }
    return { context: this.context, output: this.output };
  }
}

/** A random factor near 1, so that repeated sounds do not grate. */
const vary = (amount: number): number => 1 + (Math.random() * 2 - 1) * amount;

function envelope(
  context: AudioContext,
  output: AudioNode,
  start: number,
  peak: number,
  length: number,
): GainNode {
  const gain = context.createGain();
  // Exponential ramps cannot touch zero.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(output);
  return gain;
}

function createNoise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.08), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}
