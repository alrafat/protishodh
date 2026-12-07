import { OUT, canvasTex, shade, rgba, ell, rr, poly, line, vgrad, softShadow, text } from './util.js';
import { drawPerson } from './people.js';
import { CAST } from '../data/cast.js';

// Side-view vehicles facing RIGHT (flip the sprite for left). 2 frames each (wheels turn / pedalling).

function wheel(ctx, x, y, r, f, spokes = 8) {
  ell(ctx, x, y, r, r, '#24222c', OUT, 2);
  ell(ctx, x, y, r - 3.5, r - 3.5, '#9aa0aa', null);
  ell(ctx, x, y, r - 5, r - 5, '#d8dbe0', null);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#7a808a';
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + f * (Math.PI / spokes);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5)); ctx.stroke();
  }
  ell(ctx, x, y, 3, 3, '#555', OUT, 1.2);
}

function sheet(scene, key, w, h, frames, draw) {
  const tex = canvasTex(scene, key, w * frames, h, (ctx) => {
    for (let f = 0; f < frames; f++) { ctx.save(); ctx.translate(f * w, 0); draw(ctx, f); ctx.restore(); }
  });
  for (let f = 0; f < frames; f++) tex.add(`f${f}`, 0, f * w, 0, w, h);
  scene.anims.create({ key: `${key}_go`, frames: [...Array(frames).keys()].map((f) => ({ key, frame: `f${f}` })), frameRate: 8, repeat: -1 });
}

export function makeVehicles(scene) {
  // ---------------- rickshaw (the colourful Bangladeshi kind)
  const hoods = ['#d81b60', '#1e88e5', '#43a047', '#fb8c00'];
  hoods.forEach((hood, idx) => {
    sheet(scene, `rickshaw${idx}`, 150, 120, 2, (ctx, f) => {
      softShadow(ctx, 75, 110, 70, 8, 0.4);
      // frame tubes
      line(ctx, 40, 96, 112, 92, '#3b3b46', 4);
      line(ctx, 112, 92, 124, 60, '#3b3b46', 4);
      line(ctx, 96, 92, 106, 66, '#3b3b46', 3);
      // passenger seat box + back art panel
      rr(ctx, 14, 64, 58, 26, 6, vgrad(ctx, 64, 90, ['#f5f5f5', '#c9c9c9']));
      rr(ctx, 10, 70, 16, 22, 4, '#ffeb3b');
      for (let i = 0; i < 3; i++) ell(ctx, 18, 76 + i * 6, 3, 2.4, ['#e53935', '#43a047', '#1e88e5'][i], null);
      // hood (folded canopy)
      ctx.beginPath();
      ctx.moveTo(12, 66); ctx.quadraticCurveTo(10, 14, 50, 12); ctx.quadraticCurveTo(80, 14, 74, 66); ctx.closePath();
      ctx.fillStyle = vgrad(ctx, 12, 66, [shade(hood, 0.25), hood, shade(hood, -0.3)]); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', 0.55); ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(14 + i * 2, 64); ctx.quadraticCurveTo(18 + i * 7, 22 + i * 3, 46 + i * 7, 16 + i * 2); ctx.stroke(); }
      // decorative fringe
      ctx.fillStyle = '#ffd54f';
      for (let x = 16; x < 72; x += 6) poly(ctx, [[x, 64], [x + 6, 64], [x + 3, 70]], '#ffd54f', null);
      // seat cushion
      rr(ctx, 24, 58, 44, 9, 4, '#7b1fa2');
      // wheels
      wheel(ctx, 42, 96, 19, f);
      wheel(ctx, 124, 98, 15, f);
      // puller on bicycle saddle, facing right (mirror the side view)
      ctx.save();
      ctx.translate(132, 12);
      ctx.scale(-0.92, 0.92);
      drawPerson(ctx, CAST.puller, 'side', f ? 1 : 3, 'walk');
      ctx.restore();
      rr(ctx, 92, 62, 18, 5, 2, '#222'); // saddle
      line(ctx, 124, 60, 132, 54, '#3b3b46', 3); // handlebar
    });
  });

  // ---------------- CNG auto-rickshaw (green)
  sheet(scene, 'cng', 150, 112, 2, (ctx, f) => {
    softShadow(ctx, 75, 102, 68, 8, 0.4);
    ctx.beginPath();
    ctx.moveTo(14, 92); ctx.lineTo(14, 44); ctx.quadraticCurveTo(18, 14, 70, 12);
    ctx.quadraticCurveTo(128, 12, 138, 56); ctx.lineTo(140, 92); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 12, 92, ['#5fd36a', '#2e9b3c', '#1f6f2a']); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    // black canopy roof
    ctx.beginPath(); ctx.moveTo(16, 40); ctx.quadraticCurveTo(20, 12, 70, 10); ctx.quadraticCurveTo(124, 10, 134, 40); ctx.closePath();
    ctx.fillStyle = '#26262e'; ctx.fill(); ctx.stroke();
    // window openings (cage grill)
    rr(ctx, 26, 42, 44, 30, 4, '#1b1b22');
    rr(ctx, 82, 42, 44, 30, 4, '#1b1b22');
    ctx.strokeStyle = '#8a8f99'; ctx.lineWidth = 1.5;
    for (let x = 30; x < 70; x += 7) line(ctx, x, 42, x, 72, '#8a8f99', 1.2);
    // driver silhouette
    ell(ctx, 104, 52, 8, 8, '#8d5a36', OUT, 1.5);
    rr(ctx, 96, 58, 16, 14, 5, '#e0e0e0', OUT, 1.5);
    ell(ctx, 50, 54, 7.5, 7.5, '#c88a5c', OUT, 1.5);
    // stripe + plate
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(14, 76, 126, 4);
    rr(ctx, 120, 82, 16, 8, 2, '#fff', OUT, 1);
    ell(ctx, 137, 66, 3, 4, '#fff59d', OUT, 1.2);
    wheel(ctx, 36, 94, 14, f, 6);
    wheel(ctx, 118, 94, 14, f, 6);
  });

  // ---------------- local bus
  sheet(scene, 'bus', 330, 160, 2, (ctx, f) => {
    softShadow(ctx, 165, 146, 160, 10, 0.45);
    rr(ctx, 8, 18, 314, 116, 16, vgrad(ctx, 18, 134, ['#ff5a4e', '#e53935', '#a3201b']));
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(10, 96, 310, 10);
    ctx.fillStyle = '#1e88e5'; ctx.fillRect(10, 106, 310, 6);
    // windows with passengers
    for (let i = 0; i < 7; i++) {
      const x = 24 + i * 38;
      rr(ctx, x, 32, 32, 34, 4, vgrad(ctx, 32, 66, ['#bfe6ff', '#6fb3e0']));
      if (i % 2 === 0) ell(ctx, x + 16, 56, 7, 7, ['#c68642', '#8d5524', '#e0ac69'][i % 3], null);
      line(ctx, x + 4, 36, x + 12, 48, 'rgba(255,255,255,0.6)', 2);
    }
    // driver window + door
    rr(ctx, 290, 28, 26, 44, 6, vgrad(ctx, 28, 72, ['#bfe6ff', '#6fb3e0']));
    rr(ctx, 268, 30, 18, 66, 3, '#7a1612');
    // roof rack
    line(ctx, 30, 14, 290, 14, '#333', 3);
    for (let x = 34; x < 290; x += 28) line(ctx, x, 14, x, 20, '#333', 2);
    text(ctx, 'লোকাল বাস · শহর ⇄ গ্রাম', 140, 82, 15, '#fff', { stroke: '#7a1612', strokeW: 4 });
    ell(ctx, 318, 112, 4, 5, '#fff59d', OUT, 1.2);
    wheel(ctx, 70, 132, 20, f, 6);
    wheel(ctx, 260, 132, 20, f, 6);
  });

  // ---------------- pickup van with rice sacks (parked at the wholesale shop)
  canvasTex(scene, 'pickup', 210, 120, (ctx) => {
    softShadow(ctx, 105, 108, 100, 9, 0.45);
    rr(ctx, 8, 52, 128, 44, 6, vgrad(ctx, 52, 96, ['#4fc3f7', '#0288d1']));
    for (let i = 0; i < 5; i++) rr(ctx, 14 + i * 24, 30 + (i % 2) * 4, 26, 26, 8, '#d7b98a', OUT, 1.6);
    for (let i = 0; i < 4; i++) rr(ctx, 26 + i * 24, 16, 26, 22, 8, '#cfae7c', OUT, 1.6);
    ctx.beginPath(); ctx.moveTo(138, 96); ctx.lineTo(138, 40); ctx.quadraticCurveTo(170, 36, 196, 60); ctx.lineTo(200, 96); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 36, 96, ['#4fc3f7', '#0277bd']); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    poly(ctx, [[146, 48], [168, 46], [186, 62], [146, 62]], '#bfe6ff');
    wheel(ctx, 44, 98, 15, 0, 6);
    wheel(ctx, 168, 98, 15, 0, 6);
  });
}
