import { BasementAudio } from "./basement-audio";

/** The sounds of a prison that is supposed to be empty. Made up on the spot like everything else. */
export class JailAudio extends BasementAudio {
  private idle = 0;
  private siren = 0;
  private tune = 0;
  private nerves: () => number = () => 0;

  /** A low hum, with gates and drips somewhere far off. */
  startRoom() {
    const { context } = this;
    const hum = context.createGain();
    hum.gain.value = 0;
    hum.gain.linearRampToValueAtTime(0.05, context.currentTime + 2);
    hum.connect(this.output);
    for (const pitch of [60, 120.4, 181]) {
      const wave = context.createOscillator();
      wave.frequency.value = pitch;
      wave.connect(hum);
      wave.start();
    }
    const noise = () => {
      if (Math.random() < 0.55) this.tone("sine", 1500 + Math.random() * 500, 900, 0, 0.12, 0.05);
      else this.clang(0.16);
      this.idle = window.setTimeout(noise, 2600 + Math.random() * 5200);
    };
    this.idle = window.setTimeout(noise, 2400);
  }

  /** Sour strings and a heartbeat, with an old music box somewhere that can't keep in tune. */
  startScore(nerves: () => number, loud = 1) {
    this.nerves = nerves;
    this.startDread(nerves);
    window.clearTimeout(this.tune);
    // Semitones over a low A. Written for this place, nothing borrowed.
    const melody = [0, 3, 7, 6, null, 3, 2, null, 0, 3, 8, 7, null, null, 11, null, 12, 8, 6, 3, null, 2, -1, null, 0, null, null, null];
    let at = 0;
    const play = () => {
      const step = melody[at % melody.length];
      at += 1;
      if (step !== null) {
        const pitch = 440 * 2 ** (step / 12) * (1 + (Math.random() - 0.5) * 0.018);
        this.tone("sine", pitch * 2, pitch * 1.994, 0, 1.7, 0.075 * loud);
        this.tone("triangle", pitch * 4.02, pitch * 4, 0, 0.5, 0.018 * loud);
        if (at % 7 === 1) this.tone("sine", pitch / 2, pitch / 2.06, 0, 2.8, 0.09 * loud);
      }
      // It winds down, stops, and starts again.
      const tired = (at % melody.length) / melody.length;
      this.tune = window.setTimeout(play, 430 + tired * 330 + (at % melody.length === 0 ? 3400 : 0));
    };
    this.tune = window.setTimeout(play, 1600);
  }

  /** Someone breathing words, too quiet to make out. */
  whisper() {
    for (let i = 0; i < 9; i += 1) this.hiss("bandpass", 1500 + Math.random() * 2600, i * 0.13 + Math.random() * 0.05, 0.1 + Math.random() * 0.1, 0.22);
  }

  sting(soft: boolean) {
    super.sting(soft);
    window.setTimeout(() => {
      if (this.context.state !== "closed") this.startDread(this.nerves);
    }, 2600);
  }

  clang(loud = 0.6) {
    for (const pitch of [212, 341, 557, 903]) this.tone("triangle", pitch, pitch * 0.985, 0, 0.9, 0.2 * loud);
    this.hiss("bandpass", 1300, 0, 0.12, loud);
  }

  /** A low murmur under the words, soft enough to sit behind the music. */
  mumble(deep: boolean) {
    for (let i = 0; i < 4; i += 1) {
      const pitch = (deep ? 98 : 132) * (0.92 + Math.random() * 0.2);
      this.tone("sine", pitch, pitch * 0.88, i * 0.15, 0.14, 0.16);
      this.tone("triangle", pitch * 2, pitch * 1.8, i * 0.15, 0.1, 0.025);
    }
  }

  /** The lights dip and a radio crackles. */
  crackle() {
    for (let i = 0; i < 5; i += 1) this.hiss("bandpass", 1800 + i * 160, i * 0.12, 0.09, 0.5);
    this.tone("sine", 70, 42, 0, 0.8, 0.4);
  }

  alarm(on: boolean) {
    window.clearTimeout(this.siren);
    if (!on) return;
    const wail = () => {
      this.tone("square", 520, 780, 0, 0.55, 0.05);
      this.tone("square", 780, 520, 0.55, 0.55, 0.05);
      this.siren = window.setTimeout(wail, 1150);
    };
    wail();
  }

  close() {
    window.clearTimeout(this.tune);
    window.clearTimeout(this.idle);
    window.clearTimeout(this.siren);
    super.close();
  }
}
