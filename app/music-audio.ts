import type { Song } from "./music-songs";

/** Small original tunes, synthesized in the browser so there are no audio files. */
type Voice = "clean" | "piano" | "bass" | "hat";
/** [beat, MIDI note, length in beats, volume] */
type Note = [number, number, number, number?];
type Part = { voice: Voice; notes: Note[] };
type Piece = { bpm: number; beats: number; parts: Part[] };

const strum = (beat: number, chord: number[], length: number, volume = 0.6): Note[] =>
  chord.map((note, i): Note => [beat + i * 0.035, note, length, volume]);
const every = (count: number, make: (bar: number) => Note[]): Note[] =>
  Array.from({ length: count }, (_, bar) => make(bar)).flat();

const shuffleRoots = [45, 45, 50, 45, 52, 50, 45, 52];

export type PieceId = "blues";

const PIECES: Record<PieceId, Piece> = {
  blues: {
    bpm: 112,
    beats: 64,
    parts: [
      { voice: "bass", notes: every(16, (bar) => [0, 4, 7, 9].map((step, i): Note => [bar * 4 + i, shuffleRoots[bar % 8] - 12 + step, 0.9])) },
      { voice: "clean", notes: every(16, (bar) => [...strum(bar * 4 + 1, [4, 10, 14].map((s) => shuffleRoots[bar % 8] + 12 + s), 0.4, 0.35), ...strum(bar * 4 + 2.67, [4, 10, 14].map((s) => shuffleRoots[bar % 8] + 12 + s), 0.4, 0.3)]) },
      { voice: "piano", notes: every(8, (bar) => { const at = bar * 8; return bar % 2 ? [[at, 76, 0.6], [at + 0.67, 74, 0.4], [at + 1, 72, 0.6], [at + 1.67, 69, 1.5], [at + 4, 67, 0.6], [at + 4.67, 69, 2]] : [[at + 1, 69, 0.6], [at + 1.67, 72, 0.4], [at + 2, 75, 0.3], [at + 2.33, 76, 1.5], [at + 5, 72, 0.6], [at + 5.67, 69, 1.5]]; }) },
      { voice: "hat", notes: every(16, (bar) => [0, 1, 1.67, 2, 3, 3.67].map((b): Note => [bar * 4 + b, 0, 0.1, 0.5])) },
    ],
  },
};

const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class MusicAudio {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private current: GainNode | null = null;
  private readonly clip = new Audio();
  private clipWanted = false;
  private timer = 0;
  /** Goes up whenever the music changes, so a cancelled song can't report back. */
  private turn = 0;
  private muted = false;
  /** Hiss over a station that is out of range. */
  private hiss: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private fuzz = 0;
  private get clipVolume() {
    return this.fuzz ? 0.05 + (1 - this.fuzz) * 0.4 : 0.7;
  }
  private readonly strings = new Map<string, AudioBuffer>();

  /** Browsers only allow sound that starts from a click, so call this in the click handler. */
  unlock(source: Song | PieceId) {
    if (!this.context) {
      this.context = new AudioContext();
      this.output = this.context.createGain();
      this.output.gain.value = this.muted ? 0 : 0.5;
      const limiter = this.context.createDynamicsCompressor();
      this.output.connect(limiter).connect(this.context.destination);
    }
    void this.context.resume();

    // Start the preview silently inside the click so it is allowed to play once he gets to the player.
    if (typeof source === "string") return;
    const { clip } = this;
    clip.src = source.preview;
    clip.muted = true;
    clip
      .play()
      .then(() => {
        if (!this.clipWanted) clip.pause();
      })
      .catch(() => {});
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.clipWanted) this.clip.muted = muted;
    if (this.context && this.output) this.output.gain.setTargetAtTime(muted ? 0 : 0.5, this.context.currentTime, 0.02);
  }

  play(source: Song | PieceId, onEnd: () => void) {
    this.stop();
    if (typeof source !== "string") {
      const { clip } = this;
      this.clipWanted = true;
      clip.currentTime = 0;
      clip.muted = this.muted;
      clip.volume = this.clipVolume;
      const { turn } = this;
      const done = () => {
        if (turn === this.turn) onEnd();
      };
      clip.onended = done;
      clip.onerror = done;
      clip.play().catch(done);
      return;
    }
    const piece = PIECES[source];
    if (!this.context || !this.output) return;
    const bus = this.context.createGain();
    bus.connect(this.output);
    this.current = bus;
    const beat = 60 / piece.bpm;
    const start = this.context.currentTime + 0.08;
    for (const { voice, notes } of piece.parts) {
      const channel = this.channel(voice, bus);
      for (const [at, note, length, volume = 1] of notes) {
        this.note(voice, channel, note, start + at * beat, length * beat, volume);
      }
    }
    this.timer = window.setTimeout(onEnd, (piece.beats * beat + 0.8) * 1000);
  }

  stop() {
    this.turn += 1;
    this.clipWanted = false;
    this.clip.onended = null;
    this.clip.onerror = null;
    this.clip.pause();
    window.clearTimeout(this.timer);
    const bus = this.current;
    this.current = null;
    if (!bus || !this.context) return;
    bus.gain.setTargetAtTime(0, this.context.currentTime, 0.04);
    window.setTimeout(() => bus.disconnect(), 300);
  }

  /** Bury the music in static, or clear it up again. */
  /** 0 is a clear signal, 1 is nearly all hiss. */
  setStatic(level: number) {
    const { context, output, hiss } = this;
    if (!context || !output) return;
    this.fuzz = level;
    this.clip.volume = this.clipVolume;
    if (level && hiss) {
      hiss.gain.gain.setTargetAtTime(level * 0.42, context.currentTime, 0.3);
      return;
    }
    if (!level && !hiss) return;
    if (hiss) {
      this.hiss = null;
      hiss.gain.gain.setTargetAtTime(0, context.currentTime, 0.05);
      hiss.source.stop(context.currentTime + 0.4);
      return;
    }
    // Three seconds of noise with crackles and a wandering level, on a loop.
    const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    buffer.getChannelData(0).forEach((_, i, data) => {
      const at = (i / data.length) * Math.PI * 2;
      const level = 0.55 + 0.25 * Math.sin(at * 3) + 0.2 * Math.sin(at * 7 + 1);
      data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0004 ? 1 : level * 0.5);
    });
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    filter.Q.value = 0.4;
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(level * 0.42, context.currentTime, 0.05);
    source.connect(filter).connect(gain).connect(output);
    source.start();
    this.hiss = { source, gain };
  }

  close() {
    this.setStatic(0);
    this.stop();
    void this.context?.close();
    this.context = null;
    this.output = null;
  }

  /** Shared tone shaping for one instrument. */
  private channel(voice: Voice, bus: GainNode): AudioNode {
    const context = this.context!;
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    gain.gain.value = { clean: 0.5, piano: 0.3, bass: 0.7, hat: 0.12 }[voice];
    filter.frequency.value = { clean: 4200, piano: 5000, bass: 700, hat: 14000 }[voice];
    filter.connect(gain).connect(bus);
    return filter;
  }

  private note(voice: Voice, to: AudioNode, note: number, at: number, length: number, volume: number) {
    const context = this.context!;
    const envelope = context.createGain();
    envelope.connect(to);
    const end = at + length;

    if (voice === "piano") {
      const partials = [1, 0.45, 0.2, 0.1];
      const attack = 0.005;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(volume, at + attack);
      envelope.gain.setTargetAtTime(volume * 0.25, at + attack, 0.35);
      envelope.gain.setTargetAtTime(0, end, 0.18);
      partials.forEach((level, i) => {
        const oscillator = context.createOscillator();
        const partial = context.createGain();
        partial.gain.value = level;
        oscillator.frequency.value = frequency(note) * (i + 1);
        oscillator.connect(partial).connect(envelope);
        oscillator.start(at);
        oscillator.stop(end + 1);
      });
      return;
    }

    const source = context.createBufferSource();
    const drum = voice === "hat";
    source.buffer = drum ? this.noise() : this.string(voice, note);
    source.connect(envelope);
    envelope.gain.setValueAtTime(volume, at);
    if (drum) envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.04);
    else envelope.gain.setTargetAtTime(0, end, 0.08);
    source.start(at);
    source.stop(drum ? at + 0.2 : end + 0.6);
  }

  private noise() {
    const cached = this.strings.get("noise");
    if (cached) return cached;
    const context = this.context!;
    const buffer = context.createBuffer(1, context.sampleRate / 4, context.sampleRate);
    buffer.getChannelData(0).forEach((_, i, data) => {
      data[i] = Math.random() * 2 - 1;
    });
    this.strings.set("noise", buffer);
    return buffer;
  }

  /** Karplus-Strong plucked string: a burst of noise that rings through a short delay. */
  private string(voice: Voice, note: number) {
    const key = `${voice}-${note}`;
    const cached = this.strings.get(key);
    if (cached) return cached;
    const context = this.context!;
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.floor(rate * 2.4), rate);
    const data = buffer.getChannelData(0);
    const period = rate / frequency(note) - 0.5;
    const size = Math.floor(period);
    const fraction = period - size;
    const soft = voice === "bass" ? 0.75 : 0.35;
    const decay = 0.997;
    let last = 0;
    for (let i = 0; i <= size + 1; i += 1) {
      last = last * soft + (Math.random() * 2 - 1) * (1 - soft);
      data[i] = last;
    }
    for (let i = size + 2; i < data.length; i += 1) {
      const a = data[i - size] * (1 - fraction) + data[i - size - 1] * fraction;
      const b = data[i - size - 1] * (1 - fraction) + data[i - size - 2] * fraction;
      data[i] = decay * 0.5 * (a + b);
    }
    this.strings.set(key, buffer);
    return buffer;
  }
}
