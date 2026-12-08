import Phaser from 'phaser';
import { makeArt } from '../entities/art.js';
import { paintAll } from '../art/index.js';
import { initMissions } from '../systems/missions.js';
import { fitCam, VW, VH, sp, R } from '../art/hd.js';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    fitCam(this);
    initMissions();
    // Wait for the Bangla font before painting (signboards use it) or drawing any text.
    const go = () => {
      makeArt(this);
      paintAll(this);
      const gallery = new URLSearchParams(location.search).has('gallery');
      this.scene.start(gallery ? 'Gallery' : 'Menu');
    };
    Promise.all([
      document.fonts.load('400 24px "Hind Siliguri"', 'অআক্ষ'),
      document.fonts.load('700 24px "Hind Siliguri"', 'অআক্ষ'),
    ]).then(go, go);
  }
}
