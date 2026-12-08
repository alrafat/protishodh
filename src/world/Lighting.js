import Phaser from 'phaser';
import { state } from '../systems/save.js';
import { bus } from '../systems/bus.js';
import { settings } from '../systems/settings.js';

// Day/night cycle. A dark layer covers the screen at night; lamps, windows and the player "erase" holes in it,
// and warm additive glows sit on top.
const MIN_PER_SEC = 2;           // game minutes per real second (1 day = 12 real minutes)
const NIGHT = 0x0b1236;

export function darknessAt(min) {
  const h = min / 60;
  if (h >= 7 && h < 17) return 0;
  if (h >= 17 && h < 19.5) return ((h - 17) / 2.5) * 0.66;
  if (h >= 19.5 || h < 5) return 0.66;
  return (1 - (h - 5) / 2) * 0.66; // 5:00–7:00 dawn
}
export function sunsetAt(min) {
  const h = min / 60;
  if (h > 16 && h < 19.5) return Math.sin(((h - 16) / 3.5) * Math.PI) * 0.22;
  if (h > 5 && h < 7.5) return Math.sin(((h - 5) / 2.5) * Math.PI) * 0.15;
  return 0;
}

export class Lighting {
  constructor(scene, lights, windows) {
    this.scene = scene;
    this.lights = lights;
    const { width: W, height: H } = scene.scale;
    this.tint = scene.add.rectangle(0, 0, W, H, 0xff7a2a, 0).setOrigin(0).setScrollFactor(0).setDepth(8990);
    this.rt = scene.add.renderTexture(0, 0, W, H).setOrigin(0).setScrollFactor(0).setDepth(9000);
    this.brush = scene.make.image({ key: 'glow', add: false });
    this.glows = lights.filter((l) => l.lamp || l.warm || l.color).map((l) => scene.add.image(l.gx ?? l.x, l.gy ?? l.y, 'glow')
      .setDepth(8500).setBlendMode(Phaser.BlendModes.ADD).setTint(l.color ?? 0xffc46b).setScale((l.r * 1.2) / 256).setAlpha(0));
    this.winRects = windows.map((w) => scene.add.rectangle(w.wx, w.wy, w.w, w.h, 0xffd57a, 0).setOrigin(0).setDepth(w.wy + w.h + 400));
    this.extra = []; // dynamic lights: {x,y,r}
    this.groups = new Map(); // streamed scenery: id -> { lights, glows, wins }
    this.lastMinute = -1;
    this.paused = false;
  }

  hour() { return Math.floor(state.clock / 60); }

  // lights of a streamed building / lamp (added when it appears near the camera, removed when it goes)
  addGroup(id, lights) {
    if (this.groups.has(id) || !lights.length) return;
    const s = this.scene;
    const glows = lights.filter((l) => l.lamp || l.warm || l.color).map((l) => s.add.image(l.gx ?? l.x, l.gy ?? l.y, 'glow')
      .setDepth(8500).setBlendMode(Phaser.BlendModes.ADD).setTint(l.color ?? 0xffc46b).setScale((l.r * 1.2) / 256).setAlpha(0));
    const wins = lights.filter((l) => l.win).map((w) => s.add.rectangle(w.wx, w.wy, w.w, w.h, 0xffd57a, 0).setOrigin(0).setDepth(w.depth ?? w.wy + w.h + 400));
    this.groups.set(id, { lights, glows, wins });
    this.lastMinute = -1;
  }

  removeGroup(id) {
    const g = this.groups.get(id);
    if (!g) return;
    g.glows.forEach((o) => o.destroy()); g.wins.forEach((o) => o.destroy());
    this.groups.delete(id);
  }

  update(dt) {
    if (!this.paused) {
      state.clock += (dt / 1000) * MIN_PER_SEC;
      if (state.clock >= 1440) { state.clock -= 1440; state.day = (state.day || 1) + 1; }
    }
    const m = Math.floor(state.clock);
    if (m !== this.lastMinute) { this.lastMinute = m; bus.emit('clock', m); }

    const dark = darknessAt(state.clock);
    this.tint.setFillStyle(0xff7a2a, sunsetAt(state.clock));
    const lampOn = dark > 0.12;
    const ga = lampOn ? Math.min(0.85, dark * 1.3) : 0; const wa = lampOn ? Math.min(0.75, dark * 1.2) : 0;
    this.glows.forEach((g) => g.setAlpha(ga));
    this.winRects.forEach((r) => r.setFillStyle(0xffd57a, wa));
    for (const g of this.groups.values()) { g.glows.forEach((o) => o.setAlpha(ga)); g.wins.forEach((r) => r.setFillStyle(0xffd57a, wa)); }

    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    // scroll-factor-0 layers are still scaled by the camera zoom: undo it so they always cover the screen
    const z = cam.zoom;
    const { width: W, height: H } = this.scene.scale;
    const px = W / 2 - W / (2 * z);
    const py = H / 2 - H / (2 * z);
    this.tint.setPosition(px, py).setScale(1 / z);
    const rt = this.rt;
    rt.setPosition(px, py).setScale(1 / z);
    rt.clear();
    const low = settings.quality === 'low';
    if (dark <= 0.01) { rt.setVisible(false); return; }
    rt.setVisible(true);
    if (low) { rt.fill(NIGHT, dark * 0.75); return; } // fast mode: plain tint, no light holes
    rt.fill(NIGHT, dark);
    let all = lampOn ? this.lights.concat(this.extra) : this.extra;
    if (lampOn) for (const g of this.groups.values()) all = all.concat(g.lights);
    for (const l of all) {
      if (l.x < view.x - l.r || l.x > view.right + l.r || l.y < view.y - l.r || l.y > view.bottom + l.r) continue;
      this.brush.setPosition((l.x - view.x) * z, ((l.ly ?? l.y + (l.lamp ? 110 : 0)) - view.y) * z).setScale(((l.r * 2.2) / 256) * z).setAlpha(l.lamp ? 1 : 0.8);
      rt.erase(this.brush);
    }
  }
}
