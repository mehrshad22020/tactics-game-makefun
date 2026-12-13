// Emberfall Tactics — entry point: input, player actions, render loop.
// Click a hero (blue = move, red = strike), read the forecast, commit.
// Abilities, counterattacks, cover and crags decide the bridge fight.
import { COLS, ROWS } from './config.js';
import { G, resetGame, unitAt, heroes, foes, say } from './state.js';
import { reachable, threatTiles, canStrikeFrom, forecast, strike, counterattack, healUnit, checkEnd, key } from './rules.js';
import { runEnemyPhase } from './ai.js';
import { drawSky, drawBoard, screenToTile } from './paint-board.js';
import { drawUnits } from './paint-units.js';
import { drawTopBar, drawSidePanel, drawBanner, drawTitle, drawEnd, BUTTONS } from './paint-ui.js';
import { updateEffects, drawEffects, launchProjectile, burst, bleep } from './effects.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function select(unit) {
  G.selected = unit;
  G.abilityArmed = false;
  G.forecast = null;
  if (!unit) { G.moveTiles = new Map(); G.strikeTiles = new Set(); return; }
  G.moveTiles = unit.moved || unit.acted ? new Map([[key(unit.x, unit.y), 0]]) : reachable(unit);
  G.strikeTiles = threatTiles(unit);
  bleep(520, 0.06, 'sine', 0.03);
}

function finishAction(unit) {
  unit.acted = true;
  G.abilityArmed = false;
  G.forecast = null;
  if (checkEnd()) return;
  const next = heroes().find((h) => !h.acted);
  select(next || null);
  if (!next) say('All heroes have acted — End Turn when ready.');
}

function doMove(unit, x, y) {
  unit.px = (unit.x - x) * 48; unit.py = (unit.y - y) * 24;
  unit.x = x; unit.y = y; unit.moved = true;
  G.moveTiles = new Map([[key(x, y), 0]]);
  G.strikeTiles = threatTiles(unit);
  bleep(392, 0.07, 'triangle', 0.04);
  say(`${unit.name} advances.`);
}

function doAttack(unit, target, ability = false) {
  const ranged = unit.range[1] > 1;
  if (ranged) launchProjectile(unit, target, unit.cls === 'mage' ? 'ember' : 'arrow');
  bleep(ranged ? 990 : 196, 0.1, 'square', 0.045);
  if (!ability) {
    strike(unit, target);
  } else {
    unit.cd = unit.ability.cd;
    say(`${unit.name} unleashes ${unit.ability.name}!`);
    if (unit.cls === 'knight') {
      strike(unit, target, { bonus: 5, label: 'slammed' });
      if (target.alive) { // push away if the tile beyond is free
        const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
        const nx = target.x + dx, ny = target.y + dy;
        if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !unitAt(nx, ny)) {
          target.px = (target.x - nx) * 48; target.py = (target.y - ny) * 24;
          target.x = nx; target.y = ny;
          say(`${target.name} is shoved back!`);
        }
      }
    } else if (unit.cls === 'archer') {
      strike(unit, target, { power: 0.7 });
      if (target.alive) { launchProjectile(unit, target, 'arrow'); strike(unit, target, { power: 0.7 }); }
    } else if (unit.cls === 'mage') {
      burst(target.x, target.y, '#ff9a3c');
      G.shake = 7;
      strike(unit, target);
      for (const f of foes()) {
        if (f !== target && Math.abs(f.x - target.x) + Math.abs(f.y - target.y) === 1) {
          strike(unit, f, { power: 0.6, label: 'nova splash' });
        }
      }
    } else if (unit.cls === 'cleric') {
      strike(unit, target, { bonus: 2 });
    }
  }
  counterattack(unit, target);
  finishAction(unit);
}

function doHeal(unit, target) {
  unit.cd = unit.ability.cd;
  launchProjectile(unit, target, 'mend');
  healUnit(unit, target, 12);
  bleep(784, 0.14, 'sine', 0.05);
  finishAction(unit);
}

function updateForecast(tile) {
  G.forecast = null;
  const u = G.selected;
  if (!u || G.phase !== 'player' || u.acted || !tile) return;
  const target = unitAt(tile.x, tile.y);
  if (target && target.side === 'foe' && canStrikeFrom(u, target)) {
    const opts = G.abilityArmed
      ? { bonus: u.cls === 'knight' ? 5 : u.cls === 'cleric' ? 2 : 0, power: u.cls === 'archer' ? 0.7 : 1 }
      : {};
    G.forecast = { ...forecast(u, target, opts), attacker: u, defender: target };
  }
}

function clickTile(tile) {
  if (G.phase !== 'player' || G.screen !== 'battle') return;
  const clicked = unitAt(tile.x, tile.y);
  const u = G.selected;
  if (u && !u.acted) {
    if (G.abilityArmed) {
      if (u.cls === 'cleric' && clicked && clicked.side === 'hero' &&
          Math.abs(clicked.x - u.x) + Math.abs(clicked.y - u.y) <= 2) return doHeal(u, clicked);
      if (clicked && clicked.side === 'foe' && canStrikeFrom(u, clicked)) return doAttack(u, clicked, true);
      G.abilityArmed = false; return;
    }
    if (clicked && clicked.side === 'foe' && canStrikeFrom(u, clicked)) return doAttack(u, clicked);
    if (!u.moved && G.moveTiles.has(key(tile.x, tile.y)) && !(tile.x === u.x && tile.y === u.y)) {
      return doMove(u, tile.x, tile.y);
    }
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted) select(clicked);
  else if (clicked && clicked.side === 'hero') { select(clicked); }
  else if (!clicked) select(null);
}

function inButton(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (1280 / r.width);
  const y = (e.clientY - r.top) * (720 / r.height);
  const tile = screenToTile(x, y);
  G.hover = (tile.x >= 0 && tile.y >= 0 && tile.x < COLS && tile.y < ROWS) ? tile : null;
  if (G.hover) G.cursor = { ...G.hover };
  updateForecast(G.hover);
});

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (1280 / r.width);
  const y = (e.clientY - r.top) * (720 / r.height);
  if (G.screen === 'title') { if (inButton(BUTTONS.begin, x, y)) { resetGame(7); select(heroes()[0]); bleep(523, 0.12, 'triangle'); } return; }
  if (G.screen === 'victory' || G.screen === 'defeat') {
    if (inButton(BUTTONS.again, x, y)) { resetGame(11); select(heroes()[0]); }
    return;
  }
  if (G.phase !== 'player') return;
  const u = G.selected;
  if (inButton(BUTTONS.endTurn, x, y)) { runEnemyPhase(); return; }
  if (u && !u.acted && inButton(BUTTONS.wait, x, y)) { say(`${u.name} holds position.`); finishAction(u); return; }
  if (u && !u.acted && u.cd === 0 && inButton(BUTTONS.ability, x, y)) {
    G.abilityArmed = !G.abilityArmed;
    say(G.abilityArmed ? `${u.ability.name}: pick a target.` : 'Ability held.');
    bleep(659, 0.08, 'sine');
    return;
  }
  const tile = screenToTile(x, y);
  if (tile.x >= 0 && tile.y >= 0 && tile.x < COLS && tile.y < ROWS) clickTile(tile);
});

window.addEventListener('keydown', (e) => {
  if (G.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { resetGame(7); select(heroes()[0]); return; }
  if ((G.screen === 'victory' || G.screen === 'defeat') && e.key === 'Enter') { resetGame(11); select(heroes()[0]); return; }
  if (G.screen !== 'battle' || G.phase !== 'player') return;
  const c = G.cursor;
  if (e.key === 'Tab') {
    e.preventDefault();
    const ready = heroes().filter((h) => !h.acted);
    if (ready.length) {
      const i = ready.indexOf(G.selected);
      select(ready[(i + 1) % ready.length]);
      G.cursor = { x: G.selected.x, y: G.selected.y };
    }
  } else if (e.key === 'ArrowLeft') c.x = Math.max(0, c.x - 1);
  else if (e.key === 'ArrowRight') c.x = Math.min(COLS - 1, c.x + 1);
  else if (e.key === 'ArrowUp') c.y = Math.max(0, c.y - 1);
  else if (e.key === 'ArrowDown') c.y = Math.min(ROWS - 1, c.y + 1);
  else if (e.key === 'Enter') clickTile({ ...c });
  else if (e.key === 'e' || e.key === 'E') runEnemyPhase();
  else if (e.key === 'q' || e.key === 'Q') {
    const u = G.selected;
    if (u && !u.acted && u.cd === 0) G.abilityArmed = !G.abilityArmed;
  } else if (e.key === 'Escape') { G.abilityArmed = false; select(null); }
  G.hover = { ...c };
  updateForecast(G.hover);
});

function render() {
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  drawSky(ctx, 1280, 720);
  drawBoard(ctx);
  drawUnits(ctx);
  drawEffects(ctx);
  ctx.restore();
  if (G.screen === 'battle' || G.screen === 'victory' || G.screen === 'defeat') {
    drawTopBar(ctx);
    drawSidePanel(ctx);
    drawBanner(ctx);
  }
  if (G.screen === 'title') drawTitle(ctx);
  if (G.screen === 'victory') drawEnd(ctx, true);
  if (G.screen === 'defeat') drawEnd(ctx, false);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  if (!G.staged) updateEffects(dt);
  render();
  requestAnimationFrame(frame);
}

// Boot: title screen over the live board, or a staged screenshot scene.
resetGame(7);
G.screen = 'title';
const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(params.get('shot'), select);
requestAnimationFrame(frame);
// Signal screenshot tooling once a few real frames have rendered.
let bootFrames = 0;
(function markReady() {
  if (++bootFrames >= 4) { window.__shotReady = true; return; }
  requestAnimationFrame(markReady);
})();
