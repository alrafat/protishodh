import Phaser from 'phaser';
import { sfx } from '../systems/audio.js';
import { tr } from '../i18n.js';
import { R } from '../art/hd.js';

export const FONT = '"Hind Siliguri", "Noto Sans Bengali", sans-serif';

// Bangla-safe text: extra padding so vowel signs above/below the line are not clipped.
export function T(scene, x, y, str, size = 24, color = '#ffffff', extra = {}) {
  return scene.add.text(x, y, tr(str), {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    padding: { top: Math.ceil(size * 0.3), bottom: Math.ceil(size * 0.2), left: 2, right: 2 },
    resolution: R,
    ...extra,
  });
}

// Big touch-friendly button. Returns a container with setEnabled(bool).
export function button(scene, x, y, w, h, label, onClick, opts = {}) {
  const color = opts.color ?? 0x2e7d32;
  const c = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, w, h, color).setStrokeStyle(3, 0x000000, 0.35);
  const tx = T(scene, 0, 0, label, opts.size || 26, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5);
  c.add([bg, tx]);
  c.setSize(w, h);
  bg.setInteractive({ useHandCursor: true });
  let enabled = true;
  bg.on('pointerdown', () => {
    if (!enabled) return;
    c.setScale(0.94);
    scene.time.delayedCall(90, () => c.active && c.setScale(1));
    onClick();
  });
  c.setEnabled = (v) => {
    enabled = v;
    bg.setFillStyle(v ? color : 0x555555);
    tx.setAlpha(v ? 1 : 0.6);
    return c;
  };
  c.label = tx;
  return c;
}

// Pretty button made of graphics. Returns container with setEnabled().
export function niceButton(scene, x, y, w, h, label, onClick, color = 0x2e7d32, size = 24) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (col) => {
    g.clear();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 3, -h / 2 + 5, w, h, 14);
    g.fillStyle(col, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.fillStyle(0xffffff, 0.16).fillRoundedRect(-w / 2 + 4, -h / 2 + 3, w - 8, h / 2 - 3, 10);
    g.lineStyle(2.5, 0x000000, 0.55).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
  };
  draw(color);
  const t = T(scene, 0, 0, label, size, '#ffffff', { fontStyle: 'bold', stroke: '#00000066', strokeThickness: 3, align: 'center' }).setOrigin(0.5);
  const hit = scene.add.rectangle(0, 0, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
  c.add([g, t, hit]);
  let enabled = true;
  hit.on('pointerdown', () => {
    if (!enabled) return;
    sfx.click();
    scene.tweens.add({ targets: c, scale: { from: 0.93, to: 1 }, duration: 120 });
    onClick();
  });
  c.setEnabled = (v) => { enabled = v; draw(v ? color : 0x555555); t.setAlpha(v ? 1 : 0.55); return c; };
  c.label = t;
  return c;
}

export const GOLD = 0xffd54f;
export const INK = 0x15121f;

// Dark rounded panel with a coloured title strip (drawn into container c, centred on 0,0).
export function panel(scene, c, w, h, title, color = 0xe53935) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 6, -h / 2 + 8, w, h, 24);
  g.fillStyle(INK, 0.97).fillRoundedRect(-w / 2, -h / 2, w, h, 24);
  g.lineStyle(4, GOLD, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 24);
  if (title != null) g.fillStyle(color, 1).fillRoundedRect(-w / 2, -h / 2, w, 70, { tl: 24, tr: 24, bl: 0, br: 0 });
  c.add(g);
  // swallow clicks so they don't fall through to the world
  const hit = scene.add.rectangle(0, 0, w, h, 0, 0.001).setInteractive();
  c.add(hit);
  if (title != null) c.add(T(scene, 0, -h / 2 + 34, title, 34, '#ffffff', { fontStyle: 'bold', stroke: '#00000088', strokeThickness: 4 }).setOrigin(0.5));
  return g;
}

// Row of choice chips; selected one is highlighted. items: [{ label, value }]
export function chips(scene, x, y, items, selected, onPick, { w = 120, h = 46, gap = 10, size = 20, color = 0x1565c0 } = {}) {
  const c = scene.add.container(x, y);
  items.forEach((it, i) => {
    const on = it.value === selected;
    const b = niceButton(scene, i * (w + gap) + w / 2, 0, w, h, it.label, () => onPick(it.value), on ? color : 0x3a3448, size);
    if (on) b.add(scene.add.graphics().lineStyle(3, GOLD, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14));
    c.add(b);
  });
  return c;
}

// Colour swatches. colors may contain null (= none).
export function swatches(scene, x, y, colors, selected, onPick, { r = 18, gap = 10 } = {}) {
  const c = scene.add.container(x, y);
  colors.forEach((col, i) => {
    const cx = i * (r * 2 + gap) + r;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.35).fillCircle(cx + 2, 3, r);
    if (col == null) {
      g.fillStyle(0x3a3448, 1).fillCircle(cx, 0, r);
      g.lineStyle(3, 0xff5252, 1).lineBetween(cx - r * 0.6, -r * 0.6, cx + r * 0.6, r * 0.6);
    } else g.fillStyle(Phaser.Display.Color.HexStringToColor(col).color, 1).fillCircle(cx, 0, r);
    const on = (col ?? null) === (selected ?? null);
    g.lineStyle(on ? 4 : 2, on ? GOLD : 0x000000, on ? 1 : 0.6).strokeCircle(cx, 0, on ? r + 2 : r);
    const hit = scene.add.circle(cx, 0, r + 4, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => { sfx.click(); onPick(col); });
    c.add([g, hit]);
  });
  return c;
}
