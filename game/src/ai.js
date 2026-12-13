// Enemy AI: every goblin scores each reachable tile, seeks cover and crags,
// finishes wounded heroes, hunts the cleric and mage, and heals its own.
import { G, heroes, foes, say } from './state.js';
import { reachable, canStrikeFrom, forecast, terrainAt, key, strike, counterattack, healUnit, checkEnd, beginPlayerPhase } from './rules.js';
import { launchProjectile, bleep } from './effects.js';

function scoreTile(foe, tile, target) {
  let s = 0;
  const t = terrainAt(tile.x, tile.y);
  s += t.cover * 0.55;                       // hug cover
  if (t.rangeBonus && foe.range[1] > 1) s += 14; // crag for ranged
  const d = Math.abs(tile.x - target.x) + Math.abs(tile.y - target.y);
  s -= d * 2.2;                              // close the distance
  if (canStrikeFrom(foe, target, tile)) s += 60;
  return s;
}

function pickTarget(foe) {
  let best = null, bestScore = -Infinity;
  for (const h of heroes()) {
    let s = (h.maxHp - h.hp) * 1.6;                       // finish the wounded
    if (h.cls === 'cleric') s += 26;                      // kill the healer
    if (h.cls === 'mage') s += 16;
    s -= (Math.abs(foe.x - h.x) + Math.abs(foe.y - h.y)) * 3;
    if (s > bestScore) { bestScore = s; best = h; }
  }
  return best;
}

export function planFoe(foe) {
  // Shaman mends a badly hurt ally when it can.
  if (foe.cls === 'shaman' && foe.cd === 0) {
    const hurt = foes().filter((f) => f !== foe && f.hp <= f.maxHp * 0.55)
      .sort((a, b) => a.hp - b.hp)[0];
    if (hurt) {
      const tiles = reachable(foe);
      for (const k of tiles.keys()) {
        const [x, y] = k.split(',').map(Number);
        const d = Math.abs(x - hurt.x) + Math.abs(y - hurt.y);
        if (d >= 1 && d <= 2) return { foe, moveTo: { x, y }, heal: hurt };
      }
    }
  }
  const target = pickTarget(foe);
  if (!target) return { foe, moveTo: null };
  let bestTile = { x: foe.x, y: foe.y }, bestScore = -Infinity;
  for (const k of reachable(foe).keys()) {
    const [x, y] = k.split(',').map(Number);
    const s = scoreTile(foe, { x, y }, target);
    if (s > bestScore) { bestScore = s; bestTile = { x, y }; }
  }
  const useAbility = foe.cd === 0 && canStrikeFrom(foe, target, bestTile, foe.cls === 'slinger' ? 1 : 0);
  return { foe, moveTo: bestTile, target, useAbility };
}

function executePlan(plan) {
  const { foe } = plan;
  if (!foe.alive) return;
  if (plan.moveTo && (plan.moveTo.x !== foe.x || plan.moveTo.y !== foe.y)) {
    foe.px = (foe.x - plan.moveTo.x) * 48; foe.py = (foe.y - plan.moveTo.y) * 24;
    foe.x = plan.moveTo.x; foe.y = plan.moveTo.y;
  }
  if (plan.heal && plan.heal.alive) {
    foe.cd = foe.ability.cd;
    healUnit(foe, plan.heal, 10);
    bleep(660, 0.12, 'sine');
    return;
  }
  const target = plan.target;
  if (!target || !target.alive) return;
  const pad = plan.useAbility && foe.cls === 'slinger' ? 1 : 0;
  if (!canStrikeFrom(foe, target, foe, pad)) return;
  if (foe.range[1] > 1) launchProjectile(foe, target, foe.cls === 'hexer' ? 'hex' : 'stone');
  bleep(foe.range[1] > 1 ? 880 : 180, 0.1, 'square');
  if (plan.useAbility) {
    foe.cd = foe.ability.cd;
    say(`${foe.name} uses ${foe.ability.name}!`);
    if (foe.cls === 'skirm') { strike(foe, target, { power: 0.7 }); if (target.alive) strike(foe, target, { power: 0.7 }); }
    else if (foe.cls === 'hexer') strike(foe, target, { ignoreCover: true });
    else strike(foe, target, { bonus: foe.cls === 'slinger' ? 3 : 5 });
  } else {
    strike(foe, target);
  }
  counterattack(foe, target);
}

// Animated enemy phase: one goblin acts every ~0.85s.
export function runEnemyPhase() {
  G.phase = 'enemy';
  G.selected = null; G.forecast = null;
  G.banner = { text: 'ENEMY PHASE', sub: 'The ash goblins advance', until: G.time + 1.3 };
  say('— Enemy phase.');
  const order = foes().sort((a, b) => b.speed - a.speed);
  let i = 0;
  const step = () => {
    if (G.screen !== 'battle') return;
    if (checkEnd()) return;
    if (i >= order.length) { beginPlayerPhase(); return; }
    const foe = order[i++];
    if (foe.cd > 0) foe.cd--;
    executePlan(planFoe(foe));
    if (checkEnd()) return;
    if (!G.staged) setTimeout(step, 850);
  };
  if (!G.staged) setTimeout(step, 900);
  return { order, step }; // staged screenshots drive step() by hand
}
