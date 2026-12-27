import { type PlaceId, ROAD, type Spot, type Traffic, type World, within } from "./drive-world";
import type { CarId } from "./driveway";
import { buildHighway } from "./highway";
import { drawConcert, type Star } from "./concert";
import { strollAt } from "./knicks";
import { type Ctx, rect, type Rect } from "./nook-pixels";
import { comet, drawScreens, grudge, makeCanvas, render } from "./nyc-art";
import type { Ride } from "./car-sound";
import { clearOfBoats, drawBay } from "./bay-boats";
import { WATER_DROP } from "./nyc-render";
import { drawSwimmer, filmSwim, type Lap, LAP_FADE, LAP_MS, swimAt } from "./swimmer";
import { block, drawBlocks, drawCar3d, drawShadow3d, glow, isCable, type CableId, type Stance } from "./nyc-cars";
import { Renderer, toTex, TRACK, type Tex } from "./nyc-render";
import { buildNewYork } from "./nyc-world";
import { buildSanFrancisco } from "./sf-world";
import { walkingAway } from "./library-scene";
import { SkyShow } from "./sky-show";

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
const CAMERA = { back: 92, up: 24 };
/** On foot: closer, lower and a lot slower. */
const ON_FOOT = { back: 66, up: 20, run: 112, walk: 48, turn: 2.7, mph: 0.06 };
/** Crouched low, hood up. */
const HOODED = [
  block("#23262e", [-3.4, 3.4], [-3, 3.4], [0, 5]),
  block("#2f3440", [-3.8, 3.8], [-2.6, 2.4], [4, 12], { front: 0.6, back: 0.4 }),
  block("#2f3440", [-5, -3.6], [-1, 3.4], [4.6, 10]),
  block("#2f3440", [3.6, 5], [-1, 3.4], [4.6, 10]),
  block("#262b36", [-3, 3], [-2.4, 2.4], [12, 18], { side: 0.8, back: 1 }),
  block("#6e4c38", [-1.9, 1.9], [2.3, 2.7], [12.6, 16.4]),
  glow("#f4efe4", [-1.3, -0.5], [2.6, 2.9], [14.6, 15.4]),
  glow("#f4efe4", [0.5, 1.3], [2.6, 2.9], [14.6, 15.4]),
];
/** In the bay: how fast, and how quickly he turns. */
const SWIM = { pace: 32, turn: 1.5 };
const ROOF_CELL = 18;
/** What calm mode does to the car's top speed and pickup. */
const CALM = { top: 0.42, push: 0.5 };
/** Small enough that the streets feel big. It was 0.55 before. */
const GUY_SCALE = 0.41;
/** Pull of the ground on a car in the air, and along a slope. */
const FALL = 170;
const DOWNHILL = 95;
/** Close enough to the car to get back in. */
const REACH = 27;

/** What the X key does right now. */
/** Something on the map. `at` is where, in pixels of the small map. */
export type MapSpot = { id: string; name: string; note: string; kind: "place" | "cable" | "car" | "exit"; seen: boolean; at: [number, number] };
/** The way to whatever he is following: how far, and how far to turn. */
export type Trail = { name: string; feet: number; turn: number };
const CABLE_NAMES: Record<string, string> = { cableRed: "Red cable car", cableBlue: "Blue cable car", cableGreen: "Green cable car", cableGold: "Gold cable car" };
const NOTES: Record<string, string> = {
  "Alcatraz Island": "Swim there, then go inside the prison",
  "Alcatraz view": "Get out here and jump in to swim to Alcatraz",
  "Crissy Field": "The beach next to the bridge",
  "Golden Gate Bridge": "Only Malcolm Todd plays up here",
  "Bay Bridge": "The way out to the highway and New York",
  "Lombard Street": "The crooked one. Take it slow",
  "Golden Gate Park": "Drive right through the trees",
  "Knicks meet Mamdani": "Get out and talk to the mayor",
  "Wall Street": "Go inside. Someone has a shortcut to San Francisco",
  "Ferry Building": "Go inside and meet the people selling bread, oysters and flowers",
  "Rincon Park": "Right on the water, under the Bay Bridge",
  "McLaren Park": "Trees at the far south end",
  "Brooklyn Bridge": "Cross it to start the road trip to San Francisco",
  "Bernal Heights": "A grassy hill at the south end",
  "Central Park": "A drive around the trees",
};
export type Hop = "out" | "in" | "talk" | "swim" | "back" | "skip" | "enter" | "ride" | "off" | "stranger" | "wall" | "ferry";

type Giant = { x: number; y: number; from: { x: number; y: number }; to: { x: number; y: number }; air: number | null; rest: number; hurt: number };
type Flyer = { x: number; y: number; z: number; vx: number; vy: number };

/** Avenues get the green light, then the streets, with a pause in between. */
const LIGHT_MS = 6000;
const LIGHT_GAP = 1400;

/** Driving out of one place and into the next: fade out, swap, fade in. */
const FADE_MS = 420;

export class DriveScene {
  readonly keys = new Set<Control>();
  /** Whose station is on: they are playing by the Brooklyn Bridge. */
  concert: Star | null = null;
  /** AC/DC is on: bring out Comet and Grudge. */
  heroes = false;
  /** Called the first time each landmark is reached, and whenever another one comes near. */
  onLandmark: (name: string | null, found: number, total: number) => void = () => {};
  onStreet: (name: string) => void = () => {};
  onPlace: (place: PlaceId) => void = () => {};
  /** He is close to the people in the park, or has left them. */
  onMeet: (near: boolean) => void = () => {};
  private meeting = false;
  /** Whether there is something to do with the car: climb out, or get back in. */
  onHop: (can: Hop | null) => void = () => {};
  private hop: Hop | null = null;
  private offered: Hop | null = null;
  /** Swimming to or from the island. */
  private lap: Lap | null = null;
  onSwim: (swimming: boolean) => void = () => {};
  /** In the water, on his own. */
  private wet = false;
  private strokes = 0;
  /** The cable car he is hanging off the side of, and which way he is looking from it. */
  private riding: Traffic | null = null;
  private glance = 0;
  /** Jumping, on foot. */
  private leap = { up: 0, speed: 0 };
  /** Someone hiding by the prison, once the guards have thrown him out. */
  private stranger: { x: number; y: number } | null = null;
  private listening = false;
  onStranger: (talking: boolean) => void = () => {};
  private following: string | null = null;
  private trailBeat = 0;
  onTrail: (trail: Trail | null) => void = () => {};
  /** Where the small map is drawn, as shares of the screen. */
  onMapBox: (box: { left: number; top: number; width: number; height: number }) => void = () => {};
  private mapBox = "";
  onEnter: (where: "jail" | "wall" | "ferry") => void = () => {};
  private readonly toldDoors = new Set<string>();
  /** A red cable car that has had enough: seconds since it took off, and since it tipped over. */
  private wild: { car: Traffic; time: number; flip: number | null; pace: number; way: number } | null = null;
  /** Flying off a cable car. */
  private thrown: { vx: number; vy: number; left: number } | null = null;
  onNote: (note: string) => void = () => {};
  private forward = 0;
  private slide = 0;
  /** He is in a conversation with the mayor. */
  onTalk: () => void = () => {};
  talking = false;
  onFoot: (out: boolean) => void = () => {};
  /** The video is over, so the mayor is out for a walk. */
  strolling = false;
  private strollTime = 0;
  /** Where the car was left, while he is on foot. */
  private parked: Spot | null = null;
  private roofs: { world: World; heights: Map<string, number> } | null = null;
  /** Easy driving, and walking instead of running. */
  calm = false;
  /** Back in the car and not gone yet, so don't pull him straight out again. */
  private seen = false;
  private meetTime = 0;
  private guy: Tex[] | null = null;
  /** The radio is losing its signal. */
  onCrackle: (on: boolean) => void = () => {};
  private crackling = false;

  private world: World = getPlace("ny");
  /** The last place whose station came in. */
  private heard = this.world;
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
  x = this.world.start.x;
  y = this.world.start.y;
  private vx = 0;
  private vy = 0;
  angle = 0;
  /** Height of the car, and how fast it is going up or down. It leaves the ground over the top of a hill. */
  z = 0;
  private vz = 0;
  private air = 0;
  private under = 0;
  private pitch = 0;
  /** The camera follows hills a moment later. */
  private tilt = 0;
  private height = 0;
  private time = 0;
  private shake = 0;
  yaw = 0;
  private back = CAMERA.back;
  private lift = CAMERA.up;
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

  /** Stunts or Santa, up in the sky. */
  readonly sky: SkyShow;

  constructor(
    private readonly car: CarId,
    private readonly still: boolean,
  ) {
    this.sky = new SkyShow(still);
    this.world.traffic.forEach(this.world.place);
    const { x, y, angle } = this.randomStart();
    [this.x, this.y, this.angle, this.yaw] = [x, y, angle, angle];
    this.touchDown();
  }

  private readonly rise = (x: number, y: number) => this.world.rise?.(x, y) ?? 0;

  /** Back on the ground without a drop, after being put somewhere new. */
  private touchDown() {
    this.z = this.rise(this.x, this.y);
    [this.height, this.under, this.vz, this.air, this.pitch, this.tilt] = [this.z, this.z, 0, 0, 0, 0];
  }

  /** How something of this length sits on the hill. */
  private stance(x: number, y: number, angle: number, reach = 9): Stance {
    if (!this.world.rise) return { z: 0, pitch: 0, bank: 0 };
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const [nose, tail] = [this.rise(x + sin * reach, y - cos * reach), this.rise(x - sin * reach, y + cos * reach)];
    const [left, right] = [this.rise(x - cos * 5, y - sin * 5), this.rise(x + cos * 5, y + sin * 5)];
    return { z: Math.max(this.rise(x, y), (nose + tail) / 2), pitch: (nose - tail) / (reach * 2), bank: (right - left) / 10 };
  }

  /** Up and down: rolls with the hill, flies off the top of it at speed, and lands with a thump. */
  private bounce(dt: number) {
    const ground = this.rise(this.x, this.y);
    const flying = this.z + (this.vz - FALL * dt) * dt;
    if (this.still || this.parked || flying <= ground) {
      if (this.air > 0.18) this.shake = Math.min(320, 120 + this.air * 260);
      this.vz = Math.max(-150, Math.min(150, (ground - this.under) / dt));
      this.z = ground;
      this.air = 0;
    } else {
      this.vz -= FALL * dt;
      this.z = flying;
      this.air = flying - ground > 1 ? this.air + dt : 0;
    }
    this.under = ground;
    const { pitch } = this.stance(this.x, this.y, this.angle);
    // The nose drops a little in the air.
    this.pitch += ((this.air ? Math.max(-0.2, this.pitch - dt * 0.35) : pitch) - this.pitch) * Math.min(1, dt * (this.air ? 60 : 14));
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const slope = (this.rise(this.x + sin * 45, this.y - cos * 45) - this.rise(this.x - sin * 45, this.y + cos * 45)) / 90;
    this.tilt += (slope - this.tilt) * (1 - Math.exp(-dt * 4));
    this.height += (this.z - this.height) * (1 - Math.exp(-dt * 9));
  }

  /** A clear bit of avenue, on the right side of the road. */
  private randomStart(): Spot {
    const { world } = this;
    const { avenues, streets } = world.grid!;
    for (let i = 0; i < 200; i += 1) {
      const north = Math.random() > 0.5;
      const x = avenues[1 + Math.floor(Math.random() * (avenues.length - 2))] + (north ? 35 : 13);
      const y = streets[4 + Math.floor(Math.random() * (streets.length - 8))] + 108;
      const clear = [-40, -20, 0, 20, 40].every((dy) => world.isRoad(x, y + dy)) && !within(world.park!, x, y) && world.traffic.every((car) => Math.hypot(car.x - x, car.y - y) > 60);
      if (clear) return { x, y, angle: north ? 0 : Math.PI };
    }
    return world.start;
  }

  /** Crossing the middle of the tunnel puts the car at the same spot in the other place's copy of it. */
  private slip() {
    const { seam } = this.world;
    if (!seam) return;
    const [sin, cos] = [Math.sin(seam.angle), Math.cos(seam.angle)];
    const [dx, dy] = [this.x - seam.x, this.y - seam.y];
    const along = dx * sin - dy * cos;
    // Only in the tunnel, and only once past the seam, so it can't flip back and forth.
    const west = seam.to === "sf";
    if (west ? along < 15 : along > -15) return;
    if (this.parked) {
      // The car can't be left behind in another city.
      const back = (west ? 14 : -14) - along;
      [this.x, this.y] = [this.x + sin * back, this.y - cos * back];
      return;
    }
    const next = getPlace(seam.to);
    const other = next.seam!;
    const turn = other.angle - seam.angle;
    const spin = (x: number, y: number) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
    const [x, y] = spin(dx, dy);
    [this.x, this.y] = [other.x + x, other.y + y];
    [this.vx, this.vy] = spin(this.vx, this.vy);
    this.angle += turn;
    this.yaw += turn;
    this.world = next;
    this.touchDown();
    next.traffic.forEach(next.place);
    [this.giant, this.flyer, this.flame] = [null, null, []];
    this.sky.reset();
    this.near = null;
    this.onLandmark(null, 0, 0);
  }

  /** Static in the tunnel and on the first part of the bridge, then the new city's station takes over. */
  private listen() {
    const { world } = this;
    const crackle = world.crackle?.(this.x, this.y) ?? false;
    if (crackle !== this.crackling) {
      this.crackling = crackle;
      this.onCrackle(crackle);
    }
    if (crackle || world === this.heard) return;
    this.heard = world;
    this.onPlace(world.seam ? (world.seam.to === "sf" ? "road" : "sf") : "ny");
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
    this.touchDown();
    [this.vx, this.vy] = [Math.sin(angle) * speed, -Math.cos(angle) * speed];
    [this.giant, this.flyer, this.flame, this.flat] = [null, null, [], 0];
    this.sky.reset();
    this.near = null;
    this.onLandmark(null, 0, 0);
    if (!this.world.crackle?.(x, y)) {
      this.heard = this.world;
      this.onPlace(place);
    }
    // Have the city ready behind the curtain, so the tunnel never stutters.
    if (place === "road") getPlace("sf");
  }

  update(ms: number) {
    const dt = ms / 1000;
    this.time += ms;
    this.shake = Math.max(0, this.shake - ms);
    if (this.lap) this.dive(ms);
    else if (this.wet) this.swim(dt);
    else if (this.riding) this.hangOn(dt);
    else if (this.thrown) this.flyOff(dt);
    else if (this.listening) [this.vx, this.vy] = [0, 0];
    else if (this.parked) this.walk(dt);
    else this.drive(dt);
    if (this.leap.up || this.leap.speed) {
      this.leap.speed -= FALL * dt;
      this.leap.up += this.leap.speed * dt;
      if (this.leap.up <= 0) this.leap = { up: 0, speed: 0 };
    }
    this.bounce(dt);
    if (this.lap || this.wet) [this.z, this.height, this.tilt] = [-WATER_DROP, -WATER_DROP, 0];
    this.trail();
    this.runWild(dt);
    this.moveTraffic(dt);
    this.moveWalkers(dt);
    this.moveHeroes(ms);
    this.sky.move(ms, this, (x, y) => this.roofAt(x, y));
    this.lookAround();
    this.follow(dt);
    this.offerHop(ms);
    if (!this.parked) this.travel(ms);
    this.slip();
    this.listen();
  }

  /** For the engine: what the car is up to. */
  get ride(): Ride {
    const { keys, parked, trip, flat, air } = this;
    return {
      speed: parked ? 0 : Math.abs(this.forward),
      top: HANDLING[this.car].top,
      gas: keys.has("gas") && !parked,
      brake: keys.has("brake") && this.forward > 0,
      slide: parked ? 0 : Math.abs(this.slide),
      air: air > 0,
      on: !parked && !trip && !flat,
    };
  }

  private get lapLength() {
    return this.still ? 1200 : LAP_MS;
  }

  /** The jump in plays by itself, then it is up to him. */
  private dive(ms: number) {
    const lap = this.lap!;
    lap.time += ms;
    const { x, y, angle } = swimAt(lap, this.lapLength);
    [this.x, this.y, this.angle, this.yaw] = [x, y, angle, angle];
    this.strokes += ms;
    if (lap.time < this.lapLength) return;
    this.lap = null;
    this.wet = true;
    this.onSwim(false);
    [this.vx, this.vy] = [Math.sin(angle) * SWIM.pace, -Math.cos(angle) * SWIM.pace];
    [this.back, this.lift] = [ON_FOOT.back, ON_FOOT.up];
    this.onNote(y < this.world.swim!.shore.y - 200 ? "Swim back to the city! Hold W" : "Hold W and swim to Alcatraz!");
  }

  /** Front crawl: slow to turn, and it drifts. Touching land gets him out. */
  private swim(dt: number) {
    const swim = this.world.swim!;
    const { keys } = this;
    this.angle += (Number(keys.has("right")) - Number(keys.has("left"))) * SWIM.turn * dt;
    const step = keys.has("gas") ? 1 : keys.has("brake") ? -0.4 : 0;
    const pace = SWIM.pace * (this.calm ? 0.65 : 1);
    const ease = 1 - Math.exp(-dt * 2.2);
    this.vx += (Math.sin(this.angle) * step * pace - this.vx) * ease;
    this.vy += (-Math.cos(this.angle) * step * pace - this.vy) * ease;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.strokes += dt * 1000 * (0.45 + 0.55 * Math.min(1, Math.hypot(this.vx, this.vy) / SWIM.pace));
    [this.x, this.y] = clearOfBoats(this.time, this.x, this.y);
    // The current turns him around before he gets lost.
    const [x, y] = [Math.max(swim.shore.x - 100, Math.min(swim.x + 390, this.x)), Math.max(256, this.y)];
    if (x !== this.x || y !== this.y) this.onNote("The current is too strong out there");
    [this.x, this.y] = [x, y];
    const { shore } = swim;
    if (swim.on(this.x, this.y)) this.climbOut("You made it to Alcatraz! The front door is open");
    else if (this.y > shore.y) {
      this.x = Math.max(shore.x, Math.min(shore.x + shore.w, this.x));
      this.y = shore.y + 44;
      this.climbOut("Back on dry land");
    }
  }

  /** Space, on foot. */
  jump() {
    if (!this.parked || this.listening || this.lap || this.wet || this.riding || this.talking || this.leap.up) return;
    this.leap = { up: 0.01, speed: 66 };
  }

  /** Holding on to a cable car. Left and right look around. */
  private hangOn(dt: number) {
    const { angle, x, y } = this.riding!;
    const { keys } = this;
    this.glance += (Number(keys.has("right")) - Number(keys.has("left"))) * 2 * dt;
    if (keys.has("gas")) this.glance *= Math.exp(-dt * 4);
    this.angle = angle + this.glance;
    [this.x, this.y] = [x + Math.cos(angle) * 9.4 - Math.sin(angle) * 2, y + Math.sin(angle) * 9.4 + Math.cos(angle) * 2];
    [this.vx, this.vy] = [0, 0];
  }

  /** A cable car close enough to jump on. */
  private cableCar() {
    return this.world.traffic.find(({ id, x, y, angle, half }) => {
      if (!isCable(id)) return false;
      const [dx, dy] = [this.x - x, this.y - y];
      return Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle)) < 32 && Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle)) < half + 12;
    });
  }

  private climbOut(note: string) {
    this.wet = false;
    [this.vx, this.vy] = [0, 0];
    this.touchDown();
    this.onNote(note);
  }

  /** He said what he had to say. Look away for a second and he is gone. */
  strangerGone() {
    if (!this.listening) return;
    this.listening = false;
    this.stranger = null;
    this.onStranger(false);
    this.onNote("Never come back here again... wait, where did he go?");
  }

  /** Back out of a building, looking at the road. */
  stepOut() {
    const { door } = this.world;
    this.keys.clear();
    if (door) this.angle = this.yaw = door.angle + Math.PI;
    [this.vx, this.vy] = [0, 0];
    this.onNote(door?.to === "ferry" ? "Back on the Embarcadero" : "Back on Wall Street");
  }

  /** Him and his car, at the start of the Golden Gate Bridge. */
  teleport() {
    this.keys.clear();
    [this.parked, this.riding, this.vx, this.vy] = [null, null, 0, 0];
    this.goTo(null);
    this.arrive("sf", getPlace("sf").drop!);
    this.onFoot(false);
    // The radio works the same as if he had driven here.
    this.heard = getPlace("road");
    this.onPlace("road");
    this.onNote("Whoa. That's the Golden Gate Bridge!");
  }

  /** Red cable cars: a normal ride, then a very fast one, then a crash. */
  private runWild(s: number) {
    if (this.riding?.id === "cableRed" && !this.wild) this.wild = { car: this.riding, time: 0, flip: null, pace: 0, way: 1 };
    const { wild } = this;
    if (!wild) return;
    const { car } = wild;
    if (wild.flip === null) {
      if (this.riding !== car) {
        // He got off in time.
        car.speed = Math.min(car.speed, car.cruise);
        this.wild = null;
        return;
      }
      const left = car.heading > 0 ? car.to - car.at : car.at - car.from;
      // It needs a good run up, so it waits for a long stretch.
      if (wild.time < 2 && left < 620) return;
      const before = wild.time;
      wild.time += s;
      if (wild.time < 2) return;
      if (before < 2) this.onNote("Uh... why is this one speeding up?");
      if (before < 4 && wild.time >= 4) this.onNote("IT WON'T STOP! HOLD ON!");
      const top = this.still ? 110 : 300;
      wild.pace = car.cruise + (top - car.cruise) * Math.min(1, (wild.time - 2) / 3.4) ** 1.6;
      if (!this.still) this.shake = Math.max(this.shake, 60 + wild.pace * 0.7);
      if (wild.time < 7.5 && left > 260) return;
      // Over it goes, and he goes the other way.
      wild.flip = 0;
      this.riding = null;
      const [sin, cos] = [Math.sin(car.angle), Math.cos(car.angle)];
      const push = this.still ? 40 : 120;
      [this.x, this.y] = [car.x + cos * 15, car.y + sin * 15];
      this.thrown = { vx: sin * push, vy: -cos * push, left: 1.2 };
      this.leap = { up: 8, speed: this.still ? 40 : 105 };
      this.angle = car.angle;
      return;
    }
    const before = wild.flip;
    wild.flip += s;
    wild.pace *= Math.exp(-s * 2.6);
    if (wild.flip > 1.6) wild.pace = 0;
    if (before < 0.1 && wild.flip >= 0.1 && !this.still) this.shake = 700;
    if (before < 1.5 && wild.flip >= 1.5) this.onNote("You got thrown off! You're fine. The cable car is not");
    // Somebody puts it back on its wheels once nobody is standing next to it.
    if (wild.flip > 12) {
      car.speed = 0;
      this.wild = null;
    }
  }

  /** How far over the runaway is leaning, and how high it is off the road. */
  private tumbling(car: Traffic) {
    const { wild } = this;
    if (!wild || wild.car !== car) return null;
    if (wild.flip === null) return { tumble: this.still || wild.time < 2 ? 0 : Math.sin(this.time / 95) * Math.min(0.17, wild.pace / 1500), up: 0 };
    const t = Math.min(1, wild.flip / (this.still ? 2.4 : 1.35));
    const back = Math.max(0, Math.min(1, (wild.flip - 10.8) / 1.1));
    // One and a half times around, landing on its roof. A gentle tip onto its side with reduced motion.
    const over = this.still ? Math.PI / 2 : Math.PI * 3;
    const rest = this.still ? Math.PI / 2 : Math.PI;
    return { tumble: -(t < 1 ? over * (1 - (1 - t) ** 2) : rest * (1 - back)), up: this.still ? 0 : Math.sin(t * Math.PI) * 34 };
  }

  private flyOff(s: number) {
    const thrown = this.thrown!;
    this.x += thrown.vx * s;
    this.y += thrown.vy * s;
    const ease = Math.exp(-s * 1.6);
    [thrown.vx, thrown.vy] = [thrown.vx * ease, thrown.vy * ease];
    [this.vx, this.vy] = [0, 0];
    if ((thrown.left -= s) <= 0) this.thrown = null;
  }

  /** Out of the prison's front door again. */
  comeOut(note: string, thrown: boolean) {
    const { door } = this.world.swim!;
    this.keys.clear();
    [this.x, this.y, this.angle, this.yaw] = [door.x, door.y + 4, Math.PI, Math.PI];
    [this.vx, this.vy] = [0, 0];
    this.touchDown();
    this.stranger = thrown ? { x: door.x - 72, y: door.y + 18 } : null;
    this.onNote(note);
  }

  get speed() {
    return Math.round(Math.hypot(this.vx, this.vy) * (this.parked ? ON_FOOT.mph : MPH));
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
    const most = this.parked ? ON_FOOT.back + (this.riding && this.wild ? Math.min(26, this.wild.pace / 9) : 0) : CAMERA.back;
    while (room < most && clear(room + 2)) room += 2;
    this.lift += ((this.parked ? ON_FOOT.up : CAMERA.up) - this.lift) * (1 - Math.exp(-dt * 4));
    this.back += (room - this.back) * (1 - Math.exp(-dt * (room < this.back ? 14 : 3)));
  }

  /** Gets out next to the driver's door, or back in. */
  hopOut() {
    const can = this.hop;
    if (!can || this.talking) return;
    if (can === "skip" && this.lap) {
      this.lap.time = Math.max(this.lap.time, this.lapLength);
      return;
    }
    const { swim } = this.world;
    if (swim && (can === "swim" || can === "back")) {
      const here = { x: this.x, y: this.y };
      const { shore, landing } = swim;
      // Off the railing, or off the rocks.
      const start = can === "swim" ? { x: here.x, y: shore.y - 12 } : { ...landing, y: landing.y + 14 };
      const goal = can === "swim" ? { x: swim.x, y: landing.y } : { x: swim.x - 350, y: shore.y };
      const far = Math.hypot(goal.x - start.x, goal.y - start.y);
      this.lap = { from: start, to: { x: start.x + ((goal.x - start.x) * 95) / far, y: start.y + ((goal.y - start.y) * 95) / far }, time: 0 };
      [this.vx, this.vy] = [0, 0];
      this.keys.clear();
      this.onSwim(true);
      return;
    }
    if (can === "ride") {
      this.riding = this.cableCar() ?? null;
      this.glance = 0;
      this.leap = { up: 0, speed: 0 };
      this.keys.clear();
      return;
    }
    if (can === "off" && this.riding) {
      const { angle, x, y } = this.riding;
      this.riding = null;
      [this.x, this.y] = [x + Math.cos(angle) * 21, y + Math.sin(angle) * 21];
      return;
    }
    if (can === "stranger") {
      this.keys.clear();
      this.listening = true;
      this.onStranger(true);
      return;
    }
    if (can === "enter") {
      this.keys.clear();
      this.onEnter("jail");
      return;
    }
    if (can === "wall" || can === "ferry") {
      this.keys.clear();
      // Ready before anyone says yes to the teleporter.
      getPlace("sf");
      this.onEnter(can);
      return;
    }
    if (can === "talk") {
      this.talking = true;
      this.keys.clear();
      this.onTalk();
      return;
    }
    if (can === "in" && this.parked) {
      [this.x, this.y, this.angle] = [this.parked.x, this.parked.y, this.parked.angle];
      this.parked = null;
      this.seen = true;
    } else {
      this.parked = { x: this.x, y: this.y, angle: this.angle };
      const { meetup } = this.world;
      // Face whoever is waiting.
      const close = meetup && Math.hypot(meetup.x + 26 - this.x, meetup.y - this.y) < 190;
      const facing = close ? Math.atan2(meetup.x + 26 - this.x, this.y - meetup.y) : this.angle;
      this.x += Math.cos(this.angle) * -13 + Math.sin(facing) * 6;
      this.y += Math.sin(this.angle) * -13 - Math.cos(facing) * 6;
      this.angle = facing;
      this.flat = 0;
    }
    this.onFoot(this.parked !== null);
    [this.vx, this.vy, this.roll] = [0, 0, 0];
  }

  /** Works out if he can get in or out here. Pulling up to the Knicks gets him out by itself. */
  private offerHop(ms: number) {
    const { park, meetup } = this.world;
    let can: Hop | null = null;
    const { swim, concert } = this.world;
    if (this.thrown) can = null;
    else if (this.lap) can = this.lap.time > 500 ? "skip" : null;
    else if (this.wet) can = null;
    else if (this.riding) can = "off";
    else if (this.listening) can = null;
    else if (this.parked) {
      if (swim) {
        const toRock = Math.atan2(swim.x - this.x, this.y - swim.y) - this.angle;
        if (within(swim.shore, this.x, this.y) && Math.abs(Math.atan2(Math.sin(toRock), Math.cos(toRock))) < 0.75) can = "swim";
        if (Math.hypot(swim.landing.x - this.x, swim.landing.y - this.y) < 26) can = "back";
        if (Math.hypot(swim.door.x - this.x, swim.door.y - this.y) < 26 && Math.cos(this.angle) > 0.3) can = "enter";
        const { stranger } = this;
        if (stranger) can = Math.hypot(stranger.x - this.x, stranger.y - this.y) < 44 ? "stranger" : can === "enter" ? null : can;
      }
      const { door } = this.world;
      const atDoor = door && Math.hypot(door.x - this.x, door.y - this.y) < 26 && Math.cos(this.angle - door.angle) > 0.2;
      if (atDoor) can = door.to;
      const toCar = Math.atan2(this.parked.x - this.x, this.y - this.parked.y) - this.angle;
      // Next to the car and the water, it goes by which one he is looking at.
      const facingCar = Math.abs(Math.atan2(Math.sin(toCar), Math.cos(toCar))) < 1;
      if (Math.hypot(this.parked.x - this.x, this.parked.y - this.y) < REACH && ((can !== "swim" && can !== "wall" && can !== "ferry") || facingCar)) can = "in";
      const mayor = this.mayor();
      if (mayor && Math.hypot(mayor.x - this.x, mayor.y - this.y) < 30) can = "talk";
      if (!can && this.cableCar()) can = "ride";
    } else if (!this.trip && !this.air && !this.flat) can = "out";
    this.hop = can;
    // X always gets him out. The button only shows up when he stops, or somewhere worth getting out.
    const { door } = this.world;
    const outside = door && Math.hypot(door.x - this.x, door.y - this.y) < 110;
    if (outside && !this.toldDoors.has(door.to)) {
      this.toldDoors.add(door.to);
      this.onNote(door.note);
    }
    const worth =
      outside ||
      (park && within({ x: park.x - 80, y: park.y - 80, w: park.w + 160, h: park.h + 160 }, this.x, this.y)) ||
      (this.concert && concert && Math.hypot(concert.x - this.x, concert.y - this.y) < 170) ||
      Math.hypot(this.vx, this.vy) < 14;
    const offered = can === "out" && !worth ? null : can;
    if (offered !== this.offered) {
      this.offered = offered;
      this.onHop(offered);
    }
    const away = meetup ? Math.hypot(meetup.x + 26 - this.x, meetup.y - this.y) : Infinity;
    if (!this.parked && away > 260) this.seen = false;
    if (can === "out" && away < 175 && !this.seen) this.hopOut();
    if (this.meeting && !this.strolling) this.meetTime += ms;
    // The whole visit starts over once he drives back in.
    if (!this.parked) [this.strolling, this.strollTime] = [false, 0];
    // He stops for anyone who walks up.
    if (this.strolling && this.hop !== "talk" && !this.still) this.strollTime += ms;
  }

  private mayor() {
    const { meetup } = this.world;
    return meetup && this.strolling ? strollAt(meetup, this.strollTime / 1000) : null;
  }

  /** Roof heights on a coarse map, worked out once for each place. */
  private roofAt(x: number, y: number) {
    if (this.roofs?.world !== this.world) {
      const heights = new Map<string, number>();
      for (const { x1, y1, x2, y2, z1 } of this.world.walls) {
        if (z1 < 30) continue;
        const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / ROOF_CELL));
        for (let i = 0; i <= steps; i += 1) {
          const key = `${Math.floor((x1 + ((x2 - x1) * i) / steps) / ROOF_CELL)},${Math.floor((y1 + ((y2 - y1) * i) / steps) / ROOF_CELL)}`;
          heights.set(key, Math.max(heights.get(key) ?? 0, z1));
        }
      }
      this.roofs = { world: this.world, heights };
    }
    return Math.max(this.rise(x, y), this.roofs.heights.get(`${Math.floor(x / ROOF_CELL)},${Math.floor(y / ROOF_CELL)}`) ?? 0);
  }

  private walk(dt: number) {
    if (this.talking) this.keys.clear();
    const turn = (this.keys.has("right") ? 1 : 0) - (this.keys.has("left") ? 1 : 0);
    const step = (this.keys.has("gas") ? 1 : 0) - (this.keys.has("brake") ? 0.6 : 0);
    const pace = this.calm ? ON_FOOT.walk : ON_FOOT.run;
    this.angle += turn * ON_FOOT.turn * dt;
    const ease = Math.min(1, dt * 10);
    this.vx += (Math.sin(this.angle) * step * pace - this.vx) * ease;
    this.vy += (-Math.cos(this.angle) * step * pace - this.vy) * ease;
    if (!step && Math.hypot(this.vx, this.vy) < 1) [this.vx, this.vy] = [0, 0];
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const [toX, toY] = this.world.contain(this.x, this.y);
    if (toX) this.bump(Math.sign(toX), 0, Math.abs(toX));
    if (toY) this.bump(0, Math.sign(toY), Math.abs(toY));
    for (const solid of this.world.solids) if (within({ x: solid.x - 8, y: solid.y - 8, w: solid.w + 16, h: solid.h + 16 }, this.x, this.y)) this.pushOut(solid, 0);
    const mayor = this.mayor();
    if (mayor) {
      const room = Math.hypot(this.x - mayor.x, this.y - mayor.y);
      if (room > 0.1 && room < 15) this.bump((this.x - mayor.x) / room, (this.y - mayor.y) / room, 15 - room);
    }
    // Not through the car either.
    const { x, y } = this.parked!;
    const gap = Math.hypot(this.x - x, this.y - y);
    if (gap > 0.1 && gap < 12) this.bump((this.x - x) / gap, (this.y - y) / gap, 12 - gap);
  }

  private drive(dt: number) {
    const { turn, grip, snow, ...full } = HANDLING[this.car];
    const top = full.top * (this.calm ? CALM.top : 1);
    const push = full.push * (this.calm ? CALM.push : 1);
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
    [this.forward, this.slide] = [forward, sideways];
    const road = this.world.isRoad(this.x, this.y);
    const limit = top * (road ? 1 : snow);

    // No pushing off anything in midair, and hills pull the car back down.
    if (this.air) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.collide();
      return;
    }
    if (Math.abs(forward) > 3 || this.keys.has("gas")) forward -= this.pitch * DOWNHILL * dt;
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
      const { w, cells, stretch, water } = this.world.ground;
      for (const side of [-5, 5]) {
        const x = Math.round(backX + Math.cos(this.angle) * side);
        const y = Math.round(backY + Math.sin(this.angle) * side);
        // The repeating part of the bridge would show them again and again.
        if (stretch && y < stretch.from + stretch.loop) continue;
        if (water[cells[y * w + x] & (TRACK - 1)]) continue;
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
      const rogue = this.wild?.car === car && (this.wild.time >= 2 || this.wild.flip !== null) ? this.wild : null;
      let clear = true;
      if (grid && !green(across)) {
        // Wait at a red light, just before the crosswalk.
        const corners = across ? grid.avenues : grid.streets;
        const pitch = corners[1] - corners[0];
        const nose = (car.at + heading * half - corners[0]) * heading;
        const road = grid.road ?? ROAD;
        const next = heading > 0 ? Math.ceil(nose / pitch) * pitch : Math.ceil((nose + road) / pitch) * pitch - road;
        // No lights on the bridge.
        const inTown = next >= corners[0] && next <= corners[corners.length - 1] + road;
        if (inTown && next - nose > 6 && next - nose < 24) clear = false;
      }
      // Keep a gap to the car in front, and to you.
      for (const other of traffic) {
        if (other === car || other.across !== across || other.line !== car.line || other.heading !== heading) continue;
        const gap = (other.at - car.at) * heading;
        // A runaway shoves whatever is in front of it down the street.
        if (rogue && rogue.pace > 60 && gap > 0 && gap < half + other.half + 4) {
          other.at = Math.max(other.from, Math.min(other.to, car.at + heading * (half + other.half + 4)));
          other.speed = rogue.pace;
        }
        if (gap > 0 && gap < half + other.half + 14) clear = false;
      }
      const [sin, cos] = [Math.sin(car.angle), Math.cos(car.angle)];
      if (this.parked) {
        const [px, py] = [this.parked.x - car.x, this.parked.y - car.y];
        const front = px * sin - py * cos;
        if (Math.abs(px * cos + py * sin) < 14 && front > 0 && front < half + 50) clear = false;
      }
      const [dx, dy] = [this.x - car.x, this.y - car.y];
      const ahead = dx * sin - dy * cos;
      // Slower than you or stopped: brake. Pulling away from it: carry on.
      const closing = car.speed > this.vx * sin - this.vy * cos - 4;
      if (Math.abs(dx * cos + dy * sin) < 14 && ahead > 0 && ahead < half + 95 && closing && car !== this.riding) clear = false;
      // The driver waits for anyone who walks up.
      if (isCable(car.id) && this.parked && !this.riding && Math.hypot(dx, dy) < 40) clear = false;
      car.speed += ((clear ? car.cruise : 0) - car.speed) * Math.min(1, dt * (clear ? 1.5 : 7));
      if (rogue) car.speed = rogue.pace;
      car.at += heading * car.speed * dt;
      if (car.at < car.from || car.at > car.to) {
        const start = car.at < car.from;
        // City cars turn around at the end of the line; highway cars come back in at the other end.
        if (grid) car.heading = start ? 1 : -1;
        car.at = grid === null ? (start ? car.to : car.from) : start ? car.from : car.to;
      }
      place(car);
      if (car === this.riding) continue;
      if (Math.abs(car.x - this.x) > 60 || Math.abs(car.y - this.y) > 60) continue;
      const side = isCable(car.id) ? 8 : 6;
      const body = across ? { x: car.x - half, y: car.y - side, w: half * 2, h: side * 2 } : { x: car.x - side, y: car.y - half, w: side * 2, h: half * 2 };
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

  /** The brawl waits while he is on foot. */
  private get fighting() {
    return this.heroes && !this.parked;
  }

  private moveHeroes(ms: number) {
    this.moveGiant(ms);
    this.moveFlyer(ms);
  }

  private upTheRoad({ x, y }: { x: number; y: number }) {
    return { x: x + Math.sin(this.angle) * 190, y: y - Math.cos(this.angle) * 190 };
  }

  private moveGiant(ms: number) {
    if (this.fighting && !this.giant) {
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
      if (this.fighting ? giant.rest > stay : giant.rest > 300) {
        giant.from = { x: giant.x, y: giant.y };
        // Every so often it comes down right where the car is headed.
        const pounce = Math.random() < 0.35 && !this.flat && this.time > 12000;
        giant.to = !this.fighting
          ? { x: giant.x + 420, y: giant.y - 120 }
          : pounce
            ? { x: this.x + this.vx * 0.8, y: this.y + this.vy * 0.8 }
            : this.spotNearby();
        // Always jumps in from up the road, never from behind.
        if (this.fighting && ahead < 45) giant.from = this.upTheRoad(giant.to);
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
    if (!this.fighting) {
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
    if (this.fighting && !this.flyer) this.flyer = { x: this.x - 320, y: this.y - 200, z: this.height + 60, vx: 120, vy: 60 };
    if (this.flyer) {
      const flyer = this.flyer;
      const t = this.time / 1000;
      const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
      // Circles whoever it is fighting and dives in on every pass; otherwise flies along with the car.
      const [aroundX, aroundY] = giant ? [giant.x, giant.y] : [this.x + sin * 190, this.y - cos * 190];
      // Stays between the buildings and on the near side, so neither they nor Grudge hide it.
      const side = Math.sin(t * 1.5) * 34;
      const ahead = Math.cos(t * 3) * 16 - 24;
      const goalX = this.fighting ? aroundX + sin * ahead + cos * side : flyer.x + 300;
      const goalY = this.fighting ? aroundY - cos * ahead + sin * side : flyer.y - 400;
      flyer.z = this.height + 56 + Math.sin(t * 2.3) * 14;
      flyer.vx += ((goalX - flyer.x) * 4 - flyer.vx) * Math.min(1, dt * 3);
      flyer.vy += ((goalY - flyer.y) * 4 - flyer.vy) * Math.min(1, dt * 3);
      flyer.x += flyer.vx * dt;
      flyer.y += flyer.vy * dt;
      this.flame.push({ x: flyer.x, y: flyer.y, z: flyer.z, age: 0 });
      this.nextBlast -= ms;
      if (giant && this.fighting && this.nextBlast <= 0 && Math.hypot(giant.x - flyer.x, giant.y - flyer.y) < 80) {
        this.blast = 260;
        this.nextBlast = 850;
        giant.hurt = Math.max(giant.hurt, 220);
      }
      if (!this.fighting && Math.hypot(flyer.x - this.x, flyer.y - this.y) > 420) this.flyer = null;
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
    const { meetup } = this.world;
    const away = meetup ? Math.hypot(meetup.x + 26 - this.x, meetup.y - this.y) : Infinity;
    if (this.meeting ? away > 200 || !this.parked : away < 190 && this.parked) {
      this.meeting = !this.meeting;
      // Wandering off ends the video for this visit.
      if (!this.meeting && this.parked) this.strolling = true;
      this.onMeet(this.meeting);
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
    const { lap } = this;
    const film = lap && filmSwim(lap, this.lapLength, this.still, ON_FOOT);
    const camX = film ? film.x : this.x - Math.sin(this.yaw) * this.back;
    const camY = film ? film.y : this.y + Math.cos(this.yaw) * this.back;
    // A wide view: more street on both sides.
    const focal = Math.max(viewW * 0.58, viewH * 0.46);
    renderer.begin(viewW, viewH, {
      x: camX,
      y: camY,
      // Behind the car along the slope, but never inside the hill.
      z: film ? film.z : Math.max(this.height + this.lift - this.tilt * this.back * 0.9, this.rise(camX, camY) + 12),
      yaw: film ? film.yaw : this.yaw,
      focal,
      horizon: film || this.wet ? Math.round(viewH * 0.38) : Math.round(viewH * 0.45 + jolt + this.tilt * focal * 0.72),
    }, world.theme(this.x));
    if (world.skyline) {
      // It comes out of the haze as you get closer.
      const { tex, x, y, from, near } = world.skyline;
      const gap = Math.hypot(x - this.x, y - this.y);
      // Over the long bridge it is drawn nearer than it is, so there is always something to drive toward.
      const shown = near && gap > near ? near + (gap - near) * 0.22 : gap;
      const away = shown / from;
      // Up close the real city takes over from the fog.
      const fog = near ? Math.max(0, 1 - (gap - near) / 1500) : 0;
      const pull = shown / gap;
      if (away < 1 && !(near && gap < near)) renderer.backdrop(tex, this.x + (x - this.x) * pull, this.y + (y - this.y) * pull, Math.max(0.9 * fog, 0.2 + 0.8 * away ** 1.5));
    }

    const { screens } = world;
    const beat = Math.floor(this.time / 160);
    if (screens && !this.still && beat !== this.screenBeat && Math.hypot(screens.x - this.x, screens.y - this.y) < 420) {
      this.screenBeat = beat;
      drawScreens(screens.canvas.getContext("2d")!, 0, 0, this.time);
      screens.tex.data.set(toTex(screens.canvas).data);
    }

    const car = this.parked ?? this;
    drawCar3d(renderer, this.car, car.x, car.y, car.angle, this.roll, Math.min(1, this.flat / POP_MS), this.parked ? this.stance(car.x, car.y, car.angle) : { z: Math.max(this.z, this.air ? 0 : this.stance(this.x, this.y, this.angle).z), pitch: this.pitch, bank: this.air ? 0 : this.stance(this.x, this.y, this.angle).bank });
    const nearby = world.traffic.filter((car) => Math.hypot(car.x - this.x, car.y - this.y) < 750);
    for (const car of nearby) {
      const { id, x, y, angle, half } = car;
      const stance = this.stance(x, y, angle, half);
      const over = this.tumbling(car);
      drawCar3d(renderer, id, x, y, angle, 0, 0, over ? { ...stance, z: stance.z + over.up, tumble: over.tumble } : stance);
      // Smoke, once it is lying there.
      if (over && this.wild!.flip !== null && this.wild!.flip > 0.9 && this.wild!.flip < 10.5) {
        for (let i = 0; i < 9; i += 1) {
          const age = this.still ? i / 9 : (this.time / 2600 + i / 9) % 1;
          renderer.speck(x + Math.sin(i * 2.4 + age * 3) * (5 + age * 9), y + Math.cos(i * 1.9) * 9, stance.z + 20 + age * 42, 2 + age * 3.4, i % 3 ? 0xff8d8a90 : 0xffb9b6bc, 6);
        }
      }
    }
    if (this.stranger) {
      const { x, y } = this.stranger;
      drawBlocks(renderer, HOODED, { x, y, z: world.rise?.(x, y) ?? 0, angle: Math.atan2(this.x - x, y - this.y), pitch: 0, roll: this.still ? 0 : Math.sin(this.time / 700) * 0.02, scale: 0.66 });
    }
    if (world.swim) drawBay(renderer, this.time, this, this.still);
    for (const wall of world.walls) renderer.wall(wall);
    // Headlights go off when he gets out.
    const beam = this.parked ? { x: -9999, y: -9999, angle: 0 } : { x: car.x, y: car.y, angle: car.angle };
    for (const deck of world.decks ?? []) renderer.deck(deck, beam);
    if (world.rise) renderer.terrain(world.ground, beam, world.land ?? world.rise, world.shade ?? (() => 1));
    renderer.ground(world.ground, beam);
    this.drawShadows(nearby);
    // Anything between the camera and the car would only block the view.
    const nearest = film ? 8 : Math.max(8, this.back - 16);
    for (const { x, y, z, tex } of world.cutouts) renderer.sprite(tex, x, y, z, 1, nearest);
    for (const { points, color } of world.cables) if (Math.min(Math.hypot(points[0][0] - camX, points[0][1] - camY), Math.hypot(points[points.length - 1][0] - camX, points[points.length - 1][1] - camY)) < 1500) for (const [x, y, z] of points) renderer.speck(x, y, z, 0.7, color, 2);
    for (const walker of this.world.walkers) {
      const step = Math.floor(this.time / (walker.scared ? 90 : 260)) % 2;
      renderer.sprite(walker.frames[step], walker.x, walker.y, this.rise(walker.x, walker.y) + (walker.scared && step ? 3 : 0), 0.67, nearest);
    }

    if (world.meetup && Math.hypot(world.meetup.x - this.x, world.meetup.y - this.y) < 700) {
      const mayor = this.mayor() ?? world.meetup;
      const moving = this.hop !== "talk" && !this.still;
      const next = strollAt(world.meetup, this.strollTime / 1000 + 0.2);
      // He looks where he is going, or at whoever came to talk.
      const angle = moving ? Math.atan2(next.x - mayor.x, mayor.y - next.y) : Math.atan2(this.x - mayor.x, mayor.y - this.y);
      world.meetup.draw(renderer, this.meetTime, this.strolling ? "stroll" : this.meeting && !this.still ? "shake" : "wait", { x: mayor.x, y: mayor.y, angle, moving });
    }

    if (lap || this.wet) {
      const effort = lap ? 1 : 0.15 + 0.85 * Math.min(1, Math.hypot(this.vx, this.vy) / SWIM.pace);
      drawSwimmer(renderer, { x: this.x, y: this.y, angle: this.angle, time: this.strokes, effort }, this.still);
    }
    else if (this.parked) {
      this.guy ??= ([0, 1, 2] as const).map((step) => toTex(walkingAway(step)));
      const moving = Math.hypot(this.vx, this.vy) > 6;
      renderer.sprite(this.guy[moving ? 1 + (Math.floor(this.time / (this.calm ? 210 : 115)) % 2) : 0], this.x, this.y, this.z + this.leap.up + (this.riding ? 4 : 0), GUY_SCALE, 8);
    }

    if (world.concert && this.concert && Math.hypot(world.concert.x - this.x, world.concert.y - this.y) < 900) {
      drawConcert(renderer, world.concert, this.concert, this.still ? 0 : this.time, nearest);
    }

    const { giant, flyer } = this;
    if (giant) {
      const floor = this.rise(giant.x, giant.y);
      const lift = floor + (giant.air === null ? 0 : Math.sin(giant.air * Math.PI) * 90);
      const cheering = giant.air === null && giant.rest > 500;
      const frames = this.giantPoses[giant.air !== null ? "leap" : cheering ? "cheer" : "stand"];
      const flinch = giant.hurt && !this.still ? Math.sin(giant.hurt / 22) * 3 : 0;
      renderer.sprite(frames[Math.floor(this.time / 200) % frames.length], giant.x + Math.cos(this.yaw) * flinch, giant.y + Math.sin(this.yaw) * flinch, lift, 0.75, 14);
      if (giant.air === null && giant.rest < 420) {
        // Dirt and dust from the landing.
        for (let i = 0; i < 26; i += 1) {
          const spread = 8 + giant.rest / 12;
          renderer.speck(giant.x + Math.cos(i * 0.9) * spread, giant.y + Math.sin(i * 0.9) * spread, floor + (i % 5) * 3, 1.6, i % 3 ? 0xffb4a8a4 : 0xff3a6659);
        }
      }
    }
    if (giant && giant.hurt) {
      const floor = this.rise(giant.x, giant.y);
      for (let i = 0; i < 14; i += 1) {
        const burst = (320 - giant.hurt) / 14 + 3;
        renderer.speck(giant.x + Math.cos(i * 1.7) * burst - Math.sin(this.yaw) * 6, giant.y + Math.sin(i * 1.7) * burst + Math.cos(this.yaw) * 6, floor + 34 + Math.sin(i * 2.9) * burst, 1.8, i % 2 ? 0xff4a5cff : 0xffffffff, 6);
      }
    }
    if (flyer) {
      if (giant && this.blast) {
        const chest = this.rise(giant.x, giant.y) + 30;
        for (let i = 0; i <= 40; i += 1) {
          const t = i / 40;
          renderer.speck(flyer.x + (giant.x - flyer.x) * t, flyer.y + (giant.y - flyer.y) * t, flyer.z + 10 + (chest - flyer.z) * t, 1.8, i % 3 ? 0xff3040ff : 0xffffffff, 5);
        }
      }
      for (const { x, y, z, age } of this.flame) renderer.speck(x, y, z + 8 - age / 40, 2.4 - age / 260, age < 120 ? 0xfff0fbff : age < 260 ? 0xff2a36ff : 0xff6a6468, 5);
      renderer.sprite(this.flying[Math.floor(this.time / 90) % 2], flyer.x, flyer.y, flyer.z, 0.6, 14);
    }
    this.sky.draw(renderer);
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
    if (lap) {
      // Movie bars, and a fade at both ends.
      const bar = Math.round(viewH * 0.09);
      rect(ctx, "#0b0709", 0, 0, viewW, bar);
      rect(ctx, "#0b0709", 0, viewH - bar, viewW, bar);
      ctx.globalAlpha = Math.max(0, 1 - lap.time / LAP_FADE);
      rect(ctx, "#0b0709", 0, 0, viewW, viewH);
      ctx.globalAlpha = 1;
    } else this.drawMap(ctx, viewW, mapTop);
    if (this.trip) {
      const { there, time } = this.trip;
      ctx.globalAlpha = Math.max(0, Math.min(1, there ? 1 - time / FADE_MS : time / FADE_MS));
      rect(ctx, "#f4ead6", 0, 0, viewW, viewH);
      ctx.globalAlpha = 1;
    }
  }

  private drawShadows(nearby: Traffic[]) {
    const { rise } = this;
    const spot = (x: number, y: number, size: number) =>
      this.renderer.face(([[-size, -size], [size, -size], [size, size], [-size, size]] as const).map(([dx, dy]) => [x + dx, y + dy, rise(x + dx, y + dy)]), [0, 0, 0], 1, true);
    const car = this.parked ?? this;
    drawShadow3d(this.renderer, car.x, car.y, car.angle, 12, rise);
    if (this.parked && !this.lap && !this.wet) spot(this.x, this.y, 3);
    for (const { x, y, angle, half } of nearby) drawShadow3d(this.renderer, x, y, angle, half + 1, rise);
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

  /** Everything worth finding here, and the cable cars wherever they are right now. */
  mapSpots(): MapSpot[] {
    const { landmarks, exits, grid, onMap, traffic } = this.world;
    const spots: MapSpot[] = landmarks.map(({ name, x, y }) => ({ id: name, name, note: NOTES[name] ?? "", kind: "place", seen: this.found.has(name), at: onMap(x, y) }));
    const names = new Map<string, number>();
    for (const [i, { id, x, y }] of traffic.entries()) {
      if (!isCable(id)) continue;
      const count = (names.get(id) ?? 0) + 1;
      names.set(id, count);
      spots.push({ id: `cable ${i}`, name: `${CABLE_NAMES[id]}${count > 1 ? ` ${count}` : ""}`, note: "Moving right now. Walk up and press X to ride", kind: "cable", seen: false, at: onMap(x, y) });
    }
    if (grid) for (const { zone, to } of exits) spots.push({ id: `exit ${to}`, name: "Highway", note: "The road trip starts here", kind: "exit", seen: false, at: onMap(zone.x + zone.w / 2, zone.y + zone.h / 2) });
    if (this.parked) spots.push({ id: "car", name: "Your car", note: "Right where you left it", kind: "car", seen: false, at: onMap(this.parked.x, this.parked.y) });
    return spots;
  }

  get mapArt() {
    return this.world.mini;
  }

  get mapYou() {
    return { at: this.world.onMap(this.x, this.y), angle: this.angle + this.world.mapTurn };
  }

  /** Follow something on the map, or nothing. */
  goTo(id: string | null) {
    this.following = id;
    if (!id) this.onTrail(null);
  }

  private target() {
    const { following, parked } = this;
    const { landmarks, exits, traffic } = this.world;
    if (!following) return null;
    if (following === "car") return parked && { x: parked.x, y: parked.y, name: "Your car" };
    if (following.startsWith("cable ")) {
      const car = traffic[Number(following.slice(6))];
      return car && isCable(car.id) ? { x: car.x, y: car.y, name: CABLE_NAMES[car.id] } : null;
    }
    const exit = exits.find(({ to }) => `exit ${to}` === following);
    if (exit) return { x: exit.zone.x + exit.zone.w / 2, y: exit.zone.y + exit.zone.h / 2, name: "Highway" };
    return landmarks.find(({ name }) => name === following) ?? null;
  }

  private trail() {
    if (!this.following) return;
    const target = this.target();
    const gap = target ? Math.hypot(target.x - this.x, target.y - this.y) : 0;
    if (!target || this.riding || gap < (this.following.startsWith("cable ") ? 34 : 60)) {
      if (target && !this.riding) this.onNote(this.following.startsWith("cable ") ? (this.parked ? "You caught it! Press X to hop on" : "You caught it! Press X to get out, then hop on") : `You found it: ${target.name}`);
      this.goTo(null);
      return;
    }
    const now = Math.floor(this.time / 150);
    if (now === this.trailBeat) return;
    this.trailBeat = now;
    const turn = Math.atan2(target.x - this.x, this.y - target.y) - this.yaw;
    this.onTrail({ name: target.name, feet: Math.round((gap * 2) / 10) * 10, turn: Math.atan2(Math.sin(turn), Math.cos(turn)) });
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
    const sign = [viewW, x, mapTop, mini.width, mini.height].join();
    if (sign !== this.mapBox) {
      this.mapBox = sign;
      const tall = this.frame.height;
      this.onMapBox({ left: (x - 2) / viewW, top: (mapTop - 2) / tall, width: (mini.width + 4) / viewW, height: (mini.height + 4) / tall });
    }
    for (const car of this.world.traffic) {
      if (!isCable(car.id)) continue;
      dot({ cableRed: "#e8372c", cableBlue: "#2f7fe0", cableGreen: "#1fa35a", cableGold: "#f09a10" }[car.id as CableId], car.x, car.y, 3);
    }
    const target = this.target();
    if (target) {
      const [tx, ty] = onMap(target.x, target.y);
      const wide = this.still || Math.floor(this.time / 500) % 2 ? 7 : 9;
      const [left, top] = [x + Math.round(tx) - (wide >> 1), mapTop + Math.round(ty) - (wide >> 1)];
      for (const [dx, dy, dw, dh] of [[0, 0, wide, 1], [0, wide - 1, wide, 1], [0, 0, 1, wide], [wide - 1, 0, 1, wide]]) rect(ctx, "#ffffff", left + dx, top + dy, dw, dh);
    }
    // The way out of town.
    if (this.world.grid) for (const { zone } of exits) dot("#6fe3ff", zone.x + zone.w, zone.y + zone.h / 2, 2);
    const [mx, my] = onMap(this.x, this.y);
    this.drawArrow(ctx, x + Math.round(mx), mapTop + Math.round(my));
    const { meetup, concert } = this.world;
    if (concert && this.concert && Math.floor(this.time / 400) % 2) {
      const [sx, sy] = onMap(concert.x, concert.y);
      rect(ctx, "#ffffff", x + Math.round(sx) - 3, mapTop + Math.round(sy) - 3, 7, 7);
      rect(ctx, "#ff4fb8", x + Math.round(sx) - 2, mapTop + Math.round(sy) - 2, 5, 5);
    }
    if (meetup) {
      // The Knicks: an orange ball in a blue ring.
      const [bx, by] = onMap(meetup.x + 26, meetup.y);
      const [px, py] = [x + Math.round(bx), mapTop + Math.round(by)];
      rect(ctx, "#ffffff", px - 3, py - 3, 7, 7);
      rect(ctx, "#1d5fae", px - 2, py - 2, 5, 5);
      rect(ctx, "#ff9a3c", px - 1, py - 1, 3, 3);
    }
    if (this.parked) {
      // His car: a red dot in a white ring.
      const [cx, cy] = onMap(this.parked.x, this.parked.y);
      const [px, py] = [x + Math.round(cx), mapTop + Math.round(cy)];
      rect(ctx, "#ffffff", px - 2, py - 2, 5, 5);
      rect(ctx, "#e0202c", px - 1, py - 1, 3, 3);
    }
  }
}
