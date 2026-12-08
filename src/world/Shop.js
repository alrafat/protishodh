import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { CITIZEN_SHEETS } from '../art/index.js';
import { ITEMS } from '../data/items.js';
import { S } from '../data/text.js';
import { QUEUE, NPC_SPOTS, INTERACT, SEATS } from '../data/map.js';
import { tr, money } from '../i18n.js';
import { bus } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx } from '../systems/audio.js';
import { inStock, sellItem, shelfTotal, unlocked, level } from '../systems/economy.js';
import { addXp } from '../systems/missions.js';

const PATIENCE_MS = 14000;
const pick = (arr) => tr(Phaser.Utils.Array.GetRandom(arr));

// Customers walk up and ask for 1 (sometimes 2) snacks. Sit at the counter to serve them (tips + combos),
// or leave the shop open on its own (slower, no tips). About half of them sit at the table to eat.
export class Shop {
  constructor(scene) {
    this.scene = scene;
    this.queue = [];
    this.seated = [null, null];
    this.next = scene.time.now + 2500;
    this.combo = 0;
    this.warned = {};
  }

  // items on the serve bar (fixed order, keys 1..8)
  menuIds() { return unlocked(); }

  enterCounter() {
    if (ui.counter) return;
    const s = this.scene;
    if (s.rides.riding) s.rides.dismount();
    ui.counter = true;
    const pa = s.pa;
    this.savedPos = { x: pa.x, y: pa.y };
    s.stopPath();
    pa.spr.body.enable = false;
    pa.setPos(NPC_SPOTS.counter.x, NPC_SPOTS.counter.y);
    pa.depthOffset = 16; // behind the counter front
    pa.face('down');
    this.combo = 0;
    this.queue.forEach((c) => { if (c.waitStart) c.waitStart = s.time.now; });
    this.next = Math.min(this.next, s.time.now + 1200);
    if (!state.shopOpen) { state.shopOpen = true; bus.emit('shop:open', true); }
    s.paintShopSign();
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
    this.scene.paintShopSign();
    saveGame();
  }

  spawn() {
    const slot = this.queue.length;
    if (slot >= QUEUE.length) return;
    const sh = CITIZEN_SHEETS[Phaser.Math.Between(0, CITIZEN_SHEETS.length - 1)];
    const fromLeft = Math.random() < 0.5;
    const c = new Actor(this.scene, fromLeft ? 120 : 1500, 862, sh.key, { scale: sh.kid ? 0.8 : 1, speed: 110 });
    c.slot = slot;
    this.queue.push(c);
    this.moveToSlot(c);
  }

  async moveToSlot(c) {
    const q = QUEUE[c.slot];
    c.arriving = true;
    await c.moveTo(q.x, 862, 120);
    if (!c.spr.active) return;
    await c.moveTo(q.x, q.y, 90);
    if (!c.spr.active) return;
    c.arriving = false;
    c.face('up');
    if (c.slot === 0 && !c.want) this.ask(c);
  }

  ask(c) {
    if (!shelfTotal()) { this.leave(c, pick([S.emptyShop]), false); return; }
    const menu = unlocked();
    // mostly ask for something that is in stock, sometimes for something sold out
    const stock = inStock().filter((id) => menu.includes(id));
    const one = () => (stock.length && Math.random() < 0.85 ? Phaser.Utils.Array.GetRandom(stock) : Phaser.Utils.Array.GetRandom(menu));
    c.want = [one()];
    if (level() >= 2 && Math.random() < 0.3) { const b = one(); if (b !== c.want[0]) c.want.push(b); }
    c.got = [];
    c.waitStart = this.scene.time.now;
    c.patience = 1;
    const s = this.scene;
    const ctn = s.add.container(c.x, c.y - 112).setDepth(8700);
    const g = s.add.graphics();
    ctn.add(g);
    ctn.ring = g;
    ctn.icons = c.want.map((id, i) => {
      const img = s.add.image(c.want.length > 1 ? (i ? 17 : -17) : 0, -2, `icon_${id}`).setScale(c.want.length > 1 ? 0.48 : 0.62);
      ctn.add(img);
      return img;
    });
    ctn.setScale(0);
    s.tweens.add({ targets: ctn, scale: 1, duration: 260, ease: 'Back.Out' });
    c.wantBubble = ctn;
    sfx.pop();
    bus.emit('shop:ask', c.want);
  }

  drawPatience(c) {
    const g = c.wantBubble.ring;
    const w = c.want.length > 1 ? 1.45 : 1;
    g.clear();
    g.fillStyle(0x000000, 0.25).fillRoundedRect(-30 * w + 2, -27, 60 * w, 60, 28);
    g.fillStyle(0xffffff, 1).fillRoundedRect(-30 * w, -30, 60 * w, 60, 28);
    g.fillTriangle(-8, 28, 8, 28, 0, 42);
    g.lineStyle(2.5, 0x1e1a2b, 1).strokeRoundedRect(-30 * w, -30, 60 * w, 60, 28);
    const col = c.patience > 0.5 ? 0x43a047 : c.patience > 0.25 ? 0xfbc02d : 0xe53935;
    g.fillStyle(0x000000, 0.15).fillRect(-24 * w, 22, 48 * w, 5);
    g.fillStyle(col, 1).fillRect(-24 * w, 22, 48 * w * c.patience, 5);
  }

  current() { const c = this.queue[0]; return c && c.want ? c : null; }

  serve(id) {
    const c = this.current();
    if (!c || !ui.counter) return;
    if (!state.shelf[id]) {
      sfx.wrong();
      bus.emit('toast', tr(S.notOnShelf, { item: tr(ITEMS[id].name) }));
      return;
    }
    const k = c.want.indexOf(id);
    if (k < 0) {
      c.patience = Math.max(0.05, c.patience - 0.35);
      c.waitStart -= PATIENCE_MS * 0.35;
      c.say(pick(S.angry), 1500, { bg: 0xffcdd2 });
      this.combo = 0;
      sfx.wrong();
      this.scene.cameras.main.shake(120, 0.004);
      return;
    }
    // hand over one item
    c.want.splice(k, 1);
    c.got.push(id);
    state.shelf[id]--;
    const icon = c.wantBubble.icons.find((im) => im.texture.key === `icon_${id}` && im.visible);
    if (icon) { icon.setVisible(false); }
    sfx.buy();
    bus.emit('sold:one', id);
    if (c.want.length) { bus.emit('shop:ask', c.want); return; }
    this.pay(c, true);
  }

  // customer got everything they asked for
  pay(c, atCounter) {
    const s = this.scene;
    this.combo = atCounter ? this.combo + 1 : 0;
    const price = c.got.reduce((a, id) => a + ITEMS[id].sell, 0);
    const tip = atCounter ? Math.round(price * 0.35 * c.patience) + (this.combo >= 3 ? this.combo * 2 : 0) : 0;
    // the items were already taken off the shelf; record the sale
    c.got.forEach((id, i) => { state.shelf[id]++; sellItem(id, i === 0 ? tip : 0); });
    sfx.cash();
    bus.emit('coins', { x: c.x, y: c.y - 60, n: 4 + Math.min(6, this.combo) + c.got.length });
    s.popText(c.x, c.y - 140, `+${money(price)}${tip ? `  ${tr(S.tipText, { m: money(tip) })}` : ''}`, '#ffe082');
    if (this.combo >= 2) s.popText(c.x, c.y - 175, tr(S.combo, { n: this.combo }), '#80deea', 30);
    if (atCounter) { addXp(2 * c.got.length); bus.emit('served', { items: c.got, tip }); }
    this.leave(c, pick(S.thanks), true, true);
  }

  // "নেই": the customer's snack is sold out, send them off politely
  sayNone() {
    const c = this.current();
    if (!c || !ui.counter) return;
    const missing = c.want.filter((id) => !state.shelf[id]);
    if (!missing.length) { sfx.wrong(); bus.emit('toast', { bn: 'এটা তো তাকে আছে!', en: 'That one is on the shelf!' }); return; }
    this.scene.pa.say(tr(S.sorryNot), 1200, { bg: 0xfff59d });
    this.warnRestock(missing[0], true);
    if (c.got.length) { c.want = []; this.pay(c, true); return; }
    this.combo = 0;
    this.leave(c, pick(S.okNext), true);
  }

  warnRestock(id, force = false) {
    const now = this.scene.time.now;
    if (!force && now - (this.warned[id] || -1e9) < 60000) return;
    this.warned[id] = now;
    bus.emit('toast', tr(S.restockWarn, { item: tr(ITEMS[id].name) }));
  }

  leave(c, text, happy, canSit = false) {
    if (c.wantBubble) { c.wantBubble.destroy(); c.wantBubble = null; }
    c.want = null;
    c.say(text, 1600, { bg: happy ? 0xc8e6c9 : 0xffcdd2 });
    if (!happy) sfx.angry();
    this.queue = this.queue.filter((x) => x !== c);
    this.queue.forEach((o, i) => { o.slot = i; this.moveToSlot(o); });
    const seat = canSit && Math.random() < 0.55 ? this.seated.findIndex((x) => !x) : -1;
    if (seat >= 0) { this.sit(c, seat); return; }
    this.walkAway(c);
  }

  walkAway(c) {
    const away = Math.random() < 0.5 ? 60 : 1520;
    c.moveTo(c.x, 862, 100).then(() => c.spr.active && c.moveTo(away, 862, 100)).then(() => c.spr.active && c.destroy());
  }

  async sit(c, i) {
    this.seated[i] = c;
    const p = SEATS[i];
    await c.moveTo(p.x, 862, 100);
    if (!c.spr.active) return;
    await c.moveTo(p.x, p.y + 2, 80);
    if (!c.spr.active) return;
    c.play('sit');
    c.depthOffset = 6;
    const food = this.scene.add.image(p.x + (i ? -22 : 22), p.y - 40, `icon_${c.got?.[0] || 'singara'}`).setScale(0.3).setDepth(p.y + 10);
    if (Math.random() < 0.5) this.scene.time.delayedCall(1500, () => c.spr.active && c.say(pick([{ bn: 'আহা, মজা!', en: 'Yum!' }, { bn: 'গরম গরম!', en: 'Nice and hot!' }, { bn: 'একদম ফাস্ট ক্লাস!', en: 'First class!' }]), 1800));
    await new Promise((r) => this.scene.time.delayedCall(Phaser.Math.Between(6000, 9500), r));
    food.destroy();
    this.seated[i] = null;
    if (!c.spr.active) return;
    c.depthOffset = 0;
    this.walkAway(c);
  }

  // shop closed: everyone in the queue goes away
  closeAll() {
    for (const c of [...this.queue]) this.leave(c, tr({ bn: 'ওহ, বন্ধ!', en: 'Oh, closed!' }), false);
  }

  update(time) {
    const s = this.scene;
    const running = state.shopOpen && state.mission.index >= 1;
    if (!running && this.queue.length && !ui.counter) this.closeAll();
    if (running && time > this.next) {
      const h = state.clock / 60;
      const rush = (h >= 7 && h < 10) || (h >= 17 && h < 20.5);
      const night = h >= 22 || h < 6;
      const gap = ui.counter ? Phaser.Math.Between(2200, 3800) : Phaser.Math.Between(6500, 10500);
      this.next = time + gap * (rush ? 0.7 : night ? 2.2 : 1);
      if (shelfTotal() > 0 && !ui.cine) this.spawn();
    }
    for (const c of this.queue) {
      c.update();
      if (!c.wantBubble) continue;
      c.wantBubble.setPosition(c.x, c.y - 112 + Math.sin(time / 200) * 3);
      if (ui.counter && !ui.open) {
        c.patience = Math.max(0, 1 - (time - c.waitStart) / PATIENCE_MS);
        if (c.patience <= 0) {
          this.combo = 0;
          c.got.forEach((id) => { state.shelf[id]++; }); // put back what they had
          this.leave(c, pick(S.leftLate), false);
          break;
        }
      } else if (time - c.waitStart > 5000 && !ui.counter && !ui.cine && !ui.open) {
        // nobody at the counter: the customer takes what's there and leaves the money (no tip)
        const have = c.want.filter((id) => state.shelf[id] > 0);
        c.want.filter((id) => !state.shelf[id]).forEach((id) => this.warnRestock(id));
        if (!have.length && !c.got.length) { this.leave(c, pick([{ bn: 'এটা শেষ? ধুর!', en: 'Sold out? Ugh!' }]), false); break; }
        c.got.forEach((id) => { state.shelf[id]++; }); // half-served at the counter: put back, then sell properly
        have.forEach((id) => { c.got.push(id); });
        let price = 0;
        c.got.forEach((id) => { const sale = sellItem(id, 0); if (sale) price += sale.price; });
        if (price) { s.popText(c.x, c.y - 140, `+${money(price)}`, '#ffe082'); sfx.coin(); }
        c.got = [];
        this.leave(c, pick([S.paidLeft]), true);
        break;
      }
      this.drawPatience(c);
    }
    for (const c of this.seated) if (c && c.spr.active) c.update();
  }
}
