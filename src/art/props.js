import { OUT, canvasTex, shade, rgba, ell, rr, poly, line, vgrad, hgrad, softShadow, rng } from './util.js';

function blob(ctx, x, y, r, fill, stroke = OUT) { ell(ctx, x, y, r, r * 0.92, fill, stroke, 2); }

export function makeProps(scene) {
  // ---------------- trees
  ['#2e7d32', '#3a8f3c', '#286b2c'].forEach((base, i) => {
    canvasTex(scene, `tree${i}`, 150, 170, (ctx) => {
      const R = rng(`tree${i}`);
      softShadow(ctx, 75, 158, 56, 13, 0.45);
      rr(ctx, 66, 100, 18, 60, 6, hgrad(ctx, 66, 84, ['#8d6e63', '#5d4037']));
      line(ctx, 75, 120, 58, 100, '#5d4037', 7);
      line(ctx, 75, 115, 94, 98, '#5d4037', 6);
      const blobs = [[75, 70, 46], [42, 84, 32], [108, 84, 32], [56, 46, 30], [96, 46, 30], [75, 30, 26]];
      blobs.forEach(([x, y, r]) => blob(ctx, x, y, r, shade(base, -0.18)));
      blobs.forEach(([x, y, r]) => blob(ctx, x - 3, y - 4, r * 0.85, base, null));
      blobs.forEach(([x, y, r]) => blob(ctx, x - 8, y - 10, r * 0.45, shade(base, 0.2), null));
      for (let k = 0; k < 40; k++) {
        const a = R() * Math.PI * 2; const d = R() * 50;
        ell(ctx, 75 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.8, 3, 2, rgba('#c8f7a0', 0.35), null);
      }
      if (i === 1) for (let k = 0; k < 7; k++) ell(ctx, 40 + R() * 70, 50 + R() * 50, 4, 5.5, '#f9a825', OUT, 1.2); // mangoes
    });
  });

  canvasTex(scene, 'palm', 150, 210, (ctx) => {
    softShadow(ctx, 70, 200, 40, 9, 0.4);
    ctx.beginPath(); ctx.moveTo(66, 200); ctx.quadraticCurveTo(58, 120, 82, 56); ctx.lineTo(92, 58); ctx.quadraticCurveTo(72, 120, 80, 200); ctx.closePath();
    ctx.fillStyle = hgrad(ctx, 60, 92, ['#a1887f', '#6d4c41']); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    for (let y = 70; y < 196; y += 9) line(ctx, 62 + (196 - y) * 0.08, y, 80 + (196 - y) * 0.06, y + 2, 'rgba(60,30,20,0.45)', 1.5);
    const leaves = [[-1.0, 62], [-0.35, 66], [0.3, 64], [0.95, 60], [-2.3, 50], [2.2, 52], [-1.65, 58], [1.6, 56]];
    leaves.forEach(([a, L]) => {
      const x0 = 86; const y0 = 56;
      const ex = x0 + Math.sin(a) * L; const ey = y0 - Math.cos(a) * L * 0.55 + Math.abs(Math.sin(a)) * 22;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + ex) / 2 + Math.cos(a) * 4, Math.min(y0, ey) - 18, ex, ey);
      ctx.quadraticCurveTo((x0 + ex) / 2 - Math.cos(a) * 6, Math.min(y0, ey) - 4, x0, y0);
      ctx.fillStyle = shade('#43a047', Math.sin(a) * 0.15); ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.strokeStyle = rgba('#1b5e20', 0.7); ctx.lineWidth = 1;
      for (let t = 0.2; t < 1; t += 0.12) {
        const px = x0 + (ex - x0) * t; const py = y0 + (ey - y0) * t - Math.sin(t * Math.PI) * 14;
        line(ctx, px, py, px + Math.cos(a) * 7, py + 6, rgba('#1b5e20', 0.6), 1);
      }
    });
    [[80, 62], [90, 64], [85, 70]].forEach(([x, y]) => ell(ctx, x, y, 5.5, 5.5, '#6d4c1d', OUT, 1.4));
  });

  canvasTex(scene, 'banana', 110, 120, (ctx) => {
    softShadow(ctx, 55, 112, 34, 7, 0.4);
    rr(ctx, 49, 60, 12, 52, 5, hgrad(ctx, 49, 61, ['#9ccc65', '#689f38']));
    [[-1.1, 44], [-0.5, 50], [0.2, 48], [0.9, 46], [1.4, 40]].forEach(([a, L]) => {
      ctx.save(); ctx.translate(55, 62); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, -L / 2, 11, L / 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = shade('#7cb342', a * 0.1); ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke();
      line(ctx, 0, 0, 0, -L + 4, rgba('#33691e', 0.8), 1.5);
      ctx.restore();
    });
  });

  canvasTex(scene, 'bush', 80, 56, (ctx) => {
    softShadow(ctx, 40, 48, 34, 7, 0.35);
    [[24, 32, 17], [52, 32, 17], [38, 22, 18]].forEach(([x, y, r]) => blob(ctx, x, y, r, '#3e8e41'));
    [[22, 28, 9], [48, 28, 9], [36, 17, 9]].forEach(([x, y, r]) => blob(ctx, x, y, r, '#5cb85c', null));
    [[18, 36], [44, 20], [58, 36], [30, 18]].forEach(([x, y]) => ell(ctx, x, y, 3, 3, '#ff7aa8', OUT, 1));
  });

  canvasTex(scene, 'flowers', 60, 30, (ctx) => {
    const R = rng('fl');
    for (let i = 0; i < 9; i++) {
      const x = 6 + R() * 48; const y = 8 + R() * 16;
      line(ctx, x, y, x, y + 7, '#2e7d32', 1.5);
      ell(ctx, x, y, 3.2, 3.2, ['#ffeb3b', '#ff7043', '#f06292', '#fff'][i % 4], OUT, 1);
    }
  });

  canvasTex(scene, 'grasstuft', 34, 30, (ctx) => {
    // soft dark base so the tuft sits in the lawn
    const g = ctx.createRadialGradient(17, 27, 1, 17, 27, 14);
    g.addColorStop(0, 'rgba(30,60,20,0.35)'); g.addColorStop(1, 'rgba(30,60,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 18, 34, 12);
    // blades: back ones darker, front ones lighter (depth), each a thin tapered leaf
    const blade = (x, lean, h, col) => {
      ctx.beginPath(); ctx.moveTo(x - 1.6, 28); ctx.quadraticCurveTo(x + lean * 0.3, 28 - h * 0.6, x + lean, 28 - h);
      ctx.quadraticCurveTo(x + lean * 0.35 + 1, 28 - h * 0.55, x + 1.6, 28); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
    };
    [[8, -6, 18], [13, -3, 24], [18, 2, 26], [23, 5, 20], [27, 7, 15]].forEach(([x, l, h]) => blade(x, l, h, '#2f6b1f'));
    [[10, -4, 16], [15, 0, 21], [20, 4, 19], [25, 3, 13]].forEach(([x, l, h]) => blade(x, l, h, '#4f9a2f'));
    [[12, -2, 12], [17, 1, 15], [22, 3, 11]].forEach(([x, l, h]) => blade(x, l, h, '#7cc24a'));
    ctx.fillStyle = 'rgba(255,255,220,0.5)'; ctx.fillRect(17.5, 4, 1.2, 3); // a seed head catching light
  });

  // ---------------- street furniture
  canvasTex(scene, 'lamp', 60, 150, (ctx) => {
    softShadow(ctx, 22, 144, 14, 4, 0.4);
    rr(ctx, 18, 30, 8, 114, 3, hgrad(ctx, 18, 26, ['#78808c', '#3f4550']));
    ctx.beginPath(); ctx.moveTo(22, 34); ctx.quadraticCurveTo(24, 10, 46, 14);
    ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#5b626e'; ctx.stroke();
    poly(ctx, [[36, 12], [56, 12], [52, 22], [40, 22]], '#3f4550');
    ell(ctx, 46, 23, 6, 3, '#fff8d0', OUT, 1.2);
  });

  canvasTex(scene, 'epole', 50, 190, (ctx) => {
    softShadow(ctx, 25, 184, 14, 4, 0.4);
    rr(ctx, 20, 14, 10, 172, 3, hgrad(ctx, 20, 30, ['#bdbdbd', '#8a8a8a']));
    rr(ctx, 4, 20, 42, 6, 2, '#6d4c41');
    [8, 25, 42].forEach((x) => ell(ctx, x, 18, 3, 3.5, '#e0f2f1', OUT, 1.2));
    rr(ctx, 28, 60, 14, 22, 3, '#78909c'); // small transformer box
    for (let y = 100; y < 180; y += 14) line(ctx, 21, y, 29, y, 'rgba(0,0,0,0.2)', 1);
  });

  canvasTex(scene, 'bench', 110, 50, (ctx) => {
    softShadow(ctx, 55, 44, 50, 6, 0.35);
    rr(ctx, 6, 14, 98, 10, 3, hgrad(ctx, 0, 110, ['#a1887f', '#8d6e63', '#6d4c41']));
    rr(ctx, 6, 24, 98, 5, 2, '#5d4037');
    [12, 92].forEach((x) => rr(ctx, x, 28, 6, 16, 2, '#4e342e'));
  });

  canvasTex(scene, 'tubewell', 50, 70, (ctx) => {
    softShadow(ctx, 25, 64, 22, 5, 0.35);
    rr(ctx, 4, 52, 42, 12, 4, '#9e9e9e');
    rr(ctx, 18, 14, 10, 40, 3, hgrad(ctx, 18, 28, ['#4caf50', '#1b5e20']));
    line(ctx, 23, 16, 44, 6, '#1b5e20', 4);
    rr(ctx, 26, 30, 12, 6, 2, '#2e7d32');
  });

  canvasTex(scene, 'well', 130, 120, (ctx) => {
    softShadow(ctx, 65, 104, 60, 12, 0.45);
    ell(ctx, 65, 84, 52, 22, '#8d8d8d');
    ell(ctx, 65, 80, 52, 22, vgrad(ctx, 58, 102, ['#bdbdbd', '#8a8a8a']));
    ell(ctx, 65, 76, 38, 14, '#1b2430');
    ell(ctx, 65, 78, 30, 9, '#24364a', null);
    for (let a = 0; a < Math.PI * 2; a += 0.45) ell(ctx, 65 + Math.cos(a) * 46, 80 + Math.sin(a) * 19, 5, 3.4, '#a6a6a6', 'rgba(0,0,0,0.35)', 1);
    rr(ctx, 14, 18, 8, 64, 2, '#6d4c41');
    rr(ctx, 108, 18, 8, 64, 2, '#6d4c41');
    rr(ctx, 10, 14, 110, 9, 3, '#5d4037');
    line(ctx, 65, 23, 65, 50, '#3e2723', 2);
    rr(ctx, 56, 48, 18, 14, 3, '#795548');
  });

  canvasTex(scene, 'haystack', 110, 90, (ctx) => {
    softShadow(ctx, 55, 82, 50, 8, 0.4);
    ctx.beginPath(); ctx.moveTo(8, 80); ctx.quadraticCurveTo(10, 18, 55, 8); ctx.quadraticCurveTo(100, 18, 102, 80); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 8, 80, ['#ffe082', '#e0b04a', '#b8862b']); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    const R = rng('hay');
    ctx.strokeStyle = 'rgba(120,80,20,0.5)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) { const x = 18 + R() * 74; const y = 22 + R() * 54; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4 - R() * 8, y + 7); ctx.stroke(); }
  });

  canvasTex(scene, 'coop', 120, 100, (ctx) => {
    softShadow(ctx, 60, 92, 56, 8, 0.4);
    rr(ctx, 12, 40, 96, 48, 4, hgrad(ctx, 12, 108, ['#c69c6d', '#8d6e47']));
    for (let x = 18; x < 108; x += 10) line(ctx, x, 42, x, 86, 'rgba(60,40,20,0.4)', 1.5);
    poly(ctx, [[4, 44], [60, 10], [116, 44]], '#b23a2b');
    rr(ctx, 48, 58, 24, 30, 3, '#3e2723');
    for (let i = 0; i < 4; i++) line(ctx, 48, 62 + i * 7, 72, 62 + i * 7, '#a1887f', 1.2);
  });

  canvasTex(scene, 'crates', 90, 70, (ctx) => {
    softShadow(ctx, 45, 64, 40, 6, 0.35);
    [[6, 30], [44, 30], [24, 4]].forEach(([x, y]) => {
      rr(ctx, x, y, 38, 32, 2, hgrad(ctx, x, x + 38, ['#d7a86e', '#a87b45']));
      line(ctx, x + 3, y + 3, x + 35, y + 29, 'rgba(80,50,20,0.5)', 2);
      line(ctx, x + 35, y + 3, x + 3, y + 29, 'rgba(80,50,20,0.5)', 2);
    });
  });

  canvasTex(scene, 'sacks', 110, 80, (ctx) => {
    softShadow(ctx, 55, 72, 50, 7, 0.35);
    [[8, 36], [40, 36], [72, 36], [24, 10], [56, 10]].forEach(([x, y]) => {
      rr(ctx, x, y, 32, 34, 11, vgrad(ctx, y, y + 34, ['#e8d3a8', '#c4a774']));
      line(ctx, x + 8, y + 14, x + 24, y + 14, 'rgba(120,80,30,0.5)', 1.5);
      ctx.fillStyle = 'rgba(46,125,50,0.7)'; ctx.fillRect(x + 10, y + 18, 12, 6);
    });
  });

  // ---------------- market goods (placed on stall counters)
  canvasTex(scene, 'goods_fish', 90, 36, (ctx) => {
    rr(ctx, 2, 10, 86, 22, 8, '#b0bec5');
    for (let i = 0; i < 5; i++) {
      ctx.save(); ctx.translate(14 + i * 16, 20); ctx.rotate(0.3 * (i % 2 ? 1 : -1));
      ell(ctx, 0, 0, 9, 4, '#cfd8dc', OUT, 1.2); poly(ctx, [[8, 0], [13, -4], [13, 4]], '#90a4ae', OUT, 1);
      ell(ctx, -5, -1, 1, 1, '#111', null); ctx.restore();
    }
  });
  canvasTex(scene, 'goods_veg', 90, 36, (ctx) => {
    const R = rng('veg');
    rr(ctx, 2, 10, 86, 22, 8, '#8d6e63');
    for (let i = 0; i < 14; i++) ell(ctx, 8 + R() * 74, 14 + R() * 14, 5, 5, ['#e53935', '#7cb342', '#fb8c00', '#6a1b9a', '#fdd835'][i % 5], OUT, 1);
  });
  canvasTex(scene, 'goods_fruit', 90, 36, (ctx) => {
    rr(ctx, 2, 10, 86, 22, 8, '#a1887f');
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(14 + i * 12, 18); ctx.rotate(-0.4 + i * 0.25); rr(ctx, -3, -9, 6, 18, 3, '#ffe135', OUT, 1); ctx.restore(); }
    for (let i = 0; i < 5; i++) ell(ctx, 58 + (i % 3) * 9, 16 + Math.floor(i / 3) * 9, 5, 5, '#ff8f00', OUT, 1);
  });
  canvasTex(scene, 'goods_cloth', 90, 36, (ctx) => {
    ['#e91e63', '#3f51b5', '#009688', '#ffc107', '#9c27b0'].forEach((c, i) => rr(ctx, 4 + i * 17, 6 + (i % 2) * 4, 16, 26, 2, c, OUT, 1.2));
  });

  // ---------------- animals
  ['#fafafa', '#a0522d'].forEach((col, i) => {
    canvasTex(scene, `hen${i}`, 80, 40, (ctx) => {
      for (let f = 0; f < 2; f++) {
        ctx.save(); ctx.translate(f * 40, 0);
        softShadow(ctx, 20, 35, 12, 3.5, 0.35);
        ell(ctx, 18, 24, 11, 9, col);
        poly(ctx, [[8, 20], [2, 14], [6, 25]], shade(col, -0.2), OUT, 1.4);
        const hy = f ? 26 : 14; const hx = f ? 30 : 28;
        ell(ctx, hx, hy, 5.5, 5.5, col);
        poly(ctx, [[hx - 2, hy - 5], [hx, hy - 9], [hx + 2, hy - 5]], '#e53935', OUT, 1);
        poly(ctx, [[hx + 5, hy - 1], [hx + 9, hy + 1], [hx + 5, hy + 2]], '#ffb300', OUT, 1);
        ell(ctx, hx + 1.5, hy - 1, 1, 1, '#111', null);
        line(ctx, 16, 32, 15, 37, '#ffb300', 1.6); line(ctx, 21, 32, 22, 37, '#ffb300', 1.6);
        ctx.restore();
      }
    });
    const tex = scene.textures.get(`hen${i}`);
    tex.add('a', 0, 0, 0, 40, 40); tex.add('b', 0, 40, 0, 40, 40);
    scene.anims.create({ key: `hen${i}_peck`, frames: [{ key: `hen${i}`, frame: 'a' }, { key: `hen${i}`, frame: 'b' }], frameRate: 3, repeat: -1 });
  });

  canvasTex(scene, 'crow', 72, 28, (ctx) => {
    // frame a: sitting, frame b: flying
    ell(ctx, 16, 18, 9, 7, '#2b2b33'); ell(ctx, 25, 12, 5, 5, '#2b2b33');
    poly(ctx, [[29, 11], [34, 13], [29, 14]], '#555', OUT, 1); poly(ctx, [[7, 16], [1, 13], [3, 20]], '#2b2b33', OUT, 1);
    ell(ctx, 26, 11, 1, 1, '#fff', null);
    ctx.save(); ctx.translate(36, 0);
    ell(ctx, 18, 16, 8, 5, '#2b2b33'); ell(ctx, 27, 14, 4, 4, '#2b2b33');
    poly(ctx, [[14, 14], [6, 2], [22, 12]], '#33333d', OUT, 1.2); poly(ctx, [[18, 15], [28, 3], [24, 15]], '#33333d', OUT, 1.2);
    ctx.restore();
  });
  const crow = scene.textures.get('crow');
  crow.add('sit', 0, 0, 0, 36, 28); crow.add('fly', 0, 36, 0, 36, 28);

  canvasTex(scene, 'dog', 120, 56, (ctx) => {
    for (let f = 0; f < 2; f++) {
      ctx.save(); ctx.translate(f * 60, 0);
      softShadow(ctx, 30, 50, 22, 4, 0.35);
      const s = f ? 4 : -4;
      line(ctx, 16, 36, 16 + s, 50, '#8d6e45', 4); line(ctx, 42, 36, 42 - s, 50, '#8d6e45', 4);
      ell(ctx, 29, 32, 18, 9, '#c49a6c');
      ell(ctx, 48, 22, 9, 8, '#c49a6c');
      poly(ctx, [[44, 16], [42, 6], [50, 14]], '#8d6e45', OUT, 1.2);
      ell(ctx, 56, 24, 4, 3, '#c49a6c', OUT, 1.2); ell(ctx, 59, 23, 1.5, 1.5, '#111', null);
      ell(ctx, 50, 20, 1.3, 1.3, '#111', null);
      line(ctx, 11, 28, 4, 20, '#c49a6c', 3);
      ctx.restore();
    }
  });
  const dog = scene.textures.get('dog');
  dog.add('a', 0, 0, 0, 60, 56); dog.add('b', 0, 60, 0, 60, 56);
  scene.anims.create({ key: 'dog_walk', frames: [{ key: 'dog', frame: 'a' }, { key: 'dog', frame: 'b' }], frameRate: 6, repeat: -1 });

  canvasTex(scene, 'cat', 50, 30, (ctx) => {
    softShadow(ctx, 25, 26, 18, 4, 0.3);
    ell(ctx, 24, 19, 15, 8, '#f39c4a');
    ell(ctx, 10, 15, 7, 6, '#f39c4a');
    poly(ctx, [[5, 11], [6, 4], [10, 9]], '#f39c4a', OUT, 1); poly(ctx, [[11, 9], [14, 4], [15, 11]], '#f39c4a', OUT, 1);
    line(ctx, 7, 15, 10, 15, '#333', 1.2); line(ctx, 12, 15, 14, 15, '#333', 1.2);
    ctx.beginPath(); ctx.moveTo(38, 22); ctx.quadraticCurveTo(48, 26, 44, 14); ctx.lineWidth = 3.5; ctx.strokeStyle = '#f39c4a'; ctx.stroke();
    for (let x = 18; x < 34; x += 5) line(ctx, x, 12, x - 1, 17, 'rgba(160,70,0,0.6)', 1.5);
  });

  // ---------------- the Bangladesh flag (3 frames, waving)
  canvasTex(scene, 'flag', 3 * 90, 130, (ctx) => {
    for (let f = 0; f < 3; f++) {
      ctx.save(); ctx.translate(f * 90, 0);
      softShadow(ctx, 12, 124, 10, 3, 0.4);
      rr(ctx, 9, 8, 5, 118, 2, '#cfd8dc');
      ctx.beginPath();
      const w = (x) => Math.sin(x / 14 + f * 2) * 3;
      ctx.moveTo(14, 12 + w(0));
      for (let x = 0; x <= 64; x += 4) ctx.lineTo(14 + x, 12 + w(x));
      for (let x = 64; x >= 0; x -= 4) ctx.lineTo(14 + x, 52 + w(x));
      ctx.closePath();
      ctx.fillStyle = '#006a4e'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
      ell(ctx, 40, 32 + w(26), 11, 11, '#f42a41', null);
      ctx.restore();
    }
  });
  const flag = scene.textures.get('flag');
  for (let f = 0; f < 3; f++) flag.add(`f${f}`, 0, f * 90, 0, 90, 130);
  scene.anims.create({ key: 'flag_wave', frames: [0, 1, 2, 1].map((f) => ({ key: 'flag', frame: `f${f}` })), frameRate: 5, repeat: -1 });

  // ---------------- story props
  canvasTex(scene, 'cashbox', 40, 32, (ctx) => {
    rr(ctx, 4, 8, 32, 20, 3, vgrad(ctx, 8, 28, ['#ef5350', '#b71c1c']));
    rr(ctx, 4, 6, 32, 7, 3, '#c62828');
    rr(ctx, 16, 14, 8, 6, 1, '#ffd54f', OUT, 1);
  });
  canvasTex(scene, 'kettle', 60, 70, (ctx) => {
    // clay stove with fire + big aluminium kettle
    rr(ctx, 8, 40, 44, 26, 8, vgrad(ctx, 40, 66, ['#a0522d', '#6d3a1d']));
    ell(ctx, 30, 48, 12, 5, '#ff9800', null);
    ell(ctx, 30, 48, 7, 3, '#ffeb3b', null);
    ell(ctx, 30, 30, 16, 13, vgrad(ctx, 17, 43, ['#eceff1', '#90a4ae']));
    rr(ctx, 25, 13, 10, 6, 2, '#b0bec5');
    ctx.beginPath(); ctx.moveTo(44, 28); ctx.quadraticCurveTo(54, 22, 56, 14); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#b0bec5'; ctx.stroke();
    ctx.beginPath(); ctx.arc(30, 22, 12, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
  });

  // ---------------- shop item icons
  canvasTex(scene, 'icon_soap', 64, 64, (ctx) => {
    rr(ctx, 10, 20, 44, 28, 10, vgrad(ctx, 20, 48, ['#b3e5fc', '#4fc3f7']));
    rr(ctx, 16, 26, 32, 8, 4, 'rgba(255,255,255,0.6)', null);
    [[14, 14, 5], [26, 10, 4], [48, 14, 6], [54, 26, 3]].forEach(([x, y, r]) => ell(ctx, x, y, r, r, 'rgba(255,255,255,0.8)', '#4fc3f7', 1.5));
  });
  canvasTex(scene, 'icon_shampoo', 64, 64, (ctx) => {
    rr(ctx, 24, 6, 16, 10, 3, '#ec407a');
    rr(ctx, 16, 14, 32, 46, 10, vgrad(ctx, 14, 60, ['#f8bbd0', '#ec407a']));
    rr(ctx, 21, 28, 22, 16, 4, '#fff', OUT, 1.2);
    line(ctx, 25, 34, 39, 34, '#ec407a', 2);
  });
  canvasTex(scene, 'icon_biscuit', 64, 64, (ctx) => {
    rr(ctx, 8, 14, 48, 36, 6, vgrad(ctx, 14, 50, ['#ffcc80', '#ef6c00']));
    ell(ctx, 32, 32, 13, 11, '#d7a05a');
    [[27, 28], [36, 29], [31, 36]].forEach(([x, y]) => ell(ctx, x, y, 1.6, 1.6, '#6d4c41', null));
  });
  canvasTex(scene, 'icon_coin', 40, 40, (ctx) => {
    ell(ctx, 20, 20, 16, 16, vgrad(ctx, 4, 36, ['#fff59d', '#fbc02d', '#f57f17']));
    ell(ctx, 20, 20, 10, 10, null, 'rgba(120,70,0,0.6)', 2);
    ell(ctx, 15, 14, 4, 3, 'rgba(255,255,255,0.7)', null);
  });

  // ---------------- FX textures
  canvasTex(scene, 'glow', 256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  });
  canvasTex(scene, 'dot', 16, 16, (ctx) => { ell(ctx, 8, 8, 7, 7, '#ffffff', null); });
  canvasTex(scene, 'puff', 32, 32, (ctx) => {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  });
  canvasTex(scene, 'star', 32, 32, (ctx) => {
    const pts = [];
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14; const a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([16 + Math.cos(a) * r, 16 + Math.sin(a) * r]); }
    poly(ctx, pts, '#ffeb3b', OUT, 1.8);
  });
  canvasTex(scene, 'rain', 4, 26, (ctx) => { ctx.fillStyle = vgrad(ctx, 0, 26, ['rgba(200,220,255,0)', 'rgba(200,220,255,0.8)']); ctx.fillRect(1, 0, 2, 26); });
  canvasTex(scene, 'leaf', 14, 10, (ctx) => { ell(ctx, 7, 5, 6, 3.5, '#8bc34a', OUT, 1); });
  canvasTex(scene, 'ring', 80, 40, (ctx) => {
    ell(ctx, 40, 20, 34, 15, 'rgba(80,200,255,0.18)', 'rgba(120,220,255,0.95)', 3);
  });
  canvasTex(scene, 'objmark', 60, 70, (ctx) => {
    ctx.beginPath(); ctx.moveTo(30, 66); ctx.bezierCurveTo(6, 40, 6, 8, 30, 6); ctx.bezierCurveTo(54, 8, 54, 40, 30, 66);
    ctx.fillStyle = vgrad(ctx, 6, 66, ['#ffe57f', '#ffb300']); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    ell(ctx, 30, 28, 11, 11, '#fff8e1', OUT, 2);
    ctx.font = '900 18px sans-serif'; ctx.fillStyle = '#e65100'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 30, 29);
  });
  canvasTex(scene, 'edgearrow', 44, 44, (ctx) => {
    poly(ctx, [[4, 6], [40, 22], [4, 38], [12, 22]], '#ffca28', OUT, 3);
  });
}
