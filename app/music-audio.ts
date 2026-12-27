import type { Song } from "./music-songs";

/** Small original tunes, synthesized in the browser so there are no audio files. */
type Voice = "clean" | "piano" | "hum" | "bass" | "hat";
/** [beat, MIDI note, length in beats, volume] */
type Note = [number, number, number, number?];
type Part = { voice: Voice; notes: Note[] };
type Piece = { bpm: number; beats: number; parts: Part[] };

const arpeggio = (chords: number[][], order: number[], step: number): Note[] =>
  chords.flatMap((chord, bar) =>
    order.map((tone, i): Note => [bar * order.length * step + i * step, chord[tone], step * 3, i === 0 ? 1 : 0.7]),
  );
const strum = (beat: number, chord: number[], length: number, volume = 0.6): Note[] =>
  chord.map((note, i): Note => [beat + i * 0.035, note, length, volume]);
const every = (count: number, make: (bar: number) => Note[]): Note[] =>
  Array.from({ length: count }, (_, bar) => make(bar)).flat();

const shuffleRoots = [45, 45, 50, 45, 52, 50, 45, 52];

export type PieceId = "piano" | "mic" | "blues";

const PIECES: Record<PieceId, Piece> = {
  piano: {
    bpm: 80,
    beats: 18,
    parts: [
      { voice: "piano", notes: [...arpeggio([[41, 53, 57, 60], [40, 52, 55, 60], [38, 53, 57, 62], [46, 53, 58, 62]], [0, 1, 2, 3, 2, 1, 2, 1], 0.5).map(([b, n, l, v]): Note => [b, n, l, (v ?? 1) * 0.6]), ...strum(16, [41, 53, 57, 60, 65], 4, 0.7)] },
      { voice: "piano", notes: [[0, 72, 2], [2, 77, 1], [3, 76, 1], [4, 72, 2.5], [7, 74, 1], [8, 77, 1.5], [9.5, 76, 0.5], [10, 74, 2], [12, 70, 1], [13, 74, 1], [14, 72, 1], [15, 70, 1], [16, 69, 4]] },
    ],
  },
  mic: {
    bpm: 88,
    beats: 12,
    parts: [{ voice: "hum", notes: [[0, 57, 1], [1, 60, 1], [2, 62, 2], [4, 64, 1], [5, 62, 1], [6, 60, 2], [8, 57, 0.5], [8.5, 60, 0.5], [9, 55, 1], [10, 57, 2.5]] }],
  },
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
  private muted = false;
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
      clip.volume = 0.7;
      clip.onended = onEnd;
      clip.onerror = onEnd;
      clip.play().catch(onEnd);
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

  close() {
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
    gain.gain.value = { clean: 0.5, piano: 0.3, hum: 0.3, bass: 0.7, hat: 0.12 }[voice];
    filter.frequency.value = { clean: 4200, piano: 5000, hum: 1100, bass: 700, hat: 14000 }[voice];
    filter.connect(gain).connect(bus);
    return filter;
  }

  private note(voice: Voice, to: AudioNode, note: number, at: number, length: number, volume: number) {
    const context = this.context!;
    const envelope = context.createGain();
    envelope.connect(to);
    const end = at + length;

    if (voice === "piano" || voice === "hum") {
      const partials = voice === "piano" ? [1, 0.45, 0.2, 0.1] : [1, 0.5, 0.35];
      const attack = voice === "piano" ? 0.005 : 0.09;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(volume, at + attack);
      if (voice === "piano") envelope.gain.setTargetAtTime(volume * 0.25, at + attack, 0.35);
      envelope.gain.setTargetAtTime(0, end, voice === "piano" ? 0.18 : 0.06);
      partials.forEach((level, i) => {
        const oscillator = context.createOscillator();
        const partial = context.createGain();
        partial.gain.value = level;
        oscillator.frequency.value = frequency(note) * (i + 1);
        oscillator.connect(partial).connect(envelope);
        if (voice === "hum") {
          const vibrato = context.createOscillator();
          const depth = context.createGain();
          vibrato.frequency.value = 5.2;
          depth.gain.value = frequency(note) * (i + 1) * 0.008;
          vibrato.connect(depth).connect(oscillator.frequency);
          vibrato.start(at);
          vibrato.stop(end + 0.5);
        }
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
