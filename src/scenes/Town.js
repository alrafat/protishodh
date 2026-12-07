import Phaser from 'phaser';
import { BN, NAMES } from '../data/bn.js';
import { WORLD, SPAWN, INTERACT, NPC_SPOTS, SIGN } from '../data/map.js';
import { T } from '../ui/widgets.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { pad } from '../systems/controls.js';
import { sfx, music, unlockAudio } from '../systems/audio.js';
import { shelfTotal, bagTotal, cheapest, addMoney } from '../systems/economy.js';
import { currentStep, currentMission, talkedTo } from '../systems/missions.js';
import { repaintBuilding } from '../art/index.js';
import { buildWorld } from '../world/World.js';
import { Actor } from '../world/Actor.js';
import { Lighting } from '../world/Lighting.js';
import { Traffic } from '../world/Traffic.js';
import { Life } from '../world/Life.js';
import { Shop } from '../world/Shop.js';
import { Director } from '../world/Director.js';

const WALK = 215;
const RUN = 335;
const RANGE = 80;

export class Town extends Phaser.Scene {
  constructor() { super('Town'); }

  create() {
    ui.open = false; ui.cine = false; ui.counter = false;
    this.physics.world.setBounds(0, 0, WORLD.w, WORLD.h);
    if (state.mission.index >= 1) repaintBuilding(this, 'myshop', { sign: SIGN.myshop });
    const world = buildWorld(this);
    this.extra = [];

    // player
    const start = state.player || SPAWN;
    this.pa = new Actor(this, start.x, start.y, 'p_raju');
    this.physics.add.existing(this.pa.spr);
    this.pa.spr.body.setSize(26, 18).setOffset(19, 68);
    this.pa.spr.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.pa.spr, world.walls);
    this.player = this.pa.spr;
    if (state.mission.index === 0 && state.mission.step === 0) this.pa.spr.setVisible(false); // arrives by bus
    this.ring = this.add.image(0, 0, 'ring').setAlpha(0.8);
    this.tweens.add({ targets: this.ring, scale: { from: 0.9, to: 1.05 }, alpha: { from: 0.9, to: 0.5 }, duration: 800, yoyo: true, repeat: -1 });
    this.objMark = this.add.image(0, 0, 'objmark').setOrigin(0.5, 1).setDepth(9400).setVisible(false);
    this.stamina = 1;
    this.staminaG = this.add.graphics().setDepth(8800);

    // key NPCs
    this.uncle = new Actor(this, NPC_SPOTS.uncle.x, NPC_SPOTS.uncle.y, 'p_uncle', { depthOffset: 16 }); // behind the counter
    this.karim = new Actor(this, NPC_SPOTS.karim.x, NPC_SPOTS.karim.y, 'p_karim');
    this.extra.push(this.uncle, this.karim);
    this.time.addEvent({ delay: 6500, loop: true, callback: () => { if (this.near(this.karim, 650) && !ui.cine) this.karim.say(Phaser.Utils.Array.GetRandom(['পাইকারি দাম! পাইকারি দাম!', 'চাল-ডাল-সাবান সব আছে!', 'আসেন আসেন!']), 2000, { bg: 0xfff8e1 }); } });
    this.box = this.add.image(NPC_SPOTS.cashbox.x, NPC_SPOTS.cashbox.y, 'cashbox').setDepth(863);
    if (state.mission.index === 0 && state.mission.step >= 3 && state.mission.step <= 5) this.box.setVisible(false);
    if (state.mission.index === 0 && state.mission.step === 5) this.pickBox();

    // kettle steam + dust particles
    this.add.particles(NPC_SPOTS.kettle.x + 26, NPC_SPOTS.kettle.y - 58, 'puff', {
      speedY: { min: -40, max: -20 }, speedX: { min: -6, max: 10 }, scale: { start: 0.4, end: 1.4 }, alpha: { start: 0.45, end: 0 }, lifespan: 1600, frequency: 260,
    }).setDepth(9100);
    this.dustFx = this.add.particles(0, 0, 'puff', {
      speed: { min: 10, max: 40 }, scale: { start: 0.5, end: 1.1 }, alpha: { start: 0.5, end: 0 }, lifespan: 500, tint: 0xd9c7a0, emitting: false,
    }).setDepth(7000);

    // systems
    this.lighting = new Lighting(this, world.lights, world.windows);
    this.playerLight = { x: 0, y: 0, r: 110 };
    this.lighting.extra.push(this.playerLight);
    this.traffic = new Traffic(this, () => this.player);
    this.life = new Life(this);
    this.life.addCrows(world.tops);
    this.shop = new Shop(this);
    this.director = new Director(this);
    this.drawShelf();

    this.events.on('honk', (car, line) => {
      const t = T(this, car.spr.x, car.spr.y - 130, line, 20, '#fff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(8700);
      this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 1400, onComplete: () => t.destroy() });
    });

    // camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD.w, WORLD.h);
    this.camFollow();
    cam.fadeIn(600);
    cam.postFX.addVignette(0.5, 0.5, 0.92, 0.28);

    // input
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,SHIFT,ESC,ONE,TWO,THREE,FOUR');
    this.input.keyboard.on('keydown', unlockAudio);
    this.input.on('pointerdown', unlockAudio);
    listen(this, 'input:action', () => this.tryInteract());
    listen(this, 'input:run', (v) => { this.touchRun = v; });
    listen(this, 'serve', (id) => this.shop.serve(id));
    listen(this, 'counter:leave', () => this.shop.exitCounter());
    listen(this, 'counter:enter', () => this.shop.enterCounter());
    listen(this, 'stocked', () => this.drawShelf());
    listen(this, 'sold', () => this.drawShelf());
    listen(this, 'mission:complete', (m) => {
      if (m.id === 'm1') repaintBuilding(this, 'myshop', { sign: SIGN.myshop });
      music('calm');
    });
    listen(this, 'mission:start', () => music('town'));
    this.near_ = null;

    this.scene.launch('HUD');
    this.scene.launch('UI');
    this.scene.bringToTop('HUD');
    this.scene.bringToTop('UI');
    music('town');

    // autosave
    this.time.addEvent({ delay: 5000, loop: true, callback: () => this.save() });
    this.onHide = () => this.save();
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('beforeunload', this.onHide);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', this.onHide);
      window.removeEventListener('beforeunload', this.onHide);
      music(null);
    });

    // start (or resume) the mission flow once HUD exists
    this.time.delayedCall(50, () => {
      if (currentMission() && state.mission.step === 0) bus.emit('mission:start', currentMission());
      this.director.kick();
    });
  }

  save() {
    if (!ui.cine && !ui.counter && this.pa.spr.body.enable) state.player = { x: Math.round(this.pa.x), y: Math.round(this.pa.y) };
    saveGame();
  }

  // ---------------------------------------------------------------- helpers used by scripts
  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
  tweenP(cfg) { return new Promise((r) => this.tweens.add({ ...cfg, onComplete: r })); }
  dialog(lines) { return new Promise((r) => bus.emit('ui:dialog', lines, r)); }
  near(a, d) { return Phaser.Math.Distance.Between(a.x, a.y, this.pa.x, this.pa.y) < d; }
  cine(on) {
    ui.cine = on;
    bus.emit('cine', on);
    if (on && this.pa.spr.body) this.pa.spr.body.setVelocity(0);
  }
  camFollow() {
    this.cameras.main.startFollow(this.pa.spr, true, 0.09, 0.09);
    this.cameras.main.setFollowOffset(0, 40);
  }
  dust(x, y) { this.dustFx.emitParticleAt(x, y - 4, 2); }
  stars(x, y) {
    for (let i = 0; i < 4; i++) {
      const st = this.add.image(x, y, 'star').setScale(0.6).setDepth(8700);
      const a0 = (i / 4) * Math.PI * 2;
      this.tweens.addCounter({
        from: 0, to: 1, duration: 2600,
        onUpdate: (tw) => { const a = a0 + tw.getValue() * Math.PI * 6; st.setPosition(x + Math.cos(a) * 26, y + Math.sin(a) * 9); },
        onComplete: () => st.destroy(),
      });
    }
  }
  carryBox(actor) { this.box.setVisible(true); this.boxOwner = actor; }
  dropBox(x, y) { this.boxOwner = null; this.box.setPosition(x, y).setDepth(y); this.tweens.add({ targets: this.box, y: y - 30, duration: 200, yoyo: true, ease: 'Quad.Out' }); }
  pickBox() { this.boxOwner = this.pa; this.box.setVisible(true); }
  returnBox() { this.boxOwner = null; this.box.setPosition(NPC_SPOTS.cashbox.x, NPC_SPOTS.cashbox.y).setDepth(863).setVisible(true); }
  popText(x, y, str, color, size = 26) {
    const t = T(this, x, y, str, size, color, { fontStyle: 'bold', stroke: '#1e1a2b', strokeThickness: 6 }).setOrigin(0.5).setDepth(9500);
    t.setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, delay: 700, duration: 900, onComplete: () => t.destroy() });
  }
  clueFlash(actor) {
    sfx.alarm();
    const r = this.add.circle(actor.x, actor.y - 46, 60, 0xff1744, 0).setStrokeStyle(5, 0xff1744).setDepth(9500);
    this.tweens.add({ targets: r, scale: { from: 1.6, to: 0.7 }, duration: 500, yoyo: true, repeat: 2, onComplete: () => r.destroy() });
    this.popText(actor.x, actor.y - 130, 'ক্লু: লাল গামছা!', '#ff8a80', 32);
    bus.emit('clue', 'লাল গামছা');
  }

  drawShelf() {
    if (!this.shelfIcons) this.shelfIcons = [];
    this.shelfIcons.forEach((i) => i.destroy());
    this.shelfIcons = [];
    let i = 0;
    for (const [id, n] of Object.entries(state.shelf)) {
      for (let k = 0; k < n && i < 12; k++, i++) {
        const x = 742 + (i % 6) * 26;
        const y = 760 - Math.floor(i / 6) * 18;
        this.shelfIcons.push(this.add.image(x, y, `icon_${id}`).setScale(0.36).setDepth(838.5));
      }
    }
  }

  // where the current objective is (for the marker, minimap and edge arrow)
  objectiveTarget() {
    const s = currentStep();
    if (!s || ui.cine) return null;
    if (s.type === 'chase') return this.thief && this.thief.spr.visible ? { x: this.thief.x, y: this.thief.y } : null;
    const t = { uncle: { x: 545, y: 790 }, wholesaler: { x: 1905, y: 800 }, myshop: { x: 815, y: 800 } }[s.target];
    return t || null;
  }

  // ---------------------------------------------------------------- interaction
  tryInteract() {
    if (ui.counter && !ui.open) return;
    if (ui.open || ui.cine || performance.now() - ui.closedAt < 250 || !this.near_) return;
    this.interact(this.near_);
  }

  interact(id) {
    const s = currentStep();
    if (s && s.type === 'talk' && s.target === id) {
      this.pa.faceToward(INTERACT[id].x, INTERACT[id].y - 40);
      if (id === 'uncle' && state.mission.index === 0) this.returnBox();
      this.dialog(s.dialog).then(() => talkedTo(id));
      return;
    }
    if (id === 'uncle') {
      const broke = state.mission.index >= 1 && state.money < cheapest() && bagTotal() + shelfTotal() === 0;
      if (broke) this.dialog(BN.uncleHelp).then(() => addMoney(50));
      else this.dialog(Phaser.Utils.Array.GetRandom(BN.uncleTips));
      return;
    }
    if (state.mission.index < 1) {
      this.dialog([{ who: NAMES.raju, face: 'raju', text: id === 'myshop' ? 'দোকানটা খালি পড়ে আছে... "ভাড়া দেওয়া হবে"।' : 'আগে চায়ের দোকানের চাচার সাথে দেখা করি।' }]);
      return;
    }
    if (id === 'wholesaler') bus.emit('ui:menu', 'wholesale');
    if (id === 'myshop') bus.emit('ui:menu', 'myshop');
  }

  // ---------------------------------------------------------------- loop
  update(time, dt) {
    const pa = this.pa;
    const k = this.keys;
    const locked = ui.open || ui.cine || ui.counter;
    let vx = 0;
    let vy = 0;
    if (!locked) {
      vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0) + pad.x;
      vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0) + pad.y;
      const len = Math.hypot(vx, vy);
      if (len > 1) { vx /= len; vy /= len; }
    }
    const moving = Math.hypot(vx, vy) > 0.1;
    const wantRun = (k.SHIFT.isDown || this.touchRun) && moving;
    const running = wantRun && this.stamina > 0.02;
    this.stamina = Phaser.Math.Clamp(this.stamina + (running ? -0.26 : 0.2) * (dt / 1000), 0, 1);
    if (pa.spr.body.enable) pa.spr.body.setVelocity(vx * (running ? RUN : WALK), vy * (running ? RUN : WALK));
    if (!ui.cine && !ui.counter) pa.driveAnim(vx, vy, running);
    pa.update();
    if (running && time - (this.lastDust || 0) > 70) { this.lastDust = time; this.dust(pa.x, pa.y); }
    if (moving && time - (this.lastStep || 0) > (running ? 190 : 300)) { this.lastStep = time; sfx.step(); }
    this.ring.setPosition(pa.x, pa.y - 4).setDepth(pa.y - 5).setVisible(pa.spr.visible && !ui.counter);
    this.playerLight.x = pa.x; this.playerLight.y = pa.y - 30;

    // stamina arc
    const g = this.staminaG;
    g.clear();
    if (this.stamina < 0.99 && !ui.counter) {
      g.lineStyle(7, 0x000000, 0.4).beginPath().arc(pa.x, pa.y - 100, 13, 0, Math.PI * 2).strokePath();
      g.lineStyle(5, this.stamina > 0.25 ? 0x4fc3f7 : 0xff7043, 1).beginPath().arc(pa.x, pa.y - 100, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.stamina).strokePath();
    }

    if (this.boxOwner) this.box.setPosition(this.boxOwner.x, this.boxOwner.y - 100).setDepth(this.boxOwner.y + 2);
    for (const a of this.extra) if (a.spr.active) a.update();
    this.extra = this.extra.filter((a) => a.spr.active);
    if (this.thief && this.thief.spr.active) this.thief.update();

    // nearest interaction
    let near = null;
    if (!locked) {
      let best = RANGE;
      for (const [id, it] of Object.entries(INTERACT)) {
        const d = Phaser.Math.Distance.Between(pa.x, pa.y, it.x, it.y);
        if (d < best) { best = d; near = id; }
      }
    }
    if (near !== this.near_) {
      this.near_ = near;
      bus.emit('hud:prompt', near ? INTERACT[near].prompt : null);
    }
    if (Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE)) this.tryInteract();
    if (ui.counter && !ui.open) {
      if (Phaser.Input.Keyboard.JustDown(k.ESC)) this.shop.exitCounter();
      [k.ONE, k.TWO, k.THREE, k.FOUR].forEach((key, i) => { if (Phaser.Input.Keyboard.JustDown(key) && state.unlocked[i]) this.shop.serve(state.unlocked[i]); });
    }

    // bouncing objective marker
    const tgt = this.objectiveTarget();
    const showMark = tgt && !ui.counter && currentStep()?.type !== 'chase';
    this.objMark.setVisible(!!showMark);
    if (showMark) this.objMark.setPosition(tgt.x, tgt.y - 40 + Math.sin(time / 170) * 7);

    this.lighting.update(dt);
    this.traffic.update(time, dt);
    this.life.update();
    this.shop.update(time);
    this.director.update(time, dt);
  }
}
