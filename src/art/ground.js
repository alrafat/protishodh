import { canvasTex, shade, rgba, ell, rng, vgrad } from './util.js';
import { WORLD, ROADS, SIDEWALKS, LANES, ZEBRAS, ZONES, PONDS, PATHS, RIVER, BRIDGES, RAIL, GHATS, BUILDINGS, FILLER } from '../data/map.js';

// The whole ground is painted into a few big chunk textures (grass, fields, roads, ponds...).
export const CHUNK = { w: 800, h: 800 };

const inter = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function grass(ctx, cx, cy, R) {
  ctx.fillStyle = '#6aa84f';
  ctx.fillRect(cx, cy, CHUNK.w, CHUNK.h);
  for (let i = 0; i < 70; i++) {
    const x = cx + R() * CHUNK.w; const y = cy + R() * CHUNK.h; const r = 40 + R() * 140;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = R() > 0.5 ? '#7cbc5a' : '#5a9440';
    g.addColorStop(0, rgba(c, 0.45)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4200; i++) {
    const x = cx + R() * CHUNK.w; const y = cy + R() * CHUNK.h;
    ctx.strokeStyle = ['#4f8a36', '#86c463', '#5e9c44', '#9ad374'][Math.floor(R() * 4)];
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R() * 4 - 2, y - 4 - R() * 4); ctx.stroke();
  }
  for (let i = 0; i < 70; i++) ell(ctx, cx + R() * CHUNK.w, cy + R() * CHUNK.h, 2, 2, ['#fff59d', '#ffffff', '#f48fb1'][i % 3], null);
}

function softRect(ctx, z, fill, edge, R) {
  ctx.save();
  ctx.shadowColor = edge; ctx.shadowBlur = 18;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 26); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 26); ctx.clip();
  for (let i = 0; i < (z.w * z.h) / 600; i++) {
    ell(ctx, z.x + R() * z.w, z.y + R() * z.h, 1 + R() * 2.5, 1 + R() * 1.6, rgba(R() > 0.5 ? '#ffffff' : '#3b2a1a', 0.12 + R() * 0.12), null);
  }
  ctx.restore();
}

function paddy(ctx, z, R) {
  const plotW = 150; const plotH = 105;
  for (let py = z.y; py < z.y + z.h - 10; py += plotH) {
    for (let px = z.x; px < z.x + z.w - 10; px += plotW) {
      const w = Math.min(plotW, z.x + z.w - px) - 10; const h = Math.min(plotH, z.y + z.h - py) - 10;
      ctx.fillStyle = '#8a6a44'; ctx.beginPath(); ctx.roundRect(px - 4, py - 4, w + 8, h + 8, 8); ctx.fill();
      ctx.fillStyle = vgrad(ctx, py, py + h, ['#7fb069', '#6a9f58']);
      ctx.beginPath(); ctx.roundRect(px, py, w, h, 6); ctx.fill();
      ctx.fillStyle = rgba('#bfe3ff', 0.18); ctx.fillRect(px + 4, py + 4, w * 0.5, 6);
      ctx.strokeStyle = '#3f7d2a'; ctx.lineWidth = 2;
      for (let yy = py + 8; yy < py + h - 4; yy += 11) {
        for (let xx = px + 6 + ((yy / 11) % 2) * 5; xx < px + w - 4; xx += 10) {
          ctx.beginPath(); ctx.moveTo(xx, yy + 4); ctx.lineTo(xx - 2, yy - 2); ctx.moveTo(xx, yy + 4); ctx.lineTo(xx + 2, yy - 2); ctx.stroke();
        }
      }
    }
  }
}

function plaza(ctx, z, R) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 20); ctx.clip();
  // old-town plaza: red brick; the haat: packed sandy tiles; new-town squares: grey-beige stone
  const isNew = z.x >= 4800 || z.y >= 3000;
  const [base, tile, rim] = z.haat ? ['#bba27e', '#c9ad84', '#8a7050'] : isNew ? ['#a9a196', '#bdb3a4', '#6f675c'] : ['#b6876a', '#b0664a', '#7a4a34'];
  ctx.fillStyle = base; ctx.fillRect(z.x, z.y, z.w, z.h);
  for (let y = z.y; y < z.y + z.h; y += 14) {
    for (let x = z.x - ((y / 14) % 2) * 14; x < z.x + z.w; x += 28) {
      ctx.fillStyle = shade(tile, (R() - 0.5) * (isNew || z.haat ? 0.14 : 0.25));
      ctx.fillRect(x + 1, y + 1, 26, 12);
    }
  }
  const g = ctx.createRadialGradient(z.x + z.w / 2, z.y + z.h / 2, 50, z.x + z.w / 2, z.y + z.h / 2, z.w * 0.6);
  g.addColorStop(0, 'rgba(90,60,40,0.18)'); g.addColorStop(1, 'rgba(90,60,40,0)');
  ctx.fillStyle = g; ctx.fillRect(z.x, z.y, z.w, z.h);
  ctx.restore();
  ctx.strokeStyle = rim; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 20); ctx.stroke();
}

function park(ctx, z, R) {
  ctx.save();
  ctx.shadowColor = '#3d6b2c'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#5f9d43'; ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 30); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 30); ctx.clip();
  for (let i = 0; i < z.w * z.h / 300; i++) {
    const x = z.x + R() * z.w; const y = z.y + R() * z.h;
    ctx.strokeStyle = R() > 0.5 ? '#4d8a35' : '#79b85a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 5); ctx.stroke();
  }
  ctx.restore();
  // low hedge border
  ctx.strokeStyle = '#2f6b22'; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(z.x + 5, z.y + 5, z.w - 10, z.h - 10, 26); ctx.stroke();
}

function pond(ctx, p, R) {
  const blobPath = (s) => {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.2) {
      const wob = 1 + Math.sin(a * 3 + p.x) * 0.06 + Math.cos(a * 5 + p.y) * 0.04;
      const x = p.x + Math.cos(a) * p.rx * wob * s; const y = p.y + Math.sin(a) * p.ry * wob * s;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };
  blobPath(1.12); ctx.fillStyle = '#7d6142'; ctx.fill();
  blobPath(1.04); ctx.fillStyle = '#5c8a8a'; ctx.fill();
  blobPath(1);
  const g = ctx.createRadialGradient(p.x - p.rx * 0.2, p.y - p.ry * 0.3, 10, p.x, p.y, p.rx);
  g.addColorStop(0, '#4fa3b5'); g.addColorStop(0.7, '#2b7a8c'); g.addColorStop(1, '#1f5f70');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const x = p.x + (R() - 0.5) * p.rx * 1.3; const y = p.y + (R() - 0.5) * p.ry * 1.2;
    ctx.beginPath(); ctx.ellipse(x, y, 14 + R() * 20, 3, 0, 0, Math.PI); ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = R() * Math.PI * 2; const d = 0.55 + R() * 0.35;
    const x = p.x + Math.cos(a) * p.rx * d; const y = p.y + Math.sin(a) * p.ry * d;
    ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 9, 0.4, Math.PI * 2 - 0.1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 1.2; ctx.stroke();
    if (i % 3 === 0) ell(ctx, x + 3, y - 3, 4, 3.5, '#f48fb1', '#ad1457', 1);
  }
  if (p.ghat) {
    for (let s = 0; s < 4; s++) {
      ctx.fillStyle = shade('#b0664a', -s * 0.08);
      ctx.fillRect(p.x - 40 + s * 2, p.y - p.ry * 1.1 + s * 9, 80 - s * 4, 10);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(p.x - 40 + s * 2, p.y - p.ry * 1.1 + s * 9, 80 - s * 4, 10);
    }
  }
}

function yard(ctx, z, R) {
  ctx.fillStyle = '#9e9a92'; ctx.fillRect(z.x, z.y, z.w, z.h);
  for (let i = 0; i < z.w * z.h / 900; i++) { ctx.fillStyle = rgba(R() > 0.5 ? '#ffffff' : '#3a3530', 0.08 + R() * 0.08); ctx.fillRect(z.x + R() * z.w, z.y + R() * z.h, 3 + R() * 8, 2 + R() * 5); }
  ctx.strokeStyle = 'rgba(60,55,50,0.35)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) { let x = z.x + R() * z.w; let y = z.y + R() * z.h; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R() * 30 - 15; y += R() * 30 - 15; ctx.lineTo(x, y); } ctx.stroke(); }
  for (let i = 0; i < 8; i++) ell(ctx, z.x + 60 + R() * (z.w - 120), z.y + 60 + R() * (z.h - 120), 30 + R() * 40, 10 + R() * 12, rgba('#5a6b7a', 0.45), null); // puddles
  for (let y = z.y; y < z.y + z.h; y += 120) { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(z.x, y, z.w, 3); }
}

// bank wobble (same function used for painting, the map and collisions)
export const bankN = (x) => RIVER.y + Math.sin(x / 170) * 10 + Math.sin(x / 61) * 4;
export const bankS = (x) => RIVER.y + RIVER.h + Math.sin(x / 150 + 2) * 10 + Math.cos(x / 53) * 4;

function river(ctx, box, R) {
  if (box.y > RIVER.y + RIVER.h + 60 || box.y + box.h < RIVER.y - 60) return;
  const x0 = box.x - 20; const x1 = box.x + box.w + 20;
  const band = (offN, offS, fill) => {
    ctx.beginPath(); ctx.moveTo(x0, bankN(x0) + offN);
    for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, bankN(x) + offN);
    for (let x = x1; x >= x0; x -= 20) ctx.lineTo(x, bankS(x) + offS);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  band(-22, 22, '#8a6b45');   // muddy banks
  band(-10, 10, '#6f8f6a');
  band(0, 0, vgrad(ctx, RIVER.y, RIVER.y + RIVER.h, ['#3f8fa6', '#2c7891', '#235f78', '#2c7891']));
  // flowing ripples + light streaks
  ctx.lineWidth = 2;
  for (let i = 0; i < box.w / 14; i++) {
    const x = box.x + R() * box.w; const y = RIVER.y + 20 + R() * (RIVER.h - 40);
    ctx.strokeStyle = rgba('#ffffff', 0.12 + R() * 0.18);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 4, x + 28 + R() * 20, y); ctx.stroke();
  }
  for (let i = 0; i < box.w / 60; i++) { // reeds + water hyacinth
    const x = box.x + R() * box.w; const top = R() > 0.5;
    const y = top ? bankN(x) + 6 : bankS(x) - 6;
    if (R() > 0.5) { ctx.strokeStyle = '#4e7d2c'; ctx.lineWidth = 2; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + k * 3, y); ctx.lineTo(x + k * 3 + R() * 6 - 3, y - 14 - R() * 10); ctx.stroke(); } }
    else { ell(ctx, x, y + (top ? 10 : -10), 10, 6, '#4caf50', '#2e7d32', 1.2); ell(ctx, x + 4, y + (top ? 7 : -13), 3.5, 3, '#ce93d8', null); }
  }
  for (const g of GHATS) {
    const yb = g.side === 'n' ? bankN(g.x) : bankS(g.x);
    for (let k = 0; k < 5; k++) {
      const y = g.side === 'n' ? yb - 26 + k * 11 : yb + 22 - k * 11;
      ctx.fillStyle = shade('#c27a5a', -k * 0.07); ctx.fillRect(g.x - 50 + k * 3, y, 100 - k * 6, 12);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(g.x - 50 + k * 3, y, 100 - k * 6, 12);
    }
  }
}

function bridge(ctx, B) {
  const V_ROAD = ROADS.find((r) => r.id === B.road);
  const x = B.x; const w = B.w; const y0 = RIVER.y - 40; const y1 = RIVER.y + RIVER.h + 40;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 8, y0 + 10, w, y1 - y0); // shadow on the water
  ctx.fillStyle = vgrad(ctx, y0, y1, ['#9e9e9e', '#8a8a8a']); ctx.fillRect(x, y0, w, y1 - y0);
  ctx.fillStyle = '#4b5059'; ctx.fillRect(V_ROAD.x, y0, V_ROAD.w, y1 - y0);
  ctx.fillStyle = 'rgba(245,245,240,0.85)';
  for (let y = y0 + 10; y < y1; y += 90) ctx.fillRect(V_ROAD.x + V_ROAD.w / 2 - 3, y, 6, 50);
  // railings
  [x + 4, x + w - 12].forEach((rx) => {
    ctx.fillStyle = '#e0e0e0'; ctx.fillRect(rx, y0, 8, y1 - y0);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.strokeRect(rx, y0, 8, y1 - y0);
    for (let y = y0; y < y1; y += 26) { ctx.fillStyle = '#c62828'; ctx.fillRect(rx - 1, y, 10, 8); }
  });
}

function dirtPath(ctx, path) {
  const draw = (w, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(path.pts[0][0], path.pts[0][1]);
    for (let i = 1; i < path.pts.length - 1; i++) {
      const [x1, y1] = path.pts[i]; const [x2, y2] = path.pts[i + 1];
      ctx.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2);
    }
    const last = path.pts[path.pts.length - 1]; ctx.lineTo(last[0], last[1]); ctx.stroke();
  };
  draw(path.w + 10, 'rgba(90,70,40,0.35)');
  draw(path.w, '#c9a46c');
  draw(path.w * 0.45, 'rgba(255,240,200,0.18)');
}

function sidewalk(ctx, s, R) {
  ctx.fillStyle = '#bdb6aa'; ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.strokeStyle = 'rgba(80,70,60,0.35)'; ctx.lineWidth = 1;
  const t = 20;
  for (let x = s.x; x < s.x + s.w; x += t) { ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x, s.y + s.h); ctx.stroke(); }
  for (let y = s.y; y < s.y + s.h; y += t) { ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x + s.w, y); ctx.stroke(); }
  for (let i = 0; i < s.w * s.h / 500; i++) {
    ctx.fillStyle = rgba(R() > 0.5 ? '#ffffff' : '#4a4036', 0.08);
    ctx.fillRect(s.x + Math.floor(R() * s.w / t) * t + 1, s.y + Math.floor(R() * s.h / t) * t + 1, t - 2, t - 2);
  }
}

function road(ctx, r, R) {
  ctx.fillStyle = '#4b5059'; ctx.fillRect(r.x, r.y, r.w, r.h);
  for (let i = 0; i < r.w * r.h / 60; i++) {
    ctx.fillStyle = rgba(R() > 0.5 ? '#9aa0aa' : '#2c3036', 0.35);
    ctx.fillRect(r.x + R() * r.w, r.y + R() * r.h, 1.5, 1.5);
  }
  for (let i = 0; i < r.w * r.h / 40000; i++) {
    const x = r.x + R() * r.w; const y = r.y + R() * r.h;
    ctx.fillStyle = rgba('#30343a', 0.5);
    ctx.beginPath(); ctx.roundRect(x, y, 30 + R() * 60, 16 + R() * 24, 6); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,30,34,0.6)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < r.w * r.h / 30000; i++) {
    let x = r.x + R() * r.w; let y = r.y + R() * r.h;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += R() * 14 - 7; y += R() * 14 - 7; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}

function curb(ctx, s, horizontal = s.dir === 'h') {
  ctx.fillStyle = '#e3ded3';
  if (horizontal) { ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(s.x, s.y + s.h, s.w, 3); ctx.fillStyle = '#e3ded3'; ctx.fillRect(s.x, s.y, s.w, 3); }
  else { ctx.fillRect(s.x, s.y, 3, s.h); ctx.fillRect(s.x + s.w - 3, s.y, 3, s.h); }
}

const isOverRiver = (y0, y1) => y1 > RIVER.y - 40 && y0 < RIVER.y + RIVER.h + 40;
// is (x,y) on another road than r? (intersections get no lane paint)
const onOther = (r, x, y, pad = 4) => ROADS.some((o) => o !== r && x > o.x - pad && x < o.x + o.w + pad && y > o.y - pad && y < o.y + o.h + pad);

function markings(ctx, box) {
  ctx.fillStyle = 'rgba(245,245,240,0.85)';
  for (const r of ROADS) {
    if (!inter(r, { x: box.x - 10, y: box.y - 10, w: box.w + 20, h: box.h + 20 })) continue;
    const hw = r.kind === 'highway';
    if (r.dir === 'h') {
      const cy = r.y + r.h / 2;
      for (let x = Math.max(r.x, box.x - 100); x < Math.min(r.x + r.w, box.x + box.w + 100); x += 90) {
        if (onOther(r, x, cy) || onOther(r, x + 50, cy)) continue;
        if (hw) { ctx.fillStyle = '#f2c230'; ctx.fillRect(x, cy - 5, 50, 3); ctx.fillRect(x, cy + 2, 50, 3); ctx.fillStyle = 'rgba(245,245,240,0.85)'; ctx.fillRect(x, r.y + r.h * 0.25 - 2, 40, 4); ctx.fillRect(x, r.y + r.h * 0.75 - 2, 40, 4); }
        else ctx.fillRect(x, cy - 3, 50, 6);
      }
      if (r.kind !== 'street') for (let x = Math.max(r.x, box.x - 20); x < Math.min(r.x + r.w, box.x + box.w + 20); x += 20) {
        if (onOther(r, x, r.y + 10) || onOther(r, x + 20, r.y + 10)) continue;
        ctx.fillRect(x, r.y + 8, 20, 3); ctx.fillRect(x, r.y + r.h - 11, 20, 3);
      }
    } else {
      const cx = r.x + r.w / 2;
      for (let y = Math.max(r.y, box.y - 100); y < Math.min(r.y + r.h, box.y + box.h + 100); y += 90) {
        if (onOther(r, cx, y) || onOther(r, cx, y + 50) || isOverRiver(y, y + 50)) continue;
        ctx.fillRect(cx - 3, y, 6, 50);
      }
    }
  }
  for (const z of ZEBRAS) {
    if (!inter(z, box)) continue;
    if (z.dir === 'v') for (let y = z.y + 8; y < z.y + z.h - 8; y += 18) ctx.fillRect(z.x, y, z.w, 10);
    else for (let x = z.x + 8; x < z.x + z.w - 8; x += 18) ctx.fillRect(x, z.y, 10, z.h);
  }
  // manholes
  [[700, 960], [2400, 960], [1665, 1700], [1665, 400], [5200, 960], [7300, 960], [6665, 3900], [3000, 4765]].forEach(([x, y]) => { ell(ctx, x, y, 14, 14, '#3a3d43', '#25272b', 2); ell(ctx, x, y, 9, 9, null, 'rgba(255,255,255,0.12)', 2); });
}

// railway: gravel bed, sleepers, two steel rails; level crossings where roads cross
function railway(ctx, box) {
  if (!inter({ x: 0, y: RAIL.y - 20, w: WORLD.w, h: RAIL.h + 40 }, box)) return;
  const y = RAIL.y; const h = RAIL.h;
  const x0 = box.x - 20; const x1 = box.x + box.w + 20;
  ctx.fillStyle = '#8d8479'; ctx.fillRect(x0, y - 12, x1 - x0, h + 24);
  const R = rng(`rail${box.x}`);
  for (let i = 0; i < (x1 - x0) / 3; i++) { ctx.fillStyle = rgba(R() > 0.5 ? '#5d554c' : '#b5aca0', 0.6); ctx.fillRect(x0 + R() * (x1 - x0), y - 12 + R() * (h + 24), 3, 3); }
  for (let x = Math.floor(x0 / 26) * 26; x < x1; x += 26) { ctx.fillStyle = '#5d4037'; ctx.fillRect(x, y + 2, 14, h - 4); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + h - 6, 14, 4); }
  for (const ry of [y + 14, y + h - 18]) { ctx.fillStyle = '#9ea7ad'; ctx.fillRect(x0, ry, x1 - x0, 5); ctx.fillStyle = '#e0e6ea'; ctx.fillRect(x0, ry, x1 - x0, 1.5); }
  for (const r of ROADS) {
    if (r.dir !== 'v' || r.y > y || r.y + r.h < y + h) continue;
    ctx.fillStyle = '#4b5059'; ctx.fillRect(r.x, y - 12, r.w, h + 24);
    for (const ry of [y + 14, y + h - 18]) { ctx.fillStyle = '#9ea7ad'; ctx.fillRect(r.x, ry, r.w, 4); }
    for (let k = 0; k < r.w; k += 24) { ctx.fillStyle = k % 48 ? '#fdd835' : '#212121'; ctx.fillRect(r.x + k, y - 12, 12, 6); ctx.fillRect(r.x + k, y + h + 6, 12, 6); }
  }
}

function field(ctx, z, R) {
  softRect(ctx, z, '#5fae49', '#3f7d30', R);
  for (let x = z.x + 20; x < z.x + z.w - 20; x += 80) { ctx.fillStyle = rgba('#ffffff', 0.06); ctx.fillRect(x, z.y + 20, 40, z.h - 40); }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
  ctx.strokeRect(z.x + 40, z.y + 40, z.w - 80, z.h - 80);
  ctx.beginPath(); ctx.moveTo(z.x + z.w / 2, z.y + 40); ctx.lineTo(z.x + z.w / 2, z.y + z.h - 40); ctx.stroke();
  ctx.beginPath(); ctx.arc(z.x + z.w / 2, z.y + z.h / 2, 90, 0, Math.PI * 2); ctx.stroke();
  [z.x + 40, z.x + z.w - 200].forEach((gx) => ctx.strokeRect(gx, z.y + z.h / 2 - 140, 160, 280));
}

function brickyard(ctx, z, R) {
  softRect(ctx, z, '#b5715a', '#7a4130', R);
  for (let i = 0; i < z.w * z.h / 9000; i++) {
    const x = z.x + 30 + R() * (z.w - 90); const y = z.y + 30 + R() * (z.h - 70);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = shade('#a1442c', (R() - 0.5) * 0.3); ctx.fillRect(x, y + k * 7, 46, 6); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(x, y + k * 7, 46, 6); }
  }
}

function lane(ctx, l, R) {
  ctx.fillStyle = '#9c5a43'; ctx.fillRect(l.x, l.y, l.w, l.h);
  for (let y = l.y; y < l.y + l.h; y += 10) {
    for (let x = l.x - ((y / 10) % 2) * 10; x < l.x + l.w; x += 20) {
      ctx.fillStyle = shade('#a8634a', (R() - 0.5) * 0.3); ctx.fillRect(x + 1, y + 1, 18, 8);
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(l.x, l.y, l.w, 3); ctx.fillRect(l.x, l.y + l.h - 3, l.w, 3);
}

// All chunk positions (painted on demand by the streamer in World.js).
export function groundChunks() {
  const out = [];
  for (let cy = 0; cy < WORLD.h; cy += CHUNK.h) for (let cx = 0; cx < WORLD.w; cx += CHUNK.w) out.push({ key: `ground_${cx}_${cy}`, x: cx, y: cy });
  return out;
}

// 2.5D cast shadows: the sun is up and to the left, so every building throws a soft shadow
// to its right and a little towards you (over the sidewalk / road in front of it).
const SHADOW_CASTERS = [...BUILDINGS, ...FILLER].filter((b) => b.solid !== false && b.style !== 'busstop' && b.wallH);
function castShadows(ctx, box) {
  ctx.save();
  ctx.filter = 'blur(5px)';
  ctx.fillStyle = 'rgba(16,20,40,0.26)';
  for (const b of SHADOW_CASTERS) {
    const tall = b.wallH + b.roofH * 0.6;
    const sx = Math.min(90, tall * 0.42); const sy = Math.min(26, tall * 0.13);
    const depth = Math.min(b.wallH + b.roofH * 0.55, b.wallH + 40);
    const x0 = b.x; const x1 = b.x + b.w; const y0 = b.y - depth; const y1 = b.y;
    if (x1 + sx < box.x - 20 || x0 > box.x + box.w + 20 || y1 + sy < box.y - 20 || y0 > box.y + box.h + 20) continue;
    ctx.beginPath();
    ctx.moveTo(x1, y0); ctx.lineTo(x1 + sx, y0 + sy); ctx.lineTo(x1 + sx, y1 + sy); ctx.lineTo(x0 + sx * 0.25, y1 + sy); ctx.lineTo(x0, y1); ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function paintChunk(scene, cx, cy) {
  const key = `ground_${cx}_${cy}`;
  {
    {
      const box = { x: cx, y: cy, w: CHUNK.w, h: CHUNK.h };
      canvasTex(scene, key, CHUNK.w, CHUNK.h, (ctx) => {
        ctx.translate(-cx, -cy);
        grass(ctx, cx, cy, rng(`g${cx},${cy}`));
        ZONES.forEach((z, i) => {
          if (!inter(z, { x: cx - 40, y: cy - 40, w: CHUNK.w + 80, h: CHUNK.h + 80 })) return;
          const R = rng(`z${i}`);
          if (z.type === 'paddy') paddy(ctx, z, R);
          if (z.type === 'dirt') softRect(ctx, z, '#c4a274', '#8a6c44', R);
          if (z.type === 'plaza') plaza(ctx, z, R);
          if (z.type === 'park') park(ctx, z, R);
          if (z.type === 'yard') yard(ctx, z, R);
          if (z.type === 'field') field(ctx, z, R);
          if (z.type === 'brick') brickyard(ctx, z, R);
          if (z.cricket) {
            ctx.fillStyle = '#d8c08e'; ctx.fillRect(z.x + z.w / 2 - 20, z.y + 60, 40, 200);
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
            [z.y + 80, z.y + 240].forEach((y) => { ctx.beginPath(); ctx.moveTo(z.x + z.w / 2 - 22, y); ctx.lineTo(z.x + z.w / 2 + 22, y); ctx.stroke(); });
          }
        });
        river(ctx, box, rng(`river${cx},${cy}`));
        PATHS.forEach((p) => dirtPath(ctx, p));
        PONDS.forEach((p, i) => pond(ctx, p, rng(`pond${i}`)));
        LANES.forEach((l, i) => { if (inter(l, box)) lane(ctx, l, rng(`l${i}${cx}${cy}`)); });
        SIDEWALKS.forEach((s, i) => { if (inter(s, box)) sidewalk(ctx, s, rng(`s${i}${cx}${cy}`)); });
        ROADS.forEach((r, i) => { if (inter(r, box)) road(ctx, r, rng(`r${i}${cx}${cy}`)); });
        markings(ctx, box);
        SIDEWALKS.forEach((s) => { if (inter(s, box)) curb(ctx, s); });
        railway(ctx, box);
        castShadows(ctx, box);
        BRIDGES.forEach((B) => { if (inter({ x: B.x, y: RIVER.y - 60, w: B.w, h: RIVER.h + 120 }, box)) bridge(ctx, B); });
      });
      return key;
    }
  }
}

// The full map (also shown small as the minimap): an aerial "satellite" view of the whole city, painted
// like a game's world map — textured grass and fields, dark asphalt, rooftops with shadows, tree canopies.
export const MAP_SCALE = 0.15;
export function paintWorldMap(scene, buildings) {
  const S = MAP_SCALE;
  const R = rng('satmap');
  const onRoad = (x, y, pad = 0) => ROADS.some((r) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad);
  const inWater = (x, y, pad = 0) => (y > bankN(x) - pad && y < bankS(x) + pad) || PONDS.some((p) => ((x - p.x) / (p.rx + pad)) ** 2 + ((y - p.y) / (p.ry + pad)) ** 2 < 1);
  const foot = (b) => { const d = Math.min((b.wallH || 60) + (b.roofH || 0) * 0.55, (b.wallH || 60) + 40); return { x: b.x, y: b.y - d, w: b.w, h: d }; };
  const feet = buildings.map(foot);
  const inBuilding = (x, y, pad = 0) => feet.some((f) => x > f.x - pad && x < f.x + f.w + pad && y > f.y - pad && y < f.y + f.h + pad);
  const blob = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  canvasTex(scene, 'worldmap', WORLD.w * S, WORLD.h * S, (ctx) => {
    ctx.scale(S, S);
    // grass: dark base + patchy variation
    ctx.fillStyle = '#4f7a3a'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    const GR = ['#5b8743', '#46703a', '#628d48', '#3f6633', '#6b9450', '#557f3e'];
    for (let i = 0; i < 9000; i++) blob(ctx, R() * WORLD.w, R() * WORLD.h, 30 + R() * 90, rgba(GR[i % GR.length], 0.35));
    // zones seen from above
    ZONES.forEach((z) => {
      ctx.save(); ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 24); ctx.clip();
      if (z.type === 'paddy') {
        // rows of rice paddies in slightly different greens, thin dikes between them
        for (let y = z.y; y < z.y + z.h; y += 90) for (let x = z.x; x < z.x + z.w; x += 150) {
          ctx.fillStyle = ['#7fa647', '#8fb34f', '#739c40', '#9cbd5a', '#6f963c'][Math.floor(R() * 5)];
          ctx.fillRect(x + 6, y + 6, 138, 78);
        }
        ctx.fillStyle = rgba('#3e5a28', 0.5);
        for (let y = z.y; y < z.y + z.h; y += 90) ctx.fillRect(z.x, y, z.w, 6);
      } else if (z.type === 'field') {
        for (let x = z.x; x < z.x + z.w; x += 70) { ctx.fillStyle = (x / 70) % 2 < 1 ? '#6d9a47' : '#78a650'; ctx.fillRect(x, z.y, 70, z.h); }
      } else if (z.type === 'park') {
        ctx.fillStyle = '#5f9443'; ctx.fillRect(z.x, z.y, z.w, z.h);
      } else {
        const C = { dirt: ['#9a8462', '#a68f6b', '#8c7757'], plaza: ['#a49d92', '#b1aa9e', '#98918a'], yard: ['#8e8b86', '#9a9792', '#85827d'], brick: ['#a0644a', '#ad7055', '#93593f'] }[z.type] || ['#7d8b5e', '#87956a', '#738154'];
        ctx.fillStyle = C[0]; ctx.fillRect(z.x, z.y, z.w, z.h);
        for (let k = 0; k < (z.w * z.h) / 9000; k++) blob(ctx, z.x + R() * z.w, z.y + R() * z.h, 14 + R() * 40, rgba(C[1 + (k % 2)], 0.45));
      }
      ctx.restore();
    });
    // river: deep water, lighter shallows, sandy banks
    const water = (pad) => { ctx.beginPath(); ctx.moveTo(0, bankN(0) - pad); for (let x = 0; x <= WORLD.w; x += 40) ctx.lineTo(x, bankN(x) - pad); for (let x = WORLD.w; x >= 0; x -= 40) ctx.lineTo(x, bankS(x) + pad); ctx.closePath(); };
    water(26); ctx.fillStyle = '#b8a77a'; ctx.fill();
    water(0); ctx.fillStyle = '#2f6f86'; ctx.fill();
    ctx.save(); water(0); ctx.clip();
    ctx.fillStyle = rgba('#5aa3b5', 0.6); ctx.fillRect(0, 0, WORLD.w, RIVER.y + 40); ctx.fillRect(0, RIVER.y + RIVER.h - 40, WORLD.w, 400);
    ctx.fillStyle = rgba('#24596d', 0.8); ctx.fillRect(0, RIVER.y + 70, WORLD.w, RIVER.h - 140);
    ctx.strokeStyle = rgba('#ffffff', 0.18); ctx.lineWidth = 5;
    for (let i = 0; i < 260; i++) { const x = R() * WORLD.w; const y = RIVER.y + 40 + R() * (RIVER.h - 80); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60 + R() * 80, y); ctx.stroke(); }
    ctx.restore();
    PONDS.forEach((p) => {
      ctx.fillStyle = '#b8a77a'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx + 18, p.ry + 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2f6f86'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba('#5aa3b5', 0.6); ctx.beginPath(); ctx.ellipse(p.x - p.rx * 0.15, p.y - p.ry * 0.2, p.rx * 0.7, p.ry * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    });
    // dirt footpaths and village lanes
    PATHS.forEach((p) => { ctx.strokeStyle = '#a58e68'; ctx.lineWidth = p.w; ctx.lineCap = 'round'; ctx.beginPath(); p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); });
    LANES.forEach((l) => { ctx.fillStyle = '#9d8a6a'; ctx.fillRect(l.x, l.y, l.w, l.h); });
    // pavements, then asphalt with lane lines
    SIDEWALKS.forEach((w) => { ctx.fillStyle = '#9c9a94'; ctx.fillRect(w.x, w.y, w.w, w.h); });
    ROADS.forEach((r) => { ctx.fillStyle = r.kind === 'highway' ? '#3b3e44' : r.kind === 'street' ? '#55575c' : '#45484e'; ctx.fillRect(r.x, r.y, r.w, r.h); });
    ctx.setLineDash([70, 60]);
    ROADS.forEach((r) => {
      ctx.strokeStyle = r.kind === 'street' ? rgba('#ffffff', 0.45) : rgba('#f2d36b', 0.8); ctx.lineWidth = 7;
      ctx.beginPath();
      if (r.dir === 'h') { ctx.moveTo(r.x, r.y + r.h / 2); ctx.lineTo(r.x + r.w, r.y + r.h / 2); } else { ctx.moveTo(r.x + r.w / 2, r.y); ctx.lineTo(r.x + r.w / 2, r.y + r.h); }
      ctx.stroke();
    });
    ctx.setLineDash([]);
    // junction boxes clean (no lane lines through crossings)
    const hs = ROADS.filter((r) => r.dir === 'h'); const vs = ROADS.filter((r) => r.dir === 'v');
    for (const h of hs) for (const v of vs) if (inter(h, v)) { ctx.fillStyle = h.kind === 'street' && v.kind === 'street' ? '#55575c' : '#45484e'; ctx.fillRect(v.x, h.y, v.w, h.h); }
    ZEBRAS.forEach((z) => { ctx.fillStyle = rgba('#ffffff', 0.7); for (let k = 0; k < 6; k++) z.dir === 'v' ? ctx.fillRect(z.x + 4, z.y + 8 + k * (z.h / 6), z.w - 8, z.h / 12) : ctx.fillRect(z.x + 8 + k * (z.w / 6), z.y + 4, z.w / 12, z.h - 8); });
    // bridges
    BRIDGES.forEach((B) => { ctx.fillStyle = rgba('#000000', 0.35); ctx.fillRect(B.x + 24, RIVER.y - 20, B.w - 20, RIVER.h + 60); ctx.fillStyle = '#8a8378'; ctx.fillRect(B.x + 4, RIVER.y - 36, B.w - 8, RIVER.h + 72); ctx.fillStyle = '#45484e'; ctx.fillRect(B.x + 20, RIVER.y - 36, B.w - 40, RIVER.h + 72); });
    // railway: ballast, sleepers, two rails
    const ry = RAIL.y + RAIL.h / 2;
    ctx.fillStyle = '#7b7268'; ctx.fillRect(0, ry - 26, WORLD.w, 52);
    ctx.fillStyle = '#5a4a3a'; for (let x = 0; x < WORLD.w; x += 26) ctx.fillRect(x, ry - 18, 10, 36);
    ctx.fillStyle = '#c9c4bc'; ctx.fillRect(0, ry - 12, WORLD.w, 4); ctx.fillRect(0, ry + 8, WORLD.w, 4);
    // tree canopies (with shadows) wherever there is open ground
    const trees = [];
    for (let i = 0; i < 5200; i++) {
      const x = R() * WORLD.w; const y = R() * WORLD.h;
      if (onRoad(x, y, 60) || inWater(x, y, 40) || inBuilding(x, y, 40) || Math.abs(y - ry) < 70) continue;
      if (SIDEWALKS.some((w) => x > w.x - 20 && x < w.x + w.w + 20 && y > w.y - 20 && y < w.y + w.h + 20)) continue;
      const z = ZONES.find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);
      if (z && ['paddy', 'field', 'plaza', 'yard', 'brick', 'dirt'].includes(z.type) && R() < 0.93) continue;
      trees.push([x, y, 34 + R() * 34]);
    }
    trees.forEach(([x, y, r]) => blob(ctx, x + r * 0.45, y + r * 0.45, r, rgba('#0f1f0c', 0.38)));
    trees.forEach(([x, y, r]) => {
      blob(ctx, x, y, r, ['#2f5a24', '#36652a', '#2a5220', '#3d6e2e'][Math.floor(R() * 4)]);
      blob(ctx, x - r * 0.25, y - r * 0.3, r * 0.55, rgba('#6c9a4a', 0.55));
    });
    // rooftops: shadow to the south-east, roof colour, lit edge, little rooftop things
    const ROOFS = ['#9e9a92', '#b3ada3', '#8f8b84', '#a9a197', '#c2b9ab'];
    buildings.forEach((b, i) => {
      const f = foot(b);
      ctx.fillStyle = rgba('#000000', 0.42); ctx.fillRect(f.x + 26, f.y + 26, f.w, f.h);
      const tin = b.roof && ['tinhouse', 'shack', 'shed', 'stall', 'kiln'].includes(b.style);
      const col = b.roof ? (tin ? b.roof : shade(b.roof, 0.05)) : ROOFS[i % ROOFS.length];
      ctx.fillStyle = col; ctx.fillRect(f.x, f.y, f.w, f.h);
      if (tin) { ctx.strokeStyle = rgba('#000000', 0.18); ctx.lineWidth = 4; for (let x = f.x + 14; x < f.x + f.w; x += 22) { ctx.beginPath(); ctx.moveTo(x, f.y); ctx.lineTo(x, f.y + f.h); ctx.stroke(); } }
      else if (f.w > 120 && f.h > 80) {
        ctx.fillStyle = rgba('#000000', 0.12); ctx.fillRect(f.x + 14, f.y + 14, f.w - 28, f.h - 28);
        ctx.fillStyle = '#e0ddd6'; ctx.fillRect(f.x + f.w * 0.7, f.y + 20, 26, 26); // water tank / AC
        blob(ctx, f.x + f.w * 0.25, f.y + f.h * 0.45, 14, '#4a4a4a');
      }
      ctx.fillStyle = rgba('#ffffff', 0.22); ctx.fillRect(f.x, f.y, f.w, 8); ctx.fillRect(f.x, f.y, 8, f.h);
      ctx.strokeStyle = rgba('#000000', 0.35); ctx.lineWidth = 5; ctx.strokeRect(f.x, f.y, f.w, f.h);
    });
    // a soft dark vignette to finish the look
    const g = ctx.createRadialGradient(WORLD.w / 2, WORLD.h / 2, WORLD.h * 0.3, WORLD.w / 2, WORLD.h / 2, WORLD.w * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  });
  return S;
}
