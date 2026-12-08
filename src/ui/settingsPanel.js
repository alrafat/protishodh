import { T, niceButton, panel, chips, GOLD } from './widgets.js';
import { S } from '../data/text.js';
import { tr, setLang } from '../i18n.js';
import { settings, saveSettings } from '../systems/settings.js';
import { setVolume, sfx } from '../systems/audio.js';
import { bus } from '../systems/bus.js';
import { R } from '../art/hd.js';

// Settings panel shared by the start menu and the in-game pause menu.
// extra: [{ label, color, onClick, confirm }] buttons along the bottom.
export function buildSettings(scene, { extra = [], onClose, onRebuild } = {}) {
  const c = scene.add.container(640, 360);
  const W = 820;
  const H = 640;
  panel(scene, c, W, H, S.settings, 0x455a64);
  const rowY = (i) => -232 + i * 66;
  const label = (i, str) => c.add(T(scene, -370, rowY(i), str, 25, '#ffffff', { fontStyle: 'bold' }).setOrigin(0, 0.5));
  const rebuild = () => { if (!c.active) return; c.destroy(); const n = buildSettings(scene, { extra, onClose, onRebuild }); if (onRebuild) onRebuild(n); };

  // volume bars
  const volume = (i, kind) => {
    const bars = scene.add.container(-90, rowY(i));
    const draw = () => {
      bars.removeAll(true);
      for (let k = 0; k < 10; k++) {
        const on = settings[kind] >= (k + 1) / 10 - 0.001;
        const r = scene.add.rectangle(k * 40, 0, 32, 18 + k * 2.2, on ? GOLD : 0x3a3448).setStrokeStyle(2, 0x000000, 0.5)
          .setInteractive({ useHandCursor: true });
        r.on('pointerdown', () => { setVolume(kind, (k + 1) / 10); if (kind === 'sfx') sfx.coin(); draw(); });
        bars.add(r);
      }
      const z = scene.add.text(410, 0, '✕', { fontSize: '24px', resolution: R, color: settings[kind] < 0.05 ? '#ff5252' : '#999' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => { setVolume(kind, 0); draw(); });
      bars.add(z);
    };
    draw();
    c.add(bars);
  };
  label(0, S.music); volume(0, 'music');
  label(1, S.sound); volume(1, 'sfx');

  label(2, S.language);
  c.add(chips(scene, -90, rowY(2), [{ label: 'বাংলা', value: 'bn' }, { label: 'English', value: 'en' }], settings.lang,
    (v) => { setLang(v); rebuild(); }, { w: 170 }));

  label(3, S.fullscreen);
  const fs = scene.scale.isFullscreen;
  const fsBtn = niceButton(scene, -5, rowY(3), 170, 46, fs ? S.on : S.off, () => {}, fs ? 0x1565c0 : 0x3a3448, 20);
  // fullscreen must start from a pointer-up (browser rule), so it gets its own handler
  fsBtn.list[2].on('pointerup', () => {
    if (scene.scale.isFullscreen) scene.scale.stopFullscreen(); else scene.scale.startFullscreen();
    scene.time.delayedCall(300, rebuild);
  });
  c.add(fsBtn);

  label(4, S.graphics);
  c.add(chips(scene, -90, rowY(4), [{ label: S.high, value: 'high' }, { label: S.low, value: 'low' }], settings.quality,
    (v) => { settings.quality = v; saveSettings(); bus.emit('settings'); rebuild(); }, { w: 170 }));

  label(5, S.controls);
  c.add(chips(scene, -90, rowY(5), [{ label: S.ctrlAuto, value: 'auto' }, { label: S.ctrlJoy, value: 'joystick' }, { label: S.ctrlTap, value: 'tap' }],
    settings.controls, (v) => { settings.controls = v; saveSettings(); bus.emit('settings'); rebuild(); }, { w: 150 }));

  // bottom buttons
  const btns = [...extra, { label: S.close, color: 0x616161, onClick: () => { c.destroy(); if (onClose) onClose(); } }];
  const bw = 230;
  btns.forEach((b, i) => {
    const x = (i - (btns.length - 1) / 2) * (bw + 20);
    let armed = false;
    const nb = niceButton(scene, x, 252, bw, 62, b.label, () => {
      if (b.confirm && !armed) { armed = true; nb.label.setText(tr(b.confirm)).setFontSize(18); return; }
      b.onClick(c);
    }, b.color ?? 0x2e7d32, 22);
    c.add(nb);
  });
  c.setScale(0.9).setAlpha(0);
  scene.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 180, ease: 'Back.Out' });
  return c;
}

// Simple text panel (how to play / credits).
export function textPanel(scene, title, body, onClose, size = 21) {
  const c = scene.add.container(640, 360);
  panel(scene, c, 1000, 640, title, 0x6a1b9a);
  c.add(T(scene, -450, -255, body, size, '#ffffff', { wordWrap: { width: 900, useAdvancedWrap: true }, lineSpacing: 6 }));
  c.add(niceButton(scene, 0, 262, 240, 60, S.close, () => { c.destroy(); if (onClose) onClose(); }, 0x616161, 22));
  c.setScale(0.9).setAlpha(0);
  scene.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 180, ease: 'Back.Out' });
  return c;
}
