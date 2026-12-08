import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { NAMES } from '../data/text.js';
import { ME } from '../data/pair.js';
import { tr, num } from '../i18n.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx, music } from '../systems/audio.js';
import { addMoney } from '../systems/economy.js';
import { currentStep, completeStep } from '../systems/missions.js';
import { routeOnRoads } from './Roads.js';
import { fitV } from '../art/vscale.js';
import { R as HDR } from '../art/hd.js';

const say = (who, face, bn, en) => ({ who, face, text: { bn, en } });
const P = (bn, en) => ({ bn, en });

// Places used by missions 6–10 (resolved to the nearest walkable spot when used)
export const SPOTS = {
  ratan: { x: 6060, y: 1620 },        // Uncle Ratan, by the clock tower
  cans: { x: 6420, y: 1600 },         // tin cans on the far side of the tower square
  canShoot: { x: 6420, y: 1660 },
  helper: { x: 2060, y: 905 },        // Karim's helper at the aratt
  jeep: { x: 3940, y: 975 },          // the borrowed jeep, parked by the garage
  truckyard: { x: 8980, y: 3960 },
  docks: { x: 8850, y: 2020 },
  boat: { x: 5420, y: 2930 },         // the broken boat in the fishermen's village
  kiln: { x: 9000, y: 6100 },
  park: { x: 2300, y: 1650 },
  tower: { x: 5930, y: 900 },
  mitu: { x: 8180, y: 1690 },        // journalist Mitu apa, at the hotel cafe
  thana: { x: 2390, y: 1480 },
  bank: { x: 5030, y: 960 },
  stadium: { x: 4980, y: 5150 },
  bazar: { x: 2900, y: 600 },
};

// ------------------------------------------------------------------ the fights of missions 7, 9, 10
const G = (i) => `p_goon${i % 4}`;
export const BATTLES = {
  bazar: {
    at: [2900, 600], spots: [[2250, 300], [3800, 300], [2250, 800], [3800, 800], [2900, 260], [3000, 820]],
    covers: [[2700, 640], [3060, 620], [2860, 860]],
    keepers: [[2645, 500, 'p_cit2'], [2905, 500, 'p_cit9'], [2785, 790, 'p_cit13']],
    loseText: P('জামালের লোকেরা একজন দোকানিকে মেরে ফেলে দিয়েছে... আবার চেষ্টা করো! দোকানিদের কাছের শত্রুকে আগে মারো।', 'Jamal\'s men knocked a shopkeeper down... Try again! Hit the ones attacking the shopkeepers first.'),
    waves: [
      [{ sheet: G(0), hp: 3, raid: true, line: P('দোকান ভাঙ!', 'Smash the stalls!') }, { sheet: G(1), hp: 3 }, { sheet: G(2), hp: 2, raid: true }],
      [{ sheet: G(3), hp: 2, type: 'runner', line: P('ধর ওরে!', 'Get him!') }, { sheet: G(0), hp: 3, raid: true }, { sheet: G(1), hp: 2, type: 'runner' }],
      [{ sheet: G(2), hp: 3, type: 'shield', line: P('ঢালের পেছনে আয়!', 'Behind the shield!') }, { sheet: G(3), hp: 3, raid: true }, { sheet: G(0), hp: 3, raid: true }],
    ],
  },
  docks: {
    at: [8850, 2020], spots: [[8600, 1960], [9150, 1980], [8700, 2080], [9050, 2080], [8880, 1900], [9250, 2050]],
    covers: [[8760, 2060], [8960, 1990], [9080, 2090], [8650, 2000]],
    waves: [
      [{ sheet: G(0), hp: 3 }, { sheet: G(1), hp: 2, type: 'runner' }, { sheet: G(2), hp: 3 }],
      [{ sheet: G(3), hp: 3, type: 'shield' }, { sheet: G(0), hp: 2, type: 'runner' }, { sheet: G(1), hp: 3 }],
      [{ sheet: 'p_kalu', hp: 7, boss: true, scale: 1.1, line: P('ট্রাকের মাল কেউ ছুঁবে না!', 'Nobody touches the cargo!') }, { sheet: G(2), hp: 3 }],
    ],
    waveToast: { 2: P('গ্যাংয়ের সর্দার আসছে!', 'The gang boss is coming!') },
  },
  thana: {
    at: [2390, 1480], spots: [[2050, 1560], [2750, 1560], [2150, 1750], [2650, 1700], [2390, 1800], [2850, 1480]],
    covers: [[2250, 1560], [2530, 1580], [2390, 1650]],
    keepers: [[2360, 1460, 'p_kalu'], [2470, 1470, 'p_police']],
    loseText: P('ওরা কালুকে চুপ করিয়ে দিয়েছে... আবার চেষ্টা করো! কালুর কাছে যে আসে, তাকে আগে মারো।', 'They silenced Kalu... Try again! Hit whoever goes for Kalu first.'),
    waves: [
      [{ sheet: G(0), hp: 3, raid: true, line: P('কালুরে চুপ করা!', 'Shut Kalu up!') }, { sheet: G(1), hp: 3 }, { sheet: G(2), hp: 2, type: 'runner' }],
      [{ sheet: G(3), hp: 3, type: 'shield' }, { sheet: G(0), hp: 3, raid: true }, { sheet: G(1), hp: 2, type: 'runner' }],
      [{ sheet: G(2), hp: 3, raid: true }, { sheet: G(3), hp: 3, type: 'shield' }, { sheet: G(0), hp: 3, raid: true }, { sheet: G(1), hp: 2, type: 'runner' }],
    ],
    waveToast: { 2: P('শেষ দল — সবাই কালুর দিকে যাচ্ছে!', 'Last group — they\'re all going for Kalu!') },
  },
  stadium: {
    at: [4980, 5150], spots: [[4650, 5150], [5300, 5150], [4700, 5350], [5250, 5350], [4980, 5420], [5450, 5250]],
    covers: [[4850, 5250], [5110, 5240], [4980, 5350], [4700, 5250], [5260, 5260]],
    waves: [
      [{ sheet: 'p_guard', hp: 3 }, { sheet: 'p_guard', hp: 3, type: 'shield' }, { sheet: G(0), hp: 2, type: 'runner' }],
      [{ sheet: 'p_guard', hp: 3, type: 'shield' }, { sheet: 'p_guard', hp: 3, type: 'shield' }, { sheet: G(1), hp: 2, type: 'runner' }, { sheet: G(2), hp: 2, type: 'runner' }],
      [{
        sheet: 'p_bagha', hp: 20, boss: true, scale: 1.35, line: P('চৌধুরী সাহেবের গায়ে হাত দিবি? আগে বাঘারে পার হ!', 'Touch Mr Chowdhury? Get past Bagha first!'),
        rage: { at: 0.45, line: P('এইবার খেলা শেষ!!', 'Game over now!!'), summon: [{ sheet: 'p_guard', hp: 3, type: 'shield' }, { sheet: G(3), hp: 2, type: 'runner' }, { sheet: G(0), hp: 2, type: 'runner' }] },
      }],
    ],
    waveToast: { 1: P('দেহরক্ষীরা ঢাল নিয়ে আসছে!', 'Bodyguards with shields!'), 2: P('বাঘা — চৌধুরীর সবচেয়ে বড় দেহরক্ষী!', 'Bagha — Chowdhury\'s biggest bodyguard!') },
  },
  kiln: {
    at: [9000, 6100], spots: [[8700, 6050], [9300, 6050], [8800, 6250], [9250, 6280], [9000, 5950], [8600, 6200]],
    covers: [[8880, 6150], [9120, 6130], [9000, 6260], [8750, 6100], [9250, 6200]],
    waves: [
      [{ sheet: G(0), hp: 3 }, { sheet: G(1), hp: 3 }, { sheet: G(2), hp: 2, type: 'runner' }],
      [{ sheet: G(3), hp: 3, type: 'shield' }, { sheet: G(0), hp: 3, type: 'shield' }, { sheet: G(1), hp: 2, type: 'runner' }, { sheet: G(2), hp: 2, type: 'runner' }],
      [{
        sheet: 'p_jamal', hp: 16, boss: true, scale: 1.3, line: P('এত দূর আসছস? এখানেই তোর শেষ!', 'You came this far? This is where you end!'),
        rage: { at: 0.5, line: P('আমারে রাগাইছস! সবাই আয়!!', 'Now you\'ve made me angry! Everyone, come!!'), summon: [{ sheet: G(3), hp: 2, type: 'runner' }, { sheet: G(0), hp: 3, type: 'shield' }] },
      }],
    ],
    waveToast: { 1: P('ঢালওয়ালারা আসছে — দোনলা দিয়ে ঢাল ভাঙো!', 'Shield men — break the shields with the double-barrel!'), 2: P('লম্বু জামাল নিজে নামছে!', 'Tall Jamal himself!') },
  },
};

// ------------------------------------------------------------------ mission 6: guards in the park at night
const SNEAKS = {
  park: {
    start: [1770, 1520], goal: [2700, 1800],
    hides: [[2000, 1600], [2160, 1760], [2390, 1640], [2480, 1880], [2600, 1700]],
    guards: [
      [[2100, 1500], [2560, 1500]],
      [[2300, 1660], [2300, 1920]],
      [[2470, 1760], [2760, 1640], [2700, 1940]],
    ],
  },
  // mission 12: photograph the gun crates at the docks at night
  docks: {
    start: [8460, 2000], goal: [9260, 2000],
    hides: [[8600, 2060], [8820, 1990], [9030, 2020], [9180, 2090], [8720, 1900]],
    snaps: [[8700, 1960], [8950, 2080], [9120, 1940]],
    guards: [
      [[8650, 1910], [8650, 2110]],
      [[8850, 2100], [9060, 2100]],
      [[9000, 1900], [9200, 1900], [9200, 2050]],
    ],
  },
};
const SNEAK = SNEAKS.park;

// ------------------------------------------------------------------ mission 8: the clock tower riddle
// mission 11: hot tea for the glass tower (three people, each says something they shouldn't)
export const DELIVERY = {
  tower: [
    { x: 5850, y: 850, sheet: 'p_guard', who: 'guard', lines: [
      ['guard', 'চা আসছে? বাঁচাইলা! সারারাত পাহারা দিলাম। কালকে জামাল ভাই ধরা খাওয়ার পর থেকে সাহেব আমাদের ঘুমাইতে দেয় না।', 'Tea? Lifesaver! Guarded all night. Since Jamal bhai got caught, the boss won\'t let us sleep.'],
    ] },
    { x: 6170, y: 850, sheet: 'p_driver', who: 'driver', lines: [
      ['driver', '(কালো গাড়ির পাশে) চা দাও, চা দাও। সাহেব নামলেই আবার ছুটতে হবে — শুক্রবারে হিসাবের খাতা নিয়া নাদিম স্যার আসে।', '(by the black car) Tea, tea. When the boss comes down I\'ll have to run again — Nadim sir brings the account book on Fridays.'],
    ] },
    { x: 5700, y: 850, sheet: 'p_nadim', who: 'nadim', lines: [
      ['nadim', '(ফোনে) জি স্যার... চৌধুরী সাহেব, জামালের কাছে কিছু ছিল না, ভয় পাবেন না... (চা নিয়ে) ধন্যবাদ, খোকা।', '(on the phone) Yes sir... Mr Chowdhury, Jamal had nothing on him, don\'t worry... (takes the tea) Thank you, boy.'],
      ['@me', '(মনে মনে) চৌধুরী সাহেব! বড় সাহেবের নাম তাহলে চৌধুরী...', '(thinking) Mr Chowdhury! So the Big Boss\'s name is Chowdhury...'],
    ] },
  ],
};
// mission 14: the accountant runs with the ledger in a CNG
const CHASE = { from: [5030, 960], to: [7560, 5260], speed: 330 };

export const CLUES = [
  { x: 5600, y: 4460, name: P('রেলস্টেশন', 'Railway station'), riddle: P('ঘণ্টার কাঁটা: "যেখানে লোহার সাপ থামে, আর বাঁশি বাজে।"', 'The hour hand: "Where the iron snake stops and the whistle blows."'), note: P('১ম চিরকুট: "প্রথম সংখ্যা ৩। এবার যাও যেখানে নদীর ওপর দিয়ে পুরানো পথ গেছে।"', 'Note 1: "The first number is 3. Now go where the old road crosses the river."') },
  { x: 1500, y: 2130, name: P('পুরানো ব্রিজ', 'Old bridge'), riddle: P('মিনিটের কাঁটা: "যেখানে নদীর ওপর দিয়ে পুরানো পথ গেছে।"', 'The minute hand: "Where the old road crosses the river."'), note: P('২য় চিরকুট: "দ্বিতীয় সংখ্যা ৭। শেষটা পানি তোলার পুরানো জায়গায়।"', 'Note 2: "The second number is 7. The last one is where water was drawn long ago."') },
  { x: 4250, y: 2870, name: P('পুরানো কুয়া', 'Old well'), riddle: P('সেকেন্ডের কাঁটা: "যেখানে পানি তোলা হতো অনেক আগে।"', 'The second hand: "Where water was drawn long ago."'), note: P('৩য় চিরকুট: "শেষ সংখ্যা ৯। ৩-৭-৯ — রতনকে বলো।"', 'Note 3: "The last number is 9. 3-7-9 — tell Ratan."') },
];

// move a vehicle sprite along a lane path, showing side/front/back views (no rotation)
function moveAlong(t, spr, base, speed, dt) {
  let step = speed * dt / 1000;
  while (step > 0 && t.i < t.path.length) {
    const [tx, ty] = t.path[t.i];
    const dd = Math.hypot(tx - spr.x, ty - spr.y);
    if (dd <= step) { spr.setPosition(tx, ty); step -= dd; t.i++; } else {
      const dx = tx - spr.x; const dy = ty - spr.y;
      spr.setPosition(spr.x + dx / dd * step, spr.y + dy / dd * step);
      const key = Math.abs(dx) >= Math.abs(dy) ? base : dy > 0 ? `${base}_front` : `${base}_back`;
      if (spr.texture.key !== key) spr.setTexture(key, 'f0').play(`${key}_go`);
      spr.setFlipX(key === base && dx < 0);
      step = 0;
    }
  }
  spr.setDepth(spr.y);
}

export class Ops {
  constructor(scene) {
    this.s = scene;
    this.npcs = {};
    this.sneak = null;
    this.tail = null;
    this.clueAt = 0;
    listen(scene, 'ops:retry', () => this.start(currentStep(), true));
    this.placeNpcs();
  }

  free(x, y) {
    const nav = this.s.nav;
    if (nav.walkable(x, y)) return [x, y];
    const f = nav.nearestFree(...nav.cellOf(x, y), 8);
    return f ? [f[0] * 32 + 16, f[1] * 32 + 16] : [x, y];
  }

  // people who stay in the world from a mission on
  placeNpcs() {
    const s = this.s;
    const idx = state.mission.index;
    // Karim is kidnapped during mission 9
    if (idx === 8 && state.mission.step >= 1 && state.mission.step < 6) s.karim?.spr?.setVisible(false);
    // the overturned broken boat in the fishermen's village (mission 10)
    if (idx === 9 && state.mission.step === 0 && !this.brokenBoat) {
      this.brokenBoat = s.add.image(SPOTS.boat.x + 30, SPOTS.boat.y + 40, 'boat').setOrigin(0.5, 0.75).setDepth(SPOTS.boat.y + 40).setFlipY(true).setAngle(-6).setTint(0xb8a690);
    }
    if (idx >= 11 && !this.npcs.mitu) {
      const [x, y] = this.free(SPOTS.mitu.x, SPOTS.mitu.y);
      this.npcs.mitu = new Actor(s, x, y, 'p_mitu', { speed: 70 });
      this.npcs.mitu.face('down');
      // after mission 15 she is kidnapped
      if (idx >= 15) this.npcs.mitu.spr.setVisible(false);
    }
    if (idx >= 7 && !this.npcs.ratan) {
      const [x, y] = this.free(SPOTS.ratan.x, SPOTS.ratan.y);
      this.npcs.ratan = new Actor(s, x, y, 'p_ratan', { speed: 70 });
      this.npcs.ratan.face('down');
    }
  }

  // ---------------------------------------------------------------- start the current step
  start(step, retry = false) {
    if (!step) return;
    this.placeNpcs();
    if (step.type === 'sneak') this.startSneak(retry, step);
    else if (step.type === 'deliver') this.startDeliver(step, retry);
    else if (step.type === 'pursue') this.startPursue(retry);
    else if (step.type === 'defend' || step.type === 'battle') this.armBattle(step);
    else if (step.type === 'clue') { this.clueAt = this.s.time.now; }
    else if (step.type === 'tail') this.startTail(retry);
  }

  // what the objective star points at
  target() {
    const st = currentStep();
    if (!st) return null;
    if (st.type === 'sneak') {
      const k = this.sneak;
      const lay = SNEAKS[st.name || 'park'];
      const snap = k?.snaps?.find((q) => !q.done);
      if (snap) return { x: snap.x, y: snap.y };
      return { x: lay.goal[0], y: lay.goal[1] };
    }
    if (st.type === 'deliver') { const d = this.del?.people.find((q) => !q.done); return d ? { x: d.a.x, y: d.a.y } : null; }
    if (st.type === 'pursue') return this.chase?.cng ? { x: this.chase.cng.x, y: this.chase.cng.y, hidden: true } : { x: SPOTS.bank.x, y: SPOTS.bank.y };
    if (st.type === 'clue') {
      const c = CLUES[state.mission.progress.n || 0];
      if (!c) return null;
      const near = Math.hypot(this.s.pa.x - c.x, this.s.pa.y - c.y) < 600;
      // the riddle is the puzzle: the star only shows when you are close, or after a while (a hint)
      return { x: c.x, y: c.y, hidden: !near && this.s.time.now - this.clueAt < 60000 };
    }
    if (st.type === 'tail') return this.tail?.truck ? { x: this.tail.truck.x, y: this.tail.truck.y, hidden: true } : { x: SPOTS.jeep.x, y: SPOTS.jeep.y };
    if (st.type === 'search') return { x: SPOTS.boat.x, y: SPOTS.boat.y };
    if (st.type === 'defend' || st.type === 'battle') { const b = BATTLES[st.name]; return { x: b.at[0], y: b.at[1] }; }
    if (st.type === 'targets' && st.target === 'cans') return SPOTS.canShoot;
    if (SPOTS[st.target]) return SPOTS[st.target];
    return null;
  }

  // ---------------------------------------------------------------- things you can click
  usables() {
    const s = this.s;
    const out = [];
    const st = currentStep();
    const r = this.npcs.ratan;
    if (r?.spr.active) out.push({ id: 'ratan', x: r.x, y: r.y + 10, actor: r, prompt: P('রতন চাচার সাথে কথা বলো', 'Talk to Uncle Ratan'), use: () => { if (!s.trySteps('ratan')) s.dialog([say(NAMES.ratan, 'ratan', 'তোমার বাবা ভালো মানুষ ছিল, বাবা। সাবধানে থেকো।', 'Your father was a good man, son. Stay safe.')]); } });
    const mt = this.npcs.mitu;
    if (mt?.spr.active && mt.spr.visible) out.push({ id: 'mitu', x: mt.x, y: mt.y + 10, actor: mt, prompt: P('মিতু আপার সাথে কথা বলো', 'Talk to Mitu apa'), use: () => { if (!s.trySteps('mitu')) s.dialog([say(NAMES.mitu, 'mitu', 'সত্যটা একদিন সবাই জানবে, {name}। সাবধানে থেকো।', 'One day everyone will know the truth, {name}. Be careful.')]); } });
    if (st?.type === 'sneak' && this.sneak?.snaps) {
      for (const q of this.sneak.snaps) if (!q.done && Math.hypot(s.pa.x - q.x, s.pa.y - q.y) < 130) out.push({ id: 'snap', x: q.x, y: q.y, prompt: P('ছবি তোলো 📸', 'Take a photo 📸'), use: () => this.snapPhoto(q) });
    }
    if (st?.type === 'deliver' && this.del) {
      for (const q of this.del.people) if (!q.done && Math.hypot(s.pa.x - q.a.x, s.pa.y - q.a.y) < 140) out.push({ id: 'deliver', x: q.a.x, y: q.a.y + 10, actor: q.a, prompt: P('চা দাও ☕', 'Give tea ☕'), use: () => this.giveTea(q) });
    }
    if (st?.type === 'clue') {
      const c = CLUES[state.mission.progress.n || 0];
      if (c && Math.hypot(s.pa.x - c.x, s.pa.y - c.y) < 260) out.push({ id: 'clue', x: c.x, y: c.y, prompt: P('এখানে খুঁজে দেখো', 'Search here'), use: () => this.findClue(c) });
    }
    if (st?.type === 'search' && Math.hypot(s.pa.x - SPOTS.boat.x, s.pa.y - SPOTS.boat.y) < 300) {
      out.push({ id: 'boat', x: SPOTS.boat.x, y: SPOTS.boat.y, prompt: P('ভাঙা নৌকার নিচে দেখো', 'Look under the broken boat'), use: () => this.searchBoat(st) });
    }
    if (st?.type === 'targets' && st.target === 'cans' && Math.hypot(s.pa.x - SPOTS.canShoot.x, s.pa.y - SPOTS.canShoot.y) < 260 && !s.combat.active) {
      out.push({ id: 'cans', x: SPOTS.canShoot.x, y: SPOTS.canShoot.y, prompt: P('নিশানা অনুশীলন শুরু করো', 'Start target practice'), use: () => this.startCans() });
    }
    return out;
  }

  // ---------------------------------------------------------------- per frame
  update(time, dt) {
    for (const a of Object.values(this.npcs)) a.update?.();
    if (this.sneak) this.updateSneak(time, dt);
    if (this.tail) this.updateTail(time, dt);
    if (this.del) this.updateDeliver(time, dt);
    if (this.chase) this.updatePursue(time, dt);
    const st = currentStep();
    // battles start when you walk in
    if (st && (st.type === 'defend' || st.type === 'battle') && !this.s.combat.active && !ui.cine && !this.busy) {
      const b = BATTLES[st.name];
      if (Math.hypot(this.s.pa.x - b.at[0], this.s.pa.y - b.at[1]) < (st.r || 420)) this.runBattle(st);
    }
    // the clue spot glitters a little when you are near
    if (st?.type === 'clue' && time > (this.glint || 0)) {
      this.glint = time + 500;
      const c = CLUES[state.mission.progress.n || 0];
      if (c && Math.hypot(this.s.pa.x - c.x, this.s.pa.y - c.y) < 420) this.s.popText(c.x + Phaser.Math.Between(-20, 20), c.y - 30, '✦', '#fff59d', 22);
    }
  }

  // ================================================================ SNEAK (mission 6)
  startSneak(retry, step = currentStep()) {
    const s = this.s;
    this.endSneak();
    state.clock = 22 * 60;
    const SNEAK = SNEAKS[step?.name || 'park'];
    this.lay = SNEAK;
    const [sx, sy] = this.free(...SNEAK.start);
    s.teleport(sx, sy);
    const hides = SNEAK.hides.map(([x, y], i) => {
      const [hx, hy] = this.free(x, y);
      const img = s.add.image(hx, hy, i % 2 ? 'cratestack' : 'drum').setOrigin(0.5, 0.92).setDepth(hy).setScale(i % 2 ? 0.8 : 1.4);
      return { x: hx, y: hy, img };
    });
    const guards = SNEAK.guards.map((path, i) => {
      const pts = path.map(([x, y]) => this.free(x, y));
      const g = new Actor(s, pts[0][0], pts[0][1], 'p_guard', { speed: 70 });
      g.path = pts; g.i = 1; g.dir = 0; g.look = 0; g.pause = 0;
      g.light = { x: g.x, y: g.y, r: 150 };
      s.lighting.extra.push(g.light);
      return g;
    });
    const cone = s.add.graphics().setDepth(8600).setBlendMode(Phaser.BlendModes.ADD);
    // things to photograph (mission 12): crates with the black-shadow stamp
    const snaps = SNEAK.snaps ? SNEAK.snaps.map(([x, y]) => {
      const [qx, qy] = this.free(x, y);
      const img = s.add.image(qx, qy, 'cratestack').setOrigin(0.5, 0.92).setDepth(qy).setScale(0.9).setTint(0x8d8d8d);
      const mark = s.add.text(qx, qy - 60, '☠', { fontSize: '30px', color: '#000' }).setOrigin(0.5).setDepth(qy + 1).setResolution(HDR);
      return { x: qx, y: qy, img, mark, done: false };
    }) : null;
    this.sneak = { hides, guards, cone, seen: 0, caught: false, snaps };
    music('chase');
    if (!retry) bus.emit('toast', P('ছায়ায় থাকো! টর্চের আলোয় পড়লে ধরা খাবে। বাক্স/ড্রামের পাশে দাঁড়ালে লুকিয়ে থাকবে।', 'Stay in the shadows! The torchlight catches you. Stand next to a crate/drum to hide.'));
  }

  endSneak() {
    const k = this.sneak;
    if (!k) return;
    k.hides.forEach((h) => h.img.destroy());
    k.guards.forEach((g) => { this.s.lighting.extra = this.s.lighting.extra.filter((l) => l !== g.light); g.destroy(); });
    k.cone.destroy();
    k.snaps?.forEach((q) => { q.img.destroy(); q.mark.destroy(); });
    this.s.pa.spr.setAlpha(1);
    this.sneak = null;
  }

  updateSneak(time, dt) {
    const s = this.s; const k = this.sneak; const pa = s.pa;
    if (ui.cine || ui.open) return;
    // guards walk their beats, stop at the ends and look around with their torches
    for (const g of k.guards) {
      if (g.pause > 0) {
        g.pause -= dt;
        g.dir += Math.sin(time / 400) * 0.03;
        g.play('idle');
      } else {
        const [tx, ty] = g.path[g.i];
        const d = Math.hypot(tx - g.x, ty - g.y);
        const step = 70 * dt / 1000;
        if (d <= step) { g.setPos(tx, ty); g.i = (g.i + 1) % g.path.length; g.pause = 1400; }
        else {
          const a = Math.atan2(ty - g.y, tx - g.x);
          g.dir = a;
          const nx = g.x + Math.cos(a) * step; const ny = g.y + Math.sin(a) * step;
          g.setPos(nx, ny);
          g.driveAnim(Math.cos(a), Math.sin(a), false);
        }
      }
      g.update();
    }
    // hidden = standing still beside a crate or drum
    const still = Math.hypot(pa.spr.body.velocity.x, pa.spr.body.velocity.y) < 20;
    const hidden = still && k.hides.some((h) => Math.hypot(h.x - pa.x, h.y - pa.y) < 75);
    pa.spr.setAlpha(hidden ? 0.5 : 1);
    // torch cones
    const RANGE = 290; const HALF = 0.42;
    k.cone.clear();
    let spotted = null;
    for (const g of k.guards) {
      const ox = g.x; const oy = g.y - 40;
      g.light.x = g.x + Math.cos(g.dir) * 150; g.light.y = g.y + Math.sin(g.dir) * 120; g.light.ly = g.light.y;
      k.cone.fillStyle(0xfff59d, 0.16).beginPath().moveTo(ox, oy);
      for (let t = -HALF; t <= HALF + 0.001; t += HALF / 6) k.cone.lineTo(ox + Math.cos(g.dir + t) * RANGE, oy + 40 + Math.sin(g.dir + t) * RANGE * 0.8);
      k.cone.closePath().fillPath();
      const dx = pa.x - g.x; const dy = pa.y - g.y;
      const dist = Math.hypot(dx, dy);
      const da = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - g.dir));
      if (!hidden && dist < RANGE && da < HALF + 0.08 && s.nav.clear(g.x, g.y, pa.x, pa.y)) spotted = g;
      if (!hidden && dist < 70) spotted = g; // bumped into him
    }
    k.seen = Phaser.Math.Clamp(k.seen + (spotted ? dt / 650 : -dt / 1200), 0, 1);
    if (k.seen > 0.05) {
      const g = spotted || k.guards[0];
      if (!k.qm || time - k.qm > 500) { k.qm = time; s.popText(pa.x, pa.y - 120, k.seen > 0.6 ? '!!' : '?', k.seen > 0.6 ? '#ff5252' : '#ffeb3b', 34); }
      if (spotted && !spotted.said) { spotted.said = true; spotted.say(tr(P('কে? কে ওখানে?', 'Who? Who\'s there?')), 1400, { bg: 0xfff59d }); s.time.delayedCall(2500, () => { spotted.said = false; }); }
      if (k.seen >= 1 && !k.caught) this.caughtSneaking(g);
    }
    // made it to the meeting
    const goal = this.lay.goal;
    const allSnapped = !k.snaps || k.snaps.every((q) => q.done);
    if (!allSnapped && Math.hypot(pa.x - goal[0], pa.y - goal[1]) < 70 && time > (k.needT || 0)) { k.needT = time + 3000; bus.emit('toast', P('আগে সব ছবি তোলো!', 'Take all the photos first!')); }
    if (allSnapped && Math.hypot(pa.x - goal[0], pa.y - goal[1]) < 70 && !k.caught) {
      k.caught = true;
      music('town');
      this.endSneak();
      completeStep();
    }
  }

  async caughtSneaking(g) {
    const s = this.s;
    this.sneak.caught = true;
    sfx.whistle?.();
    g.faceToward(s.pa.x, s.pa.y);
    g.say(tr(P('এই! ধর ধর! চোর!', 'Hey! Get him! Intruder!')), 1600, { bg: 0xffcdd2 });
    s.cameras.main.shake(200, 0.006);
    await s.wait(900);
    this.endSneak();
    music('town');
    bus.emit('ui:fail', { title: P('ধরা পড়ে গেছো!', 'You were spotted!'), text: P('পাহারাদার দেখে ফেলেছে। টর্চের আলো থেকে দূরে থাকো, পাহারাদার পেছন ফিরলে এগোও, আর বাক্স/ড্রামের পাশে দাঁড়িয়ে লুকাও।', 'A guard saw you. Keep out of the torchlight, move when a guard turns away, and hide by standing next to a crate or drum.'), retry: 'ops' });
  }

  // ================================================================ BATTLES (missions 7, 9, 10)
  armBattle(step) {
    const b = BATTLES[step.name];
    if (step.type === 'defend') this.spawnKeepers(b);
  }

  spawnKeepers(b) {
    if (this.keepers?.some((k) => k.spr.active)) return;
    this.keepers = b.keepers.map(([x, y, sheet]) => {
      const [fx, fy] = this.free(x, y);
      const a = new Actor(this.s, fx, fy, sheet, { speed: 60 });
      a.face('down');
      a.php = 10; a.pmax = 10;
      return a;
    });
  }

  async runBattle(step) {
    const s = this.s;
    const b = BATTLES[step.name];
    this.busy = true;
    if (s.rides.riding) s.rides.dismount();
    if (step.type === 'defend') {
      this.spawnKeepers(b);
      this.keepers.forEach((k) => { k.php = k.pmax; k.spr.setAngle(0); });
    }
    const spots = b.spots.map(([x, y]) => this.free(x, y));
    const covers = b.covers.map(([x, y]) => this.free(x, y)).filter(([x, y]) => Math.hypot(x - s.pa.x, y - s.pa.y) > 110);
    s.combat.startFight({
      name: step.name, spots, covers, waves: b.waves, waveToast: b.waveToast,
      protect: step.type === 'defend' ? this.keepers : null, loseText: b.loseText,
      onWin: () => {
        this.busy = false;
        if (this.keepers) { const ks = this.keepers; this.keepers = null; s.time.delayedCall(8000, () => ks.forEach((k) => k.spr.active && k.destroy())); this.thankers = ks; }
        completeStep();
      },
      onFail: () => { this.busy = false; },
    });
    if (step.type === 'defend') bus.emit('toast', P('দোকানিদের বাঁচাও! সবুজ দাগ = তাদের জান।', 'Protect the shopkeepers! Green bars = their health.'));
  }

  // ================================================================ CLUES (mission 8)
  async findClue(c) {
    const s = this.s;
    const p = state.mission.progress;
    s.cine(true);
    sfx.pop();
    s.popText(c.x, c.y - 60, '📜', '#ffffff', 40);
    await s.dialog([say(ME, 'player', c.note.bn, c.note.en)]);
    s.cine(false);
    p.n = (p.n || 0) + 1;
    this.clueAt = s.time.now;
    saveGame();
    if (p.n >= CLUES.length) completeStep();
    else bus.emit('mission:update');
  }

  // ================================================================ MOVING CANS (mission 8)
  startCans() {
    const s = this.s;
    s.combat.startPractice({ at: { x: SPOTS.cans.x, y: SPOTS.cans.y }, moving: true, count: 6 });
  }

  // ================================================================ TAIL THE TRUCK (mission 9)
  startTail(retry) {
    const s = this.s;
    this.endTail();
    if (retry) {
      // back at the yard, in the jeep
      const [x, y] = this.free(SPOTS.truckyard.x - 500, SPOTS.truckyard.y + 40);
      if (!s.rides.parked.jeep) s.rides.give('jeep', x, y);
      if (!s.rides.riding) { s.rides.placeParked('jeep', x, y); s.teleport(x + 60, y + 50); }
    }
    // the gang truck's road: west along the highway, north past the hospital, then east to the docks
    const path = [[SPOTS.truckyard.x, SPOTS.truckyard.y], ...(routeOnRoads(SPOTS.truckyard.x, SPOTS.truckyard.y, SPOTS.docks.x, SPOTS.docks.y + 100) || [[SPOTS.docks.x, SPOTS.docks.y]])];
    const truck = fitV(s.add.sprite(path[0][0], path[0][1], 'truck', 'f0')).setOrigin(0.5, 0.92).play('truck_go');
    s.traffic.enabled = false;
    s.traffic.cars.forEach((c) => s.traffic.remove(c, true));
    this.tail = { truck, path, i: 1, far: 0, close: 0, started: false, speed: 250, t0: s.time.now, label: s.add.text(0, 0, '', { fontFamily: '"Hind Siliguri", sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffffff', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(9500).setResolution(HDR) };
    bus.emit('toast', P('জিপে ওঠো (B) আর ট্রাকের পিছু নাও! বেশি কাছে গেলে ওরা টের পাবে, বেশি দূরে গেলে হারিয়ে যাবে।', 'Get in the jeep (B) and follow the truck! Too close and they notice; too far and you lose it.'));
  }

  endTail() {
    if (!this.tail) return;
    this.tail.truck?.destroy();
    this.tail.label.destroy();
    this.tail = null;
    this.s.traffic.enabled = true;
  }

  updateTail(time, dt) {
    const s = this.s; const t = this.tail; const pa = s.pa;
    if (ui.cine || ui.open) return;
    const d = Math.hypot(t.truck.x - pa.x, t.truck.y - pa.y);
    // the truck waits for you to be driving nearby before it pulls out
    if (!t.started) {
      t.label.setText(tr(s.rides.inCar() ? P('ট্রাক ছাড়ছে...', 'The truck is leaving...') : P('জিপে ওঠো!', 'Get in the jeep!'))).setPosition(pa.x, pa.y - 170);
      if (s.rides.inCar() && d < 1100) { t.started = true; sfx.honk(); t.truck.anims.play('truck_go'); }
      return;
    }
    // drive along the lane
    let step = t.speed * dt / 1000;
    while (step > 0 && t.i < t.path.length) {
      const [tx, ty] = t.path[t.i];
      const dd = Math.hypot(tx - t.truck.x, ty - t.truck.y);
      if (dd <= step) { t.truck.setPosition(tx, ty); step -= dd; t.i++; } else {
        t.truck.setPosition(t.truck.x + (tx - t.truck.x) / dd * step, t.truck.y + (ty - t.truck.y) / dd * step);
        const dx = tx - t.truck.x; const dy = ty - t.truck.y;
        const key = Math.abs(dx) >= Math.abs(dy) ? 'truck' : dy > 0 ? 'truck_front' : 'truck_back';
        if (t.truck.texture.key !== key) t.truck.setTexture(key, 'f0').play(`${key}_go`);
        t.truck.setFlipX(key === 'truck' && dx < 0);
        step = 0;
      }
    }
    t.truck.setDepth(t.truck.y);
    // distance rules
    const TOO_CLOSE = 230; const TOO_FAR = 1000;
    let msg; let col;
    if (d < TOO_CLOSE) { t.close += dt; t.far = 0; msg = P('খুব কাছে! পিছিয়ে যাও!', 'Too close! Fall back!'); col = '#ff5252'; }
    else if (d > TOO_FAR) { t.far += dt; t.close = Math.max(0, t.close - dt); msg = P('ট্রাক হারিয়ে যাচ্ছে! জলদি!', 'Losing the truck! Hurry!'); col = '#ffb300'; }
    else { t.close = Math.max(0, t.close - dt); t.far = 0; msg = P('ঠিক আছে — পিছু নাও', 'Good — keep following'); col = '#a5d6a7'; }
    t.label.setText(`🚚 ${tr(msg)}`).setColor(col).setPosition(pa.x, pa.y - 190);
    if (t.close > 2500) this.tailFailed(P('ট্রাকের লোকেরা টের পেয়ে গেছে! বেশি কাছে যেও না।', 'The men in the truck noticed you! Don\'t get so close.'));
    else if (t.far > 5000) this.tailFailed(P('ট্রাকটা হারিয়ে গেছে...', 'You lost the truck...'));
    else if (t.i >= t.path.length) {
      // the truck stops at the docks and stays there until Karim is free
      this.dockTruck = t.truck; t.truck = null;
      this.dockTruck.anims.stop();
      this.endTail();
      bus.emit('toast', P('ট্রাক ডকে থেমেছে! জিপ থেকে নামো (B) আর ডকে ঢোকো।', 'The truck stopped at the docks! Get out (B) and go in.'));
      completeStep();
    }
  }

  tailFailed(text) {
    this.endTail();
    sfx.fail?.();
    bus.emit('ui:fail', { title: P('পিছু নেওয়া হলো না!', 'The tail failed!'), text, retry: 'ops' });
  }

  // ================================================================ SEARCH THE BOAT (mission 10)
  async searchBoat(st) {
    const s = this.s;
    if (!state.diary?.includes(st.need)) {
      await s.dialog([say(ME, 'player', 'একটা উল্টানো ভাঙা নৌকা... কিন্তু কী খুঁজব? বাবার ডায়েরির ৮ নম্বর পাতা নিশ্চয়ই আশেপাশেই কোথাও পড়ে আছে।', 'An overturned broken boat... but what am I looking for? Page 8 of Father’s diary must be lying somewhere close by.')]);
      return;
    }
    s.cine(true);
    sfx.pop();
    s.cameras.main.shake(150, 0.004);
    await s.wait(500);
    await s.dialog([
      say(ME, 'player', '(নৌকা উল্টে) একটা লম্বা পোঁটলা... তেলকাপড়ে মোড়ানো।', '(tips the boat) A long bundle... wrapped in oilcloth.'),
      say(ME, 'player', 'দাদার দোনলা বন্দুক! কিন্তু মরিচা ধরে গেছে... ট্রিগার নড়ে না।', 'Grandpa\'s double-barrel! But it\'s rusted... the trigger won\'t move.'),
      say(ME, 'player', 'হাসান মিস্ত্রি সব সারাতে পারে। গ্যারেজে নিয়ে যাই।', 'Hasan the mechanic can fix anything. I\'ll take it to the garage.'),
    ]);
    s.cine(false);
    this.brokenBoat?.setFlipY(false).setAngle(4);
    completeStep();
  }

  // ================================================================ PHOTOS (mission 12)
  snapPhoto(q) {
    const s = this.s;
    if (this.sneak.seen > 0.3) { bus.emit('toast', P('এখন না — পাহারাদার দেখছে!', 'Not now — a guard is looking!')); return; }
    q.done = true;
    sfx.pop();
    const flash = s.add.rectangle(q.x, q.y - 40, 260, 200, 0xffffff, 0.9).setDepth(9000).setBlendMode(Phaser.BlendModes.ADD);
    s.tweens.add({ targets: flash, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
    // the flash makes a little noise: the guards get a bit suspicious
    this.sneak.seen = Math.min(0.5, this.sneak.seen + 0.25);
    const n = this.sneak.snaps.filter((x) => x.done).length;
    s.popText(q.x, q.y - 110, `📸 ${num(n)}/${num(this.sneak.snaps.length)}`, '#ffffff', 30);
    state.mission.progress.n = n;
    bus.emit('mission:update');
    if (n === this.sneak.snaps.length) bus.emit('toast', P('সব ছবি তোলা হয়েছে! এবার ডকের শেষ মাথা দিয়ে বেরিয়ে যাও।', 'All photos taken! Now slip out at the far end of the docks.'));
  }

  // ================================================================ DELIVER TEA (mission 11)
  startDeliver(step, retry) {
    const s = this.s;
    this.endDeliver();
    const people = DELIVERY[step.name].map((d) => {
      const [x, y] = this.free(d.x, d.y);
      const a = new Actor(s, x, y, d.sheet, { speed: 60 });
      a.face('down');
      return { a, d, done: false };
    });
    // the boss's black car by the tower
    const [cx, cy] = this.free(6260, 860);
    const car = fitV(s.add.image(cx, cy, 'car', 'f0').setOrigin(0.5, 0.92).setDepth(cy).setTint(0x3a3a3a));
    state.mission.progress.n = 0;
    this.del = { people, car, left: (step.time || 80) * 1000, label: s.add.text(0, 0, '', { fontFamily: '"Hind Siliguri", sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffe082', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(9500).setResolution(HDR) };
    if (retry) { const [x, y] = this.free(SPOTS.tower.x - 450, SPOTS.tower.y + 60); s.teleport(x, y); }
    bus.emit('toast', P('চা ঠান্ডা হওয়ার আগে তিনজনকে চা দাও! ☕', 'Give tea to all three before it gets cold! ☕'));
  }

  endDeliver() {
    const d = this.del;
    if (!d) return;
    d.people.forEach((q) => q.a.destroy());
    d.car.destroy();
    d.label.destroy();
    this.del = null;
  }

  updateDeliver(time, dt) {
    const d = this.del; const pa = this.s.pa;
    d.people.forEach((q) => q.a.update?.());
    if (ui.cine || ui.open) { d.label.setVisible(false); return; }
    d.left -= dt;
    const sec = Math.max(0, Math.ceil(d.left / 1000));
    d.label.setVisible(true).setText(tr(P(`☕ চা গরম আছে: ${num(sec)} সেকেন্ড`, `☕ Tea still hot: ${sec}s`))).setColor(sec < 15 ? '#ff8a80' : '#ffe082').setPosition(pa.x, pa.y - 150);
    if (d.left <= 0) {
      this.endDeliver();
      sfx.fail?.();
      bus.emit('ui:fail', { title: P('চা ঠান্ডা হয়ে গেছে!', 'The tea went cold!'), text: P('ঠান্ডা চা কেউ নেয় না — সন্দেহও করবে। জলদি তিনজনের কাছে যাও।', 'Nobody takes cold tea — and they\'ll get suspicious. Hurry to all three.'), retry: 'ops' });
    }
  }

  async giveTea(q) {
    const s = this.s;
    q.done = true;
    sfx.cash();
    q.a.faceToward(s.pa.x, s.pa.y);
    s.popText(q.a.x, q.a.y - 120, '☕', '#ffffff', 34);
    await s.dialog(q.d.lines.map(([face, bn, en]) => face === '@me' ? say(ME, 'player', bn, en) : say(NAMES[q.d.who], face, bn, en)));
    if (!this.del) return;
    const n = this.del.people.filter((x) => x.done).length;
    state.mission.progress.n = n;
    bus.emit('mission:update');
    if (n === this.del.people.length) { this.endDeliver(); completeStep(); }
  }

  // ================================================================ CHASE THE CNG (mission 14)
  startPursue(retry) {
    const s = this.s;
    this.endPursue();
    if (retry || !s.rides.parked.jeep && s.rides.riding !== 'jeep') {
      const [x, y] = this.free(SPOTS.bank.x - 380, SPOTS.bank.y + 40);
      if (s.rides.riding) s.rides.dismount();
      s.rides.give('jeep', x, y);
      s.teleport(x + 70, y + 50);
    }
    const path = [CHASE.from, ...(routeOnRoads(...CHASE.from, ...CHASE.to) || [CHASE.to])];
    const cng = fitV(s.add.sprite(path[0][0], path[0][1], 'cng', 'f0')).setOrigin(0.5, 0.92).play('cng_go');
    this.chase = { cng, path, i: 1, near: 0, far: 0, started: false, label: s.add.text(0, 0, '', { fontFamily: '"Hind Siliguri", sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffffff', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(9500).setResolution(HDR) };
    s.traffic.enabled = false;
    s.traffic.cars.forEach((c) => s.traffic.remove(c, true));
    bus.emit('toast', P('জিপে ওঠো (B)! নাদিমের সিএনজির একদম পাশে গিয়ে থামাও।', 'Get in the jeep (B)! Pull right up next to Nadim\'s CNG to stop it.'));
  }

  endPursue() {
    if (!this.chase) return;
    this.chase.cng?.destroy();
    this.chase.label.destroy();
    this.chase = null;
    this.s.traffic.enabled = true;
  }

  updatePursue(time, dt) {
    const s = this.s; const c = this.chase; const pa = s.pa;
    if (ui.cine || ui.open) return;
    const d = Math.hypot(c.cng.x - pa.x, c.cng.y - pa.y);
    if (!c.started) {
      c.label.setText(tr(s.rides.inCar() ? P('নাদিম পালাচ্ছে!', 'Nadim is running!') : P('জিপে ওঠো! (B)', 'Get in the jeep! (B)'))).setPosition(pa.x, pa.y - 170);
      if (s.rides.inCar()) { c.started = true; sfx.honk(); }
      return;
    }
    moveAlong(c, c.cng, 'cng', CHASE.speed, dt);
    let msg; let col = '#ffffff';
    if (d < 170 && s.rides.inCar()) { c.near += dt; c.far = 0; msg = P('পাশে চলে এসেছো — ধরে রাখো!', 'Right beside him — hold it!'); col = '#a5d6a7'; }
    else if (d > 1400) { c.far += dt; c.near = 0; msg = P('সিএনজি দূরে চলে যাচ্ছে!', 'The CNG is getting away!'); col = '#ffb300'; }
    else { c.near = Math.max(0, c.near - dt); c.far = 0; msg = P('আরো কাছে যাও!', 'Get closer!'); }
    c.label.setText(`🛺 ${tr(msg)}`).setColor(col).setPosition(pa.x, pa.y - 190);
    if (c.near > 1400) {
      const at = [c.cng.x, c.cng.y];
      c.cng.anims.stop();
      s.cameras.main.shake(200, 0.008);
      sfx.tackle?.();
      this.stopAt = at;
      this.endPursue();
      completeStep();
    } else if (c.far > 4000 || c.i >= c.path.length) {
      this.endPursue();
      sfx.fail?.();
      bus.emit('ui:fail', { title: P('নাদিম পালিয়ে গেছে!', 'Nadim got away!'), text: P('সিএনজির পাশে গিয়ে একটু সময় ধরে রাখতে হবে। জিপ জোরে চলে — রাস্তা ধরে কাছে যাও।', 'You have to stay right beside the CNG for a moment. The jeep is fast — keep to the road and close in.'), retry: 'ops' });
    }
  }

  destroy() { this.endSneak(); this.endTail(); this.endDeliver(); this.endPursue(); }
}

// ------------------------------------------------------------------ cutscenes for missions 6–10
const U = NAMES.uncle; const K = NAMES.karim; const J = NAMES.jamal;
export const OPS_SCRIPTS = {
  // M6: night falls; you go to the park behind the Alo Group office
  async officeNight(s) {
    s.cine(true);
    s.cameras.main.fadeOut(600);
    await s.wait(700);
    state.clock = 21 * 60 + 50;
    bus.emit('clock', state.clock);
    s.teleport(1770, 1520);
    s.cameras.main.fadeIn(700);
    await s.wait(700);
    await s.dialog([
      say(ME, 'player', 'রাত ১০টা বাজতে চলল। অফিসের পেছনের পার্কে আলো জ্বলছে...', 'Almost 10 pm. There\'s light in the park behind the office...'),
      say(ME, 'player', 'পাহারাদার আছে। টর্চের আলোয় পড়া যাবে না। মিটিংটা পার্কের শেষ মাথায়।', 'Guards. I can\'t get caught in the torchlight. The meeting is at the far end of the park.'),
    ]);
    s.cine(false);
  },

  // M6: you hear Jamal's meeting
  async meeting(s) {
    s.cine(true);
    const cam = s.cameras.main;
    const jx = 2860; const jy = 1770;
    const j = new Actor(s, jx, jy, 'p_jamal', { scale: 1.3 });
    const g1 = new Actor(s, jx - 70, jy + 40, 'p_goon1');
    const g2 = new Actor(s, jx + 70, jy + 30, 'p_goon2');
    s.extra.push(j, g1, g2);
    j.face('down'); g1.faceToward(jx, jy); g2.faceToward(jx, jy);
    cam.stopFollow();
    cam.pan(jx - 80, jy - 60, 900, 'Sine.easeInOut');
    await s.wait(1000);
    await s.dialog([
      say(J, 'jamal', 'কালু ধরা খাইছে! কোন পোলা নাকি একা গুদামে ঢুকছিল...', 'Kalu got caught! Some kid walked into the godown alone...'),
      say(NAMES.goon, 'goon', 'বস, এখন কী করব?', 'Boss, what now?'),
      say(J, 'jamal', 'কাল সকালে বাজারে যা। যে দোকান চাঁদা দেয় না, ভেঙে ফেল। সবাই যেন ভয় পায়।', 'Go to the bazar in the morning. Smash every stall that doesn\'t pay. Everyone must be afraid.'),
      say(J, 'jamal', 'আর বৃহস্পতিবার রাতে ট্রাক ইয়ার্ড থেকে মাল ডকে যাবে। বড় সাহেবের হুকুম।', 'And Thursday night the cargo goes from the truck yard to the docks. Big Boss\'s orders.'),
      say(NAMES.goon, 'goon', 'বড় সাহেব... উনি কে বস? কেউ তো কোনোদিন দেখে নাই।', 'The Big Boss... who is he, boss? Nobody\'s ever seen him.'),
      say(J, 'jamal', 'চুপ! ওই নাম মুখে আনবি না। যে বেশি জানে, তার অবস্থা হয় ওই হিসাবরক্ষকের মতো...', 'Quiet! Never say that name. Those who know too much end up like that accountant...'),
      say(ME, 'player', '(ফিসফিস) হিসাবরক্ষক...? বাবা ইটভাটায় হিসাব রাখত! এরাই...', '(whisper) The accountant...? Father kept the accounts at a brick kiln! It was them...'),
    ]);
    sfx.crow?.();
    j.say(tr(P('কে ওখানে?!', 'Who\'s there?!')), 1400, { bg: 0xffcdd2 });
    await s.wait(900);
    s.cameras.main.fadeOut(500);
    await s.wait(600);
    [j, g1, g2].forEach((a) => a.destroy());
    s.teleport(565, 940);
    state.clock = 7 * 60;
    state.day = (state.day || 1) + 1;
    bus.emit('clock', state.clock);
    s.camFollow();
    s.cameras.main.fadeIn(600);
    await s.wait(600);
    await s.dialog([
      say(ME, 'player', '(সারা রাত দৌড়ে চাচার দোকানে) চাচা! আজ ওরা বাজারে হামলা করবে!', '(after running all night) Uncle! They\'re going to attack the bazar today!'),
      say(U, 'uncle', 'কী বলো! তাহলে দেরি কোরো না {name}, বাজারে যাও!', 'What! Then don\'t wait, {name}, get to the bazar!'),
    ]);
    if (!state.clues.includes('bigboss')) state.clues.push('bigboss');
    bus.emit('clue', P('বড় সাহেব — কেউ তাকে দেখেনি', 'The Big Boss — nobody has seen him'));
    s.cine(false);
  },

  // M7 end: the shopkeepers thank you and talk about the clock tower
  async bazarThanks(s) {
    s.cine(true);
    await s.wait(300);
    await s.dialog([
      say(NAMES.shopkeeper, 'player', 'তুমি না থাকলে আজ আমাদের সব শেষ হয়ে যেত! এই নাও, আমরা সবাই মিলে দিলাম।', 'Without you we\'d have lost everything today! Here — from all of us.'),
      say(NAMES.shopkeeper, 'player', 'তুমি কি ইটভাটার হিসাবরক্ষকের ছেলে? তোমার বাবার এক বন্ধু ছিল — রতন। ঘড়ির টাওয়ারে ঘড়ি সারায়।', 'Are you the kiln accountant\'s son? Your father had a friend — Ratan. He repairs the clock tower.'),
      say(ME, 'player', 'রতন চাচা... বাবার ডায়েরিতে ঘড়ির টাওয়ারের কথা ছিল!', 'Uncle Ratan... Father\'s diary talked about the clock tower!'),
    ]);
    addMoney(1200);
    sfx.cash();
    s.cine(false);
  },

  // M9 start: Karim is gone
  async karimTaken(s) {
    s.cine(true);
    const cam = s.cameras.main;
    cam.stopFollow();
    cam.pan(1960, 860, 900, 'Sine.easeInOut');
    await s.wait(1000);
    s.karim?.spr?.setVisible(false);
    await s.dialog([
      say({ bn: 'আড়তের কর্মচারী', en: 'Aratt helper' }, 'player', '{name} ভাই! সর্বনাশ! করিম ভাইরে জামালের লোকেরা তুলে নিয়ে গেছে!', '{name}! Disaster! Jamal\'s men took Karim bhai!'),
      say({ bn: 'আড়তের কর্মচারী', en: 'Aratt helper' }, 'player', 'বাজারে তুমি ওদের হারাইছ, তাই প্রতিশোধ নিতেছে... ওরা বলল রাতে ট্রাক ইয়ার্ড থেকে ট্রাক ছাড়বে।', 'You beat them at the bazar, so they\'re taking revenge... They said a truck leaves the truck yard tonight.'),
      say(ME, 'player', 'বৃহস্পতিবারের ট্রাক! মিটিংয়ে শুনছিলাম। ট্রাকের পিছু নিলেই করিম ভাইকে পাব।', 'The Thursday truck! I heard about it at the meeting. Follow the truck and I\'ll find Karim bhai.'),
      say(ME, 'player', 'কিন্তু ট্রাকের সাথে পাল্লা দিতে গাড়ি লাগবে। হাসান মিস্ত্রির কাছে যাই।', 'But I need wheels to keep up with a truck. Let me go to Hasan the mechanic.'),
    ]);
    s.camFollow();
    s.cine(false);
  },

  // M9: the mechanic lends you his jeep
  async lendJeep(s) {
    const [x, y] = s.ops.free(SPOTS.jeep.x, SPOTS.jeep.y);
    s.rides.give('jeep', x, y);
    s.gps?.set(SPOTS.truckyard.x - 400, SPOTS.truckyard.y, 'truckyard');
    bus.emit('vehicles');
    bus.emit('toast', P('জিপ গ্যারেজের সামনে! ওঠো (B) আর ট্রাক ইয়ার্ডে চলো।', 'The jeep is outside the garage! Get in (B) and drive to the truck yard.'));
  },

  // M9 end: Karim is free
  async karimFree(s) {
    s.cine(true);
    const [x, y] = s.ops.free(SPOTS.docks.x + 80, SPOTS.docks.y);
    const k = new Actor(s, x, y, 'p_karim');
    s.extra.push(k);
    s.cameras.main.pan(x, y - 40, 700);
    await s.wait(800);
    await s.dialog([
      say(K, 'karim', '{name}! আল্লাহ তোমারে পাঠাইছে! ওরা আমারে নৌকায় তুলে কোথায় নিয়ে যাইত কে জানে...', '{name}! God sent you! Who knows where they\'d have taken me on that boat...'),
      say(K, 'karim', 'ট্রাকে ইট না, অস্ত্রের বাক্স! প্রতিটায় কালো ছায়ার ছাপ। সব যায় জামালের ইটভাটা থেকে।', 'No bricks in that truck — boxes of guns! Each with the black shadow stamp. It all comes from Jamal\'s brick kiln.'),
      say(ME, 'player', 'বাবার ডায়েরিতেও ঠিক এই কথা লেখা ছিল... ইটভাটাই ওদের আসল ঘাঁটি।', 'Father\'s diary said exactly this... the kiln is their real base.'),
      say(K, 'karim', 'জামালের অনেক লোক, ঢাল-টাল নিয়া থাকে। খালি পিস্তলে হবে না বাবা।', 'Jamal has lots of men, with shields and all. A pistol alone won\'t do, son.'),
    ]);
    s.karim?.spr?.setVisible(true);
    k.destroy();
    s.ops.dockTruck?.destroy(); s.ops.dockTruck = null;
    // the jeep goes back to the garage
    if (s.rides.riding === 'jeep') s.rides.dismount();
    s.rides.parked.jeep?.destroy(); delete s.rides.parked.jeep; delete state.vehicles.jeep;
    bus.emit('vehicles');
    s.camFollow();
    s.cine(false);
  },

  // M10 end: Jamal falls, and the photo
  async cliffhanger(s) {
    s.cine(true);
    const [x, y] = s.ops.free(s.pa.x - 150, s.pa.y);
    const j = new Actor(s, x, y, 'p_jamal', { scale: 1.3 });
    s.extra.push(j);
    j.spr.setAngle(-80);
    s.stars(x, y - 30);
    s.cameras.main.stopFollow();
    s.cameras.main.pan(x, y - 60, 800);
    await s.wait(900);
    await s.dialog([
      say(J, 'jamal', '(মাটিতে পড়ে) হা... হা... তুই সেই হিসাবরক্ষকের পোলা, না? চোখ দুইটা একদম বাপের মতো।', '(on the ground) Ha... ha... You\'re that accountant\'s boy, aren\'t you? Same eyes as your father.'),
      say(ME, 'player', 'সেই রাতে কে এসেছিল? কে আমার বাবা-মাকে...? বল!', 'Who came that night? Who took my parents...? Tell me!'),
      say(J, 'jamal', 'আমি তো শুধু হুকুম মানি... বড় সাহেব। তুই তারে কোনোদিন ছুঁইতেও পারবি না।', 'I just follow orders... the Big Boss. You\'ll never even touch him.'),
    ]);
    const photo = s.add.image(x + 40, y - 20, 'diarypage').setDepth(9000).setScale(0.8);
    s.tweens.add({ targets: photo, y: y - 50, yoyo: true, duration: 400 });
    sfx.pop();
    await s.wait(900);
    photo.destroy();
    s.cine(false);
    bus.emit('ui:photo');
    await new Promise((r) => bus.once('ui:photo:done', r));
    s.cine(true);
    await s.dialog([
      say(ME, 'player', 'কব্জিতে কালো ছায়ার উল্কি... আর ছবির পেছনে লেখা: "সে শহরের সবচেয়ে বড় অফিসে বসে…"', 'A black-shadow tattoo on his wrist... and on the back: "He sits in the biggest office in the city…"'),
      say(ME, 'player', 'শহরের সবচেয়ে বড় অফিস... নতুন শহরের সেই কাঁচের টাওয়ার!', 'The biggest office in the city... that glass tower in the New Town!'),
      say(ME, 'player', 'বড় সাহেব, আমি আসছি।', 'Big Boss, I\'m coming.'),
    ]);
    if (!state.clues.includes('tower')) state.clues.push('tower');
    bus.emit('clue', P('বড় সাহেব — শহরের সবচেয়ে বড় অফিসে', 'The Big Boss — in the biggest office in the city'));
    j.destroy();
    s.camFollow();
    s.cine(false);
  },

  // ================================================================ missions 11–15
  // M11: the boss comes down to his black car
  async blackCar(s) {
    s.cine(true);
    const [cx, cy] = s.ops.free(6260, 860);
    const car = fitV(s.add.image(cx, cy, 'car', 'f0').setOrigin(0.5, 0.92).setDepth(cy).setTint(0x3a3a3a));
    const [bx, by] = s.ops.free(5960, 850);
    const boss = new Actor(s, bx, by, 'p_chowdhury', { scale: 1.1, speed: 90 });
    const [gx, gy] = s.ops.free(5900, 870);
    const guard = new Actor(s, gx, gy, 'p_bagha', { scale: 1.25, speed: 90 });
    s.extra.push(boss, guard);
    s.cameras.main.stopFollow();
    s.cameras.main.pan(6100, 820, 900, 'Sine.easeInOut');
    await s.wait(900);
    await s.dialog([
      say(NAMES.driver, 'driver', 'সাহেব আসছেন! সবাই সরো, সরো!', 'The boss is coming! Everyone, move!'),
    ]);
    boss.moveTo(cx - 80, cy - 4, 90); guard.moveTo(cx - 150, cy + 10, 90);
    await s.wait(1700);
    boss.faceToward(s.pa.x, s.pa.y);
    await s.dialog([
      say(NAMES.chowdhury, 'chowdhury', '(চায়ের ছেলেটার দিকে তাকিয়ে) এই ছেলে, তোমাকে কোথায় যেন দেখেছি...', '(looking at the tea boy) You, boy — I\'ve seen you somewhere...'),
      say(NAMES.bagha, 'bagha', 'সাহেব, দেরি হয়ে যাচ্ছে।', 'Sir, we\'re getting late.'),
      say(ME, 'player', '(মনে মনে) ওর কব্জিতে... কালো ছায়ার উল্কি! ছবির সেই লোক!', '(thinking) On his wrist... the black-shadow tattoo! The man in the photo!'),
    ]);
    s.cameras.main.shake(200, 0.004);
    await Promise.all([boss.moveTo(cx, cy, 120), guard.moveTo(cx + 40, cy, 120)]);
    boss.destroy(); guard.destroy();
    sfx.honk();
    s.tweens.add({ targets: car, x: cx + 1400, duration: 2600, ease: 'Sine.In', onComplete: () => car.destroy() });
    await s.wait(1200);
    await s.dialog([
      say(ME, 'player', 'চৌধুরী সাহেব — নিউ এরা টাওয়ারের মালিক। শহরের সবচেয়ে বড় অফিস। ঠিক যেমন ছবির পেছনে লেখা ছিল।', 'Mr Chowdhury — owner of New Era Tower. The biggest office in the city. Just like the back of the photo said.'),
      say(ME, 'player', 'কিন্তু শুধু আমি জানলে হবে না। প্রমাণ লাগবে... সবাইকে জানাতে হবে।', 'But me knowing isn\'t enough. I need proof... everyone has to know.'),
    ]);
    if (!state.clues.includes('chowdhury')) state.clues.push('chowdhury');
    bus.emit('clue', P('বড় সাহেব = চৌধুরী, নিউ এরা টাওয়ারের মালিক', 'The Big Boss = Chowdhury, owner of New Era Tower'));
    s.camFollow();
    s.cine(false);
  },

  // M12: night at the docks
  async docksNight(s) {
    s.cine(true);
    s.cameras.main.fadeOut(600);
    await s.wait(700);
    state.clock = 21 * 60 + 50;
    bus.emit('clock', state.clock);
    s.teleport(...s.ops.free(8460, 2000));
    s.cameras.main.fadeIn(700);
    await s.wait(700);
    await s.dialog([
      say(ME, 'player', 'ডকের গুদামে চৌধুরীর বাক্স। ক্যামেরায় তিনটা ছবি — বাক্সের গায়ে কালো ছায়ার ছাপ যেন দেখা যায়।', 'Chowdhury\'s crates in the dock warehouses. Three photos — the black-shadow stamp must show.'),
      say(ME, 'player', 'ফ্ল্যাশে একটু শব্দ হয়। পাহারাদার পেছন ফিরলে তবেই ছবি তুলব।', 'The flash makes a little noise. Only when the guards turn away.'),
    ]);
    s.cine(false);
  },

  // M13: the police chief asks for help
  async thanaCall(s) {
    s.cine(true);
    s.cameras.main.fadeOut(500);
    await s.wait(600);
    state.clock = 18 * 60 + 30;
    bus.emit('clock', state.clock);
    s.teleport(...s.ops.free(2390, 1560));
    s.cameras.main.fadeIn(600);
    await s.wait(600);
    await s.dialog([
      say(NAMES.oc, 'police', '{name}, তুমি এসেছো! কালু রাজি হয়েছে — কাল আদালতে চৌধুরীর বিরুদ্ধে সাক্ষী দেবে।', '{name}, you came! Kalu agreed — tomorrow he testifies against Chowdhury in court.'),
      say(NAMES.oc, 'police', 'কিন্তু খবর পেয়েছি, আজ রাতেই ওরা থানায় হামলা করবে। আমার লোক কম। আমাদের সাহায্য করো!', 'But word is they\'ll attack the station tonight. I\'m short of men. Help us!'),
      say(NAMES.kalu, 'kalu', '(গারদ থেকে) পোলা... আমারে বাঁচা। আমি সব বলমু।', '(from the cell) Kid... save me. I\'ll tell everything.'),
    ]);
    s.cine(false);
  },

  // M13 end: Kalu talks
  async kaluTalks(s) {
    s.cine(true);
    await s.wait(300);
    await s.dialog([
      say(NAMES.kalu, 'kalu', 'তুই আমার জান বাঁচাইলি... শোন, চৌধুরীর সব টাকার হিসাব একটা লাল খাতায়।', 'You saved my life... Listen, all of Chowdhury\'s money is written in a red ledger.'),
      say(NAMES.kalu, 'kalu', 'হিসাবরক্ষক নাদিম প্রতি শুক্রবার ব্যাংক থেকে খাতা নিয়া টাওয়ারে যায়। কাল শুক্রবার।', 'Nadim the accountant takes the ledger from the bank to the tower every Friday. Tomorrow is Friday.'),
      say(ME, 'player', 'নাদিম! টাওয়ারে চা দিয়েছিলাম যাকে... ওই খাতাই আসল প্রমাণ।', 'Nadim! The one I gave tea to at the tower... that ledger is the real proof.'),
    ]);
    addMoney(1000);
    sfx.cash();
    s.cine(false);
  },

  // M14: Nadim sees you at the bank and runs
  async bankMorning(s) {
    s.cine(true);
    s.cameras.main.fadeOut(500);
    await s.wait(600);
    state.clock = 9 * 60 + 30;
    state.day = (state.day || 1) + 1;
    bus.emit('clock', state.clock);
    const [x, y] = s.ops.free(SPOTS.bank.x - 380, SPOTS.bank.y + 40);
    if (s.rides.riding) s.rides.dismount();
    s.rides.give('jeep', x, y);
    bus.emit('vehicles');
    s.teleport(x + 70, y + 50);
    s.cameras.main.fadeIn(600);
    await s.wait(600);
    const [nx, ny] = s.ops.free(SPOTS.bank.x, SPOTS.bank.y - 40);
    const n = new Actor(s, nx, ny, 'p_nadim', { speed: 200 });
    s.extra.push(n);
    await s.dialog([
      say(ME, 'player', '(হাসান মিস্ত্রির জিপ নিয়ে ব্যাংকের সামনে) ওই যে নাদিম, হাতে লাল খাতা!', '(outside the bank in Hasan\'s jeep) There\'s Nadim — the red ledger in his hand!'),
      say(NAMES.nadim, 'nadim', 'তুমি?! টাওয়ারের চা-ওয়ালা... না না, তুমি চা-ওয়ালা না! সিএনজি! জলদি চালাও!', 'You?! The tea boy from the tower... no, you\'re no tea boy! CNG! Drive, quick!'),
    ]);
    n.destroy();
    s.cine(false);
  },

  // M14 end: the ledger
  async ledger(s) {
    s.cine(true);
    const [x, y] = s.ops.free(...(s.ops.stopAt || [s.pa.x + 120, s.pa.y]));
    const cng = fitV(s.add.image(x, y, 'cng', 'f0').setOrigin(0.5, 0.92).setDepth(y));
    const n = new Actor(s, x - 60, y + 30, 'p_nadim');
    s.extra.push(n);
    if (s.rides.riding) s.rides.dismount();
    s.cameras.main.pan(x, y - 40, 700);
    await s.wait(800);
    await s.dialog([
      say(NAMES.nadim, 'nadim', 'থামো থামো! মেরো না... এই নাও খাতা।', 'Stop, stop! Don\'t hurt me... take the ledger.'),
      say(ME, 'player', '(পাতা উল্টে) মাসে মাসে টাকা... জামাল, কালু, ট্রাক, ডক... আর এক পাতায় তারিখটা — যে রাতে বাবা-মা...', '(turning pages) Money every month... Jamal, Kalu, trucks, docks... and on one page, the date — the night Father and Mother...'),
      say(NAMES.nadim, 'nadim', 'আমি তোমার বাবার সহকারী ছিলাম। সে চৌধুরীর হিসাব ধরে ফেলেছিল। সেই রাতে চৌধুরী নিজে গিয়েছিল ইটভাটায়...', 'I was your father\'s assistant. He caught Chowdhury\'s accounts. That night Chowdhury went to the kiln himself...'),
      say(NAMES.nadim, 'nadim', 'কাল স্টেডিয়ামে চৌধুরীর বড় সমাবেশ — মেয়র হতে চায়। আমি ভয়ে এতদিন চুপ ছিলাম। মাফ করো।', 'Tomorrow is Chowdhury\'s big rally at the stadium — he wants to be mayor. I kept quiet out of fear. Forgive me.'),
      say(ME, 'player', 'মিতু আপা খাতা আর ছবি নিয়ে সমাবেশে যাবেন। সবার সামনে সত্যটা বলা হবে।', 'Mitu apa will bring the ledger and the photos to the rally. The truth will be told in front of everyone.'),
    ]);
    if (!state.clues.includes('ledger')) state.clues.push('ledger');
    bus.emit('clue', P('লাল খাতা — চৌধুরীর সব টাকার হিসাব', 'The red ledger — all of Chowdhury\'s money'));
    s.time.delayedCall(4000, () => { cng.destroy(); n.destroy(); });
    // the jeep goes back to Hasan
    s.rides.parked.jeep?.destroy(); delete s.rides.parked.jeep; delete state.vehicles.jeep;
    bus.emit('vehicles');
    s.camFollow();
    s.cine(false);
  },

  // M15: the rally
  async rally(s) {
    s.cine(true);
    const [bx, by] = s.ops.free(4980, 5110);
    const boss = new Actor(s, bx, by, 'p_chowdhury', { scale: 1.1 });
    const [mx, my] = s.ops.free(4820, 5220);
    const mitu = new Actor(s, mx, my, 'p_mitu');
    const crowd = [];
    for (let i = 0; i < 8; i++) {
      const [cx, cy] = s.ops.free(4760 + (i % 4) * 140, 5260 + Math.floor(i / 4) * 90);
      const c = new Actor(s, cx, cy, `p_cit${(i * 3) % 14}`);
      c.face('up');
      crowd.push(c);
    }
    s.extra.push(boss, mitu, ...crowd);
    boss.face('down');
    s.cameras.main.stopFollow();
    s.cameras.main.pan(4980, 5170, 900, 'Sine.easeInOut');
    await s.wait(1000);
    await s.dialog([
      say(NAMES.chowdhury, 'chowdhury', 'প্রিয় শহরবাসী! আমি চৌধুরী — এই শহরের উন্নয়নের জন্য আমার জীবন দিয়েছি...', 'Dear citizens! I am Chowdhury — I have given my life to this city...'),
      say(NAMES.mitu, 'mitu', '(মাইক নিয়ে) জীবন দিয়েছেন? না, জীবন নিয়েছেন! এই লাল খাতায় আপনার সব চাঁদাবাজির হিসাব!', '(grabbing a mic) Given your life? No — you took lives! This red ledger has all your extortion money!'),
      say(NAMES.mitu, 'mitu', 'আর এই ছবিগুলো — ডকে আপনার অস্ত্রের বাক্স! সাক্ষী আছে কালু, আছে নাদিম!', 'And these photos — your gun crates at the docks! Kalu is a witness. So is Nadim!'),
    ]);
    crowd.forEach((c, i) => s.time.delayedCall(i * 120, () => c.say(tr(Phaser.Utils.Array.GetRandom([P('ছি ছি!', 'Shame!'), P('চোর!', 'Thief!'), P('বিচার চাই!', 'We want justice!')])), 1400)));
    await s.wait(1400);
    await s.dialog([
      say(NAMES.chowdhury, 'chowdhury', '(মুখ লাল) মিথ্যা! সব মিথ্যা! বাঘা — ছেলেটাকে ধর!', '(face red) Lies! All lies! Bagha — get that boy!'),
    ]);
    crowd.forEach((c) => c.moveTo(c.x + (c.x < 4980 ? -500 : 500), c.y + 200, 260, 'run').then(() => c.destroy()));
    await s.wait(500);
    boss.destroy(); mitu.destroy();
    s.camFollow();
    s.cine(false);
  },

  // M15 end: Chowdhury escapes, and takes Mitu apa
  async escape(s) {
    s.cine(true);
    const [cx, cy] = s.ops.free(5300, 5000);
    const car = fitV(s.add.image(cx, cy, 'car', 'f0').setOrigin(0.5, 0.92).setDepth(cy).setTint(0x3a3a3a));
    s.cameras.main.pan(cx, cy - 40, 700);
    await s.wait(800);
    sfx.honk();
    s.tweens.add({ targets: car, x: cx + 1500, duration: 2200, ease: 'Sine.In', onComplete: () => car.destroy() });
    await s.wait(900);
    await s.dialog([
      say(ME, 'player', 'চৌধুরী পালাচ্ছে! ...আর গাড়ির পেছনের সিটে — মিতু আপা!', 'Chowdhury is getting away! ...and in the back seat — Mitu apa!'),
    ]);
    sfx.phone?.();
    s.cameras.main.shake(250, 0.006);
    await s.wait(700);
    await s.dialog([
      say(NAMES.chowdhury, 'chowdhury', '(ফোনে) তোর বাপও ভেবেছিল সে আমাকে হারাবে। খাতা আর ছবিগুলো নিয়ে একা আয়, নইলে সাংবাদিকের খবর শেষ।', '(on the phone) Your father also thought he could beat me. Bring the ledger and the photos — alone. Or the journalist is finished.'),
      say(NAMES.chowdhury, 'chowdhury', 'কোথায় আসতে হবে, সময় হলে জানাব। খেলা এখনো শেষ হয়নি, খোকা।', 'Where — I\'ll tell you when it\'s time. The game isn\'t over yet, boy.'),
      say(ME, 'player', 'মিতু আপা... আমি আসছি। চৌধুরী, এবার তোর পালা।', 'Mitu apa... I\'m coming. Chowdhury — your turn is coming.'),
    ]);
    s.ops.npcs.mitu?.spr.setVisible(false);
    if (!state.clues.includes('mitu')) state.clues.push('mitu');
    bus.emit('clue', P('চৌধুরী মিতু আপাকে তুলে নিয়ে গেছে', 'Chowdhury has kidnapped Mitu apa'));
    s.camFollow();
    s.cine(false);
  },
};
