import Phaser from 'phaser';
import '@fontsource/hind-siliguri/400.css';
import '@fontsource/hind-siliguri/700.css';
import { Boot } from './scenes/Boot.js';
import { Menu } from './scenes/Menu.js';
import { Story } from './scenes/Story.js';
import { Town } from './scenes/Town.js';
import { HUD } from './scenes/HUD.js';
import { UI } from './scenes/UI.js';
import { Gallery } from './scenes/Gallery.js';
import { CreatePlayer } from './scenes/CreatePlayer.js';
import { Home } from './scenes/Home.js';
import { R, VW, VH, patchFrames } from './art/hd.js';

patchFrames();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VW * R,
  height: VH * R,
  backgroundColor: '#0b0b10',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { activePointers: 3 },
  dom: { createContainer: true },
  scene: [Boot, Menu, CreatePlayer, Story, Town, Home, HUD, UI, Gallery],
});

if (import.meta.env.DEV) import("./dev.js").then((m) => m.installDev(game));
else if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// Phones in a browser tab: the first tap goes fullscreen and locks landscape, so the browser bar
// doesn't eat the screen. (An installed app already opens fullscreen.)
const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
const touchDevice = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
if (touchDevice && !standalone && document.documentElement.requestFullscreen) {
  const goFull = () => {
    if (document.fullscreenElement) return;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape').catch(() => {}))
      .catch(() => {});
  };
  window.addEventListener('pointerup', goFull);
}
// A pointer object is reused for every new touch/click. Clear the "this touch belongs to a HUD button" mark
// before Phaser sees a new press, or one tap on a button would make that finger ignored for the rest of the game.
const freshPress = () => { for (const p of game.input?.pointers || []) if (!p.isDown) { p.hudUsed = false; p.townIgnore = false; } };
for (const t of ['touchstart', 'mousedown', 'pointerdown']) window.addEventListener(t, freshPress, { capture: true, passive: true });

// keep the canvas fitted when the screen turns or the browser bar comes and goes
const refit = () => setTimeout(() => game.scale.refresh(), 250);
window.addEventListener('orientationchange', refit);
window.addEventListener('resize', refit);
document.addEventListener('fullscreenchange', refit);

// no long-press menus / pinch zoom on phones
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
