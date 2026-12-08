import { L } from './pair.js';
import { rng } from '../art/util.js';

// v0.4 city: 9600 x 6400. The v0.3 town keeps its exact coordinates in the north-west (0..4800 x 0..3000);
// new districts grow east (নতুন শহর, docks) and south (highway, station, haat, stadium, বস্তি, factories, ইটভাটা).
export const CITY = { w: 9600, h: 6400 };

// ---------------------------------------------------------------- roads
// h: horizontal, spans x0..x1 at y (top) with height w. v: vertical, spans y0..y1 at x (left) with width w.
const H = (id, y, w, x0, x1, kind) => ({ id, dir: 'h', x: x0, y, w: x1 - x0, h: w, kind });
const V = (id, x, w, y0, y1, kind) => ({ id, dir: 'v', x, y: y0, w, h: y1 - y0, kind });
export const ROAD_DEFS = [
  H('main', 880, 160, 0, 9600, 'main'),
  V('v1', 1600, 130, 0, 6400, 'main'),
  V('v2', 6600, 130, 0, 6400, 'main'),
  H('highway', 3260, 200, 0, 9600, 'highway'),
  H('nt1', 300, 100, 4800, 9600, 'street'),
  H('nt2', 1700, 110, 4800, 9600, 'street'),
  V('ntv1', 5600, 100, 0, 2140, 'street'),
  V('ntv2', 8000, 100, 0, 2140, 'street'),
  H('dock', 2700, 100, 6730, 9600, 'street'),
  H('station', 4700, 130, 0, 9600, 'main'),
  V('v3', 3600, 110, 3460, 6400, 'street'),
  V('v4', 8400, 110, 3460, 6400, 'street'),
  H('south', 5800, 110, 0, 9600, 'street'),
];
export const ROAD_NAMES = {
  main: L('প্রধান সড়ক', 'Main Road'), v1: L('ব্রিজ রোড', 'Bridge Road'), v2: L('নতুন ব্রিজ রোড', 'New Bridge Road'),
  highway: L('হাইওয়ে', 'Highway'), nt1: L('টাওয়ার রোড', 'Tower Road'), nt2: L('অফিস এভিনিউ', 'Office Avenue'),
  ntv1: L('ব্যাংক রোড', 'Bank Road'), ntv2: L('সিনেমা রোড', 'Cinema Road'), dock: L('ডক রোড', 'Dock Road'),
  station: L('স্টেশন রোড', 'Station Road'), v3: L('হাট রোড', 'Haat Road'), v4: L('কারখানা রোড', 'Factory Road'), south: L('দক্ষিণ রোড', 'South Road'),
};

// River (same band as v0.3, now across the whole city) and its bridges.
export const RIVER_BAND = { y: 2180, h: 240 };
export const BRIDGES = [{ x: 1580, w: 170, road: 'v1' }, { x: 6580, w: 170, road: 'v2' }];
export const RAIL = { y: 4400, h: 60 };

// sidewalks along both sides of every road (not over the river; cut by crossing roads when painted)
export function makeSidewalks(roads) {
  const out = [];
  const cutRiver = (s) => {
    if (s.y + s.h < RIVER_BAND.y - 10 || s.y > RIVER_BAND.y + RIVER_BAND.h + 10) return [s];
    const a = { ...s, h: Math.max(0, RIVER_BAND.y - 10 - s.y) };
    const b = { ...s, y: RIVER_BAND.y + RIVER_BAND.h + 10, h: Math.max(0, s.y + s.h - (RIVER_BAND.y + RIVER_BAND.h + 10)) };
    return [a, b].filter((r) => r.h > 0);
  };
  for (const r of roads) {
    const sw = r.kind === 'street' ? 30 : 40;
    if (r.dir === 'h') {
      out.push({ x: r.x, y: r.y - sw, w: r.w, h: sw, dir: 'h' }, { x: r.x, y: r.y + r.h, w: r.w, h: sw, dir: 'h' });
    } else {
      out.push(...cutRiver({ x: r.x - sw, y: r.y, w: sw, h: r.h, dir: 'v' }), ...cutRiver({ x: r.x + r.w, y: r.y, w: sw, h: r.h, dir: 'v' }));
    }
  }
  return out;
}

// ---------------------------------------------------------------- ground zones (new districts)
export const NEW_ZONES = [
  { type: 'plaza', x: 5740, y: 1090, w: 820, h: 560 },             // clock tower square
  { type: 'park', x: 4800, y: 1850, w: 760, h: 270 },              // riverside promenade
  { type: 'dirt', x: 4800, y: 2470, w: 1760, h: 720 },             // fishermen's village
  { type: 'yard', x: 8140, y: 1850, w: 1460, h: 280 },             // river docks
  { type: 'paddy', x: 40, y: 3520, w: 1520, h: 820 },              // south farms
  { type: 'plaza', x: 1780, y: 3520, w: 1780, h: 820, haat: true }, // the big haat
  { type: 'plaza', x: 3750, y: 3520, w: 1400, h: 520 },             // bus terminal
  { type: 'yard', x: 8540, y: 3520, w: 1040, h: 820 },              // truck yard
  { type: 'park', x: 40, y: 4880, w: 1520, h: 860, lake: true },    // শিশু পার্ক with a lake
  { type: 'field', x: 3760, y: 5060, w: 2780, h: 680 },             // stadium field
  { type: 'dirt', x: 6760, y: 4880, w: 1600, h: 870 },              // বস্তি ground
  { type: 'paddy', x: 40, y: 5960, w: 3520, h: 420 },
  { type: 'brick', x: 8540, y: 5960, w: 1040, h: 420 },             // ইটভাটা
  { type: 'dirt', x: 3760, y: 5960, w: 4600, h: 420 },
];
export const NEW_PONDS = [{ x: 800, y: 5300, rx: 420, ry: 200, ghat: true }, { x: 2600, y: 6150, rx: 180, ry: 90 }];

const SG = {
  tower: L('নিউ এরা টাওয়ার', 'New Era Tower'), bank: L('আমানত ব্যাংক', 'Amanat Bank'), mall: L('আলো শপিং মল', 'Alo Shopping Mall'),
  cinema: L('রূপকথা সিনেমা হল', 'Rupkotha Cinema'), hospital: L('শহর হাসপাতাল', 'City Hospital'), station: L('রেলস্টেশন', 'RAILWAY STATION'),
  launch: L('লঞ্চ ঘাট', 'Launch Terminal'), school: L('শহর উচ্চ বিদ্যালয়', 'City High School'), stadium: L('শহর স্টেডিয়াম', 'City Stadium'),
  hotel: L('হোটেল নদীর পাড়', 'Riverside Hotel'), terminal: L('বাস টার্মিনাল', 'BUS TERMINAL'), factory: L('জামাল ব্রিকস', 'Jamal Bricks'),
  haat: L('হাট', 'Haat'), tea2: L('মামার টং', 'Mama\'s Tea'), plaza: L('ঘড়ির টাওয়ার', 'Clock Tower'),
};
export { SG as CITY_SIGNS };

// Landmarks: hand-placed, always painted (they have signs and missions use them).
export const LANDMARKS = [
  { id: 'bank', style: 'bank', x: 4880, y: 840, w: 300, wallH: 160, roofH: 50, sign: SG.bank },
  { id: 'nettower', style: 'tower', x: 5780, y: 840, w: 300, wallH: 456, roofH: 56, floors: 10, heli: true, sign: SG.tower, glass: '#2f6f8f' },
  { id: 'mall', style: 'mall', x: 6820, y: 840, w: 520, wallH: 230, roofH: 60, sign: SG.mall },
  { id: 'cinema', style: 'cinema', x: 8180, y: 840, w: 360, wallH: 200, roofH: 50, sign: SG.cinema },
  { id: 'hospital', style: 'hospital', x: 6800, y: 1660, w: 420, wallH: 230, roofH: 60, floors: 3, sign: SG.hospital },
  { id: 'clocktower', style: 'clocktower', x: 6110, y: 1500, w: 90, wallH: 300, roofH: 60, solid: true },
  { id: 'hotel', style: 'tower', x: 8160, y: 1660, w: 280, wallH: 336, roofH: 50, floors: 7, sign: SG.hotel, wall: '#ffe0b2', glass: '#8d6e63' },
  { id: 'launch', style: 'launch', x: 7260, y: 2110, w: 420, wallH: 100, roofH: 50, sign: SG.launch },
  { id: 'terminal', style: 'station', x: 3900, y: 3990, w: 520, wallH: 100, roofH: 50, sign: SG.terminal },
  { id: 'station', style: 'station', x: 5260, y: 4380, w: 760, wallH: 110, roofH: 60, sign: SG.station },
  { id: 'school', style: 'school', x: 1900, y: 5420, w: 420, wallH: 210, roofH: 60, floors: 3, sign: SG.school },
  { id: 'mosque2', style: 'mosque', x: 2600, y: 5400, w: 180, wallH: 100, roofH: 70 },
  { id: 'stands', style: 'stands', x: 4600, y: 5040, w: 760, wallH: 120, roofH: 40, sign: SG.stadium },
  { id: 'kiln', style: 'kiln', x: 9040, y: 6330, w: 200, wallH: 330, roofH: 20 },
  { id: 'jamalfactory', style: 'factory', x: 8600, y: 6330, w: 380, wallH: 120, roofH: 60, chimney: true, sign: SG.factory },
  { id: 'tea2', style: 'stall', kind: 'tea', x: 4300, y: 3220, w: 170, wallH: 80, roofH: 36, wall: '#d9b48f', roof: '#6d4c41', sign: SG.tea2, signBg: '#ef6c00', awning: '#fb8c00' },
];

// Buildings that should not appear because something else is there
export const NO_BUILD = [
  ...NEW_ZONES.filter((z) => ['plaza', 'park', 'field', 'yard', 'paddy'].includes(z.type)).map((z) => ({ x: z.x - 20, y: z.y - 20, w: z.w + 40, h: z.h + 40 })),
  { x: 0, y: 0, w: 4800, h: 3220 },                 // the old town stays as it was
  { x: RIVER_BAND.x ?? 0, y: RIVER_BAND.y - 40, w: CITY.w, h: RIVER_BAND.h + 80 },
  { x: 0, y: RAIL.y - 10, w: CITY.w, h: RAIL.h + 20 },
];

// ---------------------------------------------------------------- generated filler buildings
// Blocks: rows of buildings whose fronts face the road below (front = y1). Styles pick sizes from small sets so
// many instances share one painted texture ("variant").
const STYLES = {
  tower: { ws: [220, 280], floors: [7, 9], walls: ['#cfd8dc', '#d7ccc8', '#b0bec5'], glass: ['#3d7fa6', '#2e6e6a', '#5c6f91'] },
  apartment: { ws: [200, 240], floors: [4, 5], walls: ['#ffe0b2', '#c5e1a5', '#b3e5fc', '#f8bbd0'] },
  cityhouse: { ws: [190, 230], floors: [2, 3], walls: ['#fff59d', '#d1c4e9', '#ffccbc', '#b2dfdb'] },
  tinhouse: { ws: [150, 180], walls: ['#c8a165', '#b88d5a', '#d7b98a'], roofs: ['#b23a2b', '#3a6ea5', '#2e7d32'] },
  shack: { ws: [100, 130], walls: ['#a1887f', '#8d6e63', '#bcaaa4', '#90a4ae'], roofs: ['#8d8d8d', '#6d6d6d'] },
  factory: { ws: [300, 360], walls: ['#9a4a35', '#7b5e57'] },
  godown: { ws: [280, 320], walls: ['#78909c'] },
  shop: { ws: [160, 170], walls: ['#d7ccc8'], awn: [['#0288d1', '#0277bd', 'goods_fish'], ['#43a047', '#2e7d32', 'goods_veg'], ['#fb8c00', '#ef6c00', 'goods_fruit'], ['#d81b60', '#ad1457', 'goods_cloth']] },
};

function variantOf(style, R) {
  const S = STYLES[style];
  const pick = (a) => a[Math.floor(R() * a.length)];
  const w = pick(S.ws);
  const ci = Math.floor(R() * S.walls.length);
  const b = { style, w, wall: S.walls[ci] };
  if (style === 'tower') { b.floors = pick(S.floors); b.wallH = b.floors * 40 + 56; b.roofH = 50; b.glass = S.glass[ci]; }
  else if (style === 'apartment') { b.style = 'cityhouse'; b.floors = pick(S.floors); b.wallH = b.floors * 68; b.roofH = 60; b.balcony = true; }
  else if (style === 'cityhouse') { b.floors = pick(S.floors); b.wallH = b.floors * 72; b.roofH = 66; b.balcony = R() > 0.5; }
  else if (style === 'tinhouse') { b.wallH = 70; b.roofH = 60; b.roof = pick(S.roofs); }
  else if (style === 'shack') { b.wallH = 56; b.roofH = 44; b.roof = pick(S.roofs); }
  else if (style === 'factory') { b.wallH = 120; b.roofH = 60; b.brick = b.wall; b.chimney = R() > 0.5; }
  else if (style === 'godown') { b.wallH = 130; b.roofH = 60; }
  else if (style === 'shop') { const a = S.awn[ci % S.awn.length] || S.awn[Math.floor(R() * S.awn.length)]; Object.assign(b, { style: 'stall', kind: 'market', wallH: 70, roofH: 32, awning: a[0], signBg: a[1], goods: a[2], roof: '#455a64' }); }
  b.variant = `v_${style}_${b.w}_${b.floors || 0}_${ci}_${b.balcony ? 1 : 0}_${b.chimney ? 1 : 0}_${b.roof || ''}`.replace(/#/g, '');
  return b;
}

// block: { x0, x1, y0, y1, styles: [weights...] }
const BLOCKS = [
  // নতুন শহর
  { x0: 4820, x1: 5570, y0: 410, y1: 840, mix: { tower: 2, apartment: 2 }, skip: ['bank'] },
  { x0: 5730, x1: 6570, y0: 410, y1: 840, mix: { tower: 3 } },
  { x0: 6760, x1: 7970, y0: 410, y1: 840, mix: { tower: 2, apartment: 1 } },
  { x0: 8130, x1: 9580, y0: 410, y1: 840, mix: { tower: 2, apartment: 2 } },
  { x0: 4820, x1: 5570, y0: 1090, y1: 1660, mix: { apartment: 2, cityhouse: 1, tower: 1 } },
  { x0: 6760, x1: 7970, y0: 1090, y1: 1660, mix: { apartment: 2, tower: 1 } },
  { x0: 8130, x1: 9580, y0: 1090, y1: 1660, mix: { tower: 2, apartment: 1 } },
  { x0: 4820, x1: 9580, y0: 20, y1: 260, mix: { cityhouse: 2, apartment: 1 } },
  { x0: 6760, x1: 7970, y0: 1850, y1: 2120, mix: { godown: 1, shop: 2 } },
  // across the river, east
  { x0: 6760, x1: 9580, y0: 2470, y1: 2660, mix: { godown: 2, factory: 1 } },
  { x0: 6760, x1: 9580, y0: 2840, y1: 3220, mix: { factory: 2, godown: 1, shop: 1 } },
  { x0: 4820, x1: 6560, y0: 2700, y1: 3220, mix: { tinhouse: 2, shack: 2 } },
  // south of the highway
  { x0: 6760, x1: 8370, y0: 3520, y1: 4360, mix: { factory: 3, godown: 1 } },
  { x0: 40, x1: 3570, y0: 4500, y1: 4660, mix: { shop: 3 } },
  { x0: 6760, x1: 9580, y0: 4500, y1: 4660, mix: { shop: 2, cityhouse: 1 } },
  { x0: 1760, x1: 3570, y0: 4880, y1: 5760, mix: { cityhouse: 2, apartment: 1, tinhouse: 1 } },
  { x0: 6760, x1: 8370, y0: 4880, y1: 5760, mix: { shack: 5, tinhouse: 1 } },
  { x0: 8540, x1: 9580, y0: 4880, y1: 5760, mix: { factory: 2, godown: 1 } },
  { x0: 3760, x1: 8370, y0: 5960, y1: 6390, mix: { shack: 3, tinhouse: 2 } },
  { x0: 40, x1: 3570, y0: 5960, y1: 6390, mix: { tinhouse: 1 }, sparse: true },
  // the haat: rows of market stalls inside the square
  { x0: 1840, x1: 3520, y0: 3560, y1: 4300, mix: { shop: 1 }, force: true, gap: 150 },
];

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function generateFiller() {
  const R = rng('revenge-city-v04');
  const out = [];
  const lmRects = LANDMARKS.map((b) => ({ x: b.x - 30, y: b.y - b.wallH - b.roofH - 10, w: b.w + 60, h: b.wallH + b.roofH + 30 }));
  const avoid = [...NO_BUILD.filter((r) => !(r.x === 0 && r.y === 0 && r.w === 4800)), ...lmRects];
  let n = 0;
  for (const bl of BLOCKS) {
    const styles = Object.entries(bl.mix).flatMap(([k, w]) => Array(w).fill(k));
    let front = bl.y1;
    while (front - 120 > bl.y0) {
      let x = bl.x0 + R() * 30;
      let rowTall = 0;
      while (x < bl.x1 - 100) {
        const v = variantOf(styles[Math.floor(R() * styles.length)], R);
        if (x + v.w > bl.x1) break;
        const vis = v.wallH + v.roofH;
        if (front - vis < bl.y0 - 10 && front !== bl.y1) { x += v.w + 30; continue; }
        const rect = { x, y: front - Math.min(vis, 200), w: v.w, h: Math.min(vis, 200) };
        const blocked = (bl.force ? lmRects : avoid).some((r) => overlap(rect, r)) || (bl.sparse && R() < 0.6);
        if (!blocked) { out.push({ ...v, id: `g${n++}`, x: Math.round(x), y: Math.round(front), gen: true }); rowTall = Math.max(rowTall, vis); }
        x += v.w + 24 + R() * 50;
      }
      front -= Math.max(rowTall, 120) + (bl.gap ?? 90);
      if (front - 120 <= bl.y0) break;
    }
  }
  return out;
}

// ---------------------------------------------------------------- places on the map (v0.4 districts)
const LM = Object.fromEntries(LANDMARKS.map((b) => [b.id, b]));
const front = (id) => ({ x: LM[id].x + LM[id].w / 2, y: LM[id].y + 40 });
export const CITY_PLACES = [
  { id: 'oldbridge', x: 1530, y: 2130, name: L('পুরানো ব্রিজ', 'Old bridge'), icon: '🌉' },
  { id: 'bank', ...front('bank'), name: SG.bank, icon: '🏦' },
  { id: 'nettower', ...front('nettower'), name: SG.tower, icon: '🏙' },
  { id: 'mall', ...front('mall'), name: SG.mall, icon: '🛍' },
  { id: 'cinema', ...front('cinema'), name: SG.cinema, icon: '🎬' },
  { id: 'hospital', ...front('hospital'), name: SG.hospital, icon: '🏥' },
  { id: 'clocktower', x: 6155, y: 1560, name: SG.plaza, icon: '🕰' },
  { id: 'hotel', ...front('hotel'), name: SG.hotel, icon: '🏨' },
  { id: 'launch', ...front('launch'), name: SG.launch, icon: '⛴' },
  { id: 'terminal', ...front('terminal'), name: SG.terminal, icon: '🚌' },
  { id: 'station', ...front('station'), name: SG.station, icon: '🚉' },
  { id: 'school', ...front('school'), name: SG.school, icon: '🏫' },
  { id: 'mosque2', ...front('mosque2'), name: L('জামে মসজিদ', 'Grand Mosque'), icon: '🕌' },
  { id: 'stadium', ...front('stands'), name: SG.stadium, icon: '🏟' },
  { id: 'jamalfactory', ...front('jamalfactory'), name: SG.factory, icon: '🏭' },
  { id: 'kiln', x: 9140, y: 6370, name: L('ইটভাটা', 'Brick kiln'), icon: '🧱' },
  { id: 'tea2', ...front('tea2'), name: SG.tea2, icon: '☕' },
  { id: 'haat', x: 2670, y: 3930, name: L('বড় হাট', 'Big Haat'), icon: '🧺' },
  { id: 'docks', x: 8870, y: 2000, name: L('নদীর ডক', 'River docks'), icon: '⚓' },
  { id: 'fishvillage', x: 5600, y: 2830, name: L('জেলেপাড়া', 'Fishermen\'s village'), icon: '🎣' },
  { id: 'slum', x: 7560, y: 5300, name: L('বস্তি', 'Slum'), icon: '🏚' },
  { id: 'lakepark', x: 1250, y: 5500, name: L('শিশু পার্ক', 'Children\'s Park'), icon: '🦆' },
  { id: 'truckyard', x: 9060, y: 3930, name: L('ট্রাক ইয়ার্ড', 'Truck yard'), icon: '🚚' },
  { id: 'promenade', x: 5180, y: 1990, name: L('নদীর পাড়', 'Riverside walk'), icon: '🌳' },
];
// big faded district names on the map
export const DISTRICTS = [
  { x: 2300, y: 1250, name: L('পুরান শহর', 'OLD TOWN') },
  { x: 7200, y: 1250, name: L('নতুন শহর', 'NEW TOWN') },
  { x: 2700, y: 4000, name: L('হাট এলাকা', 'HAAT') },
  { x: 5600, y: 4300, name: L('স্টেশন', 'STATION') },
  { x: 5200, y: 5400, name: L('স্টেডিয়াম', 'STADIUM') },
  { x: 8900, y: 5000, name: L('কারখানা', 'FACTORIES') },
  { x: 900, y: 3900, name: L('ধানক্ষেত', 'FARMS') },
  { x: 7600, y: 3900, name: L('হাইওয়ে', 'HIGHWAY') },
];
