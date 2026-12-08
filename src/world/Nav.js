// Walk-grid pathfinding (A*) on 32px cells, built from the static wall colliders.
const CELL = 32;

export class Nav {
  // soft: rects you may cross but should not walk along (roads, for pedestrians); free: rects carved back out of soft (zebras)
  constructor(worldW, worldH, walls, pad = 12, soft = null, free = null) {
    this.cols = Math.ceil(worldW / CELL);
    this.rows = Math.ceil(worldH / CELL);
    this.block = new Uint8Array(this.cols * this.rows);
    for (const w of walls) {
      const b = w.body ? { x: w.body.x, y: w.body.y, w: w.body.width, h: w.body.height } : w;
      const c0 = Math.max(0, Math.floor((b.x - pad) / CELL));
      const c1 = Math.min(this.cols - 1, Math.floor((b.x + b.w + pad) / CELL));
      const r0 = Math.max(0, Math.floor((b.y - pad) / CELL));
      const r1 = Math.min(this.rows - 1, Math.floor((b.y + b.h + pad) / CELL));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) this.block[r * this.cols + c] = 1;
    }
    if (soft) {
      this.soft = new Uint8Array(this.cols * this.rows);
      const mark = (b, v, inset) => {
        const c0 = Math.max(0, Math.floor((b.x + inset) / CELL)); const c1 = Math.min(this.cols - 1, Math.floor((b.x + b.w - inset) / CELL));
        const r0 = Math.max(0, Math.floor((b.y + inset) / CELL)); const r1 = Math.min(this.rows - 1, Math.floor((b.y + b.h - inset) / CELL));
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) this.soft[r * this.cols + c] = v;
      };
      for (const b of soft) mark(b, 1, 6);
      for (const b of free || []) mark(b, 0, -8);
    }
  }
  isSoft(x, y) { if (!this.soft) return false; const [c, r] = this.cellOf(x, y); return this.soft[r * this.cols + c] === 1; }

  cellOf(x, y) { return [Math.min(this.cols - 1, Math.max(0, Math.floor(x / CELL))), Math.min(this.rows - 1, Math.max(0, Math.floor(y / CELL)))]; }
  blocked(c, r) { return c < 0 || r < 0 || c >= this.cols || r >= this.rows || this.block[r * this.cols + c] === 1; }
  walkable(x, y) { const [c, r] = this.cellOf(x, y); return !this.blocked(c, r); }

  // nearest free cell to (x,y) (spiral search)
  nearestFree(c, r, max = 8) {
    if (!this.blocked(c, r)) return [c, r];
    for (let d = 1; d <= max; d++) {
      let best = null; let bd = 1e9;
      for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== d || this.blocked(c + dc, r + dr)) continue;
        const dd = dc * dc + dr * dr;
        if (dd < bd) { bd = dd; best = [c + dc, r + dr]; }
      }
      if (best) return best;
    }
    return null;
  }

  // straight walk possible between two points? (sampled every half cell)
  clear(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.ceil(d / (CELL / 2));
    // a straight line may only run over soft ground (a road) if it starts or ends there (crossing it)
    const softOk = !this.soft || this.isSoft(x0, y0) || this.isSoft(x1, y1);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t; const y = y0 + (y1 - y0) * t;
      if (!this.walkable(x, y) || (!softOk && this.isSoft(x, y))) return false;
    }
    return true;
  }

  // Returns a list of [x,y] waypoints (not including the start), or null.
  find(x0, y0, x1, y1, maxNodes = 30000) {
    let [sc, sr] = this.cellOf(x0, y0);
    const s = this.nearestFree(sc, sr, 3);
    if (!s) return null;
    [sc, sr] = s;
    const g0 = this.cellOf(x1, y1);
    const g = this.nearestFree(g0[0], g0[1], 10);
    if (!g) return null;
    const [gc, gr] = g;
    const goalExact = g[0] === g0[0] && g[1] === g0[1];
    if (sc === gc && sr === gr) return [[x1, y1]];
    if (goalExact && this.clear(x0, y0, x1, y1)) return [[x1, y1]];

    const N = this.cols * this.rows;
    const gScore = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heap = new MinHeap();
    const idx = (c, r) => r * this.cols + c;
    const h = (c, r) => { const dx = Math.abs(c - gc); const dy = Math.abs(r - gr); return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy); };
    const start = idx(sc, sr);
    const goal = idx(gc, gr);
    gScore[start] = 0;
    heap.push(start, h(sc, sr));
    let seen = 0;
    while (heap.size) {
      const cur = heap.pop();
      if (cur === goal) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (++seen > maxNodes) return null;
      const c = cur % this.cols; const r = (cur - c) / this.cols;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nc = c + dc; const nr = r + dr;
        if (this.blocked(nc, nr)) continue;
        if (dr && dc && (this.blocked(c + dc, r) || this.blocked(c, r + dr))) continue; // no corner cutting
        const ni = idx(nc, nr);
        if (closed[ni]) continue;
        const ng = gScore[cur] + (dr && dc ? Math.SQRT2 : 1) + (this.soft && this.soft[ni] ? 5 : 0);
        if (ng < gScore[ni]) { gScore[ni] = ng; came[ni] = cur; heap.push(ni, ng + h(nc, nr)); }
      }
    }
    if (came[goal] === -1) return null;
    // rebuild + string-pull
    const cells = [];
    for (let i = goal; i !== start; i = came[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map((i) => [(i % this.cols) * CELL + CELL / 2, Math.floor(i / this.cols) * CELL + CELL / 2]);
    if (goalExact) pts[pts.length - 1] = [x1, y1];
    const out = [];
    let ax = x0; let ay = y0; let k = 0;
    while (k < pts.length) {
      let far = k;
      for (let j = pts.length - 1; j > k; j--) if (this.clear(ax, ay, pts[j][0], pts[j][1])) { far = j; break; }
      out.push(pts[far]);
      [ax, ay] = pts[far];
      k = far + 1;
    }
    return out;
  }
}

class MinHeap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const k = this.k; const p = this.p;
    k.push(key); p.push(pri);
    let i = k.length - 1;
    while (i > 0) {
      const par = (i - 1) >> 1;
      if (p[par] <= p[i]) break;
      [k[par], k[i]] = [k[i], k[par]]; [p[par], p[i]] = [p[i], p[par]];
      i = par;
    }
  }
  pop() {
    const k = this.k; const p = this.p;
    const top = k[0];
    const lk = k.pop(); const lp = p.pop();
    if (k.length) {
      k[0] = lk; p[0] = lp;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1; const r = l + 1; let m = i;
        if (l < k.length && p[l] < p[m]) m = l;
        if (r < k.length && p[r] < p[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]]; [p[m], p[i]] = [p[i], p[m]];
        i = m;
      }
    }
    return top;
  }
}
