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

// no long-press menus / pinch zoom on phones
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
