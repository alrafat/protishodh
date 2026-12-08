import { tr } from '../i18n.js';
import { OUT, canvasTex, shade, rgba, ell, rr, poly, line, vgrad, hgrad, rng, text , FONT_BN } from './util.js';

// Buildings in 3/4 top-down view: roof seen from above, front wall facing the camera.
// Each painter returns light spots (for night) in canvas coordinates.

export const OV = 16;   // roof overhang
export const TOP = 70;  // extra room above the roof (tanks, domes, signs)
const NO_SIDE = new Set(['stall', 'busstop', 'stands', 'launch', 'kiln', 'shack', 'shed']);

export function plaster(ctx, x, y, w, h, col, seed) {
  const R = rng(seed);
  ctx.fillStyle = vgrad(ctx, y, y + h, [shade(col, 0.12), col, shade(col, -0.12)]);
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < w / 18; i++) {
    const sx = x + R() * w; const sy = y + R() * h;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 10 + R() * 18);
    g.addColorStop(0, rgba('#3b2f2a', 0.12)); g.addColorStop(1, rgba('#3b2f2a', 0));
    ctx.fillStyle = g; ctx.fillRect(sx - 30, sy - 30, 60, 60);
  }
  // rain streaks from the roof edge + grime at the bottom
  ctx.fillStyle = vgrad(ctx, y, y + 22, [rgba('#2a2220', 0.25), rgba('#2a2220', 0)]);
  ctx.fillRect(x, y, w, 22);
  ctx.fillStyle = vgrad(ctx, y + h - 18, y + h, [rgba('#2a2220', 0), rgba('#2a2220', 0.3)]);
  ctx.fillRect(x, y + h - 18, w, 18);
  ctx.strokeStyle = rgba('#2a2220', 0.25); ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    let cx = x + 10 + R() * (w - 20); let cy = y + 10 + R() * (h - 30);
    ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let k = 0; k < 4; k++) { cx += R() * 8 - 4; cy += 4 + R() * 5; ctx.lineTo(cx, cy); }
    ctx.stroke();
  }
}

export function bricks(ctx, x, y, w, h, seed, base = '#a0442c') {
  const R = rng(seed);
  ctx.fillStyle = '#c9b6a1'; ctx.fillRect(x, y, w, h);
  for (let row = 0, yy = y; yy < y + h; row++, yy += 8) {
    for (let xx = x - (row % 2) * 9; xx < x + w; xx += 18) {
      ctx.fillStyle = shade(base, (R() - 0.5) * 0.3);
      ctx.fillRect(Math.max(x, xx + 1), yy + 1, Math.min(16, x + w - xx - 1), 6);
    }
  }
  ctx.fillStyle = vgrad(ctx, y + h - 16, y + h, [rgba('#201a18', 0), rgba('#201a18', 0.35)]);
  ctx.fillRect(x, y + h - 16, w, 16);
}

export function tinRoof(ctx, x, y, w, h, col, seed) {
  const R = rng(seed);
  ctx.fillStyle = vgrad(ctx, y, y + h, [shade(col, 0.15), col, shade(col, -0.2)]);
  ctx.fillRect(x, y, w, h);
  for (let xx = x; xx < x + w; xx += 7) {
    ctx.fillStyle = rgba('#ffffff', 0.16); ctx.fillRect(xx, y, 2, h);
    ctx.fillStyle = rgba('#000000', 0.16); ctx.fillRect(xx + 4, y, 2, h);
  }
  for (let i = 0; i < w / 40; i++) {
    const rx = x + R() * w; const ry = y + R() * h;
    const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, 8 + R() * 14);
    g.addColorStop(0, 'rgba(150,70,20,0.45)'); g.addColorStop(1, 'rgba(150,70,20,0)');
    ctx.fillStyle = g; ctx.fillRect(rx - 25, ry - 25, 50, 50);
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = shade(col, -0.45); ctx.fillRect(x, y + h - 5, w, 5); // front edge thickness
}

export function flatRoof(ctx, x, y, w, h, col, seed) {
  const R = rng(seed);
  ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 12; i++) {
    const sx = x + R() * w; const sy = y + R() * h;
    ell(ctx, sx, sy, 6 + R() * 16, 3 + R() * 7, rgba('#2b2b2b', 0.08), null);
  }
  ctx.lineWidth = 7; ctx.strokeStyle = shade(col, 0.18); ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = shade(col, -0.35); ctx.fillRect(x, y + h - 6, w, 6);
}

export function waterTank(ctx, x, y) {
  // the black plastic water tank seen on every Bangladeshi rooftop
  rr(ctx, x - 4, y + 26, 44, 8, 2, '#8a8a8a');
  rr(ctx, x, y + 4, 36, 28, 6, hgrad(ctx, x, x + 36, ['#4a4a52', '#1f1f25', '#111']));
  ell(ctx, x + 18, y + 5, 18, 5, '#2c2c33');
  for (let i = 1; i < 3; i++) line(ctx, x + 1, y + 6 + i * 8, x + 35, y + 6 + i * 8, 'rgba(255,255,255,0.12)', 1.5);
  ell(ctx, x + 18, y + 3, 5, 2, '#444', OUT, 1.2);
}

export function windowGrill(ctx, x, y, w, h, frame = '#5d4037', lights, lit = true) {
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 2, frame);
  ctx.fillStyle = vgrad(ctx, y, y + h, ['#2c3e50', '#1a2633']); ctx.fillRect(x, y, w, h);
  line(ctx, x + 3, y + h - 4, x + w * 0.6, y + 3, 'rgba(255,255,255,0.18)', 3);
  ctx.strokeStyle = '#d7ccc8'; ctx.lineWidth = 1.4;
  for (let xx = x + 5; xx < x + w; xx += 6) { ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx, y + h); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 4, 0, Math.PI * 2); ctx.stroke();
  rr(ctx, x - 5, y + h + 2, w + 10, 4, 1, shade(frame, 0.2));
  if (lit && lights) lights.push({ x: x + w / 2, y: y + h / 2, r: 70, win: true, w, h, wx: x, wy: y });
}

export function door(ctx, x, y, w, h, col = '#6d4c41') {
  rr(ctx, x - 3, y - 3, w + 6, h + 3, 2, shade(col, -0.3));
  ctx.fillStyle = hgrad(ctx, x, x + w, [shade(col, 0.15), col]); ctx.fillRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h, OUT, 1.5);
  rr(ctx, x + 5, y + 6, w / 2 - 9, h / 2 - 8, 2, null, rgba('#000', 0.35), 1.5);
  rr(ctx, x + w / 2 + 4, y + 6, w / 2 - 9, h / 2 - 8, 2, null, rgba('#000', 0.35), 1.5);
  ell(ctx, x + w / 2 - 4, y + h / 2 + 4, 1.8, 1.8, '#ffd54f', null);
}

export function shutter(ctx, x, y, w, h, openFrac, inside) {
  ctx.fillStyle = '#1a1512'; ctx.fillRect(x, y, w, h);
  if (inside) inside(x, y, w, h);
  const sh = h * (1 - openFrac);
  ctx.fillStyle = vgrad(ctx, y, y + sh, ['#9aa3ad', '#6f7882']);
  ctx.fillRect(x, y, w, Math.max(10, sh));
  for (let yy = y + 3; yy < y + Math.max(10, sh); yy += 5) line(ctx, x, yy, x + w, yy, 'rgba(0,0,0,0.25)', 1);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
}

export function sign(ctx, cx, cy, w, h, bg, fg, str, size, accent) {
  if (!str) return;
  ctx.font = `700 ${size}px ${FONT_BN}`;
  const tw = ctx.measureText(str).width + 26;
  if (tw > w) { if (tw > w * 1.5) size = Math.max(11, Math.floor(size * (w * 1.5) / tw)); w = Math.min(tw, w * 1.5); }
  rr(ctx, cx - w / 2 + 3, cy - h / 2 + 4, w, h, 5, 'rgba(0,0,0,0.3)', null);
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 5, vgrad(ctx, cy - h / 2, cy + h / 2, [shade(bg, 0.15), bg, shade(bg, -0.15)]), OUT, 2.5);
  if (accent) { ctx.fillStyle = accent; ctx.fillRect(cx - w / 2 + 4, cy + h / 2 - 7, w - 8, 3); }
  text(ctx, str, cx, cy + 1, size, fg, { stroke: shade(bg, -0.55), strokeW: 3 });
}

export function awning(ctx, x, y, w, c1, c2) {
  const n = Math.max(4, Math.round(w / 22));
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = vgrad(ctx, y, y + 20, [shade(i % 2 ? c1 : c2, 0.15), shade(i % 2 ? c1 : c2, -0.15)]);
    ctx.beginPath();
    ctx.moveTo(x + i * sw, y); ctx.lineTo(x + (i + 1) * sw, y);
    ctx.lineTo(x + (i + 1) * sw, y + 18); ctx.quadraticCurveTo(x + (i + 0.5) * sw, y + 27, x + i * sw, y + 18);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < n; i++) { ctx.moveTo(x + i * sw, y + 18); ctx.quadraticCurveTo(x + (i + 0.5) * sw, y + 27, x + (i + 1) * sw, y + 18); }
  ctx.stroke();
}

export function bulb(ctx, x, y, lights) {
  line(ctx, x, y - 10, x, y - 2, '#222', 1.5);
  ell(ctx, x, y + 2, 4, 5, '#fff6c2', OUT, 1.2);
  lights.push({ x, y: y + 2, r: 110, warm: true });
}

// --------------------------------------------------------------- per-style painters
export const PAINT = {
  stall(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    tinRoof(ctx, wx - 8, roofY, w + 16, roofH, b.roof, b.id);
    // back wall + interior
    plaster(ctx, wx, wy, w, wallH, b.wall, b.id + 'w');
    ctx.fillStyle = vgrad(ctx, wy + 14, wy + wallH - 22, ['#2a1f19', '#4a372b']);
    ctx.fillRect(wx + 8, wy + 14, w - 16, wallH - 34);
    // shelves
    for (let s = 0; s < 2; s++) rr(ctx, wx + 10, wy + 30 + s * 18, w - 20, 4, 1, '#8d6e63', null);
    if (b.kind === 'tea') {
      const R = rng('jars');
      for (let i = 0; i < (w - 30) / 16; i++) {
        rr(ctx, wx + 14 + i * 16, wy + 16, 11, 14, 3, rgba('#e3f2fd', 0.6), OUT, 1.2);
        ell(ctx, wx + 19.5 + i * 16, wy + 25, 4, 3, ['#d7a05a', '#ef6c00', '#fdd835', '#8d6e63'][Math.floor(R() * 4)], null);
      }
      // hanging banana bunch + chips strip
      for (let k = 0; k < 4; k++) rr(ctx, wx + w - 40 + k * 4, wy + 6 + k, 5, 18, 2.5, '#ffe135', OUT, 1);
      for (let k = 0; k < 5; k++) rr(ctx, wx + 20 + k * 10, wy + 4, 8, 12, 1, ['#e53935', '#1e88e5', '#43a047'][k % 3], OUT, 1);
    }
    if (b.kind === 'mobile') {
      for (let k = 0; k < 4; k++) rr(ctx, wx + 16 + k * 24, wy + 18, 16, 26, 3, '#263238', '#90a4ae', 2);
    }
    if (b.kind === 'pharmacy') {
      for (let k = 0; k < 10; k++) rr(ctx, wx + 14 + (k % 5) * 30, wy + 18 + Math.floor(k / 5) * 18, 22, 10, 2, ['#fff', '#b3e5fc', '#c8e6c9'][k % 3], OUT, 1);
    }
    if (b.closed) shutter(ctx, wx + 6, wy + 8, w - 12, wallH - 12, 0, null);
    awning(ctx, wx - 4, wy - 2, w + 8, b.awning || '#d32f2f', '#fafafa');
    if (b.closed) { text(ctx, b.closedText || '', wx + w / 2, wy + wallH / 2, 20, '#c62828', { stroke: '#fff', strokeW: 4 }); return; }
    // counter
    rr(ctx, wx - 2, wy + wallH - 26, w + 4, 26, 3, hgrad(ctx, wx, wx + w, ['#a1887f', '#795548', '#5d4037']));
    line(ctx, wx, wy + wallH - 20, wx + w, wy + wallH - 20, 'rgba(255,255,255,0.15)', 2);
    if (b.sign) sign(ctx, wx + w / 2, roofY + 4, w - 10, 30, b.signBg || '#1565c0', '#fff', b.sign, 17, '#ffd54f');
    bulb(ctx, wx + w / 2, wy + 22, L.lights);
  },

  aratt(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    tinRoof(ctx, wx - 10, roofY, w + 20, roofH, b.roof, b.id);
    bricks(ctx, wx, wy, w, wallH, b.id);
    const n = 3; const gap = 14; const sw = (w - gap * (n + 1)) / n;
    for (let i = 0; i < n; i++) {
      const x = wx + gap + i * (sw + gap);
      shutter(ctx, x, wy + 24, sw, wallH - 24, 0.75, (sx, sy, swid, sh) => {
        ctx.fillStyle = vgrad(ctx, sy, sy + sh, ['#24190f', '#4a3523']); ctx.fillRect(sx, sy, swid, sh);
        for (let k = 0; k < 6; k++) rr(ctx, sx + 4 + (k % 3) * (swid / 3), sy + sh - 22 - Math.floor(k / 3) * 16, swid / 3 - 4, 18, 7, '#d9c294', OUT, 1.2);
        L.lights.push({ x: sx + swid / 2, y: sy + sh / 2, r: 90, warm: true });
      });
    }
    sign(ctx, wx + w / 2, wy + 12, w - 40, 30, '#2e7d32', '#fff', b.sign, 18, '#ffd54f');
  },

  tinhouse(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    // gable roof: ridge in the middle
    tinRoof(ctx, wx - 10, roofY, w + 20, roofH, b.roof, b.id);
    line(ctx, wx - 10, roofY + roofH * 0.45, wx + w + 10, roofY + roofH * 0.45, shade(b.roof, -0.5), 3);
    ctx.fillStyle = vgrad(ctx, wy, wy + wallH, [shade(b.wall, 0.1), shade(b.wall, -0.15)]);
    ctx.fillRect(wx, wy, w, wallH);
    for (let x = wx + 6; x < wx + w; x += 9) line(ctx, x, wy, x, wy + wallH, rgba('#3e2723', 0.25), 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, w, wallH);
    door(ctx, wx + w / 2 - 16, wy + wallH - 50, 32, 50, '#5d4037');
    windowGrill(ctx, wx + 16, wy + 16, 28, 22, '#4e342e', L.lights);
    windowGrill(ctx, wx + w - 44, wy + 16, 28, 22, '#4e342e', L.lights);
    rr(ctx, wx - 4, wy + wallH - 6, w + 8, 8, 2, '#a1887f'); // plinth
  },

  cityhouse(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    flatRoof(ctx, wx - 6, roofY, w + 12, roofH, '#b8b4ad', b.id);
    waterTank(ctx, wx + w - 58, roofY - 22);
    // clothes line on the roof
    line(ctx, wx + 14, roofY + 18, wx + w * 0.55, roofY + 14, '#555', 1.2);
    ['#e53935', '#1e88e5', '#fdd835'].forEach((c, i) => rr(ctx, wx + 22 + i * 18, roofY + 16, 12, 14, 2, c, OUT, 1));
    plaster(ctx, wx, wy, w, wallH, b.wall, b.id + 'p');
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    const floors = b.floors || 2; const fh = wallH / floors;
    for (let f = 0; f < floors; f++) {
      const fy = wy + f * fh;
      if (f > 0) { ctx.fillStyle = shade(b.wall, -0.2); ctx.fillRect(wx, fy - 3, w, 5); }
      const isGround = f === floors - 1;
      const nWin = Math.max(2, Math.floor(w / 70));
      for (let i = 0; i < nWin; i++) {
        const x = wx + 18 + i * ((w - 36) / nWin) + ((w - 36) / nWin - 30) / 2;
        if (isGround && i === Math.floor(nWin / 2)) { door(ctx, x - 2, fy + fh - 54, 34, 54); continue; }
        windowGrill(ctx, x, fy + 16, 30, 30, shade(b.wall, -0.4), L.lights, (i + f) % 3 !== 1);
      }
      if (!isGround && b.balcony) {
        rr(ctx, wx + 10, fy + fh - 16, w * 0.45, 12, 2, shade(b.wall, -0.15));
        for (let x = wx + 14; x < wx + 10 + w * 0.45; x += 7) line(ctx, x, fy + fh - 30, x, fy + fh - 16, '#555', 1.5);
        line(ctx, wx + 10, fy + fh - 30, wx + 10 + w * 0.45, fy + fh - 30, '#555', 2);
        ell(ctx, wx + 30, fy + fh - 34, 7, 6, '#43a047', OUT, 1.2); // pot plant
      }
    }
    rr(ctx, wx + w - 36, wy + 20, 22, 14, 2, '#eceff1', OUT, 1.5); // AC unit
    line(ctx, wx + w - 33, wy + 27, wx + w - 17, wy + 27, '#90a4ae', 1.5);
  },

  office(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    flatRoof(ctx, wx - 6, roofY, w + 12, roofH, '#9ea7ad', b.id);
    rr(ctx, wx + 20, roofY + 14, 30, 18, 2, '#cfd8dc'); rr(ctx, wx + 60, roofY + 14, 30, 18, 2, '#cfd8dc');
    line(ctx, wx + w - 40, roofY + 30, wx + w - 40, roofY - 40, '#555', 2);
    ell(ctx, wx + w - 40, roofY - 42, 3, 3, '#e53935', null);
    ctx.fillStyle = vgrad(ctx, wy, wy + wallH, ['#e3edf5', '#b9c8d6']); ctx.fillRect(wx, wy, w, wallH);
    const floors = b.floors || 4; const fh = (wallH - 40) / floors;
    const R = rng(b.id);
    for (let f = 0; f < floors; f++) {
      const fy = wy + 10 + f * fh;
      ctx.fillStyle = vgrad(ctx, fy, fy + fh - 12, ['#5fa8d3', '#2a6f97', '#1b4965']);
      ctx.fillRect(wx + 10, fy, w - 20, fh - 12);
      for (let x = wx + 10; x < wx + w - 10; x += 34) line(ctx, x, fy, x, fy + fh - 12, '#dfe7ee', 3);
      line(ctx, wx + 20, fy + fh - 16, wx + 70, fy + 2, 'rgba(255,255,255,0.35)', 6);
      for (let x = wx + 14; x < wx + w - 30; x += 34) if (R() > 0.45) L.lights.push({ x: x + 15, y: fy + fh / 2, r: 60, win: true, w: 28, h: fh - 14, wx: x + 2, wy: fy + 1 });
    }
    rr(ctx, wx + w / 2 - 40, wy + wallH - 46, 80, 46, 2, vgrad(ctx, wy + wallH - 46, wy + wallH, ['#8ecae6', '#219ebc']));
    line(ctx, wx + w / 2, wy + wallH - 46, wx + w / 2, wy + wallH, OUT, 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    sign(ctx, wx + w / 2, wy + wallH - 62, 160, 26, '#263238', '#fff', b.sign, 16);
  },

  police(ctx, b, L) {
    PAINT.cityhouse(ctx, { ...b, balcony: false }, L);
    const { wx, wy, w } = L;
    rr(ctx, wx, wy - 2, w, 12, 0, '#1d3f8a', OUT, 2);
    sign(ctx, wx + w / 2, wy + 22, 140, 32, '#0d47a1', '#fff', b.sign, 20, '#e53935');
    ell(ctx, wx + w - 24, wy + 22, 9, 9, '#e53935', OUT, 1.5);
    L.lights.push({ x: wx + w - 24, y: wy + 22, r: 70, color: 0xff3b3b });
  },

  mosque(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    flatRoof(ctx, wx - 6, roofY, w + 12, roofH, '#e8e2d4', b.id);
    // dome + minaret
    const dx = wx + w / 2;
    ctx.beginPath(); ctx.moveTo(dx - 46, roofY + roofH - 8); ctx.quadraticCurveTo(dx - 50, roofY - 40, dx, roofY - 58);
    ctx.quadraticCurveTo(dx + 50, roofY - 40, dx + 46, roofY + roofH - 8); ctx.closePath();
    ctx.fillStyle = hgrad(ctx, dx - 46, dx + 46, ['#66bb6a', '#2e7d32', '#1b5e20']); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    line(ctx, dx, roofY - 58, dx, roofY - 74, '#c9a227', 3);
    ell(ctx, dx, roofY - 77, 4, 4, '#ffd54f', OUT, 1.2);
    rr(ctx, wx + w - 30, roofY - 60, 18, roofH + 60, 3, hgrad(ctx, wx + w - 30, wx + w - 12, ['#ffffff', '#d7d2c4']));
    ell(ctx, wx + w - 21, roofY - 62, 11, 8, '#2e7d32');
    ctx.fillStyle = vgrad(ctx, wy, wy + wallH, ['#fbf8f0', '#e2dccb']); ctx.fillRect(wx, wy, w, wallH);
    for (let i = 0; i < 4; i++) {
      const ax = wx + 20 + i * ((w - 40) / 4);
      const aw = (w - 40) / 4 - 14;
      ctx.beginPath(); ctx.moveTo(ax, wy + wallH); ctx.lineTo(ax, wy + 34);
      ctx.quadraticCurveTo(ax + aw / 2, wy + 6, ax + aw, wy + 34); ctx.lineTo(ax + aw, wy + wallH); ctx.closePath();
      ctx.fillStyle = vgrad(ctx, wy, wy + wallH, ['#5d8a6b', '#2e4d3a']); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
      L.lights.push({ x: ax + aw / 2, y: wy + wallH / 2, r: 70, warm: true });
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
  },

  shed(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    ctx.fillStyle = vgrad(ctx, roofY, roofY + roofH, ['#e6c26e', '#b88a3a']);
    ctx.fillRect(wx - 12, roofY, w + 24, roofH);
    const R = rng(b.id);
    ctx.strokeStyle = 'rgba(110,70,20,0.55)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < w * 0.8; i++) { const x = wx - 10 + R() * (w + 20); const y = roofY + R() * roofH; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y + 8); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx - 12, roofY, w + 24, roofH);
    ctx.fillStyle = vgrad(ctx, wy, wy + wallH, ['#a1887f', '#6d4c41']); ctx.fillRect(wx, wy, w, wallH);
    for (let x = wx + 5; x < wx + w; x += 8) line(ctx, x, wy, x, wy + wallH, 'rgba(40,20,10,0.35)', 2);
    ctx.fillStyle = '#20150f'; ctx.fillRect(wx + w / 2 - 22, wy + 18, 44, wallH - 18);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, w, wallH);
  },

  garage(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    tinRoof(ctx, wx - 10, roofY, w + 20, roofH, '#546e7a', b.id);
    bricks(ctx, wx, wy, w, wallH, b.id, '#8d6e63');
    // big open bay with a bike and tyres inside
    const bx = wx + 20; const bw = w * 0.62; const by = wy + 26;
    ctx.fillStyle = vgrad(ctx, by, wy + wallH, ['#1e1a17', '#3a312a']); ctx.fillRect(bx, by, bw, wallH - 26);
    for (let i = 0; i < 3; i++) { ell(ctx, bx + 24 + i * 26, wy + wallH - 16, 13, 13, '#222', OUT, 2); ell(ctx, bx + 24 + i * 26, wy + wallH - 16, 6, 6, '#555', null); }
    rr(ctx, bx + bw - 90, wy + wallH - 44, 70, 10, 3, '#c62828'); // bike tank
    ell(ctx, bx + bw - 86, wy + wallH - 22, 14, 14, '#222', OUT, 2); ell(ctx, bx + bw - 26, wy + wallH - 22, 14, 14, '#222', OUT, 2);
    rr(ctx, bx + 4, by + 6, bw - 8, 6, 2, '#ffb300');
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, wallH - 26);
    // office door + oil drums
    door(ctx, wx + w - 70, wy + wallH - 56, 38, 56, '#37474f');
    rr(ctx, wx + w - 26, wy + wallH - 32, 18, 32, 4, '#1565c0'); rr(ctx, wx + w - 26, wy + wallH - 26, 18, 4, 0, '#0d47a1', null);
    sign(ctx, wx + w / 2, wy + 12, w - 60, 28, '#ffb300', '#1a1a1a', b.sign, 17, '#c62828');
    L.lights.push({ x: bx + bw / 2, y: by + 30, r: 110, warm: true });
  },

  godown(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    // curved corrugated roof
    ctx.fillStyle = vgrad(ctx, roofY, roofY + roofH, ['#9aa3ad', '#5f6870']);
    ctx.beginPath(); ctx.moveTo(wx - 10, roofY + roofH); ctx.quadraticCurveTo(wx + w / 2, roofY - roofH * 0.5, wx + w + 10, roofY + roofH); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    for (let x = wx; x < wx + w; x += 12) line(ctx, x, roofY + roofH, x + (x - wx - w / 2) * 0.1, roofY + roofH * 0.25, 'rgba(0,0,0,0.18)', 2);
    ctx.fillStyle = vgrad(ctx, wy, wy + wallH, ['#b0a48f', '#7d7262']); ctx.fillRect(wx, wy, w, wallH);
    const R = rng(b.id);
    for (let i = 0; i < 18; i++) { ctx.fillStyle = rgba('#3e2723', 0.12 + R() * 0.15); ctx.fillRect(wx + R() * w, wy + R() * wallH, 10 + R() * 30, 3 + R() * 8); }
    shutter(ctx, wx + w / 2 - 60, wy + 30, 120, wallH - 30, 0.15, (sx, sy, sw2, sh) => { ctx.fillStyle = '#120d0a'; ctx.fillRect(sx, sy, sw2, sh); });
    windowGrill(ctx, wx + 18, wy + 22, 34, 20, '#4e342e', L.lights, false);
    windowGrill(ctx, wx + w - 52, wy + 22, 34, 20, '#4e342e', L.lights, false);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    // red paint mark (the gang's sign) - only on the gang's own godowns
    if (!b.gen) { ctx.strokeStyle = '#c62828'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx + 24, wy + wallH - 30); ctx.lineTo(wx + 44, wy + wallH - 60); ctx.lineTo(wx + 60, wy + wallH - 28); ctx.stroke(); }
    if (b.sign) sign(ctx, wx + w / 2, wy + 12, 120, 26, '#3e2723', '#ffcc80', b.sign, 16);
  },

  busstop(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    [wx + 8, wx + w - 14].forEach((x) => rr(ctx, x, roofY + roofH - 4, 6, wallH + 4, 2, '#607d8b'));
    tinRoof(ctx, wx - 6, roofY, w + 12, roofH, '#1e88e5', b.id);
    rr(ctx, wx + 16, wy + wallH - 26, w - 32, 10, 3, '#8d6e63');
    rr(ctx, wx + 20, wy + wallH - 16, 6, 16, 2, '#5d4037'); rr(ctx, wx + w - 26, wy + wallH - 16, 6, 16, 2, '#5d4037');
    sign(ctx, wx + w / 2, roofY - 4, 140, 28, '#ffd54f', '#1a237e', b.sign, 16);
  },
};

// Paint one building texture; returns placement info.
export function paintBuilding(scene, b0) {
  const b = { ...b0, sign: b0.sign ? tr(b0.sign) : b0.sign, closedText: b0.closed ? tr(b0.closedText) : '' };
  const W = b.w + OV * 2;
  const H = TOP + b.roofH + b.wallH + 14;
  const L = { wx: OV, roofY: TOP, roofH: b.roofH, wy: TOP + b.roofH, wallH: b.wallH, w: b.w, lights: [] };
  const key = `bld_${b.id}`;
  canvasTex(scene, key, W, H, (ctx) => {
    // ground contact shadow
    const g = ctx.createLinearGradient(0, H - 14, 0, H);
    g.addColorStop(0, 'rgba(10,8,20,0.45)'); g.addColorStop(1, 'rgba(10,8,20,0)');
    ctx.fillStyle = g; ctx.fillRect(OV - 6, H - 14, b.w + 18, 14);
    // 2.5D: the building's right-hand side wall, seen at a slant (drawn first, the front + roof go over it)
    if (!NO_SIDE.has(b.style)) {
      const x0 = OV + b.w - 2; const sw = OV - 4; const top = L.wy + 2; const bot = H - 14;
      const col = b.wall || '#cfc6b8';
      ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0 + sw, top - 7); ctx.lineTo(x0 + sw, bot - 7); ctx.lineTo(x0, bot); ctx.closePath();
      ctx.fillStyle = vgrad(ctx, top, bot, [shade(col, -0.32), shade(col, -0.45)]); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
      // a narrow window slit on tall side walls
      if (b.wallH > 140) for (let y = top + 30; y < bot - 40; y += 56) { ctx.fillStyle = rgba('#0d1b2a', 0.55); ctx.fillRect(x0 + 3, y - 3, sw - 6, 22); }
    }
    PAINT[b.style](ctx, b, L);
  });
  // canvas -> world: image top-left is at (b.x - OV, b.y - (TOP + roofH + wallH))
  const ox = b.x - OV;
  const oy = b.y - (TOP + b.roofH + b.wallH);
  const lights = L.lights.map((l) => ({ ...l, x: l.x + ox, y: l.y + oy, wx: l.wx != null ? l.wx + ox : null, wy: l.wy != null ? l.wy + oy : null }));
  return { key, ox, oy, lights };
}
