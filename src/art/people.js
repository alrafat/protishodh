import { OUT, canvasTex, shade, rgba, ell, rr, poly, line, hgrad, softShadow } from './util.js';

// Chibi characters, painted in 3 directions (down / up / side-left) with walk + idle frames.
export const FW = 64;
export const FH = 92;
const GROUND = 86;
let BLINK = false; // set while painting the blink frames

// ---------------------------------------------------------------- patterns
const patCache = new Map();
function checkPattern(ctx, a, b, size = 4) {
  const key = `${a}|${b}|${size}`;
  if (!patCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = size * 2;
    const x = c.getContext('2d');
    x.fillStyle = a; x.fillRect(0, 0, size * 2, size * 2);
    x.fillStyle = rgba(b, 0.75); x.fillRect(0, 0, size, size * 2);
    x.fillStyle = rgba(b, 0.55); x.fillRect(0, 0, size * 2, size);
    patCache.set(key, c);
  }
  return ctx.createPattern(patCache.get(key), 'repeat');
}

// ---------------------------------------------------------------- hair shapes
const SPIKY_FRONT = [[-17, 3], [-18.5, -7], [-15, -15], [-17.5, -21], [-9, -19], [-6, -27], [-1, -20], [4, -28.5], [7, -19],
  [14, -24], [13, -15], [19.5, -14], [17, -6], [17.5, 3], [14.5, -2], [11, -6.5], [7, -3], [3, -8], [-1, -3.5], [-5, -8], [-9, -3.5], [-13, -6.5], [-15.5, -1]];
const SPIKY_SIDE = [[-16, -1], [-17, -12], [-11, -19], [-12.5, -25], [-4, -21], [0, -29], [4, -20], [10.5, -26], [11, -17],
  [18.5, -17], [16, -9], [19.5, -3], [16.5, 6], [13, 11], [9.5, 4], [7, -2], [1, -6], [-5, -5], [-10, -7], [-13.5, -2]];

function hairPath(ctx, c, hx, hy, view) {
  const s = c.hairStyle;
  ctx.beginPath();
  if (view === 'back') {
    if (s === 'spiky') {
      const pts = SPIKY_FRONT.slice(0, 14);
      ctx.moveTo(hx + pts[0][0], hy + pts[0][1]);
      pts.forEach(([x, y]) => ctx.lineTo(hx + x, hy + y));
      ctx.lineTo(hx + 16, hy + 10);
      ctx.quadraticCurveTo(hx, hy + 15, hx - 16, hy + 10);
    } else if (s === 'long' || s === 'bun') {
      ctx.ellipse(hx, hy + 2, 18.5, 19, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(hx - 17, hy + 6);
      ctx.bezierCurveTo(hx - 20, hy - 15, hx + 20, hy - 15, hx + 17, hy + 6);
      ctx.quadraticCurveTo(hx, hy + 14, hx - 17, hy + 6);
    }
    return;
  }
  if (view === 'side') {
    if (s === 'spiky') {
      ctx.moveTo(hx + SPIKY_SIDE[0][0], hy + SPIKY_SIDE[0][1]);
      SPIKY_SIDE.forEach(([x, y]) => ctx.lineTo(hx + x, hy + y));
    } else if (s === 'long' || s === 'bun') {
      ctx.moveTo(hx - 15, hy - 3);
      ctx.bezierCurveTo(hx - 12, hy - 22, hx + 20, hy - 20, hx + 19, hy + 4);
      ctx.lineTo(hx + 18, hy + 20);
      ctx.lineTo(hx + 6, hy + 19);
      ctx.lineTo(hx + 7, hy + 2);
      ctx.quadraticCurveTo(hx - 2, hy - 6, hx - 15, hy - 3);
    } else {
      ctx.moveTo(hx - 16, hy - 3);
      ctx.bezierCurveTo(hx - 13, hy - 21, hx + 17, hy - 21, hx + 17.5, hy - 2);
      ctx.lineTo(hx + 16, hy + 9);
      ctx.lineTo(hx + 9.5, hy + 9);
      ctx.lineTo(hx + 8, hy - 1);
      ctx.quadraticCurveTo(hx - 3, hy - 8, hx - 16, hy - 3);
    }
    ctx.closePath();
    return;
  }
  // front
  if (s === 'spiky') {
    ctx.moveTo(hx + SPIKY_FRONT[0][0], hy + SPIKY_FRONT[0][1]);
    SPIKY_FRONT.forEach(([x, y]) => ctx.lineTo(hx + x, hy + y));
  } else if (s === 'long' || s === 'bun') {
    ctx.moveTo(hx - 18, hy + 16);
    ctx.bezierCurveTo(hx - 21, hy - 16, hx + 21, hy - 16, hx + 18, hy + 16);
    ctx.lineTo(hx + 13.5, hy + 15);
    ctx.lineTo(hx + 14, hy - 2);
    ctx.quadraticCurveTo(hx + 7, hy - 11, hx, hy - 11);
    ctx.quadraticCurveTo(hx - 7, hy - 11, hx - 14, hy - 2);
    ctx.lineTo(hx - 13.5, hy + 15);
  } else if (s === 'side') {
    ctx.moveTo(hx - 17.3, hy + 2);
    ctx.bezierCurveTo(hx - 19, hy - 16, hx + 19, hy - 17, hx + 17.3, hy + 2);
    ctx.lineTo(hx + 15.5, hy - 5);
    ctx.quadraticCurveTo(hx + 3, hy - 13, hx - 9, hy - 10);
    ctx.quadraticCurveTo(hx - 14, hy - 6, hx - 15.5, hy - 1);
  } else {
    // short
    ctx.moveTo(hx - 17.3, hy + 2);
    ctx.bezierCurveTo(hx - 19, hy - 16, hx + 19, hy - 16, hx + 17.3, hy + 2);
    ctx.lineTo(hx + 15, hy - 3);
    ctx.quadraticCurveTo(hx + 7, hy - 9, hx, hy - 6.5);
    ctx.quadraticCurveTo(hx - 7, hy - 9, hx - 15, hy - 3);
  }
  ctx.closePath();
}

function drawHair(ctx, c, hx, hy, view) {
  if (c.hairStyle === 'bald') {
    if (view !== 'side') {
      ell(ctx, hx - 15.5, hy - 1, 3, 6, c.hair, OUT, 1.5);
      ell(ctx, hx + 15.5, hy - 1, 3, 6, c.hair, OUT, 1.5);
    } else ell(ctx, hx + 13, hy + 1, 4, 7, c.hair, OUT, 1.5);
    return;
  }
  hairPath(ctx, c, hx, hy, view);
  const g = ctx.createLinearGradient(hx - 10, hy - 22, hx + 12, hy + 8);
  g.addColorStop(0, shade(c.hair, 0.28));
  g.addColorStop(1, shade(c.hair, -0.15));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  // shine
  ctx.strokeStyle = rgba('#ffffff', 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (view === 'side') ctx.arc(hx + 2, hy - 4, 11, Math.PI * 1.2, Math.PI * 1.55);
  else ctx.arc(hx - 2, hy - 2, 12, Math.PI * 1.15, Math.PI * 1.45);
  ctx.stroke();
  if (c.hairStyle === 'bun') {
    const bx = view === 'side' ? hx + 12 : hx;
    ell(ctx, bx, hy - 18, 7, 6, shade(c.hair, 0.1));
  }
}

function drawHat(ctx, c, hx, hy, view) {
  if (c.tupi) {
    ctx.beginPath();
    ctx.ellipse(hx, hy - 8, 15.5, 10, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#fbfbf5'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = rgba('#9aa', 0.6);
    for (let i = -10; i <= 10; i += 5) ctx.fillRect(hx + i - 1, hy - 13, 2, 2);
  }
  if (c.cap) {
    ctx.beginPath();
    ctx.ellipse(hx, hy - 7, 17, 12, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = c.cap; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    if (view === 'down') ell(ctx, hx, hy - 7, 14, 3.5, shade(c.cap, -0.25));
    if (view === 'side') ell(ctx, hx - 17, hy - 7, 9, 3, shade(c.cap, -0.25));
  }
  if (c.beret) {
    ell(ctx, hx + 2, hy - 13, 17, 7, c.beret);
    if (view === 'down') ell(ctx, hx - 6, hy - 12, 3, 3, '#e6c35c', OUT, 1.2);
  }
  if (c.headGamcha) {
    rr(ctx, hx - 17, hy - 12, 34, 8, 4, checkPattern(ctx, c.headGamcha, '#ffffff', 3));
  }
}

function drawFace(ctx, c, hx, hy) {
  ell(ctx, hx - 10.5, hy + 7, 3.4, 2, 'rgba(255,100,100,0.3)', null);
  ell(ctx, hx + 10.5, hy + 7, 3.4, 2, 'rgba(255,100,100,0.3)', null);
  if (c.mask) rr(ctx, hx - 16.5, hy - 3.5, 33, 10, 4, '#17151d');
  if (c.shades) {
    rr(ctx, hx - 13.5, hy - 1, 11, 7.5, 3, '#121216', OUT, 1.5);
    rr(ctx, hx + 2.5, hy - 1, 11, 7.5, 3, '#121216', OUT, 1.5);
    line(ctx, hx - 2.5, hy + 1, hx + 2.5, hy + 1, '#121216', 2);
    line(ctx, hx - 11, hy + 1, hx - 8, hy + 0.5, 'rgba(255,255,255,0.7)', 1.5);
    line(ctx, hx + 5, hy + 1, hx + 8, hy + 0.5, 'rgba(255,255,255,0.7)', 1.5);
  } else {
    for (const s of [-1, 1]) {
      const ex = hx + s * 6.3;
      const ey = hy + 2;
      if (BLINK) {
        ctx.lineWidth = 1.6; ctx.strokeStyle = OUT;
        ctx.beginPath(); ctx.moveTo(ex - 3.2, ey + 0.5); ctx.quadraticCurveTo(ex, ey + 2.6, ex + 3.2, ey + 0.5); ctx.stroke();
      } else {
        ell(ctx, ex, ey, 3.3, 4.2, '#ffffff', OUT, 1.4);
        ell(ctx, ex + 0.3, ey + 0.8, 2.1, 2.7, c.eye || '#2a1a10', null);
        ell(ctx, ex + 0.3, ey + 1.1, 1.1, 1.5, '#0b0705', null);                  // pupil
        ell(ctx, ex + 1, ey - 0.4, 0.95, 0.95, '#ffffff', null);
        ell(ctx, ex - 0.9, ey + 2.3, 0.5, 0.5, 'rgba(255,255,255,0.8)', null);  // small second sparkle
        line(ctx, ex - 3.1, ey - 2.6, ex + 3.1, ey - 2.9, rgba(OUT, 0.55), 1.2); // upper lid line
      }
      const browY = ey - 7;
      if (c.mood === 'angry' || c.mood === 'determined') {
        const tilt = c.mood === 'angry' ? 3 : 1.6;
        line(ctx, ex - 3.5 * s, browY - tilt, ex + 3 * s, browY + tilt * 0.6, shade(c.hair === '#fbfbf5' ? '#888' : c.hair, -0.2), 2.2);
      } else {
        // soft eyebrows on everyone (a little arch)
        ctx.lineWidth = 1.8; ctx.strokeStyle = shade(c.hair === '#fbfbf5' ? '#9a9a9a' : c.hair, -0.25);
        ctx.beginPath(); ctx.moveTo(ex - 3.2 * s, browY + 0.6); ctx.quadraticCurveTo(ex, browY - 1.4, ex + 3.2 * s, browY + 0.2); ctx.stroke();
      }
    }
    if (c.glasses) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#3b3b45';
      ctx.beginPath(); ctx.arc(hx - 6.3, hy + 2, 5.2, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx + 6.3, hy + 2, 5.2, 0, Math.PI * 2); ctx.stroke();
      line(ctx, hx - 1.1, hy + 1.5, hx + 1.1, hy + 1.5, '#3b3b45', 1.5);
    }
  }
  ell(ctx, hx, hy + 7, 1.4, 1, shade(c.skin, -0.35), null);
  if (c.beard) {
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy + 4);
    ctx.quadraticCurveTo(hx - 12, hy + 21, hx, hy + 23);
    ctx.quadraticCurveTo(hx + 12, hy + 21, hx + 13, hy + 4);
    ctx.quadraticCurveTo(hx, hy + 12, hx - 13, hy + 4);
    ctx.fillStyle = c.beardColor || '#ececec'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = OUT; ctx.stroke();
  }
  if (c.mustache || c.beard) {
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy + 10.5);
    ctx.quadraticCurveTo(hx, hy + 6.5, hx + 6, hy + 10.5);
    ctx.quadraticCurveTo(hx, hy + 9, hx - 6, hy + 10.5);
    ctx.fillStyle = c.beard ? (c.beardColor || '#dcdcdc') : shade(c.hair, -0.1); ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = OUT; ctx.stroke();
  }
  // mouth
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = '#5a2a22';
  ctx.beginPath();
  const my = hy + 12;
  if (c.mood === 'angry') { ctx.moveTo(hx - 3.5, my + 1); ctx.quadraticCurveTo(hx, my - 1.5, hx + 3.5, my + 1); }
  else if (c.mood === 'happy') { ctx.moveTo(hx - 4, my - 1); ctx.quadraticCurveTo(hx, my + 3.5, hx + 4, my - 1); }
  else { ctx.moveTo(hx - 2.8, my); ctx.quadraticCurveTo(hx, my + 1.8, hx + 2.8, my); }
  ctx.stroke();
}

function vgradBag(ctx, col) { const g = ctx.createLinearGradient(0, 36, 0, 58); g.addColorStop(0, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.2)); return g; }

// ---------------------------------------------------------------- body parts
function legsFront(ctx, c, sw, sit) {
  const shoe = c.shoes || '#3c3a48';
  if (sit) {
    rr(ctx, 22, 64, 9, 11, 3, c.legStyle === 'lungi' ? checkPattern(ctx, c.pants, c.pants2 || '#fff') : c.pants);
    rr(ctx, 33, 64, 9, 11, 3, c.legStyle === 'lungi' ? checkPattern(ctx, c.pants, c.pants2 || '#fff') : c.pants);
    ell(ctx, 26.5, 77, 5.5, 3, shoe);
    ell(ctx, 37.5, 77, 5.5, 3, shoe);
    return;
  }
  const lL = Math.max(0, sw) * 3;
  const lR = Math.max(0, -sw) * 3;
  if (c.legStyle === 'lungi') {
    rr(ctx, 24.5, 71 - lL, 7, 12, 3, c.skin);
    rr(ctx, 32.5, 71 - lR, 7, 12, 3, c.skin);
    ell(ctx, 28, 83 - lL, 5.2, 2.6, shoe);
    ell(ctx, 36, 83 - lR, 5.2, 2.6, shoe);
    poly(ctx, [[19.5, 58], [44.5, 58], [46.5, 75], [17.5, 75]], checkPattern(ctx, c.pants, c.pants2 || '#ffffff'));
    line(ctx, 33, 60, 31, 74, 'rgba(0,0,0,0.25)', 1.5);
    return;
  }
  if (c.legStyle === 'shorts') {
    rr(ctx, 24, 66, 7.5, 15 - lL, 3, c.skin);
    rr(ctx, 32.5, 66, 7.5, 15 - lR, 3, c.skin);
    rr(ctx, 21, 58, 22, 11, 4, c.pants);
  } else {
    rr(ctx, 23, 59, 9, 23 - lL, 3, hgrad(ctx, 23, 32, [shade(c.pants, 0.12), c.pants]));
    rr(ctx, 32, 59, 9, 23 - lR, 3, hgrad(ctx, 32, 41, [c.pants, shade(c.pants, -0.2)]));
  }
  ell(ctx, 27.5, 82 - lL, 5.8, 3.1, shoe);
  ell(ctx, 36.5, 82 - lR, 5.8, 3.1, shoe);
}

function torso(ctx, c, view, sit) {
  const long = c.shirtStyle === 'panjabi' || c.shirtStyle === 'kameez';
  const side = view === 'side';
  const top = 40;
  const h = long ? 31 : 22;
  const w = side ? (c.belly ? 25 : 20) : (c.belly ? 33 : 28);
  const x = side ? 32 - w / 2 + 1 : 32 - w / 2;
  const g = hgrad(ctx, x, x + w, [shade(c.shirt, 0.2), c.shirt, shade(c.shirt, -0.25)]);
  rr(ctx, x, top, w, h, side ? 8 : 9, g);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, top, w, h, 8); ctx.clip();
  if (c.shirtStyle === 'stripe') {
    ctx.fillStyle = rgba(c.shirt2 || '#fff', 0.85);
    for (let y = top + 4; y < top + h; y += 6) ctx.fillRect(x, y, w, 2.5);
  }
  if (c.shirtStyle === 'jacket' && view === 'down') {
    ctx.fillStyle = c.shirt2; ctx.fillRect(28, top, 8, h);
    line(ctx, 28, top + 1, 28, top + h, shade(c.shirt, -0.45), 1.6);
    line(ctx, 36, top + 1, 36, top + h, shade(c.shirt, -0.45), 1.6);
    ctx.fillStyle = shade(c.shirt, -0.3); ctx.fillRect(x, top + h - 4, w, 4);
  }
  if (c.shirtStyle === 'jacket' && view !== 'down') {
    ctx.fillStyle = shade(c.shirt, -0.3); ctx.fillRect(x, top + h - 4, w, 4);
  }
  if (c.shirtStyle === 'vest') {
    ctx.fillStyle = c.shirt2;
    if (view === 'down') { ctx.fillRect(x, top, 8, h); ctx.fillRect(x + w - 8, top, 8, h); }
    else if (view === 'up') ctx.fillRect(x, top, w, h);
    else ctx.fillRect(x + 4, top, w - 6, h);
  }
  if (c.shirtStyle === 'uniform') {
    ctx.fillStyle = '#3e2c20'; ctx.fillRect(x, top + h - 7, w, 4);
    if (view === 'down') {
      ell(ctx, 38, top + 8, 2.4, 2.4, '#f2cf5b', OUT, 1);
      ctx.fillStyle = shade(c.shirt, -0.2); ctx.fillRect(24, top + 6, 6, 5);
    }
  }
  if (c.shirtStyle === 'panjabi' && view === 'down') {
    line(ctx, 32, top + 1, 32, top + 14, shade(c.shirt, -0.3), 1.4);
    [4, 8, 12].forEach((d) => ell(ctx, 32, top + d, 0.9, 0.9, '#b8a77a', null));
  }
  if (c.shirtStyle === 'kameez' && view === 'down') {
    ctx.fillStyle = rgba('#ffffff', 0.35);
    for (let i = 0; i < 5; i++) ell(ctx, x + 5 + i * 5, top + h - 5, 1.6, 1.6, rgba('#fff', 0.55), null);
  }
  if (c.shirtStyle === 'hoodie' && view === 'down') {
    rr(ctx, 24, top + 12, 16, 7, 3, shade(c.shirt, -0.15), OUT, 1.2);
    line(ctx, 29, top + 1, 29, top + 8, '#ddd', 1.2);
    line(ctx, 35, top + 1, 35, top + 8, '#ddd', 1.2);
  }
  if (c.apron && view !== 'up') {
    ctx.fillStyle = c.apron; ctx.fillRect(side ? x + 1 : x + 5, top + 6, side ? 8 : w - 10, h);
  }
  ctx.restore();
  // dupatta sash
  if (c.dupatta) {
    if (view === 'down') poly(ctx, [[19, 41], [26, 40], [46, 66], [39, 68]], c.dupatta, OUT, 1.6);
    else if (view === 'up') poly(ctx, [[38, 40], [45, 41], [27, 68], [19, 66]], c.dupatta, OUT, 1.6);
    else poly(ctx, [[28, 40], [36, 40], [40, 70], [33, 70]], c.dupatta, OUT, 1.6);
  }
}

function gamcha(ctx, c, view) {
  if (!c.gamcha) return;
  const pat = checkPattern(ctx, c.gamcha, '#ffffff', 3);
  if (view === 'side') {
    rr(ctx, 23, 38, 19, 6, 3, pat);
    rr(ctx, 21, 41, 6, 15, 2, pat);
  } else {
    rr(ctx, 20, 37.5, 24, 6.5, 3, pat);
    if (view === 'down') rr(ctx, 35, 41, 6.5, 15, 2.5, pat);
    else { rr(ctx, 28, 41, 5, 10, 2, pat); rr(ctx, 32, 41, 5, 12, 2, pat); }
  }
}

function armsFront(ctx, c, sw, view) {
  const sl = c.sleeve || c.shirt;
  const bx = c.belly ? 2 : 0;
  const yl = 43 + sw * 2;
  const yr = 43 - sw * 2;
  rr(ctx, 12 - bx, yl, 8, 17, 4, shade(sl, view === 'up' ? -0.2 : 0));
  ell(ctx, 16 - bx, yl + 18, 3.9, 3.9, c.skin);
  rr(ctx, 44 + bx, yr, 8, 17, 4, shade(sl, view === 'up' ? 0 : -0.22));
  ell(ctx, 48 + bx, yr + 18, 3.9, 3.9, c.skin);
}

function limb(ctx, px, py, ang, w, len, fill, end, endR, endFill) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(ang);
  rr(ctx, -w / 2, 0, w, len, w / 2, fill);
  if (end === 'hand') ell(ctx, 0, len + 1, endR, endR, endFill);
  if (end === 'foot') ell(ctx, -3, len, endR + 2, 3, endFill);
  ctx.restore();
}

// ---------------------------------------------------------------- views
function drawFront(ctx, c, sw, back, sit) {
  const view = back ? 'up' : 'down';
  const hx = 32;
  const hy = 26;
  if (!back && (c.hairStyle === 'long' || c.hairStyle === 'bun')) rr(ctx, 13.5, 16, 37, 30, 13, shade(c.hair, -0.1));
  if (c.hood) ell(ctx, hx, hy + 1, 20.5, 20, shade(c.shirt, -0.1));
  legsFront(ctx, c, sw, sit);
  if (back) gamcha(ctx, c, view);
  if (c.bag && !back) { line(ctx, 22, 36, 24, 54, shade(c.bag, -0.2), 3); line(ctx, 42, 36, 40, 54, shade(c.bag, -0.2), 3); }
  torso(ctx, c, view, sit);
  if (c.bag && back) { rr(ctx, 21, 36, 22, 22, 6, vgradBag(ctx, c.bag)); rr(ctx, 25, 46, 14, 7, 3, shade(c.bag, -0.25), OUT, 1.2); }
  if (c.bag && !back) { line(ctx, 24, 36, 25, 54, c.bag, 2.4); line(ctx, 40, 36, 39, 54, c.bag, 2.4); }
  armsFront(ctx, c, sit ? 0 : sw, view);
  if (!back) gamcha(ctx, c, view);
  // head
  ell(ctx, hx - 16.5, hy + 2, 3.2, 4.2, shade(c.skin, -0.08));
  ell(ctx, hx + 16.5, hy + 2, 3.2, 4.2, shade(c.skin, -0.08));
  const g = ctx.createRadialGradient(hx - 5, hy - 7, 2, hx, hy, 20);
  g.addColorStop(0, shade(c.skin, 0.16));
  g.addColorStop(1, shade(c.skin, -0.14));
  // soft shadow the head throws on the neck/collar
  ell(ctx, hx, hy + 15, 10, 3.2, 'rgba(20,10,10,0.22)', null);
  ell(ctx, hx, hy, 16.8, 16.2, g);
  // rim light from the sun (upper left)
  ctx.save(); ctx.beginPath(); ctx.ellipse(hx, hy, 16.8, 16.2, 0, 0, Math.PI * 2); ctx.clip();
  ctx.lineWidth = 2.4; ctx.strokeStyle = rgba('#ffffff', 0.22);
  ctx.beginPath(); ctx.arc(hx + 1.5, hy + 1.5, 15.5, Math.PI * 0.95, Math.PI * 1.45); ctx.stroke();
  ctx.restore();
  if (!back) drawFace(ctx, c, hx, hy);
  if (c.hood) {
    ctx.lineWidth = 5; ctx.strokeStyle = shade(c.shirt, -0.05);
    ctx.beginPath(); ctx.arc(hx, hy + 1, 18, back ? 0 : Math.PI * 0.85, back ? Math.PI * 2 : Math.PI * 2.15); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.arc(hx, hy + 1, 20.5, back ? 0 : Math.PI * 0.85, back ? Math.PI * 2 : Math.PI * 2.15); ctx.stroke();
  } else {
    drawHair(ctx, c, hx, hy, back ? 'back' : 'front');
  }
  drawHat(ctx, c, hx, hy, view);
}

function drawSide(ctx, c, sw, frame) {
  const hx = 30;
  const hy = 26;
  const pant = c.legStyle === 'lungi' ? c.skin : c.pants;
  const shoe = c.shoes || '#3c3a48';
  const a = sw * 0.42;
  // far leg / far arm
  limb(ctx, 33, 59, -a, 8.5, 22, shade(pant, -0.25), 'foot', 3, shade(shoe, -0.2));
  limb(ctx, 33, 44, a * 0.9, 7, 16, shade(c.sleeve || c.shirt, -0.3), 'hand', 3.6, shade(c.skin, -0.15));
  limb(ctx, 31, 59, a, 8.5, 22, pant, 'foot', 3, shoe);
  if (c.legStyle === 'lungi') {
    poly(ctx, [[23, 58], [42, 58], [43 + a * 4, 75], [22 + a * 6, 75]], checkPattern(ctx, c.pants, c.pants2 || '#fff'));
  }
  if (c.legStyle === 'shorts') rr(ctx, 23, 57, 19, 11, 4, c.pants);
  if (c.bag) rr(ctx, 36, 36, 12, 22, 5, vgradBag(ctx, c.bag));
  torso(ctx, c, 'side', false);
  gamcha(ctx, c, 'side');
  if (c.bag) line(ctx, 37, 36, 30, 52, shade(c.bag, -0.2), 2.6);
  limb(ctx, 31, 44, -a * 0.9, 7, 16, c.sleeve || c.shirt, 'hand', 3.6, c.skin);
  // head
  if (c.hairStyle === 'long' || c.hairStyle === 'bun') rr(ctx, 28, 18, 21, 30, 9, shade(c.hair, -0.12));
  if (c.hood) ell(ctx, hx + 2, hy + 1, 19.5, 19.5, shade(c.shirt, -0.1));
  ell(ctx, hx + 5, hy + 2, 3.4, 4.3, shade(c.skin, -0.1));
  const g = ctx.createRadialGradient(hx - 6, hy - 7, 2, hx, hy, 20);
  g.addColorStop(0, shade(c.skin, 0.16));
  g.addColorStop(1, shade(c.skin, -0.14));
  ell(ctx, hx, hy, 16.2, 16, g);
  ell(ctx, hx - 15.8, hy + 4.5, 2.2, 2.4, shade(c.skin, 0.02), OUT, 1.6); // nose
  ell(ctx, hx - 15.8, hy + 4.5, 2.2, 2.4, shade(c.skin, 0.02), null);
  // face (profile)
  if (c.mask) rr(ctx, hx - 17, hy - 3.5, 22, 10, 4, '#17151d');
  if (c.shades) {
    rr(ctx, hx - 15, hy - 1, 10, 7, 3, '#121216', OUT, 1.5);
    line(ctx, hx - 5, hy + 1, hx + 6, hy, '#121216', 1.8);
  } else {
    if (BLINK) { ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(hx - 11, hy + 2.5); ctx.quadraticCurveTo(hx - 8.5, hy + 4.5, hx - 6, hy + 2.5); ctx.stroke(); } else {
      ell(ctx, hx - 8.5, hy + 2, 2.7, 4, '#ffffff', OUT, 1.3);
      ell(ctx, hx - 9.6, hy + 2.8, 1.7, 2.6, c.eye || '#2a1a10', null);
      ell(ctx, hx - 9.8, hy + 3.1, 0.9, 1.4, '#0b0705', null);
      ell(ctx, hx - 9, hy + 1.6, 0.8, 0.8, '#fff', null);
    }
    if (c.glasses) { ctx.lineWidth = 1.5; ctx.strokeStyle = '#3b3b45'; ctx.beginPath(); ctx.arc(hx - 8.5, hy + 2, 5, 0, Math.PI * 2); ctx.stroke(); line(ctx, hx - 3.5, hy + 1.5, hx + 5, hy + 1, '#3b3b45', 1.4); }
    const angry = c.mood === 'angry' || c.mood === 'determined';
    line(ctx, hx - 12, hy - 5 + (angry ? 1.2 : 0), hx - 6, hy - 6 - (angry ? 0.8 : 0), shade(c.hair, -0.2), 2);
  }
  ell(ctx, hx - 6, hy + 8, 2.6, 1.6, 'rgba(255,100,100,0.3)', null);
  if (c.beard) {
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy + 6);
    ctx.quadraticCurveTo(hx - 13, hy + 20, hx - 3, hy + 21);
    ctx.quadraticCurveTo(hx + 7, hy + 16, hx + 4, hy + 6);
    ctx.closePath();
    ctx.fillStyle = c.beardColor || '#ececec'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
  } else if (c.mustache) {
    rr(ctx, hx - 15, hy + 8, 8, 3, 1.5, shade(c.hair, -0.1), OUT, 1);
  }
  line(ctx, hx - 13.5, hy + 12, hx - 9.5, hy + 12.5, '#5a2a22', 1.6);
  if (c.hood) {
    ctx.lineWidth = 5; ctx.strokeStyle = shade(c.shirt, -0.05);
    ctx.beginPath(); ctx.arc(hx + 2, hy + 1, 17, Math.PI * 1.15, Math.PI * 2.6); ctx.stroke();
  } else drawHair(ctx, c, hx, hy, 'side');
  drawHat(ctx, c, hx, hy, 'side');
}

export function drawPerson(ctx, c, dir, frame, pose = 'walk') {
  const walk = pose === 'walk';
  const sw = walk ? [0, 1, 0, -1][frame] : 0;
  let bob = 0;
  if (walk) bob = frame % 2 ? -1.6 : 0;
  if (pose === 'idle' && frame === 1) bob = 0.9;
  const sit = pose === 'sit';
  softShadow(ctx, 32, GROUND, 18, 5.5, 0.42);
  ctx.save();
  ctx.translate(0, bob + (sit ? 7 : 0));
  if (dir === 'side') drawSide(ctx, c, sw, frame);
  else drawFront(ctx, c, sw, dir === 'up', sit);
  ctx.restore();
}

// ---------------------------------------------------------------- texture builders
const DIRS = ['down', 'up', 'side'];

export function makePersonSheet(scene, key, c) {
  const tex = canvasTex(scene, key, FW * 6, FH * 4, (ctx) => {
    DIRS.forEach((d, r) => {
      for (let f = 0; f < 4; f++) {
        ctx.save(); ctx.translate(f * FW, r * FH); drawPerson(ctx, c, d, f, 'walk'); ctx.restore();
      }
      for (let f = 0; f < 2; f++) {
        ctx.save(); ctx.translate((4 + f) * FW, r * FH); drawPerson(ctx, c, d, f, 'idle'); ctx.restore();
      }
    });
    ctx.save(); ctx.translate(0, 3 * FH); drawPerson(ctx, c, 'down', 0, 'sit'); ctx.restore();
    BLINK = true;
    ctx.save(); ctx.translate(FW, 3 * FH); drawPerson(ctx, c, 'down', 0, 'idle'); ctx.restore();
    ctx.save(); ctx.translate(2 * FW, 3 * FH); drawPerson(ctx, c, 'side', 0, 'idle'); ctx.restore();
    BLINK = false;
  });
  if (tex.has('sit')) return tex; // repainted in place: frames + anims already exist
  DIRS.forEach((d, r) => {
    for (let f = 0; f < 4; f++) tex.add(`${d}_w${f}`, 0, f * FW, r * FH, FW, FH);
    for (let f = 0; f < 2; f++) tex.add(`${d}_i${f}`, 0, (4 + f) * FW, r * FH, FW, FH);
  });
  tex.add('sit', 0, 0, 3 * FH, FW, FH);
  tex.add('down_b', 0, FW, 3 * FH, FW, FH);
  tex.add('side_b', 0, 2 * FW, 3 * FH, FW, FH);
  tex.add('up_b', 0, 4 * FW, 1 * FH, FW, FH); // nothing to blink from behind
  for (const d of DIRS) {
    scene.anims.create({ key: `${key}_walk_${d}`, frames: [0, 1, 2, 3].map((f) => ({ key, frame: `${d}_w${f}` })), frameRate: 9, repeat: -1 });
    scene.anims.create({ key: `${key}_run_${d}`, frames: [0, 1, 2, 3].map((f) => ({ key, frame: `${d}_w${f}` })), frameRate: 14, repeat: -1 });
    // breathe in, out, ... and blink now and then
    scene.anims.create({ key: `${key}_idle_${d}`, frames: [
      { key, frame: `${d}_i0`, duration: 620 }, { key, frame: `${d}_i1`, duration: 620 },
      { key, frame: `${d}_i0`, duration: 520 }, { key, frame: `${d}_b`, duration: 110 },
      { key, frame: `${d}_i0`, duration: 380 }, { key, frame: `${d}_i1`, duration: 620 },
    ], frameRate: 10, repeat: -1 });
  }
  return tex;
}

export function makePortrait(scene, key, c, bg = '#3a5f8f') {
  const S = 180;
  canvasTex(scene, key, S, S, (ctx) => {
    ctx.save();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); ctx.clip();
    const g = ctx.createRadialGradient(S / 2, S / 3, 10, S / 2, S / 2, S / 1.3);
    g.addColorStop(0, shade(bg, 0.35));
    g.addColorStop(1, shade(bg, -0.45));
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const k = 3.7;
    ctx.translate(S / 2 - 32 * k, 112 - 26 * k);
    ctx.scale(k, k);
    drawPerson(ctx, { ...c }, 'down', 0, 'idle');
    ctx.restore();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffd54f';
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); ctx.stroke();
  });
}
