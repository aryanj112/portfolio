import { type Art, comet, makeCanvas, render } from "./nyc-art";
import { drawSanta, type Place3d, SLEIGH_SCALE } from "./sleigh";
import { type Renderer, type Tex, toTex } from "./nyc-render";

/** What is in the sky: two Comets doing stunts, or Santa on his way. */
export type SkyAct = "duo" | "santa" | null;
type Car = { x: number; y: number; yaw: number; z?: number };
type Pilot = { x: number; y: number; z: number; vx: number; vy: number; vz: number; roll: number };
type Spark = { x: number; y: number; z: number; age: number; who: number };

const TURNS = 24;
const SIZE = 72;
const PILOT_SCALE = 0.62;
/** Santa's flight, in ground units a second and radians a second. */
const SPEED = 115;
const TURN_RATE = 0.95;
/** How far he stays above the street or the roofs. */
const CLEAR = 58;
const TEAM_LENGTH = 54 * SLEIGH_SCALE;
/** Up the street, around, back over the car and around again: how far ahead and to the side of it. */
const ROUTE = [[620, 0], [800, 190], [560, 10], [40, 0], [-170, 170], [140, 0]];
/** Height of the roof at a spot, or 0. */
export type Roofs = (x: number, y: number) => number;
const MOVE_SECONDS = 4.5;
const LEAVE_MS = 1600;
/** Comet's gray partner: brushed silver with ice blue trim. */
const SILVER = ["#7d8694", "#b9c2cd", "#424a57", "#7fd4f5"];
/** Trails, newest to oldest, as alpha-blue-green-red. */
const TRAILS = [
  [0xfff0fbff, 0xff2a86ff, 0xff2a36ff],
  [0xffffffff, 0xfffbd98a, 0xfff09a3c],
];
const DUST = [0xffc8f6ff, 0xff4fc8ff, 0xffffffff];

/** The same drawing at every angle, so they can roll. */
function spins(art: Art): Tex[] {
  const upright = render(art);
  return Array.from({ length: TURNS }, (_, i) => {
    const canvas = makeCanvas(SIZE, SIZE);
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(SIZE / 2, SIZE / 2);
    ctx.rotate((i / TURNS) * Math.PI * 2);
    ctx.drawImage(upright, -art.w / 2, -art.h / 2);
    return toTex(canvas);
  });
}

export class SkyShow {
  act: SkyAct = null;
  private flying: SkyAct = null;
  private time = 0;
  private leaving = 0;
  private pilots: Pilot[] = [];
  private sparks: Spark[] = [];
  /** Where the lead reindeer has been, newest first. */
  private path: (Place3d & { at: number })[] = [];
  private goal = { x: 0, y: 0 };
  private leg = 0;
  /** Where in the city the two Comets are doing their stunts. */
  private stage: Car | null = null;
  private duoArt: Tex[][][] | null = null;

  constructor(private readonly still: boolean) {}

  /** A new place: they catch up from behind. */
  reset() {
    [this.pilots, this.sparks, this.path, this.stage, this.flying] = [[], [], [], null, null];
  }

  move(ms: number, car: Car, roofs: Roofs) {
    this.sparks = this.sparks.filter((spark) => (spark.age += ms) < 650);
    if (this.act !== this.flying) {
      this.leaving += ms;
      if (!this.flying || this.leaving > LEAVE_MS) {
        this.reset();
        [this.flying, this.time, this.leaving] = [this.act, 0, 0];
      }
    } else this.leaving = 0;
    if (!this.flying) return;
    this.time += ms;
    if (this.flying === "duo") this.moveDuo(ms / 1000, car);
    else this.moveSanta(ms / 1000, car, roofs);
  }

  /** Four stunts in a row: a double helix, big loops, a crossing weave and a rolling fly-by. */
  private stunt(who: number): { side: number; ahead: number; z: number; roll: number | null } {
    const t = this.time / 1000;
    const flip = who ? -1 : 1;
    if (this.still) return { side: flip * 24, ahead: 275, z: 104, roll: 0 };
    const part = Math.floor(t / MOVE_SECONDS) % 4;
    const at = t % MOVE_SECONDS;
    if (part === 0) {
      const turn = at * 4.2 + who * Math.PI;
      return { side: Math.cos(turn) * 24, ahead: 275, z: 104 + Math.sin(turn) * 26, roll: turn };
    }
    if (part === 1) {
      const turn = (at / MOVE_SECONDS) * Math.PI * 4;
      return { side: flip * 17, ahead: 290 + Math.sin(turn) * 60, z: 108 - Math.cos(turn) * 34, roll: null };
    }
    if (part === 2) return { side: flip * Math.sin(at * 3.2) * 30, ahead: 265 + flip * 12, z: 100 + flip * Math.cos(at * 3.2) * 12, roll: null };
    const pass = (at / MOVE_SECONDS) * Math.PI * 4;
    return { side: flip * 17, ahead: 300 - Math.cos(pass) * 120, z: 104 - Math.cos(pass) * 32, roll: flip * at * 8 };
  }

  private moveDuo(dt: number, car: Car) {
    // They pick a patch of sky and stay there until the car has driven past or gone off another way.
    if (this.stage) {
      const [dx, dy] = [car.x - this.stage.x, car.y - this.stage.y];
      const past = dx * Math.sin(this.stage.yaw) - dy * Math.cos(this.stage.yaw);
      if (past > 170 || past < -260 || Math.abs(dx * Math.cos(this.stage.yaw) + dy * Math.sin(this.stage.yaw)) > 140) this.stage = null;
    }
    this.stage ??= { x: car.x, y: car.y, z: car.z, yaw: Math.round(car.yaw / (Math.PI / 2)) * (Math.PI / 2) };
    const { x, y, yaw, z = 0 } = this.stage;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    if (!this.pilots.length) {
      this.pilots = [-1, 1].map((side) => ({ x: x - sin * 160 + cos * side * 60, y: y + cos * 160 + sin * side * 60, z: 120, vx: 0, vy: 0, vz: 0, roll: 0 }));
    }
    this.pilots.forEach((pilot, who) => {
      const goal = this.stunt(who);
      if (this.leaving) Object.assign(goal, { ahead: 1100, z: 460 });
      const goalX = x + sin * goal.ahead + cos * goal.side;
      const goalY = y - cos * goal.ahead + sin * goal.side;
      const pull = Math.min(1, dt * 9);
      pilot.vx += ((goalX - pilot.x) * 6 - pilot.vx) * pull;
      pilot.vy += ((goalY - pilot.y) * 6 - pilot.vy) * pull;
      pilot.vz += ((goal.z + z - pilot.z) * 6 - pilot.vz) * pull;
      pilot.x += pilot.vx * dt;
      pilot.y += pilot.vy * dt;
      pilot.z += pilot.vz * dt;
      // Lean into turns when the stunt has no roll of its own.
      const lean = this.still ? 0 : Math.max(-1.1, Math.min(1.1, (pilot.vx * cos + pilot.vy * sin) / 110));
      const roll = goal.roll ?? lean;
      const turn = Math.atan2(Math.sin(roll - pilot.roll), Math.cos(roll - pilot.roll));
      pilot.roll += turn * Math.min(1, dt * 12);
      this.sparks.push({ x: pilot.x, y: pilot.y, z: pilot.z, age: 0, who });
    });
  }

  /** The next place Santa heads for. It is picked from where the car is now, then stays put in the world. */
  private aim({ x, y, yaw }: Car) {
    const [ahead, side] = ROUTE[this.leg++ % ROUTE.length];
    // Lined up with the street, not with whichever way the car happens to be pointing.
    const way = Math.round(yaw / (Math.PI / 2)) * (Math.PI / 2);
    const [sin, cos] = [Math.sin(way), Math.cos(way)];
    this.goal = { x: x + sin * ahead + cos * side, y: y - cos * ahead + sin * side };
  }

  /** Santa flies through the city on his own: he steers from place to place and never minds the camera. */
  private moveSanta(dt: number, car: Car, roofs: Roofs) {
    const far = this.path.length ? Math.hypot(this.path[0].x - car.x, this.path[0].y - car.y) : Infinity;
    if (far > 1700) {
      // Starts up the street, coming this way.
      this.leg = 0;
      this.aim(car);
      const { x, y } = this.goal;
      const angle = Math.atan2(car.x - x, y - car.y);
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      const z = roofs(x, y) + CLEAR;
      this.path = Array.from({ length: 40 }, (_, i) => ({ x: x - sin * i * 5, y: y + cos * i * 5, z, angle, pitch: 0, roll: 0, at: -i * 5 }));
      this.leg = 3;
      this.aim(car);
    }
    if (this.still) return;
    const lead = this.path[0];
    if (Math.hypot(this.goal.x - lead.x, this.goal.y - lead.y) < 110) this.aim(car);
    const want = Math.atan2(this.goal.x - lead.x, lead.y - this.goal.y);
    const off = Math.atan2(Math.sin(want - lead.angle), Math.cos(want - lead.angle));
    const rate = this.leaving ? 0 : Math.max(-1, Math.min(1, off * 1.6)) * TURN_RATE;
    // He speeds up when the car has left him behind.
    const speed = SPEED + Math.max(0, Math.min(far, 1700) - 750) * 0.7;
    const angle = lead.angle + rate * dt;
    const step = speed * dt;
    // High enough for whatever is coming up, and for the sleigh still on its way over.
    let floor = 0;
    for (let ahead = -150; ahead <= 170; ahead += 20) floor = Math.max(floor, roofs(lead.x + Math.sin(angle) * ahead, lead.y - Math.cos(angle) * ahead));
    const height = this.leaving ? 900 : floor + CLEAR + Math.sin(this.time / 1100) * 6;
    const climb = Math.max(-0.4, Math.min(0.6, (height - lead.z) / 90));
    const pitch = lead.pitch + (climb - lead.pitch) * Math.min(1, dt * 2.5);
    const roll = lead.roll + (rate * 0.42 - lead.roll) * Math.min(1, dt * 3);
    this.path.unshift({ x: lead.x + Math.sin(angle) * step, y: lead.y - Math.cos(angle) * step, z: lead.z + pitch * step, angle, pitch, roll, at: lead.at + step });
    while (this.path.length > 2 && this.path[this.path.length - 2].at < this.path[0].at - TEAM_LENGTH - 20) this.path.pop();
    const { x, y, z, angle: way } = this.along(0);
    const side = (Math.random() - 0.5) * 18;
    this.sparks.push({ x: x - Math.sin(way) * 18 + Math.cos(way) * side, y: y + Math.cos(way) * 18 + Math.sin(way) * side, z: z + Math.random() * 6, age: 0, who: 2 });
  }

  /** Everyone follows the leader's exact path: `lead` is how far in front of the sleigh. */
  private along(lead: number): Place3d {
    const { path } = this;
    const want = path[0].at - TEAM_LENGTH + lead;
    let i = 1;
    while (i < path.length - 1 && path[i].at > want) i += 1;
    const [a, b] = [path[i - 1], path[i]];
    const t = a.at === b.at ? 0 : Math.max(0, Math.min(1, (a.at - want) / (a.at - b.at)));
    const mix = (from: number, to: number) => from + (to - from) * t;
    return { x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), angle: mix(a.angle, b.angle), pitch: mix(a.pitch, b.pitch), roll: mix(a.roll, b.roll) };
  }

  draw(renderer: Renderer) {
    for (const { x, y, z, age, who } of this.sparks) {
      if (who === 2) renderer.speck(x, y, z - age / 70, 1.3, DUST[Math.floor(age / 70) % 3], 4);
      else renderer.speck(x, y, z - 4, 2.6 - age / 330, TRAILS[who][age < 90 ? 0 : age < 300 ? 1 : 2], 6);
    }
    if (this.flying === "duo") {
      this.duoArt ??= [undefined, SILVER].map((colors) => [0, 1].map((beat) => spins(comet(beat, colors))));
      const beat = Math.floor(this.time / 90) % 2;
      this.pilots.forEach(({ x, y, z, roll }, who) => {
        const turn = ((Math.round((roll / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS;
        renderer.sprite(this.duoArt![who][beat][turn], x, y, z - (SIZE * PILOT_SCALE) / 2, PILOT_SCALE, 14);
      });
    }
    if (this.flying === "santa") {
      if (this.path.length) drawSanta(renderer, (lead) => this.along(lead), this.still ? 0 : this.time);
    }
  }
}
