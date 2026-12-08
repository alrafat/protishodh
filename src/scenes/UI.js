import Phaser from 'phaser';
import { S } from '../data/text.js';
import { ITEMS, ITEM_ORDER, OUTFITS } from '../data/items.js';
import { GUNS } from '../data/guns.js';
import { NEXT_TEASER } from '../data/missions.js';
import { WORLD, PLACES, BUS_STOPS, BUS_FARE, ROADS, ROAD_NAMES, DISTRICTS } from '../data/map.js';
import { DIARY } from '../data/diary.js';
import { MAP_SCALE } from '../art/index.js';
import { repaintPlayer } from '../art/player.js';
import { T, niceButton as btn, panel, GOLD, INK } from '../ui/widgets.js';
import { buildSettings, textPanel } from '../ui/settingsPanel.js';
import { buildLookEditor } from '../ui/lookEditor.js';
import { tr, num, money, ME, playerName } from '../i18n.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx } from '../systems/audio.js';
import {
  buyItem, stockAll, shelfTotal, bagTotal, unlocked, room, fillPlan, buyPlan, addMoney,
  nextCapUpgrade, buyCapUpgrade, setShopOpen, level,
} from '../systems/economy.js';
import { startNextMission, currentMission } from '../systems/missions.js';
import { VEHICLES, SHOP_VEHICLES, fareFor, taxiFare } from '../world/Rides.js';
import { roadDistance } from '../world/Roads.js';
import { fitCam, VW, VH, sp, R, fullRect } from '../art/hd.js';

const W = 1280;
const H = 720;

export class UI extends Phaser.Scene {
  constructor() { super('UI'); }

  create() {
    fitCam(this);
    this.mode = null;
    this.queue = [];
    this.cart = {};

    this.blocker = fullRect(this.add.rectangle(0, 0, W, H, 0x000000, 0.35).setOrigin(0)).setInteractive().setVisible(false);
    this.blocker.input.enabled = false;
    this.blocker.on('pointerdown', () => { if (this.mode === 'dialog') this.advance(); });

    // ---------------- dialog box with portrait
    this.dlg = this.add.container(0, 0).setVisible(false);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.4).fillRoundedRect(46, H - 206, W - 84, 186, 22);
    g.fillStyle(INK, 0.96).fillRoundedRect(40, H - 212, W - 80, 186, 22);
    g.lineStyle(4, GOLD, 1).strokeRoundedRect(40, H - 212, W - 80, 186, 22);
    this.face = this.add.image(140, H - 172, 'face_player').setScale(0.95);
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
    k.on('keydown-ESC', () => { if (this.mode === 'menu' || this.mode === 'map') this.closeMenu(); });
    k.on('keydown-M', () => { if (this.mode === 'map') this.closeMenu(); });

    listen(this, 'ui:dialog', (lines, cb) => this.openDialog(lines, cb));
    listen(this, 'ui:menu', (kind, arg) => this.openMenu(kind, arg));
    listen(this, 'ui:pause', () => { if (performance.now() - ui.closedAt > 250) this.openMenu('pause'); });
    listen(this, 'ui:map', () => this.openMap());
    listen(this, 'ui:diary', (id, fresh) => this.openMenu('page', { id, fresh }));
    listen(this, 'ui:fail', (info) => this.failModal(info));
    listen(this, 'ui:photo', () => this.photoModal());
    const refresh = () => { if (this.mode === 'menu') this.buildMenu(); };
    ['money', 'stocked', 'sold', 'capup', 'shop:open', 'vehicles'].forEach((e) => listen(this, e, refresh));
    listen(this, 'lang', () => { if (this.mode === 'menu' && this.menuKind !== 'settings') this.buildMenu(); if (this.mode === 'map') this.drawMapMarks(); });
    listen(this, 'mission:complete', (m) => this.time.delayedCall(700, () => this.completeModal(m)));
  }

  get town() { return this.scene.get('Town'); }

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
    const me = l.who === ME;
    const face = me ? 'player' : (l.face || 'player');
    this.face.setTexture(this.textures.exists(`face_${face}`) ? `face_${face}` : 'face_player');
    this.tweens.add({ targets: this.face, scale: { from: 0.8, to: 0.95 }, duration: 180, ease: 'Back.Out' });
    this.dlgName.setText(me ? playerName() : tr(l.who));
    const w = this.dlgName.width + 28;
    this.nameBg.clear().fillStyle(me ? 0x4fc3f7 : GOLD, 1).fillRoundedRect(236, H - 236, w, 40, 12).lineStyle(2.5, 0x1e1a2b, 1).strokeRoundedRect(236, H - 236, w, 40, 12);
    this.full = tr(l.text);
    this.shown = 0;
    this.dlgText.setText('');
    this.dlgHint.setVisible(false);
    if (this.typer) this.typer.remove();
    const chars = [...this.full];
    this.typer = this.time.addEvent({
      delay: 22, repeat: Math.max(0, chars.length - 1),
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
    this.time.delayedCall(120, () => {
      if (kind === 'dialog') this.openDialog(...args);
      else if (kind === 'complete') this.completeModal(...args);
      else if (kind === 'fail') this.failModal(...args);
      else if (kind === 'photo') this.photoModal();
      else if (kind === 'menu') this.openMenu(...args);
    });
  }

  // ---------------------------------------------------------------- menus
  openMenu(kind, arg) {
    if (this.mode) { if (kind !== 'pause' && this.mode !== 'menu') this.queue.push(['menu', kind, arg]); return; }
    if (ui.cine && kind !== 'wardrobe') return;
    this.mode = 'menu';
    this.menuKind = kind;
    this.menuArg = arg;
    this.cart = {};
    this.setOpen(true);
    this.blocker.setFillStyle(0x000000, 0.55);
    if (kind === 'wardrobe') this.wardLook = { ...state.look };
    this.buildMenu(true);
  }

  closeMenu() {
    if (this.mode === 'map') { this.closeMap(); return; }
    if (this.menuKind === 'wardrobe' && this.wardLook) { repaintPlayer(this, state.look); this.wardLook = null; }
    if (this.menu) this.menu.destroy();
    this.menu = null;
    this.mode = null;
    this.menuKind = null;
    this.setOpen(false);
    saveGame();
    this.drain();
  }

  buildMenu(animate = false) {
    if (this.menu) this.menu.destroy();
    const c = this.add.container(640, 360);
    this.menu = c;
    const k = this.menuKind;
    if (k === 'wholesale') this.buildWholesale(c);
    else if (k === 'myshop') this.buildMyShop(c);
    else if (k === 'tailor') this.buildTailor(c);
    else if (k === 'garage') this.buildGarage(c);
    else if (k === 'bus') this.buildBus(c);
    else if (k === 'wardrobe') this.buildWardrobe(c);
    else if (k === 'pause') this.buildPause(c);
    else if (k === 'weapons') this.buildWeapons(c);
    else if (k === 'diary') this.buildDiary(c);
    else if (k === 'page') this.buildPage(c);
    else if (k === 'settings') { c.destroy(); this.menu = buildSettings(this, { onRebuild: (n) => { this.menu = n; }, onClose: () => { this.menu = null; this.menuKind = 'pause'; this.buildMenu(); } }); return; }
    else if (k === 'howto') { c.destroy(); this.menu = textPanel(this, S.howTo, S.howToText, () => { this.menu = null; this.menuKind = 'pause'; this.buildMenu(); }, 19); return; }
    if (animate) { c.setScale(0.85).setAlpha(0); this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 200, ease: 'Back.Out' }); }
  }

  moneyLine(c, x, y) {
    c.add(this.add.image(x, y, 'icon_coin').setScale(0.6));
    c.add(T(this, x + 20, y, tr(S.yourMoney, { m: money(state.money) }), 23, '#ffd54f', { fontStyle: 'bold' }).setOrigin(0, 0.5));
  }

  closeBtn(c, x, y, w = 200) {
    const b = btn(this, x, y, w, 58, S.close, () => this.closeMenu(), 0x616161, 22);
    c.add(b);
    return b;
  }

  // --- Karim's aratt: steppers for every snack, "fill all" in one tap
  buildWholesale(c) {
    const PW = 1060;
    const PH = 670;
    panel(this, c, PW, PH, S.wholesaleTitle, 0x2e7d32);
    c.add(this.add.image(-PW / 2 + 50, -PH / 2 + 34, 'face_karim').setScale(0.34));
    this.moneyLine(c, -PW / 2 + 40, -PH / 2 + 100);
    c.add(T(this, PW / 2 - 30, -PH / 2 + 100, tr({ bn: 'প্রতি জিনিস সর্বোচ্চ {c}টা', en: 'Max {c} of each item' }, { c: num(state.cap) }), 19, '#a5d6a7').setOrigin(1, 0.5));
    const lv = level();
    const cost = () => Object.entries(this.cart).reduce((s, [id, q]) => s + ITEMS[id].buy * q, 0);
    ITEM_ORDER.forEach((id, i) => {
      const it = ITEMS[id];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = -PW / 2 + 30 + col * 505;
      const y = -PH / 2 + 130 + row * 102;
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.06).fillRoundedRect(x, y, 490, 92, 14);
      c.add(g);
      const locked = it.lv > lv;
      c.add(this.add.image(x + 46, y + 46, `icon_${id}`).setScale(0.82).setAlpha(locked ? 0.35 : 1));
      c.add(T(this, x + 92, y - 2, it.name, 24, locked ? '#9e9e9e' : '#ffffff', { fontStyle: 'bold' }));
      if (locked) {
        c.add(T(this, x + 92, y + 46, `🔒 ${tr(S.lockedLv, { n: num(it.lv) })}`, 18, '#ffcc80'));
        return;
      }
      c.add(T(this, x + 92, y + 62, tr(S.buyPrice, { a: money(it.buy), b: money(it.sell) }), 15, '#a5d6a7').setOrigin(0, 0.5).setY(y + 72));
      const have = (state.shelf[id] || 0) + (state.bag[id] || 0);
      c.add(T(this, x + 92, y + 38, tr(S.have, { n: num(have), c: num(state.cap) }), 15, have >= state.cap ? '#ffd54f' : '#90caf9').setOrigin(0, 0.5).setY(y + 47));
      const q = this.cart[id] || 0;
      const step = (d) => {
        let nq = Math.max(0, Math.min(room(id), q + d));
        while (nq > q && cost() - ITEMS[id].buy * q + ITEMS[id].buy * nq > state.money) nq--;
        if (nq === q) { sfx.wrong(); return; }
        this.cart[id] = nq;
        this.buildMenu();
      };
      c.add(btn(this, x + 300, y + 32, 44, 42, '−', () => step(-1), 0x6d4c41, 26));
      c.add(T(this, x + 348, y + 32, num(q), 26, q ? '#ffd54f' : '#bdbdbd', { fontStyle: 'bold' }).setOrigin(0.5));
      c.add(btn(this, x + 396, y + 32, 44, 42, '+', () => step(1), 0x2e7d32, 26));
      c.add(btn(this, x + 452, y + 32, 58, 42, tr({ bn: '+১০', en: '+10' }), () => step(10), 0x1b5e20, 18));
    });
    const total = cost();
    const fy = PH / 2 - 52;
    c.add(T(this, -PW / 2 + 40, fy, tr(S.total, { m: money(total) }), 26, '#ffffff', { fontStyle: 'bold' }).setOrigin(0, 0.5));
    const buy = btn(this, -110, fy, 200, 60, S.buy, () => {
      const n = buyPlan(this.cart);
      if (n) { sfx.buy(); this.cart = {}; this.buildMenu(); } else sfx.wrong();
    }, 0x2e7d32, 24);
    buy.setEnabled(total > 0);
    c.add(buy);
    const fp = fillPlan();
    const full = unlocked().every((id) => room(id) === 0);
    const fill = btn(this, 150, fy, 300, 60, full ? S.allFull : fp.cost === 0 ? S.noMoney : tr(S.fillAll, { m: money(fp.cost) }), () => {
      const n = buyPlan(fillPlan().plan);
      if (n) { sfx.buy(); this.cart = {}; this.buildMenu(); } else sfx.wrong();
    }, 0xef6c00, 21);
    fill.setEnabled(!full && fp.cost > 0);
    c.add(fill);
    this.closeBtn(c, PW / 2 - 120, fy, 180);
  }

  // --- my shop: shelf + bag per item, stock all, open/close, sit, bigger shelf
  buildMyShop(c) {
    const PW = 1060;
    const PH = 660;
    panel(this, c, PW, PH, S.myShopTitle, 0x1565c0);
    const open = state.shopOpen;
    c.add(T(this, -PW / 2 + 30, -PH / 2 + 100, tr(S.soldTotal, { n: num(state.stats.sold), m: money(state.stats.earned) }), 20, '#bbdefb').setOrigin(0, 0.5));
    const tog = btn(this, PW / 2 - 140, -PH / 2 + 100, 240, 52, open ? S.closeShop : S.openShop, () => {
      setShopOpen(!state.shopOpen);
      if (!state.shopOpen) this.town?.shop?.closeAll?.();
    }, open ? 0x8d1c1c : 0x2e7d32, 20);
    c.add(tog);
    c.add(T(this, PW / 2 - 270, -PH / 2 + 100, open ? `● ${tr(S.shopOpenTag)}` : `● ${tr(S.shopClosedTag)}`, 19, open ? '#9ccc65' : '#ff8a80', { fontStyle: 'bold' }).setOrigin(1, 0.5));
    const ids = unlocked();
    ids.forEach((id, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = -PW / 2 + 30 + col * 252;
      const y = -PH / 2 + 136 + row * 150;
      const n = state.shelf[id] || 0;
      const b = state.bag[id] || 0;
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.06).fillRoundedRect(x, y, 240, 140, 14);
      // stock bar
      const f = Math.min(1, n / state.cap);
      g.fillStyle(0x000000, 0.5).fillRoundedRect(x + 14, y + 118, 212, 12, 6);
      g.fillStyle(f < 0.2 ? 0xe53935 : f < 0.5 ? 0xffb300 : 0x43a047, 1).fillRoundedRect(x + 14, y + 118, Math.max(6, 212 * f), 12, 6);
      c.add(g);
      c.add(this.add.image(x + 46, y + 50, `icon_${id}`).setScale(0.8));
      c.add(T(this, x + 90, y + 8, ITEMS[id].name, 22, '#fff', { fontStyle: 'bold' }));
      c.add(T(this, x + 90, y + 46, `${tr(S.shelf)}: ${num(n)}/${num(state.cap)}`, 17, n ? '#c8e6c9' : '#ff8a80'));
      c.add(T(this, x + 90, y + 72, `${tr(S.bag)}: ${num(b)}`, 17, '#90caf9'));
    });
    const by = PH / 2 - 150;
    const sb = btn(this, -330, by, 300, 64, S.stockAll, () => { if (stockAll()) sfx.buy(); }, 0x1565c0, 22);
    sb.setEnabled(bagTotal() > 0);
    c.add(sb);
    const sit = btn(this, 0, by, 300, 64, S.sitCounter, () => {
      stockAll();
      this.closeMenu();
      bus.emit('counter:enter');
    }, 0xef6c00, 22);
    sit.setEnabled(shelfTotal() + bagTotal() > 0);
    c.add(sit);
    const up = nextCapUpgrade();
    const ub = btn(this, 330, by, 300, 64, up ? tr(S.capUp, { c: num(up.cap), m: money(up.price) }) : S.capMax, () => {
      if (buyCapUpgrade()) { sfx.levelUp(); bus.emit('toast', tr({ bn: 'তাক বড় হলো! এখন {c}টা করে রাখা যাবে।', en: 'Bigger shelf! Now {c} of each.' }, { c: num(state.cap) })); } else sfx.wrong();
    }, 0x6a1b9a, 18);
    ub.setEnabled(!!up && state.money >= up.price);
    c.add(ub);
    let msg = S.shopTip;
    if (!open) msg = S.shopTipClosed;
    else if (shelfTotal() === 0 && bagTotal() === 0) msg = S.shopTipEmpty;
    c.add(T(this, 0, by + 62, msg, 19, '#ffcc80', { align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5));
    this.closeBtn(c, 0, PH / 2 - 40);
  }

  // --- cloth stall
  buildTailor(c) {
    const PW = 900;
    const PH = 600;
    panel(this, c, PW, PH, S.tailorTitle, 0xad1457);
    c.add(this.add.image(-PW / 2 + 50, -PH / 2 + 34, 'face_tailor').setScale(0.34));
    this.moneyLine(c, -PW / 2 + 40, -PH / 2 + 100);
    const ids = Object.keys(OUTFITS);
    ids.forEach((id, i) => {
      const o = OUTFITS[id];
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = -PW / 2 + 30 + col * 285;
      const y = -PH / 2 + 130 + row * 112;
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.06).fillRoundedRect(x, y, 270, 100, 14);
      c.add(g);
      c.add(T(this, x + 16, y + 6, o.name, 23, '#fff', { fontStyle: 'bold' }));
      const owned = state.outfits.includes(id);
      const key = o.part === 'shirt' ? 'shirtStyle' : 'legStyle';
      const wearing = (state.look[key] || (o.part === 'legs' ? 'pants' : 'tee')) === id;
      if (owned) {
        c.add(T(this, x + 16, y + 50, wearing ? `✓ ${tr(S.wearing)}` : `✓ ${tr(S.owned)}`, 18, '#9ccc65'));
        if (!wearing) c.add(btn(this, x + 200, y + 64, 110, 44, S.wear, () => { state.look[key] = id; repaintPlayer(this, state.look); bus.emit('look'); bus.emit('wardrobe'); sfx.coin(); this.buildMenu(); }, 0x1565c0, 18));
      } else {
        c.add(T(this, x + 16, y + 50, money(o.price), 22, '#ffd54f', { fontStyle: 'bold' }));
        const b = btn(this, x + 200, y + 64, 110, 44, S.buy, () => {
          if (state.money < o.price) { sfx.wrong(); bus.emit('toast', S.noMoney); return; }
          addMoney(-o.price);
          state.outfits.push(id);
          sfx.cash();
          saveGame();
          this.buildMenu();
        }, 0x2e7d32, 18);
        b.setEnabled(state.money >= o.price);
        c.add(b);
      }
    });
    c.add(T(this, 0, PH / 2 - 100, tr({ bn: 'কেনা জামা ঘরের আলমারিতে থাকে — রংও বদলাতে পারবে।', en: 'Bought clothes go to your wardrobe at home — change colours there too.' }), 18, '#ffcc80', { align: 'center' }).setOrigin(0.5));
    this.closeBtn(c, 0, PH / 2 - 44);
  }

  // --- garage: buy a bicycle / motorbike
  buildGarage(c) {
    const PW = 860;
    const PH = 520;
    panel(this, c, PW, PH, S.garageTitle, 0x00695c);
    c.add(this.add.image(-PW / 2 + 50, -PH / 2 + 34, 'face_mechanic').setScale(0.34));
    this.moneyLine(c, -PW / 2 + 40, -PH / 2 + 100);
    SHOP_VEHICLES.forEach((kind, i) => {
      const v = VEHICLES[kind];
      const CW = 260;
      const x = -PW / 2 + 30 + i * (CW + 10);
      const y = -PH / 2 + 130;
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.06).fillRoundedRect(x, y, CW, 270, 16);
      c.add(g);
      const im = this.add.image(x + CW / 2, y + 70, v.side, 'f0');
      im.setScale(Math.min(1, 220 / im.width, 110 / im.height) * (kind === 'bike' ? 0.95 : 1));
      if (v.right === undefined) im.setFlipX(true);
      c.add(im);
      c.add(T(this, x + 16, y + 136, v.name, 24, '#fff', { fontStyle: 'bold' }));
      c.add(T(this, x + 16, y + 168, kind === 'car' ? S.carDesc : kind === 'bike' ? S.bikeDesc : S.cycleDesc, 15, '#b2dfdb', { wordWrap: { width: CW - 30 } }));
      const owned = !!state.vehicles?.[kind];
      if (owned) c.add(T(this, x + CW - 16, y + 240, `✓ ${tr(S.bought)}`, 22, '#9ccc65', { fontStyle: 'bold' }).setOrigin(1, 0.5));
      else {
        c.add(T(this, x + 16, y + 240, money(v.price), 22, '#ffd54f', { fontStyle: 'bold' }).setOrigin(0, 0.5));
        const b = btn(this, x + CW - 70, y + 240, 110, 46, S.buy, () => {
          if (state.money < v.price) { sfx.wrong(); bus.emit('toast', S.noMoney); return; }
          addMoney(-v.price);
          sfx.cash();
          const t = this.town;
          const off = { cycle: -60, bike: 60, car: 230 }[kind];
          if (t?.rides) t.rides.give(kind, 4145 + off, 975);
          else state.vehicles[kind] = { x: 4145 + off, y: 975 };
          bus.emit('vehicles');
          bus.emit('toast', tr({ bn: '{v} কেনা হলো! গ্যারেজের সামনে রাখা আছে — চড়তে 🚲 বাটন বা B।', en: '{v} bought! It\'s parked by the garage — ride with the 🚲 button or B.' }, { v: tr(v.name) }));
          this.buildMenu();
        }, 0x2e7d32, 20);
        b.setEnabled(state.money >= v.price);
        c.add(b);
      }
    });
    this.closeBtn(c, 0, PH / 2 - 44);
  }

  // --- bus stop: pick where to go
  buildBus(c) {
    const from = this.menuArg;
    const PW = 700;
    const PH = 470;
    panel(this, c, PW, PH, S.busTitle, 0xc62828);
    this.moneyLine(c, -PW / 2 + 40, -PH / 2 + 100);
    c.add(T(this, PW / 2 - 30, -PH / 2 + 100, tr(S.fare, { m: money(BUS_FARE) }), 22, '#ffcc80', { fontStyle: 'bold' }).setOrigin(1, 0.5));
    BUS_STOPS.filter((b) => b.id !== from).forEach((b, i) => {
      const bb = btn(this, 0, -PH / 2 + 190 + i * 90, 560, 72, `🚌  ${tr(S.places[b.id] || b.name)}`, () => {
        if (state.money < BUS_FARE) { sfx.wrong(); bus.emit('toast', S.noMoney); return; }
        this.closeMenu();
        bus.emit('bus:go', from, b.id);
      }, 0x1565c0, 24);
      bb.setEnabled(state.money >= BUS_FARE);
      c.add(bb);
    });
    this.closeBtn(c, 0, PH / 2 - 44);
  }

  // --- wardrobe: change clothes & colours (only what you own)
  buildWardrobe(c) {
    const PW = 1100;
    const PH = 660;
    panel(this, c, PW, PH, S.wardrobe, 0x6a1b9a);
    const look = this.wardLook;
    const pv = this.add.container(-PW / 2 + 170, 10);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.06).fillRoundedRect(-140, -230, 280, 440, 18);
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 150, 130, 26);
    pv.add(g);
    const me = this.add.sprite(0, 150, 'p_player', 'down_i0').setOrigin(0.5, 0.94).setScale(2.4);
    me.play('p_player_walk_down');
    pv.add(me);
    let dirI = 0;
    const dirs = ['down', 'left', 'up', 'left'];
    this.time.addEvent({ delay: 1400, loop: true, callback: () => { if (!me.active) return; dirI = (dirI + 1) % 4; me.setFlipX(dirI === 3); me.play(`p_player_walk_${dirs[dirI]}`); } });
    c.add(pv);
    c.add(buildLookEditor(this, -PW / 2 + 340, -PH / 2 + 110, look, state.outfits, (lk) => repaintPlayer(this, lk), { rowH: 50, labelW: 150, compact: true }));
    c.add(btn(this, 120, PH / 2 - 44, 240, 58, S.save, () => {
      state.look = { ...look };
      this.wardLook = null;
      repaintPlayer(this, state.look);
      bus.emit('look');
      bus.emit('wardrobe');
      sfx.levelUp();
      saveGame();
      this.closeMenu();
    }, 0x2e7d32, 22));
    this.closeBtn(c, 380, PH / 2 - 44);
    c.add(T(this, -PW / 2 + 170, PH / 2 - 44, tr({ bn: 'নতুন জামা: বাজারের কাপড়ের দোকান', en: 'New clothes: the cloth stall in the bazar' }), 16, '#ce93d8', { align: 'center', wordWrap: { width: 260 } }).setOrigin(0.5));
  }

  // --- ☰ pause menu
  buildPause(c) {
    const PW = 620;
    const PH = 620;
    panel(this, c, PW, PH, S.paused, 0x37474f);
    const items = [
      [S.resume, 0x2e7d32, () => this.closeMenu()],
      [`🗺 ${tr(S.map)}`, 0x1565c0, () => { this.closeMenu(); this.time.delayedCall(60, () => this.openMap()); }],
      [`🔫 ${tr(S.weapons)}`, 0x6d4c41, () => { this.menuKind = 'weapons'; this.buildMenu(); }],
      [`📖 ${tr({ bn: 'বাবার ডায়েরি', en: 'Father\'s diary' })} (${num((state.diary || []).length)}/${num(DIARY.length)})`, 0x8d6e63, () => { this.menuKind = 'diary'; this.buildMenu(); }],
    ];
    if (ui.home) items.push([`👕 ${tr(S.wardrobe)}`, 0x6a1b9a, () => { this.wardLook = { ...state.look }; this.menuKind = 'wardrobe'; this.buildMenu(); }]);
    items.push([`⚙ ${tr(S.settings)}`, 0x455a64, () => { this.menuKind = 'settings'; this.buildMenu(); }]);
    items.push([`❓ ${tr(S.howTo)}`, 0x455a64, () => { this.menuKind = 'howto'; this.buildMenu(); }]);
    items.push([`⏏ ${tr(S.mainMenu)}`, 0x8d1c1c, () => this.toMainMenu()]);
    const gap = Math.min(76, (PH - 130) / items.length);
    items.forEach(([label, col, fn], i) => c.add(btn(this, 0, -PH / 2 + 120 + i * gap, 420, gap - 12, label, fn, col, 22)));
    c.add(T(this, 0, PH / 2 - 22, tr({ bn: '{name} · লেভেল {lv} · দিন {d}', en: '{name} · Level {lv} · Day {d}' }, { lv: num(level()), d: num(state.day || 1) }), 17, '#b0bec5').setOrigin(0.5));
  }

  // --- বাবার ডায়েরি: the pages you found
  buildDiary(c) {
    const PW = 980;
    const PH = 640;
    panel(this, c, PW, PH, { bn: '📖 বাবার ডায়েরি', en: '📖 Father\'s diary' }, 0x6d4c41);
    const got = state.diary || [];
    c.add(T(this, 0, -PH / 2 + 86, tr({ bn: 'শহরে লুকানো পাতা পেয়েছো: {n} / {t}', en: 'Pages found around the city: {n} / {t}' }, { n: num(got.length), t: num(DIARY.length) }), 21, '#ffe0b2').setOrigin(0.5));
    DIARY.forEach((d, i) => {
      const col = i % 3; const row = Math.floor(i / 3);
      const x = -PW / 2 + 170 + col * 320; const y = -PH / 2 + 150 + row * 74;
      const found = got.includes(d.id);
      const label = found ? `📄 ${num(i + 1)}. ${tr(d.place)}${d.hint ? ' ✏' : ''}` : `❔ ${num(i + 1)}. ${tr(d.place)}?`;
      const b = btn(this, x, y, 300, 62, label, () => {
        if (found) { this.menuKind = 'page'; this.menuArg = { id: d.id, back: 'diary' }; this.buildMenu(); return; }
        // not found yet: GPS to the area (roughly — you still have to look around)
        const t = this.town;
        if (!t?.gps) { sfx.wrong(); return; }
        t.gps.set(d.x + ((i * 97) % 160) - 80, d.y + ((i * 53) % 120) - 60, d.place);
        this.closeMenu();
        bus.emit('toast', tr({ bn: '🧭 {p}-এর আশেপাশে খোঁজো — কাছে গেলে পাতা চকচক করবে!', en: '🧭 Search around the {p} — the page sparkles when you are close!' }, { p: tr(d.place) }));
      }, found ? 0x8d6e63 : 0x455a64, 18);
      if (!found) b.setAlpha(0.85);
      c.add(b);
    });
    c.add(T(this, 0, PH / 2 - 104, tr({ bn: 'কাছে গেলে পাতা ✨ চকচক করে। ❔ পাতায় চাপো — GPS জায়গাটা দেখাবে। ✏ পাতাগুলো পরের মিশনে কাজে লাগবে।', en: 'Pages ✨ sparkle when you are near. Tap a ❔ page — GPS shows its area. ✏ pages matter in later missions.' }), 17, '#bcaaa4').setOrigin(0.5));
    c.add(btn(this, 0, PH / 2 - 44, 220, 58, S.back, () => { this.menuKind = 'pause'; this.buildMenu(); }, 0x616161, 22));
  }

  // one diary page, on paper
  buildPage(c) {
    const a = this.menuArg || {};
    const i = DIARY.findIndex((d) => d.id === a.id);
    const d = DIARY[i];
    if (!d) { this.closeMenu(); return; }
    const PW = 760; const PH = 520;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-PW / 2 + 8, -PH / 2 + 12, PW, PH, 18);
    g.fillStyle(0xfdf3d7, 1).fillRoundedRect(-PW / 2, -PH / 2, PW, PH, 18);
    g.lineStyle(3, 0x6d4c41, 1).strokeRoundedRect(-PW / 2, -PH / 2, PW, PH, 18);
    for (let y = -PH / 2 + 120; y < PH / 2 - 90; y += 38) g.lineStyle(1.5, 0x5b7bb5, 0.35).lineBetween(-PW / 2 + 40, y, PW / 2 - 40, y);
    g.lineStyle(2, 0xd9534f, 0.45).lineBetween(-PW / 2 + 70, -PH / 2 + 20, -PW / 2 + 70, PH / 2 - 20);
    c.add(g);
    if (a.fresh) c.add(T(this, PW / 2 - 30, -PH / 2 + 30, tr({ bn: '✨ নতুন পাতা!', en: '✨ New page!' }), 22, '#c62828', { fontStyle: 'bold' }).setOrigin(1, 0.5));
    c.add(T(this, -PW / 2 + 90, -PH / 2 + 40, tr({ bn: 'বাবার ডায়েরি · পাতা {n}', en: 'Father\'s diary · page {n}' }, { n: num(i + 1) }), 26, '#4e342e', { fontStyle: 'bold' }).setOrigin(0, 0.5));
    c.add(T(this, -PW / 2 + 90, -PH / 2 + 76, `📍 ${tr(d.place)}`, 19, '#8d6e63').setOrigin(0, 0.5));
    c.add(T(this, -PW / 2 + 90, -PH / 2 + 104, `"${tr(d.text)}"`, 25, '#2b1d14', { fontStyle: 'italic', wordWrap: { width: PW - 150, useAdvancedWrap: true }, lineSpacing: 12 }).setOrigin(0, 0));
    if (d.hint) c.add(T(this, -PW / 2 + 90, PH / 2 - 112, tr({ bn: '✏ মনে রেখো — এটা পরে কাজে লাগবে।', en: '✏ Remember this — it will matter later.' }), 19, '#6d4c41', { fontStyle: 'bold' }).setOrigin(0, 0.5));
    const found = (state.diary || []).length;
    c.add(T(this, -PW / 2 + 90, PH / 2 - 76, tr({ bn: 'পাওয়া গেছে {n}/{t} পাতা', en: '{n}/{t} pages found' }, { n: num(found), t: num(DIARY.length) }), 18, '#8d6e63').setOrigin(0, 0.5));
    const back = a.back === 'diary';
    c.add(btn(this, PW / 2 - 140, PH / 2 - 50, 220, 58, back ? S.back : S.close, () => { if (back) { this.menuKind = 'diary'; this.menuArg = null; this.buildMenu(); } else this.closeMenu(); }, 0x6d4c41, 22));
  }

  toMainMenu() {
    this.town?.save?.();
    saveGame();
    if (this.menu) this.menu.destroy();
    this.menu = null;
    this.mode = null;
    this.queue = [];
    Object.assign(ui, { open: false, cine: false, counter: false, map: false, home: false, fight: false, riding: false });
    ['Home', 'HUD', 'Town'].forEach((k) => { if (this.scene.isActive(k) || this.scene.isPaused(k)) this.scene.stop(k); });
    this.scene.start('Menu');
  }

  // --- weapons
  buildWeapons(c) {
    const PW = 760;
    const PH = 560;
    panel(this, c, PW, PH, S.weapons, 0x6d4c41);
    if (!state.guns.length) {
      c.add(T(this, 0, -40, S.noGuns, 24, '#ffffff', { align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5));
      c.add(this.add.image(0, 60, 'pistol').setScale(2).setTint(0x000000).setAlpha(0.4));
    } else {
      GUNS.slice(0, 4).forEach((gn, i) => {
        const y = -PH / 2 + 130 + i * 90;
        const owned = state.guns.includes(gn.id);
        const g = this.add.graphics();
        g.fillStyle(0xffffff, owned ? 0.1 : 0.04).fillRoundedRect(-PW / 2 + 30, y - 38, PW - 60, 78, 14);
        c.add(g);
        if (owned) {
          c.add(this.add.image(-PW / 2 + 90, y, 'pistol').setScale(1.4));
          c.add(T(this, -PW / 2 + 160, y, gn.id === 'pistol' ? tr({ bn: gn.name, en: 'Old pistol' }) : gn.name, 26, '#fff', { fontStyle: 'bold' }).setOrigin(0, 0.5));
          c.add(T(this, PW / 2 - 50, y, tr({ bn: '৮ গুলি · ৩ গুলিতে অজ্ঞান', en: '8 rounds · 3 hits to knock out' }), 18, '#ffcc80').setOrigin(1, 0.5));
        } else {
          c.add(T(this, -PW / 2 + 90, y, '?', 34, '#757575', { fontStyle: 'bold' }).setOrigin(0.5));
          c.add(T(this, -PW / 2 + 160, y, tr({ bn: 'লুকানো... ক্লু খুঁজে বের করো', en: 'Hidden... find the clue' }), 22, '#9e9e9e').setOrigin(0, 0.5));
        }
      });
      c.add(T(this, 0, PH / 2 - 110, tr({ bn: 'বন্দুক বের করতে/রাখতে G চাপো বা বন্দুক-বোতাম। লড়াইয়ে নিজেই বের হয়।', en: 'Press G or the gun button to draw / put it away. It comes out by itself in fights.' }), 19, '#bcaaa4').setOrigin(0.5));
    }
    c.add(btn(this, 0, PH / 2 - 44, 220, 58, S.back, () => { this.menuKind = 'pause'; this.buildMenu(); }, 0x616161, 22));
  }

  // ---------------------------------------------------------------- full map
  openMap() {
    if (this.mode || ui.cine) return;
    this.mode = 'map';
    ui.map = true;
    this.setOpen(true);
    this.blocker.setFillStyle(0x05070d, 0.86);
    const view = { x: 40, y: 92, w: 1200, h: 548 };
    this.mv = view;
    const fit = Math.min(view.w / (WORLD.w * MAP_SCALE), view.h / (WORLD.h * MAP_SCALE));
    this.mz = { min: fit, max: fit * 3.2, z: fit * 1.25 };
    const root = this.add.container(0, 0);
    this.mapRoot = root;
    const frame = this.add.graphics();
    frame.fillStyle(0x16231a, 1).fillRect(view.x, view.y, view.w, view.h);
    frame.lineStyle(4, GOLD, 1).strokeRoundedRect(view.x - 4, view.y - 4, view.w + 8, view.h + 8, 10);
    root.add(frame);
    const maskG = this.make.graphics({ add: false }).fillStyle(0xffffff).fillRect(view.x, view.y, view.w, view.h);
    const mask = maskG.createGeometryMask();
    this.mapImg = this.add.image(0, 0, 'worldmap').setOrigin(0).setMask(mask);
    this.mapMarks = this.add.container(0, 0).setMask(mask);
    root.add([this.mapImg, this.mapMarks]);
    // title + buttons
    root.add(T(this, view.x, 46, `🗺 ${tr(S.map)}`, 32, '#ffffff', { fontStyle: 'bold' }).setOrigin(0, 0.5));
    root.add(T(this, view.x + 170, 48, S.mapHint, 18, '#b0bec5').setOrigin(0, 0.5));
    root.add(btn(this, W - 110, 46, 140, 50, `✕ ${tr(S.close)}`, () => this.closeMap(), 0x616161, 20));
    root.add(btn(this, W - 250, 46, 54, 50, '−', () => this.zoomMap(1 / 1.3, 640, 366), 0x37474f, 28));
    root.add(btn(this, W - 310, 46, 54, 50, '+', () => this.zoomMap(1.3, 640, 366), 0x37474f, 28));
    root.add(btn(this, W - 400, 46, 110, 50, '📍', () => this.centerMap(), 0x6a1b9a, 22));
    root.add(btn(this, W - 545, 46, 170, 50, tr({ bn: '🔎 খোঁজো', en: '🔎 Search' }), () => this.placeList(), 0x1a73e8, 21));
    root.add(T(this, view.x, H - 40, tr({ bn: '🔵 তুমি   ★ মিশন   🧭 নীল লাইন = GPS   জায়গায় চাপ দিলে: হাঁটো · রিকশা · GPS · ট্যাক্সি', en: '🔵 You   ★ Mission   🧭 blue line = GPS   Tap a place: walk · rickshaw · GPS · taxi' }), 17, '#ffffff').setOrigin(0, 0.5));
    // pointer: drag to pan, wheel/pinch to zoom, tap to choose
    const hit = this.add.rectangle(view.x, view.y, view.w, view.h, 0, 0.001).setOrigin(0).setInteractive();
    root.addAt(hit, 1);
    this.input.addPointer(1);
    let drag = null;
    let pinch = null;
    hit.on('pointerdown', (p) => {
      p.hudUsed = true;
      const ps = this.input.manager.pointers.filter((q) => q.isDown);
      if (ps.length >= 2) { pinch = { d: Phaser.Math.Distance.Between(ps[0].x / R, ps[0].y / R, ps[1].x / R, ps[1].y / R), z: this.mz.z }; drag = null; return; }
      drag = { x: p.x / R, y: p.y / R, ox: this.mo.x, oy: this.mo.y, moved: 0 };
    });
    this.mapMove = (p) => {
      if (this.mode !== 'map') return;
      const ps = this.input.manager.pointers.filter((q) => q.isDown);
      if (pinch && ps.length >= 2) {
        const d = Phaser.Math.Distance.Between(ps[0].x / R, ps[0].y / R, ps[1].x / R, ps[1].y / R);
        this.zoomMap((pinch.z * d / pinch.d) / this.mz.z, (ps[0].x + ps[1].x) / (2 * R), (ps[0].y + ps[1].y) / (2 * R));
        return;
      }
      if (!drag || !p.isDown) return;
      drag.moved = Math.max(drag.moved, Math.hypot(p.x / R - drag.x, p.y / R - drag.y));
      this.mo.x = drag.ox + (p.x / R - drag.x);
      this.mo.y = drag.oy + (p.y / R - drag.y);
      this.layoutMap();
    };
    this.mapUp = (p) => {
      if (this.mode !== 'map') return;
      if (pinch) { if (this.input.manager.pointers.filter((q) => q.isDown).length < 2) pinch = null; drag = null; return; }
      if (drag && drag.moved < 10 && !this.mapPick) this.tapMap(p.x / R, p.y / R);
      drag = null;
    };
    this.mapWheel = (p, over, dx, dy) => { if (this.mode === 'map') this.zoomMap(dy > 0 ? 1 / 1.15 : 1.15, p.x / R, p.y / R); };
    this.input.on('pointermove', this.mapMove);
    this.input.on('pointerup', this.mapUp);
    this.input.on('wheel', this.mapWheel);
    this.mo = { x: 0, y: 0 };
    this.centerMap();
    root.setAlpha(0);
    this.tweens.add({ targets: root, alpha: 1, duration: 180 });
    this.mapTick = this.time.addEvent({ delay: 120, loop: true, callback: () => this.drawMapMarks() });
  }

  centerMap() {
    const t = this.town;
    const s = MAP_SCALE * this.mz.z;
    const px = t?.pa ? t.pa.x : WORLD.w / 2;
    const py = t?.pa ? t.pa.y : WORLD.h / 2;
    this.mo.x = this.mv.x + this.mv.w / 2 - px * s;
    this.mo.y = this.mv.y + this.mv.h / 2 - py * s;
    this.layoutMap();
  }

  zoomMap(f, sx, sy) {
    const z0 = this.mz.z;
    const z1 = Phaser.Math.Clamp(z0 * f, this.mz.min, this.mz.max);
    if (z1 === z0) return;
    this.mo.x = sx - (sx - this.mo.x) * (z1 / z0);
    this.mo.y = sy - (sy - this.mo.y) * (z1 / z0);
    this.mz.z = z1;
    this.layoutMap();
  }

  layoutMap() {
    const v = this.mv;
    const s = MAP_SCALE * this.mz.z;
    const mw = WORLD.w * s;
    const mh = WORLD.h * s;
    // keep the map inside the frame (centre it when smaller)
    this.mo.x = mw <= v.w ? v.x + (v.w - mw) / 2 : Phaser.Math.Clamp(this.mo.x, v.x + v.w - mw, v.x);
    this.mo.y = mh <= v.h ? v.y + (v.h - mh) / 2 : Phaser.Math.Clamp(this.mo.y, v.y + v.h - mh, v.y);
    this.mapImg.setPosition(this.mo.x, this.mo.y).setScale(this.mz.z);
    this.drawMapMarks();
  }

  toMapScreen(wx, wy) {
    const s = MAP_SCALE * this.mz.z;
    return { x: this.mo.x + wx * s, y: this.mo.y + wy * s };
  }

  visiblePlaces() { return PLACES.filter((p) => !(p.need === 'home' && !state.home)); }

  placeName(p) { return tr(p.name || S.places[p.id] || { bn: p.id, en: p.id }); }

  // 🔎 a list of every place (tap one: the map jumps there and opens its card)
  placeList() {
    if (this.mapPick) { this.mapPick.destroy(); this.mapPick = null; }
    const c = this.add.container(640, 380);
    this.mapPick = c;
    this.mapRoot.add(c);
    const list = this.visiblePlaces().filter((p) => !p.label && !p.id.startsWith('bus')).sort((a, b) => this.placeName(a).localeCompare(this.placeName(b)));
    const cols = 3; const rows = Math.ceil(list.length / cols);
    const PW = 1080; const PH = Math.min(560, 120 + rows * 44);
    panel(this, c, PW, PH, null);
    c.add(T(this, 0, -PH / 2 + 32, tr({ bn: '🔎 কোথায় যাবে?', en: '🔎 Where to?' }), 26, '#ffd54f', { fontStyle: 'bold' }).setOrigin(0.5));
    list.forEach((p, i) => {
      const col = i % cols; const row = Math.floor(i / cols);
      const b = btn(this, -PW / 2 + 190 + col * 350, -PH / 2 + 86 + row * 44, 330, 38, `${p.icon || '📍'} ${this.placeName(p)}`, () => {
        c.destroy(); this.mapPick = null;
        const s0 = MAP_SCALE * this.mz.z;
        this.mz.z = Math.max(this.mz.z, this.mz.min * 2);
        const s1 = MAP_SCALE * this.mz.z;
        this.mo.x = this.mv.x + this.mv.w / 2 - p.x * s1; this.mo.y = this.mv.y + this.mv.h / 2 - p.y * s1;
        this.layoutMap();
        this.showMapPick(p, p.x, p.y);
        return s0;
      }, (state.visited || []).includes(p.id) ? 0x37474f : 0x263238, 16);
      c.add(b);
    });
    c.add(btn(this, PW / 2 - 30, -PH / 2 + 30, 44, 44, '✕', () => { c.destroy(); this.mapPick = null; }, 0x616161, 20));
  }

  drawMapMarks() {
    if (this.mode !== 'map' || !this.mapMarks) return;
    const c = this.mapMarks;
    c.removeAll(true);
    const g = this.add.graphics();
    c.add(g);
    const big = this.mz.z > this.mz.min * 1.6;
    const placed = [];
    const fits = (o) => {
      const r = o.getBounds();
      r.setTo(r.x + 3, r.y + 3, r.width - 6, r.height - 6);
      if (placed.some((q) => Phaser.Geom.Intersects.RectangleToRectangle(q, r))) { o.destroy(); return false; }
      placed.push(r); c.add(o); return true;
    };
    const v = this.mv;
    const onMap = (q, m = 0) => q.x > v.x - m && q.x < v.x + v.w + m && q.y > v.y - m && q.y < v.y + v.h + m;
    // the game-map grid: squares A–L across, 1–8 down (each 800 m)
    const GRID = 800;
    g.lineStyle(1.5, 0xffffff, 0.22);
    for (let gx = 0; gx <= WORLD.w; gx += GRID) { const q = this.toMapScreen(gx, 0); if (q.x >= v.x && q.x <= v.x + v.w) g.lineBetween(q.x, Math.max(v.y, this.mo.y), q.x, Math.min(v.y + v.h, this.toMapScreen(0, WORLD.h).y)); }
    for (let gy = 0; gy <= WORLD.h; gy += GRID) { const q = this.toMapScreen(0, gy); if (q.y >= v.y && q.y <= v.y + v.h) g.lineBetween(Math.max(v.x, this.mo.x), q.y, Math.min(v.x + v.w, this.toMapScreen(WORLD.w, 0).x), q.y); }
    const gridTxt = { fontStyle: 'bold', stroke: '#000000', strokeThickness: 4 };
    for (let i = 0; i * GRID < WORLD.w; i++) { const q = this.toMapScreen((i + 0.5) * GRID, 0); if (q.x > v.x + 10 && q.x < v.x + v.w - 10) c.add(T(this, q.x, Math.max(v.y, this.mo.y) + 14, String.fromCharCode(65 + i), 16, '#ffe082', gridTxt).setOrigin(0.5).setAlpha(0.85)); }
    for (let j = 0; j * GRID < WORLD.h; j++) { const q = this.toMapScreen(0, (j + 0.5) * GRID); if (q.y > v.y + 10 && q.y < v.y + v.h - 10) c.add(T(this, Math.max(v.x, this.mo.x) + 12, q.y, num(j + 1), 16, '#ffe082', gridTxt).setOrigin(0.5).setAlpha(0.85)); }
    // GPS route
    const gps = this.town?.gps;
    if (gps?.line?.length > 1) {
      const pts = gps.line.map(([x, y]) => this.toMapScreen(x, y));
      g.lineStyle(9, 0x1a56c4, 1).beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.strokePath();
      g.lineStyle(5.5, 0x4c8df6, 1).beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.strokePath();
      const e = this.toMapScreen(gps.x, gps.y);
      g.fillStyle(0xd93025, 1).fillCircle(e.x, e.y - 16, 10).fillTriangle(e.x - 8.5, e.y - 11, e.x + 8.5, e.y - 11, e.x, e.y + 2);
      g.fillStyle(0xffffff, 1).fillCircle(e.x, e.y - 16, 3.5);
    }
    // district names (zoomed out) and street names (zoomed in)
    if (!big) {
      for (const dd of DISTRICTS) {
        const q = this.toMapScreen(dd.x, dd.y);
        if (!onMap(q)) continue;
        fits(T(this, q.x, q.y, tr(dd.name), 24, '#ffffff', { fontStyle: 'bold', stroke: '#0b1209', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0.95));
      }
    } else {
      for (const r of ROADS) {
        const nm = ROAD_NAMES[r.id];
        if (!nm) continue;
        // middle of the part of the road that is on screen
        const a = this.toMapScreen(r.x, r.y); const b = this.toMapScreen(r.x + r.w, r.y + r.h);
        const x0 = Math.max(a.x, v.x + 40); const x1 = Math.min(b.x, v.x + v.w - 40);
        const y0 = Math.max(a.y, v.y + 40); const y1 = Math.min(b.y, v.y + v.h - 40);
        if (x0 > x1 || y0 > y1) continue;
        const lt = T(this, (x0 + x1) / 2, (y0 + y1) / 2, tr(nm), 14, '#e8eaed', { fontStyle: 'bold', stroke: '#202124', strokeThickness: 4 }).setOrigin(0.5);
        if (r.dir === 'v') lt.setAngle(-90);
        fits(lt);
      }
    }
    // place pins: a round icon + the name
    for (const p of this.visiblePlaces()) {
      const q = this.toMapScreen(p.x, p.y);
      if (!onMap(q, 20)) continue;
      const bus0 = p.id.startsWith('bus');
      if (p.label) {
        fits(T(this, q.x, q.y, tr(S.places[p.id] || p.name), 20, '#b3e5fc', { fontStyle: 'italic', stroke: '#0d2b38', strokeThickness: 4 }).setOrigin(0.5));
        continue;
      }
      if (bus0 && !big) continue;
      const visited = (state.visited || []).includes(p.id);
      g.fillStyle(0x000000, 0.45).fillCircle(q.x + 1, q.y + 2, 14);
      g.fillStyle(0x1f2a24, 0.92).fillCircle(q.x, q.y, 13);
      g.lineStyle(2.5, bus0 ? 0x4fc3f7 : visited ? 0xffb300 : 0xe0e0e0, 1).strokeCircle(q.x, q.y, 13);
      c.add(T(this, q.x, q.y + 1, p.icon || '📍', 14).setOrigin(0.5));
      fits(T(this, q.x + 17, q.y, this.placeName(p), 15, '#ffffff', { fontStyle: 'bold', stroke: '#111111', strokeThickness: 4 }).setOrigin(0, 0.5));
    }
    // vehicles you own
    for (const [kind, pos] of Object.entries(state.vehicles || {})) {
      if (!pos || this.town?.rides?.riding === kind) continue;
      const q = this.toMapScreen(pos.x, pos.y);
      c.add(T(this, q.x, q.y, { bike: '🏍', car: '🚗', jeep: '🚙' }[kind] || '🚲', 18).setOrigin(0.5));
    }
    // mission star
    const t = this.town;
    const tgt = t?.objectiveTarget?.();
    if (tgt && !tgt.hidden) {
      const q = this.toMapScreen(tgt.x, tgt.y);
      c.add(T(this, q.x, q.y, '★', 34 + Math.sin(this.time.now / 160) * 4, '#ffd54f', { stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
    }
    // you
    if (t?.pa) {
      const q = this.toMapScreen(t.pa.x, t.pa.y);
      const r = 9 + Math.sin(this.time.now / 140) * 2;
      g.fillStyle(0x4fc3f7, 0.35).fillCircle(q.x, q.y, r + 8);
      g.fillStyle(0x4fc3f7, 1).fillCircle(q.x, q.y, 9);
      g.lineStyle(3, 0xffffff, 1).strokeCircle(q.x, q.y, 9);
      c.add(T(this, q.x, q.y + 14, S.youAreHere, 15, '#1a73e8', { fontStyle: 'bold', stroke: '#fff', strokeThickness: 4 }).setOrigin(0.5, 0));
    }
    // chosen spot
    if (this.mapPickAt) {
      const q = this.toMapScreen(this.mapPickAt.x, this.mapPickAt.y);
      g.lineStyle(4, 0xffd54f, 1).strokeCircle(q.x, q.y, 14);
    }
  }

  tapMap(sx, sy) {
    const v = this.mv;
    if (sx < v.x || sx > v.x + v.w || sy < v.y || sy > v.y + v.h) return;
    // nearest named place within reach, else the raw spot
    let best = null;
    let bd = 40;
    for (const p of this.visiblePlaces()) {
      if (p.label) continue;
      const q = this.toMapScreen(p.x, p.y);
      const d = Math.hypot(q.x - sx, q.y - sy);
      if (d < bd) { bd = d; best = p; }
    }
    const s = MAP_SCALE * this.mz.z;
    const wx = best ? best.x : Phaser.Math.Clamp((sx - this.mo.x) / s, 40, WORLD.w - 40);
    const wy = best ? best.y : Phaser.Math.Clamp((sy - this.mo.y) / s, 40, WORLD.h - 40);
    sfx.click();
    this.showMapPick(best, wx, wy);
  }

  showMapPick(place, wx, wy) {
    if (this.mapPick) this.mapPick.destroy();
    this.mapPickAt = { x: wx, y: wy };
    const t = this.town;
    const c = this.add.container(640, 380);
    this.mapPick = c;
    this.mapRoot.add(c);
    const opts = [];
    const d = t?.pa ? Phaser.Math.Distance.Between(t.pa.x, t.pa.y, wx, wy) : 0;
    const go = (fn) => () => { this.closeMap(); this.time.delayedCall(50, fn); };
    opts.push([`🚶 ${tr(S.walkHere)}`, 0x2e7d32, go(() => bus.emit('goto', wx, wy))]);
    if (d > 500) {
      const rd = roadDistance(t.pa.x, t.pa.y, wx, wy); // fares go by the road you drive, not as the crow flies
      const fr = fareFor('rickshaw', rd);
      const fc = fareFor('cng', rd);
      opts.push([`🛺 ${tr(S.rideRickshaw, { m: money(fr) })}`, 0x00897b, go(() => bus.emit('ride:hire', 'rickshaw', wx, wy, fr)), state.money >= fr]);
      opts.push([`🚕 ${tr(S.rideCng, { m: money(fc) })}`, 0x2e7d32, go(() => bus.emit('ride:hire', 'cng', wx, wy, fc)), state.money >= fc]);
    }
    // bus: when you are near a stop and the place is near another stop
    if (t?.pa) {
      const near = (x, y) => BUS_STOPS.reduce((b, st) => { const dd = Phaser.Math.Distance.Between(x, y, st.x, st.y); return dd < b.d ? { st, d: dd } : b; }, { st: null, d: 1e9 });
      const a = near(t.pa.x, t.pa.y);
      const b = near(wx, wy);
      if (a.st && b.st && a.st !== b.st && a.d < 450) opts.push([`🚌 ${tr(S.takeBus, { m: money(BUS_FARE) })} → ${tr(S.places[b.st.id])}`, 0xc62828, go(() => bus.emit('bus:go', a.st.id, b.st.id)), state.money >= BUS_FARE]);
    }
    // GPS route + taxi (fast travel, only to places you have already been to)
    if (t?.gps) {
      if (t.gps.target) opts.push([`✖ ${tr({ bn: 'GPS বন্ধ করো', en: 'Turn GPS off' })}`, 0x5f6368, () => { t.gps.clear(); c.destroy(); this.mapPick = null; this.mapPickAt = null; this.drawMapMarks(); }]);
      if (d > 300) opts.push([`🧭 ${tr({ bn: 'GPS: পথ দেখাও', en: 'GPS: show me the way' })}`, 0x1a73e8, () => { t.gps.set(wx, wy, place?.id); c.destroy(); this.mapPick = null; this.mapPickAt = null; this.drawMapMarks(); }]);
    }
    if (place && d > 900) {
      const been = (state.visited || []).includes(place.id);
      const fare = taxiFare(d);
      opts.push([been ? `🚖 ${tr({ bn: 'ট্যাক্সি — সাথে সাথে পৌঁছাও ({m})', en: 'Taxi — get there now ({m})' }, { m: money(fare) })}` : `🚖 ${tr({ bn: 'ট্যাক্সি: আগে একবার নিজে যাও', en: 'Taxi: visit it once first' })}`, 0xf9a825, go(() => bus.emit('taxi', place, fare)), been && state.money >= fare]);
    }
    const PW = 560;
    const STEP = opts.length > 5 ? 62 : 72;
    const PH = 140 + opts.length * STEP;
    panel(this, c, PW, PH, null);
    c.add(T(this, 0, -PH / 2 + 34, place ? `${place.icon || ''} ${this.placeName(place)}` : tr(S.whereTo), 28, '#ffd54f', { fontStyle: 'bold' }).setOrigin(0.5));
    c.add(T(this, 0, -PH / 2 + 70, tr(S.metres, { n: num(Math.round(d / 10)) }), 18, '#b0bec5').setOrigin(0.5));
    opts.forEach(([label, col, fn, ok = true], i) => {
      const b = btn(this, 0, -PH / 2 + 122 + i * STEP, 480, STEP - 12, label, fn, col, 21);
      b.setEnabled(ok);
      c.add(b);
    });
    const x = btn(this, PW / 2 - 30, -PH / 2 + 30, 44, 44, '✕', () => { c.destroy(); this.mapPick = null; this.mapPickAt = null; this.drawMapMarks(); }, 0x616161, 20);
    c.add(x);
    c.setScale(0.85);
    this.tweens.add({ targets: c, scale: 1, duration: 160, ease: 'Back.Out' });
    this.drawMapMarks();
  }

  closeMap() {
    if (this.mode !== 'map') return;
    this.input.off('pointermove', this.mapMove);
    this.input.off('pointerup', this.mapUp);
    this.input.off('wheel', this.mapWheel);
    if (this.mapTick) this.mapTick.remove();
    this.mapRoot.destroy();
    this.mapRoot = null;
    this.mapMarks = null;
    this.mapPick = null;
    this.mapPickAt = null;
    this.mode = null;
    ui.map = false;
    this.setOpen(false);
    this.drain();
  }

  // ---------------------------------------------------------------- modals
  modalBase() {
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
    panel(this, c, 680, 480, S.missionDone, 0x2e7d32);
    const rays = this.add.graphics();
    rays.fillStyle(0xffd54f, 0.12);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; rays.slice(0, 0, 420, a, a + 0.14).fillPath(); }
    c.addAt(rays, 0);
    this.tweens.add({ targets: rays, angle: 360, duration: 20000, repeat: -1 });
    c.add(T(this, 0, -140, tr(S.missionTitle, { n: num(m.num), t: tr(m.title) }), 30, '#ffffff', { fontStyle: 'bold', align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5));
    const r = m.reward || {};
    const lines = [];
    if (r.money) lines.push(['icon_coin', `+${money(r.money)}`, '#ffd54f']);
    if (r.xp) lines.push([null, tr(S.respectXp, { n: num(r.xp) }), '#80deea']);
    if (m.id === 'm1') lines.push([null, tr(S.gotShop), '#ffcc80']);
    if (m.id === 'm4') lines.push(['pistol', tr({ bn: 'পুরানো পিস্তল তোমার!', en: 'The old pistol is yours!' }), '#ffcc80']);
    if (m.id === 'm8') lines.push(['revolver', tr({ bn: 'রিভলভার তোমার! (Q = বন্দুক বদলাও)', en: 'The revolver is yours! (Q = switch gun)' }), '#ffcc80']);
    if (m.id === 'm10') lines.push(['dbarrel', tr({ bn: 'দোনলা বন্দুক তোমার!', en: 'The double-barrel is yours!' }), '#ffcc80']);
    if (m.id === 'm15') lines.push([null, tr(NEXT_TEASER), '#ff8a80']);
    // stars: finished / never fainted / good aim
    const st = m.stats || { shots: 0, hits: 0, faints: 0 };
    const aim = st.shots ? st.hits / st.shots : 1;
    const got = [true, !st.faints, aim >= 0.5];
    const why = [{ bn: 'শেষ', en: 'Done' }, { bn: 'একবারও অজ্ঞান না', en: 'No faints' }, { bn: `নিশানা ${num(Math.round(aim * 100))}%`, en: `Aim ${Math.round(aim * 100)}%` }];
    got.forEach((ok, i) => {
      const x = (i - 1) * 150;
      const star = T(this, x, -92, '★', 52, ok ? '#ffd54f' : '#5d5d5d', { stroke: '#3e2723', strokeThickness: 6 }).setOrigin(0.5).setScale(0);
      c.add(star);
      c.add(T(this, x, -58, tr(why[i]), 17, ok ? '#fff8e1' : '#9e9e9e').setOrigin(0.5));
      this.tweens.add({ targets: star, scale: 1, delay: 300 + i * 250, duration: 300, ease: 'Back.Out', onStart: () => ok && sfx.coin() });
    });
    lines.forEach(([icon, txt, col], i) => {
      const y = -10 + i * 50;
      const row = this.add.container(0, y).setAlpha(0);
      if (icon) row.add(this.add.image(-200, 0, icon).setScale(icon === 'icon_coin' ? 0.8 : 1));
      row.add(T(this, -160, 0, txt, 26, col, { fontStyle: 'bold' }).setOrigin(0, 0.5));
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
      if (!currentMission()) bus.emit('toast', S.nextSoon);
      this.drain();
    };
    this.modalOk = go;
    c.add(btn(this, 0, 185, 280, 66, S.continue, go, 0xef6c00, 26));
  }

  failModal(info) {
    if (this.mode) { this.queue.push(['fail', info]); return; }
    const c = this.modalBase();
    sfx.wrong();
    panel(this, c, 680, 400, info.title, 0xc62828);
    c.add(T(this, 0, -30, info.text, 23, '#ffffff', { align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5));
    const go = () => {
      this.modalOk = null;
      c.destroy();
      this.mode = null;
      this.setOpen(false);
      if (info.retry === 'chase') bus.emit('chase:retry');
      else if (info.retry) bus.emit('ops:retry', info.retry);
      this.drain();
    };
    this.modalOk = go;
    c.add(btn(this, 0, 130, 300, 66, info.retry ? S.retry : S.ok, go, 0xef6c00, 26));
  }

  // mission 10: the old photo from the night the parents died
  photoModal() {
    if (this.mode) { this.queue.push(['photo']); return; }
    const c = this.modalBase();
    sfx.pop();
    const g = this.add.graphics();
    c.add(g);
    // a sepia photo with a white border, a little tilted
    const ph = this.add.container(0, -40).setAngle(-3);
    c.add(ph);
    const pg = this.add.graphics();
    ph.add(pg);
    pg.fillStyle(0xf5f0e1, 1).fillRect(-250, -190, 500, 360);
    pg.fillStyle(0x8d6e4a, 1).fillRect(-230, -170, 460, 280);
    pg.fillStyle(0xa98962, 1).fillRect(-230, -170, 460, 120);
    // a kiln chimney and smoke in the background
    pg.fillStyle(0x5d4037, 1).fillRect(130, -160, 40, 170);
    pg.fillStyle(0x6d5a48, 0.6).fillCircle(150, -168, 26).fillCircle(178, -188, 20);
    // two men shaking hands: one is the father (face torn out), the other the man with the tattoo
    pg.fillStyle(0x3e2c1c, 1);
    pg.fillCircle(-90, -70, 30).fillRoundedRect(-130, -40, 80, 140, 18);
    pg.fillCircle(40, -80, 32).fillRoundedRect(-2, -48, 88, 150, 18);
    pg.fillRect(-55, 10, 70, 16);
    pg.fillStyle(0xf5f0e1, 1).fillTriangle(-125, -105, -55, -110, -95, -40);
    // the black-shadow tattoo on his wrist
    pg.fillStyle(0x0d0d0d, 1).fillCircle(4, 18, 11).fillTriangle(-6, 14, 14, 14, 4, 34);
    pg.lineStyle(4, 0xff5252, 1).strokeCircle(4, 20, 24);
    pg.fillStyle(0x000000, 0.18).fillRect(-230, 60, 460, 50);
    ph.add(T(this, 0, 140, '১৯৯৮ — ইটভাটা', 24, '#5d4037', { fontStyle: 'italic' }).setOrigin(0.5));
    ph.setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: ph, scale: 1, alpha: 1, angle: -3, duration: 500, ease: 'Back.Out' });
    c.add(T(this, 0, 220, tr({ bn: 'ছবির পেছনে লেখা: "সে শহরের সবচেয়ে বড় অফিসে বসে…"', en: 'Written on the back: "He sits in the biggest office in the city…"' }), 26, '#ffe082', { fontStyle: 'bold', align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5));
    void g;
    const go = () => {
      this.modalOk = null;
      c.destroy();
      this.mode = null;
      this.setOpen(false);
      bus.emit('ui:photo:done');
      this.drain();
    };
    this.modalOk = go;
    c.add(btn(this, 0, 290, 300, 62, S.ok, go, 0x6d4c41, 26));
  }
}

