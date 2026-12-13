// Interface painting: initiative strip, unit card, damage forecast, combat
// log, action buttons, phase banner, title and end screens.
import { PALETTE } from './config.js';
import { G, initiative, heroes, foes } from './state.js';
import { terrainAt } from './rules.js';

export const BUTTONS = {
  ability: { x: 1012, y: 452, w: 238, h: 42, label: 'Ability' },
  wait:    { x: 1012, y: 502, w: 114, h: 40, label: 'Wait' },
  endTurn: { x: 1136, y: 502, w: 114, h: 40, label: 'End Turn' },
  begin:   { x: 490, y: 520, w: 300, h: 56, label: 'Begin the Battle' },
  again:   { x: 490, y: 540, w: 300, h: 52, label: 'Play Again' },
};

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, s, x, y, font, color = PALETTE.ink, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
}

export function drawTopBar(ctx) {
  panel(ctx, 18, 14, 430, 54);
  text(ctx, 'EMBERFALL TACTICS', 36, 40, '800 24px Georgia, serif', PALETTE.gold);
  text(ctx, `Round ${G.round} · ${G.phase === 'player' ? 'Your phase' : 'Enemy phase'} · Heroes ${heroes().length} vs Goblins ${foes().length}`,
    36, 60, '600 14.5px Georgia, serif', PALETTE.dim);
  drawInitiative(ctx);
}

function drawInitiative(ctx) {
  const order = initiative();
  const w = order.length * 52 + 104;
  const x0 = 1280 - w - 18;
  panel(ctx, x0, 14, w, 54);
  text(ctx, 'TURN ORDER', x0 + 14, 36, '700 11px Georgia, serif', PALETTE.dim);
  text(ctx, 'by speed', x0 + 14, 53, 'italic 11.5px Georgia, serif', PALETTE.dim);
  order.forEach((u, i) => {
    const cx = x0 + 110 + i * 52, cy = 41;
    const active = (G.phase === 'player' && u.side === 'hero' && !u.acted) ||
                   (G.phase === 'enemy' && u.side === 'foe');
    ctx.fillStyle = u.side === 'hero' ? '#3f7fbf' : '#c0453a';
    ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = active ? PALETTE.gold : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = active ? 3 : 1.4; ctx.stroke();
    if (u.side === 'hero' && u.acted) { ctx.fillStyle = 'rgba(10,8,18,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill(); }
    text(ctx, u.name[0], cx, cy + 1, '800 16px Georgia, serif', '#fff', 'center');
    text(ctx, String(u.speed), cx, cy + 14, '700 10.5px Georgia, serif', '#ffe9b8', 'center');
    if (i < order.length - 1) text(ctx, '›', cx + 26, cy + 5, '700 16px Georgia, serif', PALETTE.dim, 'center');
  });
}

export function drawSidePanel(ctx) {
  panel(ctx, 996, 84, 266, 356);
  const u = G.selected || (G.hover && G.units.find((v) => v.alive && v.x === G.hover.x && v.y === G.hover.y));
  if (!u) {
    text(ctx, 'Sky-knights, to arms!', 1012, 116, '800 19px Georgia, serif', PALETTE.gold);
    const lines = [
      'Click a hero: blue = move range,',
      'red = strike range. Cross a rope',
      'bridge, use pinewood and ruins',
      'for cover, crags for +range.',
      '',
      'Abilities recharge over rounds.',
      'Foes counterattack in reach —',
      'check the forecast before you',
      'commit. Rout all six goblins!',
      '',
      'Keys: Tab next hero · arrows +',
      'Enter to command · E end turn',
    ];
    lines.forEach((l, i) => text(ctx, l, 1012, 146 + i * 21, '15px Georgia, serif', PALETTE.ink));
  } else {
    text(ctx, u.name, 1012, 116, '800 22px Georgia, serif', u.side === 'hero' ? '#a8cdf2' : '#f2b0a4');
    text(ctx, `${u.title} · ${u.side === 'hero' ? 'Sky-knight' : 'Ash goblin'}`, 1012, 138, 'italic 14.5px Georgia, serif', PALETTE.dim);
    // HP bar
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(1012, 148, 234, 13);
    const frac = u.hp / u.maxHp;
    ctx.fillStyle = frac > 0.55 ? '#6fce62' : frac > 0.28 ? '#f2c14e' : '#e05252';
    ctx.fillRect(1012, 148, 234 * frac, 13);
    text(ctx, `HP ${u.hp} / ${u.maxHp}`, 1129, 159, '700 12px Georgia, serif', '#14101f', 'center');
    const rows = [
      ['Attack', u.atk], ['Defence', u.def], ['Move', u.move],
      ['Range', u.range[0] === u.range[1] ? u.range[0] : `${u.range[0]}–${u.range[1]}`],
      ['Speed', u.speed],
      ['Ground', `${terrainAt(u.x, u.y).name}${terrainAt(u.x, u.y).cover ? ` (cover ${terrainAt(u.x, u.y).cover}%)` : ''}`],
    ];
    rows.forEach(([k, v], i) => {
      const y = 188 + i * 23;
      text(ctx, k, 1012, y, '600 15px Georgia, serif', PALETTE.dim);
      text(ctx, String(v), 1246, y, '700 15.5px Georgia, serif', PALETTE.ink, 'right');
    });
    if (!G.forecast) {
      text(ctx, `✦ ${u.ability.name}${u.cd > 0 ? `  (ready in ${u.cd})` : '  (ready!)'}`, 1012, 338, '800 16px Georgia, serif', PALETTE.gold);
      text(ctx, u.ability.desc, 1012, 362, 'italic 14px Georgia, serif', PALETTE.ink);
      if (u.side === 'hero' && G.phase === 'player') {
        text(ctx, u.acted ? 'Has acted this round.' : u.moved ? 'Moved — strike, ability, or Wait.' : 'Ready: click blue to move,',
          1012, 396, '600 13.5px Georgia, serif', PALETTE.dim);
        if (!u.acted && !u.moved) text(ctx, 'red foe to strike.', 1012, 416, '600 13.5px Georgia, serif', PALETTE.dim);
      }
    }
  }
  if (G.forecast) drawForecast(ctx);
  drawButtons(ctx);
  drawLog(ctx);
}

function drawForecast(ctx) {
  const f = G.forecast;
  ctx.fillStyle = 'rgba(184,134,46,0.16)';
  ctx.beginPath(); ctx.roundRect(1006, 322, 246, 108, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, '⚔ DAMAGE FORECAST', 1018, 344, '800 14px Georgia, serif', PALETTE.gold);
  text(ctx, `${f.attacker.name} → ${f.defender.name}`, 1018, 366, '700 16px Georgia, serif');
  text(ctx, `Damage ${f.dmg}${f.lethal ? '  — LETHAL!' : ''}   Hit ${f.hit}%`, 1018, 389, '700 16px Georgia, serif', f.lethal ? '#ff9a8a' : PALETTE.ink);
  text(ctx, f.cover ? `Cover ${f.cover}% (${terrainAt(f.defender.x, f.defender.y).name})` : 'No cover — clear shot',
    1018, 409, '13.5px Georgia, serif', PALETTE.dim);
  if (f.counter) text(ctx, `Counter: ${f.counter.dmg} dmg · ${f.counter.hit}% hit`, 1018, 426, '700 13.5px Georgia, serif', '#f2b0a4');
  else text(ctx, 'No counterattack in reach', 1018, 426, '13.5px Georgia, serif', '#9df0bb');
}

function button(ctx, b, label, enabled, primary = false) {
  ctx.fillStyle = !enabled ? 'rgba(70,62,88,0.75)' : primary ? '#b8862e' : '#3a3157';
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
  ctx.strokeStyle = enabled ? PALETTE.gold : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 6, '800 16.5px Georgia, serif',
    enabled ? '#fff7e0' : PALETTE.dim, 'center');
}

function drawButtons(ctx) {
  const u = G.selected;
  const canAct = G.phase === 'player' && u && u.side === 'hero' && !u.acted;
  const abilityLabel = u ? `✦ ${u.ability.name}${u.cd > 0 ? ` (${u.cd})` : ''}${G.abilityArmed ? ' — pick target!' : ''}` : '✦ Ability';
  button(ctx, BUTTONS.ability, abilityLabel, !!(canAct && u.cd === 0), G.abilityArmed);
  button(ctx, BUTTONS.wait, 'Wait', !!canAct);
  button(ctx, BUTTONS.endTurn, 'End Turn ▸', G.phase === 'player', true);
}

function drawLog(ctx) {
  panel(ctx, 18, 560, 560, 142);
  text(ctx, 'COMBAT LOG', 34, 586, '800 12.5px Georgia, serif', PALETTE.gold);
  const lines = G.log.slice(-5);
  lines.forEach((l, i) => {
    text(ctx, l, 34, 610 + i * 19, `${i === lines.length - 1 ? '700' : '400'} 14.5px Georgia, serif`,
      i === lines.length - 1 ? PALETTE.ink : PALETTE.dim);
  });
}

export function drawBanner(ctx) {
  if (!G.banner || G.time > G.banner.until) return;
  const remain = G.banner.until - G.time;
  ctx.save();
  ctx.globalAlpha = Math.min(1, remain / 0.35);
  ctx.fillStyle = 'rgba(18,12,30,0.72)';
  ctx.fillRect(0, 300, 1280, 104);
  ctx.fillStyle = PALETTE.gold; ctx.fillRect(0, 300, 1280, 3); ctx.fillRect(0, 401, 1280, 3);
  text(ctx, G.banner.text, 640, 352, '800 46px Georgia, serif', '#fff3d6', 'center');
  text(ctx, G.banner.sub, 640, 384, 'italic 19px Georgia, serif', PALETTE.dim, 'center');
  ctx.restore();
}

export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(16,10,28,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 92, 700, 500);
  text(ctx, 'EMBERFALL', 640, 190, '800 74px Georgia, serif', PALETTE.gold, 'center');
  text(ctx, 'T A C T I C S', 640, 238, '800 34px Georgia, serif', '#fff3d6', 'center');
  const lines = [
    'At dusk the ash goblins seized the far shore of the sky-river.',
    'Four sky-knights — knight, archer, mage and cleric — land',
    'on the west bank. Cross the rope bridges, fight from pinewood,',
    'ruins and high crags, and rout all six goblins.',
    '',
    'Blue tiles: move range · Red tiles: strike range',
    'Every blow is forecast first — damage, hit chance, cover,',
    'and the counterattack waiting for you. Abilities recharge.',
    'The goblins hunt your cleric and finish your wounded.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 292 + i * 26, '17.5px Georgia, serif', PALETTE.ink, 'center'));
  button(ctx, BUTTONS.begin, '⚔  Begin the Battle', true, true);
}

export function drawEnd(ctx, won) {
  ctx.fillStyle = 'rgba(16,10,28,0.6)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 110, 600, 500);
  text(ctx, won ? 'VICTORY!' : 'DEFEAT', 640, 196, '800 64px Georgia, serif', won ? PALETTE.gold : '#e88a7d', 'center');
  text(ctx, won ? 'The far shore is free. The embers settle.' : 'The sky-knights fall. The ash remains.',
    640, 234, 'italic 18px Georgia, serif', PALETTE.dim, 'center');
  const mvpUnit = G.units.slice().sort((a, b) => (G.mvp[b.id] || 0) - (G.mvp[a.id] || 0))[0];
  const rows = [
    ['Rounds fought', G.round],
    ['Goblins routed', `${G.stats.kos} / 6`],
    ['Damage dealt', G.stats.dealt],
    ['Damage taken', G.stats.taken],
    ['Healing done', G.stats.heals],
    ['Heroes standing', `${heroes().length} / 4`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 292 + i * 32;
    text(ctx, k, 430, y, '600 18px Georgia, serif', PALETTE.dim);
    text(ctx, String(v), 850, y, '800 19px Georgia, serif', PALETTE.ink, 'right');
  });
  if (mvpUnit && G.mvp[mvpUnit.id]) {
    text(ctx, `★ MVP: ${mvpUnit.name} the ${mvpUnit.title} — ${G.mvp[mvpUnit.id]} damage`,
      640, 502, '800 19px Georgia, serif', PALETTE.gold, 'center');
  }
  button(ctx, BUTTONS.again, '↻  Play Again', true, true);
}
