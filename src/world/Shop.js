import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { CITIZEN_SHEETS } from '../art/index.js';
import { ITEMS } from '../data/items.js';
import { QUEUE, NPC_SPOTS, INTERACT } from '../data/map.js';
import { bus } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx } from '../systems/audio.js';
import { inStock, sellItem, shelfTotal } from '../systems/economy.js';
import { addXp } from '../systems/missions.js';
import { taka } from '../data/bn.js';

const PATIENCE_MS = 13000;
const HAPPY = ['ধন্যবাদ!', 'বাহ, ঝটপট!', 'আবার আসব!', 'ভালো দোকান!'];
const ANGRY = ['এইটা চাইছি নাকি?!', 'চোখে দেখেন না?', 'উফ্‌!'];
const LEFT = ['ধুর, দেরি হয়ে গেল!', 'আর আসব না!'];

// Customers walk up, ask for one item and wait. Sit at the counter to serve them (tips + combos),
// or leave the shop running on its own (slower, no tips).
export class Shop {
  constructor(scene) {
    this.scene = scene;
    this.queue = [];
    this.next = scene.time.now + 2500;
    this.combo = 0;
    this.shelfIcons = [];
  }

  enterCounter() {
    if (ui.counter) return;
    ui.counter = true;
    const pa = this.scene.pa;
    this.savedPos = { x: pa.x, y: pa.y };
    pa.spr.body.enable = false;
    pa.setPos(NPC_SPOTS.counter.x, NPC_SPOTS.counter.y);
    pa.depthOffset = 16; // behind the counter front
    pa.face('down');
    this.combo = 0;
    this.queue.forEach((c) => { if (c.waitStart) c.waitStart = this.scene.time.now; });
    this.next = Math.min(this.next, this.scene.time.now + 1200);
    bus.emit('counter', true);
    sfx.click();
  }

  exitCounter() {
    if (!ui.counter) return;
    ui.counter = false;
    const pa = this.scene.pa;
    pa.setPos(INTERACT.myshop.x, INTERACT.myshop.y + 20);
    pa.depthOffset = 0;
    pa.spr.body.enable = true;
    pa.spr.body.reset(pa.x, pa.y);
    bus.emit('counter', false);
    saveGame();
  }

  spawn() {
    const slot = this.queue.length;
    if (slot >= QUEUE.length) return;
    const s = CITIZEN_SHEETS[Phaser.Math.Between(0, CITIZEN_SHEETS.length - 1)];
    const fromLeft = Math.random() < 0.5;
    const c = new Actor(this.scene, fromLeft ? 120 : 1500, 862, s.key, { scale: s.kid ? 0.8 : 1, speed: 110 });
    c.slot = slot;
    this.queue.push(c);
    this.moveToSlot(c);
  }

  async moveToSlot(c) {
    const q = QUEUE[c.slot];
    c.arriving = true;
    await c.moveTo(q.x, 862, 120);
    await c.moveTo(q.x, q.y, 90);
    c.arriving = false;
    c.face('up');
    if (c.slot === 0) this.ask(c);
  }

  ask(c) {
    const ids = inStock();
    if (!ids.length) { this.leave(c, 'খালি দোকান!', false); return; }
    c.want = Phaser.Utils.Array.GetRandom(ids);
    c.waitStart = this.scene.time.now;
    c.patience = 1;
    const s = this.scene;
    const ctn = s.add.container(c.x, c.y - 112).setDepth(8700);
    const g = s.add.graphics();
    const icon = s.add.image(0, -2, `icon_${c.want}`).setScale(0.62);
    ctn.add([g, icon]);
    ctn.ring = g;
    ctn.setScale(0);
    s.tweens.add({ targets: ctn, scale: 1, duration: 260, ease: 'Back.Out' });
    c.wantBubble = ctn;
    sfx.pop();
  }

  drawPatience(c) {
    const g = c.wantBubble.ring;
    g.clear();
    g.fillStyle(0x000000, 0.25).fillCircle(2, 3, 30);
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, 30);
    g.fillTriangle(-8, 26, 8, 26, 0, 40);
    g.lineStyle(2.5, 0x1e1a2b, 1).strokeCircle(0, 0, 30);
    const col = c.patience > 0.5 ? 0x43a047 : c.patience > 0.25 ? 0xfbc02d : 0xe53935;
    g.lineStyle(5, col, 1);
    g.beginPath();
    g.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * c.patience, false);
    g.strokePath();
  }

  serve(id) {
    const c = this.queue[0];
    if (!c || !c.want || !ui.counter) return;
    if (!state.shelf[id]) { sfx.wrong(); bus.emit('toast', `${ITEMS[id].name} তাকে নেই!`); return; }
    if (id !== c.want) {
      c.patience = Math.max(0.05, c.patience - 0.35);
      c.waitStart -= PATIENCE_MS * 0.35;
      c.say(Phaser.Utils.Array.GetRandom(ANGRY), 1500, { bg: 0xffcdd2 });
      this.combo = 0;
      sfx.wrong();
      this.scene.cameras.main.shake(120, 0.004);
      return;
    }
    this.combo++;
    const tip = Math.round(ITEMS[id].sell * 0.4 * c.patience) + (this.combo >= 3 ? this.combo * 2 : 0);
    const sale = sellItem(id, tip);
    sfx.cash();
    bus.emit('coins', { x: c.x, y: c.y - 60, n: 5 + Math.min(6, this.combo) });
    this.scene.popText(c.x, c.y - 140, `+${taka(sale.price)}${tip ? `  বকশিশ +${taka(tip)}` : ''}`, '#ffe082');
    if (this.combo >= 2) this.scene.popText(c.x, c.y - 175, `কম্বো x${this.combo}!`, '#80deea', 30);
    addXp(2);
    bus.emit('served', { item: id, tip });
    this.leave(c, Phaser.Utils.Array.GetRandom(HAPPY), true);
  }

  leave(c, line, happy) {
    if (c.wantBubble) { c.wantBubble.destroy(); c.wantBubble = null; }
    c.want = null;
    c.say(line, 1600, { bg: happy ? 0xc8e6c9 : 0xffcdd2 });
    if (!happy) sfx.angry();
    this.queue = this.queue.filter((x) => x !== c);
    this.queue.forEach((o, i) => { o.slot = i; this.moveToSlot(o); });
    const away = Math.random() < 0.5 ? 60 : 1520;
    c.moveTo(c.x, 862, 100).then(() => c.moveTo(away, 862, 100)).then(() => c.destroy());
  }

  update(time) {
    const shopRunning = state.shopOpen && state.mission.index >= 1;
    if (shopRunning && time > this.next) {
      this.next = time + (ui.counter ? Phaser.Math.Between(2600, 4200) : Phaser.Math.Between(7000, 11000));
      if (shelfTotal() > this.queue.length && !ui.cine) this.spawn();
    }
    for (const c of this.queue) {
      c.update();
      if (!c.wantBubble) continue;
      c.wantBubble.setPosition(c.x, c.y - 112 + Math.sin(time / 200) * 3);
      if (ui.counter && !ui.open) {
        c.patience = Math.max(0, 1 - (time - c.waitStart) / PATIENCE_MS);
        if (c.patience <= 0) { this.combo = 0; this.leave(c, Phaser.Utils.Array.GetRandom(LEFT), false); break; }
      } else if (time - c.waitStart > 5000 && !ui.counter && !ui.cine && !ui.open) {
        // nobody at the counter: the customer pays and takes it (no tip)
        const sale = sellItem(c.want, 0);
        if (sale) { this.scene.popText(c.x, c.y - 140, `+${taka(sale.price)}`, '#ffe082'); sfx.coin(); }
        this.leave(c, 'টাকা রেখে গেলাম!', true);
        break;
      }
      this.drawPatience(c);
    }
  }
}
