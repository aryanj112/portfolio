import type { Room, WayOut } from "./alcatraz";
import type { JailAudio } from "./alcatraz-audio";
import { buildBody, buildShade, drawBody, type Line, PEOPLE, type Person, type Pose } from "./alcatraz-people";
import { buildAlcatraz, canWalk, DOOR_Y, END, LAB } from "./alcatraz-world";
import type { Deed, Move } from "./basement-scene";
import { mat } from "./basement-art";
import type { Ctx } from "./nook-pixels";
import { type Eye, RoomRenderer, type Vec } from "./room-render";

const EYE = 62;
const WALK = 96;
const RUN = 146;
const TURN = 1.95;
/** Secrets it takes before the guards have had enough. */
const TOO_MANY = 2;
/** Barely any light but the flashlight. */
const LIT: Vec = [0.4, 0.45, 0.5];
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const near = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

type Body = Pose & { person: Person; parts: ReturnType<typeof buildBody>; stride: number; way: 1 | -1 };
type Chaser = Pose & { parts: ReturnType<typeof buildBody>; stride: number; side: number };

/** Inside the prison that is supposed to be empty, through his own eyes. */
export class AlcatrazScene implements Room {
  readonly moves = new Set<Move>();
  onSay: (text: string | null) => void = () => {};
  onDeed: (deed: Deed | null) => void = () => {};
  onTalk: (person: Person | null) => void = () => {};
  onAlarm: () => void = () => {};
  /** Out of the front door: on his own, chased out, or thrown out. */
  onOut: (how: WayOut) => void = () => {};

  private readonly panels = buildAlcatraz();
  private readonly renderer = new RoomRenderer();
  private readonly people: Body[] = PEOPLE.map((person) => ({ person, x: person.x, y: person.y, yaw: person.yaw, sits: person.sits, swing: 0, stride: 0, way: 1, parts: buildBody(person) }));
  private readonly spoon = mat("#dfe5e8", 0.05);
  private chasers: Chaser[] = [];
  private x = 0;
  private y = DOOR_Y + 34;
  private yaw = 0;
  private pitch = 0.02;
  private speed = 0;
  private leap = { up: 0, speed: 0 };
  private stride = 0;
  private time = 0;
  private talking: Body | null = null;
  private readonly told = new Set<string>();
  /** Everything already said. Nobody repeats themselves in here. */
  private readonly used = new Set<Line>();
  /** Seconds until the guards come in, once they have heard enough. */
  private fuse: number | null = null;
  /** Seconds since the alarm went off. */
  private raid: number | null = null;
  private dip = 0;
  private hush = 0;
  /** The tall one. It is never there for long. */
  private shade: (Pose & { left: number; close: boolean }) | null = null;
  private readonly shadeParts = buildShade();
  private haunt = 11;
  private haunts = 0;
  private spooked = false;
  private deed: Deed | null = null;
  private done = false;
  private ambient: Vec = [0, 0, 0];
  private view = { w: 1, h: 1, focal: 1 };

  constructor(
    private readonly still: boolean,
    private readonly audio: JailAudio,
  ) {
    audio.door();
    audio.startRoom();
    audio.startScore(() => (this.raid !== null ? 1 : this.shade ? 0.75 : this.told.size * 0.25));
  }

  /** In the middle of a conversation. */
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
    if (this.talking || this.done) return;
    if (id === "out") this.leave("left");
    else if (id === "lab") {
      this.audio.clang();
      this.say("Locked. Something in there is humming.");
    } else {
      const body = this.people.find(({ person }) => person.id === id);
      if (!body) return;
      this.talking = body;
      this.moves.clear();
      if (!body.person.asks.every((line) => this.used.has(line))) this.audio.mumble(body.person.guard);
      this.onSay(null);
      this.onTalk(body.person);
    }
  }

  /** He said something. The secrets add up. */
  hear(line: Line) {
    const { talking, audio } = this;
    if (!talking || this.used.has(line)) return;
    this.used.add(line);
    audio.mumble(talking.person.guard);
    if (!line.secret || this.told.has(talking.person.id)) return;
    this.told.add(talking.person.id);
    this.dip = 1;
    audio.crackle();
    if (this.told.size >= TOO_MANY) this.fuse = 6.5;
  }

  endTalk() {
    if (!this.talking) return;
    const { id } = this.talking.person;
    this.talking = null;
    this.onTalk(null);
    if (id === "nobody" && !this.spooked && this.fuse === null) {
      // It is right there when he turns around.
      this.spooked = true;
      this.dip = 1;
      this.audio.whisper();
      const [x, y] = [this.x - Math.sin(this.yaw) * 78, this.y - Math.cos(this.yaw) * 78];
      this.shade = { x, y, yaw: this.yaw, swing: 0, left: 14, close: true };
      return;
    }
    // Leaving early doesn't help.
    if (this.fuse !== null) this.fuse = Math.min(this.fuse, 0.7);
    else if (this.told.size === 1 && this.dip > 0) this.say("the lights just flickered. did someone hear that?", 4);
  }

  private leave(how: "left" | "ran" | "caught") {
    if (this.done) return;
    this.done = true;
    this.moves.clear();
    this.audio.alarm(false);
    if (how !== "caught") this.audio.door();
    this.onOut(how);
  }

  /** Every so often something is wrong in here. */
  private creep(s: number) {
    const { shade } = this;
    if (shade) {
      const [dx, dy] = [shade.x - this.x, shade.y - this.y];
      const gap = Math.hypot(dx, dy);
      const seen = Math.abs(near(Math.atan2(dx, dy) - this.yaw)) < 0.62;
      shade.yaw = Math.atan2(-dx, -dy);
      shade.left -= s;
      if (shade.close && seen && gap < 170 && shade.left > 1) {
        shade.left = 1;
        this.audio.sting(this.still);
      }
      if (shade.left <= 0 || (!shade.close && gap < 250) || this.raid !== null) {
        this.shade = null;
        this.dip = 1;
        this.audio.crackle();
      }
      return;
    }
    if (this.talking || this.raid !== null || this.fuse !== null || (this.haunt -= s) > 0) return;
    this.haunt = 13 + Math.random() * 9;
    const kind = this.haunts % 3;
    const way = Math.cos(this.yaw) > 0 ? 1 : -1;
    const y = this.y + way * 430;
    if (kind === 0 && Math.abs(Math.sin(this.yaw)) < 0.6 && y > 40 && y < END - 40) {
      // At the far end of the hall, just standing.
      this.shade = { x: -34, y, yaw: 0, swing: 0, left: 5, close: false };
      this.dip = 1;
      this.audio.crackle();
    } else if (kind === 1) {
      this.audio.whisper();
      this.say("...did someone just say your name?", 3);
    } else if (kind === 2) {
      this.dip = 1;
      this.audio.clang(0.9);
      this.say("a cell door just closed by itself", 3);
    } else return;
    this.haunts += 1;
  }

  /** Someone he could talk to, or a door, in front of him. */
  private find(yaw: number, spread: number, reach: number): Deed | null {
    let [best, least]: [Deed | null, number] = [null, spread];
    for (const { person, x, y } of this.people) {
      const gap = Math.hypot(x - this.x, y - this.y);
      const off = Math.abs(near(Math.atan2(x - this.x, y - this.y) - yaw));
      if (gap < reach && off < least) [best, least] = [{ id: person.id, label: `Talk to ${person.name.split(",")[0]}` }, off];
    }
    return best;
  }

  private findDeed(): Deed | null {
    if (this.talking || this.raid !== null || this.done || this.fuse !== null) return null;
    const talk = this.find(this.yaw, 0.7, 88);
    if (talk) return talk;
    const facing = (x: number, y: number) => Math.abs(near(Math.atan2(x - this.x, y - this.y) - this.yaw)) < 0.8;
    const door = (LAB.y0 + LAB.y1) / 2;
    if (Math.hypot(LAB.x - this.x, door - this.y) < 62 && facing(LAB.x, door)) return { id: "lab", label: "Try the door" };
    if (this.y < DOOR_Y + 60 && Math.abs(this.x) < 46 && facing(0, DOOR_Y)) return { id: "out", label: "Go back outside" };
    return null;
  }

  /** A click or tap on someone, as a share of the screen. */
  poke(x: number, only = false) {
    if (this.talking || this.raid !== null || this.fuse !== null) return false;
    const { w, focal } = this.view;
    const deed = this.find(this.yaw + Math.atan(((x - 0.5) * w) / focal), 0.22, 118);
    if (deed && !only) this.use(deed.id);
    return deed !== null;
  }

  update(ms: number) {
    const s = ms / 1000;
    this.time += s;
    if (this.time >= 1.4 && this.time - s < 1.4 && !this.talking) this.say("HEY! You! Come here.", 3.5);
    if (this.done) return;
    this.dip = Math.max(0, this.dip - s * 0.45);
    if (this.leap.up) {
      this.leap.speed -= 340 * s;
      this.leap.up += this.leap.speed * s;
      if (this.leap.up <= 0) {
        this.leap = { up: 0, speed: 0 };
        this.audio.step();
      }
    }
    if (this.fuse !== null && (this.fuse -= s) <= 0) this.startRaid();
    if (this.talking) this.face(s);
    else this.walk(s);
    this.movePeople(s);
    this.creep(s);
    if (this.raid !== null) this.chase(s);
    if (this.hush > 0 && (this.hush -= s) <= 0) this.onSay(null);

    let wanted = LIT;
    if (this.raid !== null) {
      // A slow red swell, never a strobe.
      const pulse = this.still ? 0.5 : 0.5 + Math.sin(this.raid * 4.4) * 0.5;
      wanted = [1.02 + pulse * 0.2, 0.62 - pulse * 0.26, 0.6 - pulse * 0.24];
    } else if (this.dip > 0) {
      const low = this.still ? 0.6 : 0.42 + 0.3 * Math.abs(Math.sin(this.time * 5));
      wanted = LIT.map((value) => value * (1 - this.dip * (1 - low))) as Vec;
    }
    const soft = 1 - Math.exp(-s * 7);
    this.ambient = this.ambient.map((value, i) => value + (wanted[i] - value) * soft) as Vec;

    const deed = this.findDeed();
    if (deed?.label !== this.deed?.label) {
      this.deed = deed;
      this.onDeed(deed);
    }
  }

  /** Looks whoever is talking in the eye. */
  private face(s: number) {
    const { x, y, sits } = this.talking!;
    const pull = 1 - Math.exp(-s * 7);
    this.yaw += near(Math.atan2(x - this.x, y - this.y) - this.yaw) * pull;
    const eyes = Math.atan2((sits ? 50 : 64) - EYE - 5, Math.hypot(x - this.x, y - this.y));
    this.pitch += (eyes - this.pitch) * pull;
    this.speed *= 1 - pull;
  }

  private walk(s: number) {
    const { moves } = this;
    this.yaw += (Number(moves.has("right")) - Number(moves.has("left"))) * s * TURN;
    const go = Number(moves.has("ahead")) - Number(moves.has("back"));
    const top = (this.raid === null ? WALK : RUN) * (go < 0 ? 0.6 : 1);
    this.speed += (go * top - this.speed) * (1 - Math.exp(-s * 7));
    if (Math.abs(this.speed) < 0.5 && !go) this.speed = 0;
    const step = (dx: number, dy: number) => {
      const [x, y] = [this.x + dx, this.y + dy];
      if (!canWalk(x, y)) return;
      // Not through people, but always free to back off.
      const blocked = this.people.some((body) => {
        const gap = Math.hypot(body.x - x, body.y - y);
        return gap < 21 && gap < Math.hypot(body.x - this.x, body.y - this.y);
      });
      if (!blocked) [this.x, this.y] = [x, y];
    };
    step(Math.sin(this.yaw) * this.speed * s, 0);
    step(0, Math.cos(this.yaw) * this.speed * s);
    const before = Math.floor(this.stride);
    if (!this.leap.up) this.stride += (Math.abs(this.speed) * s) / (this.raid === null ? 29 : 36);
    if (Math.floor(this.stride) !== before) this.audio.step();
    if (this.raid !== null) {
      this.pitch += (0 - this.pitch) * (1 - Math.exp(-s * 3));
      if (this.y < DOOR_Y + 26) this.leave("ran");
    }
  }

  private movePeople(s: number) {
    for (const body of this.people) {
      const { person } = body;
      const gap = Math.hypot(body.x - this.x, body.y - this.y);
      const watching = this.talking === body || gap < (person.patrol ? 70 : 190) || (this.raid !== null && gap < 500);
      const walking = person.patrol && !watching;
      if (walking) {
        const [from, to] = person.patrol!;
        if (body.y > to) body.way = -1;
        if (body.y < from) body.way = 1;
        body.y += body.way * 34 * s;
        body.stride += s * 4.6;
      }
      const wanted = watching && !body.sits && !person.away ? Math.atan2(this.x - body.x, this.y - body.y) : walking ? (body.way > 0 ? 0 : Math.PI) : person.yaw;
      body.yaw += near(wanted - body.yaw) * (1 - Math.exp(-s * 5));
      body.swing = walking && !this.still ? Math.sin(body.stride) * 0.5 : body.swing * Math.exp(-s * 8);
      body.breath = this.still ? 0 : Math.sin(this.time * 1.8 + person.x) * 0.3;
    }
  }

  /** "Hey! You're not supposed to be here!" */
  private startRaid() {
    this.fuse = null;
    this.raid = 0;
    if (this.talking) {
      this.talking = null;
      this.onTalk(null);
    }
    this.audio.clang(1);
    this.audio.alarm(true);
    // They always come from the far side, so the way out stays open.
    const mess = this.y > END;
    const looks = [["#e2b08c", "#8a5a2c"], ["#8a5a3c", "#17131a"], ["#d9a67e", "#2a1c16"], ["#c78f68", "#3a2a1c"]];
    this.chasers = looks.map(([skin, hair], i) => {
      const side = (i % 2 ? 1 : -1) * (14 + (i > 1 ? 16 : 0));
      const y = mess ? 1470 + (i % 2) * 30 : Math.min(END - 14, this.y + 215 + i * 26);
      return { x: mess ? 190 + (i % 2) * 26 : side, y, yaw: Math.PI, swing: 0, stride: i, side, parts: buildBody({ guard: true, look: { skin, hair } }) };
    });
    this.say("HEY! You're not supposed to be in here!", 2.4);
    this.onAlarm();
  }

  private chase(s: number) {
    const before = this.raid!;
    this.raid = before + s;
    if (before < 2.5 && this.raid >= 2.5) this.say(this.y > 0 ? "RUN, KID!" : "Get out! And don't come back!", 2.5);
    if (before < 6 && this.raid >= 6 && this.y > 0) this.say("Tell somebody about us!", 3);
    // They shout first, then run.
    if (this.raid < 1.3) return;
    for (const guard of this.chasers) {
      const gap = Math.hypot(guard.x - this.x, guard.y - this.y);
      let [toX, toY] = [this.x + (gap > 70 ? guard.side : 0), this.y];
      // Through the openings one after another.
      if (guard.y > END - 4 && this.y < END) [toX, toY] = [guard.side * 0.6, END - 20];
      else if (guard.y > -4 && this.y < 0 && guard.y < 70) [toX, toY] = [guard.side * 0.5, -20];
      // Around the front desk, on both sides.
      else if (guard.y <= -4 && guard.y > -150 && this.y < -120) [toX, toY] = [Math.sign(guard.side) * 62, guard.y > -80 && Math.abs(guard.x) < 48 ? guard.y - 12 : -160];
      const wanted = Math.atan2(toX - guard.x, toY - guard.y);
      guard.yaw += near(wanted - guard.yaw) * (1 - Math.exp(-s * 9));
      // Close behind, but beatable: they are slower up close and catch up from far away.
      const pace = gap > 260 ? 172 : gap > 120 ? 142 : 121;
      const [dx, dy] = [Math.sin(wanted) * pace * s, Math.cos(wanted) * pace * s];
      if (canWalk(guard.x + dx, guard.y)) guard.x += dx;
      if (canWalk(guard.x, guard.y + dy)) guard.y += dy;
      guard.stride += s * 11;
      guard.swing = this.still ? 0.3 : Math.sin(guard.stride) * 0.95;
      if (gap < 25) {
        this.leave("caught");
        return;
      }
    }
  }

  private get eye(): Eye {
    const running = this.raid !== null;
    const bob = this.still ? 0 : Math.sin(this.stride * Math.PI * 2) * Math.min(1, Math.abs(this.speed) / 40);
    return {
      x: this.x, y: this.y, z: EYE + this.leap.up + bob * (running ? 1.9 : 0.9),
      yaw: this.yaw, pitch: this.pitch, roll: bob * (running ? 0.01 : 0.004), focal: this.view.focal,
    };
  }

  draw(ctx: Ctx, w: number, h: number) {
    this.view = { w, h, focal: Math.max(w * 0.6, h * 0.62) };
    const { renderer } = this;
    renderer.begin(w, h, this.eye);
    const put = (panel: Parameters<RoomRenderer["panel"]>[0]) => renderer.panel(panel);
    for (const panel of this.panels) put(panel);
    const seen = ({ x, y }: { x: number; y: number }) => (x - this.x) * Math.sin(this.yaw) + (y - this.y) * Math.cos(this.yaw) > -20;
    for (const body of this.people) if (seen(body)) drawBody(body.parts, body, put, Math.abs(body.x) > 112 && body.y < END ? 0.9 : 1);
    for (const guard of this.chasers) if (seen(guard)) drawBody(guard.parts, guard, put);
    if (this.shade) drawBody(this.shadeParts, this.shade, put);
    // Sal's spoon.
    const sal = this.people.find(({ person }) => person.id === "sal")!;
    const lift = 50 + (this.still ? 0 : Math.sin(this.time * 1.7) * 3);
    const [sx, sy] = [sal.x - 9, sal.y + 15];
    put({ o: [sx, sy, lift + 7], u: [0, 1.2, 0], v: [0, 0, -7], tex: this.spoon, across: 2, down: 7, light: 1.3 });
    put({ o: [sx, sy - 0.9, lift + 10], u: [0, 3, 0], v: [0, 0, -4], tex: this.spoon, across: 3, down: 4, light: 1.3 });
    renderer.light({ ambient: this.ambient, gloom: 0.0016, torch: { x: 0.5, y: 0.5, power: this.dip > 0 ? 0.75 - this.dip * 0.4 : 0.75 } });
    ctx.putImageData(renderer.image, 0, 0);
  }
}
