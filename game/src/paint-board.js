// Board painting: dusk sky, floating island, isometric tiles, terrain, overlays.
import { COLS, ROWS, TILE_W, TILE_H, ORIGIN_X, ORIGIN_Y, MAP, PALETTE } from './config.js';
import { G } from './state.js';
import { key } from './rules.js';

export function tileCenter(x, y) {
  return {
    x: ORIGIN_X + (x - y) * (TILE_W / 2),
    y: ORIGIN_Y + (x + y) * (TILE_H / 2),
  };
}

export function screenToTile(px, py) {
  const dx = (px - ORIGIN_X) / (TILE_W / 2);
  const dy = (py - ORIGIN_Y) / (TILE_H / 2);
  const x = Math.round((dx + dy) / 2);
  const y = Math.round((dy - dx) / 2);
  return { x, y };
}

function diamond(ctx, cx, cy, w = TILE_W, h = TILE_H) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

// Deterministic per-tile jitter so decoration never flickers.
function jitter(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return (h % 1000) / 1000;
}

export function drawSky(ctx, w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(0.78, PALETTE.skyLow);
  grad.addColorStop(1, '#8a4a3a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  // low sun + glow
  const sun = ctx.createRadialGradient(1020, 470, 8, 1020, 470, 260);
  sun.addColorStop(0, 'rgba(255,214,140,0.95)');
  sun.addColorStop(0.25, 'rgba(255,170,90,0.45)');
  sun.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = sun; ctx.fillRect(700, 180, 580, 540);
  ctx.fillStyle = '#ffe3ae';
  ctx.beginPath(); ctx.arc(1020, 470, 34, 0, Math.PI * 2); ctx.fill();
  // stars up top, drifting cloud bands
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = jitter(i, 3, 1) * w, sy = jitter(i, 7, 2) * 190;
    ctx.globalAlpha = 0.25 + jitter(i, 5, 3) * 0.6;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 6; i++) {
    const cy = 120 + i * 86, drift = ((G.time * (4 + i)) % 1400) - 100;
    ctx.fillStyle = `rgba(255,190,150,${0.10 + i * 0.015})`;
    for (let j = 0; j < 5; j++) {
      ctx.beginPath();
      ctx.ellipse(drift + j * 150 + jitter(i, j, 4) * 60, cy + jitter(j, i, 5) * 18, 130, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // far floating islets
  for (const [ix, iy, s] of [[130, 210, 1], [1150, 150, 0.8], [210, 520, 0.7], [1080, 600, 0.9]]) {
    ctx.fillStyle = 'rgba(58,42,78,0.85)';
    ctx.beginPath();
    ctx.moveTo(ix - 52 * s, iy); ctx.lineTo(ix + 52 * s, iy);
    ctx.lineTo(ix + 14 * s, iy + 44 * s); ctx.lineTo(ix - 10 * s, iy + 58 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(96,124,74,0.9)';
    ctx.beginPath(); ctx.ellipse(ix, iy, 52 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawIslandUnderside(ctx) {
  const left = tileCenter(0, ROWS - 1), right = tileCenter(COLS - 1, 0);
  const bottom = tileCenter(COLS - 1, ROWS - 1), top = tileCenter(0, 0);
  ctx.fillStyle = '#4a3550';
  ctx.beginPath();
  ctx.moveTo(left.x - TILE_W / 2, left.y);
  ctx.lineTo(bottom.x, bottom.y + TILE_H / 2);
  ctx.lineTo(right.x + TILE_W / 2, right.y);
  ctx.lineTo(bottom.x - 60, bottom.y + 150);
  ctx.lineTo(ORIGIN_X - 40, bottom.y + 196);
  ctx.lineTo(left.x + 90, bottom.y + 120);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,170,110,0.16)';
  ctx.beginPath();
  ctx.moveTo(bottom.x, bottom.y + TILE_H / 2);
  ctx.lineTo(right.x + TILE_W / 2, right.y);
  ctx.lineTo(bottom.x - 60, bottom.y + 150);
  ctx.closePath(); ctx.fill();
  void top;
}

const TOPS = { '.': '#7d9b4e', 's': '#c9b078', 'f': '#557f49', 'r': '#9a8f7d', 'c': '#8d8578', '~': '#3f7fbf', '=': '#a97c50' };
const SIDES = { '.': '#5d7439', 's': '#a38a54', 'f': '#3f6136', 'r': '#776d5c', 'c': '#6b6459', '~': '#2c5f96', '=': '#7d5a38' };

function drawTerrainDeco(ctx, code, cx, cy, x, y) {
  if (code === 'f') {
    for (let i = 0; i < 3; i++) {
      const px = cx - 22 + i * 20 + jitter(x, y, i) * 8;
      const py = cy + 4 - (i % 2) * 9;
      const s = 0.8 + jitter(y, x, i) * 0.45;
      ctx.fillStyle = '#5a4030'; ctx.fillRect(px - 2, py - 8 * s, 4, 9 * s);
      ctx.fillStyle = i % 2 ? '#2f5c34' : '#38693c';
      for (let tier = 0; tier < 3; tier++) {
        const tw = (26 - tier * 6) * s, ty = py - 8 * s - tier * 11 * s;
        ctx.beginPath();
        ctx.moveTo(px - tw / 2, ty); ctx.lineTo(px + tw / 2, ty); ctx.lineTo(px, ty - 15 * s);
        ctx.closePath(); ctx.fill();
      }
    }
  } else if (code === 'r') {
    ctx.fillStyle = '#b3a88f';
    ctx.fillRect(cx - 24, cy - 20, 9, 24); ctx.fillRect(cx + 12, cy - 14, 9, 18);
    ctx.fillStyle = '#8f8471';
    ctx.fillRect(cx - 27, cy - 25, 15, 6); ctx.fillRect(cx + 9, cy - 19, 15, 6);
    ctx.fillRect(cx - 8, cy + 2, 20, 6);
    ctx.strokeStyle = 'rgba(70,60,45,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 20, cy - 18); ctx.lineTo(cx - 17, cy - 4); ctx.stroke();
  } else if (code === 'c') {
    ctx.fillStyle = '#7a7264';
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy + 8); ctx.lineTo(cx - 12, cy - 22); ctx.lineTo(cx + 4, cy - 30);
    ctx.lineTo(cx + 24, cy - 8); ctx.lineTo(cx + 30, cy + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a927f';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 22); ctx.lineTo(cx + 4, cy - 30); ctx.lineTo(cx + 12, cy - 12);
    ctx.lineTo(cx - 2, cy - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('+RANGE', cx, cy + 20);
  } else if (code === '~') {
    ctx.strokeStyle = 'rgba(200,230,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const wy = cy - 7 + i * 13 + Math.sin(G.time * 2 + x + y + i) * 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 26, wy); ctx.quadraticCurveTo(cx - 8, wy - 5, cx + 8, wy);
      ctx.quadraticCurveTo(cx + 20, wy + 4, cx + 28, wy);
      ctx.stroke();
    }
  } else if (code === '=') {
    ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 40, cy - 16); ctx.lineTo(cx + 40, cy + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 40, cy + 2); ctx.lineTo(cx + 40, cy + 34); ctx.stroke();
    ctx.fillStyle = '#8a6238';
    for (let i = 0; i < 5; i++) {
      const px = cx - 30 + i * 15, py = cy - 4 + i * 7.5;
      ctx.save(); ctx.translate(px, py); ctx.rotate(0.46);
      ctx.fillRect(-7, -3, 14, 6); ctx.restore();
    }
  } else {
    // meadow / shore speckle
    ctx.fillStyle = code === 's' ? 'rgba(120,95,55,0.5)' : 'rgba(50,80,35,0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(cx - 26 + jitter(x, y, i + 9) * 52, cy - 8 + jitter(y, x, i + 4) * 16, 3, 2);
    }
    if (code === '.' && jitter(x, y, 21) > 0.72) {
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.arc(cx + 14, cy + 4, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e88ab0';
      ctx.beginPath(); ctx.arc(cx - 16, cy - 2, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawBoard(ctx) {
  drawIslandUnderside(ctx);
  for (let sum = 0; sum <= COLS + ROWS - 2; sum++) {
    for (let x = 0; x < COLS; x++) {
      const y = sum - x;
      if (y < 0 || y >= ROWS) continue;
      const code = MAP[y][x];
      const { x: cx, y: cy } = tileCenter(x, y);
      const lift = code === 'c' ? 12 : code === '~' ? -7 : 0;
      // side skirt
      ctx.fillStyle = SIDES[code];
      ctx.beginPath();
      ctx.moveTo(cx - TILE_W / 2, cy - lift); ctx.lineTo(cx, cy + TILE_H / 2 - lift);
      ctx.lineTo(cx + TILE_W / 2, cy - lift); ctx.lineTo(cx + TILE_W / 2, cy + 9 - lift);
      ctx.lineTo(cx, cy + TILE_H / 2 + 9 - lift); ctx.lineTo(cx - TILE_W / 2, cy + 9 - lift);
      ctx.closePath(); ctx.fill();
      // top face with checker shading
      diamond(ctx, cx, cy - lift);
      ctx.fillStyle = TOPS[code]; ctx.fill();
      if ((x + y) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill(); }
      ctx.strokeStyle = 'rgba(30,22,40,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
      drawTerrainDeco(ctx, code, cx, cy - lift, x, y);
    }
  }
  drawOverlays(ctx);
}

function overlayTile(ctx, x, y, fill, edge) {
  const { x: cx, y: cy } = tileCenter(x, y);
  const lift = MAP[y][x] === 'c' ? 12 : MAP[y][x] === '~' ? -7 : 0;
  diamond(ctx, cx, cy - lift, TILE_W - 5, TILE_H - 3);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1.8; ctx.stroke();
}

export function drawOverlays(ctx) {
  if (G.selected && G.phase === 'player') {
    for (const k of G.strikeTiles) {
      const [x, y] = k.split(',').map(Number);
      if (!G.moveTiles.has(k)) overlayTile(ctx, x, y, PALETTE.strikeFill, PALETTE.strikeEdge);
    }
    for (const k of G.moveTiles.keys()) {
      const [x, y] = k.split(',').map(Number);
      overlayTile(ctx, x, y, PALETTE.moveFill, PALETTE.moveEdge);
    }
    const s = G.selected;
    const { x: cx, y: cy } = tileCenter(s.x, s.y);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 30, 13, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const focus = G.hover || G.cursor;
  if (focus && focus.x >= 0 && focus.y >= 0 && focus.x < COLS && focus.y < ROWS && G.phase === 'player') {
    const { x: cx, y: cy } = tileCenter(focus.x, focus.y);
    diamond(ctx, cx, cy, TILE_W - 2, TILE_H - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
  }
  void key;
}
