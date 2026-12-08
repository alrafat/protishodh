import Phaser from 'phaser';
import { S } from '../data/text.js';
import { BUS_STOPS, BUS_FARE, LANE_EAST_Y } from '../data/map.js';
import { tr, money } from '../i18n.js';
import { bus } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx } from '../systems/audio.js';
import { addMoney } from '../systems/economy.js';
import { routeOnRoads, onRoad, roads } from './Roads.js';
import { paintHireRickshaw, viewKey } from '../art/vehicles2.js';
import { fitV } from '../art/vscale.js';
import { playerLook } from '../art/player.js';

export const VEHICLES = {
  cycle: { name: S.cycle, price: 600, speed: 380, side: 'cycle', front: 'cycle_front', lift: 14 },
  bike: { name: S.bike, price: 6000, speed: 560, side: 'bike', front: 'bike_front', lift: 18 },
  // cars: you sit inside (hidden), speed builds up and dies down, walls and traffic stop you
  car: { name: S.car, price: 25000, speed: 660, side: 'car', front: 'car_front', back: 'car_back', inside: true, right: true, accel: 700, len: 130, lenV: 45 },
  jeep: { name: S.jeep, price: null, speed: 620, side: 'jeep', front: 'jeep_front', back: 'jeep_back', inside: true, right: true, accel: 760, len: 130, lenV: 45 },
};
export const SHOP_VEHICLES = ['cycle', 'bike', 'car'];
const HIRE = { rickshaw: { speed: 300, key: 'rickshaw1' }, cng: { speed: 470, key: 'cng' } };

// Taxi fast travel: a short fade and you are there (only to places you have visited)
export const taxiFare = (d) => 40 + Math.round(d / 100) * 3;

// Fare by distance (taka). CNG costs about double.
export const fareFor = (kind, d) => Math.max(kind === 'cng' ? 30 : 15, Math.round((d / 100) * (kind === 'cng' ? 4 : 2) / 5) * 5);

// Your own bicycle / motorbike (parked where you leave it), hired rickshaws/CNGs, and the bus.
export class Rides {
  constructor(scene) {
    this.s = scene;
    this.parked = {};
    this.riding = null;
    this.hired = null;
    for (const [kind, pos] of Object.entries(state.vehicles || {})) { this.placeParked(kind, pos.x, pos.y, pos.view); this.parked[kind].setFlipX(!!pos.flip); }
    if (state.riding && state.vehicles?.[state.riding] === undefined) state.riding = null;
    if (state.riding) { const k = state.riding; state.riding = null; this.mount(k, true); }
  }

  placeParked(kind, x, y, view = null) {
    const v = VEHICLES[kind];
    if (this.parked[kind]) this.parked[kind].destroy();
    this.parked[kind] = fitV(this.s.add.image(x, y, view || v.side, 'f0').setOrigin(0.5, 0.92).setDepth(y));
  }

  // vehicles you can click / walk up to
  usables() {
    if (this.riding) return [];
    return Object.entries(this.parked).filter(([, img]) => img.visible).map(([kind, img]) => ({
      id: `veh_${kind}`, x: img.x, y: img.y + 10, hit: { x: img.x - img.displayWidth / 2, y: img.y - img.displayHeight, w: img.displayWidth, h: img.displayHeight },
      prompt: { bn: `${tr(VEHICLES[kind].name)}-এ চড়ো`, en: `Ride the ${tr(VEHICLES[kind].name)}` }, use: () => this.mount(kind),
    }));
  }

  // full speed on roads and paving; grass, fields and mud slow a cycle/bike down a lot
  speed() {
    const v = VEHICLES[this.riding];
    if (!v) return 215;
    const pa = this.s.pa;
    return onRoad(pa.x, pa.y) ? v.speed : v.speed * 0.5;
  }

  // B key / ride button: get on the nearest own vehicle, or get off
  toggle() {
    if (ui.cine || ui.open || this.hired || ui.counter) return;
    if (this.riding) { this.dismount(); return; }
    const pa = this.s.pa;
    let best = null; let bd = 140;
    for (const [kind, img] of Object.entries(this.parked)) {
      const d = Phaser.Math.Distance.Between(pa.x, pa.y, img.x, img.y);
      if (d < bd) { bd = d; best = kind; }
    }
    if (best) this.mount(best);
    else if (Object.keys(this.parked).length) bus.emit('toast', { bn: 'তোমার গাড়ি অনেক দূরে রাখা। ম্যাপে দেখো।', en: 'Your vehicle is parked far away. Check the map.' });
  }

  mount(kind, silent = false) {
    if (this.s.combat?.active) { bus.emit('toast', { bn: 'লড়াইয়ের সময় না!', en: 'Not during a fight!' }); return; }
    const v = VEHICLES[kind];
    const pa = this.s.pa;
    const img = this.parked[kind];
    if (img) { pa.spr.body.reset(img.x, img.y); pa.setPos(img.x, img.y); img.setVisible(false); }
    this.riding = kind;
    state.riding = kind;
    ui.riding = true;
    this.spr = fitV(this.s.add.sprite(pa.x, pa.y, v.side, 'f0').setOrigin(0.5, 0.92));
    if (img) this.spr.setFlipX(img.flipX);
    this.flip = v.right ? !!img?.flipX : !img?.flipX;
    this.vel = { x: 0, y: 0 };
    if (v.inside) {
      pa.spr.setVisible(false);
      this.head = { x: pa.x, y: pa.y, ly: pa.y, r: 120 };
      this.s.lighting?.extra.push(this.head);
    } else {
      pa.spr.setOrigin(0.5, 0.94 + v.lift / 92);
      pa.spr.body.setOffset(19, 68 + v.lift);
    }
    this.facing = 'side';
    if (!silent) { sfx.pop(); if (kind === 'bike' || v.inside) sfx.honk(); }
    bus.emit('ride', kind);
  }

  dismount() {
    const kind = this.riding;
    if (!kind) return;
    const pa = this.s.pa;
    const flipped = this.spr.flipX;
    const view = VEHICLES[kind].inside ? this.spr.texture.key : null;
    this.spr.destroy();
    this.spr = null;
    pa.spr.setOrigin(0.5, 0.94);
    pa.spr.body.setOffset(19, 68);
    pa.spr.setVisible(true);
    const ex = this.s.lighting?.extra;
    if (this.head && ex?.includes(this.head)) ex.splice(ex.indexOf(this.head), 1);
    this.head = null;
    const x = Math.round(pa.x); const y = Math.round(pa.y);
    this.placeParked(kind, x, y, view);
    this.parked[kind].setFlipX(flipped);
    state.vehicles[kind] = { x, y, view, flip: flipped };
    this.riding = null;
    state.riding = null;
    ui.riding = false;
    // step out beside it (cars: on the kerb side below, never inside a wall)
    let ox = x + 40; let oy = y + 6;
    if (VEHICLES[kind].inside) {
      ox = x; oy = y + 44;
      const nav = this.s.nav;
      if (nav && !nav.walkable(ox, oy)) { const f = nav.nearestFree(...nav.cellOf(ox, oy), 6); if (f) { ox = f[0] * 32 + 16; oy = f[1] * 32 + 16; } }
    }
    pa.spr.body.reset(ox, oy);
    this.vel = { x: 0, y: 0 };
    sfx.pop();
    bus.emit('ride', null);
    saveGame();
  }

  saveParked() {
    for (const [kind, img] of Object.entries(this.parked)) if (img.visible) state.vehicles[kind] = { x: Math.round(img.x), y: Math.round(img.y), view: VEHICLES[kind].inside ? img.texture.key : null, flip: img.flipX };
    if (this.riding) state.vehicles[this.riding] = { x: Math.round(this.s.pa.x), y: Math.round(this.s.pa.y) };
  }

  // after buying at the garage: parked outside it
  give(kind, x, y) {
    state.vehicles[kind] = { x, y };
    this.placeParked(kind, x, y);
    saveGame();
  }

  // the car's speed: builds up, dies down, stopped by walls and the traffic in front
  inCar() { return !!VEHICLES[this.riding]?.inside; }

  carVel(ix, iy, ms) {
    const v = VEHICLES[this.riding];
    const dt = Math.min(0.05, ms / 1000);
    const pa = this.s.pa;
    const max = onRoad(pa.x, pa.y) ? v.speed : v.speed * 0.45;
    const tx = ix * max; const ty = iy * max;
    const rate = (ix || iy ? v.accel : v.accel * 1.4) * dt;
    const step = (cur, want) => (Math.abs(want - cur) <= rate ? want : cur + Math.sign(want - cur) * rate);
    this.vel.x = step(this.vel.x, tx); this.vel.y = step(this.vel.y, ty);
    const sp = Math.hypot(this.vel.x, this.vel.y);
    if (sp > 1) {
      const ux = this.vel.x / sp; const uy = this.vel.y / sp;
      const side = Math.abs(ux) >= Math.abs(uy);
      const half = side ? v.len / 2 : v.lenV / 2;
      // a wall right in front of the bumper
      const fx = pa.x + ux * (half + 8); const fy = pa.y + uy * (half + 8);
      const wall = side ? this.solid(fx, fy - 4) || this.solid(fx, fy - 24) : this.solid(fx - 34, fy) || this.solid(fx + 34, fy) || this.solid(fx, fy);
      // a traffic vehicle in front
      let hit = null;
      for (const c of this.s.traffic?.cars || []) {
        if (c.gone) continue;
        const rx = c.spr.x - pa.x; const ry = c.spr.y - pa.y;
        const along = rx * ux + ry * uy; const lat = Math.abs(rx * uy - ry * ux);
        const cl = Math.abs(c.ux) > 0.5 ? (side ? c.t.len : 40) : (side ? 50 : c.t.lenV);
        if (along > 0 && along < half + cl / 2 + 6 && lat < (side ? 40 : 60)) { hit = c; break; }
      }
      if (wall || hit) {
        if (sp > 260 && this.s.time.now - (this.lastBump || 0) > 600) {
          this.lastBump = this.s.time.now;
          sfx.hit?.();
          this.s.cameras.main.shake(140, 0.004);
          if (hit) this.s.events.emit('honk', hit, { bn: 'আরে! দেখে চালান!', en: 'Hey! Watch where you drive!' });
        }
        // drop the speed going into it, keep the sideways part so you can slide along
        const into = this.vel.x * ux + this.vel.y * uy;
        this.vel.x -= ux * into; this.vel.y -= uy * into;
      }
    }
    return [this.vel.x, this.vel.y];
  }

  // is there a wall / building collider at this point? (grid-bucketed rects from the static colliders)
  solid(x, y) {
    if (!this.wallGrid) {
      this.wallGrid = new Map();
      for (const z of this.s.wallZones || []) {
        const b = z.body; if (!b) continue;
        const r = { x: b.x, y: b.y, w: b.width, h: b.height };
        for (let gx = Math.floor(r.x / 256); gx <= Math.floor((r.x + r.w) / 256); gx++) for (let gy = Math.floor(r.y / 256); gy <= Math.floor((r.y + r.h) / 256); gy++) {
          const k = gx * 1000 + gy; if (!this.wallGrid.has(k)) this.wallGrid.set(k, []); this.wallGrid.get(k).push(r);
        }
      }
    }
    const list = this.wallGrid.get(Math.floor(x / 256) * 1000 + Math.floor(y / 256));
    return !!list?.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
  }

  horn() {
    if (!this.inCar()) return;
    sfx.honk();
    // traffic right in front of you slows down and edges over
    for (const c of this.s.traffic?.cars || []) if (Math.hypot(c.spr.x - this.s.pa.x, c.spr.y - this.s.pa.y) < 380) c.squeeze = this.s.time.now + 1500;
  }

  driveAnim(vx, vy) {
    const pa = this.s.pa;
    const v = VEHICLES[this.riding];
    if (v.inside) {
      // follow the car's actual motion (it glides), not the stick
      const sp = Math.hypot(this.vel.x, this.vel.y);
      const moving = sp > 12;
      if (moving) {
        const ax = this.vel.x; const ay = this.vel.y;
        if (Math.abs(ax) > Math.abs(ay) * 0.9) { this.facing = 'side'; this.flip = ax < 0; } else this.facing = ay > 0 ? 'down' : 'up';
      }
      const key = this.facing === 'side' ? v.side : this.facing === 'down' ? v.front : v.back;
      if (this.spr.texture.key !== key) this.spr.setTexture(key, 'f0');
      this.spr.setFlipX(this.facing === 'side' && this.flip);
      if (moving) { this.spr.play(`${key}_go`, true); this.spr.anims.timeScale = Math.min(1.6, sp / 300 + 0.3); } else this.spr.anims.stop();
      pa.facing = this.facing === 'side' ? 'side' : this.facing;
      this.moving = moving;
      return;
    }
    const moving = Math.abs(vx) + Math.abs(vy) > 0.05;
    if (moving) {
      if (Math.abs(vx) > Math.abs(vy) * 0.9) { this.facing = 'side'; this.flip = vx > 0; } else this.facing = vy > 0 ? 'down' : 'up';
    }
    // rider pose: sitting, not walking
    if (this.facing === 'side') { pa.facing = 'side'; pa.spr.anims.stop(); pa.spr.setFrame('side_w1').setFlipX(this.flip); } else { pa.facing = this.facing; pa.spr.anims.stop(); pa.spr.setFrame(`${this.facing}_i0`); }
    if (this.facing === 'side') {
      if (this.spr.texture.key !== v.side) this.spr.setTexture(v.side, 'f0');
      this.spr.setFlipX(!this.flip);
      if (moving) this.spr.play(`${v.side}_go`, true); else this.spr.anims.stop();
    } else {
      this.spr.anims.stop();
      this.spr.setTexture(v.front).setFlipX(false);
    }
    this.moving = moving;
  }

  update(time, dt) {
    const pa = this.s.pa;
    if (this.riding && this.spr) {
      this.spr.setPosition(pa.x, pa.y);
      this.spr.setDepth(this.facing === 'up' ? pa.y - 2 : pa.y + 2);
      if (this.riding === 'bike' && this.moving && this.s.time.now - (this.lastPuff || 0) > 120) { this.lastPuff = this.s.time.now; this.s.dust(pa.x + (this.flip ? -50 : 50), pa.y); }
      if (this.head) {
        const v = VEHICLES[this.riding];
        const dx = this.facing === 'side' ? (this.flip ? -1 : 1) : 0; const dy = this.facing === 'down' ? 1 : this.facing === 'up' ? -1 : 0;
        this.head.x = pa.x + dx * (v.len / 2 + 70); this.head.y = pa.y + dy * 90; this.head.ly = this.head.y - 10;
        if (this.moving && this.s.time.now - (this.lastPuff || 0) > 160) { this.lastPuff = this.s.time.now; this.s.dust(pa.x - dx * (v.len / 2 + 4), pa.y - dy * 30); }
      }
    }
    if (this.hired) this.updateHired(dt);
  }

  // ---------------------------------------------------------------- hired rickshaw / CNG
  // The ride comes to the road nearest you, drives the lane route (keeping left, turning at junctions,
  // never over grass) to the road nearest the place, and you walk the last bit.
  hire(kind, tx, ty, fare) {
    const s = this.s;
    if (this.hired || ui.cine) return;
    if (state.money < fare) { bus.emit('toast', S.noMoney); sfx.wrong(); return; }
    if (this.riding) this.dismount();
    const pa = s.pa;
    const lane = routeOnRoads(pa.x, pa.y, tx, ty);
    if (!lane || lane.length < 2) { sfx.wrong(); return; }
    addMoney(-fare);
    sfx.cash();
    const h = HIRE[kind];
    s.stopPath();
    pa.spr.body.setVelocity(0);
    pa.spr.body.enable = false;
    if (kind === 'rickshaw') paintHireRickshaw(s, playerLook());
    const [px, py] = lane[0];
    const [nx, ny] = lane[1];
    const d0 = Math.hypot(nx - px, ny - py) || 1;
    const ux = (nx - px) / d0; const uy = (ny - py) / d0;
    const spr = fitV(s.add.sprite(px - ux * 320, py - uy * 320, h.key, 'f0').setOrigin(0.5, 0.92).setAlpha(0));
    this.hired = { kind, spr, path: lane.slice(1), speed: h.speed, phase: 'arrive', base: h.key, view: null, dest: { x: tx, y: ty } };
    this.viewHired(ux, uy);
    ui.riding = true;
    bus.emit('cine', false);
    // you step to the kerb while it pulls in
    pa.moveTo(px - uy * 34 * Math.sign(ux || 1), py + (Math.abs(ux) > 0.5 ? 18 : 0), 220);
    s.tweens.add({ targets: spr, x: px, y: py, alpha: 1, duration: 1100, ease: 'Cubic.Out', onUpdate: () => spr.setDepth(spr.y), onComplete: () => {
      sfx.honk();
      if (!this.hired) return;
      this.hired.phase = 'go';
      pa.stop();
      this.faceBubble = s.add.image(0, 0, 'face_player').setScale(0.22).setDepth(9300).setVisible(false);
      this.placeRider();
    } });
  }

  // texture for the hired ride's heading (the rickshaw coming towards you shows YOU in the seat)
  viewHired(dx, dy) {
    const h = this.hired;
    const v = viewKey(h.base, dx, dy);
    let key = v.key;
    if (h.kind === 'rickshaw' && key === `${h.base}_front`) key = 'hire_front';
    if (h.view !== key) { h.view = key; h.spr.setTexture(key, 'f0'); h.spr.play(`${key}_go`); }
    h.spr.setFlipX(v.flip);
    h.side = Math.abs(dx) >= Math.abs(dy);
    h.dir = dx < 0 ? -1 : 1;
    const d = Math.hypot(dx, dy) || 1;
    h.ux = dx / d; h.uy = dy / d;
  }

  placeRider() {
    const h = this.hired;
    const pa = this.s.pa;
    const showMe = h.kind === 'rickshaw' && h.side;
    pa.spr.setVisible(showMe);
    if (showMe) {
      pa.spr.anims.stop(); pa.spr.setFrame('sit').setFlipX(false);
      pa.setPos(h.spr.x - 32 * h.dir, h.spr.y - 26);
      pa.spr.setDepth(h.spr.y + 1);
    } else pa.setPos(h.spr.x, h.spr.y - 2);
    // a little face bubble when you can't be seen (CNG, or the rickshaw driving away from you)
    const bubble = h.kind === 'cng' || h.view === `${h.base}_back`;
    if (this.faceBubble) this.faceBubble.setVisible(bubble).setPosition(h.spr.x, h.spr.y - 120);
  }

  updateHired(ms) {
    const h = this.hired;
    if (h.phase !== 'go') return;
    const dt = Math.min(0.05, (ms ?? this.s.game.loop.delta) / 1000);
    let step = h.speed * dt;
    while (step > 0 && h.path.length) {
      const [tx, ty] = h.path[0];
      const d = Math.hypot(tx - h.spr.x, ty - h.spr.y);
      if (d <= step) {
        h.spr.setPosition(tx, ty);
        step -= d;
        h.path.shift();
        if (h.path.length) this.viewHired(h.path[0][0] - tx, h.path[0][1] - ty);
      } else {
        h.spr.setPosition(h.spr.x + ((tx - h.spr.x) / d) * step, h.spr.y + ((ty - h.spr.y) / d) * step);
        step = 0;
      }
    }
    h.spr.setDepth(h.spr.y);
    this.placeRider();
    if (!h.path.length) this.endHire();
  }

  endHire() {
    const s = this.s;
    const h = this.hired;
    const pa = s.pa;
    // get down on the side of the road nearest the place you're going
    const r = roads.snap(h.spr.x, h.spr.y).road;
    let x = h.spr.x; let y = h.spr.y;
    if (r.dir === 'h') y = h.dest.y > r.y + r.h / 2 ? r.y + r.h + 16 : r.y - 16;
    else x = h.dest.x > r.x + r.w / 2 ? r.x + r.w + 16 : r.x - 16;
    const free = s.nav.nearestFree(...s.nav.cellOf(x, y), 6);
    if (free) { x = free[0] * 32 + 16; y = free[1] * 32 + 16; }
    pa.spr.setVisible(true);
    pa.spr.body.enable = true;
    pa.spr.body.reset(x, y);
    pa.play('idle', true);
    if (this.faceBubble) { this.faceBubble.destroy(); this.faceBubble = null; }
    s.popText(x, y - 120, tr(S.arrived), '#a5d6a7', 28);
    const spr = h.spr;
    const dx = spr.flipX ? -1 : 1;
    this.hired = null;
    ui.riding = false;
    s.tweens.add({ targets: spr, x: spr.x + (h.side ? dx * 300 : 0), y: spr.y + (h.side ? 0 : (h.view === `${h.base}_back` ? -300 : 300)), alpha: 0, duration: 1100, onComplete: () => spr.destroy() });
    s.camFollow();
    // walk the last bit to the place itself
    if (Math.hypot(h.dest.x - x, h.dest.y - y) > 90) s.time.delayedCall(350, () => { if (!ui.cine && !this.hired) bus.emit('goto', h.dest.x, h.dest.y); });
  }

  // ---------------------------------------------------------------- bus between the 3 stops
  async busTrip(fromId, toId) {
    const s = this.s;
    const from = BUS_STOPS.find((b) => b.id === fromId);
    const to = BUS_STOPS.find((b) => b.id === toId);
    if (!from || !to || ui.cine) return;
    if (state.money < BUS_FARE) { bus.emit('toast', S.noMoney); sfx.wrong(); return; }
    if (this.riding) this.dismount();
    addMoney(-BUS_FARE);
    s.cine(true);
    const pa = s.pa;
    pa.spr.body.enable = false;
    const road = (st) => st.bus.y != null;
    // the bus pulls in (main-road stops)
    let b = null;
    if (road(from)) {
      s.traffic.clearArea(from.x - 900, from.x + 200, true);
      b = fitV(s.add.sprite(from.x - 900, LANE_EAST_Y + 20, 'bus', 'f0')).setOrigin(0.5, 0.92).setDepth(LANE_EAST_Y + 20).play('bus_go');
      sfx.busHorn();
      await s.tweenP({ targets: b, x: from.x + 40, duration: 1800, ease: 'Cubic.Out' });
      b.anims.pause();
      await pa.moveTo(from.x + 40, LANE_EAST_Y, 200);
      pa.spr.setVisible(false);
      sfx.pop();
      await s.wait(300);
      b.anims.resume();
      s.tweens.add({ targets: b, x: b.x + 1200, duration: 2200, ease: 'Sine.In', onComplete: () => b.destroy() });
      await s.wait(900);
    } else {
      sfx.busHorn();
      await s.wait(500);
      pa.spr.setVisible(false);
    }
    s.cameras.main.fadeOut(500);
    await s.wait(650);
    bus.emit('toast', { bn: `🚌 ${tr(to.name)}...`, en: `🚌 ${tr(to.name)}...` });
    pa.setPos(to.x, to.y);
    pa.spr.body.reset(to.x, to.y);
    s.cameras.main.centerOn(to.x, to.y - 40);
    s.ground.update(true);
    s.cameras.main.fadeIn(500);
    if (road(to)) {
      s.traffic.clearArea(to.x - 900, to.x + 1300, true);
      const b2 = fitV(s.add.sprite(to.x - 700, LANE_EAST_Y + 20, 'bus', 'f0')).setOrigin(0.5, 0.92).setDepth(LANE_EAST_Y + 20).play('bus_go');
      await s.tweenP({ targets: b2, x: to.x + 40, duration: 1400, ease: 'Cubic.Out' });
      b2.anims.pause();
      pa.setPos(to.x + 40, LANE_EAST_Y);
      pa.spr.setVisible(true);
      sfx.pop();
      await pa.moveTo(to.x, to.y, 200);
      b2.anims.resume();
      sfx.busHorn();
      s.tweens.add({ targets: b2, x: b2.x + 1400, duration: 2400, ease: 'Sine.In', onComplete: () => b2.destroy() });
    } else {
      await s.wait(500);
      pa.spr.setVisible(true);
      sfx.busHorn();
    }
    pa.spr.body.enable = true;
    pa.spr.body.reset(pa.x, pa.y);
    s.camFollow();
    s.cine(false);
  }
}

export { money };
