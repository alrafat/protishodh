import { OUT, shade, rgba, ell, rr, poly, line, vgrad, hgrad, rng } from './util.js';
import { PAINT, plaster, bricks, tinRoof, flatRoof, waterTank, windowGrill, door, shutter, sign, awning, bulb } from './buildings.js';

// v0.4 building styles for the big city. Same painter contract as buildings.js: (ctx, b, L) with
// L = { wx, wy (top of the front wall), w, wallH, roofY, roofH, lights }.

function glassBand(ctx, x, y, w, h, tint, R, lights) {
  ctx.fillStyle = vgrad(ctx, y, y + h, [shade(tint, 0.35), tint, shade(tint, -0.35)]);
  ctx.fillRect(x, y, w, h);
  for (let xx = x; xx <= x + w; xx += 26) line(ctx, xx, y, xx, y + h, 'rgba(230,240,250,0.9)', 2.5);
  // sky reflection streaks
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let i = 0; i < 3; i++) { const sx = x + R() * w; line(ctx, sx, y + h, sx + h * 0.8, y, 'rgba(255,255,255,0.22)', 10 + R() * 12); }
  ctx.restore();
  if (lights) for (let xx = x + 2; xx < x + w - 22; xx += 26) if (R() > 0.5) lights.push({ x: xx + 12, y: y + h / 2, r: 55, win: true, w: 22, h: h - 4, wx: xx + 2, wy: y + 2 });
}

Object.assign(PAINT, {
  // tall glass office tower
  tower(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    const R = rng(b.id);
    flatRoof(ctx, wx - 4, roofY, w + 8, roofH, '#8f9aa3', b.id);
    rr(ctx, wx + 16, roofY + 12, 40, 22, 3, '#cfd8dc', OUT, 1.5);
    if (b.heli) { ell(ctx, wx + w * 0.62, roofY + roofH * 0.55, 26, 12, '#455a64', '#fff', 2); ctx.fillStyle = '#fff'; ctx.font = '700 14px sans-serif'; ctx.fillText('H', wx + w * 0.62 - 5, roofY + roofH * 0.55 + 5); }
    line(ctx, wx + w - 30, roofY + 20, wx + w - 30, roofY - 52, '#555', 2.5);
    ell(ctx, wx + w - 30, roofY - 54, 3.5, 3.5, '#ff1744', null);
    L.lights.push({ x: wx + w - 30, y: roofY - 54, r: 40, color: 0xff1744 });
    const col = b.wall || '#cfd8dc';
    ctx.fillStyle = vgrad(ctx, wy, wy + wallH, [shade(col, 0.1), shade(col, -0.12)]); ctx.fillRect(wx, wy, w, wallH);
    const floors = b.floors || 8; const fh = (wallH - 56) / floors;
    for (let f = 0; f < floors; f++) glassBand(ctx, wx + 8, wy + 8 + f * fh, w - 16, fh - 8, b.glass || '#3d7fa6', R, L.lights);
    // lobby
    rr(ctx, wx + 8, wy + wallH - 48, w - 16, 48, 0, vgrad(ctx, wy + wallH - 48, wy + wallH, ['#b3e5fc', '#4fc3f7']), OUT, 2);
    for (let x = wx + 8; x < wx + w - 8; x += 40) line(ctx, x, wy + wallH - 48, x, wy + wallH, '#eceff1', 3);
    rr(ctx, wx + w / 2 - 22, wy + wallH - 44, 44, 44, 0, '#263238');
    line(ctx, wx + w / 2, wy + wallH - 44, wx + w / 2, wy + wallH, '#90a4ae', 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    if (b.sign) sign(ctx, wx + w / 2, wy + wallH - 60, Math.min(220, w - 20), 26, b.signBg || '#263238', '#fff', b.sign, 16, '#ffd54f');
  },

  mall(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    const R = rng(b.id);
    flatRoof(ctx, wx - 6, roofY, w + 12, roofH, '#a7a29a', b.id);
    for (let x = wx + 30; x < wx + w - 60; x += 90) rr(ctx, x, roofY + 14, 50, 26, 3, '#cfd8dc', OUT, 1.5);
    plaster(ctx, wx, wy, w, wallH, b.wall || '#f3e5d8', b.id);
    const cols = ['#ef5350', '#ffca28', '#42a5f5', '#66bb6a', '#ab47bc'];
    for (let x = wx + 14, i = 0; x < wx + w - 40; x += 58, i++) rr(ctx, x, wy + 18, 46, wallH - 140, 4, shade(cols[i % cols.length], -0.1), OUT, 2);
    glassBand(ctx, wx + 10, wy + wallH - 96, w - 20, 92, '#4fa3c7', R, L.lights);
    awning(ctx, wx + 6, wy + wallH - 104, w - 12, '#ffffff', b.awning || '#e53935');
    rr(ctx, wx + w / 2 - 40, wy + wallH - 70, 80, 70, 0, '#1c2a33', OUT, 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    sign(ctx, wx + w / 2, wy + 34, Math.min(320, w - 40), 40, b.signBg || '#c62828', '#fff', b.sign, 24, '#ffd54f');
    for (let x = wx + 20; x < wx + w; x += 60) bulb(ctx, x, wy + wallH - 112, L.lights);
  },

  hospital(ctx, b, L) {
    PAINT.cityhouse(ctx, { ...b, wall: b.wall || '#f5f7f8', balcony: false }, L);
    const { wx, wy, w, wallH } = L;
    rr(ctx, wx, wy - 2, w, 14, 0, '#c62828', OUT, 2);
    rr(ctx, wx + w / 2 - 70, wy + wallH - 70, 140, 70, 0, '#cfd8dc', OUT, 2);
    rr(ctx, wx + w / 2 - 34, wy + wallH - 60, 68, 60, 0, '#1c2a33');
    // red cross
    rr(ctx, wx + w - 60, wy + 26, 44, 44, 6, '#fff', OUT, 2);
    rr(ctx, wx + w - 44, wy + 32, 12, 32, 1, '#e53935'); rr(ctx, wx + w - 54, wy + 42, 32, 12, 1, '#e53935');
    L.lights.push({ x: wx + w - 38, y: wy + 48, r: 70, color: 0xff5252 });
    sign(ctx, wx + w / 2, wy + 30, 220, 32, '#ffffff', '#c62828', b.sign, 20, '#c62828');
  },

  bank(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    flatRoof(ctx, wx - 6, roofY, w + 12, roofH, '#bcaaa4', b.id);
    plaster(ctx, wx, wy, w, wallH, b.wall || '#efe6d8', b.id);
    // pediment + columns
    poly(ctx, [[wx - 4, wy + 36], [wx + w / 2, wy + 4], [wx + w + 4, wy + 36]], '#e8dcc8', OUT, 2.5);
    for (let x = wx + 20; x < wx + w - 20; x += (w - 40) / 5) {
      rr(ctx, x - 7, wy + 40, 14, wallH - 52, 2, hgrad(ctx, x - 7, x + 7, ['#fffaf0', '#cdbfa6']), OUT, 1.5);
    }
    rr(ctx, wx + w / 2 - 26, wy + wallH - 60, 52, 60, 0, '#3e2723', OUT, 2);
    rr(ctx, wx - 8, wy + wallH - 10, w + 16, 12, 2, '#d7ccc8', OUT, 2); // steps
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    sign(ctx, wx + w / 2, wy + 52, Math.min(240, w - 30), 28, '#1b5e20', '#fff', b.sign, 18, '#ffd54f');
  },

  cinema(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    flatRoof(ctx, wx - 6, roofY, w + 12, roofH, '#8d6e63', b.id);
    plaster(ctx, wx, wy, w, wallH, b.wall || '#ffcc80', b.id);
    // posters
    const pc = ['#d81b60', '#3949ab', '#00897b'];
    for (let i = 0; i < 3; i++) {
      const x = wx + 20 + i * ((w - 40) / 3);
      rr(ctx, x, wy + 56, (w - 40) / 3 - 14, wallH - 140, 3, vgrad(ctx, wy + 56, wy + wallH - 84, [shade(pc[i], 0.25), shade(pc[i], -0.3)]), OUT, 2);
      ell(ctx, x + ((w - 40) / 3 - 14) / 2, wy + 100, 18, 22, '#ffe0b2', OUT, 1.5);
      ell(ctx, x + ((w - 40) / 3 - 14) / 2, wy + 86, 18, 10, '#3e2723', null);
    }
    rr(ctx, wx + w / 2 - 50, wy + wallH - 74, 100, 74, 0, '#1a1512', OUT, 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    sign(ctx, wx + w / 2, wy + 24, Math.min(300, w - 30), 36, '#4a148c', '#ffeb3b', b.sign, 22, '#ffeb3b');
    for (let x = wx + 16; x < wx + w; x += 26) { ell(ctx, x, wy + 46, 3, 3, '#fff59d', null); if (x % 4 < 2) L.lights.push({ x, y: wy + 46, r: 40, warm: true }); }
  },

  station(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    // long platform roof on posts
    tinRoof(ctx, wx - 10, roofY, w + 20, roofH, '#c62828', b.id);
    for (let x = wx + 10; x < wx + w; x += 70) rr(ctx, x, wy, 8, wallH, 1, '#6d4c41', OUT, 1.5);
    bricks(ctx, wx + w * 0.3, wy + 10, w * 0.4, wallH - 10, b.id + 'b', '#b5533c');
    door(ctx, wx + w / 2 - 20, wy + wallH - 54, 40, 54, '#4e342e');
    windowGrill(ctx, wx + w * 0.3 + 16, wy + 26, 34, 26, '#4e342e', L.lights);
    windowGrill(ctx, wx + w * 0.7 - 50, wy + 26, 34, 26, '#4e342e', L.lights);
    // clock
    ell(ctx, wx + w / 2, roofY - 6, 20, 20, '#fffde7', OUT, 2.5);
    line(ctx, wx + w / 2, roofY - 6, wx + w / 2, roofY - 20, OUT, 2); line(ctx, wx + w / 2, roofY - 6, wx + w / 2 + 9, roofY - 6, OUT, 2);
    rr(ctx, wx - 6, wy + wallH - 8, w + 12, 10, 1, '#bdbdbd', OUT, 1.5); // platform edge
    for (let x = wx; x < wx + w; x += 24) rr(ctx, x, wy + wallH - 8, 12, 4, 0, '#fdd835');
    sign(ctx, wx + w / 2, wy + 10, 260, 30, '#fdd835', '#1a237e', b.sign, 19);
    bulb(ctx, wx + 50, wy + 8, L.lights); bulb(ctx, wx + w - 50, wy + 8, L.lights);
  },

  factory(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    // saw-tooth roof
    const n = Math.max(3, Math.round(w / 70)); const sw = (w + 12) / n;
    for (let i = 0; i < n; i++) {
      const x = wx - 6 + i * sw;
      poly(ctx, [[x, roofY + roofH], [x, roofY], [x + sw, roofY + roofH]], vgrad(ctx, roofY, roofY + roofH, ['#90a4ae', '#546e7a']), OUT, 2);
      poly(ctx, [[x + 2, roofY + 6], [x + 10, roofY + 10], [x + 10, roofY + roofH - 4], [x + 2, roofY + roofH - 4]], '#b3e5fc', null);
    }
    bricks(ctx, wx, wy, w, wallH, b.id, b.brick || '#9a4a35');
    shutter(ctx, wx + w * 0.15, wy + wallH - 80, 90, 80, 0.2, (sx, sy, sw2, sh) => { ctx.fillStyle = '#120d0a'; ctx.fillRect(sx, sy, sw2, sh); });
    for (let x = wx + w * 0.15 + 120; x < wx + w - 50; x += 60) windowGrill(ctx, x, wy + 24, 36, 24, '#37474f', L.lights, false);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    if (b.chimney) {
      const cx = wx + w - 40;
      rr(ctx, cx - 14, roofY - 120, 28, roofH + 130, 2, hgrad(ctx, cx - 14, cx + 14, ['#a1887f', '#6d4c41']), OUT, 2);
      for (let y = roofY - 110; y < roofY + roofH; y += 20) line(ctx, cx - 14, y, cx + 14, y, 'rgba(0,0,0,0.2)', 1.5);
      rr(ctx, cx - 17, roofY - 126, 34, 10, 2, '#4e342e', OUT, 2);
    }
    if (b.sign) sign(ctx, wx + w / 2, wy + 14, 180, 26, '#37474f', '#fff', b.sign, 16);
  },

  // brick kiln chimney (ইটভাটা): very tall round chimney on a low kiln
  kiln(ctx, b, L) {
    const { wx, wy, w, wallH, roofY } = L;
    bricks(ctx, wx, wy + wallH - 70, w, 70, b.id, '#8d3b25');
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy + wallH - 70, w, 70);
    for (let x = wx + 20; x < wx + w - 20; x += 46) { ell(ctx, x + 12, wy + wallH - 22, 12, 14, '#1a0f0a', OUT, 2); ell(ctx, x + 12, wy + wallH - 16, 7, 6, '#ff7043', null); L.lights.push({ x: x + 12, y: wy + wallH - 16, r: 50, color: 0xff7043 }); }
    const cx = wx + w / 2; const top = roofY - 10;
    poly(ctx, [[cx - 34, wy + wallH - 70], [cx - 18, top], [cx + 18, top], [cx + 34, wy + wallH - 70]], hgrad(ctx, cx - 34, cx + 34, ['#b0705a', '#8d4a35', '#5d2e20']), OUT, 2.5);
    for (let y = top + 30; y < wy + wallH - 70; y += 40) line(ctx, cx - 30 + (y - top) * 0.03, y, cx + 30 - (y - top) * 0.03, y, 'rgba(255,255,255,0.25)', 3);
    rr(ctx, cx - 22, top - 8, 44, 10, 2, '#3e2723', OUT, 2);
  },

  // slum shack: patched tin and bamboo
  shack(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    const R = rng(b.id);
    tinRoof(ctx, wx - 8, roofY, w + 16, roofH, b.roof || '#8d8d8d', b.id);
    for (let i = 0; i < 3; i++) rr(ctx, wx + R() * (w - 30), roofY + R() * (roofH - 16), 24 + R() * 20, 12 + R() * 8, 1, shade(['#8e2c1d', '#3a6ea5', '#6d6d6d'][i], (R() - 0.5) * 0.2), OUT, 1.2);
    ell(ctx, wx + 20 + R() * (w - 40), roofY + 8, 6, 4, '#333', null); // weight stone
    const col = b.wall || '#a1887f';
    ctx.fillStyle = vgrad(ctx, wy, wy + wallH, [shade(col, 0.1), shade(col, -0.2)]); ctx.fillRect(wx, wy, w, wallH);
    for (let x = wx + 4; x < wx + w; x += 8) line(ctx, x, wy, x, wy + wallH, rgba('#3e2723', 0.3), 2);
    rr(ctx, wx + 8 + R() * (w / 2), wy + 10, 30, 22, 1, ['#1565c0', '#2e7d32', '#ad1457'][Math.floor(R() * 3)], OUT, 1); // plastic sheet patch
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, w, wallH);
    ctx.fillStyle = '#1a1512'; ctx.fillRect(wx + w - 40, wy + wallH - 44, 26, 44);
    rr(ctx, wx + w - 44, wy + wallH - 46, 10, 46, 1, ['#e53935', '#fdd835', '#43a047'][Math.floor(R() * 3)]); // curtain
  },

  school(ctx, b, L) {
    PAINT.cityhouse(ctx, { ...b, wall: b.wall || '#fff3b0', balcony: true }, L);
    const { wx, wy, w } = L;
    sign(ctx, wx + w / 2, wy + 18, 240, 30, '#2e7d32', '#fff', b.sign, 18, '#ffd54f');
  },

  clocktower(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    poly(ctx, [[wx - 4, roofY + roofH], [wx + w / 2, roofY - 30], [wx + w + 4, roofY + roofH]], vgrad(ctx, roofY - 30, roofY + roofH, ['#8e2c1d', '#5d1a10']), OUT, 2.5);
    bricks(ctx, wx, wy, w, wallH, b.id, '#b5533c');
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, w, wallH);
    const cy = wy + 50;
    ell(ctx, wx + w / 2, cy, w * 0.36, w * 0.36, '#fffde7', OUT, 3);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(ctx, wx + w / 2 + Math.cos(a) * w * 0.3, cy + Math.sin(a) * w * 0.3, wx + w / 2 + Math.cos(a) * w * 0.34, cy + Math.sin(a) * w * 0.34, OUT, 2); }
    line(ctx, wx + w / 2, cy, wx + w / 2, cy - w * 0.25, OUT, 3); line(ctx, wx + w / 2, cy, wx + w / 2 + w * 0.18, cy + 4, OUT, 3);
    L.lights.push({ x: wx + w / 2, y: cy, r: 80, warm: true });
    rr(ctx, wx + w / 2 - 16, wy + wallH - 46, 32, 46, 0, '#3e2723', OUT, 2);
    for (let y = wy + 110; y < wy + wallH - 60; y += 60) windowGrill(ctx, wx + w / 2 - 12, y, 24, 30, '#4e342e', L.lights);
  },

  // stadium stands seen from the front
  stands(ctx, b, L) {
    const { wx, wy, w, wallH, roofY, roofH } = L;
    tinRoof(ctx, wx - 10, roofY, w + 20, roofH, '#1565c0', b.id);
    const R = rng(b.id);
    for (let r = 0; r < 6; r++) {
      const y = wy + r * (wallH / 6);
      rr(ctx, wx, y, w, wallH / 6, 0, shade('#90a4ae', -r * 0.05), OUT, 1.2);
      for (let x = wx + 8; x < wx + w - 8; x += 14) if (R() > 0.35) ell(ctx, x, y + 8, 4, 4, ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#ffffff'][Math.floor(R() * 5)], null);
    }
    for (let x = wx; x <= wx + w; x += w / 6) rr(ctx, x - 4, roofY + roofH, 8, wallH - 20, 1, '#455a64');
    sign(ctx, wx + w / 2, roofY + roofH / 2, 260, 28, '#0d47a1', '#fff', b.sign, 18, '#fdd835');
    for (const fx of [wx + 20, wx + w - 20]) { line(ctx, fx, roofY, fx, roofY - 70, '#555', 3); rr(ctx, fx - 16, roofY - 84, 32, 16, 2, '#eceff1', OUT, 1.5); L.lights.push({ x: fx, y: roofY - 76, r: 120, warm: true }); }
  },

  // launch terminal at the river
  launch(ctx, b, L) {
    PAINT.station(ctx, { ...b }, L);
  },
});
