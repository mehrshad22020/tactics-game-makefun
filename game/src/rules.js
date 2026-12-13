// Tactics rules: movement flood-fill, strike ranges, forecast, resolving blows.
import { COLS, ROWS, MAP, TERRAIN } from './config.js';
import { G, rand, say, unitAt, heroes, foes } from './state.js';

export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (x, y) => TERRAIN[MAP[y][x]];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Dijkstra over terrain move costs; allies can be passed, foes block.
export function reachable(unit) {
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const step = terrainAt(nx, ny).moveCost;
      if (!isFinite(step)) continue;
      const occ = unitAt(nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      if (cost < (best.get(key(nx, ny)) ?? Infinity)) {
        best.set(key(nx, ny), cost);
        queue.push({ x: nx, y: ny, cost });
      }
    }
  }
  // Cannot stop on an occupied tile (except own start).
  for (const k of [...best.keys()]) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(x, y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

export function effectiveRange(unit, fromTile = unit) {
  const bonus = terrainAt(fromTile.x, fromTile.y).rangeBonus || 0;
  return [unit.range[0], unit.range[1] + (unit.range[1] > 1 ? bonus : 0)];
}

export function canStrikeFrom(unit, target, fromTile = unit, rangePad = 0) {
  const [lo, hi] = effectiveRange(unit, fromTile);
  const d = Math.abs(fromTile.x - target.x) + Math.abs(fromTile.y - target.y);
  return d >= lo && d <= hi + rangePad;
}

// Every tile the unit could strike after moving (red overlay before moving).
export function threatTiles(unit) {
  const out = new Set();
  const spots = unit.moved ? [key(unit.x, unit.y)] : [...reachable(unit).keys()];
  for (const s of spots) {
    const [sx, sy] = s.split(',').map(Number);
    const [lo, hi] = effectiveRange(unit, { x: sx, y: sy });
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const d = Math.abs(sx - x) + Math.abs(sy - y);
      if (d >= lo && d <= hi) out.add(key(x, y));
    }
  }
  return out;
}

export function hitChance(attacker, defender, ignoreCover = false) {
  const cover = ignoreCover ? 0 : terrainAt(defender.x, defender.y).cover;
  return Math.max(35, Math.min(98, 92 - cover));
}

export function forecast(attacker, defender, opts = {}) {
  const power = opts.power ?? 1;
  const dmg = Math.max(1, Math.round((attacker.atk + (opts.bonus || 0)) * power) - defender.def);
  const hit = hitChance(attacker, defender, opts.ignoreCover);
  const cover = terrainAt(defender.x, defender.y).cover;
  let counter = null;
  if (defender.alive && canStrikeFrom(defender, attacker)) {
    counter = {
      dmg: Math.max(1, defender.atk - attacker.def),
      hit: hitChance(defender, attacker),
    };
  }
  return { dmg, hit, cover, counter, lethal: dmg >= defender.hp };
}

function applyDamage(attacker, defender, dmg, note) {
  defender.hp -= dmg;
  defender.flash = 1;
  G.floaters.push({ x: defender.x, y: defender.y, text: '-' + dmg, color: '#ffd9d0', t: 0, big: dmg >= 12 });
  if (attacker) G.mvp[attacker.id] = (G.mvp[attacker.id] || 0) + dmg;
  if (defender.side === 'hero') G.stats.taken += dmg; else G.stats.dealt += dmg;
  if (defender.hp <= 0) {
    defender.hp = 0; defender.alive = false;
    if (defender.side === 'foe') G.stats.kos++;
    say(`${defender.name} falls${note ? ' — ' + note : ''}!`);
    G.bursts.push({ x: defender.x, y: defender.y, t: 0, color: defender.side === 'hero' ? '#7db3e8' : '#e88a7d' });
  }
}

// One blow. Returns true if it landed. opts: power, bonus, ignoreCover, label.
export function strike(attacker, defender, opts = {}) {
  const f = forecast(attacker, defender, opts);
  if (rand() * 100 >= f.hit) {
    const why = f.cover > 0 && !opts.ignoreCover ? ` (${terrainAt(defender.x, defender.y).name} cover)` : '';
    G.floaters.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#cfd6e4', t: 0 });
    say(`${attacker.name} misses ${defender.name}${why}.`);
    return false;
  }
  applyDamage(attacker, defender, f.dmg, opts.label);
  say(`${attacker.name} hits ${defender.name} for ${f.dmg}.`);
  return true;
}

export function counterattack(attacker, defender) {
  if (!defender.alive || !attacker.alive) return;
  if (!canStrikeFrom(defender, attacker)) return;
  say(`${defender.name} counterattacks!`);
  strike(defender, attacker, { label: 'counter' });
}

export function healUnit(healer, target, amount) {
  const real = Math.min(amount, target.maxHp - target.hp);
  target.hp += real;
  G.floaters.push({ x: target.x, y: target.y, text: '+' + real, color: '#9df0bb', t: 0 });
  G.stats.heals += real;
  say(`${healer.name} mends ${target.name} (+${real} HP).`);
}

export function checkEnd() {
  if (foes().length === 0) { G.screen = 'victory'; return true; }
  if (heroes().length === 0) { G.screen = 'defeat'; return true; }
  return false;
}

export function beginPlayerPhase() {
  G.phase = 'player'; G.round++;
  for (const u of heroes()) { u.acted = false; u.moved = false; if (u.cd > 0) u.cd--; }
  G.banner = { text: 'ROUND ' + G.round, sub: 'Your move, sky-knights', until: G.time + 1.4 };
  say(`— Round ${G.round}: your move.`);
}
