// Staged screenshot scenes (?shot=battle|attack|enemy|victory&seed=1).
// Each stages a real mid-game state through the game's own rules and state,
// then freezes effect timers so the render is a true frame of play.
import { G, resetGame, say } from './state.js';
import { forecast } from './rules.js';
import { launchProjectile } from './effects.js';

function place(id, x, y, hp) {
  const u = G.units.find((v) => v.id === id);
  u.x = x; u.y = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}

function midBattle() {
  resetGame(7);
  G.round = 3;
  // Heroes across the bridges, engaged; goblins bloodied.
  place('h1', 5, 2, 27);            // knight past the north bridge
  place('h2', 3, 2, 24);            // archer covering from the west
  place('h3', 4, 5, 19);            // mage on the south bridge
  place('h4', 3, 4, 26);            // cleric behind
  place('e1', 6, 2, 21);            // brute facing the knight
  place('e2', 6, 5, 30);
  place('e3', 7, 3, 17);
  place('e4', 9, 1, 21);
  place('e5', 8, 6, 15);
  place('e6', 9, 4, 23);
  G.log = [
    '— Round 3: your move.',
    'Lyra hits Pip for 8.',
    'Ondine unleashes Cinder Nova!',
    'Muzz counterattacks!',
    'Ser Brann advances across the bridge.',
  ];
  G.stats = { dealt: 74, taken: 31, kos: 0, heals: 12 };
  G.mvp = { h1: 26, h3: 24, h2: 16, h4: 8 };
}

export function stageShot(name, select) {
  G.staged = true;
  if (name === 'battle') {
    midBattle();
    const knight = G.units.find((u) => u.id === 'h1');
    const brute = G.units.find((u) => u.id === 'e1');
    select(knight);
    G.hover = { x: brute.x, y: brute.y };
    G.cursor = { x: brute.x, y: brute.y };
    G.forecast = { ...forecast(knight, brute), attacker: knight, defender: brute };
    G.floaters.push({ x: 6, y: 5, text: '-9', color: '#ffd9d0', t: 0.35, big: false });
    G.floaters.push({ x: 4, y: 5, text: '-6', color: '#ffd9d0', t: 0.55, big: false });
  } else if (name === 'attack') {
    midBattle();
    const archer = place('h2', 9, 0, 24);      // archer seized the north crag
    const hexer = place('e4', 9, 2, 13);
    place('h1', 6, 3, 24);
    place('e1', 6, 2, 12);
    select(archer);
    G.hover = { x: hexer.x, y: hexer.y };
    G.cursor = { x: hexer.x, y: hexer.y };
    G.forecast = { ...forecast(archer, hexer), attacker: archer, defender: hexer };
    launchProjectile(archer, hexer, 'arrow');
    G.projectiles[0].t = 0.45;
    G.floaters.push({ x: 6, y: 2, text: '-11', color: '#ffd9d0', t: 0.3, big: false });
    say('Lyra takes the high crag — +range!');
  } else if (name === 'enemy') {
    midBattle();
    G.phase = 'enemy';
    place('e3', 5, 3, 17);            // skirmisher lunged at the knight
    const knight = G.units.find((u) => u.id === 'h1');
    knight.hp = 18;
    G.banner = { text: 'ENEMY PHASE', sub: 'The ash goblins advance', until: G.time + 99 };
    G.floaters.push({ x: 5, y: 2, text: '-9', color: '#ffd9d0', t: 0.3, big: false });
    G.floaters.push({ x: 4, y: 5, text: 'MISS', color: '#cfd6e4', t: 0.5, big: false });
    const hexer = G.units.find((u) => u.id === 'e4');
    const mage = G.units.find((u) => u.id === 'h3');
    launchProjectile(hexer, mage, 'hex');
    G.projectiles[0].t = 0.55;
    G.log.push('— Enemy phase.', 'Vex hits Ser Brann for 9.', 'Sister Ash misses Ondine (Rope bridge cover).');
    select(null);
  } else if (name === 'victory') {
    midBattle();
    G.round = 6;
    for (const f of G.units.filter((u) => u.side === 'foe')) { f.alive = false; f.hp = 0; }
    place('h1', 7, 3, 19); place('h2', 6, 2, 24); place('h3', 7, 5, 14); place('h4', 6, 4, 26);
    G.log = ['Ondine unleashes Cinder Nova!', 'Sister Ash falls — nova splash!', 'Ser Brann hits Old Cinder for 8.', 'Old Cinder falls!', 'The far shore is free.'];
    G.stats = { dealt: 163, taken: 58, kos: 6, heals: 24 };
    G.mvp = { h1: 58, h3: 47, h2: 38, h4: 20 };
    G.screen = 'victory';
    select(null);
  }
}
