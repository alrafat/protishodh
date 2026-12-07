import Phaser from 'phaser';
import { WORLD, LANE_EAST_Y, LANE_WEST_Y } from '../data/map.js';
import { sfx } from '../systems/audio.js';

const TYPES = [
  { key: 'rickshaw0', speed: 75, len: 130, w: 55 },
  { key: 'rickshaw1', speed: 70, len: 130, w: 55 },
  { key: 'rickshaw2', speed: 80, len: 130, w: 55 },
  { key: 'rickshaw3', speed: 72, len: 130, w: 55 },
  { key: 'cng', speed: 150, len: 140, w: 30 },
  { key: 'cng', speed: 140, len: 140, w: 30 },
  { key: 'bus', speed: 120, len: 310, w: 10 },
];
const HONKS = ['পিপ পিপ!', 'সরেন ভাই!', 'ভেঁপু!', 'রাস্তা ছাড়েন!'];

// Rickshaws, CNGs and buses drive along the main road (on the left, like in Bangladesh).
export class Traffic {
  constructor(scene, getPlayer) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.cars = [];
    this.next = 0;
    this.enabled = true;
    for (let i = 0; i < 4; i++) this.spawn(Phaser.Math.Between(200, WORLD.w - 200));
  }

  spawn(atX = null, forceType = null) {
    const t = forceType || Phaser.Utils.Array.GetRandom(TYPES.filter((x) => x.w > 10 || Math.random() < 0.5));
    const east = Math.random() < 0.5;
    const y = east ? LANE_EAST_Y + 20 : LANE_WEST_Y + 26;
    const x = atX ?? (east ? -t.len : WORLD.w + t.len);
    if (this.cars.some((c) => c.east === east && Math.abs(c.spr.x - x) < t.len + 60)) return null;
    const spr = this.scene.add.sprite(x, y, t.key, 'f0').setOrigin(0.5, 0.92).setFlipX(!east).setDepth(y);
    spr.play(`${t.key}_go`);
    const car = { spr, east, t, speed: t.speed * Phaser.Math.FloatBetween(0.9, 1.1), cur: 0, blockedFor: 0 };
    this.cars.push(car);
    return car;
  }

  // Fade out cars between x0 and x1 (used before cutscenes so nothing drives through them).
  clearArea(x0, x1, eastOnly = false) {
    for (const c of this.cars) {
      if (c.gone || c.spr.x < x0 || c.spr.x > x1 || (eastOnly && !c.east)) continue;
      c.gone = true;
      this.scene.tweens.add({ targets: c.spr, alpha: 0, duration: 300, onComplete: () => c.spr.destroy() });
    }
    
  }

  update(time, dt) {
    if (time > this.next && this.enabled) {
      this.next = time + Phaser.Math.Between(1800, 4200);
      if (this.cars.length < 8) this.spawn();
    }
    const p = this.getPlayer();
    const sec = dt / 1000;
    for (const c of this.cars) {
      if (c.gone) continue;
      const dir = c.east ? 1 : -1;
      const front = c.spr.x + dir * c.t.len / 2;
      let blocked = false;
      // player standing in the lane ahead?
      if (p && Math.abs(p.y - (c.spr.y - 18)) < 46) {
        const ahead = (p.x - front) * dir;
        if (ahead > -20 && ahead < 70) blocked = 'player';
      }
      for (const o of this.cars) {
        if (o === c || o.gone || o.east !== c.east) continue;
        const gap = (o.spr.x - c.spr.x) * dir - (o.t.len + c.t.len) / 2;
        if (gap > -10 && gap < 30) blocked = blocked || 'car';
      }
      const target = blocked ? 0 : c.speed;
      c.cur += (target - c.cur) * Math.min(1, sec * (blocked ? 8 : 2));
      c.spr.x += dir * c.cur * sec;
      c.spr.anims.timeScale = Math.max(0.05, c.cur / c.speed);
      if (blocked === 'player') {
        c.blockedFor += dt;
        if (c.blockedFor > 900 && !c.honked) {
          c.honked = true;
          sfx.honk();
          this.scene.events.emit('honk', c, Phaser.Utils.Array.GetRandom(HONKS));
        }
      } else { c.blockedFor = 0; c.honked = false; }
    }
    this.cars = this.cars.filter((c) => {
      if (!c.spr.active) return false;
      const out = c.east ? c.spr.x > WORLD.w + 400 : c.spr.x < -400;
      if (out) c.spr.destroy();
      return !out;
    });
  }
}
