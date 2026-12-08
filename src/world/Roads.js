import { ROADS, SIDEWALKS, ZONES, BRIDGES, RIVER } from '../data/map.js';

// The road network as a graph. Every road is an axis-aligned rect; nodes sit where roads meet
// (and at dead ends), edges run along a road between neighbouring nodes.
// Vehicles drive on the LEFT (Bangladesh): going east they use the upper half of a horizontal road,
// going south they use the right-hand (east) half of a vertical road.

const TOL = 3;
const touch = (a, b) => a.x <= b.x + b.w + TOL && b.x <= a.x + a.w + TOL && a.y <= b.y + b.h + TOL && b.y <= a.y + a.h + TOL;

// lane "foot" line of a road for a direction: horizontal → a y, vertical → an x
export function laneOf(road, sign) {
  if (road.dir === 'h') return Math.round(road.y + road.h * (sign > 0 ? 0.42 : 0.9));
  return Math.round(road.x + road.w * (sign > 0 ? 0.72 : 0.28));
}

class Graph {
  constructor(roads) {
    this.roads = roads;
    this.nodes = [];
    const byRoad = new Map(roads.map((r) => [r, []]));
    const key = new Map();
    const node = (x, y) => {
      const k = `${Math.round(x)},${Math.round(y)}`;
      if (key.has(k)) return key.get(k);
      const n = { id: this.nodes.length, x: Math.round(x), y: Math.round(y), edges: [] };
      this.nodes.push(n); key.set(k, n);
      return n;
    };
    const hs = roads.filter((r) => r.dir === 'h');
    const vs = roads.filter((r) => r.dir === 'v');
    for (const h of hs) for (const v of vs) {
      if (!touch(h, v)) continue;
      const n = node(v.x + v.w / 2, h.y + h.h / 2);
      byRoad.get(h).push(n); byRoad.get(v).push(n);
    }
    // dead ends (a few px inside the road's ends)
    for (const r of roads) {
      const list = byRoad.get(r);
      const ends = r.dir === 'h'
        ? [[r.x + 20, r.y + r.h / 2], [r.x + r.w - 20, r.y + r.h / 2]]
        : [[r.x + r.w / 2, r.y + 20], [r.x + r.w / 2, r.y + r.h - 20]];
      for (const [x, y] of ends) {
        const along = r.dir === 'h' ? x : y;
        if (!list.some((n) => Math.abs((r.dir === 'h' ? n.x : n.y) - along) < 80)) { const n = node(x, y); n.deadEnd = true; list.push(n); }
      }
    }
    for (const [r, list] of byRoad) {
      list.sort((a, b) => (r.dir === 'h' ? a.x - b.x : a.y - b.y));
      for (let i = 0; i + 1 < list.length; i++) {
        const a = list[i]; const b = list[i + 1];
        const len = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
        if (len < 1) continue;
        a.edges.push({ to: b, road: r, len });
        b.edges.push({ to: a, road: r, len });
      }
      r.nodes = list;
    }
  }

  // nearest point on any road's centre line
  snap(x, y) {
    let best = null; let bd = Infinity;
    for (const r of this.roads) {
      const px = r.dir === 'h' ? clamp(x, r.x + 20, r.x + r.w - 20) : r.x + r.w / 2;
      const py = r.dir === 'h' ? r.y + r.h / 2 : clamp(y, r.y + 20, r.y + r.h - 20);
      const d = Math.hypot(px - x, py - y);
      if (d < bd) { bd = d; best = { road: r, x: px, y: py, d }; }
    }
    return best;
  }

  // the two nodes on either side of a snapped point
  around(sp) {
    const r = sp.road; const at = r.dir === 'h' ? sp.x : sp.y;
    let lo = null; let hi = null;
    for (const n of r.nodes) {
      const v = r.dir === 'h' ? n.x : n.y;
      if (v <= at) lo = n;
      if (v >= at && !hi) hi = n;
    }
    return [lo, hi].filter(Boolean);
  }

  // centre-line route: list of { x, y, road } where road is the road of the segment that ENDS at this point
  route(x0, y0, x1, y1) {
    const A = this.snap(x0, y0); const B = this.snap(x1, y1);
    if (A.road === B.road) return [{ x: A.x, y: A.y, road: A.road }, { x: B.x, y: B.y, road: B.road }];
    // Dijkstra from A's neighbours to B's neighbours (graph is small)
    const dist = new Map(); const prev = new Map(); const via = new Map();
    const open = [];
    for (const n of this.around(A)) { const d = Math.abs(n.x - A.x) + Math.abs(n.y - A.y); dist.set(n, d); via.set(n, A.road); open.push(n); }
    const goals = new Map(this.around(B).map((n) => [n, Math.abs(n.x - B.x) + Math.abs(n.y - B.y)]));
    const done = new Set();
    let bestGoal = null; let bestCost = Infinity;
    while (open.length) {
      open.sort((a, b) => dist.get(a) - dist.get(b));
      const n = open.shift();
      if (done.has(n)) continue;
      done.add(n);
      const dn = dist.get(n);
      if (dn >= bestCost) break;
      if (goals.has(n) && dn + goals.get(n) < bestCost) { bestCost = dn + goals.get(n); bestGoal = n; }
      for (const e of n.edges) {
        const nd = dn + e.len;
        if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, n); via.set(e.to, e.road); open.push(e.to); }
      }
    }
    if (!bestGoal) return null;
    const chain = [];
    for (let n = bestGoal; n; n = prev.get(n)) chain.unshift(n);
    const pts = [{ x: A.x, y: A.y, road: A.road }];
    for (const n of chain) pts.push({ x: n.x, y: n.y, road: via.get(n) });
    pts.push({ x: B.x, y: B.y, road: B.road });
    return dedupe(pts);
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function dedupe(pts) {
  const out = [];
  for (const p of pts) {
    const l = out[out.length - 1];
    if (l && Math.abs(l.x - p.x) < 1 && Math.abs(l.y - p.y) < 1) { l.road = l.road || p.road; continue; }
    out.push(p);
  }
  return out;
}

export const roads = new Graph(ROADS);

// centre-line points → driving-lane points (keep left). Corners take x from the vertical leg and y from the horizontal one.
export function toLane(pts) {
  if (!pts || pts.length < 2) return pts ? pts.map((p) => [p.x, p.y]) : null;
  const segs = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]; const b = pts[i + 1];
    const horiz = Math.abs(b.y - a.y) < Math.abs(b.x - a.x);
    const road = b.road || a.road;
    const sign = horiz ? Math.sign(b.x - a.x) : Math.sign(b.y - a.y);
    if (!sign) continue;
    segs.push({ a, b, horiz, lane: laneOf(road.dir === (horiz ? 'h' : 'v') ? road : { dir: horiz ? 'h' : 'v', x: a.x - 50, y: a.y - 50, w: 100, h: 100 }, sign) });
  }
  if (!segs.length) return [[pts[0].x, pts[0].y]];
  const at = (s, p) => (s.horiz ? [p.x, s.lane] : [s.lane, p.y]);
  const out = [at(segs[0], segs[0].a)];
  for (let i = 0; i + 1 < segs.length; i++) {
    const s = segs[i]; const n = segs[i + 1];
    if (s.horiz === n.horiz) { out.push(at(s, s.b)); if (s.lane !== n.lane) out.push(at(n, n.a)); continue; }
    out.push(s.horiz ? [n.lane, s.lane] : [s.lane, n.lane]);
  }
  const last = segs[segs.length - 1];
  out.push(at(last, last.b));
  return out;
}

export const pathLength = (p) => { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return d; };

// lane route between two world points (for hired rides, GPS, traffic)
export function routeOnRoads(x0, y0, x1, y1) { return toLane(roads.route(x0, y0, x1, y1)); }

// road distance between two points (fares)
export function roadDistance(x0, y0, x1, y1) {
  const A = roads.snap(x0, y0); const B = roads.snap(x1, y1);
  const p = routeOnRoads(x0, y0, x1, y1);
  return (p ? pathLength(p) : Math.hypot(x1 - x0, y1 - y0)) + A.d + B.d;
}

// paved ground: roads, sidewalks, bridges and paved squares (bikes go full speed here)
const PAVED = [
  ...ROADS, ...SIDEWALKS,
  ...BRIDGES.map((B) => ({ x: B.x, y: RIVER.y - 40, w: B.w, h: RIVER.h + 80 })),
  ...ZONES.filter((z) => z.type === 'plaza' || z.type === 'yard'),
];
export function onRoad(x, y, pad = 6) {
  for (const r of PAVED) if (x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad) return true;
  return false;
}

// a random drive: starts at node n (coming from `from`), goes `count` edges without U-turns unless at a dead end
export function randomDrive(n, from = null, count = 8, rand = Math.random, ok = () => true) {
  const out = [n]; let prev = from; let cur = n;
  for (let i = 0; i < count; i++) {
    const good = cur.edges.filter(ok);
    let opts = good.filter((e) => e.to !== prev);
    if (!opts.length) opts = good;
    if (!opts.length) break;
    // prefer going straight on
    const straight = prev && opts.find((e) => Math.sign(e.to.x - cur.x) === Math.sign(cur.x - prev.x) && Math.sign(e.to.y - cur.y) === Math.sign(cur.y - prev.y));
    const e = straight && rand() < 0.55 ? straight : opts[Math.floor(rand() * opts.length)];
    out.push(e.to);
    prev = cur; cur = e.to;
  }
  return out;
}

// node list → centre points with their roads (for toLane)
export function nodesToPts(nodes) {
  const pts = [{ x: nodes[0].x, y: nodes[0].y, road: null }];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1]; const b = nodes[i];
    const e = a.edges.find((x) => x.to === b);
    pts.push({ x: b.x, y: b.y, road: e ? e.road : null });
  }
  if (pts.length > 1) pts[0].road = pts[1].road;
  return pts;
}
