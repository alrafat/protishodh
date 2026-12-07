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

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#0b0b10',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { activePointers: 3 },
  scene: [Boot, Menu, Story, Town, HUD, UI, Gallery],
});

if (import.meta.env.DEV) import("./dev.js").then((m) => m.installDev(game));
else if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// no long-press menus / pinch zoom on phones
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
