import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { CITIZEN_SHEETS } from '../art/index.js';
import { BUILDINGS, SIDEWALKS, WORLD, ROADS, ZEBRAS } from '../data/map.js';
import { Nav } from './Nav.js';
import { sfx } from '../systems/audio.js';
import { CHATTER } from '../data/text.js';

const P = (bn, en) => ({ bn, en });
const VENDOR_CALLS = {
  st_fish: [P('টাটকা মাছ! টাটকা মাছ!', 'Fresh fish! Fresh fish!'), P('ইলিশ আছে, ইলিশ!', 'Hilsa here, hilsa!'), P('রুই-কাতলা নেন!', 'Rui and katla!')],
  st_fish2: [P('চিংড়ি নেন, চিংড়ি!', 'Prawns, fresh prawns!'), P('নদীর মাছ!', 'River fish!')],
  st_veg: [P('আলু ৩০ টাকা কেজি!', 'Potatoes 30 a kilo!'), P('টাটকা সবজি!', 'Fresh vegetables!'), P('লাউ নেন, লাউ!', 'Gourds, gourds!')],
  st_fruit: [P('আম নেন, আম!', 'Mangoes, mangoes!'), P('মিষ্টি কলা!', 'Sweet bananas!'), P('ডাব আছে, ডাব!', 'Green coconuts!')],
  st_cloth: [P('নতুন কাপড়, সস্তায়!', 'New clothes, cheap!'), P('লুঙ্গি-গামছা আছে!', 'Lungis and gamchas!')],
  st_veg2: [P('চাল-ডাল সব আছে!', 'Rice, lentils, all here!'), P('তেল-লবণ নেন!', 'Oil and salt!')],
  st_toys: [P('খেলনা! বাঁশি! বেলুন!', 'Toys! Whistles! Balloons!')],
  st_sweets: [P('রসগোল্লা! মিষ্টি!', 'Rasgulla! Sweets!'), P('গরম জিলাপি!', 'Hot jilapi!')],
  st_shoes: [P('জুতা-স্যান্ডেল!', 'Shoes and sandals!')],
};
const SIT_TALK = [P('চা টা সেই হইছে!', 'Great tea!'), P('আরেক কাপ দেন চাচা!', 'Another cup, Uncle!'), P('দেশের অবস্থা দেখছো?', 'Seen the news?'), P('হা হা হা!', 'Ha ha ha!')];

// Walkers use every sidewalk, plus a few footpaths off the roads (village, field, river bank).
// They are routed with their own walk grid, so they go AROUND buildings, stalls, the tea bench and your shop queue.
const FOOTPATHS = [
  [[30, 1535], [1560, 1535]], [[1780, 1435], [3540, 1435]], [[2220, 400], [3820, 400]], [[2220, 660], [3820, 660]],
  [[2210, 180], [2210, 800]], [[1980, 2600], [3040, 2600]], [[760, 300], [1440, 300]],
].map(([[x0, y0], [x1, y1]]) => (y0 === y1 ? { x: x0, y: y0 - 8, w: x1 - x0, h: 16, dir: 'h' } : { x: x0 - 8, y: y0, w: 16, h: y1 - y0, dir: 'v' }));
// Sidewalks run straight through junctions, so cut every strip where it crosses a road:
// walkers stay on their own piece of pavement and only cross a road on a zebra crossing.
function cutByRoads(r) {
  let parts = [[r.dir === 'h' ? r.x : r.y, r.dir === 'h' ? r.x + r.w : r.y + r.h]];
  for (const rd of ROADS) {
    const overlap = r.dir === 'h' ? rd.y < r.y + r.h && rd.y + rd.h > r.y : rd.x < r.x + r.w && rd.x + rd.w > r.x;
    if (!overlap) continue;
    const a = (r.dir === 'h' ? rd.x : rd.y) - 14; const b = (r.dir === 'h' ? rd.x + rd.w : rd.y + rd.h) + 14;
    parts = parts.flatMap(([p0, p1]) => (b <= p0 || a >= p1 ? [[p0, p1]] : [[p0, a], [b, p1]].filter(([u, v]) => v - u > 60)));
  }
  return parts.map(([p0, p1]) => (r.dir === 'h' ? { ...r, x: p0, w: p1 - p0 } : { ...r, y: p0, h: p1 - p0 }));
}
const STRIPS = [...SIDEWALKS, ...FOOTPATHS].flatMap(cutByRoads).filter((r) => (r.dir === 'h' ? r.w : r.h) > 160);
// zebra crossings join the strips on both sides of a road
const stripAt = (x, y) => STRIPS.find((r) => x > r.x - 30 && x < r.x + r.w + 30 && y > r.y - 30 && y < r.y + r.h + 30);
for (const z of ZEBRAS) {
  const ends = z.dir === 'v'
    ? [[z.x + z.w / 2, z.y - 14], [z.x + z.w / 2, z.y + z.h + 14]]
    : [[z.x - 14, z.y + z.h / 2], [z.x + z.w + 14, z.y + z.h / 2]];
  const [A, B] = ends.map(([x, y]) => stripAt(x, y));
  if (!A || !B || A === B) continue;
  (A.cross ||= []).push({ from: ends[0], to: ends[1], next: B });
  (B.cross ||= []).push({ from: ends[1], to: ends[0], next: A });
}
// places walkers keep out of (besides walls): your shop counter + queue, the tea-stall bench
const AVOID = [{ x: 700, y: 826, w: 330, h: 96 }, { x: 330, y: 836, w: 160, h: 50 }];
const WALKERS = 16;

export class Life {
  constructor(scene) {
    this.scene = scene;
    this.actors = [];
    this.flyers = [];
    const pick = (i) => CITIZEN_SHEETS[i % CITIZEN_SHEETS.length];

    // walkers: a crowd that lives around you (spawned out of sight, removed far away)
    this.pick = pick;
    this.walkNav = new Nav(WORLD.w, WORLD.h, [...(scene.world?.walls || []), ...AVOID], 4, ROADS, ZEBRAS);
    this.walkers = [];
    this.nextWalker = 0;

    // market vendors behind their counters, calling out
    for (const b of BUILDINGS.filter((x) => VENDOR_CALLS[x.id])) {
      const s = pick(b.id.length * 3);
      const v = new Actor(scene, b.x + b.w / 2 - 30, b.y - 6, s.key);
      v.depthOffset = 16; // behind the counter front
      v.calls = VENDOR_CALLS[b.id];
      this.actors.push(v);
      scene.time.addEvent({ delay: Phaser.Math.Between(4000, 7000), loop: true, callback: () => { if (this.near(v, 700)) v.say(Phaser.Utils.Array.GetRandom(v.calls), 2200, { bg: 0xfff8e1 }); } });
    }

    // two men sitting on the bench at the tea stall
    [[388, 862], [436, 862]].forEach(([x, y], i) => {
      const a = new Actor(scene, x, y, pick(i + 5).key);
      a.play('sit');
      a.depthOffset = 20;
      this.actors.push(a);
      scene.time.addEvent({ delay: 5000 + i * 2600, loop: true, callback: () => { if (this.near(a, 600) && Math.random() < 0.6) a.say(Phaser.Utils.Array.GetRandom(SIT_TALK), 2200); } });
    });

    // porter carrying rice sacks from the aratt to the pickup
    const porter = new Actor(scene, 1880, 870, 'p_puller', { speed: 70 });
    porter.sack = scene.add.image(0, 0, 'sacks').setScale(0.35).setVisible(false);
    this.actors.push(porter);
    this.porter = porter;
    this.porterLoop(porter);

    // cricket on the field
    this.cricket();

    // hens in the village, dog, crows on the wires
    this.hens = [];
    for (let i = 0; i < 6; i++) {
      const h = scene.add.sprite(1150 + Math.random() * 250, 430 + Math.random() * 120, `hen${i % 2}`, 'a').setOrigin(0.5, 0.9);
      h.play(`hen${i % 2}_peck`);
      h.anims.timeScale = 0.6 + Math.random() * 0.8;
      this.hens.push(h);
      this.henWander(h);
    }
    this.dog = scene.add.sprite(900, 1066, 'dog', 'a').setOrigin(0.5, 0.9);
    this.dogWander();
  }

  near(a, d) { const p = this.scene.player; return p && Phaser.Math.Distance.Between(a.x, a.y, p.x, p.y) < d; }

  // a random walkable spot on a strip (sidewalk/footpath)
  stripPoint(r, near = null, span = 0) {
    for (let k = 0; k < 6; k++) {
      let x; let y;
      if (r.dir === 'h') { y = r.y + r.h / 2 + Phaser.Math.Between(-4, 4); x = near && span ? Phaser.Math.Clamp(near.x + Phaser.Math.Between(-span, span), r.x + 10, r.x + r.w - 10) : r.x + 10 + Math.random() * (r.w - 20); }
      else { x = r.x + r.w / 2 + Phaser.Math.Between(-4, 4); y = near && span ? Phaser.Math.Clamp(near.y + Phaser.Math.Between(-span, span), r.y + 10, r.y + r.h - 10) : r.y + 10 + Math.random() * (r.h - 20); }
      if (this.walkNav.walkable(x, y)) return { x, y };
    }
    return null;
  }

  spawnWalker(p, offscreen = true) {
    const view = this.scene.cameras.main.worldView;
    const near = STRIPS.filter((r) => r.x < p.x + 1100 && r.x + r.w > p.x - 1100 && r.y < p.y + 800 && r.y + r.h > p.y - 800);
    if (!near.length) return;
    const r = Phaser.Utils.Array.GetRandom(near);
    const pt = this.stripPoint(r, p, 1000);
    if (!pt || (offscreen && view.contains(pt.x, pt.y + 40)) || Math.hypot(pt.x - p.x, pt.y - p.y) > 1300) return;
    const s = this.pick(Phaser.Math.Between(0, 99));
    const a = new Actor(this.scene, pt.x, pt.y, s.key, { scale: s.kid ? 0.8 : 1, speed: Phaser.Math.Between(60, 95) });
    a.strip = r;
    this.actors.push(a);
    this.walkers.push(a);
    this.walk(a);
  }

  removeWalker(a) {
    a.dead = true;
    a.destroy();
    this.actors = this.actors.filter((x) => x !== a);
    this.walkers = this.walkers.filter((x) => x !== a);
  }

  async walk(a) {
    const wait = (ms) => new Promise((r) => this.scene.time.delayedCall(ms, r));
    await wait(Phaser.Math.Between(0, 1500));
    while (!a.dead && a.spr.active) {
      // now and then: cross the road on a zebra to the pavement on the other side
      const cr = a.strip.cross && Math.random() < 0.35 ? Phaser.Utils.Array.GetRandom(a.strip.cross) : null;
      if (cr) {
        const path = this.walkNav.find(a.x, a.y, cr.from[0], cr.from[1], 6000);
        if (path && path.length) {
          await a.walkPath(path);
          if (a.dead || !a.spr.active) return;
          await wait(Phaser.Math.Between(300, 900)); // look left, look right
          if (a.dead || !a.spr.active) return;
          a.crossing = true;
          await a.moveTo(cr.to[0], cr.to[1]);
          a.crossing = false;
          a.strip = cr.next;
          continue;
        }
      }
      const to = this.stripPoint(a.strip, a, 600);
      const path = to && this.walkNav.find(a.x, a.y, to.x, to.y, 6000);
      if (path && path.length) await a.walkPath(path);
      if (a.dead || !a.spr.active) return;
      if (this.near(a, 380) && Math.random() < 0.25) a.say(Phaser.Utils.Array.GetRandom(CHATTER), 2400);
      await wait(Phaser.Math.Between(600, 3500));
    }
  }

  updateWalkers(time) {
    const p = this.scene.player;
    if (!p) return;
    const view = this.scene.cameras.main.worldView;
    for (const a of [...this.walkers]) {
      if (Math.hypot(a.x - p.x, a.y - p.y) > 1700 && !view.contains(a.x, a.y)) this.removeWalker(a);
    }
    if (time > this.nextWalker && this.walkers.length < WALKERS) {
      this.nextWalker = time + 350;
      this.spawnWalker(p, this.walkers.length > 6);
    }
    // dev check: nobody may ever stand inside a wall
    if (import.meta.env.DEV && time - (this.lastCheck || 0) > 1000) {
      this.lastCheck = time;
      const walls = this.scene.world?.walls || [];
      for (const a of this.walkers) {
        const bad = walls.some((w) => { const b = w.body; return a.x > b.x + 2 && a.x < b.x + b.width - 2 && a.y > b.y + 2 && a.y < b.y + b.height - 2; });
        if (bad) { window.__walkBad = (window.__walkBad || 0) + 1; console.warn('walker inside a wall', Math.round(a.x), Math.round(a.y)); }
      }
    }
  }

  async porterLoop(p) {
    while (p.spr.active) {
      p.sack.setVisible(true);
      await p.moveTo(2150, 878, 60);
      p.sack.setVisible(false);
      p.say(P('উফ্‌, ভারী!', 'Oof, heavy!'), 1500);
      await new Promise((r) => this.scene.time.delayedCall(1200, r));
      await p.moveTo(1880, 872, 80);
      await new Promise((r) => this.scene.time.delayedCall(1500, r));
    }
  }

  cricket() {
    const s = this.scene;
    const bx = 470;
    const bat = new Actor(s, bx, 1700, CITIZEN_SHEETS[4].key, { scale: 0.8 });
    bat.face('down');
    const bowl = new Actor(s, bx, 1880, CITIZEN_SHEETS[7].key, { scale: 0.8 });
    bowl.face('up');
    const field = new Actor(s, 650, 1780, CITIZEN_SHEETS[4].key, { scale: 0.8 });
    this.actors.push(bat, bowl, field);
    const ball = s.add.circle(bx, 1880, 5, 0xc62828).setStrokeStyle(1.5, 0x1e1a2b).setDepth(2000);
    const stumps = s.add.rectangle(bx, 1676, 18, 26, 0xf5deb3).setStrokeStyle(1.5, 0x5d4037).setDepth(1677);
    const batStick = s.add.rectangle(bx + 12, 1678, 6, 30, 0xd7a86e).setStrokeStyle(1.5, 0x5d4037).setOrigin(0.5, 1).setDepth(1702);
    const loop = async () => {
      while (bat.spr.active) {
        await bowl.moveTo(bx, 1820, 140, 'run');
        ball.setPosition(bx, 1800).setVisible(true);
        await new Promise((r) => s.tweens.add({ targets: ball, y: 1690, duration: 450, onComplete: r }));
        s.tweens.add({ targets: batStick, angle: -110, duration: 120, yoyo: true });
        const tx = Phaser.Math.Between(560, 790);
        const ty = Phaser.Math.Between(1640, 1920);
        s.tweens.add({ targets: ball, x: tx, y: ty, duration: 900, ease: 'Quad.Out' });
        if (this.near(bat, 600) && Math.random() < 0.4) bat.say(Phaser.Utils.Array.GetRandom([P('চার!', 'Four!'), P('ছক্কা!!', 'Six!!'), P('আউট না, আউট না!', 'Not out, not out!')]), 1500);
        await field.moveTo(tx, ty, 150, 'run');
        s.tweens.add({ targets: ball, x: bx, y: 1880, duration: 700 });
        await Promise.all([bowl.moveTo(bx, 1880, 90), field.moveTo(650, 1780, 100)]);
        await new Promise((r) => s.time.delayedCall(1200, r));
      }
    };
    loop();
  }

  henWander(h) {
    const s = this.scene;
    const tx = Phaser.Math.Clamp(h.x + Phaser.Math.Between(-90, 90), 1100, 1470);
    const ty = Phaser.Math.Clamp(h.y + Phaser.Math.Between(-60, 60), 400, 600);
    h.setFlipX(tx < h.x);
    s.tweens.add({ targets: h, x: tx, y: ty, duration: Phaser.Math.Between(1200, 2600), delay: Phaser.Math.Between(500, 3000), onComplete: () => h.active && this.henWander(h) });
  }

  dogWander() {
    const d = this.dog;
    const tx = Phaser.Math.Between(80, 1500);
    d.setFlipX(tx < d.x);
    d.play('dog_walk');
    this.scene.tweens.add({
      targets: d, x: tx, duration: Math.abs(tx - d.x) * 18, onComplete: () => {
        d.anims.stop(); d.setFrame('a');
        this.scene.time.delayedCall(Phaser.Math.Between(2000, 6000), () => this.dogWander());
      },
    });
  }

  // crows sitting on wires fly away when the player comes close
  addCrows(tops) {
    this.crows = [];
    for (let i = 0; i < tops.length - 1; i += 2) {
      const [x1, y1] = tops[i];
      const [x2] = tops[i + 1];
      const x = x1 + (x2 - x1) * (0.3 + Math.random() * 0.4);
      const y = y1 + 34;
      const c = this.scene.add.image(x, y, 'crow', 'sit').setOrigin(0.5, 1).setDepth(8001).setFlipX(Math.random() < 0.5);
      c.home = { x, y };
      this.crows.push(c);
    }
  }

  update(time = this.scene.time.now) {
    this.updateWalkers(time);
    for (const a of this.actors) a.update();
    if (this.porter.sack.visible) this.porter.sack.setPosition(this.porter.x, this.porter.y - 92).setDepth(this.porter.y + 1);
    for (const h of this.hens) h.setDepth(h.y);
    this.dog.setDepth(this.dog.y);
    const p = this.scene.player;
    if (this.crows && p) {
      for (const c of this.crows) {
        if (!c.flying && Math.abs(p.x - c.x) < 110 && Math.abs(p.y - (c.y + 170)) < 160) {
          c.flying = true;
          c.setFrame('fly');
          sfx.crow();
          const dir = Math.random() < 0.5 ? -1 : 1;
          c.setFlipX(dir < 0);
          this.scene.tweens.add({
            targets: c, x: c.x + dir * 600, y: c.y - 400, duration: 2200, ease: 'Quad.In',
            onComplete: () => this.scene.time.delayedCall(15000, () => {
              c.setPosition(c.home.x, c.home.y - 300).setFrame('fly');
              this.scene.tweens.add({ targets: c, y: c.home.y, duration: 1500, ease: 'Quad.Out', onComplete: () => { c.setFrame('sit'); c.flying = false; } });
            }),
          });
        }
      }
    }
  }
}
