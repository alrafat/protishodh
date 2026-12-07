import Phaser from 'phaser';
import { BN, taka, bnNum } from '../data/bn.js';
import { ITEMS } from '../data/items.js';
import { T, niceButton as btn } from '../ui/widgets.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx } from '../systems/audio.js';
import { buyItem, stockAll, shelfTotal, bagTotal } from '../systems/economy.js';
import { startNextMission, currentMission } from '../systems/missions.js';

const GOLD = 0xffd54f;
const INK = 0x15121f;

export class UI extends Phaser.Scene {
  constructor() { super('UI'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.mode = null;
    this.queue = [];

    this.blocker = this.add.rectangle(0, 0, W, H, 0x000000, 0.35).setOrigin(0).setInteractive().setVisible(false);
    this.blocker.input.enabled = false;
    this.blocker.on('pointerdown', () => { if (this.mode === 'dialog') this.advance(); });

    // ---------------- dialog box with portrait
    this.dlg = this.add.container(0, 0).setVisible(false);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.4).fillRoundedRect(46, H - 206, W - 84, 186, 22);
    g.fillStyle(INK, 0.96).fillRoundedRect(40, H - 212, W - 80, 186, 22);
    g.lineStyle(4, GOLD, 1).strokeRoundedRect(40, H - 212, W - 80, 186, 22);
    this.face = this.add.image(140, H - 172, 'face_raju').setScale(0.95);
    this.nameBg = this.add.graphics();
    this.dlgName = T(this, 250, H - 230, '', 24, '#1e1a2b', { fontStyle: 'bold' });
    this.dlgText = T(this, 250, H - 188, '', 29, '#ffffff', { wordWrap: { width: W - 330, useAdvancedWrap: true }, lineSpacing: 8 });
    this.dlgHint = T(this, W - 72, H - 52, '▼', 26, '#ffd54f').setOrigin(1, 0.5);
    this.tweens.add({ targets: this.dlgHint, y: H - 46, yoyo: true, repeat: -1, duration: 400 });
    this.dlg.add([g, this.face, this.nameBg, this.dlgName, this.dlgText, this.dlgHint]);

    const k = this.input.keyboard;
    const adv = () => { if (this.mode === 'dialog') this.advance(); else if (this.mode === 'modal' && this.modalOk) this.modalOk(); };
    k.on('keydown-E', adv);
    k.on('keydown-SPACE', adv);
    k.on('keydown-ENTER', adv);
    k.on('keydown-ESC', () => { if (this.mode === 'menu') this.closeMenu(); });

    listen(this, 'ui:dialog', (lines, cb) => this.openDialog(lines, cb));
    listen(this, 'ui:menu', (kind) => this.openMenu(kind));
    listen(this, 'ui:fail', (info) => this.failModal(info));
    const refresh = () => { if (this.mode === 'menu') this.buildMenu(); };
    listen(this, 'money', refresh);
    listen(this, 'stocked', refresh);
    listen(this, 'sold', refresh);
    listen(this, 'mission:complete', (m) => this.time.delayedCall(700, () => this.completeModal(m)));
  }

  setOpen(v) {
    ui.open = v;
    if (!v) ui.closedAt = performance.now();
    this.blocker.setVisible(v);
    this.blocker.input.enabled = v;
    if (v) bus.emit('ui:opened');
  }

  // ---------------------------------------------------------------- dialog
  openDialog(lines, cb) {
    if (this.mode) { this.queue.push(['dialog', lines, cb]); return; }
    this.mode = 'dialog';
    this.lines = [...lines];
    this.cb = cb;
    this.setOpen(true);
    this.blocker.setFillStyle(0x000000, 0.12);
    this.dlg.setVisible(true).setAlpha(0).setY(30);
    this.tweens.add({ targets: this.dlg, alpha: 1, y: 0, duration: 220, ease: 'Cubic.Out' });
    this.showLine();
  }

  showLine() {
    const l = this.lines.shift();
    const H = this.scale.height;
    this.face.setTexture(`face_${l.face || 'raju'}`);
    this.tweens.add({ targets: this.face, scale: { from: 0.8, to: 0.95 }, duration: 180, ease: 'Back.Out' });
    this.dlgName.setText(l.who);
    const w = this.dlgName.width + 28;
    this.nameBg.clear().fillStyle(GOLD, 1).fillRoundedRect(236, H - 236, w, 40, 12).lineStyle(2.5, 0x1e1a2b, 1).strokeRoundedRect(236, H - 236, w, 40, 12);
    this.full = l.text;
    this.shown = 0;
    this.dlgText.setText('');
    this.dlgHint.setVisible(false);
    if (this.typer) this.typer.remove();
    const chars = [...this.full];
    this.typer = this.time.addEvent({
      delay: 22, repeat: chars.length - 1,
      callback: () => {
        this.shown++;
        this.dlgText.setText(chars.slice(0, this.shown).join(''));
        if (this.shown % 3 === 0) sfx.blip();
        if (this.shown >= chars.length) this.dlgHint.setVisible(true);
      },
    });
    this.lineOpenedAt = this.time.now;
  }

  advance() {
    if (this.time.now - this.lineOpenedAt < 150) return;
    if (this.typer && this.typer.getOverallProgress() < 1) {
      this.typer.remove(); this.typer = null;
      this.dlgText.setText(this.full); this.dlgHint.setVisible(true);
      return;
    }
    if (this.lines.length) { this.showLine(); return; }
    this.dlg.setVisible(false);
    this.mode = null;
    this.setOpen(false);
    const cb = this.cb;
    this.cb = null;
    if (cb) cb();
    this.drain();
  }

  drain() {
    const next = this.queue.shift();
    if (!next) return;
    const [kind, ...args] = next;
    this.time.delayedCall(120, () => (kind === 'dialog' ? this.openDialog(...args) : kind === 'complete' ? this.completeModal(...args) : this.failModal(...args)));
  }

  // ---------------------------------------------------------------- menus
  openMenu(kind) {
    if (this.mode) return;
    this.mode = 'menu';
    this.menuKind = kind;
    this.setOpen(true);
    this.blocker.setFillStyle(0x000000, 0.55);
    this.buildMenu(true);
  }

  closeMenu() {
    if (this.menu) this.menu.destroy();
    this.menu = null;
    this.mode = null;
    this.setOpen(false);
    saveGame();
    this.drain();
  }

  panel(c, w, h, title, color = 0xe53935) {
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 6, -h / 2 + 8, w, h, 24);
    g.fillStyle(INK, 0.97).fillRoundedRect(-w / 2, -h / 2, w, h, 24);
    g.lineStyle(4, GOLD, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 24);
    g.fillStyle(color, 1).fillRoundedRect(-w / 2, -h / 2, w, 70, { tl: 24, tr: 24, bl: 0, br: 0 });
    c.add(g);
    c.add(T(this, 0, -h / 2 + 34, title, 34, '#ffffff', { fontStyle: 'bold', stroke: '#00000088', strokeThickness: 4 }).setOrigin(0.5));
  }

  buildMenu(animate = false) {
    if (this.menu) this.menu.destroy();
    const c = this.add.container(640, 360);
    this.menu = c;
    if (this.menuKind === 'wholesale') this.buildWholesale(c);
    else this.buildMyShop(c);
    if (animate) { c.setScale(0.85).setAlpha(0); this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 200, ease: 'Back.Out' }); }
  }

  buildWholesale(c) {
    const L = BN.wholesale;
    this.panel(c, 860, 560, L.title, 0x2e7d32);
    c.add(this.add.image(-380, -248, 'face_karim').setScale(0.42));
    c.add(this.add.image(-280, -190, 'icon_coin').setScale(0.6));
    c.add(T(this, -262, -206, `${L.money}: ${taka(state.money)}`, 24, '#ffd54f', { fontStyle: 'bold' }));
    state.unlocked.forEach((id, i) => {
      const it = ITEMS[id];
      const y = -110 + i * 104;
      const row = this.add.graphics();
      row.fillStyle(0xffffff, 0.06).fillRoundedRect(-400, y - 44, 800, 90, 14);
      c.add(row);
      c.add(this.add.image(-350, y, `icon_${id}`).setScale(1));
      c.add(T(this, -300, y - 36, it.name, 30, '#ffffff', { fontStyle: 'bold' }));
      c.add(T(this, -300, y + 6, `${L.buyPrice} ${taka(it.buy)} → ${L.sellPrice} ${taka(it.sell)}   (লাভ ${taka(it.sell - it.buy)})`, 19, '#a5d6a7'));
      c.add(T(this, 110, y, `${L.inBag}: ${bnNum(state.bag[id] || 0)}`, 22, '#90caf9').setOrigin(0, 0.5));
      const b = btn(this, 300, y, 170, 62, `${L.buy}`, () => { if (buyItem(id)) sfx.buy(); }, 0x2e7d32, 26);
      b.setEnabled(state.money >= it.buy);
      c.add(b);
    });
    c.add(btn(this, 0, 225, 240, 62, BN.close, () => this.closeMenu(), 0x616161));
  }

  buildMyShop(c) {
    const L = BN.myshop;
    this.panel(c, 860, 620, L.title, 0x1565c0);
    c.add(T(this, 0, -214, `${L.shelf}: ${bnNum(shelfTotal())}/${bnNum(state.shelfCap)}   ·   ${L.sold}: ${bnNum(state.stats.sold)}${L.pieces}   ·   ${L.earned}: ${taka(state.stats.earned)}`, 20, '#bbdefb').setOrigin(0.5));
    state.unlocked.forEach((id, i) => {
      const it = ITEMS[id];
      const x = -260 + i * 260;
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.06).fillRoundedRect(x - 115, -190, 230, 170, 16);
      c.add(g);
      c.add(this.add.image(x, -140, `icon_${id}`).setScale(1.05));
      c.add(T(this, x, -95, it.name, 26, '#fff', { fontStyle: 'bold' }).setOrigin(0.5));
      c.add(T(this, x, -58, `${L.shelf}: ${bnNum(state.shelf[id] || 0)}  ·  ${L.bag}: ${bnNum(state.bag[id] || 0)}`, 19, '#c8e6c9').setOrigin(0.5));
    });
    const can = bagTotal() > 0 && shelfTotal() < state.shelfCap;
    const sb = btn(this, -200, 40, 340, 70, L.stockAll, () => { stockAll(); sfx.buy(); }, 0x1565c0, 24);
    sb.setEnabled(can);
    c.add(sb);
    const cb = btn(this, 200, 40, 340, 70, 'কাউন্টারে বসো ▶', () => { this.closeMenu(); bus.emit('counter:enter'); }, 0xef6c00, 24);
    cb.setEnabled(shelfTotal() > 0);
    c.add(cb);
    let msg = 'কাউন্টারে বসলে কাস্টমার বেশি আসে, আর ঝটপট দিলে বকশিশ পাবে!';
    if (shelfTotal() === 0 && bagTotal() === 0) msg = L.emptyBag;
    else if (shelfTotal() >= state.shelfCap && bagTotal() > 0) msg = L.shelfFull;
    c.add(T(this, 0, 120, msg, 21, '#ffcc80', { align: 'center', wordWrap: { width: 760 } }).setOrigin(0.5));
    c.add(btn(this, 0, 240, 240, 62, BN.close, () => this.closeMenu(), 0x616161));
  }

  // ---------------------------------------------------------------- modals
  modalBase(color) {
    this.mode = 'modal';
    this.setOpen(true);
    this.blocker.setFillStyle(0x000000, 0.6);
    const c = this.add.container(640, 360);
    c.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 320, ease: 'Back.Out' });
    return c;
  }

  completeModal(m) {
    if (this.mode) { this.queue.push(['complete', m]); return; }
    const c = this.modalBase();
    sfx.missionDone();
    this.panel(c, 640, 460, 'মিশন সম্পূর্ণ!', 0x2e7d32);
    // rays
    const rays = this.add.graphics();
    rays.fillStyle(0xffd54f, 0.12);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; rays.slice(0, 0, 420, a, a + 0.14).fillPath(); }
    c.addAt(rays, 0);
    this.tweens.add({ targets: rays, angle: 360, duration: 20000, repeat: -1 });
    c.add(T(this, 0, -130, `মিশন ${bnNum(m.num)} · ${m.title}`, 32, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5));
    const r = m.reward || {};
    const lines = [];
    if (r.money) lines.push(['icon_coin', `+${taka(r.money)}`, '#ffd54f']);
    if (r.xp) lines.push([null, `+${bnNum(r.xp)} সম্মান (XP)`, '#80deea']);
    if (r.unlock) lines.push([`icon_${r.unlock}`, `নতুন জিনিস: ${ITEMS[r.unlock].name}`, '#c5e1a5']);
    if (m.id === 'm1') lines.push([null, 'নিজের দোকান পেয়েছো!', '#ffcc80']);
    lines.forEach(([icon, txt, col], i) => {
      const y = -60 + i * 52;
      const row = this.add.container(0, y).setAlpha(0);
      if (icon) row.add(this.add.image(-170, 0, icon).setScale(icon === 'icon_coin' ? 0.8 : 0.55));
      row.add(T(this, -130, 0, txt, 28, col, { fontStyle: 'bold' }).setOrigin(0, 0.5));
      c.add(row);
      this.tweens.add({ targets: row, alpha: 1, x: { from: -40, to: 0 }, delay: 400 + i * 300, duration: 300, onStart: () => sfx.coin() });
    });
    for (let i = 0; i < 40; i++) {
      const conf = this.add.rectangle(640 + Phaser.Math.Between(-300, 300), 90, 10, 6, Phaser.Utils.Array.GetRandom([0xe53935, 0xfdd835, 0x43a047, 0x1e88e5, 0xff7043]));
      this.tweens.add({ targets: conf, y: 740, angle: Phaser.Math.Between(180, 720), x: conf.x + Phaser.Math.Between(-100, 100), duration: Phaser.Math.Between(1400, 2600), delay: i * 25, onComplete: () => conf.destroy() });
    }
    const go = () => {
      this.modalOk = null;
      c.destroy();
      this.mode = null;
      this.setOpen(false);
      startNextMission();
      if (!currentMission()) bus.emit('toast', 'পরের মিশন শীঘ্রই আসছে! ততক্ষণ দোকান চালাও।');
      this.drain();
    };
    this.modalOk = go;
    c.add(btn(this, 0, 175, 280, 66, 'চালিয়ে যাও ▶', go, 0xef6c00, 26));
  }

  failModal(info) {
    if (this.mode) { this.queue.push(['fail', info]); return; }
    const c = this.modalBase();
    this.panel(c, 640, 380, info.title, 0xc62828);
    c.add(T(this, 0, -40, info.text, 24, '#ffffff', { align: 'center', wordWrap: { width: 560 } }).setOrigin(0.5));
    const go = () => {
      this.modalOk = null;
      c.destroy();
      this.mode = null;
      this.setOpen(false);
      bus.emit('chase:retry');
      this.drain();
    };
    this.modalOk = go;
    c.add(btn(this, 0, 120, 280, 66, 'আবার চেষ্টা করো', go, 0xef6c00, 26));
  }
}
