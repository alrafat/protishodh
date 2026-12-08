import Phaser from 'phaser';
import { T, niceButton } from '../ui/widgets.js';
import { buildLookEditor } from '../ui/lookEditor.js';
import { S } from '../data/text.js';
import { START_OUTFITS } from '../data/items.js';
import { tr } from '../i18n.js';
import { repaintPlayer } from '../art/player.js';
import { newGame } from '../systems/save.js';
import { sfx, music, unlockAudio } from '../systems/audio.js';
import { fitCam, VW, VH, sp, R, BW, OX, cover, fullRect } from '../art/hd.js';

// Names: letters (any script), digits, spaces. 1–14 characters.
export function cleanName(raw) {
  const s = (raw || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, 14).join('').trim();
}

// "তোমার চরিত্র বানাও": type your name, pick colours, then start.
export class CreatePlayer extends Phaser.Scene {
  constructor() { super('CreatePlayer'); }

  init(data) { this.slot = data.slot || 1; }

  create() {
    fitCam(this);
    const W = BW; const H = VH;
    cover(this.add.image(0, 0, 'menu_bg')).setTint(0x6a6a80);
    fullRect(this.add.rectangle(0, 0, W, H, 0x0b0b16, 0.45).setOrigin(0));
    this.look = { shirtStyle: 'jacket', legStyle: 'pants' };
    repaintPlayer(this, this.look);

    T(this, W / 2, 34, S.createTitle, 40, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);

    // ---- preview (left): turns around slowly
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillEllipse(250, 560, 230, 50);
    const glow = this.add.image(250, 400, 'glow').setScale(1.6).setTint(0xffb74d).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 1600, yoyo: true, repeat: -1 });
    this.preview = this.add.sprite(250, 566, 'p_player', 'down_i0').setOrigin(0.5, 0.94).setScale(3.6);
    this.face = this.add.image(250, 150, 'face_player').setScale(0.6);
    const views = [['down', false], ['side', true], ['up', false], ['side', false]];
    let v = 0;
    this.preview.play('p_player_idle_down');
    this.time.addEvent({ delay: 1400, loop: true, callback: () => {
      v = (v + 1) % views.length;
      const [d, flip] = views[v];
      this.preview.setFlipX(flip).play(`p_player_${v % 2 ? 'walk' : 'idle'}_${d}`);
    } });

    // ---- name box (real HTML input so phone keyboards + Bangla typing work)
    const nx = 470;
    T(this, nx, 92, S.yourName, 24, '#ffe0b2', { fontStyle: 'bold' }).setOrigin(0, 0.5);
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 20;
    input.placeholder = tr(S.namePlaceholder);
    input.value = '';
    input.setAttribute('autocomplete', 'off');
    Object.assign(input.style, {
      width: '300px', height: '46px', fontSize: '26px', fontFamily: '"Hind Siliguri", sans-serif', fontWeight: '700',
      padding: '0 14px', borderRadius: '12px', border: '3px solid #ffd54f', background: '#15121f', color: '#fff',
      outline: 'none', userSelect: 'text', webkitUserSelect: 'text', touchAction: 'manipulation',
    });
    this.nameEl = this.add.dom(nx + 150 + 160, 92, input).setOrigin(0.5);
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); });
    input.addEventListener('keyup', (e) => e.stopPropagation());
    // quick picks
    ['রাফাত', 'নূহান', 'রাজু'].forEach((n, i) => {
      const b = niceButton(this, 1000 + i * 92, 92, 84, 44, n, () => { input.value = n; }, 0x6a1b9a, 18);
      b.setDepth(1);
    });

    // ---- look editor (right)
    buildLookEditor(this, nx, 160, this.look, START_OUTFITS, (look) => {
      repaintPlayer(this, look);
      this.tweens.add({ targets: this.preview, scaleY: { from: 3.3, to: 3.6 }, duration: 160, ease: 'Back.Out' });
    }, { rowH: 50 });

    // ---- buttons
    niceButton(this, 130, H - 50, 200, 58, S.back, () => this.leave('Menu'), 0x616161, 22);
    const start = niceButton(this, W - 170, H - 50, 280, 66, S.startGame, () => {
      const name = cleanName(input.value) || 'রাজু';
      unlockAudio();
      sfx.missionStart();
      newGame(this.slot, name, { ...this.look });
      this.leave('Story');
    }, 0xc62828, 28);
    start.list[0].postFX?.addGlow(0xff5252, 2, 0, false, 0.1, 10);
    this.tweens.add({ targets: start, scale: 1.04, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.cameras.main.fadeIn(400);
    this.input.once('pointerdown', () => { unlockAudio(); music('calm'); });
    this.events.once('shutdown', () => { this.nameEl?.destroy(); });
  }

  leave(scene) {
    if (this.leaving) return;
    this.leaving = true;
    this.nameEl.node.blur();
    this.cameras.main.fadeOut(350);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene));
  }
}

