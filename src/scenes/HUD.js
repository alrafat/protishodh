import Phaser from 'phaser';
import { BN, taka, bnNum, NAMES } from '../data/bn.js';
import { ITEMS } from '../data/items.js';
import { WORLD } from '../data/map.js';
import { MINIMAP_SCALE } from '../art/index.js';
import { T } from '../ui/widgets.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui } from '../systems/save.js';
import { pad, wantsTouchUI } from '../systems/controls.js';
import { sfx, toggleMute, isMuted } from '../systems/audio.js';
import { currentMission, stepLabel, levelProgress } from '../systems/missions.js';

const GOLD = '#ffd54f';

function panel(scene, x, y, w, h, alpha = 0.72) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 4, y + 5, w, h, 14);
  g.fillStyle(0x15121f, alpha).fillRoundedRect(x, y, w, h, 14);
  g.lineStyle(2.5, 0xffd54f, 0.85).strokeRoundedRect(x, y, w, h, 14);
  return g;
}

function dayPart(min) {
  const h = Math.floor(min / 60);
  if (h < 5) return 'রাত';
  if (h < 12) return 'সকাল';
  if (h < 16) return 'দুপুর';
  if (h < 18) return 'বিকাল';
  if (h < 20) return 'সন্ধ্যা';
  return 'রাত';
}

export class HUD extends Phaser.Scene {
  constructor() { super('HUD'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.town = this.scene.get('Town');
    this.touch = wantsTouchUI(this.game);
    this.root = this.add.container(0, 0);

    // ---------------- player card
    const card = this.add.container(16, 14);
    card.add(panel(this, 0, 0, 350, 92));
    card.add(this.add.image(46, 46, 'face_raju').setScale(0.44));
    card.add(T(this, 92, 2, NAMES.raju, 26, '#ffffff', { fontStyle: 'bold' }));
    this.lvText = T(this, 175, 9, '', 17, '#1e1a2b', { fontStyle: 'bold', backgroundColor: GOLD, padding: { x: 8, y: 3 } });
    card.add(this.lvText);
    this.xpBar = this.add.graphics();
    card.add(this.xpBar);
    card.add(this.add.image(104, 68, 'icon_coin').setScale(0.62));
    this.moneyText = T(this, 122, 51, '', 26, GOLD, { fontStyle: 'bold' });
    card.add(this.moneyText);
    this.shownMoney = state.money;
    this.root.add(card);
    this.coinTarget = { x: 16 + 104, y: 14 + 68 };

    // ---------------- objective tracker
    this.objG = this.add.graphics();
    this.objTitle = T(this, 32, 116, '', 21, GOLD, { fontStyle: 'bold' });
    this.objLines = [0, 1, 2].map((i) => T(this, 32, 148 + i * 30, '', 19, '#fff', { wordWrap: { width: 380, useAdvancedWrap: true } }));
    this.root.add([this.objG, this.objTitle, ...this.objLines]);

    // ---------------- minimap + clock
    const mw = WORLD.w * MINIMAP_SCALE;
    const mh = WORLD.h * MINIMAP_SCALE;
    const mx = W - mw - 18;
    const my = 16;
    this.mm = { x: mx, y: my, w: mw, h: mh };
    this.add.graphics().fillStyle(0x000000, 0.35).fillRoundedRect(mx - 4, my - 4 + 5, mw + 8, mh + 8, 10)
      .fillStyle(0x15121f, 1).fillRoundedRect(mx - 5, my - 5, mw + 10, mh + 10, 10);
    this.add.image(mx, my, 'minimap').setOrigin(0);
    this.add.graphics().lineStyle(3, 0xffd54f, 0.9).strokeRoundedRect(mx - 5, my - 5, mw + 10, mh + 10, 10);
    this.mmDots = this.add.graphics();
    this.clockText = T(this, mx + mw, my + mh + 10, '', 20, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(1, 0);
    this.muteBtn = T(this, mx - 16, my + 4, isMuted() ? '🔇' : '🔊', 26, '#fff').setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => { const m = toggleMute(); this.muteBtn.setText(m ? '🔇' : '🔊'); });

    // ---------------- prompt
    this.prompt = this.add.container(W / 2, H - 118).setVisible(false);
    this.promptBg = this.add.graphics();
    this.promptKey = T(this, 0, 0, 'E', 22, '#1e1a2b', { fontStyle: 'bold' }).setOrigin(0.5);
    this.promptText = T(this, 0, 0, '', 24, '#ffffff', { fontStyle: 'bold' }).setOrigin(0, 0.5);
    this.prompt.add([this.promptBg, this.promptKey, this.promptText]);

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

    if (this.touch) this.makeTouch();

    this.refreshLevel();
    this.refreshMission();
    this.onClock(state.clock);

    listen(this, 'money', () => {});
    listen(this, 'xp', () => this.refreshLevel());
    listen(this, 'levelup', (lv) => { sfx.levelUp(); this.banner(`লেভেল আপ! সম্মান লেভেল ${bnNum(lv)}`, '#80deea', 36); this.refreshLevel(); });
    listen(this, 'mission:update', () => this.refreshMission());
    listen(this, 'mission:start', (m) => this.missionCard(m));
    listen(this, 'hud:prompt', (t) => this.setPrompt(t));
    listen(this, 'toast', (t) => this.banner(t, '#ffffff', 24));
    listen(this, 'clue', (c) => this.banner(`নতুন ক্লু পাওয়া গেছে: ${c}`, '#ff8a80', 30));
    listen(this, 'clock', (m) => this.onClock(m));
    listen(this, 'cine', (on) => this.letterbox(on));
    listen(this, 'counter', (on) => this.setCounter(on));
    listen(this, 'stocked', () => this.buildServeBar());
    listen(this, 'sold', () => this.buildServeBar());
    listen(this, 'coins', (e) => this.flyCoins(e));
    listen(this, 'chase:start', () => { this.timer.setVisible(true); });
    listen(this, 'chase:tick', (ms) => {
      const s = Math.ceil(ms / 1000);
      this.timer.setText(`${bnNum(Math.floor(s / 60))}:${bnNum(s % 60).padStart(2, '০')}`);
      this.timer.setColor(s <= 10 ? '#ff8a80' : '#ffffff');
      this.timer.setScale(s <= 10 ? 1 + Math.sin(this.time.now / 90) * 0.06 : 1);
    });
    listen(this, 'chase:end', () => this.timer.setVisible(false));
  }

  // ---------------------------------------------------------------- top-left
  refreshLevel() {
    const { lv, frac } = levelProgress();
    this.lvText.setText(`লেভেল ${bnNum(lv)}`);
    const g = this.xpBar;
    g.clear();
    g.fillStyle(0x000000, 0.5).fillRoundedRect(92, 40, 240, 9, 4);
    g.fillStyle(0x4dd0e1, 1).fillRoundedRect(92, 40, Math.max(6, 240 * Math.min(1, frac)), 9, 4);
  }

  refreshMission() {
    const m = currentMission();
    const g = this.objG;
    g.clear();
    if (!m) {
      this.objTitle.setText(BN.hud.moreSoon);
      this.objLines[0].setText(BN.hud.moreSoonHint).setColor('#ffffff');
      this.objLines[1].setText('');
      this.objLines[2].setText('');
    } else {
      this.objTitle.setText(`মিশন ${bnNum(m.num)} · ${m.title}`);
      const cur = state.mission.step;
      const lines = [];
      if (cur > 0) lines.push({ t: `✓ ${m.steps[cur - 1].text.replace(/[:：]\s*$/, '')}`, c: '#9ccc65' });
      lines.push({ t: `► ${stepLabel()}`, c: '#ffffff' });
      this.objLines.forEach((l, i) => l.setText(lines[i]?.t || '').setColor(lines[i]?.c || '#fff'));
    }
    let h = 44;
    let y = 148;
    this.objLines.forEach((l) => { if (l.text) { l.setY(y); y += l.height + 2; h += l.height + 2; } });
    g.fillStyle(0x000000, 0.3).fillRoundedRect(20, 115, 410, h + 4, 14);
    g.fillStyle(0x15121f, 0.72).fillRoundedRect(16, 110, 410, h + 4, 14);
    g.lineStyle(2.5, 0xffd54f, 0.85).strokeRoundedRect(16, 110, 410, h + 4, 14);
    g.fillStyle(0xe53935, 1).fillRoundedRect(16, 110, 8, h + 4, { tl: 14, bl: 14, tr: 0, br: 0 });
  }

  onClock(min) {
    const h = Math.floor(min / 60);
    const mm = Math.floor(min % 60);
    const h12 = ((h + 11) % 12) + 1;
    this.clockText.setText(`${dayPart(min)} ${bnNum(h12)}:${bnNum(mm).padStart(2, '০')} · দিন ${bnNum(state.day || 1)}`);
  }

  // ---------------------------------------------------------------- prompt
  setPrompt(text) {
    const show = !!text && !ui.counter;
    this.prompt.setVisible(show);
    if (this.actionBtn) this.actionBtn.setAlpha(show || ui.counter ? 1 : 0.45);
    if (!show) return;
    this.promptText.setText(text);
    const keyW = this.touch ? 0 : 40;
    const w = this.promptText.width + keyW + 40;
    const g = this.promptBg;
    g.clear();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 3, -24, w, 50, 25);
    g.fillStyle(0x15121f, 0.88).fillRoundedRect(-w / 2, -27, w, 50, 25);
    g.lineStyle(2.5, 0xffd54f, 1).strokeRoundedRect(-w / 2, -27, w, 50, 25);
    if (!this.touch) g.fillStyle(0xffd54f, 1).fillRoundedRect(-w / 2 + 12, -17, 30, 30, 7);
    this.promptKey.setVisible(!this.touch).setPosition(-w / 2 + 27, -2);
    this.promptText.setPosition(-w / 2 + 20 + keyW, -2);
    this.prompt.setScale(0.8);
    this.tweens.add({ targets: this.prompt, scale: 1, duration: 160, ease: 'Back.Out' });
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
    const t = T(this, this.scale.width / 2, 300, b.text, b.size, b.color, { fontStyle: 'bold', stroke: '#000', strokeThickness: 8 })
      .setOrigin(0.5).setAlpha(0).setScale(0.6);
    this.tweens.chain({
      targets: t,
      tweens: [{ alpha: 1, scale: 1, duration: 260, ease: 'Back.Out' }, { alpha: 1, duration: 1300 }, { alpha: 0, y: 270, duration: 300 }],
      onComplete: () => { t.destroy(); this.nextBanner(); },
    });
  }

  missionCard(m) {
    const { width: W } = this.scale;
    sfx.missionStart();
    const c = this.add.container(-W, 250).setDepth(60);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.78).fillRect(0, 0, W, 196);
    g.fillStyle(0xe53935, 1).fillRect(0, 0, W, 6).fillRect(0, 190, W, 6);
    c.add(g);
    c.add(T(this, 120, 14, `মিশন ${bnNum(m.num)}`, 28, '#ff5252', { fontStyle: 'bold' }));
    c.add(T(this, 118, 44, m.title, 60, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }));
    c.add(T(this, 122, 146, m.brief || '', 23, '#ffe0b2'));
    this.tweens.chain({
      targets: c,
      tweens: [{ x: 0, duration: 420, ease: 'Cubic.Out' }, { x: 0, duration: 2300 }, { x: W, duration: 380, ease: 'Cubic.In' }],
      onComplete: () => { c.destroy(); bus.emit('card:done'); },
    });
  }

  letterbox(on) {
    const H = this.scale.height;
    this.tweens.add({ targets: this.barTop, y: on ? 0 : -80, duration: 400, ease: 'Cubic.Out' });
    this.tweens.add({ targets: this.barBot, y: on ? H - 80 : H, duration: 400, ease: 'Cubic.Out' });
    this.tweens.add({ targets: this.root, alpha: on ? 0 : 1, duration: 300 });
    if (this.touchRoot) this.touchRoot.setVisible(!on);
  }

  flyCoins(e) {
    const cam = this.town.cameras.main;
    const sx = e.x - cam.worldView.x;
    const sy = e.y - cam.worldView.y;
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
    this.setPrompt(on ? null : null);
  }

  buildServeBar() {
    if (!ui.counter) return;
    const c = this.serveBar;
    c.removeAll(true);
    const ids = state.unlocked;
    const bw = 150;
    const total = ids.length * (bw + 12) + 190;
    const g = this.add.graphics();
    g.fillStyle(0x15121f, 0.9).fillRoundedRect(-total / 2 - 12, -52, total + 24, 104, 18);
    g.lineStyle(3, 0xffd54f, 1).strokeRoundedRect(-total / 2 - 12, -52, total + 24, 104, 18);
    c.add(g);
    c.add(T(this, 0, -84, 'কাস্টমার যা চায়, সেটা দাও!', 22, '#fff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
    ids.forEach((id, i) => {
      const x = -total / 2 + i * (bw + 12) + bw / 2;
      const n = state.shelf[id] || 0;
      const b = this.add.container(x, 0);
      const bg = this.add.graphics();
      bg.fillStyle(n ? 0x2e7d32 : 0x424242, 1).fillRoundedRect(-bw / 2, -42, bw, 84, 14);
      bg.lineStyle(2.5, 0x000000, 0.5).strokeRoundedRect(-bw / 2, -42, bw, 84, 14);
      b.add(bg);
      b.add(this.add.image(-bw / 2 + 34, -2, `icon_${id}`).setScale(0.72).setAlpha(n ? 1 : 0.4));
      b.add(T(this, -bw / 2 + 64, -30, ITEMS[id].name, 20, '#fff', { fontStyle: 'bold' }));
      b.add(T(this, -bw / 2 + 64, 2, `${bnNum(n)}টা`, 18, n ? '#c8e6c9' : '#bbb'));
      if (!this.touch) b.add(T(this, bw / 2 - 18, -32, bnNum(i + 1), 16, '#ffd54f', { fontStyle: 'bold' }));
      const hit = this.add.rectangle(0, 0, bw, 84, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { this.tweens.add({ targets: b, scale: { from: 0.9, to: 1 }, duration: 120 }); bus.emit('serve', id); });
      b.add(hit);
      c.add(b);
    });
    const lx = total / 2 - 85;
    const lb = this.add.container(lx, 0);
    const lg = this.add.graphics();
    lg.fillStyle(0xc62828, 1).fillRoundedRect(-85, -42, 170, 84, 14).lineStyle(2.5, 0x000000, 0.5).strokeRoundedRect(-85, -42, 170, 84, 14);
    lb.add(lg);
    lb.add(T(this, 0, -2, this.touch ? 'উঠে দাঁড়াও' : 'উঠে দাঁড়াও\n(Esc)', 20, '#fff', { fontStyle: 'bold', align: 'center' }).setOrigin(0.5));
    const lh = this.add.rectangle(0, 0, 170, 84, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    lh.on('pointerdown', () => bus.emit('counter:leave'));
    lb.add(lh);
    c.add(lb);
  }

  // ---------------------------------------------------------------- touch
  makeTouch() {
    const { width: W, height: H } = this.scale;
    this.input.addPointer(2);
    this.touchRoot = this.add.container(0, 0);
    const R = 72;
    const rest = { x: 170, y: H - 170 };
    const base = this.add.circle(rest.x, rest.y, R, 0xffffff, 0.14).setStrokeStyle(4, 0xffffff, 0.45);
    const thumb = this.add.circle(rest.x, rest.y, 34, 0xffffff, 0.5);
    this.actionBtn = this.add.container(W - 140, H - 150);
    this.actionBtn.add([this.add.circle(0, 0, 66, 0xffd54f, 0.92).setStrokeStyle(4, 0x1e1a2b, 0.6), T(this, 0, 0, BN.actionBtn, 28, '#1e1a2b', { fontStyle: 'bold' }).setOrigin(0.5)]);
    this.actionBtn.setAlpha(0.45);
    this.runBtn = this.add.container(W - 290, H - 95);
    this.runBtn.add([this.add.circle(0, 0, 50, 0x4fc3f7, 0.85).setStrokeStyle(4, 0x1e1a2b, 0.6), T(this, 0, 0, 'দৌড়', 24, '#1e1a2b', { fontStyle: 'bold' }).setOrigin(0.5)]);
    this.touchRoot.add([base, thumb, this.actionBtn, this.runBtn]);
    let joyId = null;
    let runId = null;
    const reset = () => { joyId = null; pad.x = 0; pad.y = 0; base.setPosition(rest.x, rest.y); thumb.setPosition(rest.x, rest.y); };
    this.input.on('pointerdown', (p) => {
      if (ui.open) return;
      if (Phaser.Math.Distance.Between(p.x, p.y, this.actionBtn.x, this.actionBtn.y) < 80) {
        this.tweens.add({ targets: this.actionBtn, scale: { from: 0.86, to: 1 }, duration: 120 });
        bus.emit('input:action');
        return;
      }
      if (Phaser.Math.Distance.Between(p.x, p.y, this.runBtn.x, this.runBtn.y) < 62) {
        runId = p.id; this.runBtn.setScale(0.9); bus.emit('input:run', true); return;
      }
      if (joyId === null && p.x < W * 0.45 && p.y > 230) { joyId = p.id; base.setPosition(p.x, p.y); thumb.setPosition(p.x, p.y); }
    });
    this.input.on('pointermove', (p) => {
      if (p.id !== joyId) return;
      const dx = p.x - base.x; const dy = p.y - base.y;
      const d = Math.min(R, Math.hypot(dx, dy)); const a = Math.atan2(dy, dx);
      thumb.setPosition(base.x + Math.cos(a) * d, base.y + Math.sin(a) * d);
      const k = d < 10 ? 0 : d / R;
      pad.x = Math.cos(a) * k; pad.y = Math.sin(a) * k;
    });
    const up = (p) => {
      if (p.id === joyId) reset();
      if (p.id === runId) { runId = null; this.runBtn.setScale(1); bus.emit('input:run', false); }
    };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    listen(this, 'ui:opened', reset);
    this.events.once('shutdown', () => { pad.x = 0; pad.y = 0; });
  }

  // ---------------------------------------------------------------- per frame
  update(time) {
    // money counter rolls toward the real value
    if (this.shownMoney !== state.money) {
      const d = state.money - this.shownMoney;
      this.shownMoney += Math.abs(d) < 2 ? d : Math.ceil(Math.abs(d) * 0.12) * Math.sign(d);
    }
    this.moneyText.setText(taka(this.shownMoney));

    const town = this.town;
    if (!town || !town.pa) return;
    // minimap dots
    const g = this.mmDots;
    g.clear();
    const S = MINIMAP_SCALE;
    const { x: mx, y: my } = this.mm;
    const tgt = town.objectiveTarget ? town.objectiveTarget() : null;
    if (tgt) {
      const pulse = 5 + Math.sin(time / 150) * 1.5;
      g.fillStyle(0xffd54f, 1).fillCircle(mx + tgt.x * S, my + tgt.y * S, pulse);
      g.lineStyle(1.5, 0x000000, 1).strokeCircle(mx + tgt.x * S, my + tgt.y * S, pulse);
    }
    g.fillStyle(0x4fc3f7, 1).fillCircle(mx + town.pa.x * S, my + town.pa.y * S, 4.5);
    g.lineStyle(2, 0xffffff, 1).strokeCircle(mx + town.pa.x * S, my + town.pa.y * S, 4.5);

    // edge arrow when the objective is off screen
    if (tgt && !ui.cine) {
      const v = town.cameras.main.worldView;
      const inView = tgt.x > v.x + 30 && tgt.x < v.right - 30 && tgt.y > v.y + 30 && tgt.y < v.bottom - 30;
      this.edge.setVisible(!inView);
      if (!inView) {
        const cx = v.centerX; const cy = v.centerY;
        const a = Math.atan2(tgt.y - cy, tgt.x - cx);
        const W = this.scale.width; const H = this.scale.height;
        const ex = Phaser.Math.Clamp(W / 2 + Math.cos(a) * 1000, 50, W - 50);
        const ey = Phaser.Math.Clamp(H / 2 + Math.sin(a) * 1000, 220, H - 60);
        this.edge.setPosition(ex, ey);
        this.edge.list[0].setRotation(a);
        const dist = Phaser.Math.Distance.Between(town.pa.x, town.pa.y, tgt.x, tgt.y) / 10;
        this.edge.list[1].setText(`${bnNum(Math.round(dist))} মি`);
        this.edge.setScale(1 + Math.sin(time / 180) * 0.06);
      }
    } else this.edge.setVisible(false);
  }
}
