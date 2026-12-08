import { OUT, canvasTex, shade, rgba, ell, rr, poly, line, vgrad, softShadow, text } from './util.js';

// Drivable car / jeep / truck. Like every vehicle: a side view facing RIGHT (flipped for left), a front
// view (coming down the screen) and a back view (going up). 2 frames (wheels turning). Origin (0.5, 0.92).

function sheet(scene, key, w, h, draw) {
  const tex = canvasTex(scene, key, w * 2, h, (ctx) => {
    for (let f = 0; f < 2; f++) { ctx.save(); ctx.translate(f * w, 0); draw(ctx, f); ctx.restore(); }
  });
  for (let f = 0; f < 2; f++) if (!tex.has(`f${f}`)) tex.add(`f${f}`, 0, f * w, 0, w, h);
  if (!scene.anims.exists(`${key}_go`)) scene.anims.create({ key: `${key}_go`, frames: [{ key, frame: 'f0' }, { key, frame: 'f1' }], frameRate: 10, repeat: -1 });
}

function wheel(ctx, x, y, r, f) {
  ell(ctx, x, y, r, r, '#1d1b24', OUT, 2);
  ell(ctx, x, y, r * 0.58, r * 0.58, '#b0b5bd', null);
  ell(ctx, x, y, r * 0.42, r * 0.42, '#d9dce1', null);
  ctx.strokeStyle = '#8a9099'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + f * 0.63;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); ctx.stroke();
  }
  ell(ctx, x, y, r * 0.16, r * 0.16, '#666', OUT, 1);
}
function tyre(ctx, x, y, ry, f, w = 7) {
  rr(ctx, x - w, y - ry, w * 2, ry * 2, w * 0.8, '#1d1b24', OUT, 1.6);
  ctx.fillStyle = rgba('#ffffff', 0.16); ctx.fillRect(x - w + 3, y - ry + 3 + (f ? ry * 0.7 : 0), 2.5, ry * 0.45);
}
const glass = (ctx, y0, y1) => vgrad(ctx, y0, y1, ['#d8f0ff', '#7fb8de', '#4b7fa6']);
const shine = (ctx, x0, y0, x1, y1) => line(ctx, x0, y0, x1, y1, rgba('#ffffff', 0.6), 3);

// ---------------------------------------------------------------- car (a small family sedan)
function carSide(col) {
  return (ctx, f) => {
    softShadow(ctx, 105, 100, 98, 9, 0.45);
    // body
    ctx.beginPath();
    ctx.moveTo(10, 84); ctx.lineTo(12, 60); ctx.quadraticCurveTo(14, 52, 30, 50); ctx.lineTo(56, 48);
    ctx.quadraticCurveTo(74, 22, 96, 20); ctx.lineTo(140, 20); ctx.quadraticCurveTo(158, 22, 172, 48);
    ctx.lineTo(192, 52); ctx.quadraticCurveTo(204, 56, 202, 70); ctx.lineTo(200, 84); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 20, 86, [shade(col, 0.25), col, shade(col, -0.35)]); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    // windows
    poly(ctx, [[64, 48], [80, 28], [112, 26], [112, 48]], glass(ctx, 26, 48), OUT, 2);
    poly(ctx, [[118, 26], [140, 26], [160, 48], [118, 48]], glass(ctx, 26, 48), OUT, 2);
    shine(ctx, 76, 44, 88, 30); shine(ctx, 126, 44, 134, 30);
    // door lines, handle, side stripe
    line(ctx, 115, 50, 115, 82, shade(col, -0.45), 1.6); line(ctx, 66, 50, 64, 82, shade(col, -0.45), 1.6);
    rr(ctx, 98, 56, 12, 4, 2, '#e0e0e0', OUT, 1); rr(ctx, 146, 56, 12, 4, 2, '#e0e0e0', OUT, 1);
    line(ctx, 14, 66, 198, 66, rgba('#ffffff', 0.35), 2);
    // lights and bumpers
    rr(ctx, 192, 58, 10, 9, 3, '#fff59d', OUT, 1.4); rr(ctx, 9, 58, 8, 10, 3, '#ff5252', OUT, 1.4);
    rr(ctx, 186, 78, 18, 8, 3, '#9e9e9e', OUT, 1.4); rr(ctx, 6, 78, 18, 8, 3, '#9e9e9e', OUT, 1.4);
    // mirror
    rr(ctx, 160, 42, 9, 7, 2, shade(col, -0.2), OUT, 1.2);
    wheel(ctx, 52, 86, 17, f); wheel(ctx, 160, 86, 17, f);
  };
}
function carFront(col, back = false) {
  return (ctx, f) => {
    const W = 130;
    softShadow(ctx, W / 2, 112, 60, 8, 0.45);
    tyre(ctx, 18, 98, 13, f); tyre(ctx, W - 18, 98, 13, f);
    // roof + glass
    poly(ctx, [[30, 52], [40, 22], [W - 40, 22], [W - 30, 52]], vgrad(ctx, 22, 52, [shade(col, 0.2), col]), OUT, 2.5);
    poly(ctx, [[36, 50], [45, 27], [W - 45, 27], [W - 36, 50]], glass(ctx, 27, 50), OUT, 1.8);
    shine(ctx, 50, 46, 58, 31);
    // body
    rr(ctx, 10, 50, W - 20, 50, 12, vgrad(ctx, 50, 100, [shade(col, 0.2), col, shade(col, -0.35)]));
    if (!back) {
      rr(ctx, 40, 68, W - 80, 16, 4, '#37474f', OUT, 1.5);
      for (let x = 46; x < W - 44; x += 7) line(ctx, x, 70, x, 82, '#78909c', 1.6);
      rr(ctx, 16, 62, 22, 12, 4, '#fff9c4', OUT, 1.5); rr(ctx, W - 38, 62, 22, 12, 4, '#fff9c4', OUT, 1.5);
      ell(ctx, 27, 68, 4, 3, '#ffffff', null); ell(ctx, W - 27, 68, 4, 3, '#ffffff', null);
    } else {
      rr(ctx, 16, 62, 20, 12, 3, '#ff1744', OUT, 1.5); rr(ctx, W - 36, 62, 20, 12, 3, '#ff1744', OUT, 1.5);
      rr(ctx, W / 2 - 20, 70, 40, 12, 2, '#fff', OUT, 1.2);
      text(ctx, 'ঢাকা গ ১১-২০২৬', W / 2, 76, 7, '#222');
    }
    rr(ctx, 6, 90, W - 12, 10, 4, '#9e9e9e', OUT, 1.5);
    // mirrors
    rr(ctx, 2, 46, 10, 8, 2, shade(col, -0.2), OUT, 1.2); rr(ctx, W - 12, 46, 10, 8, 2, shade(col, -0.2), OUT, 1.2);
  };
}

// ---------------------------------------------------------------- jeep (open-top, olive)
const JEEP = '#6b7d3a';
function jeepSide(ctx, f) {
  softShadow(ctx, 105, 108, 98, 9, 0.45);
  // spare wheel at the back
  ell(ctx, 10, 62, 9, 17, '#1d1b24', OUT, 2);
  // body box
  rr(ctx, 14, 52, 184, 40, 6, vgrad(ctx, 52, 92, [shade(JEEP, 0.2), JEEP, shade(JEEP, -0.35)]));
  // bonnet slope + windscreen frame
  poly(ctx, [[140, 52], [196, 56], [198, 64], [140, 64]], shade(JEEP, 0.12), OUT, 2);
  poly(ctx, [[132, 52], [140, 18], [146, 18], [140, 52]], '#3e4a22', OUT, 2);
  poly(ctx, [[134, 50], [140, 24], [143, 24], [138, 50]], glass(ctx, 24, 50), null);
  // roll bar
  line(ctx, 40, 52, 46, 22, '#2b2b2b', 5); line(ctx, 46, 22, 96, 22, '#2b2b2b', 5); line(ctx, 96, 22, 100, 52, '#2b2b2b', 5);
  // seats
  rr(ctx, 54, 36, 22, 18, 4, '#4e342e', OUT, 1.5); rr(ctx, 100, 36, 22, 18, 4, '#4e342e', OUT, 1.5);
  // wheel arches, door cut, star
  ctx.fillStyle = shade(JEEP, -0.5); ctx.beginPath(); ctx.arc(52, 92, 22, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(162, 92, 22, Math.PI, 0); ctx.fill();
  line(ctx, 92, 56, 92, 86, shade(JEEP, -0.45), 1.6);
  ctx.fillStyle = '#eceff1'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★', 116, 78);
  rr(ctx, 190, 64, 9, 10, 3, '#fff59d', OUT, 1.4);
  rr(ctx, 186, 84, 16, 7, 2, '#616161', OUT, 1.4);
  wheel(ctx, 52, 92, 18, f); wheel(ctx, 162, 92, 18, f);
}
function jeepFront(back) {
  return (ctx, f) => {
    const W = 130;
    softShadow(ctx, W / 2, 118, 60, 8, 0.45);
    tyre(ctx, 16, 102, 15, f, 9); tyre(ctx, W - 16, 102, 15, f, 9);
    // roll bar / windscreen
    rr(ctx, 26, 18, W - 52, 6, 3, '#2b2b2b', OUT, 1.5);
    line(ctx, 28, 22, 26, 52, '#2b2b2b', 5); line(ctx, W - 28, 22, W - 26, 52, '#2b2b2b', 5);
    if (!back) { rr(ctx, 30, 26, W - 60, 26, 3, glass(ctx, 26, 52), '#3e4a22', 3); shine(ctx, 40, 48, 48, 30); }
    else { rr(ctx, 40, 34, 22, 18, 4, '#4e342e', OUT, 1.5); rr(ctx, W - 62, 34, 22, 18, 4, '#4e342e', OUT, 1.5); ell(ctx, W / 2, 30, 18, 20, '#1d1b24', OUT, 2); ell(ctx, W / 2, 30, 9, 10, '#888', null); }
    rr(ctx, 8, 52, W - 16, 50, 6, vgrad(ctx, 52, 102, [shade(JEEP, 0.2), JEEP, shade(JEEP, -0.35)]));
    if (!back) {
      for (let x = 38; x < W - 36; x += 9) rr(ctx, x, 62, 5, 24, 2, '#2f3818', null);
      ell(ctx, 24, 72, 10, 10, '#fff9c4', OUT, 1.6); ell(ctx, W - 24, 72, 10, 10, '#fff9c4', OUT, 1.6);
    } else {
      rr(ctx, 16, 64, 14, 12, 3, '#ff1744', OUT, 1.5); rr(ctx, W - 30, 64, 14, 12, 3, '#ff1744', OUT, 1.5);
      rr(ctx, W / 2 - 18, 74, 36, 11, 2, '#fff', OUT, 1.2);
    }
    rr(ctx, 4, 94, W - 8, 9, 3, '#616161', OUT, 1.5);
  };
}

// ---------------------------------------------------------------- truck (painted Bangladeshi truck)
const TRUCK = '#e65100';
function truckArt(ctx, x, y, w, h) {
  // the painted flowers and stripes trucks here are famous for
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#ffca28'; ctx.fillRect(x, y, w, h * 0.22);
  ctx.fillStyle = '#2e7d32'; ctx.fillRect(x, y + h * 0.78, w, h * 0.22);
  for (let i = x + 14; i < x + w; i += 30) {
    ell(ctx, i, y + h * 0.5, 7, 7, '#e91e63', OUT, 1.2);
    ell(ctx, i, y + h * 0.5, 3, 3, '#ffeb3b', null);
    ell(ctx, i + 15, y + h * 0.11, 3, 3, '#d32f2f', null);
  }
  ctx.restore();
}
function truckSide(ctx, f) {
  softShadow(ctx, 150, 158, 146, 10, 0.45);
  // wooden cargo bed with high painted boards
  rr(ctx, 8, 36, 190, 92, 4, vgrad(ctx, 36, 128, ['#a1662f', '#7a4a1c']));
  for (let y = 50; y < 126; y += 14) line(ctx, 10, y, 196, y, rgba('#3e2210', 0.45), 1.5);
  truckArt(ctx, 12, 40, 182, 34);
  // cabin
  ctx.beginPath(); ctx.moveTo(204, 132); ctx.lineTo(204, 44); ctx.quadraticCurveTo(206, 30, 222, 30);
  ctx.lineTo(256, 30); ctx.quadraticCurveTo(276, 34, 284, 66); ctx.lineTo(290, 96); ctx.lineTo(292, 132); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 30, 132, [shade(TRUCK, 0.2), TRUCK, shade(TRUCK, -0.35)]); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  poly(ctx, [[232, 40], [258, 40], [274, 70], [232, 70]], glass(ctx, 40, 70), OUT, 2);
  shine(ctx, 242, 66, 252, 46);
  ell(ctx, 248, 60, 7, 7, '#8d5524', null);
  rr(ctx, 208, 76, 74, 10, 2, '#ffca28', OUT, 1.2);
  text(ctx, 'মায়ের দোয়া', 245, 82, 10, '#b71c1c');
  rr(ctx, 282, 98, 10, 12, 3, '#fff59d', OUT, 1.4);
  rr(ctx, 276, 124, 20, 9, 3, '#757575', OUT, 1.4);
  // chassis + wheels
  rr(ctx, 8, 126, 284, 12, 3, '#37474f', OUT, 1.5);
  wheel(ctx, 54, 140, 21, f); wheel(ctx, 104, 140, 21, f); wheel(ctx, 252, 140, 21, f);
}
function truckFront(back) {
  return (ctx, f) => {
    const W = 170;
    softShadow(ctx, W / 2, 172, 80, 9, 0.45);
    tyre(ctx, 22, 154, 18, f, 10); tyre(ctx, W - 22, 154, 18, f, 10);
    if (!back) {
      // the tall cargo boards peek over the cabin
      rr(ctx, 12, 8, W - 24, 34, 3, '#8d5a28');
      truckArt(ctx, 14, 10, W - 28, 30);
      rr(ctx, 10, 40, W - 20, 116, 12, vgrad(ctx, 40, 156, [shade(TRUCK, 0.2), TRUCK, shade(TRUCK, -0.35)]));
      rr(ctx, 22, 52, W - 44, 44, 6, glass(ctx, 52, 96), OUT, 2);
      line(ctx, W / 2, 52, W / 2, 96, OUT, 2.5);
      ell(ctx, W / 2 + 34, 82, 10, 10, '#8d5524', OUT, 1.4);
      shine(ctx, 34, 90, 48, 60);
      rr(ctx, 18, 102, W - 36, 14, 3, '#ffca28', OUT, 1.2);
      text(ctx, 'মায়ের দোয়া', W / 2, 109, 11, '#b71c1c');
      rr(ctx, W / 2 - 36, 120, 72, 24, 4, '#424242', OUT, 1.5);
      for (let x = W / 2 - 30; x < W / 2 + 34; x += 8) line(ctx, x, 123, x, 141, '#9e9e9e', 2);
      ell(ctx, 28, 132, 11, 10, '#fff9c4', OUT, 1.6); ell(ctx, W - 28, 132, 11, 10, '#fff9c4', OUT, 1.6);
    } else {
      rr(ctx, 8, 8, W - 16, 148, 4, vgrad(ctx, 8, 156, ['#a1662f', '#7a4a1c']));
      for (let y = 20; y < 150; y += 14) line(ctx, 10, y, W - 10, y, rgba('#3e2210', 0.45), 1.5);
      truckArt(ctx, 12, 12, W - 24, 60);
      text(ctx, 'হর্ন দিন', W / 2, 100, 16, '#ffeb3b', { stroke: '#3e2210', strokeW: 4 });
      rr(ctx, 16, 128, 18, 14, 3, '#ff1744', OUT, 1.5); rr(ctx, W - 34, 128, 18, 14, 3, '#ff1744', OUT, 1.5);
      rr(ctx, W / 2 - 24, 130, 48, 13, 2, '#fff', OUT, 1.2);
    }
    rr(ctx, 4, 150, W - 8, 10, 3, '#616161', OUT, 1.5);
  };
}

export const CAR_COLORS = ['#c62828', '#1565c0', '#f5f5f5', '#2e7d32'];

export function makeCars(scene) {
  sheet(scene, 'car', 210, 110, carSide(CAR_COLORS[0]));
  sheet(scene, 'car_front', 130, 118, carFront(CAR_COLORS[0]));
  sheet(scene, 'car_back', 130, 118, carFront(CAR_COLORS[0], true));
  sheet(scene, 'jeep', 210, 118, jeepSide);
  sheet(scene, 'jeep_front', 130, 126, jeepFront(false));
  sheet(scene, 'jeep_back', 130, 126, jeepFront(true));
  sheet(scene, 'truck', 300, 170, truckSide);
  sheet(scene, 'truck_front', 170, 178, truckFront(false));
  sheet(scene, 'truck_back', 170, 178, truckFront(true));
  // traffic cars in other colours (side + views)
  CAR_COLORS.slice(1).forEach((c, i) => {
    sheet(scene, `tcar${i}`, 210, 110, carSide(c));
    sheet(scene, `tcar${i}_front`, 130, 118, carFront(c));
    sheet(scene, `tcar${i}_back`, 130, 118, carFront(c, true));
  });
}
