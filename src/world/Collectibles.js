import Phaser from 'phaser';
import { DIARY } from '../data/diary.js';
import { state, ui, saveGame } from '../systems/save.js';
import { bus } from '../systems/bus.js';
import { sfx } from '../systems/audio.js';
import { canvasTex, OUT, rr, line, rgba } from '../art/util.js';

// a torn diary page lying on the ground
function paintPage(scene) {
  if (scene.textures.exists('diarypage')) return;
  canvasTex(scene, 'diarypage', 40, 44, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(20, 40, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(20, 22); ctx.rotate(-0.12);
    ctx.beginPath();
    ctx.moveTo(-13, -16); ctx.lineTo(12, -17); ctx.lineTo(13, 15);
    for (let x = 13; x > -14; x -= 4) ctx.lineTo(x - 2, 15 + ((x / 4) % 2 ? 2.5 : -1)); // torn bottom
    ctx.closePath();
    ctx.fillStyle = '#fdf3d7'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    for (let y = -10; y < 12; y += 5) line(ctx, -9, y, 9, y, rgba('#5b7bb5', 0.55), 1.2);
    line(ctx, -7, -12, -7, 13, rgba('#d9534f', 0.5), 1);
    rr(ctx, 3, 3, 7, 7, 2, null, rgba('#7b4a2a', 0.6), 1.2); // a tiny sketch
    ctx.restore();
  });
}

// বাবার ডায়েরির পাতা: 15 pages hidden in the city. They only show (with a sparkle) when you are near.
export class Collectibles {
  constructor(scene) {
    this.s = scene;
    paintPage(scene);
    if (!Array.isArray(state.diary)) state.diary = [];
    this.pages = DIARY.filter((d) => !state.diary.includes(d.id)).map((d) => {
      let { x, y } = d;
      const nav = scene.nav;
      if (nav && !nav.walkable(x, y)) { const f = nav.nearestFree(...nav.cellOf(x, y), 10); if (f) { x = f[0] * 32 + 16; y = f[1] * 32 + 16; } }
      const img = scene.add.image(x, y, 'diarypage').setOrigin(0.5, 0.9).setDepth(y).setVisible(false);
      const glint = scene.add.image(x, y - 18, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff3b0).setScale(0.3).setAlpha(0).setDepth(y + 1);
      return { d, x, y, img, glint, spark: 0 };
    });
  }

  update(time) {
    const pa = this.s.pa;
    if (!pa) return;
    for (const p of this.pages) {
      if (p.got) continue;
      const dist = Math.hypot(pa.x - p.x, pa.y - p.y);
      const near = dist < 560;
      p.img.setVisible(near);
      if (near && !p.seen) {
        p.seen = true;
        if (!state.diaryHint) { state.diaryHint = true; bus.emit('toast', { bn: '✨ কাছেই কিছু একটা চকচক করছে... বাবার ডায়েরির পাতা?', en: '✨ Something is sparkling nearby... a page of Father\'s diary?' }); }
      }
      if (near) {
        p.img.y = p.y - 3 + Math.sin(time / 320 + p.x) * 3;
        p.img.angle = Math.sin(time / 520 + p.y) * 7;
        p.glint.setAlpha(0.4 + Math.sin(time / 170) * 0.25).setScale(0.3 + Math.sin(time / 230) * 0.05);
        if (time > p.spark) { p.spark = time + 380; this.sparkle(p.x + Phaser.Math.Between(-16, 16), p.y - Phaser.Math.Between(10, 40)); }
      } else p.glint.setAlpha(0);
      if (dist < 50 && !ui.cine && !this.s.rides?.hired) this.collect(p);
    }
  }

  sparkle(x, y) {
    const st = this.s.add.star(x, y, 4, 1.5, 6, 0xffffff).setDepth(9000).setAlpha(0.95);
    this.s.tweens.add({ targets: st, y: y - 26, alpha: 0, angle: 90, scale: 0.4, duration: 800, onComplete: () => st.destroy() });
  }

  collect(p) {
    p.got = true;
    state.diary.push(p.d.id);
    saveGame();
    sfx.cash();
    for (let i = 0; i < 8; i++) this.sparkle(p.x + Phaser.Math.Between(-30, 30), p.y - Phaser.Math.Between(0, 50));
    this.s.tweens.add({ targets: p.img, y: p.img.y - 60, alpha: 0, scale: 1.6, duration: 600, onComplete: () => { p.img.destroy(); p.glint.destroy(); } });
    this.s.time.delayedCall(450, () => bus.emit('ui:diary', p.d.id, true));
  }

  // dev/test: where the pages are
  where() { return this.pages.filter((p) => !p.got).map((p) => [p.d.id, p.x, p.y]); }
}
