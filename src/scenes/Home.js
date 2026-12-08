import Phaser from 'phaser';
import { T, niceButton } from '../ui/widgets.js';
import { S } from '../data/text.js';
import { tr } from '../i18n.js';
import { canvasTex, rr, ell, line, vgrad, hgrad, rgba, shade, OUT, softShadow, rng } from '../art/util.js';
import { bus, listen } from '../systems/bus.js';
import { state, ui, saveGame } from '../systems/save.js';
import { sfx } from '../systems/audio.js';
import { currentStep } from '../systems/missions.js';
import { darknessAt } from '../world/Lighting.js';
import { fitCam, VW, VH, sp, R, BW, OX, cover, fullRect } from '../art/hd.js';

function paintRoom(scene) {
  canvasTex(scene, 'home_bg', 1280, 720, (ctx) => {
    // walls (lime-washed) + skirting
    ctx.fillStyle = vgrad(ctx, 0, 470, ['#e8d9b5', '#d8c49a']); ctx.fillRect(0, 0, 1280, 470);
    const R = rng('home');
    for (let i = 0; i < 60; i++) { ctx.fillStyle = rgba('#a0875a', 0.06 + R() * 0.06); ctx.fillRect(R() * 1280, R() * 460, 30 + R() * 90, 6 + R() * 20); }
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(0, 455, 1280, 18);
    // floor (red oxide, like village homes)
    ctx.fillStyle = vgrad(ctx, 470, 720, ['#a0473a', '#7d3329']); ctx.fillRect(0, 470, 1280, 250);
    for (let y = 470; y < 720; y += 46) line(ctx, 0, y, 1280, y, 'rgba(0,0,0,0.12)', 2);
    for (let i = 0; i < 30; i++) ell(ctx, R() * 1280, 480 + R() * 240, 40 + R() * 80, 6, rgba('#ffffff', 0.05), null);
    // jute mat
    ctx.save(); ctx.translate(640, 610); ctx.scale(1, 0.32);
    ell(ctx, 0, 0, 280, 200, '#c9a46c', '#8a6a3a', 6);
    for (let r = 40; r < 200; r += 26) ell(ctx, 0, 0, r * 1.4, r, null, 'rgba(120,80,30,0.35)', 4);
    ctx.restore();
    // window (sky drawn by the scene behind it)
    ctx.clearRect(540, 90, 200, 160);
    rr(ctx, 530, 80, 220, 180, 6, null, '#5d4037', 12);
    for (let x = 560; x < 740; x += 30) line(ctx, x, 90, x, 250, '#4e342e', 4);
    line(ctx, 540, 170, 740, 170, '#4e342e', 4);
    // calendar + photo of the family
    rr(ctx, 860, 110, 90, 110, 4, '#fff', OUT, 2); rr(ctx, 860, 110, 90, 24, 4, '#c62828', null);
    for (let i = 0; i < 20; i++) rr(ctx, 868 + (i % 5) * 16, 142 + Math.floor(i / 5) * 18, 10, 10, 1, i === 7 ? '#ffcdd2' : '#eee', null);
    rr(ctx, 360, 120, 110, 86, 4, '#6d4c41', OUT, 2.5); rr(ctx, 370, 130, 90, 66, 2, '#bcaaa4', null);
    [[392, 168], [415, 160], [440, 168]].forEach(([x, y], i) => { ell(ctx, x, y - 14, 8, 8, '#8d5a36', null); rr(ctx, x - 9, y - 6, 18, 24, 6, ['#1565c0', '#ad1457', '#2e7d32'][i], null); });
    // hanging bulb wire
    line(ctx, 640, 0, 640, 40, '#333', 2);
  });
}

// Your rented room: sleep in the bed (until morning: saves + heals), change clothes at the wardrobe.
export class Home extends Phaser.Scene {
  constructor() { super('Home'); }

  create() {
    fitCam(this);
    const W = BW; const H = VH;
    paintRoom(this);
    // sky behind the window: day or night
    const dark = darknessAt(state.clock);
    this.add.rectangle(540, 90, 200, 160, dark > 0.3 ? 0x101a3a : 0x8fd3ff).setOrigin(0);
    if (dark > 0.3) { for (let i = 0; i < 12; i++) this.add.circle(550 + Math.random() * 180, 100 + Math.random() * 140, 1.5, 0xffffff); this.add.circle(700, 120, 14, 0xfff8e1); }
    else { this.add.circle(580, 130, 22, 0xfff176); this.add.ellipse(680, 200, 90, 30, 0xffffff, 0.9); }
    cover(this.add.image(0, 0, 'home_bg'));
    if (!this.textures.exists('home_bed')) this.paintFurniture();

    const bulb = this.add.circle(640, 46, 12, 0xfff59d);
    this.add.image(640, 50, 'glow').setScale(1.4).setTint(0xffe082).setAlpha(dark > 0.3 ? 0.55 : 0.15).setBlendMode(Phaser.BlendModes.ADD);
    void bulb;

    this.bed = this.obj(370, 610, 'home_bed', () => this.sleep());
    this.wardrobe = this.obj(1060, 560, 'home_wardrobe', () => bus.emit('ui:menu', 'wardrobe'));
    this.door = this.obj(105, 470, 'home_door', () => this.leave());
    this.add.image(880, 520, 'home_box').setOrigin(0.5, 1);
    // you, standing in the room
    this.me = this.add.sprite(700, 640, 'p_player', 'down_i0').setOrigin(0.5, 0.94).setScale(2.2);
    this.me.play('p_player_idle_down');

    // labels / buttons (work with mouse + touch)
    const bh = 60;
    niceButton(this, 300, H - 46, 280, bh, S.sleep, () => this.sleep(), 0x283593, 20);
    niceButton(this, 1060, H - 46, 240, bh, S.wardrobe, () => bus.emit('ui:menu', 'wardrobe'), 0x6a1b9a, 22);
    niceButton(this, 640, H - 46, 240, bh, S.leaveHome, () => this.leave(), 0x2e7d32, 22);
    T(this, W / 2, 26, tr(S.homeTitle), 32, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.hint = T(this, W / 2, 300, '', 24, '#fff8e1', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6, align: 'center', wordWrap: { width: 800 } }).setOrigin(0.5);

    this.input.keyboard.on('keydown-ESC', () => this.leave());
    listen(this, 'look', () => {});
    this.cameras.main.fadeIn(350);
    // mission hints
    const st = currentStep();
    if (st?.type === 'event' && st.event === 'wardrobe') this.say(tr({ bn: 'আলমারি খুলে জামা বদলাও →', en: 'Open the wardrobe and change clothes →' }));
    if (st?.type === 'event' && st.event === 'slept') this.say(tr({ bn: '← খাটে ঘুমাও', en: '← Sleep in the bed' }));
  }

  say(t) {
    this.hint.setText(t).setAlpha(1);
    this.tweens.killTweensOf(this.hint);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: 2600, duration: 600 });
  }

  obj(x, y, key, fn) {
    const img = this.add.image(x, y, key).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    img.on('pointerover', () => img.setTint(0xfff3c4));
    img.on('pointerout', () => img.clearTint());
    img.on('pointerdown', () => { if (!ui.open) { sfx.click(); fn(); } });
    return img;
  }

  paintFurniture() {
    canvasTex(this, 'home_bed', 360, 220, (ctx) => {
      softShadow(ctx, 180, 210, 170, 12, 0.4);
      rr(ctx, 10, 40, 30, 170, 6, hgrad(ctx, 10, 40, ['#8d5a33', '#5d3a1f']), OUT, 2.5); // headboard
      rr(ctx, 30, 110, 320, 60, 8, vgrad(ctx, 110, 170, ['#8d5a33', '#6d4321']), OUT, 2.5);
      rr(ctx, 34, 84, 312, 40, 12, '#f5f5f5', OUT, 2); // mattress
      rr(ctx, 120, 76, 226, 50, 14, vgrad(ctx, 76, 126, ['#ef5350', '#c62828']), OUT, 2); // quilt (nakshi kantha)
      for (let x = 132; x < 340; x += 18) line(ctx, x, 82, x + 6, 120, 'rgba(255,235,59,0.6)', 2);
      rr(ctx, 44, 74, 70, 30, 12, '#fff8e1', OUT, 2); // pillow
      rr(ctx, 40, 166, 12, 44, 2, '#5d3a1f', OUT, 2); rr(ctx, 330, 166, 12, 44, 2, '#5d3a1f', OUT, 2);
    });
    canvasTex(this, 'home_wardrobe', 220, 330, (ctx) => {
      softShadow(ctx, 110, 322, 100, 10, 0.4);
      rr(ctx, 14, 10, 192, 300, 6, hgrad(ctx, 14, 206, ['#a1887f', '#795548', '#5d4037']), OUT, 3);
      rr(ctx, 26, 24, 80, 270, 4, null, 'rgba(0,0,0,0.35)', 2); rr(ctx, 114, 24, 80, 270, 4, null, 'rgba(0,0,0,0.35)', 2);
      rr(ctx, 36, 34, 60, 120, 4, vgrad(ctx, 34, 154, ['#b3e5fc', '#4fc3f7']), OUT, 2); // mirror
      line(ctx, 44, 44, 70, 90, 'rgba(255,255,255,0.7)', 3);
      ell(ctx, 104, 170, 4, 4, '#ffd54f', OUT, 1.2); ell(ctx, 116, 170, 4, 4, '#ffd54f', OUT, 1.2);
      rr(ctx, 6, 306, 208, 10, 2, '#4e342e', OUT, 2);
    });
    canvasTex(this, 'home_door', 150, 330, (ctx) => {
      rr(ctx, 10, 10, 130, 320, 4, '#4e342e', OUT, 3);
      rr(ctx, 20, 20, 110, 310, 2, vgrad(ctx, 20, 330, ['#1e88e5', '#1565c0']), OUT, 2);
      for (let k = 0; k < 3; k++) rr(ctx, 32, 36 + k * 96, 86, 80, 4, null, 'rgba(0,0,0,0.3)', 2);
      ell(ctx, 112, 180, 6, 6, '#ffd54f', OUT, 1.5);
    });
    canvasTex(this, 'home_box', 120, 90, (ctx) => {
      softShadow(ctx, 60, 84, 54, 6, 0.4);
      rr(ctx, 8, 20, 104, 62, 6, vgrad(ctx, 20, 82, ['#90a4ae', '#546e7a']), OUT, 2.5);
      rr(ctx, 8, 14, 104, 16, 6, '#78909c', OUT, 2);
      rr(ctx, 52, 34, 16, 14, 3, '#ffd54f', OUT, 1.5);
      void shade;
    });
  }

  sleep() {
    if (ui.open || this.sleeping) return;
    const h = state.clock / 60;
    const tut = currentStep()?.type === 'event' && currentStep().event === 'slept';
    if (!tut && h >= 5 && h < 18) { this.say(tr(S.sleepOnlyNight)); sfx.wrong(); return; }
    this.sleeping = true;
    this.me.setVisible(false);
    const zz = T(this, 300, 420, 'Z z z', 46, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.tweens.add({ targets: zz, y: 360, alpha: 0.3, duration: 900, yoyo: true, repeat: 1 });
    sfx.snore();
    this.cameras.main.fadeOut(1600, 5, 8, 20);
    this.time.delayedCall(1700, () => {
      if (state.clock >= 5 * 60) state.day = (state.day || 1) + 1;
      state.clock = 7 * 60;
      state.hearts = 5;
      state.shopOpen = false; // the shop is shut overnight; open it again in the morning
      saveGame();
      bus.emit('shop:open', false);
      bus.emit('hearts', 5);
      bus.emit('slept');
      bus.emit('clock', state.clock);
      bus.emit('home:leave', true);
    });
  }

  leave() {
    if (ui.open || this.leaving) return;
    this.leaving = true;
    sfx.door();
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => bus.emit('home:leave', false));
  }
}
