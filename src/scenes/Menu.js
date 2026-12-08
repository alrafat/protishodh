import Phaser from 'phaser';
import { S } from '../data/text.js';
import { T, niceButton, GOLD } from '../ui/widgets.js';
import { buildSettings, textPanel } from '../ui/settingsPanel.js';
import { SLOTS, slotInfo, loadGame, deleteSlot, deleteAll } from '../systems/save.js';
import { MISSIONS, LEVELS } from '../data/missions.js';
import { canvasTex, rng } from '../art/util.js';
import { paintSlotFace } from '../art/player.js';
import { tr, num, money, setLang } from '../i18n.js';
import { settings } from '../systems/settings.js';
import { listen } from '../systems/bus.js';
import { music, unlockAudio, sfx } from '../systems/audio.js';
import { fitCam, VW, VH, sp, R, BW, OX, cover, fullRect } from '../art/hd.js';

// Painted dusk skyline: the town Raju has come to, glowing under a red sky.
function paintBackdrop(scene) {
  canvasTex(scene, 'menu_bg', 1280, 720, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#12081f');
    sky.addColorStop(0.35, '#3d1240');
    sky.addColorStop(0.7, '#a3263a');
    sky.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, 720);
    // stars
    const R = rng('menu-stars');
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,240,220,${0.2 + R() * 0.6})`;
      ctx.fillRect(R() * 1280, R() * 260, 1.5 + R() * 1.5, 1.5 + R() * 1.5);
    }
    // sun
    const sun = ctx.createRadialGradient(640, 500, 20, 640, 500, 330);
    sun.addColorStop(0, 'rgba(255,214,120,1)');
    sun.addColorStop(0.25, 'rgba(255,150,70,0.85)');
    sun.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 150, 1280, 570);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(640, 500, 95, 0, Math.PI * 2); ctx.fill();

    // a skyline layer: blocks with tanks, a mosque, lit windows
    const layer = (seed, base, minH, maxH, col, lit) => {
      const r = rng(seed);
      ctx.fillStyle = col;
      let x = -20;
      while (x < 1300) {
        const w = 50 + r() * 90;
        const h = minH + r() * (maxH - minH);
        ctx.fillRect(x, base - h, w, h + 200);
        if (r() < 0.5) ctx.fillRect(x + w * 0.6, base - h - 16, 18, 16); // water tank
        if (r() < 0.25) { ctx.fillRect(x + 10, base - h - 30, 2, 30); } // antenna
        if (lit) {
          for (let wy = base - h + 12; wy < base - 10; wy += 22) {
            for (let wx = x + 8; wx < x + w - 12; wx += 18) {
              if (r() < 0.32) {
                ctx.fillStyle = r() < 0.8 ? 'rgba(255,205,110,0.9)' : 'rgba(170,220,255,0.8)';
                ctx.fillRect(wx, wy, 8, 10);
              }
            }
          }
          ctx.fillStyle = col;
        }
        x += w + 6 + r() * 14;
      }
    };
    layer('far', 560, 90, 230, '#5a1d4a', false);
    // mosque dome + minaret on the far layer
    ctx.fillStyle = '#5a1d4a';
    ctx.beginPath(); ctx.arc(1010, 420, 52, Math.PI, 0); ctx.fill();
    ctx.fillRect(958, 420, 104, 140);
    ctx.fillRect(1080, 300, 16, 260);
    ctx.beginPath(); ctx.moveTo(1076, 300); ctx.lineTo(1088, 268); ctx.lineTo(1100, 300); ctx.fill();
    layer('near', 640, 60, 170, '#22102b', true);
    // street
    const st = ctx.createLinearGradient(0, 600, 0, 720);
    st.addColorStop(0, '#1a0d22'); st.addColorStop(1, '#0a050e');
    ctx.fillStyle = st;
    ctx.fillRect(0, 612, 1280, 108);
    ctx.fillStyle = 'rgba(255,190,120,0.18)';
    for (let x = 30; x < 1280; x += 120) ctx.fillRect(x, 664, 60, 5);
  });
}

export class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  init(data) { this.reopen = data?.reopen || null; }

  create() {
    fitCam(this);
    const W = BW; const H = VH;
    paintBackdrop(this);
    cover(this.add.image(0, 0, 'menu_bg'));

    // crows drifting across the sky
    for (let i = 0; i < 4; i++) {
      const c = this.add.image(-60 - i * 220, 150 + i * 38, 'crow', 'fly').setTint(0x1a0f1f).setScale(0.9 - i * 0.12);
      this.tweens.add({ targets: c, x: W + 80, duration: 16000 + i * 3000, repeat: -1, delay: i * 2400 });
      this.tweens.add({ targets: c, y: c.y + 14, duration: 900 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }

    // rickshaw silhouettes passing
    const rk = this.add.sprite(-120, 640, 'rickshaw1', 'f0').setOrigin(0.5, 0.92).setTint(0x140a18).play('rickshaw1_go');
    this.tweens.add({ targets: rk, x: W + 140, duration: 14000, repeat: -1, repeatDelay: 2500 });

    // palms framing the scene
    this.add.image(70, 700, 'palm').setOrigin(0.5, 1).setScale(1.7).setTint(0x120814);
    this.add.image(1215, 712, 'palm').setOrigin(0.5, 1).setScale(1.9).setTint(0x120814).setFlipX(true);
    const lamp = this.add.image(330, 690, 'lamp').setOrigin(0.5, 1).setScale(1.5).setTint(0x1c1020);
    const lg = this.add.image(lamp.x + 24, 690 - lamp.displayHeight + 14, 'glow').setScale(0.9).setTint(0xffb25e).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
    this.tweens.add({ targets: lg, alpha: 0.45, duration: 120, yoyo: true, repeat: -1, repeatDelay: 2600 });

    // the hero, seen from behind, looking at the city
    const raju = this.add.image(W / 2, 700, 'p_raju', 'up_i0').setOrigin(0.5, 1).setScale(2.3);
    this.add.ellipse(W / 2, 698, 120, 22, 0x000000, 0.45).setDepth(-1);
    this.tweens.add({ targets: raju, scaleY: 2.33, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // embers
    this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: W }, y: H + 10, lifespan: 7000, speedY: { min: -40, max: -90 }, speedX: { min: -12, max: 12 },
      scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffb74d, 0xff7043, 0xffd54f],
      frequency: settings.quality === 'low' ? 400 : 140, blendMode: 'ADD',
    });

    this.dim = fullRect(this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0)).setDepth(5).setVisible(false).setInteractive();
    this.main = this.add.container(0, 0);
    this.buildMain();

    this.cameras.main.fadeIn(500);
    const startMusic = () => { unlockAudio(); music('calm'); };
    this.input.once('pointerdown', startMusic);
    this.input.keyboard.once('keydown', startMusic);
    listen(this, 'lang', () => this.time.delayedCall(10, () => this.scene.restart({ reopen: this.open_ })));
    if (this.reopen) this.openPanel(this.reopen);
  }

  buildMain() {
    const W = BW; const H = VH;
    const m = this.main;
    const title = T(this, W / 2, 128, S.title, settings.lang === 'en' ? 104 : 132, '#ffffff', { fontStyle: 'bold', stroke: '#1a0505', strokeThickness: 12 }).setOrigin(0.5);
    const grd = title.context.createLinearGradient(0, 0, 0, title.height);
    grd.addColorStop(0.25, '#fff3c4'); grd.addColorStop(0.6, '#ff9e3d'); grd.addColorStop(0.9, '#e0262b');
    title.setFill(grd);
    if (title.preFX) title.preFX.addGlow(0xff5a1f, 4, 0, false, 0.1, 14);
    title.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: title, scale: 1, alpha: 1, duration: 900, ease: 'Back.Out' });
    this.tweens.add({ targets: title, y: 136, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 900 });
    const sub = T(this, W / 2, 238, S.subtitle, 28, '#ffe0b2', { stroke: '#1a0505', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, duration: 800, delay: 600 });
    m.add([title, sub]);

    const play = niceButton(this, W / 2, 340, 360, 78, S.play, () => this.openPanel('slots'), 0xc62828, 34);
    this.tweens.add({ targets: play, scale: 1.04, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    m.add(play);
    m.add(niceButton(this, W / 2 - 190, 430, 175, 58, S.settings, () => this.openPanel('settings'), 0x455a64, 21));
    m.add(niceButton(this, W / 2, 430, 175, 58, S.howTo, () => this.openPanel('how'), 0x455a64, 19));
    m.add(niceButton(this, W / 2 + 190, 430, 175, 58, S.credits, () => this.openPanel('credits'), 0x455a64, 21));
    // quick language switch
    m.add(niceButton(this, W - 90, 40, 140, 48, settings.lang === 'bn' ? 'English' : 'বাংলা', () => setLang(settings.lang === 'bn' ? 'en' : 'bn'), 0x1565c0, 20));
    m.add(T(this, W - 16, H - 10, S.version, 16, '#ffffff77').setOrigin(1, 1));
  }

  openPanel(kind) {
    this.closePanel();
    this.open_ = kind;
    this.main.setVisible(false);
    this.dim.setVisible(true);
    const done = () => this.closePanel();
    if (kind === 'settings') {
      this.panel_ = buildSettings(this, {
        onClose: done,
        onRebuild: (n) => { this.panel_ = n; },
        extra: [{ label: S.resetAll, color: 0xb71c1c, confirm: S.resetSure, onClick: (c) => { deleteAll(); c.destroy(); done(); sfx.wrong(); } }],
      });
    } else if (kind === 'how') this.panel_ = textPanel(this, S.howTo, tr(S.howToText), done, 20);
    else if (kind === 'credits') this.panel_ = textPanel(this, S.credits, tr(S.creditsText), done, 26);
    else if (kind === 'slots') this.panel_ = this.slotsPanel();
    this.panel_?.setDepth(10);
  }

  closePanel() {
    if (this.panel_?.active) this.panel_.destroy();
    this.panel_ = null;
    this.open_ = null;
    this.main.setVisible(true);
    this.dim.setVisible(false);
  }

  slotsPanel() {
    const c = this.add.container(640, 360);
    c.add(T(this, 0, -300, S.whoPlays, 48, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5));
    SLOTS.forEach((n, i) => {
      const x = (i - 1) * 360;
      const info = slotInfo(n);
      const card = this.add.container(x, 10);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.4).fillRoundedRect(-160 + 6, -210 + 8, 320, 420, 22);
      g.fillStyle(0x15121f, 0.95).fillRoundedRect(-160, -210, 320, 420, 22);
      g.lineStyle(4, info ? GOLD : 0x6d6680, 1).strokeRoundedRect(-160, -210, 320, 420, 22);
      card.add(g);
      if (info) {
        paintSlotFace(this, `slotface${n}`, info.look);
        card.add(this.add.image(0, -110, `slotface${n}`).setScale(0.8));
        card.add(T(this, 0, 2, info.name, 34, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5));
        let lv = 1;
        LEVELS.forEach((need, k) => { if (info.xp >= need) lv = k + 1; });
        const mis = MISSIONS[info.mission];
        card.add(T(this, 0, 48, `${tr(S.level, { n: num(lv) })} · ${tr(S.dayN, { n: num(info.day) })}`, 20, '#80deea').setOrigin(0.5));
        card.add(T(this, 0, 80, mis?.ready ? `${tr(S.missionN, { n: num(mis.num) })}: ${tr(mis.title)}` : tr(S.allDone), 19, '#ffe0b2', { align: 'center', wordWrap: { width: 290 } }).setOrigin(0.5));
        card.add(this.add.image(-60, 120, 'icon_coin').setScale(0.6));
        card.add(T(this, -40, 120, money(info.money), 22, '#ffd54f', { fontStyle: 'bold' }).setOrigin(0, 0.5));
        card.add(niceButton(this, 0, 174, 260, 54, S.play, () => this.startSlot(n), 0x2e7d32, 24));
        // delete (tap twice)
        let armed = false;
        const del = T(this, 140, -192, '🗑', 24, '#ff8a80').setOrigin(0.5).setInteractive({ useHandCursor: true });
        const delTip = T(this, 0, -232, '', 18, '#ff8a80', { fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
        del.on('pointerdown', () => {
          if (!armed) { armed = true; delTip.setText(tr(S.deleteSure)); sfx.wrong(); return; }
          deleteSlot(n); this.openPanel('slots');
        });
        card.add([del, delTip]);
      } else {
        card.add(T(this, 0, -110, '?', 120, '#6d6680', { fontStyle: 'bold' }).setOrigin(0.5));
        card.add(T(this, 0, 10, S.emptySlot, 28, '#9e97b0').setOrigin(0.5));
        card.add(niceButton(this, 0, 150, 260, 64, S.newPlayer, () => this.go(() => this.scene.start('CreatePlayer', { slot: n })), 0xc62828, 22));
      }
      card.setAlpha(0).setY(60);
      this.tweens.add({ targets: card, alpha: 1, y: 10, duration: 300, delay: i * 90, ease: 'Back.Out' });
      c.add(card);
    });
    c.add(niceButton(this, 0, 290, 220, 56, S.back, () => this.closePanel(), 0x616161, 22));
    return c;
  }

  startSlot(n) {
    loadGame(n);
    this.go(() => this.scene.start('Town'));
  }

  go(fn) {
    if (this.going) return;
    this.going = true;
    this.cameras.main.fadeOut(350);
    this.cameras.main.once('camerafadeoutcomplete', fn);
  }
}
