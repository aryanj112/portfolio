/** Every scary sound downstairs, made up on the spot. No recordings. */
export class BasementAudio {
  protected readonly context = new AudioContext();
  protected readonly output = this.context.createGain();
  protected readonly noise: AudioBuffer;
  private dread: GainNode | null = null;
  private timer = 0;
  private running: GainNode | null = null;

  /** Make this inside a click, or browsers keep it silent. */
  constructor(muted: boolean) {
    const { context } = this;
    this.output.gain.value = muted ? 0 : 0.55;
    this.output.connect(context.createDynamicsCompressor()).connect(context.destination);
    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    void context.resume();
  }

  protected tone(type: OscillatorType, from: number, to: number, at: number, length: number, volume: number, into: AudioNode = this.output) {
    const { context } = this;
    const start = context.currentTime + at;
    const wave = context.createOscillator();
    const gain = context.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(from, start);
    wave.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.02, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    wave.connect(gain).connect(into);
    wave.start(start);
    wave.stop(start + length);
  }

  protected hiss(kind: BiquadFilterType, pitch: number, at: number, length: number, volume: number) {
    const { context } = this;
    const start = context.currentTime + at;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = kind;
    filter.frequency.value = pitch;
    filter.Q.value = 2;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    source.connect(filter).connect(gain).connect(this.output);
    source.start(start, Math.random());
    source.stop(start + length);
  }

  /** Low, sour strings and a heartbeat that keeps getting faster. `nerves` runs from 0 to 1. */
  startDread(nerves: () => number) {
    this.stopDread();
    const { context } = this;
    const dread = context.createGain();
    dread.gain.value = 0;
    dread.gain.linearRampToValueAtTime(0.5, context.currentTime + 4);
    const dark = context.createBiquadFilter();
    dark.frequency.value = 420;
    dark.connect(dread).connect(this.output);
    for (const [pitch, wobble] of [[55, 0.13], [58.3, 0.17], [82.4, 0.09], [116.5, 0.21]]) {
      const wave = context.createOscillator();
      const gain = context.createGain();
      const slow = context.createOscillator();
      const depth = context.createGain();
      wave.type = "sawtooth";
      wave.frequency.value = pitch;
      gain.gain.value = 0.11;
      slow.frequency.value = wobble;
      depth.gain.value = 0.08;
      slow.connect(depth).connect(gain.gain);
      wave.connect(gain).connect(dark);
      wave.start();
      slow.start();
    }
    this.dread = dread;
    const beat = () => {
      const fear = nerves();
      this.tone("sine", 62, 38, 0, 0.16, 0.5 + fear * 0.4);
      this.tone("sine", 54, 34, 0.2, 0.18, 0.35 + fear * 0.3);
      // Now and then something scrapes.
      if (Math.random() < 0.22) this.tone("sine", 900 + Math.random() * 500, 700, 0.3, 1.4, 0.02 + fear * 0.02);
      this.timer = window.setTimeout(beat, 1150 - fear * 640);
    };
    this.timer = window.setTimeout(beat, 1200);
  }

  stopDread() {
    window.clearTimeout(this.timer);
    this.dread?.gain.cancelScheduledValues(this.context.currentTime);
    this.dread?.gain.setTargetAtTime(0, this.context.currentTime, 0.08);
    this.dread = null;
  }

  /** An old board under his foot. */
  creak(loud: number) {
    const pitch = 130 + Math.random() * 120;
    this.hiss("lowpass", 240, 0, 0.12, 0.6 * loud);
    this.tone("sawtooth", pitch, pitch * (1.3 + Math.random() * 0.5), 0.03, 0.22 + Math.random() * 0.2, 0.05 * loud);
    this.tone("square", pitch * 2.02, pitch * 2.7, 0.06, 0.2, 0.012 * loud);
  }

  step() {
    this.hiss("lowpass", 300, 0, 0.07, 0.22);
  }

  door() {
    this.tone("sawtooth", 210, 330, 0, 0.7, 0.04);
    this.hiss("lowpass", 200, 0.72, 0.2, 0.8);
  }

  /** The jump. */
  sting(soft: boolean) {
    this.stopDread();
    if (soft) {
      this.tone("sine", 220, 160, 0, 1.2, 0.15);
      return;
    }
    this.tone("sine", 95, 28, 0, 1.4, 1);
    this.hiss("bandpass", 2600, 0, 0.5, 0.7);
    for (const pitch of [622, 659, 932, 988, 1397, 1480]) this.tone("sawtooth", pitch, pitch * 1.19, Math.random() * 0.03, 1.25, 0.13);
    for (let i = 0; i < 4; i += 1) this.tone("sawtooth", 1760, 1661, 0.3 + i * 0.22, 0.18, 0.12);
  }

  /** Lights on. */
  click() {
    this.hiss("highpass", 2400, 0, 0.04, 0.5);
    this.tone("sine", 120, 119, 0.05, 1.2, 0.05);
  }

  /** Fizz into a glass. */
  pour() {
    this.hiss("bandpass", 1500, 0, 1.5, 0.5);
    for (let i = 0; i < 9; i += 1) this.tone("sine", 260 + i * 38, 330 + i * 46, i * 0.15, 0.1, 0.1);
  }

  gulp() {
    for (let i = 0; i < 3; i += 1) this.tone("sine", 210, 95, i * 0.28, 0.14, 0.4);
    this.tone("sine", 1900, 1880, 0.95, 0.3, 0.05);
  }

  flush() {
    this.hiss("lowpass", 900, 0, 3.4, 1.2);
    this.hiss("bandpass", 420, 0.4, 2.6, 1);
    for (let i = 0; i < 7; i += 1) this.tone("sine", 150 - i * 8, 80, 2.1 + i * 0.13, 0.12, 0.25);
  }

  squeak() {
    this.tone("square", 900, 1700, 0, 0.09, 0.08);
    this.tone("square", 1500, 800, 0.12, 0.13, 0.07);
  }

  curtain() {
    for (let i = 0; i < 6; i += 1) this.hiss("bandpass", 2600 + i * 200, i * 0.06, 0.07, 0.35);
  }

  /** Running water: 0 is off, 1 is the shower. */
  water(flow: number) {
    const { context } = this;
    if (!this.running) {
      if (!flow) return;
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      this.running = context.createGain();
      this.running.gain.value = 0;
      source.buffer = this.noise;
      source.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = 1700;
      filter.Q.value = 0.6;
      source.connect(filter).connect(this.running).connect(this.output);
      source.start();
    }
    this.running.gain.setTargetAtTime(flow * 0.35, context.currentTime, 0.12);
  }

  close() {
    this.stopDread();
    void this.context.close();
  }
}
