import Phaser from 'phaser';
import { BUILT } from '../art/index.js';
import { CHUNK, groundChunks, paintChunk, bankN, bankS } from '../art/ground.js';
import { TOP, OV, paintBuilding } from '../art/buildings.js';
import { R as HDR } from '../art/hd.js';
import {
  WORLD, BUILDINGS, ROADS, SIDEWALKS, LANES, ZONES, PONDS, PATHS, LAMPS, POLES, WELL, FLAG, PICKUP, BUNTING, INTERACT, NPC_SPOTS, SPAWN,
  RIVER, BRIDGES, RAIL, FENCE, BOAT, TABLE, SEATS, PRACTICE, GHATS, FILLER,
} from '../data/map.js';

// Paints ground chunks near the camera and frees far ones (the whole ground at once is ~60 MB: too much for phones).
export class GroundStreamer {
  constructor(scene) {
    this.scene = scene;
    this.chunks = groundChunks().map((c) => ({ ...c, img: null }));
    this.lastPaint = 0;
  }
  rect(c) { return { x: c.x, y: c.y, w: CHUNK.w, h: CHUNK.h }; }
  near(c, v, pad) { return c.x < v.right + pad && c.x + CHUNK.w > v.x - pad && c.y < v.bottom + pad && c.y + CHUNK.h > v.y - pad; }
  update(force = false) {
    const v = this.scene.cameras.main.worldView;
    const now = performance.now();
    for (const c of this.chunks) {
      if (!c.img && this.near(c, v, 60)) this.paint(c); // must show now
      else if (c.img && !this.near(c, v, 900)) { c.img.destroy(); c.img = null; this.scene.textures.remove(c.key); }
    }
    // prefetch one neighbour at a time while idle
    if (force || now - this.lastPaint > 160) {
      const next = this.chunks.find((c) => !c.img && this.near(c, v, 420));
      if (next) this.paint(next);
    }
  }
  paint(c) {
    paintChunk(this.scene, c.x, c.y);
    c.img = this.scene.add.image(c.x, c.y, c.key).setOrigin(0).setDepth(-100);
    this.lastPaint = performance.now();
  }
  destroy() { for (const c of this.chunks) if (c.img) { this.scene.textures.remove(c.key); c.img = null; } }
}

const inRect = (x, y, r, pad = 0) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

// Scenery that only exists near the camera (generated buildings, trees, bushes): keeps phones fast in the big city.
const CELL = 800;
export class SceneryStreamer {
  constructor(scene) {
    this.scene = scene;
    this.cells = new Map(); // "cx,cy" -> { items: [], live: false }
    this.lighting = null;
    this.variants = new Map(); // painted building variants: key -> { users, info, last }
    this.sway = new Set();     // live trees / grass that move in the wind
  }
  // wind sway + see-through tree tops when you walk behind them
  tick(time, p) {
    for (const o of this.sway) {
      o.angle = Math.sin(time * o.swaySpeed + o.swayPhase) * o.swayAmp;
      if (o.tree && p) {
        const behind = p.y < o.y - 12 && p.y > o.y - o.displayHeight * 0.92 && Math.abs(p.x - o.x) < o.displayWidth * 0.42;
        o.alpha += ((behind ? 0.42 : 1) - o.alpha) * 0.15;
      }
    }
  }
  add(item) {
    const k = `${Math.floor(item.x / CELL)},${Math.floor(item.y / CELL)}`;
    if (!this.cells.has(k)) this.cells.set(k, { items: [], live: false, cx: Math.floor(item.x / CELL), cy: Math.floor(item.y / CELL) });
    this.cells.get(k).items.push(item);
  }
  update(force = false) {
    const v = this.scene.cameras.main.worldView;
    const near = (c, pad) => c.cx * CELL < v.right + pad && (c.cx + 1) * CELL > v.x - pad && c.cy * CELL < v.bottom + pad && (c.cy + 1) * CELL > v.y - pad;
    let made = 0;
    for (const c of this.cells.values()) {
      if (!c.live && near(c, 500) && (made < 2 || (force && near(c, 0)))) { this.show(c); made++; } else if (c.live && !near(c, 1300)) this.hide(c);
    }
  }
  show(c) {
    c.live = true;
    for (const it of c.items) {
      it.objs = it.make(this);
      for (const o of it.objs) if (o.swayAmp) this.sway.add(o);
      if (it.lights && this.lighting) this.lighting.addGroup(it.id, it.lights());
    }
  }
  hide(c) {
    c.live = false;
    for (const it of c.items) {
      (it.objs || []).forEach((o) => { this.sway.delete(o); o.destroy(); });
      it.objs = null;
      if (it.release) it.release(this);
      if (it.lights && this.lighting) this.lighting.removeGroup(it.id);
    }
    this.trimVariants();
  }
  // generated buildings share painted textures; unused ones are freed (keep a few for quick return)
  useVariant(b) {
    let v = this.variants.get(b.variant);
    if (!v) {
      const info = paintBuilding(this.scene, { ...b, id: b.variant, x: 0, y: 0 });
      v = { users: 0, info, last: 0 };
      this.variants.set(b.variant, v);
    }
    v.users++; v.last = performance.now();
    return v.info;
  }
  dropVariant(b) { const v = this.variants.get(b.variant); if (v) v.users = Math.max(0, v.users - 1); }
  trimVariants() {
    const idle = [...this.variants.entries()].filter(([, v]) => v.users === 0).sort((a, b) => a[1].last - b[1].last);
    while (idle.length > 12) { const [k] = idle.shift(); this.scene.textures.remove(`bld_${k}`); this.variants.delete(k); }
  }
  destroy() { for (const c of this.cells.values()) if (c.live) this.hide(c); }
}

// how much each kind of plant moves in the wind (degrees), from its base
const SWAY = { tree0: 0.7, tree1: 0.8, tree2: 0.7, palm: 1.6, banana: 2.2, bush: 0, flowers: 3, grasstuft: 6 };
function swayer(img, amp = 0, tree = false) {
  if (!amp) return img;
  img.swayAmp = amp;
  img.swayPhase = img.x * 0.004 + img.y * 0.002;  // a wave of wind rolls across the town
  img.swaySpeed = tree ? 0.0011 : 0.0024;
  img.tree = tree;
  return img;
}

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

  // ground (streamed)
  const ground = new GroundStreamer(scene);
  scene.events.once('shutdown', () => ground.destroy());

  // river: water blocks you, except the bridge
  const step = 40;
  for (let x = 0; x < WORLD.w; x += step) {
    if (BRIDGES.some((B) => x + step > B.x + 6 && x < B.x + B.w - 6)) continue;
    const top = Math.max(bankN(x), bankN(x + step)) + 22;
    const bot = Math.min(bankS(x), bankS(x + step)) - 22;
    addWall(x, top, step, bot - top);
  }
  for (const B of BRIDGES) {                                         // bridge railings
    addWall(B.x - 2, RIVER.y - 40, 16, RIVER.h + 80);
    addWall(B.x + B.w - 14, RIVER.y - 40, 16, RIVER.h + 80);
  }
  const scenery = new SceneryStreamer(scene);
  scene.events.once('shutdown', () => scenery.destroy());
  const shimmer = [];
  for (let x = 200; x < WORLD.w; x += 420) {
    const s = scene.add.ellipse(x, RIVER.y + 60 + (x % 3) * 40, 260, 26, 0xffffff, 0.08).setDepth(-90).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: s, x: x + 140, alpha: 0.02, duration: 3000 + (x % 5) * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    shimmer.push(s);
  }
  const boat = scene.add.image(BOAT.x, BOAT.y, 'boat').setOrigin(0.5, 0.75).setDepth(BOAT.y);
  scene.tweens.add({ targets: boat, y: BOAT.y + 4, angle: 1.5, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  const boat2 = scene.add.image(-200, RIVER.y + 150, 'boat').setOrigin(0.5, 0.75).setDepth(RIVER.y + 150).setScale(0.85).setFlipX(true);
  scene.tweens.add({ targets: boat2, x: WORLD.w + 200, duration: 160000, repeat: -1 });
  scene.tweens.add({ targets: boat2, y: boat2.y + 5, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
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
      scene.add.image(info.ox, info.oy, info.key).setOrigin(0).setCrop(0, cy, tex.width / HDR, tex.height / HDR - cy).setDepth(b.y + 20);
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
  // generated buildings: colliders now, pictures only near the camera
  for (const b of FILLER) {
    const depth = Math.min(b.wallH + b.roofH * 0.55, b.wallH + 40);
    addWall(b.x - 4, b.y - depth, b.w + 8, depth + 2);
    scenery.add({
      id: b.id, x: b.x + b.w / 2, y: b.y,
      make: (st) => {
        const info = st.useVariant(b);
        const objs = [scene.add.image(b.x - OV, b.y - (TOP + b.roofH + b.wallH), info.key).setOrigin(0).setDepth(b.y)];
        if (b.goods) objs.push(scene.add.image(b.x + b.w / 2, b.y - 14, b.goods).setDepth(b.y + 24));
        b._lights = info.lights.map((l) => ({ ...l, x: l.x + b.x, y: l.y + b.y, wx: l.wx != null ? l.wx + b.x : null, wy: l.wy != null ? l.wy + b.y : null, depth: b.y + 1 }));
        return objs;
      },
      release: (st) => st.dropVariant(b),
      lights: () => b._lights || [],
    });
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
  // bamboo grove around the old well
  [[4400, 2760], [4470, 2900], [4060, 2680], [4520, 2640], [4330, 2950]].forEach(([x, y]) => { scene.add.image(x, y, 'bamboo').setOrigin(0.5, 0.96).setDepth(y); addWall(x - 30, y - 16, 60, 16); });
  // bottle wall for target practice
  scene.add.image(PRACTICE.x, PRACTICE.y - 70, 'lowwall').setOrigin(0.5, 1).setDepth(PRACTICE.y - 70);
  addWall(PRACTICE.x - 110, PRACTICE.y - 100, 220, 30);

  // snack table + chairs beside the shop
  scene.add.image(TABLE.x, TABLE.y, 'snacktable').setOrigin(0.5, 0.93).setDepth(TABLE.y);
  addWall(TABLE.x - 40, TABLE.y - 16, 80, 16);
  SEATS.forEach((p, i) => scene.add.image(p.x, p.y, 'chair').setOrigin(0.5, 0.93).setDepth(p.y - 2).setFlipX(i === 1));

  // godown compound wall (gate on the west side)
  const F = FENCE;
  for (let x = F.x; x < F.x + F.w; x += 120) scene.add.image(x, F.y, 'wallH').setOrigin(0, 1).setDepth(F.y).setCrop(0, 0, Math.min(120, F.x + F.w - x), 54);
  for (let x = F.x; x < F.x + F.w; x += 120) scene.add.image(x, F.y + F.h, 'wallH').setOrigin(0, 1).setDepth(F.y + F.h).setCrop(0, 0, Math.min(120, F.x + F.w - x), 54);
  addWall(F.x, F.y - 20, F.w, 20);
  addWall(F.x, F.y + F.h - 20, F.w, 20);
  for (const sx of [F.x, F.x + F.w - 22]) {
    for (let y = F.y; y < F.y + F.h - 20; y += 120) {
      if (sx === F.x && y + 120 > F.gate.y0 && y < F.gate.y1) continue;
      scene.add.image(sx, y, 'wallV').setOrigin(0, 0).setDepth(y + 120);
    }
  }
  addWall(F.x, F.y, 22, F.gate.y0 - F.y);
  addWall(F.x, F.gate.y1, 22, F.y + F.h - F.gate.y1);
  addWall(F.x + F.w - 22, F.y, 22, F.h);
  scene.add.image(F.x + 11, F.gate.y0 - 8, 'gatepost').setOrigin(0.5, 0.9).setDepth(F.gate.y0);
  scene.add.image(F.x + 11, F.gate.y1 + 30, 'gatepost').setOrigin(0.5, 0.9).setDepth(F.gate.y1 + 30);
  [[3700, 1700], [4180, 1660], [4560, 1760], [3900, 2000], [4300, 2030], [4600, 1950]].forEach(([x, y], i) => {
    scene.add.image(x, y, i % 2 ? 'cratestack' : 'drum').setOrigin(0.5, 0.92).setDepth(y);
    addWall(x - (i % 2 ? 45 : 16), y - 18, i % 2 ? 90 : 32, 18);
  });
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
  const keepClear = [...ROADS, ...SIDEWALKS, ...LANES, ...ZONES.filter((z) => z.type !== 'park'), { x: 0, y: RAIL.y - 30, w: WORLD.w, h: RAIL.h + 60 }];
  const bRects = [...BUILDINGS, ...FILLER].map((b) => ({ x: b.x - 30, y: b.y - Math.min(b.wallH + b.roofH, 260) - 30, w: b.w + 60, h: Math.min(b.wallH + b.roofH, 260) + 60 }));
  const pondRects = PONDS.map((p) => ({ x: p.x - p.rx * 1.2, y: p.y - p.ry * 1.3, w: p.rx * 2.4, h: p.ry * 2.6 }));
  pondRects.push({ x: 0, y: RIVER.y - 70, w: WORLD.w, h: RIVER.h + 130 }, { x: TABLE.x - 120, y: TABLE.y - 140, w: 240, h: 180 },
    { x: FENCE.x - 40, y: FENCE.y - 120, w: FENCE.w + 80, h: FENCE.h + 160 }, { x: PRACTICE.x - 160, y: PRACTICE.y - 200, w: 320, h: 260 });
  const points = [SPAWN, ...Object.values(INTERACT), WELL, FLAG];
  const free = (x, y, pad) => !keepClear.some((r) => inRect(x, y, r, pad)) && !bRects.some((r) => inRect(x, y, r, 0))
    && !pondRects.some((r) => inRect(x, y, r, 10)) && !points.some((p) => Phaser.Math.Distance.Between(x, y, p.x, p.y) < 150)
    && !PATHS.some((p) => p.pts.some(([px, py]) => Phaser.Math.Distance.Between(x, y, px, py) < 70));
  let trees = 0;
  for (let i = 0; i < 16000 && trees < 820; i++) {
    const x = R.between(30, WORLD.w - 30);
    const y = R.between(90, WORLD.h - 10);
    if (!free(x, y, 70)) continue;
    const kind = R.pick(['tree0', 'tree1', 'tree2', 'tree0', 'palm', 'banana']);
    scenery.add({ id: `t${trees}`, x, y, make: () => [swayer(scene.add.image(x, y, kind).setOrigin(0.5, kind === 'palm' ? 0.96 : 0.93).setDepth(y), SWAY[kind], true)] });
    addWall(x - 12, y - 14, 24, 14);
    trees++;
  }
  // palms around the ponds
  PONDS.forEach((p, i) => [[-1.1, 0.5], [1.15, -0.2], [0.6, 1.2]].forEach(([a, b], k) => {
    const x = p.x + a * p.rx; const y = p.y + b * p.ry + 40;
    if (!keepClear.some((r) => inRect(x, y, r, 20))) { scene.add.image(x, y, k === 1 ? 'palm' : 'banana').setOrigin(0.5, 0.96).setDepth(y); addWall(x - 10, y - 12, 20, 12); }
  }));
  for (let i = 0; i < 2600; i++) {
    const x = R.between(20, WORLD.w - 20);
    const y = R.between(40, WORLD.h - 10);
    if (!free(x, y, 30)) continue;
    const k = R.pick(['bush', 'flowers', 'grasstuft', 'grasstuft', 'flowers']);
    scenery.add({ id: `b${i}`, x, y, make: () => [swayer(scene.add.image(x, y, k).setOrigin(0.5, 0.9).setDepth(k === 'bush' ? y : y - 30), SWAY[k])] });
    if (k === 'bush') addWall(x - 20, y - 12, 40, 12);
  }
  // extra grass tufts on open grass (they sway; you walk through them)
  for (let i = 0; i < 9000; i++) {
    const x = R.between(20, WORLD.w - 20);
    const y = R.between(40, WORLD.h - 10);
    if (!free(x, y, 16)) continue;
    const sc = R.realInRange(0.7, 1.15);
    scenery.add({ id: `g${i}`, x, y, make: () => [swayer(scene.add.image(x, y, 'grasstuft').setOrigin(0.5, 0.9).setScale(sc).setDepth(y - 30), SWAY.grasstuft)] });
  }

  return { walls, lights, windows, imgs, wires, tops, ground, scenery };
}
