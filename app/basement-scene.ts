import { belt, bowl, mat, phantom, plaque, plank, rain, reflection, runScreen, screenCard, doorArt, showerCurtain, switchPlate } from "./basement-art";
import type { BasementAudio } from "./basement-audio";
import { AISLE_Y, B_EAST, BATH, type Beyond, buildBasement, canStand, CURTAIN, DOOR, DRINKS, floorAt, GLASS_AT, mirrored, RISE, RUN, SCREEN, SCREEN_X, START_Y, STEPS, THINGS, TOP_Y, TREADMILL, treads, type Zone, zoneAt } from "./basement-world";
import { MOVIES } from "./movies";
import { type Ctx, rect } from "./nook-pixels";
import { type Eye, type Panel, RoomRenderer, type Vec } from "./room-render";

export type Move = "ahead" | "back" | "left" | "right";
/** What the X key would do now, and what to call it. */
export type Deed = { id: string; label: string };
type Point = { x: number; y: number };

const EYE = 62;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const DARK: Vec = [0.075, 0.07, 0.11];
const LIT: Vec = [1.04, 1, 0.92];
/** Where the scare makes him look. */
const LEFT = -1.15;
const SHOW: Vec = [0.5, 0.38, 0.46];
const TILED: Vec = [1, 1.04, 1.04];
const UNLIT: Vec = [0.15, 0.16, 0.24];
const FLUSH = 3.2;

/** Down the cellar stairs with a flashlight, through his own eyes. */
export class BasementScene {
  readonly moves = new Set<Move>();
  onSay: (text: string | null) => void = () => {};
  onDeed: (deed: Deed | null) => void = () => {};
  onZone: (zone: Zone) => void = () => {};
  onLights: () => void = () => {};
  onLeave: () => void = () => {};
  onMovie: (movie: number) => void = () => {};

  private readonly world = buildBasement();
  private readonly renderer = new RoomRenderer();
  private readonly planks = treads.map((tread, i) => plank(i, tread.broken));
  private readonly lurking = phantom(false);
  private readonly reaching = phantom(true);
  private readonly cards = MOVIES.map(({ card }) => screenCard(card));
  private readonly plaques = MOVIES.map(({ rating }) => [plaque(rating ?? "PLAY", false), plaque("NOW PLAYING", true)]);
  private readonly backwards = { bath: this.world.bath.map(mirrored), room: this.world.room.map(mirrored) };
  private readonly me = reflection();
  private readonly drops = [0, 1, 2].map(rain);
  private readonly calm = bowl(null);
  private readonly swirl = [0, 1, 2, 3].map(bowl);
  private readonly cloth = showerCurtain();
  private readonly plates = [switchPlate(false), switchPlate(true)];
  private readonly door = doorArt("#efebe1", "#c9c3b6");
  private readonly hollow = mat("#050406", 0);

  private x = 0;
  private y = START_Y;
  private yaw = 0;
  private pitch = -0.72;
  /** He has looked around by himself, so stop pointing his eyes at the steps. */
  private looked = false;
  private roll = 0;
  private speed = 0;
  private stride = 0;
  private time = 0;
  private zone: Zone = "stairs";
  /** Bounce of the board he just stepped on. */
  private wobble = 0;
  private step = -1;
  /** Seconds since the jump scare started, or null before it. */
  private scare: number | null = null;
  private lightsOn = false;
  private glow = 0;
  private ambient: Vec = DARK;
  /** Which room is behind the wall right now. */
  private beyond: Beyond = "theater";
  private doorOpen = false;
  private readonly swings = { theater: 0, bath: 0 };
  movie = 0;
  /** The glass on the bar: which drink, and how full. */
  private drink = 0;
  private pouring = false;
  private filled = 0;
  private tapOn = false;
  private bathLight = true;
  private showerOn = false;
  /** 0 is a closed curtain, 1 an open one. */
  private drawn = 0;
  /** Seconds left of a flush. */
  private flush = 0;
  private squish = 0;
  private hush = 0;
  private deed: Deed | null = null;
  private sitting = false;
  private left = false;
  /** On the treadmill: how fast in miles an hour, and how far so far. */
  private running = false;
  private pace = 0;
  private miles = 0;
  private rolled = 0;
  private readonly belts = Array.from({ length: 8 }, (_, i) => belt(i));
  private readout = { text: "", tex: runScreen("0.0", "0.00") };
  /** Where the flashlight points, and where it is heading. */
  private torch: Point = { x: 0.5, y: 0.5 };
  private aimed: Point = { x: 0.5, y: 0.52 };
  private view = { w: 1, h: 1, focal: 1 };

  constructor(
    private readonly still: boolean,
    private readonly audio: BasementAudio,
  ) {
    audio.door();
    audio.startDread(() => clamp((this.y - TOP_Y) / -TOP_Y, 0, 1));
  }

  aim(x: number, y: number) {
    this.aimed = { x: clamp(x, 0.12, 0.88), y: clamp(y, 0.15, 0.8) };
  }

  look(dx: number, dy: number) {
    if (this.sitting || this.frozen) return;
    this.looked = true;
    this.yaw += dx;
    this.pitch = clamp(this.pitch - dy, -0.9, 0.7);
  }

  private get frozen() {
    return this.scare !== null && this.scare < 2;
  }

  /** A word or two on the screen, gone after a moment. */
  private say(text: string, seconds = 3) {
    this.onSay(text);
    this.hush = seconds;
  }

  /** X, or the button: whatever is in front of him. */
  act() {
    if (this.deed) this.use(this.deed.id);
  }

  private use(id: string) {
    const { audio } = this;
    if (id === "theater" || id === "bath") {
      const same = this.beyond === id;
      this.doorOpen = same ? !this.doorOpen : true;
      this.beyond = id;
      audio.door();
    } else if (id === "sit" || id === "stand") {
      this.sitting = id === "sit";
      if (this.sitting) this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
      else {
        // Up again, in the aisle.
        this.x = 447;
        this.y = AISLE_Y;
        this.yaw = Math.PI / 2;
      }
    } else if (id === "treadmill") {
      this.running = true;
      [this.x, this.y, this.yaw, this.pitch] = [TREADMILL.x, TREADMILL.y, 0, -0.3];
      this.pace = 3;
      audio.step();
      this.say("W to go faster, S to slow down", 4);
    } else if (id === "getoff") {
      this.running = false;
      this.pace = this.speed = 0;
      // Off to the open side.
      [this.x, this.y, this.yaw] = [TREADMILL.x + 30, TREADMILL.y, Math.PI / 2];
    } else if (id.startsWith("movie")) this.onMovie(Number(id.slice(5)));
    else if (id.startsWith("tap")) {
      if (this.pouring) return;
      this.drink = Number(id.slice(3));
      this.filled = 0;
      this.pouring = true;
      audio.pour();
    } else if (id === "glass") {
      if (this.filled < 1) return;
      this.filled = 0;
      audio.gulp();
      this.say(["ahhh. root beer float next time", "ok that mango lassi is actually so good", "sooo much sugar"][this.drink]);
    } else if (id === "toilet") {
      if (this.flush > 0) return;
      this.flush = FLUSH;
      audio.flush();
    } else if (id === "duck") {
      this.squish = 1;
      audio.squeak();
    } else if (id === "switch") {
      this.bathLight = !this.bathLight;
      audio.click();
      if (!this.bathLight) this.say("wait. what's in the mirror?", 4);
    } else {
      if (id === "sink") this.tapOn = !this.tapOn;
      else {
        this.showerOn = !this.showerOn;
        audio.curtain();
      }
      audio.water(this.showerOn ? 1 : this.tapOn ? 0.45 : 0);
    }
  }

  private label(id: string): string | null {
    if (id === "theater" || id === "bath") return `${this.doorOpen && this.beyond === id ? "Close" : "Open"} the ${id === "bath" ? "bathroom" : "theater"} door`;
    if (id.startsWith("movie")) return Number(id.slice(5)) === this.movie ? null : `Play ${MOVIES[Number(id.slice(5))].name}`;
    if (id.startsWith("tap")) return this.pouring ? null : `Pour ${DRINKS[Number(id.slice(3))].name}`;
    if (id === "treadmill") return "Get on the treadmill";
    if (id === "glass") return this.filled >= 1 ? `Drink the ${DRINKS[this.drink].name}` : null;
    if (id === "toilet") return this.flush > 0 ? null : "Flush";
    if (id === "duck") return "Squeeze the duck";
    if (id === "switch") return this.bathLight ? "Turn the light off" : "Turn the light on";
    if (id === "sink") return this.tapOn ? "Turn the water off" : "Wash your hands";
    return this.showerOn ? "Turn the shower off" : "Turn the shower on";
  }

  /** What a spot on the screen lands on, if it can be used from here. */
  private hit(px: number, py: number): string | null {
    if (!this.lightsOn || this.sitting || this.running) return null;
    const eye = this.eye;
    const from = [eye.x, eye.y, eye.z];
    const ray = this.renderer.ray(px, py);
    let [best, nearest]: [string | null, number] = [null, Infinity];
    const doors = [["theater", DOOR], ["bath", BATH]] as const;
    const things = [
      ...THINGS.filter(({ zone }) => zone === this.zone),
      ...doors.filter(([id]) => this.zone === "room" || this.zone === id).map(([id, { x, y0, y1, z }]) => ({ id, box: [x - 1, x + 1, y0, y1, 0, z], reach: 90 })),
    ];
    for (const { id, box, reach } of things) {
      let [enter, exit] = [0, Infinity];
      for (let i = 0; i < 3; i += 1) {
        const [a, b] = [(box[i * 2] - from[i]) / ray[i], (box[i * 2 + 1] - from[i]) / ray[i]];
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
      }
      if (enter <= exit && enter < reach && enter < nearest) [best, nearest] = [id, enter];
    }
    return best;
  }

  /** A click or tap, as a share of the screen. True if there was something there. */
  poke(x: number, y: number, only = false) {
    const id = this.hit(x * this.view.w, y * this.view.h);
    if (!id || !this.label(id)) return false;
    if (!only) this.use(id);
    return true;
  }

  /** What he is facing, or standing next to. */
  private findDeed(): Deed | null {
    if (this.sitting) return { id: "stand", label: "Get up" };
    if (this.running) return { id: "getoff", label: "Get off" };
    if (!this.lightsOn || this.zone === "stairs") return null;
    const named = (id: string) => {
      const label = this.label(id);
      return label ? { id, label } : null;
    };
    const { w, h } = this.view;
    const ahead = this.hit(w / 2, h / 2);
    const straight = ahead && named(ahead);
    if (straight) return straight;
    if (this.zone !== "theater") {
      let [best, least]: [Deed | null, number] = [null, 0.8];
      for (const { id, zone, box, reach } of THINGS) {
        if (zone !== this.zone) continue;
        const [dx, dy] = [(box[0] + box[1]) / 2 - this.x, (box[2] + box[3]) / 2 - this.y];
        if (Math.hypot(dx, dy) > reach) continue;
        const turn = Math.atan2(dx, dy) - this.yaw;
        const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
        // A full glass comes before the taps behind it.
        const wait = id === "glass" ? off - 0.3 : off;
        const deed = wait < least ? named(id) : null;
        if (deed) [best, least] = [deed, wait];
      }
      if (best) return best;
    }
    for (const [id, { x, y0, y1 }] of [["theater", DOOR], ["bath", BATH]] as const) {
      const away = Math.hypot(this.x - x, this.y - (y0 + y1) / 2);
      if (away < 46 && away > 12 && (this.zone === "room" || this.zone === id)) return named(id);
    }
    return this.zone === "theater" && this.x > 380 ? { id: "sit", label: "Sit down" } : null;
  }

  update(ms: number) {
    const s = ms / 1000;
    this.time += s;
    if (this.scare !== null) this.haunt(s);
    if (this.sitting) this.settle(s);
    else if (this.running) this.jog(s);
    else if (!this.frozen) this.walk(s);
    const zone = zoneAt(this.x, this.y, this.beyond);
    if (zone !== this.zone) {
      this.zone = zone;
      this.onZone(zone);
    }
    const pull = 1 - Math.exp(-s * 9);
    this.torch.x += (this.aimed.x - this.torch.x) * pull;
    this.torch.y += (this.aimed.y - this.torch.y) * pull;
    this.wobble *= Math.exp(-s * 5);
    for (const id of ["theater", "bath"] as const) this.swings[id] += clamp((this.doorOpen && this.beyond === id ? 1 : 0) - this.swings[id], -s * 1.6, s * 1.6);
    this.drawn += clamp((this.showerOn ? 1 : 0) - this.drawn, -s * 1.8, s * 1.8);
    this.flush = Math.max(0, this.flush - s);
    this.squish = Math.max(0, this.squish - s * 4);
    if (this.pouring) {
      this.filled = Math.min(1, this.filled + s / 1.5);
      this.pouring = this.filled < 1;
    }
    if (this.hush > 0 && (this.hush -= s) <= 0) this.onSay(null);
    this.glow += clamp((this.lightsOn ? 1 : 0) - this.glow, -s, s * 2.2);
    const wanted = zone === "theater" ? SHOW : zone === "bath" ? (this.bathLight ? TILED : UNLIT) : this.lightsOn ? LIT : DARK;
    const soft = 1 - Math.exp(-s * (this.lightsOn ? 5 : 12));
    this.ambient = this.ambient.map((value, i) => value + (wanted[i] - value) * soft) as Vec;

    const deed = this.findDeed();
    if (deed?.label !== this.deed?.label) {
      this.deed = deed;
      this.onDeed(deed);
    }
  }

  /** Going nowhere, fast. */
  private jog(s: number) {
    const { moves } = this;
    const before = this.pace;
    this.pace = clamp(this.pace + (Number(moves.has("ahead")) - Number(moves.has("back"))) * s * 3, 0, 12);
    if (before < 12 && this.pace === 12) this.say("ok ok ok I'm about to fly off this thing");
    this.yaw += (Number(moves.has("right")) - Number(moves.has("left"))) * s * 1.9;
    this.miles += (this.pace / 3600) * s;
    this.rolled += this.pace * s * 9;
    // Bob like walking, only more.
    this.speed = this.pace * 4;
    const step = Math.floor(this.stride);
    this.stride += this.pace ? (0.9 + this.pace * 0.2) * s : 0;
    if (Math.floor(this.stride) !== step) this.audio.step();
    const [speed, miles] = [this.pace.toFixed(1), this.miles.toFixed(2)];
    if (this.readout.text !== speed + miles) this.readout = { text: speed + miles, tex: runScreen(speed, miles) };
  }

  private walk(s: number) {
    const { moves, zone } = this;
    const turn = Number(moves.has("right")) - Number(moves.has("left"));
    const go = Number(moves.has("ahead")) - Number(moves.has("back"));
    this.yaw += turn * s * 1.9;
    const scared = !this.lightsOn;
    const top = (zone === "stairs" ? (scared ? 21 : 46) : 74) * (go < 0 ? 0.7 : 1);
    this.speed += (go * top - this.speed) * (1 - Math.exp(-s * 7));
    if (Math.abs(this.speed) < 0.4 && !go) this.speed = 0;
    let dx = Math.sin(this.yaw) * this.speed * s;
    const dy = Math.cos(this.yaw) * this.speed * s;
    // The stairs are narrow, so they guide him down the middle.
    if (zone === "stairs") dx = dx * 0.4 - this.x * s * 2;
    const { beyond } = this;
    const solids = this.world.solids[beyond];
    const open = this.swings[beyond] > 0.7;
    if (canStand(this.x + dx, this.y, solids, open, beyond)) this.x += dx;
    if (canStand(this.x, this.y + dy, solids, open, beyond)) this.y += dy;

    // Eyes on the steps, then up as the floor comes closer.
    if (zone === "stairs" && scared && !this.looked) this.pitch += (-0.16 - clamp(-this.y / 110, 0, 1) * 0.56 - this.pitch) * (1 - Math.exp(-s * 3));

    const before = Math.floor(this.stride);
    this.stride += (Math.abs(this.speed) * s) / (zone === "stairs" ? RUN : 27);
    if (zone === "stairs" && this.y > TOP_Y && this.y < 0) {
      const step = Math.floor((this.y - TOP_Y) / RUN);
      if (step !== this.step) {
        this.step = step;
        this.wobble = this.still ? 0 : treads[step].broken ? 2.2 : 1;
        this.audio.creak(treads[step].broken ? 1.5 : 1);
      }
    } else if (Math.floor(this.stride) !== before) this.audio.step();

    if (this.y > TOP_Y) this.left = true;
    if (this.left && this.y < START_Y + 4) {
      this.left = false;
      this.onLeave();
    }
    if (this.scare === null && this.y > 17) {
      this.scare = 0;
      this.speed = 0;
      this.audio.sting(this.still);
    }
  }

  /** The jump scare, then the dark, then the lights. */
  private haunt(s: number) {
    const before = this.scare!;
    const now = before + s;
    this.scare = now;
    const passed = (at: number) => before < at && now >= at;
    if (now < 1.35) {
      const turn = 1 - Math.exp(-s * (this.still ? 4 : 22));
      this.yaw += (LEFT - this.yaw) * turn;
      this.pitch += (0.02 - this.pitch) * turn;
    }
    if (passed(1.7)) this.onSay("WTF WAS THAT?!");
    if (passed(3.9)) {
      this.lightsOn = true;
      this.audio.click();
      this.onLights();
      this.onSay("ok... I'm never coming down here without the lights on again");
    }
    if (passed(8)) this.onSay(null);
  }

  /** Sink into a seat with the screen filling the view. */
  private settle(s: number) {
    const { w, h, focal } = this.view;
    const far = Math.max((focal * 136) / (w * 0.9), (focal * 76) / (h * 0.66));
    const pull = this.still ? 1 : 1 - Math.exp(-s * 4);
    this.x += (SCREEN_X - Math.min(far, 262) - this.x) * pull;
    this.y += (AISLE_Y - this.y) * pull;
    this.yaw += (Math.PI / 2 - this.yaw) * pull;
    this.pitch += (0 - this.pitch) * pull;
    this.speed = 0;
  }

  private get eye(): Eye {
    const { still, zone, wobble, time, scare } = this;
    const bob = still ? 0 : Math.sin(this.stride * Math.PI * 2) * Math.min(1, Math.abs(this.speed) / 20);
    const shaking = !still && scare !== null && scare < 1.35 ? (1.35 - scare) * 2.4 : 0;
    const jitter = (rate: number) => Math.sin(time * rate) * shaking;
    let z = floorAt(this.y, zone) + EYE + bob * 0.9 - wobble * 1.3;
    if (this.sitting) z = 66;
    if (this.running) z += 7 + bob * 0.8;
    return {
      x: this.x + jitter(61),
      y: this.y,
      z: z + jitter(73),
      yaw: this.yaw + (still ? 0 : Math.sin(this.stride * Math.PI) * 0.008) + jitter(47) * 0.012,
      pitch: this.pitch,
      roll: this.roll + (this.sitting ? 0 : Math.sin(time * 14) * wobble * 0.02 + bob * 0.004) + jitter(53) * 0.02,
      focal: this.view.focal,
    };
  }

  /** The movie screen's corners in buffer pixels, or null if it isn't in front of him. */
  screen(): Point[] | null {
    if (this.zone !== "theater") return null;
    const [o, u, v] = this.renderer.frame(SCREEN);
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => o.map((value, i) => value + u[i] * a + v[i] * b));
    if (corners.some(([, , depth]) => depth < 6)) return null;
    const { w, h, focal } = this.view;
    return corners.map(([x, y, depth]) => ({ x: w / 2 + (x / depth) * focal, y: h / 2 + (y / depth) * focal }));
  }

  draw(ctx: Ctx, w: number, h: number) {
    this.view = { w, h, focal: Math.max(w * 0.6, h * 0.62) };
    const { renderer, world, zone, scare } = this;
    renderer.begin(w, h, this.eye);
    if (this.x < EAST_EDGE) {
      for (const panel of world.stairs) renderer.panel(panel);
      this.drawTreads();
    }
    for (const panel of world.room) renderer.panel(panel);
    if (zone !== "stairs" || this.lightsOn || this.y > -90) for (const { tex, x, y, z, scale } of world.props) renderer.cutout(tex, x, y, z, scale, 0.95);
    this.drawBar();
    const { tex: display } = this.readout;
    renderer.panel({ o: [TREADMILL.x - 9, TREADMILL.y + 23, 7.2], u: [18, 0, 0], v: [0, -48, 0], tex: this.belts[Math.floor(this.rolled) % 8], across: 18, down: 48, light: 1.1 });
    renderer.panel({ o: [TREADMILL.x - 12, TREADMILL.y + 36, 62], u: [25, 0, 0], v: [0, -7, -9.6], tex: display, across: 44, down: 20, light: 1, glow: true });
    const { theater, bath } = this.swings;
    if (this.beyond === "bath" && (bath > 0 || zone === "bath")) this.drawBath();
    if (this.beyond === "theater" && (theater > 0 || zone === "theater")) {
      for (const panel of world.theater) renderer.panel(panel);
      const card = this.cards[this.movie];
      renderer.panel({ ...SCREEN, tex: card, across: card.w, down: card.h, light: 1, glow: true });
      // A plate under each poster: my rating, or what is on now.
      for (const { id, zone: where, box } of THINGS) {
        if (where !== "theater") continue;
        const movie = Number(id.slice(5));
        const tex = this.plaques[movie][Number(movie === this.movie)];
        const north = box[2] > 0;
        renderer.panel({
          o: north ? [box[0] - 2, box[3] - 0.8, 24] : [box[1] + 2, box[2] + 0.8, 24],
          u: [north ? 48 : -48, 0, 0], v: [0, 0, -9], tex, across: 48, down: 9, light: 1.6, glow: movie === this.movie,
        });
      }
    }
    const leaf = { v: [0, 0, -76] as Vec, tex: this.door, across: 32, down: 76, light: 0.95 };
    renderer.panel({ ...leaf, o: [DOOR.x, DOOR.y0, DOOR.z], u: [Math.sin(theater * 1.75) * 32, Math.cos(theater * 1.75) * 32, 0] });
    renderer.panel({ ...leaf, ...this.bathDoor });
    this.drawPhantom();

    // The flashlight stutters on the way down and dies for a moment after the scare.
    let power = 1.25 - this.glow * 1.25;
    if (scare !== null && scare > 1.35 && scare < 1.68) power = 0;
    else if (!this.still && scare === null && Math.sin(this.time * 1.7) + Math.sin(this.time * 4.3) > 1.72) power *= 0.45;
    renderer.light({
      ambient: this.ambient,
      gloom: zone === "theater" ? 0.0012 : 0.022 * (1 - this.glow) + 0.0006,
      torch: power > 0.02 ? { ...this.torch, power } : null,
    });
    ctx.putImageData(renderer.image, 0, 0);
    if (this.glow < 1) this.drawHand(ctx, w, h, power);
  }

  /** Hinged on the far side, so it opens away from the tub. */
  private get bathDoor(): Pick<Panel, "o" | "u"> {
    const angle = this.swings.bath * 1.7;
    return { o: [BATH.x, BATH.y1, BATH.z], u: [Math.sin(angle) * 32, -Math.cos(angle) * 32, 0] };
  }

  /** A little box, for things that move or fill up. */
  private block([x0, x1, y0, y1]: number[], z0: number, z1: number, color: string, glow = false): Panel[] {
    const tex = mat(color, 0.02);
    const [w, d, h] = [x1 - x0, y1 - y0, z1 - z0];
    const side = (o: Vec, u: Vec, v: Vec, light: number): Panel => ({ o, u, v, tex, across: 8, down: 8, light, glow });
    return [
      side([x0, y0, z1], [w, 0, 0], [0, 0, -h], 0.96),
      side([x0, y1, z1], [w, 0, 0], [0, 0, -h], 0.96),
      side([x0, y0, z1], [0, d, 0], [0, 0, -h], 0.85),
      side([x1, y0, z1], [0, d, 0], [0, 0, -h], 0.85),
      side([x0, y0, z1], [w, 0, 0], [0, d, 0], 1.12),
    ];
  }

  /** The glass under the taps. */
  private drawBar() {
    const { x, y, z } = GLASS_AT;
    const { color } = DRINKS[this.drink];
    const level = this.filled * 6.4;
    const panels = [...this.block([x - 2, x + 2, y - 2, y + 2], z + 0.7, z + 1.4, "#cfe0e6")];
    if (level > 0) {
      panels.push(...this.block([x - 1.8, x + 1.8, y - 1.8, y + 1.8], z + 1.4, z + 1.4 + level, color));
      panels.push(...this.block([x - 1.9, x + 1.9, y - 1.9, y + 1.9], z + 1.4 + level, z + 2.4 + level, "#fff3d8"));
    }
    // Corners of the glass, so you can see through it.
    for (const dx of [-2.2, 1.8]) for (const dy of [-2.2, 1.8]) panels.push(...this.block([x + dx, x + dx + 0.4, y + dy, y + dy + 0.4], z + 0.7, z + 9.6, "#e4f0f4"));
    if (this.pouring) panels.push(...this.block([x - 0.4, x + 0.4, y - 1.6, y - 0.8], z + 1.4 + level, 53, color));
    for (const panel of panels) this.renderer.panel(panel);
  }

  /** The bathroom, and all of it again in the mirror. */
  private drawBath() {
    const { renderer, world, backwards } = this;
    const frame = this.still ? 0 : Math.floor(this.time * 12);
    const moving: Panel[] = [];
    const { x0, x1, y, z0, z1 } = CURTAIN;
    const wide = (x1 - x0) * (1 - this.drawn * 0.74);
    moving.push({ o: [x0, y, z1], u: [wide, 0, 0], v: [0, 0, z0 - z1], tex: this.cloth, across: 90, down: 66, light: 0.98 });
    if (this.showerOn) {
      const tex = this.drops[frame % 3];
      for (const deep of [51, 56]) moving.push({ o: [402, deep, 74], u: [20, 0, 0], v: [0, 0, -58], tex, across: 20, down: 56, light: 1.1 });
      moving.push({ o: [412, 46, 74], u: [0, 16, 0], v: [0, 0, -58], tex, across: 20, down: 56, light: 1.1 });
    }
    if (this.tapOn) moving.push(...this.block([429.2, 430.8, 86.4 + (frame % 2) * 0.2, 87.6], 31.2, 37, "#a9dcf0"));
    if (this.squish > 0) moving.push(...this.block([424.4, 431.6, 99.4, 105.6], 31, 33.4, "#ffe071"));
    const tex = this.flush > 0 ? this.swirl[frame % 4] : this.calm;
    moving.push({ o: [397, 142, 15.2], u: [16, 0, 0], v: [0, -20, 0], tex, across: 16, down: 20, light: 1.08 });
    moving.push({ o: [334.4, 106, 51], u: [0, 6, 0], v: [0, 0, -8], tex: this.plates[Number(this.bathLight)], across: 6, down: 8, light: 1, n: [1, 0, 0] });
    // The lamps go dark with the switch.
    const lit = (panel: Panel) => (panel.glow && !this.bathLight ? { ...panel, glow: false } : panel);
    for (const panel of world.bath) renderer.panel(lit(panel));
    for (const panel of moving) renderer.panel(panel);
    for (const panel of backwards.bath) renderer.panel(lit(panel));
    for (const panel of moving) renderer.panel(mirrored(panel));
    if (this.swings.bath > 0) for (const panel of backwards.room) renderer.panel(panel);
    renderer.panel(mirrored({ ...this.bathDoor, v: [0, 0, -76] as Vec, tex: this.door, across: 32, down: 76, light: 0.95 }));
    renderer.cutout(this.me, 2 * B_EAST - this.x, this.y, 0, 1, 0.98);
    // With the light off, he isn't the only one in there.
    if (!this.bathLight) renderer.cutout(this.lurking, 2 * B_EAST - Math.max(344, this.x - 26), this.y + 17, 0, 0.72, 2.6);
  }

  private drawTreads() {
    const { renderer, wobble } = this;
    treads.forEach(({ tilt, sag, twist }, i) => {
      const dip = i === this.step ? wobble * 1.6 : 0;
      const [y0, y1] = [TOP_Y + i * RUN + 1.2 + twist, TOP_Y + (i + 1) * RUN - 0.6 + twist];
      const z = (STEPS - i) * RISE - RISE / 2 - sag - dip;
      const tip = tilt + (i === this.step ? wobble : 0);
      const tex = this.planks[i];
      const u: Vec = [35, 0, tip];
      renderer.panel({ o: [-17.5, y1, z - tip / 2], u, v: [0, y0 - y1, 0], tex, across: 40, down: 6, light: 1.1 });
      renderer.panel({ o: [-17.5, y1, z - tip / 2], u, v: [0, 0, -1.8], tex, across: 40, down: 2, light: 0.7 });
      renderer.panel({ o: [-17.5, y0, z - 7], u: [35, 0, 0], v: [0, 0, -9], tex: this.hollow, across: 8, down: 8, light: 1 });
    });
  }

  private drawPhantom() {
    const { scare, renderer } = this;
    const { x, z } = this.eye;
    if (scare === null) {
      // Already there if you know where to look.
      if (this.y > -60) renderer.cutout(this.lurking, -46, 34, 0, 0.72, 0.6);
      return;
    }
    if (scare > 1.4) return;
    if (this.still) {
      renderer.cutout(this.lurking, -40, 34, 0, 0.72, 1);
      return;
    }
    const rush = ease(clamp(scare / 0.2, 0, 1));
    const reach = 27 - ease(clamp((scare - 0.2) / 1.1, 0, 1)) * 5;
    const [toX, toY] = [this.x + Math.sin(LEFT) * reach, this.y + Math.cos(LEFT) * reach];
    renderer.cutout(this.reaching, -40 + (toX + 40) * rush + (x - this.x) * 0.4, 36 + (toY - 36) * rush, z - 54, 0.72, 0.72, false, Math.sin(this.time * 31) * 0.07);
  }

  /** His hand and the flashlight, in the corner. */
  private drawHand(ctx: Ctx, w: number, h: number, power: number) {
    const size = Math.max(1, Math.round(Math.min(h, w * 0.7) / 150));
    const bob = this.still ? 0 : Math.round(Math.sin(this.stride * Math.PI * 2) * 2);
    const down = Math.round(this.glow * 60);
    ctx.save();
    ctx.translate(Math.round(w * 0.7 + (this.torch.x - 0.5) * 26), h + bob + down + Math.round((this.torch.y - 0.5) * 12));
    ctx.scale(size, size);
    const lean = (x: number, y: number, wide: number, color: string) => rect(ctx, color, x, y, wide, 1);
    // The barrel points up and in, toward the beam.
    for (let i = 0; i < 46; i += 1) {
      const y = -52 + i;
      const x = Math.round(-14 + i * 0.36);
      const head = i < 13;
      const wide = head ? 17 - Math.floor(i / 5) : 11;
      const at = head ? x - 3 : x;
      lean(at, y, wide, "#101116");
      lean(at + 1, y, wide - 2, head ? "#3a3d46" : i % 4 ? "#2a2c33" : "#1b1c22");
      lean(at + 2, y, 3, head ? "#6a6f7c" : "#4a4e59");
    }
    rect(ctx, power > 0 ? "#fff6cf" : "#4a4a44", -16, -54, 15, 2);
    rect(ctx, "#c03328", -5, -34, 3, 3);
    // Knuckles, thumb and the sleeve.
    for (let i = 0; i < 4; i += 1) {
      rect(ctx, "#5a3420", -8 + i, -30 + i * 6, 17, 6);
      rect(ctx, "#a86a45", -7 + i, -30 + i * 6, 15, 5);
      rect(ctx, "#c08357", -6 + i, -30 + i * 6, 9, 1);
    }
    rect(ctx, "#a86a45", 8, -28, 8, 26);
    rect(ctx, "#8d5636", 14, -26, 3, 26);
    rect(ctx, "#232a44", 0, -6, 28, 12);
    rect(ctx, "#39426a", 0, -6, 28, 2);
    ctx.restore();
  }
}
const EAST_EDGE = 336;
