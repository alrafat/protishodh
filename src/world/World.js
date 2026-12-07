import Phaser from 'phaser';
import { BUILT, GROUND } from '../art/index.js';
import { CHUNK } from '../art/ground.js';
import { TOP } from '../art/buildings.js';
import {
  WORLD, BUILDINGS, ROADS, SIDEWALKS, LANES, ZONES, PONDS, PATHS, LAMPS, POLES, WELL, FLAG, PICKUP, BUNTING, INTERACT, NPC_SPOTS, SPAWN,
} from '../data/map.js';

const inRect = (x, y, r, pad = 0) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

// Builds all the static scenery. Returns colliders and light sources for the Lighting system.
export function buildWorld(scene) {
  const walls = [];
  const lights = [];
  const windows = [];
  const addWall = (x, y, w, h) => {
    const z = scene.add.zone(x + w / 2, y + h / 2, w, h);
    scene.physics.add.existing(z, true);
    walls.push(z);
    return z;
  };

  // ground
  for (const g of GROUND) scene.add.image(g.x, g.y, g.key).setOrigin(0).setDepth(-100);
  // pond shimmer
  for (const p of PONDS) {
    const s = scene.add.ellipse(p.x, p.y, p.rx * 1.5, p.ry * 1.2, 0xffffff, 0.08).setDepth(-90).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: s, alpha: 0.02, scaleX: 1.08, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    addWall(p.x - p.rx * 0.9, p.y - p.ry * 0.8, p.rx * 1.8, p.ry * 1.6);
  }

  // buildings
  const imgs = {};
  for (const b of BUILDINGS) {
    const info = BUILT[b.id];
    imgs[b.id] = scene.add.image(info.ox, info.oy, info.key).setOrigin(0).setDepth(b.y);
    if (b.style === 'stall') {
      // Re-draw just the counter front on top, so a shopkeeper (depth b.y+10) stands *behind* the counter.
      const tex = scene.textures.get(info.key).getSourceImage();
      const cy = TOP + b.roofH + b.wallH - 29;
      scene.add.image(info.ox, info.oy, info.key).setOrigin(0).setCrop(0, cy, tex.width, tex.height - cy).setDepth(b.y + 20);
    }
    if (b.solid !== false) {
      const depth = Math.min(b.wallH + b.roofH * 0.55, b.wallH + 40);
      addWall(b.x - 4, b.y - depth, b.w + 8, depth + 2);
    }
    for (const l of info.lights) {
      if (l.win) windows.push(l);
      lights.push(l);
    }
  }
  // bus stop: only the poles block
  const bs = BUILDINGS.find((b) => b.id === 'busstop');
  addWall(bs.x + 6, bs.y - 12, 12, 12);
  addWall(bs.x + bs.w - 16, bs.y - 12, 12, 12);

  // market goods on stall counters + vendors behind
  for (const b of BUILDINGS.filter((x) => x.goods)) {
    scene.add.image(b.x + b.w / 2, b.y - 14, b.goods).setDepth(b.y + 24);
  }

  // props
  const prop = (key, x, y, { solid = null, origin = [0.5, 1], depth = null, scale = 1 } = {}) => {
    const img = scene.add.image(x, y, key).setOrigin(...origin).setDepth(depth ?? y).setScale(scale);
    if (solid) addWall(x - solid[0] / 2, y - solid[1], solid[0], solid[1]);
    return img;
  };
  scene.add.image(WELL.x, WELL.y, 'well').setOrigin(0.5, 0.85).setDepth(WELL.y);
  addWall(WELL.x - 50, WELL.y - 40, 100, 50);
  const flag = scene.add.sprite(FLAG.x, FLAG.y, 'flag', 'f0').setOrigin(0.1, 1).setDepth(FLAG.y + 2);
  flag.play('flag_wave');
  prop('pickup', PICKUP.x, PICKUP.y, { origin: [0, 1], solid: null });
  addWall(PICKUP.x, PICKUP.y - 40, 205, 40);
  prop('kettle', NPC_SPOTS.kettle.x, NPC_SPOTS.kettle.y, { depth: 862 });
  prop('bench', 412, 878, { solid: [100, 14] });
  prop('bench', 2620, 1640, { solid: [100, 14] });
  prop('bench', 2880, 1880, { solid: [100, 14] });
  prop('sacks', 1860, 836, { depth: 860 });
  prop('crates', 2185, 820, { solid: [80, 20] });
  prop('crates', 2400, 470, {});
  prop('sacks', 2780, 760, {});
  prop('haystack', 1180, 420, { solid: [90, 30] });
  prop('haystack', 1440, 470, { solid: [90, 30] });
  prop('coop', 1320, 520, { solid: [100, 40] });
  prop('tubewell', 960, 380, { solid: [30, 14] });
  prop('tubewell', 2000, 1530, { solid: [30, 14] });
  prop('cat', 1105, 312, { depth: 400 });

  // lamps
  for (const [x, y] of LAMPS) {
    prop('lamp', x, y, { origin: [0.37, 0.96], solid: [12, 10] });
    lights.push({ x: x + 6, y: y - 118, r: 170, warm: true, lamp: true, gx: x + 6, gy: y - 118 });
  }
  // electric poles + sagging wires (the famous tangled wires)
  const tops = [];
  for (const [x, y] of POLES) {
    prop('epole', x, y, { solid: [14, 10] });
    tops.push([x, y - 172]);
  }
  const wires = scene.add.graphics().setDepth(8000);
  const wireCols = [0x1a1a1f, 0x24242a, 0x15151a, 0x2a2a30];
  for (let i = 0; i < tops.length - 1; i++) {
    const [x1, y1] = tops[i];
    const [x2, y2] = tops[i + 1];
    [-17, 0, 17, 6].forEach((dx, k) => {
      wires.lineStyle(k === 3 ? 1.5 : 2, wireCols[k], 0.9);
      const sag = 22 + k * 7 + (i % 3) * 5;
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(x1 + dx, y1 + (k === 3 ? 30 : 0)),
        new Phaser.Math.Vector2((x1 + x2) / 2, (y1 + y2) / 2 + sag * 2),
        new Phaser.Math.Vector2(x2 + dx, y2 + (k === 3 ? 30 : 0)),
      );
      curve.draw(wires, 24);
    });
  }
  // bunting flags over the market
  const bunt = scene.add.graphics().setDepth(7990);
  const cols = [0xe53935, 0xfdd835, 0x43a047, 0x1e88e5, 0xff7043, 0x8e24aa];
  for (const [[x1, y1], [x2, y2]] of BUNTING) {
    const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x1, y1), new Phaser.Math.Vector2((x1 + x2) / 2, (y1 + y2) / 2 + 40), new Phaser.Math.Vector2(x2, y2));
    bunt.lineStyle(2, 0x3b2f2a, 1);
    curve.draw(bunt, 40);
    const pts = curve.getSpacedPoints(Math.floor(Math.abs(x2 - x1) / 26));
    pts.forEach((p, i) => {
      bunt.fillStyle(cols[i % cols.length], 1).fillTriangle(p.x - 8, p.y, p.x + 8, p.y, p.x, p.y + 16);
      bunt.lineStyle(1, 0x1e1a2b, 0.6).strokeTriangle(p.x - 8, p.y, p.x + 8, p.y, p.x, p.y + 16);
    });
  }

  // trees, bushes, flowers (seeded so the town always looks the same)
  const R = new Phaser.Math.RandomDataGenerator(['protishodh-trees']);
  const keepClear = [...ROADS, ...SIDEWALKS, ...LANES, ...ZONES.filter((z) => z.type !== 'park')];
  const bRects = BUILDINGS.map((b) => ({ x: b.x - 30, y: b.y - b.wallH - b.roofH - 30, w: b.w + 60, h: b.wallH + b.roofH + 60 }));
  const pondRects = PONDS.map((p) => ({ x: p.x - p.rx * 1.2, y: p.y - p.ry * 1.3, w: p.rx * 2.4, h: p.ry * 2.6 }));
  const points = [SPAWN, ...Object.values(INTERACT), WELL, FLAG];
  const free = (x, y, pad) => !keepClear.some((r) => inRect(x, y, r, pad)) && !bRects.some((r) => inRect(x, y, r, 0))
    && !pondRects.some((r) => inRect(x, y, r, 10)) && !points.some((p) => Phaser.Math.Distance.Between(x, y, p.x, p.y) < 150)
    && !PATHS.some((p) => p.pts.some(([px, py]) => Phaser.Math.Distance.Between(x, y, px, py) < 70));
  let trees = 0;
  for (let i = 0; i < 1600 && trees < 95; i++) {
    const x = R.between(30, WORLD.w - 30);
    const y = R.between(90, WORLD.h - 10);
    if (!free(x, y, 70)) continue;
    const kind = R.pick(['tree0', 'tree1', 'tree2', 'tree0', 'palm', 'banana']);
    scene.add.image(x, y, kind).setOrigin(0.5, kind === 'palm' ? 0.96 : 0.93).setDepth(y);
    addWall(x - 12, y - 14, 24, 14);
    trees++;
  }
  // palms around the ponds
  PONDS.forEach((p, i) => [[-1.1, 0.5], [1.15, -0.2], [0.6, 1.2]].forEach(([a, b], k) => {
    const x = p.x + a * p.rx; const y = p.y + b * p.ry + 40;
    if (!keepClear.some((r) => inRect(x, y, r, 20))) { scene.add.image(x, y, k === 1 ? 'palm' : 'banana').setOrigin(0.5, 0.96).setDepth(y); addWall(x - 10, y - 12, 20, 12); }
  }));
  for (let i = 0; i < 260; i++) {
    const x = R.between(20, WORLD.w - 20);
    const y = R.between(40, WORLD.h - 10);
    if (!free(x, y, 30)) continue;
    const k = R.pick(['bush', 'flowers', 'grasstuft', 'grasstuft', 'flowers']);
    scene.add.image(x, y, k).setOrigin(0.5, 0.9).setDepth(k === 'bush' ? y : y - 30);
    if (k === 'bush') addWall(x - 20, y - 12, 40, 12);
  }

  return { walls, lights, windows, imgs, wires, tops };
}
