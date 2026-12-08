import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { NAMES, S } from '../data/text.js';
import { ME } from '../data/pair.js';
import { LANE_EAST_Y, THIEF_ROUTE, NPC_SPOTS, INTERACT, SPAWN, GODOWN_SPOTS, FENCE } from '../data/map.js';
import { GOONS } from '../data/cast.js';
import { tr } from '../i18n.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx, music } from '../systems/audio.js';
import { wantsTouchUI } from '../systems/controls.js';
import { currentStep, completeStep, currentMission } from '../systems/missions.js';
import { R as HDR } from '../art/hd.js';
import { fitV } from '../art/vscale.js';
import { OPS_SCRIPTS } from './Ops.js';

const R = ME;
const say = (who, face, bn, en) => ({ who, face, text: { bn, en } });
const GOON = NAMES.goon;
// where the disguised goons wander in the bazar
const BAZAR = { x0: 2260, x1: 3820, y0: 260, y1: 800 };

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
    else if (step.type === 'suspects') this.spawnSuspects(step);
    if (step.type !== 'suspects') this.clearSuspects();
    this.s.ops?.start(step);
  }

  // ---------------------------------------------------------------- mission 5: red-scarf men hiding in the bazar crowd
  spawnSuspects(step) {
    const s = this.s;
    const left = step.count - (state.mission.progress.n || 0);
    if (!this.suspects) this.suspects = [];
    while (this.suspects.filter((x) => !x.down).length < left) {
      const i = this.suspects.length % GOONS.length;
      const a = new Actor(s, Phaser.Math.Between(BAZAR.x0, BAZAR.x1), Phaser.Math.Between(BAZAR.y0, BAZAR.y1), `p_goon${i}`, { speed: 70 });
      a.keep = true;
      this.suspects.push(a);
      this.wander(a);
    }
  }
  async wander(a) {
    while (a.spr.active && !a.fighting) {
      const nx = Phaser.Math.Clamp(a.x + Phaser.Math.Between(-260, 260), BAZAR.x0, BAZAR.x1);
      const ny = Phaser.Math.Clamp(a.y + Phaser.Math.Between(-160, 160), BAZAR.y0, BAZAR.y1);
      if (this.s.nav.walkable(nx, ny)) await a.moveTo(nx, ny, 70);
      if (!a.spr.active || a.fighting) return;
      await this.s.wait(Phaser.Math.Between(800, 2600));
    }
  }
  clearSuspects() {
    if (!this.suspects) return;
    this.suspects.forEach((a) => a.spr.active && a.destroy());
    this.suspects = null;
  }
  closestSuspect() {
    if (!this.suspects) return null;
    let best = null; let bd = 1e9;
    for (const a of this.suspects) {
      if (a.down || !a.spr.active) continue;
      const d = Phaser.Math.Distance.Between(a.x, a.y, this.s.pa.x, this.s.pa.y);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  usables() {
    if (!this.suspects || this.s.combat.active) return [];
    return this.suspects.filter((a) => !a.down && a.spr.active).map((a) => ({
      id: 'suspect', x: a.x, y: a.y + 10, actor: a, prompt: S.prompts.suspect, use: () => this.confront(a),
    }));
  }
  async confront(a) {
    const s = this.s;
    if (!state.guns.length) return;
    a.fighting = true;
    a.stop();
    a.faceToward(s.pa.x, s.pa.y);
    s.pa.faceToward(a.x, a.y);
    s.clueFlash(a);
    await s.dialog([
      say(R, 'player', 'এই! তোমার গলায় লাল গামছা কেন?', 'Hey! Why the red scarf?'),
      say(GOON, 'goon', 'হা! ধরা পড়ে গেলাম? তাইলে তোরে শেষ করি!', 'Ha! You spotted me? Then you\'re finished!'),
    ]);
    // step back a little, then fight
    await a.moveTo(a.x + (a.x > s.pa.x ? 160 : -160), a.y, 220, 'run');
    s.combat.startFight({
      name: 'suspect', spots: [[a.x, a.y]],
      waves: [[{ actor: a, hp: 3 }]],
      onWin: () => { a.down = true; bus.emit('suspect:down'); },
      onFaint: () => { a.fighting = false; a.down = false; this.wander(a); },
    });
  }

  // mission 5: the godown fight starts when you step into the compound
  checkGodown() {
    const step = currentStep();
    if (!step || step.type !== 'fight' || this.s.combat.active || this.busy || ui.cine) return;
    const p = this.s.pa;
    if (p.x > FENCE.x - 140 && p.x < FENCE.x + FENCE.w && p.y > FENCE.y && p.y < FENCE.y + FENCE.h) this.godownFight();
  }
  async godownFight() {
    const s = this.s;
    this.busy = true;
    s.cine(true);
    const kalu = new Actor(s, 4300, 1640, 'p_kalu', { scale: 1.15, speed: 100 });
    kalu.keep = true;
    s.cameras.main.stopFollow();
    s.cameras.main.pan(4000, 1720, 900, 'Sine.easeInOut');
    await s.wait(1000);
    await s.dialog([
      say(NAMES.kalu, 'kalu', 'কে রে? সাহস তো কম না, কালুর গুদামে ঢুকছস!', 'Who\'s there? Brave enough to walk into Kalu\'s godown!'),
      say(R, 'player', 'তোমাদের চাঁদাবাজি আজ শেষ, কালু।', 'Your extortion ends today, Kalu.'),
      say(NAMES.kalu, 'kalu', 'হা হা! পোলাপান, ধর এরে!', 'Ha ha! Boys, get him!'),
    ]);
    kalu.spr.setVisible(false);
    s.tweens.add({ targets: kalu.spr, alpha: 0, duration: 300, onComplete: () => kalu.destroy() });
    s.camFollow();
    s.cine(false);
    this.busy = false;
    s.combat.startFight({
      name: 'godown', spots: GODOWN_SPOTS,
      waves: [
        [{ sheet: 'p_goon0', hp: 3, line: { bn: 'ধর ধর!', en: 'Get him!' } }, { sheet: 'p_goon1', hp: 3 }],
        [{ sheet: 'p_goon2', hp: 3 }, { sheet: 'p_goon3', hp: 3, line: { bn: 'আর পালাবি কই?', en: 'Nowhere to run!' } }],
        [{ sheet: 'p_kalu', hp: 8, boss: true, scale: 1.15, line: { bn: 'এবার আমি নিজে!', en: "Now it's my turn!" } }],
      ],
      onWin: () => bus.emit('fight:won', 'godown'),
    });
  }

  async runScript(name) {
    this.busy = true;
    try { await (SCRIPTS[name] || OPS_SCRIPTS[name])(this.s, this); } finally { this.busy = false; }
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
    s.thief.say(tr({ bn: 'ধরতে পারবি না!', en: 'Can\'t catch me!' }), 1500);
  }

  update(time, dt) {
    if (time - (this.lastGodown || 0) > 300) { this.lastGodown = time; this.checkGodown(); }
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
          th.say(tr(Phaser.Utils.Array.GetRandom([{ bn: 'হাঁপায় গেছি...', en: 'Out of breath...' }, { bn: 'এখনো পিছে?!', en: 'Still behind me?!' }, { bn: 'হা হা!', en: 'Ha ha!' }])), 900);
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
    th.say(tr({ bn: 'আহ্‌! ছাড়েন ছাড়েন!', en: 'Ow! Let me go!' }), 1800, { bg: 0xffcdd2 });
    s.popText(th.x, th.y - 120, tr({ bn: 'ধরা পড়েছে!', en: 'Caught!' }), '#ffeb3b', 40);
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
    bus.emit('ui:fail', { title: S.chaseFailTitle, text: wantsTouchUI(s.game) ? S.chaseFailTouch : S.chaseFailPc, retry: 'chase' });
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
    const bus2 = fitV(s.add.sprite(-260, LANE_EAST_Y + 20, 'bus', 'f0')).setOrigin(0.5, 0.92).setDepth(LANE_EAST_Y + 20).play('bus_go');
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
    s.cameras.main.zoomTo(1.25 * HDR, 900, 'Sine.easeInOut');
    s.cameras.main.pan(s.pa.x + 60, s.pa.y - 40, 900, 'Sine.easeInOut');
    await s.wait(800);
    s.pa.face('down');
    await s.dialog([
      say(R, 'player', 'এই সেই শহর...', 'So this is the city...'),
      say(R, 'player', 'কালো ছায়া... তোমরা এখানেই কোথাও আছো। আমি খুঁজে বের করবই।', 'Black Shadow... you\'re somewhere here. I will find you.'),
      say(R, 'player', 'কিন্তু আগে একটা কাজ লাগবে। ঐ চায়ের দোকানে জিজ্ঞেস করি।', 'But first I need work. Let me ask at that tea stall.'),
    ]);
    s.cameras.main.zoomTo(HDR, 600, 'Sine.easeInOut');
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
    s.uncle.say(tr({ bn: 'চা হচ্ছে, একটু বসো...', en: 'Tea\'s coming, sit a moment...' }), 1600);
    await s.wait(1200);
    const th = new Actor(s, 160, 870, 'p_thief', { speed: 300 });
    s.thief = th;
    sfx.whoosh();
    await th.moveTo(NPC_SPOTS.cashbox.x, 884, 380, 'run');
    s.carryBox(th);
    sfx.alarm();
    s.cameras.main.shake(300, 0.006);
    s.uncle.say(tr({ bn: 'চোর! চোর!! আমার ক্যাশবাক্স!!', en: 'Thief! Thief!! My cashbox!!' }), 2600, { bg: 0xffcdd2 });
    th.say(tr({ bn: 'হা হা হা!', en: 'Ha ha ha!' }), 1200);
    await s.wait(700);
    th.moveTo(NPC_SPOTS.cashbox.x + 330, 905, 320, 'run'); // head start
    await s.wait(350);
    s.pa.faceToward(th.x, th.y);
    s.pa.say(tr({ bn: 'এই! থাম!!', en: 'Hey! Stop!!' }), 1400, { bg: 0xfff59d });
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
    cop.say(tr({ bn: 'থামো! পুলিশ!', en: 'Stop! Police!' }), 1500, { bg: 0xbbdefb });
    s.pa.faceToward(th.x, th.y);
    await cop.moveTo(th.x + (fromRight ? 50 : -50), th.y, 300, 'run');
    cop.faceToward(th.x, th.y);
    await s.dialog([
      say(NAMES.police, 'police', 'শাবাশ {name}! এই চোর অনেক দিন ধরে বাজারে জ্বালাচ্ছিল।', 'Well done, {name}! This thief has bothered the bazar for ages.'),
      say(NAMES.thief, 'thief', 'আর করব না স্যার, মাফ করেন!', 'I won\'t do it again, sir, please!'),
      say(NAMES.police, 'police', 'চল থানায়! আর ক্যাশবাক্সটা মালিককে ফেরত দিয়ে দিও।', 'To the station! And give the cashbox back to its owner.'),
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
    goon.say(tr({ bn: 'এই! এইটা কার দোকান?', en: 'Hey! Whose shop is this?' }), 1800, { bg: 0xffcdd2 });
    s.pa.faceToward(goon.x, goon.y);
    await s.wait(1400);
    await s.dialog([
      say(GOON, 'goon', 'নতুন দোকান দিছস? ভালো ভালো...', 'New shop, eh? Nice, nice...'),
      say(GOON, 'goon', 'এই এলাকায় ব্যবসা করতে হলে প্রতি সপ্তাহে চাঁদা দিতে হয়, বুঝছস?', 'Do business here and you pay us every week, got it?'),
      say(R, 'player', 'কিসের চাঁদা? আমি কাউকে টাকা দিব না।', 'Pay you? I won\'t pay anyone.'),
      say(GOON, 'goon', 'হা হা হা... সাহস আছে দেখি। আবার আসব। তখন দেখব কত সাহস!', 'Ha ha... brave one. We\'ll be back. Then we\'ll see how brave!'),
    ]);
    goon.moveTo(1550, 862, 100).then(() => goon.destroy());
    await s.wait(400);
    s.clueFlash(goon);
    await s.wait(1600);
    s.camFollow();
    s.cine(false);
  },

  // mission 5 start: a goon bullies a bazar vendor
  async bazarTrouble(s) {
    if (ui.counter) s.shop.exitCounter();
    s.cine(true);
    const cam = s.cameras.main;
    cam.stopFollow();
    cam.pan(2640, 560, 1200, 'Sine.easeInOut');
    const goon = new Actor(s, 2400, 560, 'p_goon', { speed: 110 });
    s.extra.push(goon);
    await goon.moveTo(2610, 500, 110);
    goon.say(tr({ bn: 'চাঁদা দে! নাইলে দোকান বন্ধ!', en: 'Pay up! Or your stall is finished!' }), 2200, { bg: 0xffcdd2 });
    sfx.angry();
    await s.wait(1600);
    await s.dialog([
      say({ bn: 'সবজিওয়ালা', en: 'Veg seller' }, 'goon', 'ভাই, সারাদিনে বিক্রিই হয় নাই...', 'Brother, I haven\'t sold anything all day...'),
      say(GOON, 'goon', 'চুপ! কাল আবার আসব। আমাদের লোক সারা বাজারে আছে।', 'Shut up! I\'ll be back tomorrow. Our men are all over the bazar.'),
    ]);
    goon.moveTo(3900, 560, 140).then(() => goon.destroy());
    await s.wait(800);
    s.camFollow();
    await s.wait(500);
    await s.dialog([
      say(R, 'player', 'সারা বাজারে ওদের লোক... লাল গামছা খুঁজলেই পাব।', 'Their men all over the bazar... I just need to find the red scarves.'),
      say(R, 'player', 'পিস্তলটা আছে। এবার ওদের থামাতে হবে।', 'I have the pistol. Time to stop them.'),
    ]);
    s.cine(false);
    bus.emit('toast', { bn: 'টিপস: লাল গামছা পরা লোকের ওপর ক্লিক/ট্যাপ করো', en: 'Tip: click/tap the people wearing red scarves' });
  },

  // mission 5 end: Kalu is arrested and drops a note
  async kaluDown(s) {
    s.cine(true);
    await s.wait(400);
    await s.dialog([
      say(NAMES.kalu, 'kalu', '(মাটিতে পড়ে) আহ্‌... তুই কে রে? এত সাহস কই পাইলি?', '(on the ground) Ugh... who are you? Where did you get such courage?'),
      say(R, 'player', 'আমি {name}। কালো ছায়ার বস কে? বল!', 'I\'m {name}. Who is Black Shadow\'s boss? Tell me!'),
      say(NAMES.kalu, 'kalu', 'হা... আমি তো শুধু ছোট মাছ। বস তোরে ছাড়বে না...', 'Ha... I\'m just a small fish. The boss won\'t let you go...'),
    ]);
    const note = s.add.image(s.pa.x + 30, s.pa.y - 10, 'icon_coin').setTint(0xfff8e1).setScale(0.7).setDepth(9000);
    s.tweens.add({ targets: note, y: note.y - 20, yoyo: true, repeat: 2, duration: 300 });
    sfx.pop();
    await s.wait(900);
    note.destroy();
    await s.dialog([
      say(R, 'player', 'কালুর পকেট থেকে একটা চিরকুট পড়ল...', 'A note fell out of Kalu\'s pocket...'),
      say({ bn: 'চিরকুট', en: 'Note' }, 'kalu', '"শুক্রবার রাত ১০টা। আলো গ্রুপ অফিস, ৪ তলা। বস নিজে আসবেন।"', '"Friday, 10 pm. Alo Group Office, 4th floor. The boss comes himself."'),
      say(R, 'player', 'অফিস...? শহরের মাঝখানের ওই বড় অফিস! কালো ছায়ার আসল ঘাঁটি ওখানেই?', 'The office...? That big office in the middle of town! Is that Black Shadow\'s real base?'),
    ]);
    if (!state.clues.includes('office')) state.clues.push('office');
    bus.emit('clue', { bn: 'আলো গ্রুপ অফিস', en: 'Alo Group Office' });
    s.cine(false);
  },
};

export { INTERACT };
