import Phaser from 'phaser';

// Debug scene: open the game with ?gallery to see every painted texture.
export class Gallery extends Phaser.Scene {
  constructor() { super('Gallery'); }

  create() {
    this.cameras.main.setBackgroundColor('#6f9e4a');
    const only = new URLSearchParams(location.search).get('gallery');
    const keys = this.textures.getTextureKeys().filter((k) => !k.startsWith('__') && (!only || k.includes(only)));
    const params0 = new URLSearchParams(location.search);
    let x = 10;
    let y = 10;
    let rowH = 0;
    for (const k of keys) {
      const src = this.textures.get(k).getSourceImage();
      const w = Math.min(src.width, params0.has('native') ? 99999 : 1260);
      const h = src.height * (w / src.width);
      if (x + w > 1270) { x = 10; y += rowH + 10; rowH = 0; }
      this.add.image(x, y, k, '__BASE').setOrigin(0).setDisplaySize(w, h);
      x += w + 10;
      rowH = Math.max(rowH, h);
    }
    const params = new URLSearchParams(location.search);
    const z = parseFloat(params.get('zoom') || '1');
    const ox = parseFloat(params.get('x') || '0');
    const oy = parseFloat(params.get('y') || '0');
    this.cameras.main.setZoom(z * 1.5).centerOn(ox + 640 / z, oy + 360 / z);
    this.input.on('wheel', (p, o, dx, dy) => { this.cameras.main.scrollY += dy; });
    this.input.keyboard.on('keydown-DOWN', () => { this.cameras.main.scrollY += 300; });
    this.input.keyboard.on('keydown-UP', () => { this.cameras.main.scrollY -= 300; });
  }
}
