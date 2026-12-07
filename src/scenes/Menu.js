import Phaser from 'phaser';
import { BN } from '../data/bn.js';
import { T, niceButton } from '../ui/widgets.js';
import { hasSave, loadGame, newGame } from '../systems/save.js';
import { canvasTex, rng } from '../art/util.js';
import { music, unlockAudio } from '../systems/audio.js';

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

  create() {
    const { width: W, height: H } = this.scale;
    paintBackdrop(this);
    this.add.image(0, 0, 'menu_bg').setOrigin(0);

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

    // Raju, seen from behind, looking at the city
    const raju = this.add.image(W / 2, 700, 'p_raju', 'up_i0').setOrigin(0.5, 1).setScale(2.3);
    this.add.ellipse(W / 2, 698, 120, 22, 0x000000, 0.45).setDepth(-1);
    this.tweens.add({ targets: raju, scaleY: 2.33, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // embers
    this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: W }, y: H + 10, lifespan: 7000, speedY: { min: -40, max: -90 }, speedX: { min: -12, max: 12 },
      scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffb74d, 0xff7043, 0xffd54f],
      frequency: 140, blendMode: 'ADD',
    });

    // title
    const title = T(this, W / 2, 128, BN.title, 132, '#ffffff', { fontStyle: 'bold', stroke: '#1a0505', strokeThickness: 12 }).setOrigin(0.5);
    const grd = title.context.createLinearGradient(0, 0, 0, title.height);
    grd.addColorStop(0.25, '#fff3c4'); grd.addColorStop(0.6, '#ff9e3d'); grd.addColorStop(0.9, '#e0262b');
    title.setFill(grd);
    if (title.preFX) title.preFX.addGlow(0xff5a1f, 4, 0, false, 0.1, 14);
    title.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: title, scale: 1, alpha: 1, duration: 900, ease: 'Back.Out' });
    this.tweens.add({ targets: title, y: 136, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 900 });
    const sub = T(this, W / 2, 238, BN.subtitle, 28, '#ffe0b2', { stroke: '#1a0505', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, duration: 800, delay: 600 });

    // buttons
    const saved = hasSave();
    let confirm = false;
    const go = (fn) => { this.cameras.main.fadeOut(350); this.cameras.main.once('camerafadeoutcomplete', fn); };
    const newBtn = niceButton(this, W / 2, saved ? 420 : 380, 360, 72, BN.newGame, () => {
      if (saved && !confirm) {
        confirm = true;
        newBtn.label.setText(BN.confirmNew).setFontSize(19);
        return;
      }
      newGame();
      go(() => this.scene.start('Story'));
    }, 0xc62828, 28);
    if (saved) {
      niceButton(this, W / 2, 336, 360, 72, BN.continueGame, () => {
        loadGame();
        go(() => this.scene.start('Town'));
      }, 0x2e7d32, 28);
    }
    T(this, W - 16, H - 10, 'v০.২', 16, '#ffffff55').setOrigin(1, 1);

    this.cameras.main.fadeIn(500);
    const startMusic = () => { unlockAudio(); music('calm'); };
    this.input.once('pointerdown', startMusic);
    this.input.keyboard.once('keydown', startMusic);
  }
}
