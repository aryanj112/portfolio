import { JailAudio } from "./alcatraz-audio";

/** A room full of people buying and selling at the top of their voices. */
export class FloorAudio extends JailAudio {
  private chatter = 0;

  startRoom() {
    const { context } = this;
    // The opening bell.
    for (let i = 0; i < 6; i += 1) for (const pitch of [1318, 2093, 3140]) this.tone("sine", pitch, pitch * 0.998, 0.2 + i * 0.2, 0.7, 0.05);
    const crowd = context.createBufferSource();
    const soft = context.createBiquadFilter();
    const level = context.createGain();
    crowd.buffer = this.noise;
    crowd.loop = true;
    soft.type = "bandpass";
    soft.frequency.value = 420;
    level.gain.value = 0.09;
    crowd.connect(soft).connect(level).connect(this.output);
    crowd.start();
    const talk = () => {
      const pitch = 110 + Math.random() * 130;
      for (let i = 0; i < 3; i += 1) this.tone("sine", pitch * (1 + Math.random() * 0.2), pitch * 0.85, i * 0.13, 0.12, 0.045);
      if (Math.random() < 0.16) for (const at of [0, 0.09, 0.18, 0.27]) this.tone("sine", 1180, 1170, at, 0.07, 0.03);
      this.chatter = window.setTimeout(talk, 260 + Math.random() * 520);
    };
    this.chatter = window.setTimeout(talk, 1600);
  }

  /** Friendlier: people shopping, and a ferry out on the water. */
  startMarket() {
    const murmur = () => {
      const pitch = 130 + Math.random() * 120;
      for (let i = 0; i < 4; i += 1) this.tone("sine", pitch * (1 + Math.random() * 0.25), pitch * 0.9, i * 0.15, 0.13, 0.03);
      if (Math.random() < 0.05) for (const low of [146, 220]) this.tone("triangle", low, low * 0.99, 0.2, 2.2, 0.06);
      if (Math.random() < 0.08) this.tone("sine", 2100, 2090, 0, 0.5, 0.025);
      this.chatter = window.setTimeout(murmur, 420 + Math.random() * 900);
    };
    this.chatter = window.setTimeout(murmur, 700);
  }

  /** The teleporter warming up. */
  beam() {
    for (const [i, pitch] of [196, 294, 392, 588].entries()) this.tone("sine", pitch, pitch * 3, i * 0.18, 2.4 - i * 0.18, 0.09);
    this.hiss("bandpass", 1800, 1.4, 1.2, 0.2);
  }

  close() {
    window.clearTimeout(this.chatter);
    super.close();
  }
}
