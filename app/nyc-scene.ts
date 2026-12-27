import { type PlaceId, ROAD, type Spot, type Traffic, type World, within } from "./drive-world";
import type { CarId } from "./driveway";
import { buildHighway } from "./highway";
import { type Ctx, rect, type Rect } from "./nook-pixels";
import { comet, drawScreens, grudge, makeCanvas, render } from "./nyc-art";
import { drawCar3d, drawShadow3d } from "./nyc-cars";
import { Renderer, toTex, TRACK } from "./nyc-render";
import { buildNewYork } from "./nyc-world";
import { buildSanFrancisco } from "./sf-world";

const BUILD: Record<PlaceId, () => World> = { ny: buildNewYork, road: buildHighway, sf: buildSanFrancisco };
const built = new Map<PlaceId, World>();
/** A city takes a moment to build, so each one is kept between drives (tire tracks included). */
function getPlace(id: PlaceId) {
  const world = built.get(id) ?? BUILD[id]();
  built.set(id, world);
  return world;
}

export type Control = "gas" | "brake" | "left" | "right";

/** Pixels per second. `snow` is how much speed it keeps off the road. */
const HANDLING: Record<CarId, { top: number; push: number; turn: number; grip: number; snow: number }> = {
  // Slow and slidey, but snow means nothing to it.
  jeep: { top: 135, push: 80, turn: 2, grip: 2.6, snow: 0.95 },
  // Ridiculous. Twice the speed of the others and glued to the road.
  porsche: { top: 340, push: 230, turn: 3.1, grip: 11, snow: 0.6 },
  rivian: { top: 165, push: 115, turn: 1.9, grip: 2.2, snow: 0.8 },
};
const MPH = 0.6;
/** How long a flattened car stays flat, then how long it takes to pop back up. */
const FLAT_MS = 1900;
const POP_MS = 500;
const CAMERA = { back: 70, up: 20 };

type Giant = { x: number; y: number; from: { x: number; y: number }; to: { x: number; y: number }; air: number | null; rest: number; hurt: number };
type Flyer = { x: number; y: number; z: number; vx: number; vy: number };

/** Avenues get the green light, then the streets, with a pause in between. */
const LIGHT_MS = 6000;
const LIGHT_GAP = 1400;

/** Driving out of one place and into the next: fade out, swap, fade in. */
const FADE_MS = 420;

export class DriveScene {
  readonly keys = new Set<Control>();
  /** AC/DC is on: bring out Comet and Grudge. */
  heroes = false;
  /** Called the first time each landmark is reached, and whenever another one comes near. */
  onLandmark: (name: string | null, found: number, total: number) => void = () => {};
  onStreet: (name: string) => void = () => {};
  onPlace: (place: PlaceId) => void = () => {};

  private world: World = getPlace("ny");
  private trip: { to: PlaceId; arrive: Spot; time: number; there: boolean } | null = null;
  private streetName = "";
  private readonly renderer = new Renderer();
  private readonly flying = [0, 1].map((beat) => toTex(render(comet(beat))));
  private readonly giantPoses = {
    stand: [0, 1].map((beat) => toTex(render(grudge("stand", beat)))),
    cheer: [0, 1].map((beat) => toTex(render(grudge("cheer", beat)))),
    leap: [toTex(render(grudge("leap", 0)))],
  };
  private readonly found = new Set<string>();
  private near: string | null = null;
  private x = this.world.start.x;
  private y = this.world.start.y;
  private vx = 0;
  private vy = 0;
  private angle = 0;
  private time = 0;
  private shake = 0;
  private yaw = 0;
  private back = CAMERA.back;
  private roll = 0;
  private screenBeat = 0;
  private readonly frame = makeCanvas(1, 1);
  private flame: { x: number; y: number; z: number; age: number }[] = [];
  private trackGap = 0;
  private giant: Giant | null = null;
  private flyer: Flyer | null = null;
  private flat = 0;
  /** Milliseconds left of Comet's current shot. */
  private blast = 0;
  private nextBlast = 0;

  constructor(
    private readonly car: CarId,
    private readonly still: boolean,
  ) {
    this.world.traffic.forEach(this.world.place);
  }

  /** Leaves through an exit, if the car is in one and pointed the right way. */
  private travel(ms: number) {
    const { trip } = this;
    if (!trip) {
      const exit = this.world.exits.find(({ zone }) => within(zone, this.x, this.y) && (zone.x > 0 ? this.vx > 5 : this.vx < -5));
      if (exit) this.trip = { to: exit.to, arrive: exit.arrive, time: 0, there: false };
      return;
    }
    trip.time += ms;
    if (!trip.there && trip.time > FADE_MS + 60) {
      trip.there = true;
      trip.time = 0;
      this.arrive(trip.to, trip.arrive);
    } else if (trip.there && trip.time > FADE_MS) this.trip = null;
  }

  private arrive(place: PlaceId, { x, y, angle }: Spot) {
    const speed = Math.max(60, Math.hypot(this.vx, this.vy));
    this.world = getPlace(place);
    this.world.traffic.forEach(this.world.place);
    [this.x, this.y, this.angle, this.yaw] = [x, y, angle, angle];
    [this.vx, this.vy] = [Math.sin(angle) * speed, -Math.cos(angle) * speed];
    [this.giant, this.flyer, this.flame, this.flat] = [null, null, [], 0];
    this.near = null;
    this.onLandmark(null, 0, 0);
    this.onPlace(place);
  }

  update(ms: number) {
    const dt = ms / 1000;
    this.time += ms;
    this.shake = Math.max(0, this.shake - ms);
    this.drive(dt);
    this.moveTraffic(dt);
    this.moveWalkers(dt);
    this.moveHeroes(ms);
    this.lookAround();
    this.follow(dt);
    this.travel(ms);
  }

  get speed() {
    return Math.round(Math.hypot(this.vx, this.vy) * MPH);
  }

  /** The camera swings around behind the car, and comes closer when a building is in the way. */
  private follow(dt: number) {
    const behind = Math.atan2(Math.sin(this.angle - this.yaw), Math.cos(this.angle - this.yaw));
    if (this.flat <= POP_MS) this.yaw += behind * (1 - Math.exp(-dt * 3.2));
    let room = 38;
    const clear = (gap: number) => {
      const x = this.x - Math.sin(this.yaw) * gap;
      const y = this.y + Math.cos(this.yaw) * gap;
      return this.world.buildings.every((b) => x < b.x - 3 || x > b.x + b.w + 3 || y < b.y - 3 || y > b.y + b.h + 3);
    };
    while (room < CAMERA.back && clear(room + 2)) room += 2;
    this.back += (room - this.back) * (1 - Math.exp(-dt * (room < this.back ? 14 : 3)));
  }

  private drive(dt: number) {
    const { top, push, turn, grip, snow } = HANDLING[this.car];
    this.flat = Math.max(0, this.flat - dt * 1000);
    if (this.flat > POP_MS) {
      // Flattened: no steering, just one full spin that slows to a stop.
      if (!this.still) this.angle += ((dt * 1000) / FLAT_MS) * Math.PI * 4 * ((this.flat - POP_MS) / FLAT_MS);
      this.vx *= Math.exp(-dt * 2.5);
      this.vy *= Math.exp(-dt * 2.5);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.collide();
      return;
    }
    const headX = Math.sin(this.angle);
    const headY = -Math.cos(this.angle);
    let forward = this.vx * headX + this.vy * headY;
    let sideways = this.vx * -headY + this.vy * headX;
    const road = this.world.isRoad(this.x, this.y);
    const limit = top * (road ? 1 : snow);

    if (this.keys.has("gas")) forward += (forward < 0 ? push * 2.2 : push) * dt;
    if (this.keys.has("brake")) forward -= (forward > 0 ? push * 2.2 : push * 0.6) * dt;
    if (!this.keys.has("gas") && !this.keys.has("brake")) forward *= Math.exp(-dt * 1.1);
    if (forward > limit) forward = Math.max(limit, forward - push * 2 * dt);
    forward = Math.max(-top * 0.4, forward);
    if (Math.abs(forward) < 1 && !this.keys.size) forward = 0;
    // Tires slide a little on the snow.
    sideways *= Math.exp(-dt * grip);

    const steer = (this.keys.has("right") ? 1 : 0) - (this.keys.has("left") ? 1 : 0);
    this.angle += steer * turn * dt * Math.max(-1, Math.min(1, forward / 45));

    this.vx = headX * forward - headY * sideways;
    this.vy = headY * forward + headX * sideways;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.collide();

    this.trackGap += Math.abs(forward) * dt;
    if (this.trackGap > 3) {
      this.trackGap = 0;
      const backX = this.x - Math.sin(this.angle) * 9;
      const backY = this.y + Math.cos(this.angle) * 9;
      // Tire tracks stay in the snow.
      const { w, cells } = this.world.ground;
      for (const side of [-5, 5]) {
        const x = Math.round(backX + Math.cos(this.angle) * side);
        const y = Math.round(backY + Math.sin(this.angle) * side);
        for (const at of [y * w + x, y * w + x + 1, (y + 1) * w + x, (y + 1) * w + x + 1]) cells[at] |= TRACK;
      }
    }
    const lean = steer * Math.min(1, Math.abs(forward) / 120) * (this.still ? 0 : 0.05);
    this.roll += (lean - this.roll) * Math.min(1, dt * 7);
  }

  /** Two circles, nose and tail, pushed out of anything solid. */
  private collide() {
    const close = this.world.solids.filter((s) => this.x > s.x - 40 && this.x < s.x + s.w + 40 && this.y > s.y - 40 && this.y < s.y + s.h + 40);
    for (const end of [-7, 7]) {
      const [toX, toY] = this.world.contain(this.x + Math.sin(this.angle) * end, this.y - Math.cos(this.angle) * end);
      if (toX) this.bump(Math.sign(toX), 0, Math.abs(toX));
      if (toY) this.bump(0, Math.sign(toY), Math.abs(toY));
      for (const solid of close) this.pushOut(solid, end);
    }
  }

  private pushOut({ x, y, w, h }: Rect, end: number) {
    const radius = 6;
    const cx = this.x + Math.sin(this.angle) * end;
    const cy = this.y - Math.cos(this.angle) * end;
    const dx = cx - Math.max(x, Math.min(cx, x + w));
    const dy = cy - Math.max(y, Math.min(cy, y + h));
    const gap = Math.hypot(dx, dy);
    if (gap >= radius) return;
    if (gap > 0) {
      this.bump(dx / gap, dy / gap, radius - gap);
      return;
    }
    // Center is inside: leave by the closest side.
    const outs = [cx - x + radius, x + w - cx + radius, cy - y + radius, y + h - cy + radius];
    const least = outs.indexOf(Math.min(...outs));
    this.bump(least === 0 ? -1 : least === 1 ? 1 : 0, least === 2 ? -1 : least === 3 ? 1 : 0, outs[least]);
  }

  private bump(nx: number, ny: number, depth: number) {
    this.x += nx * depth;
    this.y += ny * depth;
    const into = this.vx * nx + this.vy * ny;
    if (into >= 0) return;
    if (into < -70) this.shake = 160;
    this.vx -= nx * into * 1.25;
    this.vy -= ny * into * 1.25;
  }

  private moveTraffic(dt: number) {
    const { traffic, grid, place } = this.world;
    const phase = this.time % (LIGHT_MS * 2);
    const green = (across: boolean) => (across ? phase >= LIGHT_MS && phase < LIGHT_MS * 2 - LIGHT_GAP : phase < LIGHT_MS - LIGHT_GAP);
    for (const car of traffic) {
      const { across, heading, half } = car;
      let clear = true;
      if (grid && !green(across)) {
        // Wait at a red light, just before the crosswalk.
        const corners = across ? grid.avenues : grid.streets;
        const pitch = corners[1] - corners[0];
        const nose = (car.at + heading * half - corners[0]) * heading;
        const next = heading > 0 ? Math.ceil(nose / pitch) * pitch : Math.ceil((nose + ROAD) / pitch) * pitch - ROAD;
        if (next - nose > 6 && next - nose < 24) clear = false;
      }
      // Keep a gap to the car in front, and to you.
      for (const other of traffic) {
        if (other === car || other.across !== across || other.line !== car.line || other.heading !== heading) continue;
        const gap = (other.at - car.at) * heading;
        if (gap > 0 && gap < half + other.half + 14) clear = false;
      }
      const [sin, cos] = [Math.sin(car.angle), Math.cos(car.angle)];
      const [dx, dy] = [this.x - car.x, this.y - car.y];
      const ahead = dx * sin - dy * cos;
      // Slower than you or stopped: brake. Pulling away from it: carry on.
      const closing = car.speed > this.vx * sin - this.vy * cos - 4;
      if (Math.abs(dx * cos + dy * sin) < 14 && ahead > 0 && ahead < half + 95 && closing) clear = false;
      car.speed += ((clear ? car.cruise : 0) - car.speed) * Math.min(1, dt * (clear ? 1.5 : 7));
      car.at += heading * car.speed * dt;
      if (car.at < car.from || car.at > car.to) {
        const start = car.at < car.from;
        // City cars turn around at the end of the line; highway cars come back in at the other end.
        if (grid) car.heading = start ? 1 : -1;
        car.at = grid === null ? (start ? car.to : car.from) : start ? car.from : car.to;
      }
      place(car);
      if (Math.abs(car.x - this.x) > 60 || Math.abs(car.y - this.y) > 60) continue;
      const body = across ? { x: car.x - half, y: car.y - 6, w: half * 2, h: 12 } : { x: car.x - 6, y: car.y - half, w: 12, h: half * 2 };
      for (const end of [-7, 7]) this.pushOut(body, end);
    }
  }

  private moveWalkers(dt: number) {
    for (const walker of this.world.walkers) {
      // Nobody gets hit: they run off the moment a car comes close.
      if (Math.hypot(this.x - walker.x, this.y - walker.y) < 34 && Math.hypot(this.vx, this.vy) > 8) {
        walker.scared = 900;
        walker.way = walker.x > this.x ? 1 : -1;
      }
      walker.scared = Math.max(0, walker.scared - dt * 1000);
      walker.x += walker.way * (walker.scared ? 80 : 11) * dt;
      if (walker.x < walker.from) walker.way = 1;
      if (walker.x > walker.to) walker.way = -1;
    }
  }

  /** A clear bit of street up ahead, where the giant will be in view. */
  private spotNearby() {
    for (let i = 0; i < 40; i += 1) {
      const angle = this.angle + (Math.random() - 0.5) * 0.36;
      // Far enough up the road to see all of it, and farther still at speed.
      const gap = 150 + Math.random() * 90;
      const x = this.x + this.vx * 1.3 + Math.sin(angle) * gap;
      const y = this.y + this.vy * 1.3 - Math.cos(angle) * gap;
      const free = this.world.solids.every((solid: Rect) => x < solid.x - 12 || x > solid.x + solid.w + 12 || y < solid.y - 12 || y > solid.y + solid.h + 12);
      const [offX, offY] = this.world.contain(x, y);
      // Nothing tall between it and the car, so the fight stays in view.
      const seen = [0.25, 0.5, 0.75].every((t) => {
        const [sx, sy] = [this.x + (x - this.x) * t, this.y + (y - this.y) * t];
        return this.world.buildings.every((b) => sx < b.x || sx > b.x + b.w || sy < b.y || sy > b.y + b.h);
      });
      if (free && seen && !offX && !offY) return { x, y };
    }
    // Boxed in: come down close by, in front or behind.
    const gap = this.world.isRoad(this.x + Math.sin(this.angle) * 60, this.y - Math.cos(this.angle) * 60) ? 60 : -60;
    return { x: this.x + Math.sin(this.angle) * gap, y: this.y - Math.cos(this.angle) * gap };
  }

  private moveHeroes(ms: number) {
    this.moveGiant(ms);
    this.moveFlyer(ms);
  }

  private upTheRoad({ x, y }: { x: number; y: number }) {
    return { x: x + Math.sin(this.angle) * 190, y: y - Math.cos(this.angle) * 190 };
  }

  private moveGiant(ms: number) {
    if (this.heroes && !this.giant) {
      const to = this.spotNearby();
      this.giant = { ...to, from: this.upTheRoad(to), to, air: 0, rest: 0, hurt: 0 };
    }
    const { giant } = this;
    if (!giant) return;
    giant.hurt = Math.max(0, giant.hurt - ms);
    if (giant.air === null) {
      giant.rest += ms;
      const ahead = (giant.x - this.x) * Math.sin(this.angle) - (giant.y - this.y) * Math.cos(this.angle);
      const far = ahead < 45 || ahead > 480;
      const stay = far ? 150 : 7000;
      if (this.heroes ? giant.rest > stay : giant.rest > 300) {
        giant.from = { x: giant.x, y: giant.y };
        // Every so often it comes down right where the car is headed.
        const pounce = Math.random() < 0.35 && !this.flat && this.time > 12000;
        giant.to = !this.heroes
          ? { x: giant.x + 420, y: giant.y - 120 }
          : pounce
            ? { x: this.x + this.vx * 0.8, y: this.y + this.vy * 0.8 }
            : this.spotNearby();
        // Always jumps in from up the road, never from behind.
        if (this.heroes && ahead < 45) giant.from = this.upTheRoad(giant.to);
        giant.air = 0;
      }
      return;
    }
    giant.air = Math.min(1, giant.air + ms / 950);
    giant.x = giant.from.x + (giant.to.x - giant.from.x) * giant.air;
    giant.y = giant.from.y + (giant.to.y - giant.from.y) * giant.air;
    if (giant.air < 1) return;
    giant.air = null;
    giant.rest = 0;
    this.shake = 260;
    if (!this.heroes) {
      this.giant = null;
      return;
    }
    const dx = this.x - giant.x;
    const dy = this.y - giant.y;
    const gap = Math.hypot(dx, dy);
    if (gap > 26 || this.flat) return;
    // Direct hit: the car is a pancake and gets flung out from underneath.
    this.flat = FLAT_MS + POP_MS;
    this.shake = 700;
    const away = gap > 1 ? Math.atan2(dy, dx) : this.angle + Math.PI / 2;
    this.vx = Math.cos(away) * 95;
    this.vy = Math.sin(away) * 95;
  }

  private moveFlyer(ms: number) {
    const dt = ms / 1000;
    const { giant } = this;
    this.blast = Math.max(0, this.blast - ms);
    if (this.heroes && !this.flyer) this.flyer = { x: this.x - 320, y: this.y - 200, z: 60, vx: 120, vy: 60 };
    if (this.flyer) {
      const flyer = this.flyer;
      const t = this.time / 1000;
      const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
      // Circles whoever it is fighting and dives in on every pass; otherwise flies along with the car.
      const [aroundX, aroundY] = giant ? [giant.x, giant.y] : [this.x + sin * 190, this.y - cos * 190];
      // Stays between the buildings and on the near side, so neither they nor Grudge hide it.
      const side = Math.sin(t * 1.5) * 34;
      const ahead = Math.cos(t * 3) * 16 - 24;
      const goalX = this.heroes ? aroundX + sin * ahead + cos * side : flyer.x + 300;
      const goalY = this.heroes ? aroundY - cos * ahead + sin * side : flyer.y - 400;
      flyer.z = 56 + Math.sin(t * 2.3) * 14;
      flyer.vx += ((goalX - flyer.x) * 4 - flyer.vx) * Math.min(1, dt * 3);
      flyer.vy += ((goalY - flyer.y) * 4 - flyer.vy) * Math.min(1, dt * 3);
      flyer.x += flyer.vx * dt;
      flyer.y += flyer.vy * dt;
      this.flame.push({ x: flyer.x, y: flyer.y, z: flyer.z, age: 0 });
      this.nextBlast -= ms;
      if (giant && this.heroes && this.nextBlast <= 0 && Math.hypot(giant.x - flyer.x, giant.y - flyer.y) < 80) {
        this.blast = 260;
        this.nextBlast = 850;
        giant.hurt = Math.max(giant.hurt, 220);
      }
      if (!this.heroes && Math.hypot(flyer.x - this.x, flyer.y - this.y) > 420) this.flyer = null;
    }
    this.flame = this.flame.filter((puff) => (puff.age += ms) < 420);
  }

  private lookAround() {
    let closest: string | null = null;
    let best = 96;
    for (const { name, x, y } of this.world.landmarks) {
      const gap = Math.hypot(this.x - x, this.y - y);
      if (gap < best) [closest, best] = [name, gap];
    }
    const street = this.world.street(this.x, this.y, this.angle);
    if (street && street !== this.streetName) {
      this.streetName = street;
      this.onStreet(street);
    }
    if (closest === this.near) return;
    this.near = closest;
    if (closest) this.found.add(closest);
    const { landmarks } = this.world;
    this.onLandmark(closest, landmarks.filter(({ name }) => this.found.has(name)).length, landmarks.length);
  }

  draw(ctx: Ctx, viewW: number, viewH: number, mapTop: number) {
    const { renderer, world } = this;
    const jolt = this.shake && !this.still ? Math.sin(this.time / 18) * Math.min(1.2, this.shake / 220) : 0;
    const camX = this.x - Math.sin(this.yaw) * this.back;
    const camY = this.y + Math.cos(this.yaw) * this.back;
    renderer.begin(viewW, viewH, {
      x: camX,
      y: camY,
      z: CAMERA.up,
      yaw: this.yaw,
      focal: Math.max(viewW * 0.68, viewH * 0.5),
      horizon: Math.round(viewH * 0.45 + jolt),
    }, world.theme(this.x));

    const { screens } = world;
    const beat = Math.floor(this.time / 160);
    if (screens && !this.still && beat !== this.screenBeat && Math.hypot(screens.x - this.x, screens.y - this.y) < 420) {
      this.screenBeat = beat;
      drawScreens(screens.canvas.getContext("2d")!, 0, 0, this.time);
      screens.tex.data.set(toTex(screens.canvas).data);
    }

    drawCar3d(renderer, this.car, this.x, this.y, this.angle, this.roll, Math.min(1, this.flat / POP_MS));
    const nearby = world.traffic.filter((car) => Math.hypot(car.x - this.x, car.y - this.y) < 750);
    for (const { id, x, y, angle } of nearby) drawCar3d(renderer, id, x, y, angle);
    for (const wall of world.walls) renderer.wall(wall);
    renderer.ground(world.ground, { x: this.x, y: this.y, angle: this.angle });
    this.drawShadows(nearby);
    // Anything between the camera and the car would only block the view.
    const nearest = Math.max(8, this.back - 16);
    for (const { x, y, z, tex } of world.cutouts) renderer.sprite(tex, x, y, z, 1, nearest);
    for (const { points, color } of world.cables) for (const [x, y, z] of points) renderer.speck(x, y, z, 0.7, color, 2);
    for (const walker of this.world.walkers) {
      const step = Math.floor(this.time / (walker.scared ? 90 : 260)) % 2;
      renderer.sprite(walker.frames[step], walker.x, walker.y, walker.scared && step ? 3 : 0, 0.9, nearest);
    }

    const { giant, flyer } = this;
    if (giant) {
      const lift = giant.air === null ? 0 : Math.sin(giant.air * Math.PI) * 90;
      const cheering = giant.air === null && giant.rest > 500;
      const frames = this.giantPoses[giant.air !== null ? "leap" : cheering ? "cheer" : "stand"];
      const flinch = giant.hurt && !this.still ? Math.sin(giant.hurt / 22) * 3 : 0;
      renderer.sprite(frames[Math.floor(this.time / 200) % frames.length], giant.x + Math.cos(this.yaw) * flinch, giant.y + Math.sin(this.yaw) * flinch, lift, 0.75, 14);
      if (giant.air === null && giant.rest < 420) {
        // Dirt and dust from the landing.
        for (let i = 0; i < 26; i += 1) {
          const spread = 8 + giant.rest / 12;
          renderer.speck(giant.x + Math.cos(i * 0.9) * spread, giant.y + Math.sin(i * 0.9) * spread, (i % 5) * 3, 1.6, i % 3 ? 0xffb4a8a4 : 0xff3a6659);
        }
      }
    }
    if (giant && giant.hurt) {
      for (let i = 0; i < 14; i += 1) {
        const burst = (320 - giant.hurt) / 14 + 3;
        renderer.speck(giant.x + Math.cos(i * 1.7) * burst - Math.sin(this.yaw) * 6, giant.y + Math.sin(i * 1.7) * burst + Math.cos(this.yaw) * 6, 34 + Math.sin(i * 2.9) * burst, 1.8, i % 2 ? 0xff4a5cff : 0xffffffff, 6);
      }
    }
    if (flyer) {
      if (giant && this.blast) {
        for (let i = 0; i <= 40; i += 1) {
          const t = i / 40;
          renderer.speck(flyer.x + (giant.x - flyer.x) * t, flyer.y + (giant.y - flyer.y) * t, flyer.z + 10 + (30 - flyer.z) * t, 1.8, i % 3 ? 0xff3040ff : 0xffffffff, 5);
        }
      }
      for (const { x, y, z, age } of this.flame) renderer.speck(x, y, z + 8 - age / 40, 2.4 - age / 260, age < 120 ? 0xfff0fbff : age < 260 ? 0xff2a36ff : 0xff6a6468, 5);
      renderer.sprite(this.flying[Math.floor(this.time / 90) % 2], flyer.x, flyer.y, flyer.z, 0.6, 14);
    }
    this.drawSnow(camX, camY);
    // A little motion blur: each new frame goes over a trace of the last one, more so at speed.
    const { frame } = this;
    const fresh = frame.width !== viewW || frame.height !== viewH;
    if (fresh) {
      frame.width = viewW;
      frame.height = viewH;
    }
    frame.getContext("2d")!.putImageData(renderer.image, 0, 0);
    ctx.globalAlpha = fresh || this.still ? 1 : 1 - Math.min(0.42, Math.hypot(this.vx, this.vy) / 480);
    ctx.drawImage(frame, 0, 0);
    ctx.globalAlpha = 1;
    this.drawMap(ctx, viewW, mapTop);
    if (this.trip) {
      const { there, time } = this.trip;
      ctx.globalAlpha = Math.max(0, Math.min(1, there ? 1 - time / FADE_MS : time / FADE_MS));
      rect(ctx, "#f4ead6", 0, 0, viewW, viewH);
      ctx.globalAlpha = 1;
    }
  }

  private drawShadows(nearby: Traffic[]) {
    const spot = (x: number, y: number, size: number) =>
      this.renderer.face([[x - size, y - size, 0], [x + size, y - size, 0], [x + size, y + size, 0], [x - size, y + size, 0]], [0, 0, 0], 1, true);
    drawShadow3d(this.renderer, this.x, this.y, this.angle);
    for (const { x, y, angle, half } of nearby) drawShadow3d(this.renderer, x, y, angle, half + 1);
    // Mid-leap, the shadow waits where it will land: time to steer away.
    if (this.giant) spot(this.giant.air === null ? this.giant.x : this.giant.to.x, this.giant.air === null ? this.giant.y : this.giant.to.y, 13);
    if (this.flyer) spot(this.flyer.x, this.flyer.y, 6);
  }

  /** Flakes fill a box around the camera and wrap, so there is always snow ahead. */
  private drawSnow(camX: number, camY: number) {
    const time = this.still ? 0 : this.time;
    const flakes = 420 * this.world.snow(this.x);
    const wrap = (value: number, size: number) => ((value % size) + size) % size;
    for (let i = 0; i < flakes; i += 1) {
      const x = wrap(i * 97.3 + Math.sin(time / 900 + i) * 5 - camX, 240) - 120 + camX;
      const y = wrap(i * 61.7 - camY, 240) - 120 + camY;
      this.renderer.speck(x, y, wrap(i * 37.1 - time * 0.022, 90), 0.5, 0xffffffff, 3);
    }
  }

  /** You on the map: a long, thin arrow with a pale tip, so it is clear which end is the front. */
  private drawArrow(ctx: Ctx, x: number, y: number) {
    const [sin, cos] = [Math.sin(this.angle + this.world.mapTurn), Math.cos(this.angle + this.world.mapTurn)];
    const inside = (ahead: number, side: number) => ahead > -4.5 && ahead < 6.5 && Math.abs(side) < 0.5 + (6.5 - ahead) * 0.27;
    for (const outline of [true, false]) {
      for (let dy = -8; dy <= 8; dy += 1) {
        for (let dx = -8; dx <= 8; dx += 1) {
          const ahead = dx * sin - dy * cos;
          if (!inside(ahead, dx * cos + dy * sin)) continue;
          if (outline) rect(ctx, "#1a0d08", x + dx - 1, y + dy - 1, 3, 3);
          else rect(ctx, ahead > 2.5 ? "#fff3d6" : "#ff3a2c", x + dx, y + dy, 1, 1);
        }
      }
    }
  }

  private drawMap(ctx: Ctx, viewW: number, mapTop: number) {
    const { mini, landmarks, exits, onMap } = this.world;
    const x = viewW - mini.width - 6;
    const dot = (color: string, wx: number, wy: number, size: number) => {
      const [mx, my] = onMap(wx, wy);
      rect(ctx, color, x + Math.min(mini.width - size, Math.round(mx)), mapTop + Math.round(my) - 1, size, size);
    };
    rect(ctx, "#3a180a", x - 2, mapTop - 2, mini.width + 4, mini.height + 4);
    ctx.drawImage(mini, x, mapTop);
    for (const { name, x: lx, y: ly } of landmarks) dot(this.found.has(name) ? "#58d07a" : "#ffd34d", lx, ly, 1);
    // The way out of town.
    if (this.world.grid) for (const { zone } of exits) dot("#6fe3ff", zone.x + zone.w, zone.y + zone.h / 2, 2);
    const [mx, my] = onMap(this.x, this.y);
    this.drawArrow(ctx, x + Math.round(mx), mapTop + Math.round(my));
  }
}
