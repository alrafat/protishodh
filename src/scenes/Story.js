import Phaser from 'phaser';
import { S } from '../data/text.js';
import { tr } from '../i18n.js';
import { T, niceButton } from '../ui/widgets.js';
import { canvasTex } from '../art/util.js';
import { sfx, music, unlockAudio } from '../systems/audio.js';
import { fitCam, VW, VH, sp, R, BW, OX, cover, fullRect } from '../art/hd.js';

// One mood per intro card: [sky top, sky horizon, ground, glow colour]
const MOODS = [
  ['#2b5d8a', '#ffcf8a', '#2f5a22', 0xffd27a], // happy village evening
  ['#14060c', '#c62828', '#1a0a0a', 0xff5722], // the night of the attack
  ['#070a16', '#25324f', '#0b0e18', 0x6f8cff], // alone
  ['#2a1336', '#ff9a57', '#1b1024', 0xffb74d], // dawn: off to the city
];

function paintMood(scene, i, [top, hor, ground]) {
  canvasTex(scene, `story_bg${i}`, 1280, 720, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, top); g.addColorStop(1, hor);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = ground;
    // rolling land
    ctx.beginPath(); ctx.moveTo(0, 560);
    for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, 540 + Math.sin(x / 140 + i) * 14);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    if (i < 2) {
      // village huts + palm
      [[260, 1], [430, 0.8], [880, 1.1]].forEach(([x, s]) => {
        ctx.fillRect(x - 60 * s, 540 - 60 * s, 120 * s, 60 * s);
        ctx.beginPath(); ctx.moveTo(x - 80 * s, 540 - 58 * s); ctx.lineTo(x, 540 - 115 * s); ctx.lineTo(x + 80 * s, 540 - 58 * s); ctx.fill();
      });
    } else {
      // city on the horizon
      for (let x = 700; x < 1280; x += 46) { const h = 40 + ((x * 37) % 110); ctx.fillRect(x, 540 - h, 40, h); }
    }
    const v = ctx.createRadialGradient(640, 360, 200, 640, 360, 760);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, 1280, 720);
  });
}

// Short intro story: painted mood cards with typewriter text. Tap / E / Space for next.
export class Story extends Phaser.Scene {
  constructor() { super('Story'); }

  create() {
    fitCam(this);
    const W = BW; const H = VH;
    MOODS.forEach((m, i) => paintMood(this, i, m));
    this.bgA = cover(this.add.image(0, 0, 'story_bg0'));
    this.bgB = cover(this.add.image(0, 0, 'story_bg0')).setAlpha(0);
    this.glow = this.add.image(640, 520, 'glow').setScale(4, 1.4).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    this.tweens.add({ targets: this.glow, alpha: 0.3, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.embers = this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: W }, y: H + 10, lifespan: 6000, speedY: { min: -50, max: -110 }, speedX: { min: -20, max: 20 },
      scale: { start: 0.45, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffb74d, 0xff7043], frequency: 160, blendMode: 'ADD',
    });
    this.raju = this.add.image(-80, 560, 'p_player', 'side_w0').setOrigin(0.5, 1).setScale(1.6).setTint(0x000000).setAlpha(0).setFlipX(true);

    // text band
    const band = this.add.graphics();
    band.fillStyle(0x000000, 0.55).fillRect(0, 150, W, 200);
    band.fillStyle(0xff5252, 0.8).fillRect(0, 150, W, 3).fillRect(0, 347, W, 3);
    this.txt = T(this, W / 2, 250, '', 36, '#fff8ee', { align: 'center', wordWrap: { width: 1080 }, lineSpacing: 14, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    this.dots = S.intro.map((_, i) => this.add.circle(W / 2 - (S.intro.length - 1) * 14 + i * 28, 385, 6, 0xffffff, 0.3));
    this.hint = T(this, W / 2, H - 50, S.tapToContinue, 20, '#ffffffaa').setOrigin(0.5);
    this.tweens.add({ targets: this.hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    niceButton(this, W - 110, 50, 170, 54, S.skip, () => this.finish(), 0x424242, 22);

    this.i = -1;
    const next = () => { unlockAudio(); this.next(); };
    this.input.on('pointerdown', (p, over) => { if (!over.length) next(); });
    ['E', 'SPACE', 'ENTER'].forEach((k) => this.input.keyboard.on(`keydown-${k}`, next));
    this.cameras.main.fadeIn(600);
    music('calm');
    this.next();
  }

  next() {
    // first tap finishes the typing
    if (this.typer && this.typer.getOverallProgress() < 1) {
      this.typer.remove(); this.typer = null; this.txt.setText(this.full); return;
    }
    this.i++;
    if (this.i >= S.intro.length) { this.showTitle(); return; }
    const i = this.i;
    // cross-fade the mood
    this.bgB.setTexture(`story_bg${i}`).setAlpha(0);
    this.tweens.add({ targets: this.bgB, alpha: 1, duration: 700, onComplete: () => { this.bgA.setTexture(`story_bg${i}`); this.bgB.setAlpha(0); } });
    this.glow.setTint(MOODS[i][3]);
    this.dots.forEach((d, k) => d.setFillStyle(k === i ? 0xff5252 : 0xffffff, k <= i ? 1 : 0.3));
    if (i === 1) { this.cameras.main.shake(400, 0.006); sfx.hit(); }
    if (i === 3) {
      this.raju.setAlpha(1).setX(-80);
      this.tweens.add({ targets: this.raju, x: 700, duration: 5200, ease: 'Sine.Out' });
    }
    this.full = tr(S.intro[i]);
    const chars = [...this.full];
    let n = 0;
    this.txt.setText('');
    this.typer = this.time.addEvent({
      delay: 34, repeat: chars.length - 1,
      callback: () => { n++; this.txt.setText(chars.slice(0, n).join('')); if (n % 4 === 0) sfx.blip(); },
    });
  }

  showTitle() {
    if (this.titleShown) return;
    this.titleShown = true;
    this.txt.setVisible(false);
    sfx.missionStart();
    const t = T(this, 640, 250, S.title, 140, '#ff5252', { fontStyle: 'bold', stroke: '#000', strokeThickness: 12 })
      .setOrigin(0.5).setAlpha(0).setScale(1.6);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 600, ease: 'Back.Out', onComplete: () => this.cameras.main.shake(250, 0.008) });
    this.time.delayedCall(2000, () => this.finish());
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Town'));
  }
}
