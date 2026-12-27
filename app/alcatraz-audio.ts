import { BasementAudio } from "./basement-audio";

/** The sounds of a prison that is supposed to be empty. Made up on the spot like everything else. */
export class JailAudio extends BasementAudio {
  private idle = 0;
  private siren = 0;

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

  clang(loud = 0.6) {
    for (const pitch of [212, 341, 557, 903]) this.tone("triangle", pitch, pitch * 0.985, 0, 0.9, 0.2 * loud);
    this.hiss("bandpass", 1300, 0, 0.12, loud);
  }

  /** Mumbling: a few low notes instead of words. */
  mumble(deep: boolean) {
    for (let i = 0; i < 6; i += 1) {
      const pitch = (deep ? 105 : 150) * (0.88 + Math.random() * 0.34);
      this.tone("sawtooth", pitch, pitch * 0.9, i * 0.085, 0.075, 0.06);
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
    window.clearTimeout(this.idle);
    window.clearTimeout(this.siren);
    super.close();
  }
}
