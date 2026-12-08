// Painting helpers. All game art is painted at runtime with the Canvas 2D API
// (gradients, outlines, soft shadows) and turned into Phaser textures.

import { R, makeHD } from './hd.js';

export const OUT = '#1e1a2b'; // outline ink
export const FONT_BN = '"Hind Siliguri", sans-serif';

export function canvasTex(scene, key, w, h, draw) {
  let tex;
  if (scene.textures.exists(key)) {
    // repaint in place so images already using this texture update too
    tex = scene.textures.get(key);
    tex.getContext().setTransform(1, 0, 0, 1, 0, 0);
    tex.getContext().clearRect(0, 0, tex.width, tex.height);
  } else {
    tex = scene.textures.createCanvas(key, Math.ceil(w * R), Math.ceil(h * R));
    makeHD(tex, w, h);
  }
  const ctx = tex.getContext();
  ctx.save();
  ctx.scale(R, R); // paint in logical units, R× pixels
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, w, h, tex);
  ctx.restore();
  tex.refresh();
  return tex;
}

// ---------- colour
function toRGB(c) {
  if (typeof c === 'number') return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  let h = c.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shade(c, amt) {
  const [r, g, b] = toRGB(c);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
export function rgba(c, a) {
  const [r, g, b] = toRGB(c);
  return `rgba(${r},${g},${b},${a})`;
}
export const css = (c) => (typeof c === 'number' ? `#${c.toString(16).padStart(6, '0')}` : c);

// ---------- seeded random
export function rng(seed) {
  let s = typeof seed === 'string' ? [...seed].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) : seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- shapes
export function ell(ctx, x, y, rx, ry, fill, stroke = OUT, lw = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function rr(ctx, x, y, w, h, r, fill, stroke = OUT, lw = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function poly(ctx, pts, fill, stroke = OUT, lw = 2, close = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function line(ctx, x1, y1, x2, y2, color = OUT, lw = 2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = lw;
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function vgrad(ctx, y1, y2, stops) {
  const g = ctx.createLinearGradient(0, y1, 0, y2);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
export function hgrad(ctx, x1, x2, stops) {
  const g = ctx.createLinearGradient(x1, 0, x2, 0);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

export function softShadow(ctx, x, y, rx, ry, a = 0.3) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(10,8,20,${a})`);
  g.addColorStop(1, 'rgba(10,8,20,0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.translate(-x, -y);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Bangla text on a canvas (signboards). Font must be loaded already.
export function text(ctx, str, x, y, size, color, opts = {}) {
  ctx.font = `${opts.weight || 700} ${size}px ${FONT_BN}`;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = 'middle';
  if (opts.stroke) {
    ctx.lineWidth = opts.strokeW || 4;
    ctx.strokeStyle = opts.stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Clip to a region, run draw, restore.
export function clipped(ctx, pathFn, draw) {
  ctx.save();
  ctx.beginPath();
  pathFn(ctx);
  ctx.clip();
  draw();
  ctx.restore();
}
