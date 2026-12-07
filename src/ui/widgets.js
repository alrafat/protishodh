import { sfx } from '../systems/audio.js';

export const FONT = '"Hind Siliguri", "Noto Sans Bengali", sans-serif';

// Bangla-safe text: extra padding so vowel signs above/below the line are not clipped.
export function T(scene, x, y, str, size = 24, color = '#ffffff', extra = {}) {
  return scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    padding: { top: Math.ceil(size * 0.3), bottom: Math.ceil(size * 0.2), left: 2, right: 2 },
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
