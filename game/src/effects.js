// Feedback: projectiles, particle bursts, floating numbers, WebAudio bleeps.
import { G } from './state.js';
import { tileCenter } from './paint-board.js';

let audio = null;
export function bleep(freq, dur = 0.1, type = 'sine', gain = 0.05) {
  if (G.staged) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}

export function launchProjectile(from, to, kind) {
  const a = tileCenter(from.x, from.y), b = tileCenter(to.x, to.y);
  G.projectiles.push({ x0: a.x, y0: a.y - 34, x1: b.x, y1: b.y - 30, t: 0, kind });
}

export function burst(x, y, color) { G.bursts.push({ x, y, t: 0, color }); }

export function updateEffects(dt) {
  for (const f of G.floaters) f.t += dt;
  G.floaters = G.floaters.filter((f) => f.t < 1.25);
  for (const p of G.projectiles) p.t += dt * 2.6;
  G.projectiles = G.projectiles.filter((p) => p.t < 1);
  for (const b of G.bursts) b.t += dt;
  G.bursts = G.bursts.filter((b) => b.t < 0.7);
  for (const u of G.units) {
    u.px *= Math.pow(0.0018, dt); u.py *= Math.pow(0.0018, dt);
    if (Math.abs(u.px) < 0.4) u.px = 0;
    if (Math.abs(u.py) < 0.4) u.py = 0;
    u.flash = Math.max(0, u.flash - dt * 3);
  }
  G.shake = Math.max(0, G.shake - dt * 26);
}

export function drawEffects(ctx) {
  for (const p of G.projectiles) {
    const t = p.t;
    const x = p.x0 + (p.x1 - p.x0) * t;
    const y = p.y0 + (p.y1 - p.y0) * t - Math.sin(t * Math.PI) * 46;
    ctx.save();
    if (p.kind === 'arrow') {
      const ang = Math.atan2(p.y1 - p.y0, p.x1 - p.x0);
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(4, -3.4); ctx.lineTo(4, 3.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c0453a';
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-19, -4); ctx.lineTo(-17, 0); ctx.lineTo(-19, 4); ctx.closePath(); ctx.fill();
    } else {
      const colors = { ember: '#ff9a3c', hex: '#b07fe8', stone: '#cbbfa5', mend: '#9df0bb' };
      const c = colors[p.kind] || '#fff';
      const grad = ctx.createRadialGradient(x, y, 1, x, y, 13);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.4, c); grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const b of G.bursts) {
    const c = tileCenter(b.x, b.y);
    ctx.save();
    ctx.globalAlpha = 1 - b.t / 0.7;
    ctx.fillStyle = b.color;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + b.t * 2;
      const r = 8 + b.t * 52;
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(a) * r, c.y - 22 + Math.sin(a) * r * 0.55 - b.t * 26, 3.2 - b.t * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const f of G.floaters) {
    const c = tileCenter(f.x, f.y);
    const y = c.y - 62 - f.t * 34;
    ctx.save();
    ctx.globalAlpha = f.t < 0.15 ? f.t / 0.15 : 1 - Math.max(0, (f.t - 0.8) / 0.45);
    ctx.font = `800 ${f.big ? 30 : 23}px Georgia, serif`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,28,0.85)';
    ctx.strokeText(f.text, c.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, c.x, y);
    ctx.restore();
  }
}
