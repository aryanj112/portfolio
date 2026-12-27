import { mat, phantom, plank, screenCard, doorArt } from "./basement-art";
import type { BasementAudio } from "./basement-audio";
import { AISLE_Y, buildBasement, canStand, DOOR, floorAt, RISE, RUN, SCREEN, SCREEN_X, START_Y, STEPS, TOP_Y, treads, type Zone, zoneAt } from "./basement-world";
import { type Ctx, rect } from "./nook-pixels";
import { type Eye, RoomRenderer, type Vec } from "./room-render";

export type Move = "ahead" | "back" | "left" | "right";
export type Deed = "open" | "close" | "sit" | "stand";
type Point = { x: number; y: number };

const EYE = 62;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const DARK: Vec = [0.075, 0.07, 0.11];
const LIT: Vec = [1.04, 1, 0.92];
/** Where the scare makes him look. */
const LEFT = -1.15;
const SHOW: Vec = [0.5, 0.38, 0.46];

/** Down the cellar stairs with a flashlight, through his own eyes. */
export class BasementScene {
  readonly moves = new Set<Move>();
  onSay: (text: string | null) => void = () => {};
  onDeed: (deed: Deed | null) => void = () => {};
  onZone: (zone: Zone) => void = () => {};
  onLights: () => void = () => {};
  onLeave: () => void = () => {};

  private readonly world = buildBasement();
  private readonly renderer = new RoomRenderer();
  private readonly planks = treads.map((tread, i) => plank(i, tread.broken));
  private readonly lurking = phantom(false);
  private readonly reaching = phantom(true);
  private readonly card = screenCard();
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
  private doorOpen = false;
  private swing = 0;
  private deed: Deed | null = null;
  private sitting = false;
  private left = false;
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

  /** X: doors and seats. */
  act() {
    if (this.deed === "open" || this.deed === "close") {
      this.doorOpen = !this.doorOpen;
      this.audio.door();
    } else if (this.deed) {
      this.sitting = !this.sitting;
      if (this.sitting) this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
      else {
        // Up again, in the aisle.
        this.x = 447;
        this.y = AISLE_Y;
        this.yaw = Math.PI / 2;
      }
    }
  }

  update(ms: number) {
    const s = ms / 1000;
    this.time += s;
    if (this.scare !== null) this.haunt(s);
    if (this.sitting) this.settle(s);
    else if (!this.frozen) this.walk(s);
    const zone = zoneAt(this.x, this.y);
    if (zone !== this.zone) {
      this.zone = zone;
      this.onZone(zone);
    }
    const pull = 1 - Math.exp(-s * 9);
    this.torch.x += (this.aimed.x - this.torch.x) * pull;
    this.torch.y += (this.aimed.y - this.torch.y) * pull;
    this.wobble *= Math.exp(-s * 5);
    this.swing += clamp((this.doorOpen ? 1 : 0) - this.swing, -s * 1.6, s * 1.6);
    this.glow += clamp((this.lightsOn ? 1 : 0) - this.glow, -s, s * 2.2);
    const wanted = zone === "theater" ? SHOW : this.lightsOn ? LIT : DARK;
    const soft = 1 - Math.exp(-s * (this.lightsOn ? 5 : 12));
    this.ambient = this.ambient.map((value, i) => value + (wanted[i] - value) * soft) as Vec;

    let deed: Deed | null = null;
    if (this.sitting) deed = "stand";
    else if (this.lightsOn && zone !== "stairs") {
      const fromDoor = Math.hypot(this.x - DOOR.x, this.y - (DOOR.y0 + DOOR.y1) / 2);
      if (fromDoor < 46 && fromDoor > 12) deed = this.doorOpen ? "close" : "open";
      if (zone === "theater" && this.x > 380) deed = "sit";
    }
    if (deed !== this.deed) {
      this.deed = deed;
      this.onDeed(deed);
    }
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
    const { solids } = this.world;
    const open = this.swing > 0.7;
    if (canStand(this.x + dx, this.y, solids, open)) this.x += dx;
    if (canStand(this.x, this.y + dy, solids, open)) this.y += dy;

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
    const angle = this.swing * 1.75;
    if (this.swing > 0) {
      for (const panel of world.theater) renderer.panel(panel);
      renderer.panel({ ...SCREEN, tex: this.card, across: this.card.w, down: this.card.h, light: 1, glow: true });
    }
    renderer.panel({ o: [DOOR.x, DOOR.y0, DOOR.z], u: [Math.sin(angle) * 32, Math.cos(angle) * 32, 0], v: [0, 0, -DOOR.z], tex: this.door, across: 32, down: 76, light: 0.95 });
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
