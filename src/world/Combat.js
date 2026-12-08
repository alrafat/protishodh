import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { S, NAMES } from '../data/text.js';
import { PRACTICE, GODOWN_SPOTS, HOME_DOOR, INTERACT } from '../data/map.js';
import { tr } from '../i18n.js';
import { bus } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx, music } from '../systems/audio.js';
import { addMoney } from '../systems/economy.js';
import { pad } from '../systems/controls.js';
import { GUN_STATS } from '../data/guns.js';

const BULLET_SPEED = 950;
const ENEMY_BULLET = 255;
const GUN_SCALE = 0.85;
const HOLD_AIM_MS = 260; // after a shot the gun keeps pointing where it fired

// Cartoon pistol fights: no blood. Hit enemies flash and get knocked back; at 0 HP they fall over with
// spinning stars and the police take them away. The gun only comes out in fights and target practice.
export class Combat {
  constructor(scene) {
    this.s = scene;
    this.active = false;
    this.enemies = [];
    this.bullets = [];
    this.eBullets = [];
    this.ammo = {};       // bullets left in each gun
    this.covers = [];
    this.reloading = 0;
    this.lastShot = 0;
    this.gun = scene.add.image(0, 0, this.st().tex).setOrigin(0.23, 0.5).setVisible(false);
    this.glow = scene.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc46b).setDepth(9290).setAlpha(0).setScale(0.35);
    this.reticle = scene.add.image(0, 0, 'reticle').setDepth(9400).setVisible(false);
    this.invuln = 0;
    this.drawn = false;   // pistol out by choice, outside fights
    this.kick = 0;        // recoil 0..1
    this.aimA = 0;
    this.lastScare = 0;
  }

  hasGun() { return state.guns.length > 0; }
  // the gun in your hand and how it fires
  gid() { return state.gun && state.guns.includes(state.gun) ? state.gun : state.guns[0] || 'pistol'; }
  st() { return GUN_STATS[this.gid()] || GUN_STATS.pistol; }
  get mag() { return this.ammo[this.gid()] ?? this.st().mag; }
  set mag(v) { this.ammo[this.gid()] = v; }
  magMax() { return this.st().mag; }

  // Q / 1-2-3 / the 🔁 button: next gun
  switchGun(to = null) {
    if (state.guns.length < 2 || ui.cine) return;
    const i = state.guns.indexOf(this.gid());
    const next = to && state.guns.includes(to) ? to : state.guns[(i + 1) % state.guns.length];
    if (next === this.gid()) return;
    state.gun = next;
    this.reloading = 0;
    bus.emit('reload', false);
    this.gun.setTexture(this.st().tex);
    sfx.click();
    bus.emit('ammo', this.mag, this.magMax());
    bus.emit('gun', next);
    this.s.popText(this.s.pa.x, this.s.pa.y - 130, tr(this.st().name), '#ffe082', 26);
  }
  get armed() { return this.active || this.drawn; }

  // draw / put away the pistol yourself (G key or the HUD gun button)
  toggleGun() {
    const s = this.s;
    if (!this.hasGun()) { bus.emit('toast', { bn: 'তোমার কাছে এখনো বন্দুক নেই', en: "You don't have a gun yet" }); return; }
    if (this.active) { bus.emit('toast', { bn: 'লড়াইয়ের সময় বন্দুক রাখা যাবে না!', en: "Can't put it away mid-fight!" }); return; }
    if (ui.cine || ui.counter || ui.open || ui.home) return;
    if (this.drawn) { this.holster(); return; }
    if (s.rides.riding) s.rides.dismount();
    if (s.rides.hired) return;
    this.drawn = true;
    this.showGun();
    sfx.click();
    bus.emit('ammo', this.mag, this.magMax());
    bus.emit('armed', true, 'free');
  }

  holster(silent = false) {
    if (!this.drawn) return;
    this.drawn = false;
    this.hideGun();
    if (!silent) sfx.click();
    bus.emit('armed', false);
  }

  showGun() {
    this.gun.setTexture(this.st().tex).setVisible(true).setScale(0.2);
    this.s.tweens.add({ targets: this.gun, scale: GUN_SCALE, duration: 160, ease: 'Back.Out' });
    this.reticle.setVisible(!this.s.touch);
  }

  hideGun() {
    this.gun.setVisible(false);
    this.reticle.setVisible(false);
    this.glow.setAlpha(0);
  }

  // ---------------------------------------------------------------- start / end
  begin(mode) {
    this.drawn = false;
    this.active = true;
    this.mode = mode;
    ui.fight = true;
    this.ammo = {};
    this.reloading = 0;
    this.stats = { shots: 0, hits: 0 };
    if (this.s.rides.riding) this.s.rides.dismount();
    this.showGun();
    bus.emit('armed', true, mode);
    bus.emit('fight', true, mode);
    bus.emit('ammo', this.mag, this.magMax());
    bus.emit('hearts', state.hearts);
  }

  end() {
    this.active = false;
    ui.fight = false;
    this.hideGun();
    this.clearCovers();
    if (this.pg) { this.pg.destroy(); this.pg = null; }
    // shots fired / hit, for the mission stars
    const ms = (state.mission.stats ||= { shots: 0, hits: 0, faints: 0 });
    if (this.stats) { ms.shots += this.stats.shots; ms.hits += this.stats.hits; this.stats = null; }
    this.bullets.forEach((b) => b.spr.destroy());
    this.eBullets.forEach((b) => b.spr.destroy());
    this.bullets = []; this.eBullets = [];
    bus.emit('armed', false);
    bus.emit('fight', false);
    music('town');
  }

  // target practice: 6 bottles on the low wall near the well
  startPractice(opts = {}) {
    if (this.active || !this.hasGun()) return;
    this.begin('practice');
    const s = this.s;
    this.bottles = [];
    this.practiceAt = opts.at || PRACTICE;
    const P0 = this.practiceAt;
    const n = opts.count || 6;
    for (let i = 0; i < n; i++) {
      const x = P0.x - 90 + (i % 6) * 36 + (opts.moving ? (i % 2 ? 40 : -40) : 0);
      const y = P0.y - 112 - (opts.moving ? Math.floor(i / 3) * 60 : 0);
      const b = s.add.image(x, y, opts.moving ? 'tincan' : 'bottle').setOrigin(0.5, 1).setDepth(P0.y - 60);
      if (opts.moving) { b.home = x; b.phase = i * 1.3; b.amp = 70 + (i % 3) * 30; b.spd = 0.0014 + (i % 3) * 0.0006; }
      b.setScale(0);
      s.tweens.add({ targets: b, scale: 1, delay: i * 80, duration: 240, ease: 'Back.Out' });
      this.bottles.push(b);
    }
    s.pa.faceToward(P0.x, P0.y - 100);
    bus.emit('toast', this.s.touch ? { bn: 'বোতলে ট্যাপ করো বা "গুলি" চাপো!', en: 'Tap a bottle or press "Fire"!' } : { bn: 'মাউস দিয়ে নিশানা করে ক্লিক করো!', en: 'Aim with the mouse and click!' });
  }

  // fight against goons. spec: { name, waves: [[sheet, hp, opts]...], spots, onWin }
  startFight(spec) {
    if (this.active) return;
    this.begin('fight');
    this.spec = spec;
    this.wave = 0;
    this.makeCovers(spec.covers || []);
    music('chase');
    this.spawnWave();
  }

  spawnWave() {
    const wave = this.spec.waves[this.wave];
    wave.forEach((w, i) => this.spawnOne(w, i));
    if (this.wave > 0) bus.emit('toast', this.spec.waveToast?.[this.wave] || { bn: 'আরো আসছে!', en: 'More are coming!' });
  }

  // one enemy. w: { sheet, hp, type: 'runner'|'shield', boss, raid, scale, line, rage: { at, line, summon } }
  spawnOne(w, i = 0, at = null) {
    const s = this.s;
    let e = w.actor;
    if (!e) {
      const [x, y] = at || this.spec.spots[(i + this.wave * 2) % this.spec.spots.length];
      e = new Actor(s, x, y, w.sheet, { speed: 120, scale: w.scale || 1 });
      e.spr.setAlpha(0);
      s.tweens.add({ targets: e.spr, alpha: 1, duration: 400 });
    }
    e.hp = w.hp; e.maxHp = w.hp; e.boss = !!w.boss; e.type = w.type || null; e.raid = !!w.raid; e.rageSpec = w.rage || null;
    e.nextShot = s.time.now + 1200 + i * 500;
    e.strafe = Math.random() < 0.5 ? 1 : -1;
    e.hpBar = s.add.graphics().setDepth(9200);
    if (e.type === 'shield') { e.shieldHp = 4; e.shieldImg = s.add.image(e.x, e.y, 'tinshield').setOrigin(0.5, 0.9).setScale(0.95); }
    if (w.line) e.say(tr(w.line), 1800, { bg: 0xffcdd2 });
    this.enemies.push(e);
    return e;
  }

  // ---------------------------------------------------------------- cover: crates that stop bullets
  makeCovers(list = []) {
    const s = this.s;
    for (const [x, y, key = 'cratestack'] of list) {
      const img = s.add.image(x, y, key).setOrigin(0.5, 0.92).setDepth(y);
      const w = img.displayWidth * 0.86;
      const zone = s.add.zone(x, y - 14, w, 28);
      s.physics.add.existing(zone, true);
      const col = s.physics.add.collider(s.pa.spr, zone);
      this.covers.push({ img, zone, col, x: x - w / 2, y: y - img.displayHeight * 0.85, w, h: img.displayHeight * 0.85 + 6, foot: { x: x - w / 2, y: y - 30, w, h: 34 } });
    }
  }
  clearCovers() {
    for (const c of this.covers) { c.col.destroy(); c.zone.destroy(); c.img.destroy(); }
    this.covers = [];
  }
  // a bullet at (x,y) that started at (ox,oy): blocked by a crate (not one right next to the shooter)
  coverHit(x, y, ox, oy) {
    for (const c of this.covers) if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h && Math.hypot(x - ox, y - oy) > 80) return c;
    return null;
  }
  coverFoot(x, y) { return this.covers.some((c) => x > c.foot.x - 10 && x < c.foot.x + c.foot.w + 10 && y > c.foot.y && y < c.foot.y + c.foot.h); }

  enemyAt(x, y) {
    return this.enemies.find((e) => e.hp > 0 && Math.abs(x - e.x) < 44 && Math.abs(y - (e.y - 40)) < 60) || null;
  }

  bottleAt(x, y) {
    if (this.mode !== 'practice' || !this.bottles) return null;
    return this.bottles.find((b) => !b.broken && Math.abs(x - b.x) < 30 && y > b.y - 60 && y < b.y + 14) || null;
  }

  // where you are aiming: the mouse on PC; on touch the joystick direction, else the way you face
  aimPoint() {
    const s = this.s;
    const p = s.input.activePointer;
    if (!s.touch && p) { const w = p.positionToCamera(s.cameras.main); return { x: w.x, y: w.y }; }
    const a = this.touchAngle();
    // a gentle lock-on: only a target that is roughly in front of you
    const t = this.targetInCone(a, 0.6);
    if (t) return t;
    return { x: s.pa.x + Math.cos(a) * 300, y: s.pa.y - 44 + Math.sin(a) * 300 };
  }

  touchAngle() {
    const s = this.s;
    if (Math.hypot(pad.x, pad.y) > 0.3) { this.padA = Math.atan2(pad.y, pad.x); return this.padA; }
    const f = s.pa.facing;
    if (f === 'side') return s.pa.spr.flipX ? 0 : Math.PI;
    if (f === 'up') return -Math.PI / 2;
    if (f === 'down') return Math.PI / 2;
    return this.padA ?? 0;
  }

  // the target closest to the aim line, within `cone` radians and 750 px
  targetInCone(a, cone) {
    const pa = this.s.pa;
    let best = null; let bs = Infinity;
    for (const c of this.targets()) {
      const d = Phaser.Math.Distance.Between(pa.x, pa.y - 44, c.x, c.y);
      if (d > 750) continue;
      const da = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(c.y - (pa.y - 44), c.x - pa.x) - a));
      if (da > cone) continue;
      const score = da * 400 + d;
      if (score < bs) { bs = score; best = c; }
    }
    return best;
  }

  targets() {
    if (!this.active) return [];
    return this.mode === 'practice'
      ? (this.bottles || []).filter((b) => b.active && !b.broken).map((b) => ({ x: b.x, y: b.y - 22 }))
      : this.enemies.filter((e) => e.hp > 0).map((e) => ({ x: e.x, y: e.y - 40 }));
  }

  // ---------------------------------------------------------------- shooting
  reload() {
    if (!this.armed || this.reloading || this.mag === this.magMax()) return;
    this.reloading = this.s.time.now + this.st().reload;
    sfx.click();
    bus.emit('reload', true);
  }

  autoFire() {
    if (!this.armed) { if (this.hasGun() && !this.active) this.toggleGun(); return; }
    // fire where you aim (mouse / joystick / facing); a target close to that line gets a small lock-on
    const s = this.s;
    let t = this.aimPoint();
    if (!s.touch) {
      const a = Math.atan2(t.y - (s.pa.y - 44), t.x - s.pa.x);
      t = this.targetInCone(a, 0.3) || t;
    }
    this.shootAt(t.x, t.y);
  }

  nearestTarget() {
    const pa = this.s.pa;
    let best = null; let bd = 900;
    const cands = this.targets();
    for (const c of cands) { const d = Phaser.Math.Distance.Between(pa.x, pa.y, c.x, c.y); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  shootAt(tx, ty) {
    const s = this.s;
    if (!this.armed || ui.cine || ui.open) return;
    const now = s.time.now;
    if (this.reloading) return;
    const G = this.st();
    if (now - this.lastShot < G.gap) return;
    if (this.mag <= 0) { this.reload(); return; }
    this.lastShot = now;
    this.mag--;
    if (this.stats && this.mode !== 'practice') this.stats.shots++;
    bus.emit('ammo', this.mag, this.magMax());
    const pa = s.pa;
    const ox = pa.x; const oy = pa.y - 44;
    const a = Math.atan2(ty - oy, tx - ox);
    this.aimA = a;
    this.holdAimUntil = now + HOLD_AIM_MS;
    this.faceAim(a);
    this.placeGun(a);
    // muzzle = tip of the barrel (44 px ahead of the grip, 5 px above the image centre)
    const { mx, my } = this.muzzle();
    const flash = s.add.image(mx, my, 'flash').setDepth(9300).setRotation(a).setScale(1.1);
    s.tweens.add({ targets: flash, alpha: 0, scale: 1.6, duration: 110, onComplete: () => flash.destroy() });
    this.glow.setPosition(mx, my).setAlpha(0.9);
    s.tweens.add({ targets: this.glow, alpha: 0, duration: 160 });
    const shot = { hit: false };
    for (let k = 0; k < G.pellets; k++) {
      const ba = a + (k - (G.pellets - 1) / 2) * G.spread + (G.pellets > 1 ? (Math.random() - 0.5) * 0.05 : 0);
      const b = s.add.image(mx, my, 'bullet').setRotation(ba).setDepth(9250).setScale(G.pellets > 1 ? 0.7 : G.dmg > 1 ? 1.25 : 1);
      this.bullets.push({ spr: b, vx: Math.cos(ba) * BULLET_SPEED, vy: Math.sin(ba) * BULLET_SPEED, life: G.life, dmg: G.dmg, ox: mx, oy: my, shot });
    }
    this.casing(a);
    this.kick = 1;
    this.reticle.setScale(1.5);
    s.cameras.main.shake(G.pellets > 1 ? 140 : 70, G.shake);
    sfx.shot();
    if (!this.active) this.scare();
    if (this.mag === 0) this.reload();
  }

  // brass shell flies out of the side of the gun and bounces
  casing(a) {
    const s = this.s;
    const gx = this.gun.x; const gy = this.gun.y;
    const side = Math.cos(a) >= 0 ? -1 : 1;
    const c = s.add.image(gx, gy - 4, 'casing').setDepth(this.s.pa.y + 4).setRotation(Math.random() * 6);
    const fx = gx + side * Phaser.Math.Between(20, 40);
    s.tweens.add({ targets: c, x: fx, duration: 380, ease: 'Linear' });
    s.tweens.chain({ targets: c, tweens: [
      { y: gy - 30, duration: 150, ease: 'Quad.Out' },
      { y: s.pa.y + 4, duration: 230, ease: 'Quad.In' },
      { y: s.pa.y - 4, duration: 90, yoyo: true, ease: 'Quad.Out' },
      { alpha: 0, delay: 500, duration: 400 },
    ], onComplete: () => c.destroy() });
    s.tweens.add({ targets: c, angle: 540, duration: 470 });
  }

  // a dust puff (or sparks) where a bullet stops
  impact(x, y, hit) {
    const s = this.s;
    const p = s.add.image(x, y, hit ? 'flash' : 'puff').setDepth(9260).setScale(hit ? 0.6 : 0.5).setAlpha(0.9);
    s.tweens.add({ targets: p, scale: hit ? 1.2 : 1.1, alpha: 0, duration: hit ? 160 : 320, onComplete: () => p.destroy() });
  }

  // shooting in town (no fight) startles people nearby; bullets never hurt them
  scare() {
    const s = this.s;
    const now = s.time.now;
    if (now - this.lastScare < 1800) return;
    const near = (s.life?.actors || []).filter((a) => a.spr?.active && Phaser.Math.Distance.Between(a.x, a.y, s.pa.x, s.pa.y) < 380);
    if (!near.length) return;
    this.lastScare = now;
    const a = Phaser.Utils.Array.GetRandom(near);
    a.say(tr(Phaser.Utils.Array.GetRandom([
      { bn: 'আরে বাপরে!', en: 'Whoa!' }, { bn: 'এই! ভয় পাইছি!', en: 'Hey! You scared me!' }, { bn: 'বন্দুক নামাও ভাই!', en: 'Put that away!' },
    ])), 1600, { bg: 0xffcdd2 });
  }

  muzzle() {
    const g = this.gun;
    const r = g.rotation; const up = g.flipY ? 5 : -5;
    const L = this.st().muzzle * GUN_SCALE; const u = up * GUN_SCALE;
    return { mx: g.x + Math.cos(r) * L - Math.sin(r) * u, my: g.y + Math.sin(r) * L + Math.cos(r) * u };
  }

  faceAim(a) {
    const pa = this.s.pa;
    const c = Math.cos(a); const sn = Math.sin(a);
    let dir; let flip = false;
    if (Math.abs(c) >= Math.abs(sn) * 0.8) { dir = 'side'; flip = c > 0; } else dir = sn > 0 ? 'down' : 'up';
    if (pa.facing !== dir || (dir === 'side' && pa.spr.flipX !== flip)) pa.face(dir, flip);
  }

  // gun sits in the hand, a little forward along the aim, with recoil kicking it back and up
  placeGun(a) {
    const pa = this.s.pa;
    const k = this.kick;
    const right = Math.cos(a) >= 0;
    const hx = pa.x + Math.cos(a) * (16 - k * 8);
    const hy = pa.y - 40 + Math.sin(a) * (10 - k * 4);
    const rot = a - k * 0.45 * (right ? 1 : -1);
    const behind = Math.sin(a) < -0.45; // aiming up: gun goes behind the body
    this.gun.setPosition(hx, hy).setRotation(rot).setFlipY(!right).setDepth(pa.y + (behind ? -1 : 3));
  }

  hitEnemy(e, b) {
    const s = this.s;
    if (this.stats && b.shot && !b.shot.hit) { b.shot.hit = true; this.stats.hits++; }
    // the tin shield takes the bullets until it breaks
    if (e.shieldHp > 0) {
      e.shieldHp -= b.dmg || 1;
      sfx.hit();
      s.popText(e.x, e.y - 100, 'টং!', '#cfd8dc', 22);
      const si = e.shieldImg; si.setTintFill(0xffffff); s.time.delayedCall(70, () => si.active && si.clearTint());
      if (e.shieldHp <= 0) {
        const sh = e.shieldImg; e.shieldImg = null;
        s.tweens.add({ targets: sh, x: sh.x + Math.sign(b.vx || 1) * 90, y: sh.y + 30, angle: 200, alpha: 0, duration: 600, onComplete: () => sh.destroy() });
        e.say(tr({ bn: 'আমার ঢাল!', en: 'My shield!' }), 1200, { bg: 0xffcdd2 });
      }
      return;
    }
    e.hp -= b.dmg || 1;
    sfx.hit();
    if (e.rageSpec && !e.raged && e.hp > 0 && e.hp <= e.maxHp * (e.rageSpec.at || 0.5)) this.rage(e);
    e.spr.setTintFill(0xffffff);
    s.time.delayedCall(80, () => e.spr.active && e.spr.clearTint());
    const kx = Math.sign(b.vx) * 18; const ky = Math.sign(b.vy) * 10;
    e.setPos(e.x + kx, e.y + ky);
    s.popText(e.x, e.y - 100, Phaser.Utils.Array.GetRandom(['ধাম!', 'ঠাস!', 'আউচ!', 'POW!']), '#ffeb3b', 24);
    if (e.hp <= 0) this.knockOut(e);
  }

  // a boss gets angry at half health: shouts, calls for help, fires faster
  rage(e) {
    const s = this.s;
    e.raged = true;
    s.cameras.main.shake(300, 0.01);
    sfx.angry?.();
    if (e.rageSpec.line) e.say(tr(e.rageSpec.line), 2200, { bg: 0xff8a80 });
    s.popText(e.x, e.y - 150, tr({ bn: 'রেগে গেছে!', en: 'Enraged!' }), '#ff5252', 30);
    (e.rageSpec.summon || []).forEach((w, i) => {
      const [x, y] = this.spec.spots[(i + 3) % this.spec.spots.length];
      this.spawnOne(w, i, [x, y]);
    });
  }

  knockOut(e) {
    const s = this.s;
    if (e.tween) e.stop();
    if (e.shieldImg) { e.shieldImg.destroy(); e.shieldImg = null; }
    s.tweens.add({ targets: e.spr, angle: -88, y: e.y + 8, duration: 260, ease: 'Back.Out' });
    s.stars(e.x, e.y - 30);
    s.popText(e.x, e.y - 120, tr(S.knocked), '#ffeb3b', 34);
    sfx.tackle();
    s.cameras.main.shake(160, 0.006);
    e.hpBar.destroy();
    e.down = true;
    if (this.enemies.every((x) => x.hp <= 0)) {
      this.wave++;
      if (this.spec && this.wave < this.spec.waves.length) {
        // breather between waves: one heart back
        if (state.hearts < 5) { state.hearts++; bus.emit('hearts', state.hearts); bus.emit('toast', { bn: '+১ ❤', en: '+1 ❤' }); }
        s.time.delayedCall(1400, () => this.active && this.spawnWave());
      }
      else s.time.delayedCall(900, () => this.win());
    }
  }

  async win() {
    const s = this.s;
    const downed = this.enemies;
    this.enemies = [];
    const spec = this.spec;
    this.end();
    s.cine(true);
    await this.arrest(downed);
    s.cine(false);
    // a little breather after each win
    if (state.hearts < 3) { state.hearts = 3; bus.emit('hearts', 3); }
    if (spec?.onWin) spec.onWin();
    else bus.emit('fight:won', spec?.name);
  }

  // police run in and take the knocked-out goons away
  async arrest(downed) {
    const s = this.s;
    if (!downed.length) return;
    const c = downed[0];
    const cop = new Actor(s, c.x + 500, c.y, 'p_police', { speed: 280 });
    s.extra.push(cop);
    sfx.whistle();
    cop.say(tr({ bn: 'পুলিশ! সব থামো!', en: 'Police! Freeze!' }), 1400, { bg: 0xbbdefb });
    await cop.moveTo(c.x + 50, c.y, 320, 'run');
    cop.faceToward(c.x, c.y);
    await s.dialog([{ who: NAMES.police, face: 'police', text: { bn: 'শাবাশ! এদের আমরা থানায় নিয়ে যাচ্ছি।', en: 'Well done! We\'re taking them to the station.' } }]);
    for (const e of downed) s.tweens.add({ targets: e.spr, alpha: 0, duration: 600, onComplete: () => e.destroy() });
    cop.moveTo(cop.x + 600, cop.y, 140).then(() => cop.destroy());
    await s.wait(500);
  }

  // a person you had to protect was knocked down: the fight is lost (try again)
  async lose(msg) {
    const s = this.s;
    const foes = this.enemies;
    const spec = this.spec;
    this.enemies = [];
    this.end();
    s.cine(true);
    await s.wait(900);
    s.cameras.main.fadeOut(500);
    await s.wait(600);
    foes.forEach((e) => { e.shieldImg?.destroy(); e.hpBar?.destroy(); if (!e.keep) e.destroy(); });
    state.hearts = 5;
    bus.emit('hearts', 5);
    s.cameras.main.fadeIn(500);
    s.cine(false);
    bus.emit('ui:fail', { title: { bn: 'হেরে গেলে!', en: 'You lost!' }, text: msg, retry: 'ops' });
    if (spec?.onFail) spec.onFail();
  }

  // ---------------------------------------------------------------- player hurt / faint
  hurtPlayer() {
    const s = this.s;
    if (s.time.now < this.invuln) return;
    this.invuln = s.time.now + 1300;
    state.hearts = Math.max(0, state.hearts - 1);
    bus.emit('hearts', state.hearts);
    sfx.wrong();
    s.cameras.main.shake(180, 0.008);
    s.cameras.main.flash(120, 255, 80, 80);
    s.tweens.add({ targets: s.pa.spr, alpha: 0.3, duration: 100, yoyo: true, repeat: 3 });
    if (state.hearts <= 0) this.faint();
  }

  async faint() {
    const s = this.s;
    if (state.mission.stats) state.mission.stats.faints++; else state.mission.stats = { shots: 0, hits: 0, faints: 1 };
    const foes = this.enemies;
    const spec = this.spec;
    this.enemies = [];
    this.end();
    s.cine(true);
    s.tweens.add({ targets: s.pa.spr, angle: 88, duration: 300 });
    s.stars(s.pa.x, s.pa.y - 30);
    await s.wait(1200);
    s.cameras.main.fadeOut(700);
    await s.wait(800);
    foes.forEach((e) => { e.shieldImg?.destroy(); if (e.keep) { e.hp = e.maxHp; e.spr.setAngle(0); if (e.hpBar) e.hpBar.destroy(); } else e.destroy(); });
    const lost = Math.min(200, Math.round(state.money * 0.1));
    if (lost) addMoney(-lost);
    state.hearts = 5;
    bus.emit('hearts', 5);
    s.pa.spr.setAngle(0);
    const home = state.home ? { x: HOME_DOOR.x, y: HOME_DOOR.y + 40 } : { x: INTERACT.uncle.x, y: INTERACT.uncle.y + 20 };
    s.teleport(home.x, home.y);
    s.cameras.main.fadeIn(600);
    s.cine(false);
    saveGame();
    bus.emit('ui:fail', { title: S.fainted, text: S.faintedText, retry: false });
    if (spec?.onFaint) spec.onFaint();
    if (spec?.onFail) spec.onFail();
  }

  // ---------------------------------------------------------------- per frame
  update(time, dt) {
    const s = this.s;
    const pa = s.pa;
    const sec = dt / 1000;
    // bullets keep flying for a moment even after the gun goes away
    if (this.bullets.length) this.moveBullets(dt, sec);
    // put the gun away automatically for counter, cutscenes, riding
    if (this.drawn && (ui.cine || ui.counter || ui.home || s.rides.riding || s.rides.hired)) this.holster(true);
    if (!this.armed) return;
    if (this.reloading && time > this.reloading) { this.reloading = 0; this.mag = this.magMax(); bus.emit('ammo', this.mag, this.magMax()); bus.emit('reload', false); }
    // moving tin cans slide left and right
    if (this.mode === 'practice' && this.bottles) for (const bt of this.bottles) if (bt.home !== undefined && bt.active && !bt.broken) bt.x = bt.home + Math.sin(time * bt.spd + bt.phase) * bt.amp;

    // gun in hand, pointing at the cursor (PC) or the nearest target / straight ahead (touch)
    const aim = this.aimPoint();
    const a = time < (this.holdAimUntil || 0) ? this.aimA : Math.atan2(aim.y - (pa.y - 44), aim.x - pa.x);
    this.aimA = a;
    const moving = pa.spr.body && Math.hypot(pa.spr.body.velocity.x, pa.spr.body.velocity.y) > 5;
    if (!moving && !s.touch) this.faceAim(a);
    this.kick = Math.max(0, this.kick - sec * 9);
    this.placeGun(a);
    if (this.reticle.visible) {
      const over = this.enemyAt(aim.x, aim.y) || this.bottleAt(aim.x, aim.y);
      const sc = this.reticle.scale + (1 - this.reticle.scale) * Math.min(1, sec * 12);
      this.reticle.setPosition(aim.x, aim.y).setScale(sc).setTint(over ? 0xff5252 : 0xffffff).setAngle(this.reloading ? (time / 3) % 360 : 0);
    }
    if (!this.active) return;

    // the people you protect: green health bars
    const prot = this.spec?.protect;
    if (prot) {
      if (!this.pg) this.pg = s.add.graphics().setDepth(9200);
      this.pg.clear();
      for (const v of prot) {
        if (!v.spr.active) continue;
        const k = Math.max(0, v.php / v.pmax);
        this.pg.fillStyle(0x000000, 0.6).fillRoundedRect(v.x - 30, v.y - 110, 60, 9, 3);
        this.pg.fillStyle(k > 0.34 ? 0x43a047 : 0xffb300, 1).fillRoundedRect(v.x - 29, v.y - 109, 58 * k, 7, 3);
      }
    }

    // enemies: keep a distance, strafe, shoot slow dodgeable shots (raiders go for the people you protect)
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      let goal = pa;
      if (e.raid && prot) {
        let bd = 1e9;
        for (const v of prot) { if (v.php <= 0) continue; const dv = Math.hypot(v.x - e.x, v.y - e.y); if (dv < bd) { bd = dv; goal = v; } }
      }
      const raiding = goal !== pa;
      const d = Phaser.Math.Distance.Between(e.x, e.y, goal.x, goal.y);
      const dp = Phaser.Math.Distance.Between(e.x, e.y, pa.x, pa.y);
      const ang = Math.atan2(goal.y - e.y, goal.x - e.x);
      const far = raiding ? 60 : e.type === 'runner' ? 170 : e.type === 'shield' ? 200 : 300;
      const near = raiding ? 0 : e.type === 'runner' ? 90 : 170;
      let mx = 0; let my = 0;
      if (raiding && d <= far) {
        // hitting a shopkeeper
        if (!e.nextHit) e.nextHit = time + 1200; // a moment to react when he arrives
        if (time > e.nextHit && !ui.cine && !ui.open) {
          e.nextHit = time + 2200;
          goal.php = Math.max(0, goal.php - 1);
          e.faceToward(goal.x, goal.y);
          goal.spr.setTintFill(0xff8a80); s.time.delayedCall(90, () => goal.spr.active && goal.spr.clearTint());
          goal.say(tr(Phaser.Utils.Array.GetRandom([{ bn: 'বাঁচাও!', en: 'Help!' }, { bn: 'আহ!', en: 'Ow!' }, { bn: 'ছাড়ো আমারে!', en: 'Let me go!' }])), 1000, { bg: 0xffcdd2 });
          sfx.hit();
          if (goal.php <= 0) { s.tweens.add({ targets: goal.spr, angle: -80, duration: 250 }); s.stars(goal.x, goal.y - 30); this.lose(this.spec.loseText || { bn: 'একজন দোকানি পড়ে গেছে...', en: 'A shopkeeper went down...' }); return; }
        }
      } else if (d > far) {
        // walk toward you; route around buildings when the straight line is blocked
        let tx = goal.x; let ty = goal.y;
        if (!s.nav.clear(e.x, e.y, goal.x, goal.y)) {
          if (!e.route || time > e.routeAt) { e.route = s.nav.find(e.x, e.y, goal.x, goal.y) || []; e.routeAt = time + 900; }
          while (e.route.length && Phaser.Math.Distance.Between(e.x, e.y, e.route[0][0], e.route[0][1]) < 14) e.route.shift();
          if (e.route.length) [tx, ty] = e.route[0];
        } else e.route = null;
        const a2 = Math.atan2(ty - e.y, tx - e.x);
        mx = Math.cos(a2); my = Math.sin(a2);
      } else if (d < near) { mx = -Math.cos(ang); my = -Math.sin(ang); } else { mx = Math.cos(ang + Math.PI / 2) * e.strafe * 0.8; my = Math.sin(ang + Math.PI / 2) * e.strafe * 0.8; }
      if (Math.random() < 0.006) e.strafe *= -1;
      const sp = (e.boss ? (e.raged ? 140 : 105) : e.type === 'runner' ? 205 : e.type === 'shield' ? 80 : 125) * sec;
      const nx = e.x + mx * sp; const ny = e.y + my * sp;
      const ok = (x, y) => s.nav.walkable(x, y) && !this.coverFoot(x, y);
      if (ok(nx, ny)) e.setPos(nx, ny); else if (ok(nx, e.y)) e.setPos(nx, e.y); else if (ok(e.x, ny)) e.setPos(e.x, ny); else e.strafe *= -1;
      if (e.shieldImg) {
        const pang = Math.atan2(pa.y - e.y, pa.x - e.x);
        e.shieldImg.setPosition(e.x + Math.cos(pang) * 24, e.y + 4 + Math.sin(pang) * 8).setDepth(e.y + (Math.sin(pang) > -0.3 ? 3 : -3)).setFlipX(Math.cos(pang) < 0);
      }
      e.driveAnim(mx, my, false);
      if (Math.abs(mx) + Math.abs(my) < 0.1) e.faceToward(pa.x, pa.y);
      e.update();
      if (time > e.nextShot && dp < 560 && !ui.cine && !(raiding && Math.random() < 0.5)) {
        e.nextShot = time + (e.raged ? Phaser.Math.Between(900, 1300) : e.boss ? Phaser.Math.Between(1300, 1900) : e.type === 'runner' ? Phaser.Math.Between(1200, 1900) : Phaser.Math.Between(1900, 3000));
        e.faceToward(pa.x, pa.y);
        const sx = e.x; const sy = e.y - 44;
        const ba = Math.atan2(pa.y - 36 - sy, pa.x - sx);
        const shots = e.raged ? [-0.36, -0.18, 0, 0.18, 0.36] : e.boss ? [-0.18, 0, 0.18] : [0];
        for (const off of shots) {
          const spr = s.add.image(sx, sy, 'ebullet').setDepth(9240);
          this.eBullets.push({ spr, vx: Math.cos(ba + off) * ENEMY_BULLET, vy: Math.sin(ba + off) * ENEMY_BULLET, life: 2400, ox: sx, oy: sy });
        }
        sfx.shot(0.6);
      }
      // health bar
      e.hpBar.clear();
      e.hpBar.fillStyle(0x000000, 0.6).fillRoundedRect(e.x - 26, e.y - 104 * e.baseScale, 52, 8, 3);
      e.hpBar.fillStyle(e.boss ? 0xff7043 : 0xe53935, 1).fillRoundedRect(e.x - 25, e.y - 103 * e.baseScale, 50 * (e.hp / e.maxHp), 6, 3);
    }
    // enemy bullets
    for (const b of this.eBullets) {
      b.spr.x += b.vx * sec; b.spr.y += b.vy * sec; b.life -= dt;
      b.spr.setScale(1 + Math.sin(time / 60) * 0.12);
      if (this.covers.length && this.coverHit(b.spr.x, b.spr.y, b.ox, b.oy)) { b.life = 0; this.impact(b.spr.x, b.spr.y, false); continue; }
      if (Math.abs(b.spr.x - pa.x) < 16 && b.spr.y > pa.y - 70 && b.spr.y < pa.y - 4) { b.life = 0; this.hurtPlayer(); }
    }
    this.eBullets = this.eBullets.filter((b) => { if (b.life <= 0) b.spr.destroy(); return b.life > 0; });

    // walked away from target practice: put the gun away
    const P0 = this.practiceAt || PRACTICE;
    if (this.mode === 'practice' && Phaser.Math.Distance.Between(pa.x, pa.y, P0.x, P0.y) > 700) {
      this.bottles.forEach((bt) => bt.destroy());
      this.end();
    }
  }

  // move bullets in small steps so fast shots can't skip over a target on a slow frame
  moveBullets(dt, sec) {
    for (const b of this.bullets) {
      const dx = b.vx * sec; const dy = b.vy * sec;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
      for (let i = 0; i < n && b.life > 0; i++) {
        b.spr.x += dx / n; b.spr.y += dy / n;
        if (!this.active) continue;
        if (this.covers.length && this.coverHit(b.spr.x, b.spr.y, b.ox, b.oy)) { b.life = 0; b.done = true; this.impact(b.spr.x, b.spr.y, false); break; }
        if (this.mode === 'practice') {
          for (const bt of this.bottles) {
            if (bt.broken) continue;
            if (Math.abs(b.spr.x - bt.x) < 15 && b.spr.y > bt.y - 48 && b.spr.y < bt.y + 6) { b.life = 0; b.done = true; this.impact(b.spr.x, b.spr.y, true); this.breakBottle(bt); break; }
          }
        } else {
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            if (Math.abs(b.spr.x - e.x) < 28 * e.baseScale && b.spr.y > e.y - 84 * e.baseScale && b.spr.y < e.y + 4) { b.life = 0; b.done = true; this.impact(b.spr.x, b.spr.y, true); this.hitEnemy(e, b); break; }
          }
        }
      }
      b.life -= dt;
      if (b.life <= 0 && !b.done) { b.done = true; if (b.spr.active) this.impact(b.spr.x, b.spr.y, false); }
    }
    this.bullets = this.bullets.filter((b) => { if (b.life <= 0) b.spr.destroy(); return b.life > 0; });
  }

  breakBottle(bt) {
    const s = this.s;
    bt.broken = true;
    sfx.glass?.() ?? sfx.hit();
    for (let i = 0; i < 7; i++) {
      const sh = s.add.image(bt.x, bt.y - 22, 'shard').setDepth(bt.depth + 1).setRotation(Math.random() * 6);
      s.tweens.add({ targets: sh, x: sh.x + Phaser.Math.Between(-50, 50), y: sh.y + Phaser.Math.Between(-30, 60), angle: 360, alpha: 0, duration: 600, onComplete: () => sh.destroy() });
    }
    bt.destroy();
    s.popText(bt.x, bt.y - 60, '✔', '#a5d6a7', 30);
    bus.emit('target:hit');
    if (this.bottles.every((b) => b.broken)) {
      s.time.delayedCall(500, () => { this.end(); s.popText(s.pa.x, s.pa.y - 130, tr({ bn: 'দারুণ নিশানা!', en: 'Great aim!' }), '#ffd54f', 34); });
    }
  }
}

export { GODOWN_SPOTS };
