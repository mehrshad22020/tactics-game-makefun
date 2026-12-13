// Game state: units, phase, selection, log, effects queues, seeded RNG.
import { CLASSES, ROSTER } from './config.js';

let rngState = 1;
export function seedRng(seed) { rngState = (seed >>> 0) || 1; }
export function rand() { // mulberry32 — deterministic for staged screenshots
  rngState |= 0; rngState = (rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const G = {
  screen: 'title',        // title | battle | victory | defeat
  phase: 'player',        // player | enemy | animating
  round: 1,
  units: [],
  selected: null,         // unit object the player is commanding
  hover: null,            // {x,y} tile under the cursor
  cursor: { x: 1, y: 3 }, // keyboard cursor tile
  moveTiles: new Map(),   // "x,y" -> cost, for the selected unit
  strikeTiles: new Set(), // "x,y" the selected unit can strike from here
  forecast: null,         // damage preview vs a hovered foe
  abilityArmed: false,
  banner: null,           // {text, sub, until}
  log: [],
  floaters: [],           // rising damage / heal numbers
  projectiles: [],        // arrows, bolts, stones in flight
  bursts: [],             // particle bursts
  shake: 0,
  stats: { dealt: 0, taken: 0, kos: 0, heals: 0 },
  mvp: {},                // unit id -> damage dealt
  time: 0,
  staged: false,          // screenshot staging: freeze timers
};

export function makeUnits() {
  return ROSTER.map((r) => {
    const c = CLASSES[r.cls];
    return {
      ...r, hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
      range: [...c.range], speed: c.speed, ability: c.ability, title: c.title,
      cd: 0, acted: false, moved: false, alive: true,
      px: 0, py: 0, // animated pixel offset from tile centre
      flash: 0, bobSeed: rand() * Math.PI * 2,
    };
  });
}

export function resetGame(seed = 7) {
  seedRng(seed);
  G.screen = 'battle'; G.phase = 'player'; G.round = 1;
  G.units = makeUnits();
  G.selected = null; G.hover = null; G.forecast = null; G.abilityArmed = false;
  G.moveTiles = new Map(); G.strikeTiles = new Set();
  G.log = ['The sky-knights land at dusk. Rout the ash goblins!'];
  G.floaters = []; G.projectiles = []; G.bursts = []; G.banner = null;
  G.stats = { dealt: 0, taken: 0, kos: 0, heals: 0 }; G.mvp = {};
}

export function unitAt(x, y) {
  return G.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function heroes() { return G.units.filter((u) => u.side === 'hero' && u.alive); }
export function foes() { return G.units.filter((u) => u.side === 'foe' && u.alive); }
export function say(line) { G.log.push(line); if (G.log.length > 40) G.log.shift(); }
export function initiative() {
  return G.units.filter((u) => u.alive).sort((a, b) => b.speed - a.speed || a.name.localeCompare(b.name));
}
