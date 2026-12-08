import { OUT, canvasTex, shade, rgba, ell, rr, poly, line, vgrad, hgrad, softShadow, rng } from './util.js';

// v0.3 art: snack icons, the snack table, river boat, fence walls, guns + bullets, bottles, bikes.

function steam(ctx, x, y) {
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath(); ctx.moveTo(x + k * 8, y);
    ctx.bezierCurveTo(x + k * 8 - 5, y - 6, x + k * 8 + 5, y - 10, x + k * 8, y - 16); ctx.stroke();
  }
}
function crumbs(ctx, x, y, w, h, col, seed) {
  const R = rng(seed);
  for (let i = 0; i < 26; i++) ell(ctx, x + R() * w, y + R() * h, 1 + R() * 1.4, 1 + R(), rgba(col, 0.7), null);
}
function plate(ctx, cx, cy, rx = 27, ry = 10) {
  ell(ctx, cx + 1, cy + 3, rx, ry, 'rgba(0,0,0,0.25)', null);
  ell(ctx, cx, cy, rx, ry, vgrad(ctx, cy - ry, cy + ry, ['#ffffff', '#cfd8dc']), OUT, 1.8);
  ell(ctx, cx, cy - 1, rx * 0.72, ry * 0.62, null, 'rgba(0,0,0,0.12)', 1.5);
}

export function makeProps2(scene) {
  // ---------------------------------------------------------------- snack icons (64x64)
  const icon = (id, draw) => canvasTex(scene, `icon_${id}`, 64, 64, draw);

  icon('singara', (ctx) => { // pyramid-shaped, flaky golden
    plate(ctx, 32, 50);
    poly(ctx, [[12, 48], [32, 10], [52, 48]], vgrad(ctx, 10, 48, ['#f6c25c', '#d98a2b', '#b86b1c']), OUT, 2.2);
    poly(ctx, [[32, 10], [40, 48], [52, 48]], rgba('#7a3e0e', 0.25), null);
    line(ctx, 22, 40, 30, 22, 'rgba(255,240,200,0.6)', 2.5);
    crumbs(ctx, 18, 22, 26, 22, '#8a4a12', 'sg');
  });
  icon('samosa', (ctx) => { // flat triangle, crimped edge
    plate(ctx, 32, 50);
    poly(ctx, [[8, 44], [50, 14], [56, 46]], vgrad(ctx, 14, 46, ['#e8b04a', '#c47a22']), OUT, 2.2);
    for (let i = 0; i < 8; i++) { const t = i / 8; line(ctx, 8 + (56 - 8) * t, 44 + 2 * t, 9 + (56 - 8) * t, 48 + 2 * t, '#8a4a12', 1.6); }
    poly(ctx, [[14, 42], [46, 20], [49, 40]], rgba('#fff3c4', 0.25), null);
  });
  icon('coffee', (ctx) => {
    ell(ctx, 32, 52, 24, 7, vgrad(ctx, 45, 59, ['#ffffff', '#cfd8dc']), OUT, 1.8);
    poly(ctx, [[16, 26], [48, 26], [44, 50], [20, 50]], vgrad(ctx, 26, 50, ['#ffffff', '#e0e0e0']), OUT, 2);
    ell(ctx, 32, 26, 16, 5, '#6d3d1f', OUT, 1.8);
    ell(ctx, 30, 25, 7, 2, rgba('#d7a86e', 0.8), null);
    ctx.lineWidth = 3.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(49, 36, 7, -1.2, 1.3); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(49, 36, 7, -1.2, 1.3); ctx.stroke();
    rr(ctx, 22, 34, 20, 6, 2, '#c62828', null);
    steam(ctx, 24, 18);
  });
  icon('puri', (ctx) => { // two puffed round puris
    plate(ctx, 32, 50);
    [[24, 38, 15], [38, 34, 16]].forEach(([x, y, r]) => {
      ell(ctx, x, y, r, r * 0.8, vgrad(ctx, y - r, y + r, ['#f7cd6b', '#d9952e']), OUT, 2);
      ell(ctx, x - r * 0.3, y - r * 0.3, r * 0.35, r * 0.2, 'rgba(255,250,220,0.6)', null);
      crumbs(ctx, x - r * 0.6, y - r * 0.4, r * 1.2, r * 0.8, '#a8641c', `p${x}`);
    });
  });
  icon('jhalmuri', (ctx) => { // paper cone of puffed rice
    poly(ctx, [[14, 20], [50, 20], [32, 60]], vgrad(ctx, 20, 60, ['#fff8e1', '#e6d3a8']), OUT, 2);
    for (let y = 26; y < 52; y += 6) line(ctx, 18 + (y - 20) * 0.45, y, 46 - (y - 20) * 0.45, y, 'rgba(60,60,60,0.35)', 1);
    const R = rng('muri');
    for (let i = 0; i < 40; i++) ell(ctx, 16 + R() * 32, 12 + R() * 10, 2.6, 1.8, ['#fff3d6', '#f5e0b0', '#ffffff'][i % 3], 'rgba(120,90,40,0.5)', 0.8);
    ell(ctx, 22, 14, 3, 2, '#e53935', null); ell(ctx, 40, 16, 3, 2, '#ef6c00', null);
    ctx.lineWidth = 3; ctx.strokeStyle = '#2e7d32'; ctx.beginPath(); ctx.moveTo(36, 10); ctx.quadraticCurveTo(46, 4, 52, 10); ctx.stroke(); // green chilli
    ell(ctx, 28, 13, 2.5, 1.5, '#43a047', null);
  });
  icon('fuchka', (ctx) => { // plate of hollow puris + tamarind water
    plate(ctx, 30, 48, 26, 10);
    [[18, 40], [32, 36], [44, 42]].forEach(([x, y]) => {
      ell(ctx, x, y, 9, 8, vgrad(ctx, y - 8, y + 8, ['#f5c46a', '#c98a2c']), OUT, 1.8);
      ell(ctx, x, y - 3, 4, 2.5, '#5d3a1a', null);
    });
    rr(ctx, 46, 16, 14, 20, 3, vgrad(ctx, 16, 36, ['rgba(220,240,255,0.7)', 'rgba(160,190,210,0.7)']), OUT, 1.6);
    rr(ctx, 47, 24, 12, 11, 2, '#7a4a1e', null);
    ell(ctx, 20, 30, 2.5, 2, '#43a047', null); ell(ctx, 30, 28, 2, 1.6, '#fdd835', null);
  });
  icon('coldcoffee', (ctx) => { // tall glass, ice, cream, straw
    line(ctx, 38, 4, 30, 22, '#e53935', 4); line(ctx, 38, 4, 30, 22, '#ffffff', 1.5);
    poly(ctx, [[18, 14], [46, 14], [42, 58], [22, 58]], 'rgba(230,245,255,0.55)', OUT, 2);
    poly(ctx, [[20, 24], [44, 24], [42, 56], [22, 56]], vgrad(ctx, 24, 56, ['#c8a27a', '#8a5a34']), null);
    poly(ctx, [[20, 18], [44, 18], [44, 26], [20, 26]], '#fff8ee', null);
    rr(ctx, 24, 30, 8, 8, 2, 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0.9)', 1);
    rr(ctx, 33, 36, 8, 8, 2, 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0.9)', 1);
    line(ctx, 22, 18, 24, 54, 'rgba(255,255,255,0.55)', 2.5);
    ell(ctx, 32, 16, 13, 4, '#fff8ee', OUT, 1.6);
  });
  icon('mughlai', (ctx) => { // square folded paratha, cut, with egg filling + salad
    plate(ctx, 32, 48, 28, 11);
    rr(ctx, 10, 24, 22, 22, 4, vgrad(ctx, 24, 46, ['#f2c46a', '#c9862c']), OUT, 2);
    rr(ctx, 33, 22, 22, 22, 4, vgrad(ctx, 22, 44, ['#f2c46a', '#c9862c']), OUT, 2);
    rr(ctx, 30, 26, 5, 16, 1, '#fff59d', null); // egg inside the cut
    ell(ctx, 32, 33, 2, 2, '#ff8f00', null);
    crumbs(ctx, 12, 26, 18, 18, '#8a4a12', 'm1'); crumbs(ctx, 35, 24, 18, 18, '#8a4a12', 'm2');
    ell(ctx, 14, 52, 5, 2.5, '#e53935', OUT, 1); ell(ctx, 50, 52, 5, 2.5, '#66bb6a', OUT, 1); ell(ctx, 22, 54, 3, 2, '#ffffff', OUT, 1);
  });

  // ---------------------------------------------------------------- snack table + 2 plastic chairs + umbrella
  canvasTex(scene, 'snacktable', 110, 120, (ctx) => {
    softShadow(ctx, 55, 112, 44, 8, 0.4);
    line(ctx, 55, 20, 55, 96, '#5d4037', 3.5);
    // umbrella
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI + (i / 6) * Math.PI; const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
      poly(ctx, [[55, 6], [55 + Math.cos(a0) * 54, 30 + Math.sin(a0) * -4], [55 + Math.cos(a1) * 54, 30 + Math.sin(a1) * -4]], i % 2 ? '#fafafa' : '#e53935', OUT, 1.6);
    }
    // table
    rr(ctx, 14, 74, 82, 12, 4, vgrad(ctx, 74, 86, ['#81d4fa', '#29b6f6']), OUT, 2);
    rr(ctx, 22, 86, 5, 22, 1, '#0288d1', OUT, 1.2); rr(ctx, 83, 86, 5, 22, 1, '#0288d1', OUT, 1.2);
    // things on it
    ell(ctx, 40, 72, 10, 3, '#fff', OUT, 1.2); ell(ctx, 70, 72, 6, 2.5, '#fff', OUT, 1.2);
    rr(ctx, 66, 62, 9, 11, 2, '#fff', OUT, 1.2);
    ell(ctx, 52, 70, 4, 3, '#e65100', null); // a tissue box / chutney
  });
  canvasTex(scene, 'chair', 44, 60, (ctx) => {
    softShadow(ctx, 22, 56, 16, 4, 0.35);
    rr(ctx, 8, 8, 28, 26, 6, vgrad(ctx, 8, 34, ['#ef5350', '#c62828']), OUT, 2);
    for (let k = 0; k < 3; k++) rr(ctx, 13 + k * 7, 14, 4, 14, 2, 'rgba(0,0,0,0.25)', null);
    rr(ctx, 5, 32, 34, 9, 3, '#e53935', OUT, 2);
    rr(ctx, 8, 40, 5, 16, 1, '#b71c1c', OUT, 1.2); rr(ctx, 31, 40, 5, 16, 1, '#b71c1c', OUT, 1.2);
  });

  // ---------------------------------------------------------------- river boat (নৌকা)
  canvasTex(scene, 'boat', 220, 90, (ctx) => {
    ctx.beginPath(); ctx.moveTo(6, 40); ctx.quadraticCurveTo(110, 96, 214, 40); ctx.quadraticCurveTo(110, 66, 6, 40); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 40, 80, ['#8d5a33', '#5d3a1f']); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    // hood (ছই)
    ctx.beginPath(); ctx.moveTo(70, 52); ctx.quadraticCurveTo(110, 4, 150, 52); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 14, 52, ['#c9a46c', '#8a6a3a']); ctx.fill(); ctx.stroke();
    for (let x = 80; x < 150; x += 9) line(ctx, x, 50, 110 + (x - 110) * 0.6, 20, 'rgba(60,40,20,0.4)', 1.5);
    line(ctx, 190, 42, 214, 6, '#5d4037', 3); // oar
  });

  // ---------------------------------------------------------------- brick boundary wall (godown compound)
  canvasTex(scene, 'wallH', 120, 54, (ctx) => {
    ctx.fillStyle = vgrad(ctx, 8, 54, ['#b0573c', '#7f3a26']); ctx.fillRect(0, 8, 120, 46);
    for (let y = 10; y < 54; y += 9) for (let x = ((y / 9) % 2) * 10 - 10; x < 120; x += 20) rr(ctx, x + 1, y, 18, 7, 1, shade('#a24e36', ((x * 7 + y) % 5 - 2) * 0.05), null);
    rr(ctx, -2, 2, 124, 10, 2, '#cfc6bd', OUT, 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(0, 8, 120, 46);
    // broken glass on top
    for (let x = 4; x < 120; x += 9) poly(ctx, [[x, 3], [x + 3, -2 + (x % 3)], [x + 6, 3]], rgba('#a5d6a7', 0.9), null);
  });
  canvasTex(scene, 'wallV', 22, 120, (ctx) => {
    ctx.fillStyle = hgrad(ctx, 0, 22, ['#9c4a33', '#7f3a26']); ctx.fillRect(4, 0, 14, 120);
    for (let y = 0; y < 120; y += 9) line(ctx, 4, y, 18, y, 'rgba(0,0,0,0.25)', 1.2);
    rr(ctx, 2, 0, 18, 120, 2, null, OUT, 2);
    ctx.fillStyle = '#cfc6bd'; ctx.fillRect(4, 0, 14, 6);
  });
  canvasTex(scene, 'gatepost', 40, 110, (ctx) => {
    rr(ctx, 6, 10, 28, 100, 3, vgrad(ctx, 10, 110, ['#d7ccc8', '#a1887f']), OUT, 2);
    rr(ctx, 2, 2, 36, 14, 3, '#efebe9', OUT, 2);
  });
  canvasTex(scene, 'drum', 40, 54, (ctx) => {
    softShadow(ctx, 20, 50, 16, 4, 0.35);
    rr(ctx, 4, 6, 32, 44, 5, hgrad(ctx, 4, 36, ['#1e88e5', '#1565c0', '#0d47a1']), OUT, 2);
    line(ctx, 4, 18, 36, 18, 'rgba(0,0,0,0.35)', 2); line(ctx, 4, 36, 36, 36, 'rgba(0,0,0,0.35)', 2);
    ell(ctx, 20, 7, 15, 4, '#1976d2', OUT, 1.5);
  });
  canvasTex(scene, 'bamboo', 120, 230, (ctx) => {
    softShadow(ctx, 60, 222, 46, 8, 0.4);
    const R = rng('bamboo');
    for (let i = 0; i < 9; i++) {
      const x = 22 + i * 10 + R() * 6; const top = 10 + R() * 40; const lean = (R() - 0.5) * 30;
      ctx.strokeStyle = shade('#7cb342', (R() - 0.5) * 0.3); ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x, 222); ctx.quadraticCurveTo(x, 120, x + lean, top); ctx.stroke();
      for (let y = 200; y > top + 20; y -= 26) line(ctx, x - 3 + lean * (1 - y / 222), y, x + 3 + lean * (1 - y / 222), y, '#33691e', 2);
    }
    for (let i = 0; i < 60; i++) { const x = 10 + R() * 100; const y = 10 + R() * 140; ell(ctx, x, y, 9, 3, shade('#689f38', (R() - 0.5) * 0.4), 'rgba(30,60,10,0.5)', 1); }
  });

  // ---------------------------------------------------------------- weapons + fight fx
  canvasTex(scene, 'pistol', 60, 34, (ctx) => {
    // grip (wood panels), angled back
    poly(ctx, [[8, 15], [24, 15], [21, 32], [6, 32]], '#3a3f46', OUT, 2);
    poly(ctx, [[10, 17], [22, 17], [20, 29], [9, 29]], hgrad(ctx, 9, 22, ['#8d6e63', '#5d4037']), null);
    for (let i = 0; i < 4; i++) line(ctx, 11 + i * 0.4, 19 + i * 2.6, 20 - i * 0.3, 19 + i * 2.6, 'rgba(0,0,0,0.25)', 1);
    // trigger guard + trigger
    ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(24, 16); ctx.quadraticCurveTo(26, 25, 33, 17); ctx.stroke();
    line(ctx, 27, 16, 26.5, 21, '#222', 2);
    // frame under the slide
    rr(ctx, 20, 13, 30, 5, 2, '#30343a', OUT, 1.6);
    // slide with serrations and a shine
    rr(ctx, 5, 5, 53, 10, 2.5, vgrad(ctx, 5, 15, ['#9aa3ad', '#5f6670', '#3a3f46']), OUT, 2);
    for (let x = 9; x < 19; x += 2.5) line(ctx, x, 7, x, 13, 'rgba(0,0,0,0.35)', 1);
    line(ctx, 20, 7, 55, 7, 'rgba(255,255,255,0.45)', 1.5);
    // ejection port, sights, muzzle
    rr(ctx, 30, 6.5, 9, 3.5, 1, '#1d2126', null);
    rr(ctx, 54, 3, 3, 3, 0.5, '#2b2f35', null);
    rr(ctx, 7, 3, 4, 3, 0.5, '#2b2f35', null);
    ell(ctx, 57.5, 10, 1.4, 2.4, '#111', null);
    // little hand (skin) gripping it
    ell(ctx, 15, 19, 6.5, 5.5, '#c68642', OUT, 1.6);
    ell(ctx, 13, 17.5, 2.2, 1.6, 'rgba(255,255,255,0.35)', null);
  });
  canvasTex(scene, 'bullet', 34, 8, (ctx) => {
    rr(ctx, 0, 2, 30, 4, 2, hgrad(ctx, 0, 30, ['rgba(255,214,79,0)', 'rgba(255,224,130,0.8)', '#fffde7']), null);
    ell(ctx, 29, 4, 4, 2.6, '#fff8e1', '#ffb300', 1.2);
  });
  canvasTex(scene, 'casing', 6, 10, (ctx) => {
    rr(ctx, 1, 1, 4, 8, 1, hgrad(ctx, 1, 5, ['#ffe082', '#c79100']), '#6d4c00', 0.8);
  });
  canvasTex(scene, 'puff', 40, 40, (ctx) => {
    ell(ctx, 20, 22, 14, 10, 'rgba(190,180,165,0.75)', null);
    ell(ctx, 13, 17, 8, 7, 'rgba(215,205,190,0.8)', null);
    ell(ctx, 27, 16, 7, 6, 'rgba(215,205,190,0.7)', null);
  });
  canvasTex(scene, 'reticle', 56, 56, (ctx) => {
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.arc(28, 28, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(28, 28, 14, 0, Math.PI * 2); ctx.stroke();
    [[28, 4, 28, 16], [28, 40, 28, 52], [4, 28, 16, 28], [40, 28, 52, 28]].forEach(([a, b, c, d]) => { line(ctx, a, b, c, d, 'rgba(0,0,0,0.55)', 4.5); line(ctx, a, b, c, d, '#ffffff', 2.2); });
    ell(ctx, 28, 28, 2, 2, '#ffffff', 'rgba(0,0,0,0.6)', 1);
  });
  canvasTex(scene, 'ebullet', 18, 18, (ctx) => {
    ell(ctx, 9, 9, 8, 8, 'rgba(255,82,82,0.35)', null);
    ell(ctx, 9, 9, 5, 5, '#ff5252', '#ffffff', 1.5);
  });
  canvasTex(scene, 'flash', 48, 40, (ctx) => {
    // forward-pointing cone with side spikes (origin is the centre; drawn pointing right)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2; const r = i === 0 ? 24 : i % 2 ? 9 : 15;
      poly(ctx, [[20, 20], [20 + Math.cos(a - 0.35) * 6, 20 + Math.sin(a - 0.35) * 6], [20 + Math.cos(a) * r, 20 + Math.sin(a) * r], [20 + Math.cos(a + 0.35) * 6, 20 + Math.sin(a + 0.35) * 6]], i === 0 ? '#ffb300' : '#ffeb3b', null);
    }
    ell(ctx, 22, 20, 9, 6, '#fff59d', null);
    ell(ctx, 21, 20, 5, 4, '#ffffff', null);
  });
  canvasTex(scene, 'bottle', 20, 46, (ctx) => {
    rr(ctx, 7, 2, 6, 12, 2, '#2e7d32', OUT, 1.5);
    rr(ctx, 3, 12, 14, 32, 4, vgrad(ctx, 12, 44, ['#66bb6a', '#1b5e20']), OUT, 1.8);
    line(ctx, 6, 16, 6, 38, 'rgba(255,255,255,0.5)', 2);
    rr(ctx, 4, 24, 12, 8, 1, '#fff59d', null);
  });
  canvasTex(scene, 'shard', 8, 8, (ctx) => { poly(ctx, [[0, 8], [4, 0], [8, 6]], '#81c784', null); });
  canvasTex(scene, 'lowwall', 220, 50, (ctx) => {
    softShadow(ctx, 110, 46, 104, 6, 0.35);
    ctx.fillStyle = vgrad(ctx, 14, 46, ['#bcaaa4', '#8d6e63']); ctx.fillRect(4, 14, 212, 32);
    for (let x = 4; x < 216; x += 24) line(ctx, x, 14, x, 46, 'rgba(0,0,0,0.2)', 1.5);
    rr(ctx, 0, 8, 220, 10, 2, '#d7ccc8', OUT, 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(4, 14, 212, 32);
  });
  canvasTex(scene, 'heart', 32, 30, (ctx) => {
    ctx.beginPath(); ctx.moveTo(16, 27); ctx.bezierCurveTo(-6, 12, 4, -4, 16, 8); ctx.bezierCurveTo(28, -4, 38, 12, 16, 27); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 0, 28, ['#ff6b6b', '#d32f2f']); ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.stroke();
    ell(ctx, 10, 9, 3.5, 2.5, 'rgba(255,255,255,0.7)', null);
  });
  canvasTex(scene, 'heart0', 32, 30, (ctx) => {
    ctx.beginPath(); ctx.moveTo(16, 27); ctx.bezierCurveTo(-6, 12, 4, -4, 16, 8); ctx.bezierCurveTo(28, -4, 38, 12, 16, 27); ctx.closePath();
    ctx.fillStyle = 'rgba(40,30,50,0.85)'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#888'; ctx.stroke();
  });
  canvasTex(scene, 'crosshair', 48, 48, (ctx) => {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(24, 24, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(24, 24, 15, 0, Math.PI * 2); ctx.stroke();
    [[24, 2, 24, 13], [24, 35, 24, 46], [2, 24, 13, 24], [35, 24, 46, 24]].forEach(([a, b, c, d]) => { line(ctx, a, b, c, d, '#fff', 4); line(ctx, a, b, c, d, '#e53935', 2); });
  });
  canvasTex(scene, 'walkmark', 50, 26, (ctx) => {
    ell(ctx, 25, 13, 22, 10, null, '#ffffff', 3);
    ell(ctx, 25, 13, 12, 5, null, '#ffd54f', 3);
  });

  // ---------------------------------------------------------------- bicycle + motorbike (side + front)
  const wheel = (ctx, x, y, r, f, spoke = '#9e9e9e') => {
    ell(ctx, x, y, r, r, null, '#222', 4);
    ctx.strokeStyle = spoke; ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI + f * 0.5; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
    ell(ctx, x, y, 2.5, 2.5, '#555', null);
  };
  const sheet2 = (key, w, h, draw) => {
    const tex = canvasTex(scene, key, w * 2, h, (ctx) => { for (let f = 0; f < 2; f++) { ctx.save(); ctx.translate(f * w, 0); draw(ctx, f); ctx.restore(); } });
    if (!tex.has('f0')) { tex.add('f0', 0, 0, 0, w, h); tex.add('f1', 0, w, 0, w, h); }
    if (!scene.anims.exists(`${key}_go`)) scene.anims.create({ key: `${key}_go`, frames: [{ key, frame: 'f0' }, { key, frame: 'f1' }], frameRate: 8, repeat: -1 });
  };
  // side views face RIGHT
  sheet2('cycle', 96, 70, (ctx, f) => {
    softShadow(ctx, 48, 64, 40, 5, 0.35);
    wheel(ctx, 20, 50, 15, f); wheel(ctx, 76, 50, 15, f);
    ctx.strokeStyle = '#1565c0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 50); ctx.lineTo(40, 50); ctx.lineTo(66, 28); ctx.lineTo(36, 28); ctx.lineTo(40, 50); ctx.moveTo(36, 28); ctx.lineTo(20, 50); ctx.moveTo(66, 28); ctx.lineTo(76, 50); ctx.stroke();
    line(ctx, 66, 28, 64, 16, '#424242', 3); line(ctx, 58, 16, 70, 14, '#424242', 3);
    rr(ctx, 30, 22, 14, 5, 2, '#212121', OUT, 1.2); // saddle
    rr(ctx, 6, 36, 22, 5, 2, '#9e9e9e', OUT, 1); // carrier
    line(ctx, 40, 50, 40 + Math.cos(f * Math.PI) * 7, 50 + Math.sin(f * Math.PI) * 7, '#333', 3); // pedal
  });
  sheet2('bike', 120, 76, (ctx, f) => {
    softShadow(ctx, 60, 70, 50, 6, 0.4);
    wheel(ctx, 24, 54, 17, f, '#bdbdbd'); wheel(ctx, 96, 54, 17, f, '#bdbdbd');
    ell(ctx, 24, 54, 8, 8, '#9e9e9e', OUT, 1.5); ell(ctx, 96, 54, 8, 8, '#9e9e9e', OUT, 1.5);
    poly(ctx, [[30, 46], [86, 46], [96, 54], [72, 58], [44, 58]], '#424242', OUT, 2); // engine block
    rr(ctx, 52, 44, 26, 12, 3, '#757575', OUT, 1.5);
    poly(ctx, [[46, 30], [82, 26], [88, 40], [50, 42]], vgrad(ctx, 26, 42, ['#ef5350', '#b71c1c']), OUT, 2); // tank
    rr(ctx, 24, 32, 30, 9, 4, '#212121', OUT, 1.5); // seat
    poly(ctx, [[10, 38], [30, 36], [28, 44], [12, 46]], '#b71c1c', OUT, 1.8); // rear mudguard
    line(ctx, 88, 34, 96, 54, '#9e9e9e', 4); line(ctx, 84, 18, 92, 30, '#424242', 3.5);
    ell(ctx, 100, 32, 5, 5, '#fff59d', OUT, 1.5); // headlight
    rr(ctx, 34, 56, 30, 4, 2, '#bdbdbd', OUT, 1); // exhaust
    if (f) ell(ctx, 30, 58, 3, 3, 'rgba(200,200,200,0.6)', null);
  });
  // front/back views (narrow)
  canvasTex(scene, 'cycle_front', 40, 70, (ctx) => {
    softShadow(ctx, 20, 64, 10, 4, 0.35);
    rr(ctx, 17, 34, 6, 30, 3, '#222', OUT, 1.2);
    line(ctx, 20, 30, 20, 50, '#1565c0', 4);
    line(ctx, 6, 20, 34, 20, '#424242', 3.5); line(ctx, 20, 20, 20, 30, '#424242', 3);
    rr(ctx, 15, 24, 10, 6, 2, '#212121', OUT, 1);
  });
  canvasTex(scene, 'bike_front', 50, 76, (ctx) => {
    softShadow(ctx, 25, 70, 13, 5, 0.4);
    rr(ctx, 19, 38, 12, 32, 5, '#222', OUT, 1.5);
    rr(ctx, 13, 28, 24, 18, 6, '#b71c1c', OUT, 2);
    line(ctx, 4, 18, 46, 18, '#424242', 4); line(ctx, 25, 18, 25, 28, '#424242', 3);
    ell(ctx, 25, 34, 6, 6, '#fff59d', OUT, 1.5);
  });

  // ---------------------------------------------------------------- crates stack for the godown yard
  canvasTex(scene, 'cratestack', 110, 100, (ctx) => {
    softShadow(ctx, 55, 94, 50, 7, 0.4);
    const box = (x, y, w, h) => { rr(ctx, x, y, w, h, 2, vgrad(ctx, y, y + h, ['#c9a06a', '#9c7442']), OUT, 2); line(ctx, x, y, x + w, y + h, 'rgba(60,40,20,0.5)', 2); line(ctx, x + w, y, x, y + h, 'rgba(60,40,20,0.5)', 2); };
    box(8, 52, 46, 40); box(56, 52, 46, 40); box(30, 12, 46, 40);
    ctx.fillStyle = '#c62828'; ctx.font = '700 12px sans-serif'; ctx.fillText('X', 47, 36);
  });
}
