import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { NAMES } from '../data/bn.js';
import { LANE_EAST_Y, THIEF_ROUTE, NPC_SPOTS, INTERACT, SPAWN } from '../data/map.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx, music } from '../systems/audio.js';
import { wantsTouchUI } from '../systems/controls.js';
import { currentStep, completeStep, currentMission } from '../systems/missions.js';

const R = NAMES.raju;

// Runs mission steps that need more than a conversation: cutscenes and the chase.
export class Director {
  constructor(scene) {
    this.s = scene;
    this.cardPending = false;
    this.busy = false;
    listen(scene, 'mission:start', () => { this.cardPending = true; });
    listen(scene, 'card:done', () => { this.cardPending = false; this.kick(); });
    listen(scene, 'mission:step', () => this.kick());
    listen(scene, 'chase:retry', () => this.startChase(currentStep(), true));
  }

  // Called on load and whenever the step changes.
  kick() {
    if (this.cardPending || this.busy) return;
    const step = currentStep();
    if (!step) return;
    if (step.type === 'script') this.runScript(step.name);
    else if (step.type === 'chase') this.startChase(step);
  }

  async runScript(name) {
    this.busy = true;
    try { await SCRIPTS[name](this.s, this); } finally { this.busy = false; }
    saveGame();
    completeStep();
  }

  // ---------------------------------------------------------------- chase
  startChase(step, retry = false) {
    const s = this.s;
    if (!s.thief) {
      s.thief = new Actor(s, 900, 905, 'p_thief', { speed: 245 }); // resumed mid-chase: give a head start
      s.carryBox(s.thief);
    }
    if (retry) {
      s.thief.spr.setAngle(0).setVisible(true).setAlpha(1);
      s.thief.setPos(900, 905);
      s.pa.spr.body.reset(560, 905);
      s.carryBox(s.thief);
    }
    s.thief.stop();
    this.chase = { t: step.time * 1000, idx: 1, speed: 268, pause: 0, active: true, tired: 0 };
    music('chase');
    bus.emit('chase:start', step.time);
    s.thief.say('ধরতে পারবি না!', 1500);
  }

  update(time, dt) {
    const c = this.chase;
    if (!c || !c.active) return;
    const s = this.s;
    const th = s.thief;
    if (ui.open) return;
    c.t -= dt;
    bus.emit('chase:tick', Math.max(0, c.t));
    // move the thief along the route
    if (c.pause > 0) {
      c.pause -= dt;
      th.play('idle');
    } else {
      const [tx, ty] = THIEF_ROUTE[c.idx];
      const d = Phaser.Math.Distance.Between(th.x, th.y, tx, ty);
      const sp = c.speed * (1 - c.tired) * (dt / 1000);
      if (d <= sp) {
        th.setPos(tx, ty);
        c.idx++;
        if (c.idx >= THIEF_ROUTE.length) c.idx = 3;
        c.tired = Math.min(0.18, c.tired + 0.012);
        if (Math.random() < 0.22) {
          c.pause = 550;
          th.faceToward(s.pa.x, s.pa.y);
          th.say(Phaser.Utils.Array.GetRandom(['হাঁপায় গেছি...', 'এখনো পিছে?!', 'হা হা!']), 900);
        }
      } else {
        const a = Phaser.Math.Angle.Between(th.x, th.y, tx, ty);
        th.setPos(th.x + Math.cos(a) * sp, th.y + Math.sin(a) * sp);
        th.driveAnim(Math.cos(a), Math.sin(a), true);
        th.spr.anims.timeScale = 1.2;
      }
    }
    th.update();
    if (time - (c.lastPuff || 0) > 90) { c.lastPuff = time; s.dust(th.x, th.y); }
    // caught?
    if (Phaser.Math.Distance.Between(s.pa.x, s.pa.y, th.x, th.y) < 46) { this.caught(); return; }
    if (c.t <= 0) this.failed();
  }

  async caught() {
    const s = this.s;
    const th = s.thief;
    this.chase.active = false;
    sfx.tackle();
    music('town');
    bus.emit('chase:end', true);
    s.physics.world.pause();
    s.cameras.main.shake(260, 0.012);
    s.cameras.main.flash(120, 255, 255, 255);
    s.time.timeScale = 1;
    th.stop();
    s.tweens.add({ targets: th.spr, angle: -88, y: th.y + 8, duration: 220, ease: 'Back.Out' });
    s.dropBox(th.x + 26, th.y + 6);
    s.stars(th.x, th.y - 30);
    th.say('আহ্‌! ছাড়েন ছাড়েন!', 1800, { bg: 0xffcdd2 });
    s.popText(th.x, th.y - 120, 'ধরা পড়েছে!', '#ffeb3b', 40);
    await s.wait(300);
    s.physics.world.resume();
    await s.wait(900);
    completeStep();
  }

  failed() {
    const s = this.s;
    this.chase.active = false;
    music('town');
    sfx.fail();
    s.thief.spr.setVisible(false);
    bus.emit('chase:end', false);
    bus.emit('ui:fail', { title: 'চোর পালিয়ে গেল!', text: `${wantsTouchUI(s.game) ? '"দৌড়" বাটন চেপে রাখো।' : 'Shift চেপে দৌড়াও।'} দম (নীল দাগ) ফুরালে একটু হাঁটো, আবার দৌড়াও।` });
  }
}

// ---------------------------------------------------------------- cutscenes
export const SCRIPTS = {
  async arrival(s) {
    s.cine(true);
    s.pa.spr.setVisible(false);
    s.pa.spr.body.enable = false;
    s.pa.setPos(SPAWN.x - 10, SPAWN.y - 8);
    s.cameras.main.stopFollow();
    s.cameras.main.centerOn(460, 820);
    s.traffic.enabled = false;
    s.traffic.clearArea(-500, 1500, true);
    const bus2 = s.add.sprite(-260, LANE_EAST_Y + 20, 'bus', 'f0').setOrigin(0.5, 0.92).setDepth(LANE_EAST_Y + 20).play('bus_go');
    sfx.busHorn();
    await s.tweenP({ targets: bus2, x: SPAWN.x + 20, duration: 2600, ease: 'Cubic.Out' });
    bus2.anims.pause();
    await s.wait(500);
    sfx.pop(); // door
    s.pa.spr.setVisible(true);   // he steps off behind the bus...
    await s.wait(500);
    bus2.anims.resume();
    sfx.busHorn();
    s.tweens.add({ targets: bus2, x: 3700, duration: 4500, ease: 'Sine.In', onComplete: () => bus2.destroy() });
    await s.wait(1300);          // ...and is revealed as it pulls away
    s.dust(s.pa.x - 14, s.pa.y); s.dust(s.pa.x + 14, s.pa.y);
    s.cameras.main.zoomTo(1.25, 900, 'Sine.easeInOut');
    s.cameras.main.pan(s.pa.x + 60, s.pa.y - 40, 900, 'Sine.easeInOut');
    await s.wait(800);
    s.pa.face('down');
    await s.dialog([
      { who: R, face: 'raju', text: 'এই সেই শহর...' },
      { who: R, face: 'raju', text: 'কালো ছায়া... তোমরা এখানেই কোথাও আছো। আমি খুঁজে বের করবই।' },
      { who: R, face: 'raju', text: 'কিন্তু আগে একটা কাজ লাগবে। ঐ চায়ের দোকানে জিজ্ঞেস করি।' },
    ]);
    s.cameras.main.zoomTo(1, 600, 'Sine.easeInOut');
    s.traffic.enabled = true;
    s.pa.spr.body.enable = true;
    s.pa.spr.body.reset(s.pa.x, s.pa.y);
    s.camFollow();
    s.cine(false);
  },

  async snatch(s) {
    s.cine(true);
    s.pa.spr.body.setVelocity(0);
    s.pa.play('idle');
    s.uncle.say('চা হচ্ছে, একটু বসো...', 1600);
    await s.wait(1200);
    const th = new Actor(s, 160, 870, 'p_thief', { speed: 300 });
    s.thief = th;
    sfx.whoosh();
    await th.moveTo(NPC_SPOTS.cashbox.x, 884, 380, 'run');
    s.carryBox(th);
    sfx.alarm();
    s.cameras.main.shake(300, 0.006);
    s.uncle.say('চোর! চোর!! আমার ক্যাশবাক্স!!', 2600, { bg: 0xffcdd2 });
    th.say('হা হা হা!', 1200);
    await s.wait(700);
    th.moveTo(NPC_SPOTS.cashbox.x + 330, 905, 320, 'run'); // head start
    await s.wait(350);
    s.pa.faceToward(th.x, th.y);
    s.pa.say('এই! থাম!!', 1400, { bg: 0xfff59d });
    await s.wait(700);
    s.cine(false);
  },

  async arrest(s) {
    s.cine(true);
    const th = s.thief;
    const fromRight = th.x < 1600;
    const px = th.x + (fromRight ? 520 : -520);
    const cop = new Actor(s, px, th.y, 'p_police', { speed: 260 });
    s.extra.push(cop);
    sfx.whistle();
    cop.say('থামো! পুলিশ!', 1500, { bg: 0xbbdefb });
    s.pa.faceToward(th.x, th.y);
    await cop.moveTo(th.x + (fromRight ? 50 : -50), th.y, 300, 'run');
    cop.faceToward(th.x, th.y);
    await s.dialog([
      { who: 'পুলিশ', face: 'police', text: 'শাবাশ ভাই! এই চোর অনেক দিন ধরে বাজারে জ্বালাচ্ছিল।' },
      { who: 'চোর', face: 'thief', text: 'আর করব না স্যার, মাফ করেন!' },
      { who: 'পুলিশ', face: 'police', text: 'চল থানায়! আর ভাই, ক্যাশবাক্সটা মালিককে ফেরত দিয়ে দিও।' },
    ]);
    s.pickBox();
    s.tweens.add({ targets: th.spr, angle: 0, duration: 200 });
    th.say('...', 800);
    const away = [[2000, 960], [2400, 1100]];
    cop.walkPath(away, 110).then(() => cop.destroy());
    th.walkPath(away.map(([x, y]) => [x - 50, y]), 110).then(() => { th.destroy(); s.thief = null; });
    s.cine(false);
  },

  async extortion(s) {
    if (ui.counter) s.shop.exitCounter();
    s.cine(true);
    s.pa.spr.body.setVelocity(0);
    const goon = new Actor(s, 1480, 862, 'p_goon', { speed: 90 });
    s.extra.push(goon);
    s.cameras.main.stopFollow();
    s.cameras.main.pan(900, 820, 900, 'Sine.easeInOut');
    await goon.moveTo(900, 884, 95);
    goon.faceToward(s.pa.x, s.pa.y);
    goon.say('এই! এইটা কার দোকান?', 1800, { bg: 0xffcdd2 });
    s.pa.faceToward(goon.x, goon.y);
    await s.wait(1400);
    await s.dialog([
      { who: 'অচেনা লোক', face: 'goon', text: 'নতুন দোকান দিছস? ভালো ভালো...' },
      { who: 'অচেনা লোক', face: 'goon', text: 'এই এলাকায় ব্যবসা করতে হলে প্রতি সপ্তাহে চাঁদা দিতে হয়, বুঝছস?' },
      { who: R, face: 'raju', text: 'কিসের চাঁদা? আমি কাউকে টাকা দিব না।' },
      { who: 'অচেনা লোক', face: 'goon', text: 'হা হা হা... সাহস আছে দেখি। আবার আসব। তখন দেখব কত সাহস!' },
    ]);
    goon.moveTo(1550, 862, 100).then(() => goon.destroy());
    await s.wait(400);
    s.clueFlash(goon);
    await s.wait(1600);
    s.camFollow();
    s.cine(false);
  },
};

export { INTERACT };
