import Phaser from 'phaser';
import { S } from '../data/text.js';
import { ITEMS } from '../data/items.js';
import { WORLD, PLACES } from '../data/map.js';
import { MAP_SCALE } from '../art/index.js';
import { T, niceButton } from '../ui/widgets.js';
import { tr, num, money, digits, playerName } from '../i18n.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui } from '../systems/save.js';
import { settings } from '../systems/settings.js';
import { pad, wantsTouchUI } from '../systems/controls.js';
import { sfx, toggleMute, isMuted } from '../systems/audio.js';
import { currentMission, currentStep, stepLabel, levelProgress } from '../systems/missions.js';
import { setShopOpen, unlocked } from '../systems/economy.js';
import { fitCam, VW, VH, sp, R } from '../art/hd.js';

const GOLD = '#ffd54f';
const MINI_W = 250;

function panel(scene, x, y, w, h, alpha = 0.72) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 4, y + 5, w, h, 14);
  g.fillStyle(0x15121f, alpha).fillRoundedRect(x, y, w, h, 14);
  g.lineStyle(2.5, 0xffd54f, 0.85).strokeRoundedRect(x, y, w, h, 14);
  return g;
}

// small round icon button
function roundBtn(scene, x, y, r, label, onClick, color = 0x15121f, size = 24) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35).fillCircle(2, 4, r);
  g.fillStyle(color, 0.92).fillCircle(0, 0, r);
  g.lineStyle(2.5, 0xffd54f, 0.9).strokeCircle(0, 0, r);
  const t = T(scene, 0, 0, label, size, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5);
  const hit = scene.add.circle(0, 0, r + 4, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
  hit.on('pointerdown', (p) => { p.hudUsed = true; sfx.click(); scene.tweens.add({ targets: c, scale: { from: 0.86, to: 1 }, duration: 120 }); onClick(); });
  c.add([g, t, hit]);
  c.label = t;
  return c;
}

export class HUD extends Phaser.Scene {
  constructor() { super('HUD'); }

  create() {
    fitCam(this, true);
    const W = VW; const H = VH;
    this.town = this.scene.get('Town');
    this.touch = wantsTouchUI(this.game);
    this.root = this.add.container(0, 0);
    // anything tapped in the HUD should not also walk the player
    this.input.on('pointerdown', (p, over) => { if (over.length) p.hudUsed = true; });

    // ---------------- player card
    const card = this.add.container(16, 14);
    card.add(panel(this, 0, 0, 350, 92));
    card.add(this.add.image(46, 46, 'face_player').setScale(0.44));
    const nm = T(this, 92, 2, playerName(), 26, '#ffffff', { fontStyle: 'bold' });
    card.add(nm);
    this.lvText = T(this, Math.max(175, 104 + nm.width), 9, '', 17, '#1e1a2b', { fontStyle: 'bold', backgroundColor: GOLD, padding: { x: 8, y: 3 } });
    card.add(this.lvText);
    this.xpBar = this.add.graphics();
    card.add(this.xpBar);
    card.add(this.add.image(104, 68, 'icon_coin').setScale(0.62));
    this.moneyText = T(this, 122, 51, '', 26, GOLD, { fontStyle: 'bold' });
    card.add(this.moneyText);
    this.shownMoney = state.money;
    this.root.add(card);
    this.coinTarget = { x: 16 + 104, y: 14 + 68 };
    // shop open/close toggle (after you have the shop)
    this.shopBtn = this.add.container(16 + 350 + 12, 14 + 46);
    this.root.add(this.shopBtn);
    this.drawShopBtn();

    // hearts (shown in fights or when hurt)
    this.hearts = this.add.container(24, 124).setVisible(false);
    this.root.add(this.hearts);

    // ---------------- objective tracker
    this.objG = this.add.graphics();
    this.objTitle = T(this, 32, 116, '', 21, GOLD, { fontStyle: 'bold' });
    this.objLines = [0, 1, 2].map(() => T(this, 32, 148, '', 19, '#fff', { wordWrap: { width: 380, useAdvancedWrap: true } }));
    this.objBar = this.add.graphics();
    this.root.add([this.objG, this.objTitle, ...this.objLines, this.objBar]);

    // ---------------- minimap: a round-cornered window on the map, centred on you, north up (tap = big map)
    const mw = MINI_W;
    const mh = Math.round(MINI_W * 0.68);
    const mx = W - mw - 18;
    const my = 16;
    this.mm = { x: mx, y: my, w: mw, h: mh, k: mw / 2600 };
    this.add.graphics().fillStyle(0x000000, 0.35).fillRoundedRect(mx - 4, my + 1, mw + 8, mh + 8, 16)
      .fillStyle(0xe9efe2, 1).fillRoundedRect(mx - 3, my - 3, mw + 6, mh + 6, 15);
    const maskG = this.make.graphics({ add: false }).fillStyle(0xffffff).fillRoundedRect(mx, my, mw, mh, 14);
    const mmMask = maskG.createGeometryMask();
    this.miniImg = this.add.image(mx, my, 'worldmap').setOrigin(0).setScale(this.mm.k / MAP_SCALE).setMask(mmMask);
    this.mmDots = this.add.graphics().setMask(mmMask);
    const mini = this.add.rectangle(mx, my, mw, mh, 0, 0.001).setOrigin(0).setInteractive({ useHandCursor: true });
    mini.on('pointerdown', (p) => { p.hudUsed = true; if (!ui.cine && !ui.open) bus.emit('ui:map'); });
    this.add.graphics().lineStyle(3.5, 0xffffff, 1).strokeRoundedRect(mx - 3, my - 3, mw + 6, mh + 6, 15)
      .lineStyle(1.5, 0x9aa0a6, 1).strokeRoundedRect(mx - 5, my - 5, mw + 10, mh + 10, 17);
    this.mmNorth = T(this, mx + 14, my + 12, 'N', 14, '#5f6368', { fontStyle: 'bold' }).setOrigin(0.5);
    this.mmPlaces = PLACES.filter((p) => !p.label);
    this.clockText = T(this, mx + mw, my + mh + 10, '', 19, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(1, 0);
    const by = my + mh + 64;
    this.mapBtn = niceButton(this, mx + 52, by, 104, 44, S.map, () => { if (!ui.cine && !ui.open) bus.emit('ui:map'); }, 0x1565c0, 19);
    this.menuBtn = roundBtn(this, mx + mw - 22, by, 22, '☰', () => { if (!ui.cine) bus.emit('ui:pause'); });
    this.muteBtn = roundBtn(this, mx + mw - 74, by, 22, isMuted() ? '🔇' : '🔊', () => { const m = toggleMute(); this.muteBtn.label.setText(m ? '🔇' : '🔊'); }, 0x15121f, 18);
    this.centerBtn = roundBtn(this, mx + mw - 126, by, 22, '📍', () => bus.emit('input:recenter'), 0x6a1b9a, 18).setVisible(false);
    // everything top-right fades with the rest of the HUD in cutscenes
    this.root.add(this.children.list.filter((o) => o !== this.root && !this.root.list.includes(o) && o.parentContainer == null));

    // ---------------- prompt (a real button: tap/click it, or press E)
    this.prompt = this.add.container(W / 2, H - 118).setVisible(false);
    this.promptBg = this.add.graphics();
    this.promptKey = T(this, 0, 0, 'E', 22, '#1e1a2b', { fontStyle: 'bold' }).setOrigin(0.5);
    this.promptText = T(this, 0, 0, '', 24, '#ffffff', { fontStyle: 'bold' }).setOrigin(0, 0.5);
    this.promptHit = this.add.rectangle(0, 0, 10, 52, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    this.promptHit.on('pointerdown', (p) => { p.hudUsed = true; this.tweens.add({ targets: this.prompt, scale: { from: 0.9, to: 1 }, duration: 120 }); bus.emit('input:action'); });
    this.prompt.add([this.promptBg, this.promptKey, this.promptText, this.promptHit]);

    // ---------------- ride button (own vehicle)
    this.rideBtn = roundBtn(this, W - 70, H - 290, 40, '🚲', () => bus.emit('input:ride'), 0x00897b, 30).setVisible(false);

    // ---------------- fight HUD: ammo + fire button + hint
    this.ammoText = T(this, W / 2 - 96, H - 40, '', 22, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(1, 0.5).setVisible(false);
    this.ammoG = this.add.graphics().setVisible(false);
    this.ammo = { n: 8, max: 8, reloadAt: 0, reloadMs: 1100 };
    // draw / put away the pistol (G)
    this.gunBtn = roundBtn(this, W - 70, H - 400, 40, '', () => bus.emit('input:gun'), 0x4e342e, 20).setVisible(false);
    this.gunImg = this.add.image(0, -6, 'pistol').setScale(0.95);
    this.gunBtn.add(this.gunImg);
    // switch guns (when you own more than one)
    this.hornBtn = roundBtn(this, W - 170, H - 290, 30, 'হর্ন', () => this.scene.get('Town')?.rides?.horn(), 0x5d4037, 17).setVisible(false);
    this.swapBtn = roundBtn(this, W - 200, H - 400, 30, '🔁', () => this.scene.get('Town')?.combat?.switchGun(), 0x37474f, 22).setVisible(false);
    this.gunBtn.cap = T(this, 0, 54, '', 17, '#fff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    this.gunBtn.add(this.gunBtn.cap);
    this.fireBtn = roundBtn(this, W - 150, H - 170, 70, '', () => bus.emit('input:fire'), 0xc62828, 26).setVisible(false);
    this.fireBtn.add(this.add.image(0, -8, 'crosshair').setScale(1.1));
    this.fireBtn.add(T(this, 0, 40, S.fireBtn, 20, '#fff', { fontStyle: 'bold' }).setOrigin(0.5));
    this.fightHint = T(this, W / 2, H - 82, '', 20, '#ffe0b2', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5, align: 'center' }).setOrigin(0.5).setVisible(false);

    // ---------------- chase timer
    this.timer = T(this, W / 2, 20, '', 46, '#ffffff', { fontStyle: 'bold', stroke: '#b71c1c', strokeThickness: 8 }).setOrigin(0.5, 0).setVisible(false);

    // ---------------- edge arrow for the objective
    this.edge = this.add.container(0, 0).setVisible(false);
    this.edge.add([this.add.image(0, 0, 'edgearrow'), T(this, 0, 30, '', 16, '#fff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5)]);

    // ---------------- serving bar (counter mode)
    this.serveBar = this.add.container(W / 2, H - 70).setVisible(false);

    // ---------------- letterbox
    this.barTop = this.add.rectangle(0, -80, W, 80, 0x000000).setOrigin(0).setDepth(50);
    this.barBot = this.add.rectangle(0, H, W, 80, 0x000000).setOrigin(0).setDepth(50);

    this.bannerQueue = [];
    this.bannerBusy = false;

    const joy = settings.controls === 'joystick' || (settings.controls === 'auto' && this.touch);
    if (this.touch || joy) this.makeTouch(joy);

    this.refreshLevel();
    this.refreshMission();
    this.drawHearts(state.hearts);
    this.onClock(state.clock);
    if (ui.counter) this.setCounter(true);
    if (ui.cine) this.letterbox(true, true);

    listen(this, 'xp', () => this.refreshLevel());
    listen(this, 'levelup', (lv, fresh) => {
      sfx.levelUp();
      this.banner(tr(S.levelUp, { n: num(lv) }), '#80deea', 36);
      if (fresh?.length) this.banner(tr(S.newItems, { list: fresh.map((id) => tr(ITEMS[id].name)).join(', ') }), '#c5e1a5', 26);
      this.refreshLevel();
    });
    listen(this, 'mission:update', () => this.refreshMission());
    listen(this, 'money', () => { if (currentStep()?.type === 'money') this.refreshMission(); });
    listen(this, 'mission:start', (m) => this.missionCard(m));
    listen(this, 'hud:prompt', (t) => this.setPrompt(t));
    listen(this, 'toast', (t) => this.banner(tr(t), '#ffffff', 24));
    listen(this, 'clue', (c) => this.banner(tr(S.clueFound, { c: tr(c) }), '#ff8a80', 30));
    listen(this, 'clock', (m) => this.onClock(m));
    listen(this, 'cine', (on) => this.letterbox(on));
    listen(this, 'counter', (on) => this.setCounter(on));
    ['stocked', 'sold', 'sold:one', 'shop:ask', 'bought'].forEach((e) => listen(this, e, () => this.buildServeBar()));
    listen(this, 'shop:open', () => this.drawShopBtn());
    listen(this, 'mission:complete', () => this.drawShopBtn());
    listen(this, 'coins', (e) => this.flyCoins(e));
    listen(this, 'cam:follow', (f) => this.centerBtn.setVisible(!f));
    listen(this, 'ride', () => this.refreshRide());
    listen(this, 'vehicles', () => this.refreshRide());
    listen(this, 'hearts', (n) => this.drawHearts(n));
    listen(this, 'ammo', (n, max) => { this.ammo.n = n; this.ammo.max = max; this.ammo.reloadAt = 0; this.ammoText.setText(tr(S.ammo, { n: `${num(n)}/${num(max)}` })); });
    listen(this, 'reload', (on) => { if (on) { this.ammoText.setText(tr(S.reload)); this.ammo.reloadAt = this.time.now; } else this.ammo.reloadAt = 0; });
    listen(this, 'fight', (on, mode) => this.setFight(on, mode));
    listen(this, 'armed', (on, mode) => { if (mode === 'free' || !on) this.setFight(on || !!this.town?.combat?.active, on ? mode : this.town?.combat?.mode); });
    listen(this, 'chase:start', () => { this.timer.setVisible(true); });
    listen(this, 'chase:tick', (ms) => {
      const s = Math.ceil(ms / 1000);
      this.timer.setText(`${digits(Math.floor(s / 60))}:${digits(s % 60, 2)}`);
      this.timer.setColor(s <= 10 ? '#ff8a80' : '#ffffff');
      this.timer.setScale(s <= 10 ? 1 + Math.sin(this.time.now / 90) * 0.06 : 1);
    });
    listen(this, 'chase:end', () => this.timer.setVisible(false));
    this.refreshRide();
    if (this.town.combat?.active) this.setFight(true, this.town.combat.mode);
  }

  // ---------------------------------------------------------------- top-left
  refreshLevel() {
    const { lv, frac } = levelProgress();
    this.lvText.setText(tr(S.level, { n: num(lv) }));
    const g = this.xpBar;
    g.clear();
    g.fillStyle(0x000000, 0.5).fillRoundedRect(92, 40, 240, 9, 4);
    g.fillStyle(0x4dd0e1, 1).fillRoundedRect(92, 40, Math.max(6, 240 * Math.min(1, frac)), 9, 4);
  }

  drawShopBtn() {
    const c = this.shopBtn;
    c.removeAll(true);
    if (state.mission.index < 1) return;
    const open = state.shopOpen;
    const b = niceButton(this, 66, 0, 132, 50, open ? S.shopOpenTag : S.shopClosedTag, () => {
      if (ui.counter || ui.cine) return;
      setShopOpen(!state.shopOpen);
    }, open ? 0x2e7d32 : 0x8d1c1c, 17);
    c.add(b);
  }

  drawHearts(n) {
    const c = this.hearts;
    c.removeAll(true);
    for (let i = 0; i < 5; i++) c.add(this.add.image(i * 34, 0, i < n ? 'heart' : 'heart0').setOrigin(0, 0.5));
    c.setVisible(n < 5 || !!this.town.combat?.active);
    this.refreshMission();
  }

  refreshMission() {
    const m = currentMission();
    const g = this.objG;
    g.clear();
    this.objBar.clear();
    const top = this.hearts.visible ? 146 : 116;
    if (!m) {
      this.objTitle.setText(tr(S.moreSoon));
      this.objLines[0].setText(tr(S.moreSoonHint)).setColor('#ffffff');
      this.objLines[1].setText('');
      this.objLines[2].setText('');
    } else {
      this.objTitle.setText(tr(S.missionTitle, { n: num(m.num), t: tr(m.title) }));
      const cur = state.mission.step;
      const lines = [];
      if (cur > 0) lines.push({ t: `✓ ${tr(m.steps[cur - 1].text)}`, c: '#9ccc65' });
      lines.push({ t: `► ${stepLabel()}`, c: '#ffffff' });
      this.objLines.forEach((l, i) => l.setText(lines[i]?.t || '').setColor(lines[i]?.c || '#fff'));
    }
    this.objTitle.setY(top + 6);
    let h = 34;
    let y = top + 36;
    this.objLines.forEach((l) => { if (l.text) { l.setY(y); y += l.height + 2; h += l.height + 2; } });
    const st = currentStep();
    if (st?.type === 'money') {
      const f = Math.min(1, state.money / st.amount);
      this.objBar.fillStyle(0x000000, 0.5).fillRoundedRect(32, y + 4, 378, 12, 6);
      this.objBar.fillStyle(0xffd54f, 1).fillRoundedRect(32, y + 4, Math.max(8, 378 * f), 12, 6);
      h += 20;
    }
    g.fillStyle(0x000000, 0.3).fillRoundedRect(20, top + 5, 410, h + 8, 14);
    g.fillStyle(0x15121f, 0.72).fillRoundedRect(16, top, 410, h + 8, 14);
    g.lineStyle(2.5, 0xffd54f, 0.85).strokeRoundedRect(16, top, 410, h + 8, 14);
    g.fillStyle(0xe53935, 1).fillRoundedRect(16, top, 8, h + 8, { tl: 14, bl: 14, tr: 0, br: 0 });
  }

  onClock(min) {
    const h = Math.floor(min / 60) % 24;
    const mm = Math.floor(min % 60);
    const h12 = ((h + 11) % 12) + 1;
    const part = h < 5 || h >= 20 ? 0 : h < 12 ? 1 : h < 16 ? 2 : h < 18 ? 3 : 4;
    this.clockText.setText(tr(S.clockFmt, { part: tr(S.dayParts[part]), h: digits(h12), m: digits(mm, 2), d: num(state.day || 1) }));
  }

  // ---------------------------------------------------------------- prompt
  setPrompt(text) {
    this.promptValue = text;
    const show = !!text && !ui.counter && !this.town?.combat?.active;
    // (the prompt stays clickable while the gun is drawn outside a fight)
    this.prompt.setVisible(show);
    if (this.actionBtn) this.actionBtn.setAlpha(show || ui.counter ? 1 : 0.45);
    if (!show) return;
    const label = tr(text);
    if (this.prompt.visible && this.promptShown === label) return;
    this.promptShown = label;
    this.promptText.setText(label);
    const keyW = this.touch ? 0 : 40;
    const w = this.promptText.width + keyW + 48;
    const g = this.promptBg;
    g.clear();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 3, -24, w, 52, 26);
    g.fillStyle(0x2e7d32, 0.95).fillRoundedRect(-w / 2, -27, w, 52, 26);
    g.fillStyle(0xffffff, 0.15).fillRoundedRect(-w / 2 + 4, -24, w - 8, 22, 18);
    g.lineStyle(2.5, 0xffd54f, 1).strokeRoundedRect(-w / 2, -27, w, 52, 26);
    if (!this.touch) g.fillStyle(0xffd54f, 1).fillRoundedRect(-w / 2 + 12, -17, 30, 30, 7);
    this.promptKey.setVisible(!this.touch).setPosition(-w / 2 + 27, -2);
    this.promptText.setPosition(-w / 2 + 24 + keyW, -2);
    this.promptHit.setSize(w, 52).setPosition(0, -1);
    this.promptHit.input.hitArea.setTo(0, 0, w, 52);
    this.prompt.setScale(0.8);
    this.tweens.add({ targets: this.prompt, scale: 1, duration: 160, ease: 'Back.Out' });
  }

  refreshRide() {
    const town = this.town;
    const riding = town?.rides?.riding;
    const owns = Object.keys(state.vehicles || {}).length > 0;
    this.rideBtn.setVisible(!!(riding || owns) && !ui.counter && !town?.combat?.active && !ui.cine);
    const horn = !!town?.rides?.inCar?.() && !ui.cine && !ui.open;
    if (this.hornBtn.visible !== horn) this.hornBtn.setVisible(horn);
    this.rideBtn.label.setText(riding ? '⬇' : (state.vehicles?.car ? '🚗' : state.vehicles?.bike ? '🏍' : '🚲'));
  }

  // gun button + bullet icons + reload bar
  updateGunHud(time, town) {
    const cb = town.combat;
    const show = !!cb && state.guns.length > 0 && !cb.active && !ui.counter && !ui.cine && !ui.home && !town.rides?.hired;
    if (this.gunBtn.visible !== show) this.gunBtn.setVisible(show);
    if (cb) {
      const G = cb.st();
      if (this.gunImg.texture.key !== G.tex) this.gunImg.setTexture(G.tex).setScale(G.tex === 'dbarrel' ? 0.62 : 0.95);
      this.ammo.reloadMs = G.reload;
      const swap = state.guns.length > 1 && !ui.counter && !ui.cine && !ui.home && (cb.armed || show);
      if (this.swapBtn.visible !== swap) this.swapBtn.setVisible(swap);
    }
    const lbl = tr(cb?.drawn ? { bn: 'রাখো (G)', en: 'Hide (G)' } : { bn: 'বের করো (G)', en: 'Draw (G)' });
    const cap = this.touch ? lbl.replace(/ \(G\)/, '') : lbl;
    if (this.gunBtn.cap.text !== cap) this.gunBtn.cap.setText(cap);
    if (!this.ammoG.visible) return;
    const g = this.ammoG;
    const W = VW; const H = VH;
    g.clear();
    const { n, max } = this.ammo;
    const x0 = W / 2 - 80; const y = H - 40;
    g.fillStyle(0x000000, 0.45).fillRoundedRect(x0 - 10, y - 20, max * 20 + 16, 40, 12);
    for (let i = 0; i < max; i++) {
      const x = x0 + i * 20;
      const full = i < n;
      g.fillStyle(full ? 0xffc107 : 0x5d5d5d, full ? 1 : 0.6).fillRoundedRect(x, y - 13, 10, 26, { tl: 5, tr: 5, bl: 2, br: 2 });
      if (full) g.fillStyle(0xfff8e1, 0.8).fillRect(x + 2, y - 6, 2, 14);
    }
    if (this.ammo.reloadAt) {
      const f = Math.min(1, (this.time.now - this.ammo.reloadAt) / this.ammo.reloadMs);
      g.fillStyle(0x000000, 0.6).fillRoundedRect(x0 - 6, y + 22, max * 20 + 8, 8, 4);
      g.fillStyle(0x4fc3f7, 1).fillRoundedRect(x0 - 6, y + 22, (max * 20 + 8) * f, 8, 4);
    }
  }

  setFight(on, mode) {
    this.promptShown = null;
    this.setPrompt(this.promptValue);
    this.ammoText.setVisible(on);
    this.ammoG.setVisible(on);
    this.fireBtn.setVisible(on && this.touch);
    if (this.actionBtn) this.actionBtn.setVisible(!on && !ui.counter);
    this.fightHint.setVisible(on);
    if (this.hintTimer) { this.hintTimer.remove(); this.hintTimer = null; }
    if (on) {
      const free = mode === 'free';
      this.fightHint.setText(tr(this.touch
        ? (free ? { bn: '"গুলি" চাপো · জয়স্টিকে হাঁটো · বন্দুক রাখতে বন্দুক-বোতাম', en: 'Press "Fire" · walk with the joystick · gun button to put it away' }
          : { bn: 'শত্রুর ওপর ট্যাপ করো বা "গুলি" চাপো · জয়স্টিকে সরে যাও', en: 'Tap enemies or press "Fire" · dodge with the joystick' })
        : (free ? { bn: 'মাউসে নিশানা, ক্লিক = গুলি · WASD-এ হাঁটো · G = বন্দুক রাখো · R = রিলোড', en: 'Aim with the mouse, click = shoot · WASD to walk · G = put gun away · R = reload' }
          : { bn: 'মাউসে নিশানা, ক্লিক = গুলি · WASD বা ডান-ক্লিকে সরে যাও · R = রিলোড', en: 'Aim with the mouse, click = shoot · WASD or right-click to move · R = reload' })));
      if (mode !== 'practice') this.hintTimer = this.time.delayedCall(4500, () => this.fightHint.setVisible(false));
    }
    this.drawHearts(state.hearts);
    this.refreshRide();
  }

  // ---------------------------------------------------------------- banners & cards
  banner(text, color, size) {
    this.bannerQueue.push({ text, color, size });
    if (!this.bannerBusy) this.nextBanner();
  }

  nextBanner() {
    const b = this.bannerQueue.shift();
    if (!b) { this.bannerBusy = false; return; }
    this.bannerBusy = true;
    const t = T(this, VW / 2, 300, b.text, b.size, b.color, { fontStyle: 'bold', stroke: '#000', strokeThickness: 8, align: 'center', wordWrap: { width: 1000 } })
      .setOrigin(0.5).setAlpha(0).setScale(0.6);
    this.tweens.chain({
      targets: t,
      tweens: [{ alpha: 1, scale: 1, duration: 260, ease: 'Back.Out' }, { alpha: 1, duration: 1500 }, { alpha: 0, y: 270, duration: 300 }],
      onComplete: () => { t.destroy(); this.nextBanner(); },
    });
  }

  missionCard(m) {
    const W = VW;
    sfx.missionStart();
    const c = this.add.container(-W, 250).setDepth(60);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.78).fillRect(0, 0, W, 196);
    g.fillStyle(0xe53935, 1).fillRect(0, 0, W, 6).fillRect(0, 190, W, 6);
    c.add(g);
    c.add(T(this, 120, 14, tr(S.missionN, { n: num(m.num) }), 28, '#ff5252', { fontStyle: 'bold' }));
    c.add(T(this, 118, 44, tr(m.title), 60, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }));
    c.add(T(this, 122, 146, tr(m.brief), 23, '#ffe0b2', { wordWrap: { width: W - 200 } }));
    // "previously..." recap strip above the card
    if (m.recap) {
      const r = this.add.container(0, -112);
      const rg = this.add.graphics();
      rg.fillStyle(0x3e2723, 0.88).fillRect(0, 0, W, 104);
      rg.fillStyle(0xffcc80, 1).fillRect(0, 100, W, 4);
      r.add(rg);
      r.add(T(this, 120, 14, tr(m.recap), 22, '#ffe0b2', { fontStyle: 'italic', wordWrap: { width: W - 240 } }));
      c.add(r);
    }
    const hold = m.recap ? 5200 : 2300;
    this.tweens.chain({
      targets: c,
      tweens: [{ x: 0, duration: 420, ease: 'Cubic.Out' }, { x: 0, duration: hold }, { x: W, duration: 380, ease: 'Cubic.In' }],
      onComplete: () => { c.destroy(); bus.emit('card:done'); },
    });
  }

  letterbox(on, instant = false) {
    const H = VH;
    const d = instant ? 0 : 400;
    this.tweens.add({ targets: this.barTop, y: on ? 0 : -80, duration: d, ease: 'Cubic.Out' });
    this.tweens.add({ targets: this.barBot, y: on ? H - 80 : H, duration: d, ease: 'Cubic.Out' });
    this.tweens.add({ targets: this.root, alpha: on ? 0 : 1, duration: instant ? 0 : 300 });
    if (this.touchRoot) this.touchRoot.setVisible(!on);
    [this.mapBtn, this.menuBtn].forEach((b) => b.setVisible(!on));
    this.refreshRide();
  }

  flyCoins(e) {
    const cam = this.town.cameras.main;
    const sx = (e.x - cam.worldView.x) * cam.zoom / R;
    const sy = (e.y - cam.worldView.y) * cam.zoom / R;
    for (let i = 0; i < e.n; i++) {
      const c = this.add.image(sx, sy, 'icon_coin').setScale(0.6).setDepth(70);
      const mx = sx + Phaser.Math.Between(-60, 60);
      const my = sy + Phaser.Math.Between(-80, -20);
      this.tweens.chain({
        targets: c,
        tweens: [
          { x: mx, y: my, duration: 220, ease: 'Quad.Out' },
          { x: this.coinTarget.x, y: this.coinTarget.y, scale: 0.4, duration: 520, delay: i * 45, ease: 'Quad.In' },
        ],
        onComplete: () => { c.destroy(); if (i % 2 === 0) sfx.coin(); this.tweens.add({ targets: this.moneyText, scale: { from: 1.25, to: 1 }, duration: 160 }); },
      });
    }
  }

  // ---------------------------------------------------------------- counter (serving) mode
  setCounter(on) {
    this.serveBar.setVisible(on);
    if (on) this.buildServeBar();
    this.promptShown = null;
    this.setPrompt(on ? null : this.promptValue);
    this.refreshRide();
  }

  buildServeBar() {
    if (!ui.counter) return;
    const c = this.serveBar;
    c.removeAll(true);
    const ids = unlocked();
    const want = this.town.shop?.current()?.want || [];
    const perRow = ids.length > 4 ? Math.ceil(ids.length / 2) : ids.length;
    const rows = Math.ceil(ids.length / perRow);
    const bw = ids.length > 4 ? 136 : 156;
    const bh = rows > 1 ? 64 : 84;
    const side = 140;
    const total = perRow * (bw + 10) + side * 2 + 20;
    const barH = rows * (bh + 8) + 12;
    c.setY(VH - barH / 2 - 14);
    const g = this.add.graphics();
    g.fillStyle(0x15121f, 0.92).fillRoundedRect(-total / 2 - 8, -barH / 2, total + 16, barH, 18);
    g.lineStyle(3, 0xffd54f, 1).strokeRoundedRect(-total / 2 - 8, -barH / 2, total + 16, barH, 18);
    c.add(g);
    c.add(T(this, 0, -barH / 2 - 26, S.serveHint, 22, '#fff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
    const x0 = -total / 2 + side + 10;
    ids.forEach((id, i) => {
      const col = i % perRow; const row = Math.floor(i / perRow);
      const x = x0 + col * (bw + 10) + bw / 2;
      const y = -barH / 2 + 6 + row * (bh + 8) + bh / 2;
      const n = state.shelf[id] || 0;
      const wanted = want.includes(id);
      const b = this.add.container(x, y);
      const bg = this.add.graphics();
      bg.fillStyle(n ? (wanted ? 0x43a047 : 0x2e7d32) : 0x424242, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
      bg.lineStyle(wanted ? 4 : 2.5, wanted ? 0xffd54f : 0x000000, wanted ? 1 : 0.5).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
      b.add(bg);
      b.add(this.add.image(-bw / 2 + 28, 0, `icon_${id}`).setScale(rows > 1 ? 0.55 : 0.7).setAlpha(n ? 1 : 0.4));
      b.add(T(this, -bw / 2 + 54, -bh / 2 + 4, ITEMS[id].name, rows > 1 ? 17 : 19, '#fff', { fontStyle: 'bold' }));
      b.add(T(this, -bw / 2 + 54, bh / 2 - 26, tr(S.pieces, { n: num(n) }), 16, n ? '#c8e6c9' : '#ff8a80'));
      if (!this.touch) b.add(T(this, bw / 2 - 14, -bh / 2 + 2, digits(i + 1), 15, '#ffd54f', { fontStyle: 'bold' }));
      const hit = this.add.rectangle(0, 0, bw, bh, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (p) => { p.hudUsed = true; this.tweens.add({ targets: b, scale: { from: 0.9, to: 1 }, duration: 120 }); bus.emit('serve', id); });
      b.add(hit);
      c.add(b);
    });
    // "নেই" (sold out) on the left, stand up on the right
    const mk = (x, label, color, evt) => {
      const lb = this.add.container(x, 0);
      const lg = this.add.graphics();
      lg.fillStyle(color, 1).fillRoundedRect(-side / 2, -barH / 2 + 8, side, barH - 16, 14).lineStyle(2.5, 0x000000, 0.5).strokeRoundedRect(-side / 2, -barH / 2 + 8, side, barH - 16, 14);
      lb.add(lg);
      lb.add(T(this, 0, 0, label, 20, '#fff', { fontStyle: 'bold', align: 'center' }).setOrigin(0.5));
      const lh = this.add.rectangle(0, 0, side, barH - 16, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      lh.on('pointerdown', (p) => { p.hudUsed = true; this.tweens.add({ targets: lb, scale: { from: 0.9, to: 1 }, duration: 120 }); bus.emit(evt); });
      lb.add(lh);
      c.add(lb);
    };
    mk(-total / 2 + side / 2, `${tr(S.notHave)}${this.touch ? '' : '\n(N)'}`, 0x6d4c41, 'serve:none');
    mk(total / 2 - side / 2, `${tr(S.standUp)}${this.touch ? '' : '\n(Esc)'}`, 0xc62828, 'counter:leave');
  }

  // ---------------------------------------------------------------- touch: joystick + use/run buttons
  makeTouch(joy) {
    const W = VW; const H = VH;
    this.input.addPointer(2);
    this.touchRoot = this.add.container(0, 0);
    const R = 80;
    const rest = { x: 190, y: H - 180 };
    const base = this.add.circle(rest.x, rest.y, R, 0xffffff, 0.14).setStrokeStyle(4, 0xffffff, 0.45).setVisible(joy);
    const thumb = this.add.circle(rest.x, rest.y, 34, 0xffffff, 0.5).setVisible(joy);
    this.actionBtn = this.add.container(W - 140, H - 150);
    this.actionBtn.add([this.add.circle(0, 0, 66, 0xffd54f, 0.92).setStrokeStyle(4, 0x1e1a2b, 0.6), T(this, 0, 0, S.actionBtn, 28, '#1e1a2b', { fontStyle: 'bold' }).setOrigin(0.5)]);
    this.actionBtn.setAlpha(0.45);
    this.runBtn = this.add.container(W - 290, H - 95);
    this.runBtn.add([this.add.circle(0, 0, 50, 0x4fc3f7, 0.85).setStrokeStyle(4, 0x1e1a2b, 0.6), T(this, 0, 0, S.runBtn, 24, '#1e1a2b', { fontStyle: 'bold' }).setOrigin(0.5)]);
    this.touchRoot.add([base, thumb, this.actionBtn, this.runBtn]);
    let joyId = null;
    let runId = null;
    const reset = () => { joyId = null; pad.x = 0; pad.y = 0; base.setPosition(rest.x, rest.y).setAlpha(0.7); thumb.setPosition(rest.x, rest.y).setAlpha(0.7); };
    this.input.on('pointerdown', (p0) => {
      const p = { ...sp(p0), id: p0.id, set hudUsed(v) { p0.hudUsed = v; } };
      if (ui.open || ui.cine || !this.touchRoot.visible) return;
      const fightOn = this.fireBtn.visible;
      if (!fightOn && this.actionBtn.visible && Phaser.Math.Distance.Between(p.x, p.y, this.actionBtn.x, this.actionBtn.y) < 80) {
        p.hudUsed = true;
        this.tweens.add({ targets: this.actionBtn, scale: { from: 0.86, to: 1 }, duration: 120 });
        bus.emit('input:action');
        return;
      }
      if (this.runBtn.visible && Phaser.Math.Distance.Between(p.x, p.y, this.runBtn.x, this.runBtn.y) < 62) {
        p.hudUsed = true;
        runId = p.id; this.runBtn.setScale(0.9); bus.emit('input:run', true); return;
      }
      // joystick only from the lower-left corner, so the rest of the screen can tap-to-walk and drag the camera
      // the whole left side of the screen (below the cards) starts the stick
      if (joy && joyId === null && !ui.counter && !p0.hudUsed && p.x < W * 0.42 && p.y > H * 0.36) {
        p.hudUsed = true; joyId = p.id;
        base.setPosition(Phaser.Math.Clamp(p.x, R + 10, W * 0.42), Phaser.Math.Clamp(p.y, H * 0.36, H - R - 10));
        thumb.setPosition(p.x, p.y);
        base.setAlpha(1); thumb.setAlpha(1);
        stick(p);
      }
    });
    // floating stick: if the thumb goes past the ring, the ring slides after it,
    // so a long drag never gets "stuck" and turning back answers at once
    const stick = (p) => {
      let dx = p.x - base.x; let dy = p.y - base.y;
      let dist = Math.hypot(dx, dy);
      if (dist > R) {
        base.setPosition(p.x - (dx / dist) * R, p.y - (dy / dist) * R);
        dx = p.x - base.x; dy = p.y - base.y; dist = R;
      }
      thumb.setPosition(base.x + dx, base.y + dy);
      // small dead zone, full speed well before the edge
      const k = dist < 8 ? 0 : Math.min(1, (dist - 8) / (R * 0.7));
      const a = Math.atan2(dy, dx);
      pad.x = Math.cos(a) * k; pad.y = Math.sin(a) * k;
    };
    this.input.on('pointermove', (p0) => {
      if (p0.id !== joyId) return;
      // a touch that ended without an "up" (e.g. it slid off the screen edge) must not keep walking
      if (!p0.isDown) { reset(); return; }
      stick({ ...sp(p0), id: p0.id });
    });
    const up = (p) => {
      if (p.id === joyId) reset();
      if (p.id === runId) { runId = null; this.runBtn.setScale(1); bus.emit('input:run', false); }
    };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    listen(this, 'ui:opened', reset);
    listen(this, 'counter', (on) => { this.actionBtn.setVisible(!on); this.runBtn.setVisible(!on); });
    listen(this, 'fight', (on) => this.actionBtn.setVisible(!on && !this.town?.combat?.drawn));
    this.events.once('shutdown', () => { pad.x = 0; pad.y = 0; });
  }

  // ---------------------------------------------------------------- per frame
  update(time) {
    // money counter rolls toward the real value
    if (this.shownMoney !== state.money) {
      const d = state.money - this.shownMoney;
      this.shownMoney += Math.abs(d) < 2 ? d : Math.ceil(Math.abs(d) * 0.12) * Math.sign(d);
      this.moneyText.setText(money(this.shownMoney));
    } else if (!this.moneyText.text) this.moneyText.setText(money(this.shownMoney));

    const town = this.town;
    if (!town || !town.pa) return;
    this.updateGunHud(time, town);
    // minimap: slide the map so you are in the middle
    const g = this.mmDots;
    g.clear();
    const { x: mx, y: my, w: mw, h: mh, k } = this.mm;
    const ox = mx + mw / 2 - town.pa.x * k;
    const oy = my + mh / 2 - town.pa.y * k;
    this.miniImg.setPosition(ox, oy);
    const P = (wx, wy) => [ox + wx * k, oy + wy * k];
    const inMini = ([x, y], m = 6) => x > mx - m && x < mx + mw + m && y > my - m && y < my + mh + m;
    // GPS route
    const route = town.gps?.line;
    if (route && route.length > 1) {
      g.lineStyle(7, 0x1a56c4, 1).beginPath();
      route.forEach(([wx, wy], i) => { const [x, y] = P(wx, wy); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokePath();
      g.lineStyle(4, 0x4c8df6, 1).beginPath();
      route.forEach(([wx, wy], i) => { const [x, y] = P(wx, wy); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokePath();
      const [ex, ey] = P(town.gps.x, town.gps.y);
      g.fillStyle(0xd93025, 1).fillCircle(ex, ey - 6, 5.5).fillTriangle(ex - 4.5, ey - 4, ex + 4.5, ey - 4, ex, ey + 3);
    }
    // places (small pins)
    for (const pl of this.mmPlaces || []) {
      const q = P(pl.x, pl.y);
      if (!inMini(q)) continue;
      g.fillStyle(0xffffff, 1).fillCircle(q[0], q[1], 3.8);
      g.fillStyle(pl.id.startsWith('bus') || pl.id === 'terminal' ? 0x1a73e8 : 0xe37400, 1).fillCircle(q[0], q[1], 2.4);
    }
    const tgt = town.objectiveTarget ? town.objectiveTarget() : null;
    if (tgt) {
      let [tx, ty] = P(tgt.x, tgt.y);
      const inside = inMini([tx, ty], -6);
      tx = Phaser.Math.Clamp(tx, mx + 8, mx + mw - 8); ty = Phaser.Math.Clamp(ty, my + 8, my + mh - 8);
      const pulse = (inside ? 6 : 5) + Math.sin(time / 150) * 1.5;
      g.fillStyle(0xffd54f, 1).fillCircle(tx, ty, pulse);
      g.lineStyle(1.5, 0x000000, 1).strokeCircle(tx, ty, pulse);
    }
    // you: blue dot with a little heading cone
    const cx = mx + mw / 2; const cy = my + mh / 2;
    const f = town.pa.facing; const fl = town.pa.spr.flipX;
    const a = f === 'up' ? -Math.PI / 2 : f === 'down' ? Math.PI / 2 : fl ? 0 : Math.PI;
    g.fillStyle(0x4c8df6, 0.25).slice(cx, cy, 20, a - 0.6, a + 0.6).fillPath();
    g.fillStyle(0xffffff, 1).fillCircle(cx, cy, 7);
    g.fillStyle(0x1a73e8, 1).fillCircle(cx, cy, 5);
    const v = town.cameras.main.worldView;

    // edge arrow when the objective is off screen
    if (tgt && !ui.cine) {
      const inView = tgt.x > v.x + 30 && tgt.x < v.right - 30 && tgt.y > v.y + 30 && tgt.y < v.bottom - 30;
      this.edge.setVisible(!inView);
      if (!inView) {
        const cx = v.centerX; const cy = v.centerY;
        const a = Math.atan2(tgt.y - cy, tgt.x - cx);
        const W = VW; const H = VH;
        const ex = Phaser.Math.Clamp(W / 2 + Math.cos(a) * 1000, 50, W - 50);
        const ey = Phaser.Math.Clamp(H / 2 + Math.sin(a) * 1000, 240, H - 60);
        this.edge.setPosition(ex, ey);
        this.edge.list[0].setRotation(a);
        const dist = Phaser.Math.Distance.Between(town.pa.x, town.pa.y, tgt.x, tgt.y) / 10;
        this.edge.list[1].setText(tr(S.metres, { n: num(Math.round(dist)) }));
        this.edge.setScale(1 + Math.sin(time / 180) * 0.06);
      }
    } else this.edge.setVisible(false);
  }
}
