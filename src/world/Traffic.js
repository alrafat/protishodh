import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { roads, toLane, nodesToPts, randomDrive } from './Roads.js';
import { viewKey } from '../art/vehicles2.js';
import { sfx } from '../systems/audio.js';
import { darknessAt } from './Lighting.js';
import { vscale, fitV } from '../art/vscale.js';
import { state } from '../systems/save.js';

// len: length when seen from the side (driving left/right); lenV: depth when driving up/down the screen
const TYPES = [
  { key: 'rickshaw0', speed: 75, len: 130, lenV: 60 },
  { key: 'rickshaw1', speed: 70, len: 130, lenV: 60 },
  { key: 'rickshaw2', speed: 80, len: 130, lenV: 60 },
  { key: 'rickshaw3', speed: 72, len: 130, lenV: 60 },
  { key: 'cng', speed: 150, len: 140, lenV: 60 },
  { key: 'cng', speed: 140, len: 140, lenV: 60 },
  { key: 'bus', speed: 120, len: 310, lenV: 120, big: true },
  { key: 'tcar0', speed: 190, len: 205, lenV: 70 },
  { key: 'tcar1', speed: 180, len: 205, lenV: 70 },
  { key: 'tcar2', speed: 200, len: 205, lenV: 70 },
  { key: 'truck', speed: 115, len: 295, lenV: 120, big: true },
];
TYPES.forEach((t) => { const k = vscale(t.key); t.len = Math.round(t.len * k); t.lenV = Math.round(t.lenV * k); });
const HONKS = [{ bn: 'পিপ পিপ!', en: 'Beep beep!' }, { bn: 'সরেন ভাই!', en: 'Move, brother!' }, { bn: 'ভেঁপু!', en: 'Honk!' }, { bn: 'রাস্তা ছাড়েন!', en: 'Clear the road!' }];
const MAX = 12;
const FAR = 1900;        // removed when this far from the player (and off screen)
const pick = Phaser.Utils.Array.GetRandom;
const bigRoad = (e) => e.road.kind !== 'street';
let carId = 0;

// junction boxes (where an h road crosses a v road): only one vehicle at a time may be inside one,
// so vehicles never drive through each other when their paths cross
let JUNCTIONS = null;
function junctions() {
  if (JUNCTIONS) return JUNCTIONS;
  JUNCTIONS = [];
  for (const n of roads.nodes) {
    if (n.deadEnd) continue;
    const h = n.edges.find((e) => e.road.dir === 'h')?.road;
    const v = n.edges.find((e) => e.road.dir === 'v')?.road;
    if (!h || !v) continue;
    JUNCTIONS.push({ x: v.x - 6, y: h.y - 6, w: v.w + 12, h: h.h + 12, holder: null });
  }
  return JUNCTIONS;
}
const inBox = (j, x, y) => x > j.x && x < j.x + j.w && y > j.y && y < j.y + j.h;
const jAt = (x, y) => junctions().find((j) => inBox(j, x, y)) || null;

// Rickshaws, CNGs and buses drive the whole road network around the player, keeping LEFT like in Bangladesh.
// They follow lane lines, turn at junctions, show side/front/back views (never rotated) and stop for
// the car ahead and for you.
export class Traffic {
  constructor(scene, getPlayer) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.cars = [];
    this.next = 0;
    this.enabled = true;
    this.filled = false;
  }

  // a new car on a random road near the player, out of sight
  spawn(forceType = null, anywhere = false) {
    for (let i = 0; i < 8; i++) { const c = this.spawnOnce(forceType, anywhere); if (c) return c; }
    return null;
  }

  spawnOnce(forceType = null, anywhere = false) {
    const p = this.getPlayer();
    if (!p) return null;
    const t = forceType || pick(TYPES.filter((x) => !x.big || Math.random() < 0.35));
    // a random road stretch (either direction) passing near the player
    const legs = [];
    for (const n of roads.nodes) for (const e of n.edges) {
      if (t.big && !bigRoad(e)) continue;
      const cx = Phaser.Math.Clamp(p.x, Math.min(n.x, e.to.x), Math.max(n.x, e.to.x));
      const cy = Phaser.Math.Clamp(p.y, Math.min(n.y, e.to.y), Math.max(n.y, e.to.y));
      if (Math.hypot(cx - p.x, cy - p.y) < 1300) legs.push([n, e]);
    }
    if (!legs.length) return null;
    const [n, e] = pick(legs);
    const drive = [n, ...randomDrive(e.to, n, 10, Math.random, t.big ? bigRoad : undefined)];
    const lane = toLane(nodesToPts(drive));
    if (lane.length < 2) return null;
    const [ax, ay] = lane[0]; const [bx, by] = lane[1];
    // a point on this leg not too far from the player
    let k = Math.random() * 0.9;
    for (let tries = 0; tries < 5 && Math.hypot(ax + (bx - ax) * k - p.x, ay + (by - ay) * k - p.y) > 1400; tries++) k = Math.random() * 0.9;
    const x = ax + (bx - ax) * k; const y = ay + (by - ay) * k;
    if (Math.hypot(x - p.x, y - p.y) > 1500 || Math.hypot(x - p.x, y - p.y) < 420) return null; // never pop up next to you
    const view = this.scene.cameras.main.worldView;
    if (!anywhere && x > view.x - 220 && x < view.right + 220 && y > view.y - 120 && y < view.bottom + 220) return null;
    if (this.cars.some((c) => Math.hypot(c.bx - x, c.by - y) < 190)) return null;
    const spr = fitV(this.scene.add.sprite(x, y, t.key, 'f0').setOrigin(0.5, 0.92).setDepth(y));
    if (jAt(x, y)) { spr.destroy(); return null; }
    const car = { id: ++carId, spr, bx: x, by: y, lat: 0, t, path: lane, i: 1, last: drive[drive.length - 1], prev: drive[drive.length - 2], speed: t.speed * Phaser.Math.FloatBetween(0.9, 1.1), cur: t.speed * 0.8, blockedFor: 0, view: null, ux: 1, uy: 0 };
    this.face(car, bx - ax, by - ay);
    // headlights at night (a pool of light on the road + a glow); rickshaws carry a small lantern
    car.light = { x: x, y: y, ly: y, r: t.key.startsWith('rickshaw') ? 45 : 95 };
    car.glow = this.scene.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff1c4).setAlpha(0).setScale(t.key.startsWith('rickshaw') ? 0.25 : 0.45);
    this.scene.lighting?.extra.push(car.light);
    this.cars.push(car);
    return car;
  }

  face(c, dx, dy) {
    const d = Math.hypot(dx, dy) || 1;
    c.ux = dx / d; c.uy = dy / d;
    const v = viewKey(c.t.key, dx, dy);
    if (c.view !== v.key) { c.view = v.key; c.spr.setTexture(v.key, 'f0'); c.spr.play(`${v.key}_go`); }
    c.spr.setFlipX(v.flip);
  }

  // keep driving after the planned route ends
  extend(c) {
    const more = randomDrive(c.last, c.prev, 8, Math.random, c.t.big ? bigRoad : undefined);
    if (more.length < 2) return false;
    c.path = toLane(nodesToPts([c.prev, ...more])).slice(1);
    c.i = 0;
    c.prev = more[more.length - 2];
    c.last = more[more.length - 1];
    return true;
  }

  remove(c, fade = false) {
    c.gone = true;
    for (const j of junctions()) if (j.holder === c) j.holder = null;
    const ex = this.scene.lighting?.extra;
    if (ex && ex.includes(c.light)) ex.splice(ex.indexOf(c.light), 1);
    c.glow?.destroy();
    if (fade) this.scene.tweens.add({ targets: c.spr, alpha: 0, duration: 300, onComplete: () => c.spr.destroy() });
    else c.spr.destroy();
  }

  // Fade out cars in an x range on the main road (cutscenes, bus trips). eastOnly: only the lane going right.
  clearArea(x0, x1, eastOnly = false, y0 = 820, y1 = 1100) {
    for (const c of this.cars) {
      if (c.gone || c.spr.x < x0 || c.spr.x > x1 || c.spr.y < y0 || c.spr.y > y1 || (eastOnly && c.ux <= 0.5)) continue;
      this.remove(c, true);
    }
  }

  update(time, dt) {
    const p = this.getPlayer();
    if (this.enabled && p) {
      if (!this.filled) { this.filled = true; for (let i = 0; i < 30 && this.cars.length < 7; i++) this.spawn(null, false); }
      if (time > this.next && this.cars.length < MAX) { this.next = time + Phaser.Math.Between(500, 1400); this.spawn(); }
    }
    const sec = Math.min(0.05, dt / 1000);
    const view = this.scene.cameras.main.worldView;
    const dk = darknessAt(state.clock);
    const night = dk > 0.12 ? Math.min(0.75, dk * 1.1) : 0;
    const hire = this.scene.rides?.hired;
    const hs = hire && hire.phase === 'go' ? hire.spr : null;
    for (const c of this.cars) {
      if (c.gone) continue;
      const s = c.spr;
      // too far and out of sight: gone
      if (p && Math.hypot(s.x - p.x, s.y - p.y) > FAR && !view.contains(s.x, s.y)) { this.remove(c); continue; }
      if (c.i >= c.path.length && !this.extend(c)) { this.remove(c, true); continue; }
      const [tx, ty] = c.path[c.i];
      const L = Math.abs(c.ux) > 0.5 ? c.t.len : c.t.lenV;
      let blocked = false;
      // your hired ride coming up behind in the same lane: pull over to the kerb and let it pass
      let yieldTo = false;
      if (hs) {
        const rx = c.bx - hs.x; const ry = c.by - hs.y;
        const along = rx * hire.ux + ry * hire.uy; const lat = Math.abs(rx * hire.uy - ry * hire.ux);
        if (lat < 34 && along > -40 && along < 320 && hire.ux * c.ux + hire.uy * c.uy > 0.7) yieldTo = true;
      }
      c.lat += ((yieldTo ? 38 : 0) - c.lat) * Math.min(1, sec * 6);
      if (yieldTo) blocked = 'yield';
      // front of this vehicle and where its nose will be soon (vehicles are drawn from their foot point)
      const side = Math.abs(c.ux) > 0.5;
      const noseX = c.bx + c.ux * (side ? L / 2 : 0);
      const noseY = c.by + (side ? 0 : c.uy > 0 ? 0 : -L);
      const look = 34 + c.cur * 0.35;
      // you, standing (or driving) in the lane ahead
      if (!blocked && p && !hs) {
        const inCar = this.scene.rides?.inCar?.();
        const pv = this.scene.rides?.facing;
        const pl = inCar ? (pv === 'side' ? 105 : 40) : 0;
        const rx = p.x - c.bx; const ry = p.y - c.by;
        const along = rx * c.ux + ry * c.uy; const lat = Math.abs(rx * c.uy - ry * c.ux);
        if (lat < 42 + (inCar && pv !== 'side' ? 30 : 0) && along > -10 - pl && along < L / 2 + 70 + pl) blocked = 'player';
      }
      // people on the road in front (zebra crossings, mission people): stop, don't drive over them
      if (!blocked) {
        for (const a of this.peds()) {
          const rx = a.x - noseX; const ry = a.y - noseY;
          const along = rx * c.ux + ry * c.uy; const lat = Math.abs(rx * c.uy - ry * c.ux);
          if (along > -12 && along < look + 30 && lat < (side ? 34 : 44)) { blocked = 'ped'; break; }
        }
      }
      // your hired ride ahead of us (we queue behind it)
      if (!blocked && hs) {
        const rx = hs.x - c.bx; const ry = hs.y - c.by;
        const along = rx * c.ux + ry * c.uy; const lat = Math.abs(rx * c.uy - ry * c.ux);
        if (lat < 34 && along > 0 && along - (L + 130) / 2 < 30) blocked = 'car';
      }
      // the vehicle ahead: keep a gap (any vehicle whose body is in front of our nose)
      if (!blocked) {
        for (const o of this.cars) {
          if (o === c || o.gone || o.lat > 20) continue;
          const oside = Math.abs(o.ux) > 0.5;
          const oL = oside ? o.t.len : o.t.lenV;
          // the other's body as a box on the ground
          const ox0 = oside ? o.bx - oL / 2 : o.bx - 22; const ox1 = oside ? o.bx + oL / 2 : o.bx + 22;
          const oy0 = oside ? o.by - 26 : o.by - oL; const oy1 = oside ? o.by + 8 : o.by;
          // our nose sweeping forward
          let hit = false;
          for (let d = 4; d <= look + 4 && !hit; d += 12) {
            const qx = noseX + c.ux * d; const qy = noseY + c.uy * d;
            const w = side ? 0 : 18; const hh = side ? 14 : 0;
            if (qx + w > ox0 && qx - w < ox1 && qy + hh > oy0 && qy - hh - 10 < oy1) hit = true;
          }
          if (hit) { blocked = 'car'; break; }
        }
      }
      // junctions: wait at the edge until the box is free, then claim it
      if (!blocked) {
        const here = jAt(c.bx, c.by) || jAt(noseX, noseY);
        const next = jAt(noseX + c.ux * look, noseY + c.uy * look);
        if (next && next !== here) {
          if (next.holder && next.holder !== c && !next.holder.gone) blocked = 'junction';
          else next.holder = c;
        }
        if (here) { if (!here.holder || here.holder.gone) here.holder = c; }
      }
      const target = blocked ? 0 : c.speed;
      c.cur += (target - c.cur) * Math.min(1, sec * (blocked ? 8 : 2));
      const step = c.cur * sec;
      const d = Math.hypot(tx - c.bx, ty - c.by);
      if (d <= step || d < 0.5) {
        c.bx = tx; c.by = ty;
        c.i++;
        const nx = c.path[c.i];
        if (nx) this.face(c, nx[0] - tx, nx[1] - ty);
      } else {
        c.bx += ((tx - c.bx) / d) * step; c.by += ((ty - c.by) / d) * step;
      }
      // keep-left kerb side is to the car's left: (uy, -ux)
      s.setPosition(c.bx + c.uy * c.lat, c.by - c.ux * c.lat);
      s.setDepth(s.y);
      s.anims.timeScale = Math.max(0.05, c.cur / c.speed);
      // headlights point where the car is going
      // (side computed above)
      const hx = s.x + c.ux * (side ? L / 2 - 6 : 0); const hy = s.y - (side ? 30 : c.uy > 0 ? 24 : 60);
      c.light.x = hx + c.ux * 50; c.light.y = s.y + c.uy * 60; c.light.ly = s.y + c.uy * 70 - 10;
      c.glow.setPosition(hx, hy).setDepth(s.y + 1).setAlpha(night && c.uy <= 0.5 ? night : night * 1.2).setVisible(night > 0 && !(c.uy < -0.5 && !c.t.key.startsWith('rickshaw')));
      if (blocked) c.blockedFor += dt; else c.blockedFor = 0;
      // stuck for a long time out of your sight (a rare jam): quietly take it away
      if (blocked && blocked !== 'player' && c.blockedFor > 9000 && !view.contains(s.x, s.y)) { this.remove(c, true); continue; }
      if (blocked === 'player') {
        if (c.blockedFor > 900 && !c.honked) {
          c.honked = true;
          sfx.honk();
          this.scene.events.emit('honk', c, pick(HONKS));
        }
      } else c.honked = false;
    }
    this.cars = this.cars.filter((c) => !c.gone && c.spr.active);
    // free junctions the holder has left
    for (const j of junctions()) {
      const h = j.holder;
      if (!h) continue;
      if (h.gone) { j.holder = null; continue; }
      const side = Math.abs(h.ux) > 0.5; const L = side ? h.t.len : h.t.lenV;
      const tail = [h.bx - h.ux * (side ? L / 2 : 0), h.by - (side ? 0 : h.uy > 0 ? L : 0)];
      const nose = [h.bx + h.ux * (side ? L / 2 : 0) + h.ux * 30, h.by + (side ? 0 : h.uy > 0 ? 30 : -L - 30)];
      if (!inBox(j, h.bx, h.by) && !inBox(j, ...tail) && !inBox(j, ...nose) && !inBox(j, (tail[0] + nose[0]) / 2, (tail[1] + nose[1]) / 2)) j.holder = null;
    }
  }

  // people a car must not drive over: walkers, and anyone else standing about (mission people)
  peds() {
    const now = this.scene.time.now;
    if (this._pedsAt === now) return this._peds;
    this._pedsAt = now;
    const out = [];
    const pa = this.scene.pa;
    for (const a of Actor.all) if (a !== pa && a.scene === this.scene && !a.dead && a.spr?.active && a.spr.visible) out.push(a);
    this._peds = out;
    return out;
  }
}
