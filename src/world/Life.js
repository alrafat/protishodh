import Phaser from 'phaser';
import { Actor } from './Actor.js';
import { CITIZEN_SHEETS } from '../art/index.js';
import { BUILDINGS } from '../data/map.js';
import { sfx } from '../systems/audio.js';

const CHATTER = [
  'আজকে গরম বেশি!', 'চা খাবেন নাকি?', 'বাজারে আজ মাছের দাম বেশি!', 'কালকের খেলা দেখছো?', 'রিকশা! এই রিকশা!',
  'আরে ভাই, কেমন আছেন?', 'বৃষ্টি আসবে মনে হয়...', 'অফিসে দেরি হয়ে গেল!', 'আম্মা বাজার করতে পাঠাইছে।', 'এই শহরে কিছু একটা গড়বড় আছে...',
];
const VENDOR_CALLS = {
  st_fish: ['টাটকা মাছ! টাটকা মাছ!', 'ইলিশ আছে, ইলিশ!', 'রুই-কাতলা নেন!'],
  st_veg: ['আলু ৩০ টাকা কেজি!', 'টাটকা সবজি!', 'লাউ নেন, লাউ!'],
  st_fruit: ['আম নেন, আম!', 'মিষ্টি কলা!', 'ডাব আছে, ডাব!'],
  st_cloth: ['নতুন কাপড়, সস্তায়!', 'লুঙ্গি-গামছা আছে!'],
  st_veg2: ['চাল-ডাল সব আছে!', 'তেল-লবণ নেন!'],
};
const SIT_TALK = ['চা টা সেই হইছে!', 'আরেক কাপ দেন চাচা!', 'দেশের অবস্থা দেখছো?', 'হা হা হা!'];

// Pedestrian routes along sidewalks and lanes (each is a polyline people walk back and forth on)
const ROUTES = [
  [[20, 862], [1550, 862]], [[1780, 862], [3180, 862]],
  [[20, 1062], [1550, 1062]], [[1780, 1062], [3180, 1062]],
  [[1585, 30], [1585, 1980]], [[1745, 30], [1745, 1980]],
  [[30, 1535], [1560, 1535]], [[1780, 1435], [3180, 1435]],
  [[2220, 400], [3120, 400]], [[2220, 660], [3120, 660]], [[2210, 180], [2210, 800]],
];

export class Life {
  constructor(scene) {
    this.scene = scene;
    this.actors = [];
    this.flyers = [];
    const pick = (i) => CITIZEN_SHEETS[i % CITIZEN_SHEETS.length];

    // walkers
    for (let i = 0; i < 18; i++) {
      const s = pick(i);
      const route = ROUTES[i % ROUTES.length];
      const t = Math.random();
      const x = route[0][0] + (route[1][0] - route[0][0]) * t;
      const y = route[0][1] + (route[1][1] - route[0][1]) * t;
      const a = new Actor(scene, x, y, s.key, { scale: s.kid ? 0.8 : 1, speed: Phaser.Math.Between(60, 95) });
      a.route = route;
      this.actors.push(a);
      this.walk(a);
    }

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

  async walk(a) {
    while (a.spr.active) {
      const [[x1, y1], [x2, y2]] = a.route;
      const t = Math.random();
      await a.moveTo(x1 + (x2 - x1) * t + Phaser.Math.Between(-6, 6), y1 + (y2 - y1) * t + Phaser.Math.Between(-8, 8));
      if (!a.spr.active) return;
      if (this.near(a, 380) && Math.random() < 0.25) a.say(Phaser.Utils.Array.GetRandom(CHATTER), 2400);
      await new Promise((r) => this.scene.time.delayedCall(Phaser.Math.Between(600, 3500), r));
    }
  }

  async porterLoop(p) {
    while (p.spr.active) {
      p.sack.setVisible(true);
      await p.moveTo(2150, 878, 60);
      p.sack.setVisible(false);
      p.say('উফ্‌, ভারী!', 1500);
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
        if (this.near(bat, 600) && Math.random() < 0.4) bat.say(Phaser.Utils.Array.GetRandom(['চার!', 'ছক্কা!!', 'আউট না, আউট না!']), 1500);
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

  update() {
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
