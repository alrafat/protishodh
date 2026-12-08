import Phaser from 'phaser';
import { T } from '../ui/widgets.js';

// A walking character (NPC or the player sprite). Sheets come from art/people.js.
export class Actor {
  constructor(scene, x, y, sheet, opts = {}) {
    this.scene = scene;
    this.sheet = sheet;
    this.spr = scene.add.sprite(x, y, sheet, 'down_i0').setOrigin(0.5, 0.94);
    if (opts.scale) this.spr.setScale(opts.scale);
    this.baseScale = opts.scale || 1;
    this.facing = 'down';
    this.mode = 'idle';
    this.speed = opts.speed || 85;
    this.bubble = null;
    this.tween = null;
    this.depthOffset = opts.depthOffset || 0;
    this.play('idle');
  }

  get x() { return this.spr.x; }
  get y() { return this.spr.y; }

  setPos(x, y) { this.spr.setPosition(x, y); return this; }

  face(dir, flip) {
    this.facing = dir;
    if (dir === 'side') this.spr.setFlipX(!!flip);
    this.play(this.mode, true);
  }

  faceToward(x, y) {
    const dx = x - this.x;
    const dy = y - this.y;
    if (Math.abs(dx) > Math.abs(dy)) this.face('side', dx > 0);
    else this.face(dy > 0 ? 'down' : 'up');
  }

  play(mode, force = false) {
    if (this.mode === mode && !force && this.spr.anims.isPlaying) return;
    this.mode = mode;
    if (mode === 'sit') { this.spr.anims.stop(); this.spr.setFrame('sit'); return; }
    this.spr.play(`${this.sheet}_${mode}_${this.facing}`, true);
  }

  // Set facing + anim from a velocity vector (used by the player).
  driveAnim(vx, vy, running) {
    const moving = Math.abs(vx) + Math.abs(vy) > 0.05;
    if (moving) {
      let dir;
      if (Math.abs(vx) > Math.abs(vy) * 0.9) { dir = 'side'; this.spr.setFlipX(vx > 0); } else dir = vy > 0 ? 'down' : 'up';
      if (dir !== this.facing) { this.facing = dir; this.play(running ? 'run' : 'walk', true); } else this.play(running ? 'run' : 'walk');
    } else this.play('idle');
  }

  moveTo(x, y, speed = this.speed, mode = 'walk') {
    return new Promise((resolve) => {
      if (this.tween) this.tween.stop();
      const d = Phaser.Math.Distance.Between(this.x, this.y, x, y);
      if (d < 2) { resolve(); return; }
      this.faceToward(x, y);
      this.play(mode, true);
      this.tween = this.scene.tweens.add({
        targets: this.spr, x, y, duration: (d / speed) * 1000,
        onComplete: () => { this.tween = null; this.play('idle'); resolve(); },
      });
    });
  }

  async walkPath(points, speed = this.speed, mode = 'walk') {
    for (const [x, y] of points) {
      if (!this.spr.active) return;
      await this.moveTo(x, y, speed, mode);
    }
  }

  stop() {
    if (this.tween) { this.tween.stop(); this.tween = null; }
    this.play('idle');
  }

  say(text, ms = 2600, style = {}) {
    if (this.bubble) this.bubble.destroy();
    const s = this.scene;
    const c = s.add.container(this.x, this.y - 92 * this.baseScale).setDepth(8600);
    const t = T(s, 0, 0, text, style.size || 19, style.color || '#1e1a2b', { fontStyle: 'bold', align: 'center', wordWrap: { width: 260 } }).setOrigin(0.5);
    const w = t.width + 24;
    const h = t.height + 8;
    const g = s.add.graphics();
    g.fillStyle(0x000000, 0.25).fillRoundedRect(-w / 2 + 3, -h / 2 + 4, w, h, 12);
    g.fillStyle(style.bg ?? 0xffffff, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    g.lineStyle(2.5, 0x1e1a2b, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    g.fillStyle(style.bg ?? 0xffffff, 1).fillTriangle(-8, h / 2 - 1, 8, h / 2 - 1, 0, h / 2 + 12);
    g.lineStyle(2.5, 0x1e1a2b, 1).lineBetween(-8, h / 2, 0, h / 2 + 12).lineBetween(8, h / 2, 0, h / 2 + 12);
    c.add([g, t]);
    c.setScale(0.3);
    s.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
    this.bubble = c;
    s.time.delayedCall(ms, () => {
      if (this.bubble !== c) return;
      s.tweens.add({ targets: c, alpha: 0, y: c.y - 10, duration: 250, onComplete: () => c.destroy() });
      this.bubble = null;
    });
    return c;
  }

  update() {
    this.spr.setDepth(this.spr.y + this.depthOffset);
    if (this.bubble && this.bubble.active) this.bubble.setPosition(this.x, this.y - 92 * this.baseScale);
  }

  destroy() {
    Actor.all.delete(this);
    if (this.tween) this.tween.stop();
    if (this.bubble) this.bubble.destroy();
    this.spr.destroy();
  }
}
// every living actor (traffic stops for the ones standing on the road)
Actor.all = new Set();
