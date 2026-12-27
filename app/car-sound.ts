import type { CarId } from "./driveway";

/** What the car is doing right now. Speeds are in ground units a second. */
export type Ride = { speed: number; top: number; gas: boolean; brake: boolean; slide: number; air: boolean; on: boolean };

type Voice = { type: OscillatorType; ratio: number; volume: number };
type Engine = {
  idle: number;
  redline: number;
  /** Top speed of each gear, as a share of the car's top speed. An electric car has one. */
  gears: number[];
  voices: Voice[];
  /** How hard the sound is pushed until it growls. */
  growl: number;
  /** Brightness, idling and flat out. */
  tone: [number, number];
  volume: number;
  /** Tires on the road. */
  road: { pitch: number; volume: number };
  brake: { type: OscillatorType; pitches: number[]; volume: number; shudder: number; hiss: number };
};

/** Made from scratch, each after how that kind of car really sounds. */
const ENGINES: Record<CarId, Engine> = {
  // A flat six that revs forever: raspy, with quick shifts. The brakes sing a little.
  porsche: {
    idle: 900,
    redline: 8200,
    gears: [0.17, 0.28, 0.41, 0.55, 0.7, 0.85, 1.01],
    voices: [{ type: "sawtooth", ratio: 1, volume: 0.5 }, { type: "sawtooth", ratio: 0.5, volume: 0.34 }, { type: "square", ratio: 1.5, volume: 0.13 }, { type: "sawtooth", ratio: 2.01, volume: 0.16 }],
    growl: 3.2,
    tone: [800, 3800],
    volume: 0.13,
    road: { pitch: 900, volume: 0.05 },
    brake: { type: "sine", pitches: [2350, 3130], volume: 0.028, shudder: 0, hiss: 0.05 },
  },
  // A big, lazy V6 with knobby tires that hum, and brakes that groan.
  jeep: {
    idle: 680,
    redline: 4900,
    gears: [0.2, 0.36, 0.55, 0.78, 1.01],
    voices: [{ type: "square", ratio: 1, volume: 0.34 }, { type: "triangle", ratio: 0.5, volume: 0.6 }, { type: "sawtooth", ratio: 0.25, volume: 0.26 }],
    growl: 4,
    // Bright enough for laptop speakers, which can't play the deep part.
    tone: [560, 1500],
    volume: 0.15,
    road: { pitch: 240, volume: 0.13 },
    brake: { type: "sawtooth", pitches: [196, 421], volume: 0.022, shudder: 17, hiss: 0.08 },
  },
  // No engine at all: a motor whine that climbs with speed, and falls again as it slows itself down.
  rivian: {
    idle: 0,
    redline: 13500,
    gears: [1.01],
    voices: [{ type: "sine", ratio: 1, volume: 0.5 }, { type: "sine", ratio: 2.02, volume: 0.2 }, { type: "sine", ratio: 0.5, volume: 0.24 }],
    growl: 0,
    tone: [2400, 4200],
    volume: 0.045,
    road: { pitch: 520, volume: 0.08 },
    brake: { type: "sine", pitches: [1180], volume: 0.006, shudder: 0, hiss: 0.045 },
  },
};

export class CarSound {
  private readonly context = new AudioContext();
  private readonly output = this.context.createGain();
  private readonly engine: Engine;
  private readonly waves: { wave: OscillatorNode; ratio: number }[];
  private readonly power = this.context.createGain();
  private readonly tone = this.context.createBiquadFilter();
  private readonly road: GainNode;
  private readonly squeal = this.context.createGain();
  private readonly rub: GainNode;
  private readonly skid: GainNode;
  private gear = 0;
  private revs = 0;
  /** Seconds left of a gear change. */
  private shift = 0;
  private readonly hidden = () => void (document.hidden ? this.context.suspend() : this.context.resume());

  constructor(car: CarId, muted: boolean) {
    const { context, output, power, tone, squeal } = this;
    const engine = ENGINES[car];
    this.engine = engine;
    this.revs = engine.idle;
    output.gain.value = muted ? 0 : 1;
    output.connect(context.createDynamicsCompressor()).connect(context.destination);

    let into: AudioNode = tone;
    if (engine.growl) {
      const shaper = context.createWaveShaper();
      shaper.curve = Float32Array.from({ length: 512 }, (_, i) => Math.tanh((i / 255.5 - 1) * engine.growl));
      shaper.connect(tone);
      into = shaper;
    }
    tone.type = "lowpass";
    tone.Q.value = 1.4;
    power.gain.value = 0;
    tone.connect(power).connect(output);
    this.waves = engine.voices.map(({ type, ratio, volume }) => {
      const wave = context.createOscillator();
      const gain = context.createGain();
      wave.type = type;
      gain.gain.value = volume;
      wave.connect(gain).connect(into);
      wave.start();
      return { wave, ratio };
    });

    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    const hiss = (pitch: number, sharp: number) => {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = noise;
      source.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = pitch;
      filter.Q.value = sharp;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(output);
      source.start();
      return gain;
    };
    this.road = hiss(engine.road.pitch, 0.7);
    this.rub = hiss(3400, 0.9);
    this.skid = hiss(1050, 7);

    squeal.gain.value = 0;
    let last: AudioNode = squeal;
    if (engine.brake.shudder) {
      // Groaning brakes grab and let go, over and over.
      const wobble = context.createGain();
      const slow = context.createOscillator();
      const depth = context.createGain();
      wobble.gain.value = 0.6;
      depth.gain.value = 0.4;
      slow.frequency.value = engine.brake.shudder;
      slow.connect(depth).connect(wobble.gain);
      slow.start();
      squeal.connect(wobble);
      last = wobble;
    }
    last.connect(output);
    for (const pitch of engine.brake.pitches) {
      const wave = context.createOscillator();
      wave.type = engine.brake.type;
      wave.frequency.value = pitch;
      wave.connect(squeal);
      wave.start();
    }
    document.addEventListener("visibilitychange", this.hidden);
  }

  /** Browsers may hold the sound back until a key or a tap. */
  wake() {
    if (this.context.state === "suspended" && !document.hidden) void this.context.resume();
  }

  setMuted(muted: boolean) {
    this.output.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.03);
  }

  update(dt: number, { speed, top, gas, brake, slide, air, on }: Ride) {
    const { engine, context } = this;
    const now = context.currentTime;
    const ease = (param: AudioParam, value: number, time = 0.04) => param.setTargetAtTime(value, now, time);
    const share = Math.min(1, speed / top);
    const { gears } = engine;
    this.shift = Math.max(0, this.shift - dt);
    if (this.gear < gears.length - 1 && share > gears[this.gear] * 0.97) {
      this.gear += 1;
      this.shift = 0.13;
    } else if (this.gear > 0 && share < gears[this.gear - 1] * 0.78) this.gear -= 1;

    // Wheels in the air spin up.
    const wanted = engine.idle + (engine.redline - engine.idle) * Math.min(1, (share / gears[this.gear]) * 0.95 + (air && gas ? 0.25 : 0) + (gas ? 0.05 : 0));
    this.revs += (wanted - this.revs) * (1 - Math.exp(-dt * 11));
    // Six cylinders fire three times a turn. The motor's whine is its own thing.
    const pitch = engine.idle ? (this.revs / 60) * 3 : 60 + (this.revs / 60) * 7;
    for (const { wave, ratio } of this.waves) ease(wave.frequency, Math.max(20, pitch * ratio), 0.02);
    const revving = this.revs / engine.redline;
    const load = gas ? 1 : 0.5;
    ease(this.tone.frequency, engine.tone[0] + (engine.tone[1] - engine.tone[0]) * revving * (gas ? 1 : 0.55));
    const loud = engine.idle ? 0.45 + revving * 0.55 : Math.min(1, share * 3);
    ease(this.power.gain, on ? engine.volume * loud * load * (this.shift ? 0.25 : 1) : 0, on ? 0.03 : 0.2);

    const rolling = on && !air ? share : 0;
    const stopping = on && brake && !air && speed > 6 ? 1 : 0;
    ease(this.road.gain, engine.road.volume * rolling);
    // Brakes make the most noise just before the car stops.
    ease(this.squeal.gain, stopping * engine.brake.volume * Math.max(0.15, 1 - speed / 130), 0.06);
    ease(this.rub.gain, stopping * engine.brake.hiss * Math.min(1, speed / 60));
    ease(this.skid.gain, on && !air ? Math.min(0.5, Math.max(0, slide - 34) / 110 + (stopping && speed > 150 ? 0.16 : 0)) : 0);
  }

  close() {
    document.removeEventListener("visibilitychange", this.hidden);
    void this.context.close();
  }
}
