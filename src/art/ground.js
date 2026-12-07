import { canvasTex, shade, rgba, ell, rng, vgrad } from './util.js';
import { WORLD, ROADS, SIDEWALKS, LANES, ZEBRAS, ZONES, PONDS, PATHS, MAIN_ROAD, V_ROAD } from '../data/map.js';

// The whole ground is painted into a few big chunk textures (grass, fields, roads, ponds...).
export const CHUNK = { w: 800, h: 1000 };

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
  ctx.fillStyle = '#b6876a'; ctx.fillRect(z.x, z.y, z.w, z.h);
  for (let y = z.y; y < z.y + z.h; y += 14) {
    for (let x = z.x - ((y / 14) % 2) * 14; x < z.x + z.w; x += 28) {
      ctx.fillStyle = shade('#b0664a', (R() - 0.5) * 0.25);
      ctx.fillRect(x + 1, y + 1, 26, 12);
    }
  }
  const g = ctx.createRadialGradient(z.x + z.w / 2, z.y + z.h / 2, 50, z.x + z.w / 2, z.y + z.h / 2, z.w * 0.6);
  g.addColorStop(0, 'rgba(90,60,40,0.18)'); g.addColorStop(1, 'rgba(90,60,40,0)');
  ctx.fillStyle = g; ctx.fillRect(z.x, z.y, z.w, z.h);
  ctx.restore();
  ctx.strokeStyle = '#7a4a34'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h, 20); ctx.stroke();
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

function curb(ctx, s, horizontal) {
  ctx.fillStyle = '#e3ded3';
  if (horizontal) { ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(s.x, s.y + s.h, s.w, 3); ctx.fillStyle = '#e3ded3'; ctx.fillRect(s.x, s.y, s.w, 3); }
  else { ctx.fillRect(s.x, s.y, 3, s.h); ctx.fillRect(s.x + s.w - 3, s.y, 3, s.h); }
}

function markings(ctx) {
  const m = MAIN_ROAD;
  ctx.fillStyle = 'rgba(245,245,240,0.85)';
  for (let x = 0; x < WORLD.w; x += 90) if (x + 50 < V_ROAD.x || x > V_ROAD.x + V_ROAD.w) ctx.fillRect(x, m.y + m.h / 2 - 3, 50, 6);
  ctx.fillRect(0, m.y + 8, V_ROAD.x, 3); ctx.fillRect(V_ROAD.x + V_ROAD.w, m.y + 8, WORLD.w, 3);
  ctx.fillRect(0, m.y + m.h - 11, V_ROAD.x, 3); ctx.fillRect(V_ROAD.x + V_ROAD.w, m.y + m.h - 11, WORLD.w, 3);
  for (let y = 0; y < WORLD.h; y += 90) if (y + 50 < m.y || y > m.y + m.h) ctx.fillRect(V_ROAD.x + V_ROAD.w / 2 - 3, y, 6, 50);
  for (const z of ZEBRAS) {
    if (z.dir === 'v') for (let y = z.y + 8; y < z.y + z.h - 8; y += 18) ctx.fillRect(z.x, y, z.w, 10);
    else for (let x = z.x + 8; x < z.x + z.w - 8; x += 18) ctx.fillRect(x, z.y, 10, z.h);
  }
  // manholes
  [[700, 960], [2400, 960], [1665, 1700], [1665, 400]].forEach(([x, y]) => { ell(ctx, x, y, 14, 14, '#3a3d43', '#25272b', 2); ell(ctx, x, y, 9, 9, null, 'rgba(255,255,255,0.12)', 2); });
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

export function paintGround(scene) {
  const keys = [];
  for (let cy = 0; cy < WORLD.h; cy += CHUNK.h) {
    for (let cx = 0; cx < WORLD.w; cx += CHUNK.w) {
      const key = `ground_${cx}_${cy}`;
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
          if (z.cricket) {
            ctx.fillStyle = '#d8c08e'; ctx.fillRect(z.x + z.w / 2 - 20, z.y + 60, 40, 200);
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
            [z.y + 80, z.y + 240].forEach((y) => { ctx.beginPath(); ctx.moveTo(z.x + z.w / 2 - 22, y); ctx.lineTo(z.x + z.w / 2 + 22, y); ctx.stroke(); });
          }
        });
        PATHS.forEach((p) => dirtPath(ctx, p));
        PONDS.forEach((p, i) => pond(ctx, p, rng(`pond${i}`)));
        LANES.forEach((l, i) => { if (inter(l, box)) lane(ctx, l, rng(`l${i}${cx}${cy}`)); });
        SIDEWALKS.forEach((s, i) => { if (inter(s, box)) sidewalk(ctx, s, rng(`s${i}${cx}${cy}`)); });
        ROADS.forEach((r, i) => { if (inter(r, box)) road(ctx, r, rng(`r${i}${cx}${cy}`)); });
        markings(ctx);
        SIDEWALKS.forEach((s, i) => curb(ctx, s, i < 2));
      });
      keys.push({ key, x: cx, y: cy });
    }
  }
  return keys;
}

// Tiny overview for the minimap.
export function paintMinimap(scene, buildings) {
  const S = 0.075;
  canvasTex(scene, 'minimap', WORLD.w * S, WORLD.h * S, (ctx) => {
    ctx.scale(S, S);
    ctx.fillStyle = '#5f9d43'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    ZONES.forEach((z) => { ctx.fillStyle = { paddy: '#86b86a', dirt: '#c9a874', plaza: '#b07a5c', park: '#4f8d36' }[z.type]; ctx.fillRect(z.x, z.y, z.w, z.h); });
    PONDS.forEach((p) => { ctx.fillStyle = '#3b8fa3'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill(); });
    LANES.forEach((l) => { ctx.fillStyle = '#a8634a'; ctx.fillRect(l.x, l.y, l.w, l.h); });
    ROADS.forEach((r) => { ctx.fillStyle = '#3d4148'; ctx.fillRect(r.x, r.y, r.w, r.h); });
    buildings.forEach((b) => { ctx.fillStyle = '#e8e0d0'; ctx.fillRect(b.x, b.y - b.wallH * 0.6, b.w, b.wallH * 0.6); });
  });
  return S;
}
