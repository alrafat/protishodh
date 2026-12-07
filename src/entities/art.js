// Placeholder art drawn in code (no image files needed). Replaced by a real art pack in M5.

function character(scene, key, shirt, opts = {}) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const skin = opts.skin ?? 0xd9a066;
  g.fillStyle(0x000000, 0.25).fillEllipse(24, 44, 30, 9);            // shadow
  g.fillStyle(opts.pants ?? 0x37474f, 1).fillRect(15, 34, 7, 9).fillRect(26, 34, 7, 9); // legs
  g.fillStyle(shirt, 1).fillRoundedRect(10, 20, 28, 18, 8);          // body
  if (opts.scarf) g.fillStyle(opts.scarf, 1).fillRect(12, 20, 24, 5); // scarf (disguised goon clue, M3)
  g.fillStyle(skin, 1).fillCircle(24, 14, 11);                       // head
  g.fillStyle(opts.hair ?? 0x1f140c, 1).fillEllipse(24, 7, 22, 9);    // hair
  if (opts.cap) g.fillStyle(opts.cap, 1).fillEllipse(24, 5, 24, 8);   // tupi / cap
  if (opts.beard) g.fillStyle(0xeeeeee, 1).fillEllipse(24, 22, 14, 8);
  g.fillStyle(0x000000, 1).fillCircle(20, 14, 1.8).fillCircle(28, 14, 1.8); // eyes
  g.generateTexture(key, 48, 48);
  g.destroy();
}

export const CITIZEN_KEYS = ['cit0', 'cit1', 'cit2', 'cit3', 'cit4', 'cit5'];

export function makeArt(scene) {
  character(scene, 'player', 0x1e88e5, { pants: 0x263238 });
  character(scene, 'uncle', 0xfafafa, { beard: true, cap: 0xffffff, hair: 0x9e9e9e });
  character(scene, 'wholesaler', 0xf57c00, { pants: 0x4e342e });
  const shirts = [0xe53935, 0x8e24aa, 0x43a047, 0xfdd835, 0x00acc1, 0x6d4c41];
  const skins = [0xd9a066, 0xc68642, 0xe0ac69, 0x8d5524, 0xf1c27d, 0xc68642];
  CITIZEN_KEYS.forEach((k, i) => character(scene, k, shirts[i], { skin: skins[i] }));

  // tree
  let g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0x000000, 0.22).fillEllipse(32, 66, 44, 12);
  g.fillStyle(0x6d4c41, 1).fillRect(28, 44, 8, 22);
  g.fillStyle(0x2e7d32, 1).fillCircle(32, 28, 24);
  g.fillStyle(0x43a047, 1).fillCircle(24, 22, 13).fillCircle(41, 30, 11);
  g.generateTexture('tree', 64, 72);
  g.destroy();

  // mission marker (down-pointing triangle)
  g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0xffd54f, 1).lineStyle(3, 0x000000, 0.6);
  g.fillTriangle(4, 4, 36, 4, 20, 30).strokeTriangle(4, 4, 36, 4, 20, 30);
  g.generateTexture('marker', 40, 34);
  g.destroy();

  // guide arrow (points right)
  g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0xffd54f, 1).lineStyle(2, 0x000000, 0.6);
  g.fillTriangle(2, 2, 26, 12, 2, 22).strokeTriangle(2, 2, 26, 12, 2, 22);
  g.generateTexture('arrow', 28, 24);
  g.destroy();

  // coin
  g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0xffc107, 1).fillCircle(12, 12, 11);
  g.fillStyle(0xffe082, 1).fillCircle(10, 10, 6);
  g.generateTexture('coin', 24, 24);
  g.destroy();
}
