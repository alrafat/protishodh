import Phaser from 'phaser';
import { GUN_STATS } from '../data/guns.js';
import { S, NAMES } from '../data/text.js';
import { ME } from '../data/pair.js';
import { WORLD, SPAWN, INTERACT, NPC_SPOTS, SIGN, HOME_DOOR, BUS_STOPS, FENCE, PLACES } from '../data/map.js';
import { T } from '../ui/widgets.js';
import { tr } from '../i18n.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { settings } from '../systems/settings.js';
import { pad, wantsTouchUI } from '../systems/controls.js';
import { sfx, music, unlockAudio } from '../systems/audio.js';
import { shelfTotal, bagTotal, cheapest, addMoney, setShopOpen } from '../systems/economy.js';
import { currentStep, currentMission, talkedTo, notify } from '../systems/missions.js';
import { repaintBuilding, repaintSigns } from '../art/index.js';
import { repaintPlayer } from '../art/player.js';
import { buildWorld } from '../world/World.js';
import { Actor } from '../world/Actor.js';
import { Lighting } from '../world/Lighting.js';
import { Traffic } from '../world/Traffic.js';
import { Life } from '../world/Life.js';
import { Shop } from '../world/Shop.js';
import { Ops } from '../world/Ops.js';
import { Director } from '../world/Director.js';
import { Nav } from '../world/Nav.js';
import { Rides } from '../world/Rides.js';
import { Combat } from '../world/Combat.js';
import { Gps } from '../world/Gps.js';
import { Collectibles } from '../world/Collectibles.js';
import { R } from '../art/hd.js';

const WALK = 215;
const RUN = 335;
const RANGE = 80;
const ZOOM_MIN = 0.7;
const ZOOM_MAX = 1.4;

const line = (who, face, text) => ({ who, face, text });

export class Town extends Phaser.Scene {
  constructor() { super('Town'); }

  create() {
    ui.open = false; ui.cine = false; ui.counter = false; ui.map = false; ui.home = false; ui.fight = false; ui.riding = false;
    this.touch = wantsTouchUI(this.game);
    this.physics.world.setBounds(0, 0, WORLD.w, WORLD.h);
    repaintPlayer(this);
    this.paintShopSign();
    const world = buildWorld(this);
    this.world = world;
    this.ground = world.ground;
    this.extra = [];
    this.nav = new Nav(WORLD.w, WORLD.h, world.walls);
    this.wallZones = world.walls;

    // player
    const start = state.player || SPAWN;
    this.pa = new Actor(this, start.x, start.y, 'p_player');
    this.physics.add.existing(this.pa.spr);
    this.pa.spr.body.setSize(26, 18).setOffset(19, 68);
    this.pa.spr.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.pa.spr, world.walls);
    this.player = this.pa.spr;
    if (state.mission.index === 0 && state.mission.step === 0) this.pa.spr.setVisible(false); // arrives by bus
    this.ring = this.add.image(0, 0, 'ring').setAlpha(0.8);
    this.tweens.add({ targets: this.ring, scale: { from: 0.9, to: 1.05 }, alpha: { from: 0.9, to: 0.5 }, duration: 800, yoyo: true, repeat: -1 });
    this.objMark = this.add.image(0, 0, 'objmark').setOrigin(0.5, 1).setDepth(9400).setVisible(false);
    this.walkMark = this.add.image(0, 0, 'walkmark').setDepth(1).setVisible(false);
    this.stamina = 1;
    this.staminaG = this.add.graphics().setDepth(8800);

    // key NPCs
    const npc = (key, spot, opts) => { const a = new Actor(this, spot.x, spot.y, key, opts); this.extra.push(a); return a; };
    this.uncle = npc('p_uncle', NPC_SPOTS.uncle, { depthOffset: 16 }); // behind the counter
    this.karim = npc('p_karim', NPC_SPOTS.karim);
    this.landlord = npc('p_landlord', NPC_SPOTS.landlord);
    this.tailor = npc('p_tailor', NPC_SPOTS.tailor, { depthOffset: 16 });
    this.mechanic = npc('p_mechanic', NPC_SPOTS.mechanic);
    this.boatman = npc('p_boatman', NPC_SPOTS.boatman);
    this.dealer = npc('p_dealer', NPC_SPOTS.dealer);
    this.dealer.play('sit');
    this.time.addEvent({ delay: 6500, loop: true, callback: () => {
      if (ui.cine) return;
      if (this.near(this.karim, 650)) this.karim.say(tr(Phaser.Utils.Array.GetRandom([{ bn: 'গরম সিঙ্গারা! গরম সমুচা!', en: 'Hot singara! Hot samosa!' }, { bn: 'পাইকারি দাম! পাইকারি দাম!', en: 'Wholesale prices!' }, { bn: 'আসেন আসেন!', en: 'Come, come!' }])), 2000, { bg: 0xfff8e1 });
      if (this.near(this.mechanic, 600)) this.mechanic.say(tr({ bn: 'সাইকেল-মোটরসাইকেল বিক্রি হয়!', en: 'Bicycles and motorbikes for sale!' }), 2000, { bg: 0xfff8e1 });
      if (this.near(this.tailor, 600)) this.tailor.say(tr({ bn: 'নতুন জামা! পাঞ্জাবি, হুডি!', en: 'New clothes! Panjabi, hoodies!' }), 2000, { bg: 0xfff8e1 });
    } });
    this.box = this.add.image(NPC_SPOTS.cashbox.x, NPC_SPOTS.cashbox.y, 'cashbox').setDepth(863);
    if (state.mission.index === 0 && state.mission.step >= 3 && state.mission.step <= 5) this.box.setVisible(false);
    if (state.mission.index === 0 && state.mission.step === 5) this.pickBox();

    // kettle steam + dust particles
    const lowFx = settings.quality === 'low';
    this.add.particles(NPC_SPOTS.kettle.x + 26, NPC_SPOTS.kettle.y - 58, 'puff', {
      speedY: { min: -40, max: -20 }, speedX: { min: -6, max: 10 }, scale: { start: 0.4, end: 1.4 }, alpha: { start: 0.45, end: 0 }, lifespan: 1600, frequency: lowFx ? 700 : 260,
    }).setDepth(9100);
    this.dustFx = this.add.particles(0, 0, 'puff', {
      speed: { min: 10, max: 40 }, scale: { start: 0.5, end: 1.1 }, alpha: { start: 0.5, end: 0 }, lifespan: 500, tint: 0xd9c7a0, emitting: false,
    }).setDepth(7000);

    // systems
    this.lighting = new Lighting(this, world.lights, world.windows);
    world.scenery.lighting = this.lighting;
    this.scenery = world.scenery;
    this.playerLight = { x: 0, y: 0, r: 110 };
    this.lighting.extra.push(this.playerLight);
    this.traffic = new Traffic(this, () => this.player);
    this.life = new Life(this);
    this.gps = new Gps(this);
    this.pages = new Collectibles(this);
    if (!Array.isArray(state.visited)) state.visited = [];
    this.life.addCrows(world.tops);
    this.shop = new Shop(this);
    this.rides = new Rides(this);
    this.combat = new Combat(this);
    this.director = new Director(this);
    this.ops = new Ops(this);
    this.drawShelf();
    this.buildInteractables();

    this.events.on('honk', (car, l) => {
      const t = T(this, car.spr.x, car.spr.y - 130, l, 20, '#fff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(8700);
      this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 1400, onComplete: () => t.destroy() });
    });

    // camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD.w, WORLD.h);
    cam.setZoom(R);
    this.camFollow(true);
    cam.fadeIn(600);
    if (settings.quality !== 'low') cam.postFX.addVignette(0.5, 0.5, 0.92, 0.28);
    this.ground.update(true); this.scenery?.update(true);

    // input
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,SHIFT,ESC,M,B,G,J,R,N,H,Q,ONE,TWO,THREE,FOUR,FIVE,SIX,SEVEN,EIGHT');
    this.input.keyboard.on('keydown', unlockAudio);
    this.setupPointer();
    listen(this, 'input:action', () => this.tryInteract());
    listen(this, 'input:run', (v) => { this.touchRun = v; });
    listen(this, 'input:ride', () => this.rides.toggle());
    listen(this, 'input:recenter', () => this.camFollow());
    listen(this, 'input:fire', () => this.combat.autoFire());
    listen(this, 'input:gun', () => this.combat.toggleGun());
    listen(this, 'serve', (id) => this.shop.serve(id));
    listen(this, 'serve:none', () => this.shop.sayNone());
    listen(this, 'counter:leave', () => this.shop.exitCounter());
    listen(this, 'counter:enter', () => this.shop.enterCounter());
    listen(this, 'stocked', () => this.drawShelf());
    listen(this, 'sold', () => this.drawShelf());
    listen(this, 'shop:open', () => { this.paintShopSign(); this.drawShelf(); });
    listen(this, 'look', () => repaintPlayer(this));
    listen(this, 'goto', (x, y) => this.walkTo(x, y));
    listen(this, 'taxi', (place, fare) => this.taxiTo(place, fare));
    listen(this, 'ride:hire', (kind, x, y, fare) => this.rides.hire(kind, x, y, fare));
    listen(this, 'bus:go', (from, to) => this.rides.busTrip(from, to));
    listen(this, 'lang', () => { this.paintShopSign(); repaintSigns(this); this.restartHud(); });
    listen(this, 'settings', () => this.restartHud());
    listen(this, 'mission:complete', (m) => {
      if (m.id === 'm1') this.paintShopSign();
      music('calm');
    });
    listen(this, 'mission:start', () => music('town'));
    listen(this, 'home:leave', () => this.leaveHome());
    this.near_ = null;

    this.scene.launch('HUD');
    this.scene.launch('UI');
    this.scene.bringToTop('HUD');
    this.scene.bringToTop('UI');
    music('town');

    // autosave + play time
    this.time.addEvent({ delay: 5000, loop: true, callback: () => { state.playMs = (state.playMs || 0) + 5000; this.save(); } });
    this.onHide = () => this.save();
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('beforeunload', this.onHide);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', this.onHide);
      window.removeEventListener('beforeunload', this.onHide);
      this.game.canvas.style.cursor = '';
      music(null);
    });

    // start (or resume) the mission flow once HUD exists
    this.time.delayedCall(50, () => {
      if (currentMission() && state.mission.step === 0) bus.emit('mission:start', currentMission());
      this.director.kick();
      notify('check');
    });
  }

  restartHud() {
    this.scene.stop('HUD');
    this.scene.launch('HUD');
    this.scene.bringToTop('UI');
  }

  paintShopSign() {
    if (state.mission.index < 1) { repaintBuilding(this, 'myshop', { sign: SIGN.myshopEmpty, closed: false }); return; }
    repaintBuilding(this, 'myshop', { sign: SIGN.myshop, closed: !state.shopOpen && !ui.counter, closedText: SIGN.myshopClosed });
  }

  save() {
    if (!ui.cine && !ui.counter && !ui.home && this.pa.spr.body.enable && !this.rides.hired) state.player = { x: Math.round(this.pa.x), y: Math.round(this.pa.y) };
    this.rides.saveParked();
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
    if (on) { this.stopPath(); if (this.pa.spr.body) this.pa.spr.body.setVelocity(0); }
  }
  camFollow(instant = false) {
    const cam = this.cameras.main;
    cam.startFollow(this.pa.spr, true, instant ? 1 : 0.09, instant ? 1 : 0.09);
    cam.setFollowOffset(0, 40);
    if (instant) this.time.delayedCall(30, () => cam.setLerp(0.09, 0.09));
    this.following = true;
    bus.emit('cam:follow', true);
  }
  camFree() {
    if (!this.following) return;
    this.cameras.main.stopFollow();
    this.following = false;
    bus.emit('cam:follow', false);
  }
  teleport(x, y) {
    this.pa.spr.body.reset(x, y);
    this.pa.setPos(x, y);
    this.stopPath();
    this.cameras.main.centerOn(x, y - 40);
    this.ground.update(true); this.scenery?.update(true);
    this.camFollow(true);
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
    this.popText(actor.x, actor.y - 130, tr(S.clueShort), '#ff8a80', 32);
    if (!state.clues.includes('red')) state.clues.push('red');
    bus.emit('clue', S.clueRed);
  }

  drawShelf() {
    if (!this.shelfIcons) this.shelfIcons = [];
    this.shelfIcons.forEach((i) => i.destroy());
    this.shelfIcons = [];
    if (!state.shopOpen && !ui.counter) return; // shutter is down
    let i = 0;
    for (const [id, n] of Object.entries(state.shelf)) {
      if (n <= 0) continue;
      for (let k = 0; k < Math.min(n, 3) && i < 14; k++, i++) {
        const x = 738 + (i % 7) * 23;
        const y = 762 - Math.floor(i / 7) * 18;
        this.shelfIcons.push(this.add.image(x, y, `icon_${id}`).setScale(0.34).setDepth(838.5));
      }
    }
  }

  // where the current objective is (for the marker, minimap and edge arrow)
  objectiveTarget() {
    const s = currentStep();
    if (!s || ui.cine) return null;
    if (s.type === 'chase') return this.thief && this.thief.spr.visible ? { x: this.thief.x, y: this.thief.y } : null;
    if (s.type === 'goto') return { x: s.x, y: s.y };
    if (s.type === 'suspects') { const sus = this.director.closestSuspect(); return sus ? { x: sus.x, y: sus.y, hidden: true } : { x: 2900, y: 560 }; }
    if (s.target === 'home' && ui.home) return null;
    const op = this.ops?.target();
    if (op) return op;
    const t = INTERACT[s.target];
    return t ? { x: t.x, y: t.y } : (s.target === 'bazar' ? { x: 2900, y: 560 } : null);
  }

  // ---------------------------------------------------------------- interactables
  buildInteractables() {
    const step = () => currentStep();
    const its = Object.entries(INTERACT).map(([id, p]) => ({ id, x: p.x, y: p.y, hit: p.hit, prompt: S.prompts[p.prompt || id] }));
    const by = (id) => its.find((i) => i.id === id);
    by('uncle').use = () => this.useUncle();
    by('myshop').use = () => {
      if (state.mission.index < 1) { this.dialog([line(ME, 'player', S.emptyShopSign)]); return; }
      bus.emit('ui:menu', 'myshop');
    };
    by('wholesaler').use = () => {
      if (state.mission.index < 1) { this.dialog([line(ME, 'player', S.needUncleFirst)]); return; }
      bus.emit('ui:menu', 'wholesale');
    };
    by('landlord').use = () => {
      if (this.trySteps('landlord')) return;
      this.dialog([line(NAMES.landlord, 'landlord', state.home
        ? { bn: 'ঘর পছন্দ হইছে? রাতে ঠিকমতো ঘুমাইও।', en: 'Like the room? Sleep well at night.' }
        : { bn: 'ঘর খালি আছে, কিন্তু চাচার চেনা লোক ছাড়া দেই না।', en: 'I have a room, but only for people Uncle knows.' })]);
    };
    by('home').use = () => {
      if (!state.home) { this.dialog([line(ME, 'player', { bn: 'দরজায় তালা। এটা বাড়িওয়ালার ঘর।', en: 'It\'s locked. The landlord rents this room.' })]); return; }
      this.enterHome();
    };
    by('home').prompt = S.prompts.home;
    by('tailor').use = () => bus.emit('ui:menu', 'tailor');
    by('garage').use = () => { if (!this.trySteps('garage')) bus.emit('ui:menu', 'garage'); };
    by('boatman').use = () => {
      if (this.trySteps('boatman')) return;
      this.dialog([line(NAMES.boatman, 'boatman', Phaser.Utils.Array.GetRandom([
        { bn: 'নদীর বাতাস খাও, মন ভালো হবে।', en: 'Breathe the river air, it\'s good for you.' },
        { bn: 'বর্ষায় এই নদী অনেক বড় হয়ে যায়।', en: 'In the rainy season this river gets huge.' },
      ]))]);
    };
    by('well').use = () => this.dialog([line(ME, 'player', { bn: 'অনেক পুরানো কুয়া... ভিতরে অন্ধকার।', en: 'A very old well... dark inside.' })]);
    by('dealer').use = () => {
      if (this.trySteps('dealer')) return;
      this.dialog([line(NAMES.dealer, 'dealer', state.guns.length
        ? { bn: '(ফিসফিস) আমারে চিনো না, মনে রাখবা।', en: '(whisper) You don\'t know me. Remember that.' }
        : { bn: 'আল্লাহর নামে কিছু দেন বাবা...', en: 'Spare something, for God\'s sake...' })]);
    };
    by('bottles').use = () => {
      if (step()?.type === 'targets' && step().target === 'bottles') this.combat.startPractice();
      else this.dialog([line(ME, 'player', { bn: 'একটা ভাঙা দেয়াল।', en: 'An old broken wall.' })]);
    };
    by('bottles').show = () => step()?.type === 'targets' && step().target === 'bottles';
    for (const id of ['busA', 'busB', 'busC']) by(id).use = () => bus.emit('ui:menu', 'bus', id);
    by('godown').use = () => {
      const s = step();
      if (s && (s.type === 'goto' || s.type === 'fight') && s.target === 'godown') { notify('at', { x: s.x ?? 0, y: s.y ?? 0 }); this.director.kick(); return; }
      this.dialog([line(ME, 'player', { bn: 'গেটে তালা দেওয়া। ভিতরে কেউ আছে মনে হয়...', en: 'The gate is chained. Someone is inside...' })]);
    };
    by('godown').show = () => !this.combat.active;
    by('wholesaler').actor = this.karim;
    by('landlord').actor = this.landlord;
    by('boatman').actor = this.boatman;
    by('dealer').actor = this.dealer;
    by('uncle').actor = this.uncle;
    by('tailor').actor = this.tailor;
    by('garage').actor = this.mechanic;
    this.interactables = its;
  }

  // All usable things right now (static ones + parked vehicles + suspects).
  usables() {
    const out = this.interactables.filter((i) => !i.show || i.show());
    return out.concat(this.rides.usables(), this.director.usables(), this.ops.usables());
  }

  // mission talk / pay steps for this target
  trySteps(id) {
    const s = currentStep();
    if (!s || s.target !== id) return false;
    if (s.type === 'talk') {
      this.dialog(s.dialog).then(() => talkedTo(id));
      return true;
    }
    if (s.type === 'pay') {
      if (state.money < s.amount) { this.dialog([s.poor]); return true; }
      this.dialog(s.dialog).then(() => {
        addMoney(-s.amount);
        sfx.cash();
        if (id === 'landlord') state.home = true;
        if (s.gun) this.giveGun(s.gun);
        bus.emit('paid', { target: id });
      });
      return true;
    }
    return false;
  }

  // a new gun: it goes into your hand, and Q / 1-2-3 switch between guns
  giveGun(id) {
    if (state.guns.includes(id)) return;
    state.guns.push(id);
    state.gun = id;
    const nm = tr(GUN_STATS[id]?.name || { bn: id, en: id });
    bus.emit('toast', state.guns.length === 1
      ? { bn: `${nm} পেয়েছো! G = বের করো, লড়াইয়ে নিজেই বের হবে।`, en: `You got a ${nm}! G = draw it; it comes out by itself in fights.` }
      : { bn: `${nm} পেয়েছো! বন্দুক বদলাও: Q বা ১-২-৩ (ফোনে 🔁)`, en: `You got the ${nm}! Switch guns: Q or 1-2-3 (🔁 on phones)` });
    bus.emit('gun', id);
    saveGame();
  }

  useUncle() {
    const s = currentStep();
    if (s && s.type === 'talk' && s.target === 'uncle') {
      this.pa.faceToward(INTERACT.uncle.x, INTERACT.uncle.y - 40);
      if (state.mission.index === 0) this.returnBox();
      this.dialog(s.dialog).then(() => talkedTo('uncle'));
      return;
    }
    const broke = state.mission.index >= 1 && state.money < cheapest() && bagTotal() + shelfTotal() === 0;
    const U = NAMES.uncle;
    if (broke) { this.dialog([line(U, 'uncle', { bn: 'কি রে, সব টাকা শেষ? এই নাও ৫০ টাকা। এবার হিসাব করে কিনবা।', en: 'Out of money? Here\'s 50 Tk. Spend it wisely this time.' })]).then(() => addMoney(50)); return; }
    this.dialog([line(U, 'uncle', Phaser.Utils.Array.GetRandom([
      { bn: 'তাকে নাস্তা রাখলেই কাস্টমার আসবে। খালি তাকে কেউ আসে না।', en: 'Keep snacks on the shelf and customers will come.' },
      { bn: 'সকালে আর সন্ধ্যায় সবচেয়ে বেশি কাস্টমার আসে।', en: 'Mornings and evenings are the busiest.' },
      { bn: 'টাকা জমাও। এই শহরে টাকা ছাড়া কিছুই হয় না।', en: 'Save money. Nothing happens in this city without it.' },
      { bn: 'লেভেল বাড়লে করিম নতুন নাস্তা দেবে: পুরি, ফুচকা, মোগলাই...', en: 'Level up and Karim sells new snacks: puri, fuchka, mughlai...' },
    ]))]);
  }

  // ---------------------------------------------------------------- home
  enterHome() {
    if (ui.home) return;
    ui.home = true;
    this.stopPath();
    this.pa.spr.body.setVelocity(0);
    this.cameras.main.fadeOut(300);
    sfx.pop();
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.pause();
      this.scene.setVisible(false, 'HUD');
      this.scene.launch('Home');
      this.scene.bringToTop('UI');
    });
  }

  leaveHome(wake = false) {
    this.scene.stop('Home');
    this.scene.resume();
    this.scene.setVisible(true, 'HUD');
    ui.home = false;
    this.pa.spr.body.reset(HOME_DOOR.x, HOME_DOOR.y + 40);
    this.pa.face('down');
    this.cameras.main.fadeIn(400);
    this.camFollow(true);
    this.paintShopSign();
    if (wake) bus.emit('toast', tr(S.goodMorning, { d: state.day }));
  }

  // ---------------------------------------------------------------- walking to places
  // 🚖 taxi: fade out, pay, fade in at the place (on the pavement in front of it)
  async taxiTo(place, fare) {
    if (ui.cine || this.rides.hired || this.combat?.active) return;
    if (state.money < fare) { bus.emit('toast', S.noMoney); sfx.wrong(); return; }
    if (this.rides.riding) this.rides.dismount();
    addMoney(-fare);
    sfx.honk();
    this.cine(true);
    const pa = this.pa;
    pa.spr.body.enable = false;
    this.cameras.main.fadeOut(450);
    await this.wait(600);
    let x = place.x; let y = place.y;
    const f = this.nav.nearestFree(...this.nav.cellOf(x, y), 8);
    if (f) { x = f[0] * 32 + 16; y = f[1] * 32 + 16; }
    pa.setPos(x, y);
    pa.spr.body.reset(x, y);
    this.cameras.main.centerOn(x, y - 40);
    this.ground.update(true); this.scenery?.update(true);
    bus.emit('toast', { bn: `🚖 পৌঁছে গেছো: ${tr(place.name || S.places[place.id])}`, en: `🚖 Arrived: ${tr(place.name || S.places[place.id])}` });
    this.cameras.main.fadeIn(450);
    await this.wait(300);
    pa.spr.body.enable = true;
    this.camFollow();
    this.cine(false);
  }

  walkTo(x, y, run = false, use = null) {
    if (this.locked()) return false;
    const pts = this.nav.find(this.pa.x, this.pa.y, x, y);
    if (!pts) { sfx.wrong(); return false; }
    this.path = { pts, run, use };
    const [lx, ly] = pts[pts.length - 1];
    this.walkMark.setPosition(lx, ly).setVisible(!use).setScale(0.4).setAlpha(1);
    this.tweens.add({ targets: this.walkMark, scale: 1, duration: 200, ease: 'Back.Out' });
    this.lastProgress = { t: this.time.now, d: Infinity };
    if (!this.following) this.camFollow();
    return true;
  }
  stopPath() { this.path = null; if (this.walkMark) this.walkMark.setVisible(false); }

  goUse(it) {
    if (Phaser.Math.Distance.Between(this.pa.x, this.pa.y, it.x, it.y) < RANGE) { this.interact(it); return; }
    this.walkTo(it.x, it.y, false, it);
  }

  locked() { return ui.open || ui.cine || ui.counter || ui.home || ui.map || this.rides.hired; }

  tryInteract() {
    if (ui.counter && !ui.open) return;
    if (this.locked() || performance.now() - ui.closedAt < 250 || !this.near_) return;
    this.interact(this.near_);
  }

  interact(it) {
    this.stopPath();
    this.pa.spr.body.setVelocity(0);
    if (it.actor) it.actor.faceToward?.(this.pa.x, this.pa.y);
    this.pa.faceToward(it.hit ? it.hit.x + it.hit.w / 2 : it.x, it.hit ? it.hit.y + it.hit.h : it.y - 40);
    if (this.trySteps(it.id)) return;
    it.use();
  }

  // ---------------------------------------------------------------- pointer: click/tap to walk + use, drag to pan, wheel/pinch to zoom
  setupPointer() {
    const inp = this.input;
    inp.mouse?.disableContextMenu();
    this.ptrs = new Map();
    const overUi = (p) => p.hudUsed || ['HUD', 'UI'].some((k) => { const sc = this.scene.get(k); return sc?.sys.isActive() && sc.input.hitTestPointer(p).length > 0; });
    inp.on('pointerdown', (p) => {
      unlockAudio();
      if (overUi(p) || ui.open || ui.home) { p.townIgnore = true; return; }
      p.townIgnore = false;
      this.ptrs.set(p.id, { sx: p.x, sy: p.y, lx: p.x, ly: p.y, t: this.time.now, moved: false, right: p.rightButtonDown() });
      if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.keys()].map((id) => inp.manager.pointers.find((q) => q.id === id)); this.pinch = { d: Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y), z: this.cameras.main.zoom / R }; }
      // fights: left click shoots (mouse)
      if (this.combat.armed && !p.wasTouch && !p.rightButtonDown() && !ui.cine) {
        const w = p.positionToCamera(this.cameras.main);
        this.combat.shootAt(w.x, w.y);
        this.ptrs.get(p.id).shot = true;
      }
    });
    inp.on('pointermove', (p) => {
      const d = this.ptrs.get(p.id);
      if (!d || !p.isDown) return;
      const cam = this.cameras.main;
      if (this.ptrs.size >= 2 && this.pinch) {
        const [a, b] = [...this.ptrs.keys()].map((id) => inp.manager.pointers.find((q) => q.id === id));
        if (a && b) this.setZoom(this.pinch.z * Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) / Math.max(1, this.pinch.d));
        d.moved = true;
        return;
      }
      if (!d.moved && Phaser.Math.Distance.Between(p.x, p.y, d.sx, d.sy) > 10 && !d.shot) d.moved = true;
      if (d.moved && !d.shot) {
        this.camFree();
        cam.scrollX -= (p.x - d.lx) / cam.zoom;
        cam.scrollY -= (p.y - d.ly) / cam.zoom;
      }
      d.lx = p.x; d.ly = p.y;
    });
    const up = (p) => {
      const d = this.ptrs.get(p.id);
      this.ptrs.delete(p.id);
      if (this.ptrs.size < 2) this.pinch = null;
      if (!d || d.moved || d.shot || p.townIgnore) return;
      if (this.locked()) return;
      const w = p.positionToCamera(this.cameras.main);
      this.worldTap(w.x, w.y, p.wasTouch, d.right);
    };
    inp.on('pointerup', up);
    inp.on('pointerupoutside', up);
    inp.on('wheel', (p, over, dx, dy) => { if (!ui.open && !ui.map) this.setZoom((this.cameras.main.zoom / R) * (dy > 0 ? 0.9 : 1.1)); });
  }

  setZoom(z) {
    this.cameras.main.setZoom(R * Phaser.Math.Clamp(z, ZOOM_MIN, ZOOM_MAX));
  }

  worldTap(x, y, touch, right) {
    // in fights: tapping an enemy shoots it
    if (this.combat.armed && touch) {
      const e = this.combat.enemyAt(x, y);
      if (e) { this.combat.shootAt(e.x, e.y - 40); return; }
      const bt = this.combat.bottleAt(x, y);
      if (bt) { this.combat.shootAt(bt.x, bt.y - 22); return; }
    }
    const it = this.pickUsable(x, y);
    if (it && !right) { this.goUse(it); return; }
    // double click/tap = run
    const now = this.time.now;
    const dbl = this.lastTap && now - this.lastTap.t < 330 && Phaser.Math.Distance.Between(x, y, this.lastTap.x, this.lastTap.y) < 60;
    this.lastTap = { t: now, x, y };
    this.walkTo(x, y, dbl);
  }

  pickUsable(x, y) {
    let best = null;
    let bd = 1e9;
    for (const it of this.usables()) {
      const h = it.hit;
      let d = Infinity;
      if (it.actor && it.actor.spr?.active) {
        const ax = it.actor.x; const ay = it.actor.y - 40;
        if (Math.abs(x - ax) < 36 && Math.abs(y - ay) < 56) d = Math.hypot(x - ax, y - ay);
      }
      if (h && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) d = Math.min(d, 60);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  // ---------------------------------------------------------------- loop
  update(time, dt) {
    const pa = this.pa;
    const k = this.keys;
    const locked = this.locked();
    let vx = 0;
    let vy = 0;
    let keyMove = false;
    if (!locked) {
      vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0) + pad.x;
      vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0) + pad.y;
      const len = Math.hypot(vx, vy);
      if (len > 1) { vx /= len; vy /= len; }
      keyMove = len > 0.1;
      if (keyMove) { this.stopPath(); if (!this.following) this.camFollow(); }
    }
    // follow a clicked path
    let pathRun = false;
    if (this.path && !locked) {
      const [tx, ty] = this.path.pts[0];
      const d = Phaser.Math.Distance.Between(pa.x, pa.y, tx, ty);
      const last = this.path.pts.length === 1;
      const useNear = last && this.path.use && Phaser.Math.Distance.Between(pa.x, pa.y, this.path.use.x, this.path.use.y) < RANGE * 0.6;
      if (d < 8 || useNear) {
        if (useNear) this.path.pts = [this.path.pts[0]];
        this.path.pts.shift();
        this.lastProgress = { t: time, d: Infinity }; // new leg: measure progress afresh
        if (!this.path.pts.length) {
          const use = this.path.use;
          this.stopPath();
          if (use) this.interact(use);
        }
      } else {
        vx = (tx - pa.x) / d; vy = (ty - pa.y) / d;
        pathRun = this.path.run;
        // stuck? (pushed by a car or person)
        if (d < this.lastProgress.d - 2) this.lastProgress = { t: time, d };
        else if (time - this.lastProgress.t > 900) {
          const use = this.path.use;
          this.stopPath();
          if (use && Phaser.Math.Distance.Between(pa.x, pa.y, use.x, use.y) < RANGE + 30) this.interact(use);
        }
      }
    } else if (this.path && locked) this.stopPath();

    const moving = Math.hypot(vx, vy) > 0.1;
    const wantRun = (k.SHIFT.isDown || this.touchRun || pathRun) && moving && !this.rides.riding;
    const running = wantRun && this.stamina > 0.02;
    this.stamina = Phaser.Math.Clamp(this.stamina + (running ? -0.26 : 0.2) * (dt / 1000), 0, 1);
    const speed = this.rides.riding ? this.rides.speed() : running ? RUN : WALK;
    const slow = this.combat.armed ? 0.85 : 1;
    if (pa.spr.body.enable && !this.rides.hired) {
      if (this.rides.inCar()) pa.spr.body.setVelocity(...this.rides.carVel(locked ? 0 : vx, locked ? 0 : vy, dt));
      else pa.spr.body.setVelocity(vx * speed * slow, vy * speed * slow);
    }
    if (!ui.cine && !ui.counter && !this.rides.hired) {
      if (this.rides.riding) this.rides.driveAnim(vx, vy);
      else pa.driveAnim(vx, vy, running);
    }
    pa.update();
    this.rides.update(time, dt);
    if (running && time - (this.lastDust || 0) > 70) { this.lastDust = time; this.dust(pa.x, pa.y); }
    if (moving && !this.rides.riding && time - (this.lastStep || 0) > (running ? 190 : 300)) { this.lastStep = time; sfx.step(); }
    this.ring.setPosition(pa.x, pa.y - 4).setDepth(pa.y - 5).setVisible(pa.spr.visible && !ui.counter && !this.rides.hired);
    this.playerLight.x = pa.x; this.playerLight.y = pa.y - 30;
    if (this.walkMark.visible) this.walkMark.setDepth(this.walkMark.y - 10);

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

    // nearest usable thing
    let near = null;
    if (!locked) {
      let best = RANGE;
      for (const it of this.usables()) {
        const d = Phaser.Math.Distance.Between(pa.x, pa.y, it.x, it.y);
        if (d < best) { best = d; near = it; }
      }
    }
    if (near !== this.near_) {
      this.near_ = near;
      bus.emit('hud:prompt', near ? near.prompt : null);
    }
    if (Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE)) this.tryInteract();
    if (Phaser.Input.Keyboard.JustDown(k.M) && !ui.open) bus.emit('ui:map');
    if (Phaser.Input.Keyboard.JustDown(k.B) && !locked) this.rides.toggle();
    if (Phaser.Input.Keyboard.JustDown(k.H) && !locked) this.rides.horn();
    if (Phaser.Input.Keyboard.JustDown(k.J)) this.combat.autoFire();
    if (Phaser.Input.Keyboard.JustDown(k.G)) this.combat.toggleGun();
    if (Phaser.Input.Keyboard.JustDown(k.R)) this.combat.reload();
    if (ui.counter && !ui.open) {
      if (Phaser.Input.Keyboard.JustDown(k.ESC)) this.shop.exitCounter();
      if (Phaser.Input.Keyboard.JustDown(k.N)) this.shop.sayNone();
      const ids = this.shop.menuIds();
      [k.ONE, k.TWO, k.THREE, k.FOUR, k.FIVE, k.SIX, k.SEVEN, k.EIGHT].forEach((key, i) => { if (Phaser.Input.Keyboard.JustDown(key) && ids[i]) this.shop.serve(ids[i]); });
    } else {
      if (Phaser.Input.Keyboard.JustDown(k.ESC) && !ui.open && !locked) bus.emit('ui:pause');
      if (Phaser.Input.Keyboard.JustDown(k.Q)) this.combat.switchGun();
      [k.ONE, k.TWO, k.THREE].forEach((key, i) => { if (Phaser.Input.Keyboard.JustDown(key) && state.guns[i]) this.combat.switchGun(state.guns[i]); });
    }

    // reaching places (goto steps)
    if (time - (this.lastAt || 0) > 400) { this.lastAt = time; if (currentStep()?.type === 'goto' && !locked) notify('at', { x: pa.x, y: pa.y }); }

    // bouncing objective marker
    const tgt = this.objectiveTarget();
    const showMark = tgt && !tgt.hidden && !ui.counter && currentStep()?.type !== 'chase';
    this.objMark.setVisible(!!showMark);
    if (showMark) this.objMark.setPosition(tgt.x, tgt.y - 40 + Math.sin(time / 170) * 7);

    this.ground.update();
    this.scenery.update();
    this.lighting.update(dt);
    this.traffic.update(time, dt);
    this.scenery?.tick(time, this.player);
    this.gps.update(time);
    this.pages.update(time);
    // remember the places you have been (taxi can take you back there)
    if (time - (this.lastVisit || 0) > 600) {
      this.lastVisit = time;
      for (const p of PLACES) if (!p.label && !state.visited.includes(p.id) && Math.hypot(p.x - this.pa.x, p.y - this.pa.y) < 280) state.visited.push(p.id);
    }
    this.life.update();
    this.shop.update(time);
    this.combat.update(time, dt);
    this.director.update(time, dt);
    this.ops.update(time, dt);
    // keep the custom cursor in fights (PC)
    const cur = this.combat.armed && !this.touch && !ui.open && !ui.cine ? 'none' : '';
    if (this.game.canvas.style.cursor !== cur) this.game.canvas.style.cursor = cur;
    void FENCE; void BUS_STOPS;
  }
}
