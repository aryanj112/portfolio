import { buildBody, drawBody, type Line, type Person, type Pose } from "./alcatraz-people";
import type { Room, WayOut } from "./alcatraz";
import { mat } from "./basement-art";
import type { Deed, Move } from "./basement-scene";
import type { Ctx } from "./nook-pixels";
import type { Tex } from "./nyc-render";
import { type Eye, type Panel, RoomRenderer, type Vec } from "./room-render";
import type { FloorAudio } from "./wall-street-audio";

const EYE = 62;
/** From saying yes to being gone, in seconds. */
const BEAM = 3.2;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const near = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
/** Someone in a building. With nothing to say, they are only there to fill the room. */
export type Local = Person & { waves?: boolean };
/** A building he can walk into. The door is at 0, and everything is ahead of it. */
export type Indoor = {
  /** `tape` is a sign that runs, if there is one. */
  build: () => { panels: Panel[]; tape: Tex | null };
  people: Local[];
  free: (x: number, y: number) => boolean;
  greeting: string;
  light: Vec;
  /** Who is holding the teleporter. */
  gadget?: string;
};
type Body = Pose & { person: Local; parts: ReturnType<typeof buildBody>; stride: number; way: 1 | -1 };

/** A friendly building through his own eyes: the trading floor or the Ferry Building. */
export class IndoorScene implements Room {
  readonly moves = new Set<Move>();
  onSay: (text: string | null) => void = () => {};
  onDeed: (deed: Deed | null) => void = () => {};
  onTalk: (person: Person | null) => void = () => {};
  onAlarm: () => void = () => {};
  onOut: (how: WayOut) => void = () => {};

  private readonly room: ReturnType<Indoor["build"]>;
  /** The running sign as it was drawn, before it started moving. */
  private readonly prices: Uint32Array | null;
  private readonly renderer = new RoomRenderer();
  private readonly people: Body[];
  private readonly gadget = { shell: mat("#d9dee6", 0.04), light: mat("#6ff0ff", 0) };
  private x = 0;
  private y = 34;
  private yaw = 0;
  private pitch = 0.02;
  private speed = 0;
  private stride = 0;
  private time = 0;
  private hush = 0;
  private leap = { up: 0, speed: 0 };
  private talking: Body | null = null;
  private beam: number | null = null;
  private deed: Deed | null = null;
  private done = false;
  private ambient: Vec;
  private view = { w: 1, h: 1, focal: 1 };

  constructor(
    private readonly still: boolean,
    private readonly audio: FloorAudio,
    private readonly place: Indoor,
  ) {
    this.room = place.build();
    this.prices = this.room.tape?.data.slice() ?? null;
    this.ambient = place.light;
    this.people = place.people.map((person) => ({ person, x: person.x, y: person.y, yaw: person.yaw, swing: 0, stride: 0, way: 1, parts: buildBody(person) }));
    audio.door();
    if (place.gadget) audio.startRoom();
    else audio.startMarket();
  }

  get busy() {
    return this.talking !== null;
  }

  look(dx: number, dy: number) {
    if (this.talking) return;
    this.yaw += dx;
    this.pitch = clamp(this.pitch - dy, -0.8, 0.9);
  }

  jump() {
    if (this.talking || this.leap.up || this.done) return;
    this.leap = { up: 0.01, speed: 112 };
  }

  private say(text: string, seconds = 3) {
    this.onSay(text);
    this.hush = seconds;
  }

  act() {
    if (this.deed) this.use(this.deed.id);
  }

  private use(id: string) {
    if (this.talking || this.done || this.beam !== null) return;
    if (id === "out") {
      this.audio.door();
      this.leave("left");
      return;
    }
    const body = this.people.find(({ person }) => person.id === id);
    if (!body) return;
    this.talking = body;
    this.moves.clear();
    this.audio.mumble(true);
    this.onSay(null);
    this.onTalk(body.person);
  }

  hear(line: Line) {
    this.audio.mumble(this.talking?.person.id !== "nia");
    if (!line.beam || this.beam !== null) return;
    this.beam = BEAM;
    this.audio.beam();
  }

  endTalk() {
    if (!this.talking) return;
    this.talking = null;
    this.onTalk(null);
  }

  private leave(how: WayOut) {
    if (this.done) return;
    this.done = true;
    this.moves.clear();
    this.onOut(how);
  }

  private find(yaw: number, spread: number, reach: number): Deed | null {
    let [best, least]: [Deed | null, number] = [null, spread];
    for (const { person, x, y } of this.people) {
      if (!person.asks.length) continue;
      const off = Math.abs(near(Math.atan2(x - this.x, y - this.y) - yaw));
      if (Math.hypot(x - this.x, y - this.y) < reach && off < least) [best, least] = [{ id: person.id, label: `Talk to ${person.name.split(",")[0]}` }, off];
    }
    return best;
  }

  private findDeed(): Deed | null {
    if (this.talking || this.done || this.beam !== null) return null;
    const talk = this.find(this.yaw, 0.7, 88);
    if (talk) return talk;
    return this.y < 62 && Math.abs(this.x) < 46 && Math.cos(this.yaw) < -0.5 ? { id: "out", label: "Go back outside" } : null;
  }

  poke(x: number, only = false) {
    if (this.talking || this.beam !== null) return false;
    const { w, focal } = this.view;
    const deed = this.find(this.yaw + Math.atan(((x - 0.5) * w) / focal), 0.22, 128);
    if (deed && !only) this.use(deed.id);
    return deed !== null;
  }

  update(ms: number) {
    const s = ms / 1000;
    const before = this.time;
    this.time += s;
    if (this.done) return;
    if (before < 1.2 && this.time >= 1.2 && !this.talking) this.say(this.place.greeting, 4);
    if (this.leap.up) {
      this.leap.speed -= 340 * s;
      this.leap.up += this.leap.speed * s;
      if (this.leap.up <= 0) {
        this.leap = { up: 0, speed: 0 };
        this.audio.step();
      }
    }
    if (this.talking) {
      const pull = 1 - Math.exp(-s * 7);
      const { x, y } = this.talking;
      this.yaw += near(Math.atan2(x - this.x, y - this.y) - this.yaw) * pull;
      this.pitch += (Math.atan2(-3, Math.hypot(x - this.x, y - this.y)) - this.pitch) * pull;
      this.speed *= 1 - pull;
    } else this.walk(s);
    this.movePeople(s);
    if (this.hush > 0 && (this.hush -= s) <= 0) this.onSay(null);
    let wanted = this.place.light;
    if (this.beam !== null) {
      this.beam -= s;
      // Everything slowly fills with light.
      const glow = 1 - Math.max(0, this.beam) / BEAM;
      wanted = [1 + glow * 0.7, 1 + glow * 1.5, 1 + glow * 1.7];
      if (this.beam <= 0) {
        this.endTalk();
        this.leave("beam");
      }
    }
    const soft = 1 - Math.exp(-s * 5);
    this.ambient = this.ambient.map((value, i) => value + (wanted[i] - value) * soft) as Vec;
    this.runTape();
    const deed = this.findDeed();
    if (deed?.label !== this.deed?.label) {
      this.deed = deed;
      this.onDeed(deed);
    }
  }

  private runTape() {
    const { prices } = this;
    const { tape } = this.room;
    if (this.still || !tape || !prices) return;
    const { w, h, data } = tape;
    const shift = Math.floor(this.time * 26) % w;
    for (let y = 0; y < h; y += 1) {
      const line = y * w;
      data.set(prices.subarray(line + shift, line + w), line);
      data.set(prices.subarray(line, line + shift), line + w - shift);
    }
  }

  private walk(s: number) {
    const { moves } = this;
    this.yaw += (Number(moves.has("right")) - Number(moves.has("left"))) * s * 1.95;
    const go = Number(moves.has("ahead")) - Number(moves.has("back"));
    this.speed += (go * (go < 0 ? 58 : 100) - this.speed) * (1 - Math.exp(-s * 7));
    if (Math.abs(this.speed) < 0.5 && !go) this.speed = 0;
    const step = (dx: number, dy: number) => {
      const [x, y] = [this.x + dx, this.y + dy];
      const blocked = this.people.some((body) => {
        const gap = Math.hypot(body.x - x, body.y - y);
        return gap < 21 && gap < Math.hypot(body.x - this.x, body.y - this.y);
      });
      if (this.place.free(x, y) && !blocked) [this.x, this.y] = [x, y];
    };
    step(Math.sin(this.yaw) * this.speed * s, 0);
    step(0, Math.cos(this.yaw) * this.speed * s);
    const before = Math.floor(this.stride);
    if (!this.leap.up) this.stride += (Math.abs(this.speed) * s) / 29;
    if (Math.floor(this.stride) !== before) this.audio.step();
  }

  private movePeople(s: number) {
    for (const body of this.people) {
      const { person } = body;
      const gap = Math.hypot(body.x - this.x, body.y - this.y);
      const watching = this.talking === body || (person.asks.length > 0 && gap < 190);
      const walking = person.patrol && gap > 40;
      if (walking) {
        const [from, to] = person.patrol!;
        if (body.y > to) body.way = -1;
        if (body.y < from) body.way = 1;
        body.y += body.way * 52 * s;
        body.stride += s * 6;
      }
      const wanted = watching ? Math.atan2(this.x - body.x, this.y - body.y) : walking ? (body.way > 0 ? 0 : Math.PI) : person.yaw;
      body.yaw += near(wanted - body.yaw) * (1 - Math.exp(-s * 5));
      body.swing = walking && !this.still ? Math.sin(body.stride) * 0.5 : 0;
      body.breath = this.still ? 0 : Math.sin(this.time * 1.8 + person.x) * 0.3;
      body.wave = person.waves && this.talking !== body ? 2.5 + (this.still ? 0 : Math.sin(this.time * 5 + person.x) * 0.35) : person.id === this.place.gadget ? 1.25 : 0;
    }
  }

  private get eye(): Eye {
    const bob = this.still ? 0 : Math.sin(this.stride * Math.PI * 2) * Math.min(1, Math.abs(this.speed) / 40);
    return { x: this.x, y: this.y, z: EYE + this.leap.up + bob * 0.9, yaw: this.yaw, pitch: this.pitch, roll: bob * 0.004, focal: this.view.focal };
  }

  draw(ctx: Ctx, w: number, h: number) {
    this.view = { w, h, focal: Math.max(w * 0.6, h * 0.62) };
    const { renderer } = this;
    renderer.begin(w, h, this.eye);
    const put = (panel: Parameters<RoomRenderer["panel"]>[0]) => renderer.panel(panel);
    for (const panel of this.room.panels) put(panel);
    for (const body of this.people) if ((body.x - this.x) * Math.sin(this.yaw) + (body.y - this.y) * Math.cos(this.yaw) > -20) drawBody(body.parts, body, put);
    const dex = this.people.find(({ person }) => person.id === this.place.gadget);
    if (dex) this.drawGadget(dex, put);
    renderer.light({ ambient: this.ambient, gloom: 0.0002, torch: null });
    ctx.putImageData(renderer.image, 0, 0);
  }

  /** The teleporter, always turned toward the camera. */
  private drawGadget(dex: Body, put: (panel: Panel) => void) {
    const { gadget } = this;
    const [fx, fy] = [Math.sin(dex.yaw), Math.cos(dex.yaw)];
    const [ax, ay] = [Math.cos(this.yaw), -Math.sin(this.yaw)];
    const [gx, gy, gz] = [dex.x + fx * 24 + fy * 11, dex.y + fy * 24 - fx * 11, 53];
    const pulse = this.still ? 1 : 1 + Math.sin(this.time * 2.4) * 0.15;
    const plate = (half: number, low: number, high: number, tex: typeof gadget.shell, glow: boolean) =>
      put({ o: [gx - ax * half - Math.sin(this.yaw) * (glow ? 0.4 : 0), gy - ay * half - Math.cos(this.yaw) * (glow ? 0.4 : 0), gz + high], u: [ax * half * 2, ay * half * 2, 0], v: [0, 0, low - high], tex, across: 8, down: 8, light: 1.1, glow });
    plate(4, -5, 6, gadget.shell, false);
    plate(2.6 * pulse, -1, 4.4, gadget.light, true);
    plate(0.5, 6, 11, gadget.shell, false);
    plate(1.2 * pulse, 10, 12.4, gadget.light, true);
  }
}
