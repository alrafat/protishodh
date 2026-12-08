import { roads } from './Roads.js';
import { bus } from '../systems/bus.js';
import { sfx } from '../systems/audio.js';

// GPS: pick a place on the map → a blue route along the roads, drawn as flowing dots on the ground,
// on the minimap and on the big map. It re-routes as you move and switches off when you arrive.
export class Gps {
  constructor(scene) {
    this.s = scene;
    this.target = null;
    this.line = null;
    this.g = scene.add.graphics().setDepth(-50);
    this.next = 0;
  }

  get x() { return this.target?.x; }
  get y() { return this.target?.y; }

  set(x, y, name = null) {
    this.target = { x, y, name };
    this.recalc();
    sfx.pop();
    bus.emit('toast', { bn: '🧭 GPS চালু — নীল পথ ধরে যাও', en: '🧭 GPS on — follow the blue route' });
  }

  clear() { this.target = null; this.line = null; this.g.clear(); }

  recalc() {
    const pa = this.s.pa;
    const { x, y } = this.target;
    const direct = Math.hypot(x - pa.x, y - pa.y);
    const pts = direct > 500 ? roads.route(pa.x, pa.y, x, y) : null;
    this.line = pts ? [[pa.x, pa.y], ...pts.map((p) => [p.x, p.y]), [x, y]] : [[pa.x, pa.y], [x, y]];
    this.from = [pa.x, pa.y];
  }

  update(time) {
    if (!this.target) return;
    const pa = this.s.pa;
    if (Math.hypot(pa.x - this.target.x, pa.y - this.target.y) < 150) {
      bus.emit('toast', { bn: '🧭 পৌঁছে গেছো!', en: '🧭 You have arrived!' });
      sfx.cash?.();
      this.clear();
      return;
    }
    if (time > this.next) {
      this.next = time + 800;
      if (Math.hypot(pa.x - this.from[0], pa.y - this.from[1]) > 70) this.recalc();
    }
    this.line[0] = [pa.x, pa.y];
    this.draw(time);
  }

  // flowing dots along the first stretch of the route (only what is near the screen)
  draw(time) {
    const g = this.g;
    g.clear();
    const v = this.s.cameras.main.worldView;
    const STEP = 46;
    let off = (time / 22) % STEP;
    let walked = 0;
    for (let i = 1; i < this.line.length && walked < 2600; i++) {
      const [ax, ay] = this.line[i - 1]; const [bx, by] = this.line[i];
      const d = Math.hypot(bx - ax, by - ay);
      for (let t = off; t < d; t += STEP) {
        const x = ax + ((bx - ax) * t) / d; const y = ay + ((by - ay) * t) / d;
        if (walked + t < 40) continue; // not right under your feet
        if (x < v.x - 40 || x > v.right + 40 || y < v.y - 40 || y > v.bottom + 40) continue;
        g.fillStyle(0xffffff, 0.85).fillCircle(x, y, 7.5);
        g.fillStyle(0x1a73e8, 0.9).fillCircle(x, y, 5.5);
      }
      off = off + (Math.floor((d - off) / STEP) + 1) * STEP - d;
      walked += d;
    }
    // destination pin
    const { x, y } = this.target;
    if (x > v.x - 60 && x < v.right + 60 && y > v.y - 60 && y < v.bottom + 60) {
      const bob = Math.sin(time / 200) * 4;
      g.fillStyle(0x000000, 0.25).fillEllipse(x, y + 4, 26, 8);
      g.fillStyle(0xd93025, 1).fillCircle(x, y - 34 + bob, 13).fillTriangle(x - 11, y - 28 + bob, x + 11, y - 28 + bob, x, y - 4 + bob);
      g.fillStyle(0xffffff, 1).fillCircle(x, y - 34 + bob, 5);
    }
  }

  destroy() { this.g.destroy(); }
}

