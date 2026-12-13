// Unit painting: one readable silhouette per class, team colours, HP bars.
import { G } from './state.js';
import { tileCenter } from './paint-board.js';

const SKIN = { hero: '#f0c8a0', foe: '#9db36a' };

function body(ctx, x, y, w, h, color, trim) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2 + 3, y - h);
  ctx.quadraticCurveTo(x, y - h - 7, x + w / 2 - 3, y - h);
  ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = trim; ctx.fillRect(x - w / 2 + 2, y - 7, w - 4, 4);
}
function head(ctx, x, y, r, skin) {
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function eyes(ctx, x, y, foe) {
  ctx.fillStyle = foe ? '#ffd23c' : '#2b2118';
  ctx.fillRect(x - 4.6, y - 1.4, 2.8, 2.8);
  ctx.fillRect(x + 2, y - 1.4, 2.8, 2.8);
}

const PAINTERS = {
  knight(ctx, x, y, u) {
    body(ctx, x, y, 30, 34, '#5b7fa6', '#f2c14e');
    ctx.fillStyle = '#8fb4d8'; ctx.fillRect(x - 9, y - 34, 18, 10); // breastplate
    head(ctx, x, y - 44, 9.5, SKIN.hero); eyes(ctx, x, y - 44, false);
    ctx.fillStyle = '#d7e4f2'; // helm
    ctx.beginPath(); ctx.arc(x, y - 47, 10.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#c0453a'; // plume
    ctx.beginPath(); ctx.moveTo(x - 2, y - 57); ctx.quadraticCurveTo(x + 14, y - 60, x + 16, y - 46);
    ctx.quadraticCurveTo(x + 6, y - 50, x - 2, y - 50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f7fbf'; // shield
    ctx.beginPath(); ctx.moveTo(x - 24, y - 34); ctx.lineTo(x - 9, y - 34);
    ctx.lineTo(x - 10, y - 12); ctx.lineTo(x - 16.5, y - 5); ctx.lineTo(x - 23, y - 12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#e8eef6'; ctx.lineWidth = 3.4; // sword
    ctx.beginPath(); ctx.moveTo(x + 15, y - 26); ctx.lineTo(x + 27, y - 48); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 12, y - 21); ctx.lineTo(x + 17, y - 29); ctx.stroke();
    void u;
  },
  archer(ctx, x, y) {
    body(ctx, x, y, 24, 32, '#4e7a45', '#c9b078');
    head(ctx, x, y - 42, 9, SKIN.hero); eyes(ctx, x, y - 42, false);
    ctx.fillStyle = '#38693c'; // hood
    ctx.beginPath(); ctx.arc(x, y - 44, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 11, y - 44); ctx.lineTo(x, y - 58); ctx.lineTo(x + 11, y - 44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3; // bow
    ctx.beginPath(); ctx.arc(x + 17, y - 30, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1.2;
    const bx = x + 17 + Math.cos(1.25) * 17, by = y - 30 + Math.sin(1.25) * 17;
    const tx = x + 17 + Math.cos(-1.25) * 17, ty = y - 30 + Math.sin(-1.25) * 17;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2; // nocked arrow
    ctx.beginPath(); ctx.moveTo(x + 12, y - 30); ctx.lineTo(x + 36, y - 30); ctx.stroke();
    ctx.fillStyle = '#6e4f30'; ctx.fillRect(x - 16, y - 38, 6, 16); // quiver
  },
  mage(ctx, x, y) {
    body(ctx, x, y, 27, 36, '#6b3a8a', '#ff9a3c');
    head(ctx, x, y - 44, 9, SKIN.hero); eyes(ctx, x, y - 44, false);
    ctx.fillStyle = '#4a2766'; // pointed hat
    ctx.beginPath(); ctx.moveTo(x - 14, y - 50); ctx.lineTo(x + 14, y - 50);
    ctx.lineTo(x + 3, y - 76); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff9a3c'; ctx.fillRect(x - 14, y - 53, 28, 4);
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.4; // staff
    ctx.beginPath(); ctx.moveTo(x + 16, y - 2); ctx.lineTo(x + 20, y - 52); ctx.stroke();
    const glow = ctx.createRadialGradient(x + 20, y - 56, 1, x + 20, y - 56, 13);
    glow.addColorStop(0, '#fff3d6'); glow.addColorStop(0.45, '#ff9a3c'); glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + 20, y - 56, 13, 0, Math.PI * 2); ctx.fill();
  },
  cleric(ctx, x, y) {
    body(ctx, x, y, 26, 34, '#e8e0cc', '#f2c14e');
    head(ctx, x, y - 43, 9, SKIN.hero); eyes(ctx, x, y - 43, false);
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; // halo
    ctx.beginPath(); ctx.ellipse(x, y - 57, 10, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c9b078'; ctx.fillRect(x - 3, y - 30, 6, 16); // stole
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 3.4; // mace staff
    ctx.beginPath(); ctx.moveTo(x + 15, y - 2); ctx.lineTo(x + 17, y - 44); ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(x + 17, y - 49, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(x + 15, y - 51, 2.2, 0, Math.PI * 2); ctx.fill();
  },
  brute(ctx, x, y) {
    body(ctx, x, y, 40, 36, '#7a4a3a', '#3a2a22');
    ctx.fillStyle = '#8a5a44'; ctx.fillRect(x - 13, y - 36, 26, 12);
    head(ctx, x, y - 46, 11, SKIN.foe); eyes(ctx, x, y - 46, true);
    ctx.fillStyle = '#e8dcc0'; // tusks
    ctx.beginPath(); ctx.moveTo(x - 8, y - 38); ctx.lineTo(x - 5, y - 46); ctx.lineTo(x - 3, y - 38); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 3, y - 38); ctx.lineTo(x + 6, y - 46); ctx.lineTo(x + 9, y - 38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a4a52'; // horned cap
    ctx.beginPath(); ctx.arc(x, y - 50, 12, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(x - 11, y - 54); ctx.quadraticCurveTo(x - 20, y - 62, x - 19, y - 70); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 11, y - 54); ctx.quadraticCurveTo(x + 20, y - 62, x + 19, y - 70); ctx.stroke();
    ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 5; // club
    ctx.beginPath(); ctx.moveTo(x + 19, y - 18); ctx.lineTo(x + 30, y - 44); ctx.stroke();
    ctx.fillStyle = '#8a6238';
    ctx.beginPath(); ctx.arc(x + 31, y - 47, 7, 0, Math.PI * 2); ctx.fill();
  },
  skirm(ctx, x, y) {
    body(ctx, x, y, 23, 30, '#5c4a6e', '#b07fe8');
    head(ctx, x, y - 40, 8.6, SKIN.foe); eyes(ctx, x, y - 40, true);
    ctx.fillStyle = '#9db36a'; // long ears
    ctx.beginPath(); ctx.moveTo(x - 8, y - 44); ctx.lineTo(x - 19, y - 52); ctx.lineTo(x - 9, y - 37); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 8, y - 44); ctx.lineTo(x + 19, y - 52); ctx.lineTo(x + 9, y - 37); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2a4a'; ctx.fillRect(x - 9, y - 50, 18, 5); // headband
    ctx.strokeStyle = '#d7e4f2'; ctx.lineWidth = 2.8; // twin daggers
    ctx.beginPath(); ctx.moveTo(x - 13, y - 20); ctx.lineTo(x - 22, y - 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 13, y - 20); ctx.lineTo(x + 22, y - 34); ctx.stroke();
  },
  hexer(ctx, x, y) {
    body(ctx, x, y, 26, 35, '#3a2a4a', '#b07fe8');
    head(ctx, x, y - 43, 8.8, '#c8b8d8'); eyes(ctx, x, y - 43, true);
    ctx.fillStyle = '#2a1e38'; // tall hat
    ctx.beginPath(); ctx.moveTo(x - 13, y - 49); ctx.lineTo(x + 13, y - 49);
    ctx.lineTo(x + 8, y - 78); ctx.lineTo(x - 4, y - 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b07fe8'; ctx.fillRect(x - 13, y - 52, 26, 4);
    const glow = ctx.createRadialGradient(x + 18, y - 34, 1, x + 18, y - 34, 12);
    glow.addColorStop(0, '#f3e8ff'); glow.addColorStop(0.45, '#b07fe8'); glow.addColorStop(1, 'rgba(150,90,230,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + 18, y - 34, 12, 0, Math.PI * 2); ctx.fill();
  },
  slinger(ctx, x, y) {
    body(ctx, x, y, 23, 29, '#8a6a3a', '#c0453a');
    head(ctx, x, y - 38, 8.6, SKIN.foe); eyes(ctx, x, y - 38, true);
    ctx.fillStyle = '#9db36a';
    ctx.beginPath(); ctx.moveTo(x - 8, y - 42); ctx.lineTo(x - 18, y - 49); ctx.lineTo(x - 9, y - 35); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 8, y - 42); ctx.lineTo(x + 18, y - 49); ctx.lineTo(x + 9, y - 35); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 2.4; // sling whirling
    ctx.beginPath(); ctx.moveTo(x + 12, y - 30); ctx.lineTo(x + 26, y - 52); ctx.stroke();
    ctx.fillStyle = '#cbbfa5';
    ctx.beginPath(); ctx.arc(x + 27, y - 54, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e4f30'; ctx.fillRect(x - 15, y - 26, 8, 10); // stone pouch
  },
  shaman(ctx, x, y) {
    body(ctx, x, y, 27, 34, '#6e5638', '#9df0bb');
    head(ctx, x, y - 43, 9.2, SKIN.foe); eyes(ctx, x, y - 43, true);
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3.4; // antler headdress
    ctx.beginPath(); ctx.moveTo(x - 6, y - 50); ctx.quadraticCurveTo(x - 16, y - 62, x - 13, y - 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 6, y - 50); ctx.quadraticCurveTo(x + 16, y - 62, x + 13, y - 72); ctx.stroke();
    ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 3.4; // totem staff
    ctx.beginPath(); ctx.moveTo(x + 16, y - 2); ctx.lineTo(x + 18, y - 50); ctx.stroke();
    ctx.fillStyle = '#9df0bb';
    ctx.beginPath(); ctx.arc(x + 18, y - 55, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc0'; // bone necklace
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 7 + i * 4.6, y - 30 + Math.abs(i - 1.5) * 1.6, 2, 0, Math.PI * 2); ctx.fill(); }
  },
};

export function drawUnits(ctx) {
  const sorted = G.units.filter((u) => u.alive).sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const u of sorted) {
    const c = tileCenter(u.x, u.y);
    const lift = 0;
    const bob = Math.sin(G.time * 2.2 + u.bobSeed) * 1.8;
    const x = c.x + u.px, y = c.y + 10 - lift + u.py + bob;
    // team ring + shadow
    ctx.fillStyle = 'rgba(20,14,30,0.4)';
    ctx.beginPath(); ctx.ellipse(c.x + u.px, c.y + 12 + u.py, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? '#7db3e8' : '#e88a7d';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(c.x + u.px, c.y + 11 + u.py, 23, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    if (u.side === 'hero' && u.acted && G.phase === 'player') ctx.globalAlpha = 0.55;
    PAINTERS[u.cls](ctx, x, y, u);
    if (u.flash > 0) {
      ctx.globalAlpha = u.flash * 0.55;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(x, y - 32, 22, 34, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawHpBar(ctx, u, x, y);
  }
}

function drawHpBar(ctx, u, x, y) {
  const w = 42, h = 6.5, bx = x - w / 2, by = y - 88;
  ctx.fillStyle = 'rgba(18,12,26,0.82)';
  ctx.fillRect(bx - 1.5, by - 1.5, w + 3, h + 3);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.55 ? '#6fce62' : frac > 0.28 ? '#f2c14e' : '#e05252';
  ctx.fillRect(bx, by, w * frac, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(bx + (w / 4) * i, by); ctx.lineTo(bx + (w / 4) * i, by + h); ctx.stroke();
  }
  ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(18,12,26,0.9)';
  const label = `${u.hp}`;
  ctx.strokeText(label, x, by - 3);
  ctx.fillStyle = '#f3ead8'; ctx.fillText(label, x, by - 3);
  // class initial badge
  ctx.fillStyle = u.side === 'hero' ? '#3f7fbf' : '#c0453a';
  ctx.beginPath(); ctx.arc(bx - 8, by + 3, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '800 9.5px Georgia, serif';
  ctx.fillText(u.title.replace('Sky-', '').replace('Wind ', '').replace('Ember ', '').replace('Dawn ', '').replace('Ash ', '')[0], bx - 8, by + 6.5);
}
