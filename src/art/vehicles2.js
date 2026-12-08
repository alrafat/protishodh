import { OUT, canvasTex, shade, rgba, ell, rr, poly, line, vgrad, softShadow, text } from './util.js';
import { drawPerson } from './people.js';
import { CAST } from '../data/cast.js';

// Front views (vehicle coming DOWN the screen, towards you) and back views (going UP, away from you).
// Same 2-frame sheets and the same foot origin (0.5, 0.92) as the side views, so a vehicle just swaps
// texture when it turns. Nothing is ever rotated.

function sheet(scene, key, w, h, frames, draw) {
  // canvasTex repaints in place when the key exists (the hired rickshaw is repainted with your look)
  const tex = canvasTex(scene, key, w * frames, h, (ctx) => {
    for (let f = 0; f < frames; f++) { ctx.save(); ctx.translate(f * w, 0); draw(ctx, f); ctx.restore(); }
  });
  for (let f = 0; f < frames; f++) if (!tex.has(`f${f}`)) tex.add(`f${f}`, 0, f * w, 0, w, h);
  if (!scene.anims.exists(`${key}_go`)) scene.anims.create({ key: `${key}_go`, frames: [...Array(frames).keys()].map((f) => ({ key, frame: `f${f}` })), frameRate: 8, repeat: -1 });
}

// a wheel seen edge-on (front/back views)
function tyre(ctx, x, y, ry, f, w = 5) {
  rr(ctx, x - w, y - ry, w * 2, ry * 2, w, '#24222c', OUT, 1.6);
  ctx.fillStyle = rgba('#ffffff', 0.18);
  ctx.fillRect(x - w + 2, y - ry + 3 + (f ? ry * 0.6 : 0), 2, ry * 0.5);
}

const HOODS = ['#d81b60', '#1e88e5', '#43a047', '#fb8c00'];

// ---------------------------------------------------------------- rickshaw
function rickshawFront(ctx, f, hood, passenger) {
  const W = 110;
  softShadow(ctx, W / 2, 128, 50, 8, 0.4);
  // rear carriage wheels + axle
  tyre(ctx, 14, 110, 18, f);
  tyre(ctx, W - 14, 110, 18, f);
  line(ctx, 18, 112, W - 18, 112, '#3b3b46', 4);
  // hood: outer arch + dark inside
  ctx.beginPath();
  ctx.moveTo(10, 86); ctx.bezierCurveTo(6, 10, W - 6, 10, W - 10, 86); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 10, 86, [shade(hood, 0.25), hood, shade(hood, -0.3)]); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(22, 86); ctx.bezierCurveTo(20, 26, W - 20, 26, W - 22, 86); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 26, 86, ['#2a1e2a', '#4a3440']); ctx.fill();
  ctx.lineWidth = 2; ctx.stroke();
  // ribs
  ctx.strokeStyle = rgba('#ffffff', 0.45); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(14, 70); ctx.bezierCurveTo(14, 22, W - 14, 22, W - 14, 70); ctx.stroke();
  // fringe along the opening
  for (let x = 26; x < W - 26; x += 6) poly(ctx, [[x, 36 + Math.abs(x - W / 2) * 0.18], [x + 6, 36 + Math.abs(x + 6 - W / 2) * 0.18], [x + 3, 42 + Math.abs(x - W / 2) * 0.18]], '#ffd54f', null);
  // seat cushion
  rr(ctx, 24, 66, W - 48, 12, 5, '#7b1fa2');
  if (passenger) {
    ctx.save(); ctx.translate(W / 2 - 27, 6); ctx.scale(0.84, 0.84); drawPerson(ctx, passenger, 'down', 0, 'sit'); ctx.restore();
  }
  // seat box front (painted)
  rr(ctx, 16, 78, W - 32, 22, 5, vgrad(ctx, 78, 100, ['#f5f5f5', '#c9c9c9']));
  rr(ctx, 22, 82, W - 44, 14, 3, '#ffeb3b', OUT, 1.2);
  for (let i = 0; i < 5; i++) ell(ctx, 30 + i * 12.5, 89, 3.4, 3, ['#e53935', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'][i], null);
  // the puller's cycle: front wheel + fork + handlebar
  tyre(ctx, W / 2, 120, 14, f, 4);
  line(ctx, W / 2, 104, W / 2, 112, '#3b3b46', 4);
  // puller riding towards you
  ctx.save(); ctx.translate(W / 2 - 29, 44 + (f ? 1.5 : 0)); ctx.scale(0.9, 0.9); drawPerson(ctx, CAST.puller, 'down', f ? 1 : 3, 'walk'); ctx.restore();
  line(ctx, W / 2 - 24, 100, W / 2 + 24, 100, '#3b3b46', 3.5);
  ell(ctx, W / 2 - 25, 100, 3, 3, '#222', null); ell(ctx, W / 2 + 25, 100, 3, 3, '#222', null);
  // bell + little lamp
  ell(ctx, W / 2 + 14, 97, 3, 3, '#cfd8dc', OUT, 1);
}

function rickshawBack(ctx, f, hood) {
  const W = 110;
  softShadow(ctx, W / 2, 128, 50, 8, 0.4);
  // the puller far side: front wheel peeking out under the carriage
  tyre(ctx, W / 2, 112, 10, f, 3.5);
  // hood from behind (closed shell with ribs)
  ctx.beginPath();
  ctx.moveTo(10, 84); ctx.bezierCurveTo(4, 6, W - 4, 6, W - 10, 84); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 8, 84, [shade(hood, 0.3), hood, shade(hood, -0.35)]); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.strokeStyle = rgba('#ffffff', 0.4); ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(12 + i * 4, 82); ctx.bezierCurveTo(10 + i * 6, 18 + i * 6, W - 10 - i * 6, 18 + i * 6, W - 12 - i * 4, 82); ctx.stroke(); }
  // painted back panel: the famous rickshaw art
  rr(ctx, 14, 74, W - 28, 32, 5, '#1e88e5');
  ctx.save(); ctx.beginPath(); ctx.roundRect(19, 78, W - 38, 24, 3); ctx.clip();
  ctx.fillStyle = vgrad(ctx, 78, 102, ['#fff59d', '#ffcc80']); ctx.fillRect(19, 78, W - 38, 24);
  ell(ctx, W - 34, 85, 5, 5, '#ff7043', null);                                  // sun
  poly(ctx, [[19, 102], [38, 86], [56, 102]], '#66bb6a', null);                 // hills
  poly(ctx, [[44, 102], [64, 88], [86, 102]], '#43a047', null);
  ctx.fillStyle = '#e53935'; ctx.fillRect(28, 94, 10, 8); poly(ctx, [[26, 94], [33, 88], [40, 94]], '#8d6e63', null); // hut
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.strokeRect(19, 78, W - 38, 24);
  // reflectors + fringe
  ell(ctx, 18, 104, 3.5, 3.5, '#e53935', OUT, 1); ell(ctx, W - 18, 104, 3.5, 3.5, '#e53935', OUT, 1);
  for (let x = 16; x < W - 16; x += 6) poly(ctx, [[x, 106], [x + 6, 106], [x + 3, 111]], '#ffd54f', null);
  // rear wheels
  tyre(ctx, 12, 112, 18, f);
  tyre(ctx, W - 12, 112, 18, f);
  line(ctx, 16, 116, W - 16, 116, '#3b3b46', 3);
}

// ---------------------------------------------------------------- CNG auto-rickshaw
function cngFront(ctx, f) {
  const W = 100; const s = f ? 1 : 0;
  softShadow(ctx, W / 2, 112, 46, 7, 0.4);
  tyre(ctx, 12, 98, 13, f, 5); tyre(ctx, W - 12, 98, 13, f, 5);
  ctx.save(); ctx.translate(0, s);
  // body
  ctx.beginPath(); ctx.moveTo(10, 100); ctx.lineTo(12, 36); ctx.quadraticCurveTo(W / 2, 4, W - 12, 36); ctx.lineTo(W - 10, 100); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 10, 100, ['#5fd36a', '#2e9b3c', '#1f6f2a']); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  // black roof edge
  ctx.beginPath(); ctx.moveTo(12, 34); ctx.quadraticCurveTo(W / 2, 2, W - 12, 34); ctx.lineTo(W - 14, 40); ctx.quadraticCurveTo(W / 2, 12, 14, 40); ctx.closePath(); ctx.fillStyle = '#26262e'; ctx.fill(); ctx.stroke();
  // windscreen + driver
  rr(ctx, 20, 38, W - 40, 30, 6, vgrad(ctx, 38, 68, ['#cfeaff', '#7fb8de']));
  ell(ctx, W / 2, 54, 8, 8.5, '#8d5a36', OUT, 1.5);
  rr(ctx, W / 2 - 11, 60, 22, 10, 4, '#e0e0e0', OUT, 1.2);
  line(ctx, 24, 42, 34, 56, rgba('#ffffff', 0.6), 2);
  // front nose, headlight, plate, stripe
  ctx.fillStyle = '#ffd54f'; ctx.fillRect(12, 74, W - 24, 4);
  ell(ctx, W / 2, 84, 7, 6, '#fff59d', OUT, 1.5);
  rr(ctx, W / 2 - 12, 92, 24, 8, 2, '#fff', OUT, 1);
  ctx.restore();
  tyre(ctx, W / 2, 104, 9, f, 5);
}

function cngBack(ctx, f) {
  const W = 100; const s = f ? 1 : 0;
  softShadow(ctx, W / 2, 112, 46, 7, 0.4);
  ctx.save(); ctx.translate(0, s);
  ctx.beginPath(); ctx.moveTo(8, 102); ctx.lineTo(10, 36); ctx.quadraticCurveTo(W / 2, 4, W - 10, 36); ctx.lineTo(W - 8, 102); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 10, 102, ['#5fd36a', '#2e9b3c', '#1f6f2a']); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 34); ctx.quadraticCurveTo(W / 2, 2, W - 10, 34); ctx.lineTo(W - 12, 40); ctx.quadraticCurveTo(W / 2, 12, 12, 40); ctx.closePath(); ctx.fillStyle = '#26262e'; ctx.fill(); ctx.stroke();
  // rear cage window with passengers' heads
  rr(ctx, 18, 40, W - 36, 30, 4, '#1b1b22');
  ell(ctx, 36, 58, 7, 7.5, '#5d3a22', null); ell(ctx, W - 36, 58, 7, 7.5, '#3e2a1e', null);
  for (let x = 22; x < W - 18; x += 7) line(ctx, x, 40, x, 70, '#8a8f99', 1.2);
  ctx.fillStyle = '#ffd54f'; ctx.fillRect(10, 76, W - 20, 4);
  rr(ctx, 14, 84, 10, 8, 2, '#e53935', OUT, 1.2); rr(ctx, W - 24, 84, 10, 8, 2, '#e53935', OUT, 1.2);
  rr(ctx, W / 2 - 14, 84, 28, 10, 2, '#fff', OUT, 1);
  text(ctx, 'ঢাকা থ', W / 2, 89, 7, '#1e1a2b');
  ctx.restore();
  tyre(ctx, 12, 100, 13, f, 5); tyre(ctx, W - 12, 100, 13, f, 5);
  if (f) ell(ctx, W - 26, 106, 4, 3, 'rgba(200,200,200,0.5)', null);
}

// ---------------------------------------------------------------- local bus
function busFront(ctx, f) {
  const W = 180;
  softShadow(ctx, W / 2, 168, 86, 9, 0.45);
  tyre(ctx, 22, 152, 16, f, 8); tyre(ctx, W - 22, 152, 16, f, 8);
  rr(ctx, 10, 12, W - 20, 146, 16, vgrad(ctx, 12, 158, ['#ff5a4e', '#e53935', '#a3201b']));
  // destination board
  rr(ctx, 30, 18, W - 60, 18, 4, '#1b1b22', OUT, 1.5);
  text(ctx, 'শহর ⇄ গ্রাম', W / 2, 27, 12, '#ffca28');
  // windscreen with driver
  rr(ctx, 20, 40, W - 40, 56, 8, vgrad(ctx, 40, 96, ['#cfeaff', '#6fb3e0']));
  line(ctx, W / 2, 40, W / 2, 96, OUT, 2.5);
  ell(ctx, W / 2 + 36, 76, 10, 10, '#8d5524', OUT, 1.5);
  rr(ctx, W / 2 + 22, 84, 28, 12, 5, '#eceff1', OUT, 1.2);
  line(ctx, 30, 46, 50, 74, rgba('#ffffff', 0.55), 3); line(ctx, W / 2 + 8, 46, W / 2 + 22, 66, rgba('#ffffff', 0.45), 2.5);
  // wipers
  line(ctx, 40, 94, 66, 76, '#222', 2); line(ctx, W / 2 + 10, 94, W / 2 + 36, 76, '#222', 2);
  // stripes, grille, lights, bumper
  ctx.fillStyle = '#ffd54f'; ctx.fillRect(12, 104, W - 24, 9);
  ctx.fillStyle = '#1e88e5'; ctx.fillRect(12, 113, W - 24, 5);
  rr(ctx, W / 2 - 30, 122, 60, 18, 4, '#424242', OUT, 1.5);
  for (let x = W / 2 - 26; x < W / 2 + 28; x += 8) line(ctx, x, 124, x, 138, '#757575', 2);
  ell(ctx, 30, 130, 9, 8, '#fff59d', OUT, 1.5); ell(ctx, W - 30, 130, 9, 8, '#fff59d', OUT, 1.5);
  rr(ctx, 8, 144, W - 16, 10, 4, '#9e9e9e', OUT, 1.5);
  rr(ctx, W / 2 - 16, 145, 32, 8, 2, '#fff', OUT, 1);
  // mirrors
  line(ctx, 10, 50, 2, 44, '#222', 2.5); rr(ctx, 0, 40, 6, 14, 2, '#37474f', OUT, 1);
  line(ctx, W - 10, 50, W - 2, 44, '#222', 2.5); rr(ctx, W - 6, 40, 6, 14, 2, '#37474f', OUT, 1);
}

function busBack(ctx, f) {
  const W = 180;
  softShadow(ctx, W / 2, 168, 86, 9, 0.45);
  tyre(ctx, 22, 152, 16, f, 8); tyre(ctx, W - 22, 152, 16, f, 8);
  rr(ctx, 10, 12, W - 20, 146, 16, vgrad(ctx, 12, 158, ['#ff5a4e', '#e53935', '#a3201b']));
  // roof rack seen from behind + ladder
  line(ctx, 18, 10, W - 18, 10, '#333', 3);
  for (let y = 20; y < 100; y += 10) line(ctx, W - 34, y, W - 22, y, '#333', 2);
  line(ctx, W - 34, 16, W - 34, 100, '#333', 2); line(ctx, W - 22, 16, W - 22, 100, '#333', 2);
  // rear window with heads
  rr(ctx, 22, 26, W - 70, 46, 6, vgrad(ctx, 26, 72, ['#bfe6ff', '#6fb3e0']));
  [[44, '#c68642'], [72, '#8d5524'], [100, '#e0ac69']].forEach(([x, c]) => ell(ctx, x, 60, 8, 8, c, null));
  ctx.fillStyle = '#ffd54f'; ctx.fillRect(12, 84, W - 24, 9);
  ctx.fillStyle = '#1e88e5'; ctx.fillRect(12, 93, W - 24, 5);
  text(ctx, 'লোকাল বাস', W / 2, 110, 15, '#fff', { stroke: '#7a1612', strokeW: 4 });
  rr(ctx, 18, 120, 14, 16, 3, '#ff1744', OUT, 1.5); rr(ctx, W - 32, 120, 14, 16, 3, '#ff1744', OUT, 1.5);
  rr(ctx, W / 2 - 18, 124, 36, 10, 2, '#fff', OUT, 1);
  rr(ctx, 8, 144, W - 16, 10, 4, '#9e9e9e', OUT, 1.5);
  if (f) { ell(ctx, 36, 162, 8, 4, 'rgba(120,120,120,0.45)', null); }
}

export function makeVehicleViews(scene) {
  HOODS.forEach((hood, i) => {
    sheet(scene, `rickshaw${i}_front`, 110, 140, 2, (ctx, f) => rickshawFront(ctx, f, hood, null));
    sheet(scene, `rickshaw${i}_back`, 110, 140, 2, (ctx, f) => rickshawBack(ctx, f, hood));
  });
  sheet(scene, 'cng_front', 100, 120, 2, cngFront);
  sheet(scene, 'cng_back', 100, 120, 2, cngBack);
  sheet(scene, 'bus_front', 180, 180, 2, busFront);
  sheet(scene, 'bus_back', 180, 180, 2, busBack);
}

// The hired rickshaw coming towards you carries YOU: painted with the player's own look.
export function paintHireRickshaw(scene, look, hoodIdx = 1) {
  sheet(scene, 'hire_front', 110, 140, 2, (ctx, f) => rickshawFront(ctx, f, HOODS[hoodIdx], look));
}

// which texture a vehicle shows for a heading
export function viewKey(base, dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) return { key: base, flip: dx < 0 };
  return { key: `${base}_${dy > 0 ? 'front' : 'back'}`, flip: false };
}
