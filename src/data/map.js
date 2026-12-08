import { L } from './pair.js';
import { CITY, ROAD_DEFS, RIVER_BAND, BRIDGES as CITY_BRIDGES, RAIL as CITY_RAIL, makeSidewalks, NEW_ZONES, NEW_PONDS, LANDMARKS, generateFiller, CITY_PLACES } from './city.js';

// শহরের ম্যাপ। Buildings use y = the ground line of their front wall (where the door meets the street).
// v0.3: 4800 x 3000. The old town (0..3200 x 0..2000) is unchanged; new: east side, river + south village.
export { DISTRICTS, ROAD_NAMES } from './city.js';
export const WORLD = { w: CITY.w, h: CITY.h };

export const SPAWN = { x: 240, y: 880 };

// Main road: two lanes. Bangladesh drives on the LEFT, so eastbound traffic uses the north lane.
export const MAIN_ROAD = { y: 880, h: 160 };
export const LANE_EAST_Y = 925;   // moving right
export const LANE_WEST_Y = 1000;  // moving left
export const V_ROAD = { x: 1600, w: 130 };

export const ROADS = ROAD_DEFS;
export const SIDEWALKS = makeSidewalks(ROAD_DEFS);
export const BRIDGES = CITY_BRIDGES;
export const RAIL = CITY_RAIL;
export const LANES = [ // brick lanes
  { x: 0, y: 1500, w: 1570, h: 70 },
  { x: 1760, y: 1400, w: 1800, h: 70 },
];

// The river runs west -> east across the south. Only the bridge (on the vertical road) crosses it.
export const RIVER = RIVER_BAND;
export const BRIDGE = { x: 1580, w: 170 };
export const GHATS = [{ x: 900, side: 'n' }, { x: 2620, side: 'n' }, { x: 2620, side: 's' }];
export const BOAT = { x: 2700, y: 2236 };
export const ZEBRAS = [
  { x: 1040, y: 880, w: 70, h: 160, dir: 'v' }, { x: 1560, y: 1060, w: 210, h: 50, dir: 'h' },
  { x: 6400, y: 880, w: 70, h: 160, dir: 'v' }, { x: 6560, y: 1060, w: 210, h: 50, dir: 'h' }, { x: 7600, y: 1700, w: 60, h: 110, dir: 'v' },
  { x: 5400, y: 4700, w: 70, h: 130, dir: 'v' }, { x: 1560, y: 3480, w: 210, h: 50, dir: 'h' }, { x: 4400, y: 3260, w: 70, h: 200, dir: 'v' },
];

export const ZONES = [
  { type: 'paddy', x: 80, y: 90, w: 620, h: 440 },
  { type: 'dirt', x: 740, y: 160, w: 720, h: 260 },     // village yard
  { type: 'plaza', x: 2180, y: 140, w: 1700, h: 690 },  // bazar (bigger in v0.3)
  { type: 'dirt', x: 120, y: 1620, w: 700, h: 320, cricket: true },
  { type: 'park', x: 2280, y: 1530, w: 880, h: 430 },
  { type: 'dirt', x: 1780, y: 120, w: 380, h: 600 },    // behind the aratt
  { type: 'dirt', x: 3940, y: 600, w: 420, h: 240 },    // garage yard
  { type: 'yard', x: 3560, y: 1300, w: 1140, h: 800 },  // godown compound
  { type: 'paddy', x: 80, y: 2520, w: 1380, h: 430 },   // south fields
  { type: 'dirt', x: 1960, y: 2500, w: 1100, h: 420 },  // south village yard
  { type: 'paddy', x: 3200, y: 2520, w: 700, h: 420 },
  ...NEW_ZONES,
];
// fence around the godowns (gap = gate on the west side)
export const FENCE = { x: 3560, y: 1300, w: 1140, h: 800, gate: { y0: 1640, y1: 1820 } };
export const PONDS = [
  { x: 1010, y: 560, rx: 150, ry: 80, ghat: true },
  { x: 1160, y: 1790, rx: 230, ry: 120, ghat: true },
  ...NEW_PONDS,
];
export const PATHS = [
  { pts: [[400, 842], [395, 700], [470, 600], [620, 560], [760, 430]], w: 46 },
  { pts: [[2300, 1570], [2500, 1700], [2750, 1760], [3000, 1700], [3140, 1600]], w: 40 },
  { pts: [[3160, 1730], [3350, 1735], [3560, 1730]], w: 44 },            // to the godown gate
  { pts: [[1760, 2480], [2100, 2470], [2620, 2440]], w: 40 },            // south ghat
  { pts: [[1760, 2700], [2600, 2760], [3400, 2780], [4000, 2770], [4160, 2760]], w: 42 }, // to the old well
  { pts: [[2620, 2170], [2620, 1980], [2700, 1960]], w: 36 },            // north ghat to the park
];

// Signboards (bilingual; repainted when the language changes). {names} = player's name (possessive).
const SIGN = {
  bus: L('বাস স্ট্যান্ড', 'BUS STOP'),
  tea: L('রহিম চাচার চা', 'Rahim Uncle\'s Tea'),
  myshopEmpty: L('ভাড়া দেওয়া হবে', 'FOR RENT'),
  myshop: L('{names} নাস্তা', '{names} Snacks'),
  myshopClosed: L('বন্ধ', 'CLOSED'),
  mobile: L('মোবাইল রিচার্জ', 'Mobile Recharge'),
  pharmacy: L('শিফা ফার্মেসী', 'Shifa Pharmacy'),
  aratt: L('করিম ট্রেডার্স · পাইকারি আড়ত', 'Karim Traders · Wholesale'),
  office: L('আলো গ্রুপ অফিস', 'Alo Group Office'),
  police: L('থানা', 'POLICE'),
  garage: L('রহিম গ্যারেজ', 'Rahim Garage'),
  godown: L('গুদাম', 'GODOWN'),
  fish: L('মাছ', 'Fish'), veg: L('সবজি', 'Veg'), fruit: L('ফল', 'Fruit'), cloth: L('কাপড়', 'Clothes'), grocery: L('মুদি', 'Grocery'),
  toys: L('খেলনা', 'Toys'), shoes: L('জুতা', 'Shoes'), sweets: L('মিষ্টি', 'Sweets'),
};
export { SIGN };

export const BUILDINGS = [
  // north row, facing the main road
  { id: 'busstop', style: 'busstop', x: 120, y: 838, w: 190, wallH: 64, roofH: 26, sign: SIGN.bus, solid: false },
  { id: 'tea', style: 'stall', kind: 'tea', x: 470, y: 838, w: 190, wallH: 88, roofH: 40, wall: '#d9b48f', roof: '#8a5a3c', sign: SIGN.tea, signBg: '#c62828', awning: '#d32f2f' },
  { id: 'myshop', style: 'stall', kind: 'myshop', x: 720, y: 838, w: 190, wallH: 88, roofH: 40, wall: '#cfd8dc', roof: '#607d8b', sign: SIGN.myshopEmpty, signBg: '#546e7a', awning: '#1e88e5' },
  { id: 'pharmacy', style: 'stall', kind: 'pharmacy', x: 1180, y: 838, w: 180, wallH: 88, roofH: 40, wall: '#e8f5e9', roof: '#78909c', sign: SIGN.pharmacy, signBg: '#2e7d32', awning: '#43a047' },
  { id: 'mosque', style: 'mosque', x: 1395, y: 820, w: 160, wallH: 92, roofH: 64 },
  { id: 'aratt', style: 'aratt', x: 1790, y: 838, w: 360, wallH: 116, roofH: 60, roof: '#8d6e63', sign: SIGN.aratt },
  // market stalls
  { id: 'st_fish', style: 'stall', kind: 'market', goods: 'goods_fish', x: 2300, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#455a64', sign: SIGN.fish, signBg: '#0277bd', awning: '#0288d1' },
  { id: 'st_veg', style: 'stall', kind: 'market', goods: 'goods_veg', x: 2560, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#5d4037', sign: SIGN.veg, signBg: '#2e7d32', awning: '#43a047' },
  { id: 'st_fruit', style: 'stall', kind: 'market', goods: 'goods_fruit', x: 2820, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#6d4c41', sign: SIGN.fruit, signBg: '#ef6c00', awning: '#fb8c00' },
  { id: 'st_cloth', style: 'stall', kind: 'market', goods: 'goods_cloth', x: 2430, y: 730, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#4e342e', sign: SIGN.cloth, signBg: '#ad1457', awning: '#d81b60' },
  { id: 'st_veg2', style: 'stall', kind: 'market', goods: 'goods_veg', x: 2700, y: 730, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#37474f', sign: SIGN.grocery, signBg: '#5d4037', awning: '#fbc02d' },
  // village
  { id: 'vhouse1', style: 'tinhouse', x: 780, y: 330, w: 170, wallH: 72, roofH: 64, wall: '#c8a165', roof: '#b23a2b' },
  { id: 'vhouse2', style: 'tinhouse', x: 1010, y: 300, w: 150, wallH: 72, roofH: 64, wall: '#b88d5a', roof: '#3a6ea5' },
  { id: 'shed', style: 'shed', x: 1250, y: 350, w: 160, wallH: 62, roofH: 56 },
  // south-west houses (face the brick lane)
  { id: 'house1', style: 'cityhouse', x: 90, y: 1495, w: 220, wallH: 150, roofH: 70, wall: '#f8bbd0', floors: 2 },
  { id: 'house2', style: 'cityhouse', x: 390, y: 1495, w: 210, wallH: 150, roofH: 70, wall: '#fff59d', floors: 2, balcony: true },
  { id: 'house3', style: 'cityhouse', x: 680, y: 1495, w: 240, wallH: 210, roofH: 70, wall: '#b3e5fc', floors: 3, balcony: true },
  { id: 'house4', style: 'cityhouse', x: 1000, y: 1495, w: 210, wallH: 150, roofH: 70, wall: '#c8e6c9', floors: 2 },
  { id: 'house5', style: 'cityhouse', x: 1280, y: 1495, w: 250, wallH: 150, roofH: 70, wall: '#ffe0b2', floors: 2, balcony: true },
  // south-east (face the second lane)
  { id: 'office', style: 'office', x: 1800, y: 1395, w: 330, wallH: 236, roofH: 60, floors: 4, sign: SIGN.office },
  { id: 'police', style: 'police', x: 2240, y: 1395, w: 300, wallH: 150, roofH: 70, wall: '#eef3f8', floors: 2, sign: SIGN.police },
  { id: 'house6', style: 'cityhouse', x: 2660, y: 1395, w: 220, wallH: 150, roofH: 70, wall: '#d1c4e9', floors: 2, balcony: true },
  { id: 'house7', style: 'cityhouse', x: 2940, y: 1395, w: 230, wallH: 210, roofH: 70, wall: '#ffccbc', floors: 3 },
  // ---- v0.3: east side
  { id: 'st_toys', style: 'stall', kind: 'market', goods: 'goods_fruit', x: 3260, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#4a148c', sign: SIGN.toys, signBg: '#7b1fa2', awning: '#ab47bc' },
  { id: 'st_sweets', style: 'stall', kind: 'market', goods: 'goods_veg', x: 3520, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#bf360c', sign: SIGN.sweets, signBg: '#e65100', awning: '#ff9800' },
  { id: 'st_shoes', style: 'stall', kind: 'market', goods: 'goods_cloth', x: 3260, y: 730, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#263238', sign: SIGN.shoes, signBg: '#37474f', awning: '#607d8b' },
  { id: 'st_fish2', style: 'stall', kind: 'market', goods: 'goods_fish', x: 3540, y: 730, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#455a64', sign: SIGN.fish, signBg: '#0277bd', awning: '#29b6f6' },
  { id: 'garage', style: 'garage', x: 3980, y: 838, w: 330, wallH: 110, roofH: 50, sign: SIGN.garage },
  { id: 'busB', style: 'busstop', x: 4420, y: 838, w: 190, wallH: 64, roofH: 26, sign: SIGN.bus, solid: false },
  { id: 'house8', style: 'cityhouse', x: 3240, y: 1395, w: 240, wallH: 150, roofH: 70, wall: '#b2dfdb', floors: 2, balcony: true },
  { id: 'godown1', style: 'godown', x: 3640, y: 1540, w: 300, wallH: 130, roofH: 60, sign: SIGN.godown },
  { id: 'godown2', style: 'godown', x: 4010, y: 1540, w: 300, wallH: 130, roofH: 60 },
  { id: 'godown3', style: 'godown', x: 4380, y: 1540, w: 280, wallH: 130, roofH: 60 },
  // ---- south of the river: village
  { id: 'busC', style: 'busstop', x: 1780, y: 2600, w: 190, wallH: 64, roofH: 26, sign: SIGN.bus, solid: false },
  { id: 'hut1', style: 'tinhouse', x: 2060, y: 2640, w: 160, wallH: 70, roofH: 60, wall: '#c8a165', roof: '#6d4c41' },
  { id: 'hut2', style: 'tinhouse', x: 2330, y: 2620, w: 150, wallH: 70, roofH: 60, wall: '#b88d5a', roof: '#2e7d32' },
  { id: 'hut3', style: 'tinhouse', x: 2760, y: 2660, w: 170, wallH: 72, roofH: 62, wall: '#d7b98a', roof: '#b23a2b' },
  { id: 'shed2', style: 'shed', x: 3000, y: 2900, w: 150, wallH: 60, roofH: 52 },
  ...LANDMARKS,
];
// generated houses/towers/shacks of the new districts (painted + shown only near the camera)
export const FILLER = generateFiller();

// Interaction points: where you stand to use them (x,y), and a click area around the thing itself (hit).
// The prompt text lives in data/text.js (S.prompts[id] or S.prompts[prompt]).
export const INTERACT = {
  uncle: { x: 565, y: 884, hit: { x: 470, y: 720, w: 190, h: 130 } },
  myshop: { x: 815, y: 884, hit: { x: 720, y: 720, w: 190, h: 130 } },
  wholesaler: { x: 1960, y: 884, hit: { x: 1790, y: 700, w: 360, h: 150 } },
  landlord: { x: 1080, y: 360, hit: { x: 1040, y: 280, w: 70, h: 90 } },
  home: { x: 865, y: 360, hit: { x: 780, y: 200, w: 170, h: 140 } },
  tailor: { x: 2515, y: 770, hit: { x: 2430, y: 620, w: 170, h: 120 } },
  garage: { x: 4145, y: 884, hit: { x: 3980, y: 680, w: 330, h: 170 } },
  boatman: { x: 2560, y: 2150, hit: { x: 2520, y: 2060, w: 80, h: 100 } },
  well: { x: 4250, y: 2830, hit: { x: 4190, y: 2720, w: 120, h: 110 }, prompt: 'well' },
  dealer: { x: 4120, y: 2830, hit: { x: 4080, y: 2740, w: 80, h: 100 } },
  bottles: { x: 3880, y: 2860, hit: { x: 3800, y: 2740, w: 200, h: 90 } },
  busA: { x: 215, y: 884, hit: { x: 120, y: 760, w: 190, h: 100 }, prompt: 'busstop' },
  busB: { x: 4515, y: 884, hit: { x: 4420, y: 760, w: 190, h: 100 }, prompt: 'busstop' },
  busC: { x: 1875, y: 2640, hit: { x: 1780, y: 2520, w: 190, h: 100 }, prompt: 'busstop' },
  godown: { x: 3520, y: 1730, hit: { x: 3540, y: 1640, w: 60, h: 180 } },
};
export const NPC_SPOTS = {
  uncle: { x: 545, y: 832 },        // behind the tea counter
  karim: { x: 1905, y: 872 },
  counter: { x: 815, y: 832 },      // where the player stands when serving
  cashbox: { x: 610, y: 812 },
  kettle: { x: 628, y: 812 },
  landlord: { x: 1075, y: 330 },
  tailor: { x: 2485, y: 724 },
  mechanic: { x: 4100, y: 870 },
  boatman: { x: 2560, y: 2120 },
  dealer: { x: 4120, y: 2790 },
};
// Snack table + 2 chairs beside the shop (buyers sit here to eat)
export const TABLE = { x: 1045, y: 818 };
export const SEATS = [{ x: 985, y: 826 }, { x: 1105, y: 826 }];

// Bus stops (the bus stops on the road in front of them)
export const BUS_STOPS = [
  { id: 'busA', name: L('বাস স্ট্যান্ড (পশ্চিম)', 'Bus stop (West)'), x: 215, y: 905, bus: { y: 945, dir: 1 } },
  { id: 'busB', name: L('বাস স্ট্যান্ড (বাজার)', 'Bus stop (Bazar)'), x: 4515, y: 905, bus: { y: 945, dir: 1 } },
  { id: 'busC', name: L('বাস স্ট্যান্ড (নদীর ওপার)', 'Bus stop (Across river)'), x: 1700, y: 2640, bus: { x: 1665, dir: 0 } },
];
export const BUS_FARE = 10;
export const HOME_DOOR = { x: 865, y: 336 };
export const PRACTICE = { x: 3880, y: 2820 };    // bottle wall near the well
// Godown fight: where enemies come from
export const GODOWN_SPOTS = [[3900, 1700], [4200, 1720], [4500, 1680], [4050, 1950], [4400, 1980], [3800, 1960]];

// Places on the full map (label + where "walk there" goes)
export const PLACES = [
  { id: 'myshop', x: 815, y: 905 }, { id: 'tea', x: 565, y: 905 }, { id: 'aratt', x: 1960, y: 905 },
  { id: 'bazar', x: 2900, y: 560 }, { id: 'village', x: 1000, y: 470 }, { id: 'home', x: 865, y: 380, need: 'home' },
  { id: 'police', x: 2390, y: 1430 }, { id: 'office', x: 1965, y: 1430 }, { id: 'park', x: 2700, y: 1650 },
  { id: 'field', x: 470, y: 1780 }, { id: 'garage', x: 4145, y: 905 }, { id: 'godown', x: 3400, y: 1730 },
  { id: 'river', x: 900, y: 2300, label: true }, { id: 'ghat', x: 2620, y: 2150 }, { id: 'well', x: 4180, y: 2860 },
  { id: 'busA', x: 215, y: 905 }, { id: 'busB', x: 4515, y: 905 }, { id: 'busC', x: 1875, y: 2660 },
  { id: 'paddy', x: 700, y: 2700, label: true }, { id: 'mosque', x: 1475, y: 905 },
  ...CITY_PLACES,
];
// map pin icons for the v0.3 places (new ones carry their own)
const ICONS = { myshop: '🏪', tea: '☕', aratt: '🌾', bazar: '🛒', village: '🏡', home: '🏠', police: '👮', office: '🏢', park: '🌳', field: '🏏', garage: '🔧', godown: '📦', ghat: '⛵', well: '🪣', busA: '🚌', busB: '🚌', busC: '🚌', mosque: '🕌' };
PLACES.forEach((p) => { if (!p.icon && ICONS[p.id]) p.icon = ICONS[p.id]; });
export const QUEUE = [{ x: 872, y: 888 }, { x: 936, y: 898 }, { x: 998, y: 906 }]; // beside the counter so Raju stays visible

export const LAMPS = [
  [360, 878], [1460, 878], [2230, 878], [2560, 878], [2880, 878], [3150, 878], [3900, 878], [4360, 878], [4700, 878],
  [200, 1076], [700, 1076], [1200, 1076], [1900, 1076], [2420, 1076], [2900, 1076], [3400, 1076], [3900, 1076], [4400, 1076],
  [1588, 600], [1588, 1300], [1742, 300], [1742, 1700], [1588, 2000], [1742, 2560], [1588, 2900],
  [3520, 1620], [3520, 1880],
];
(() => {
  const near = (x, y) => ROAD_DEFS.some((r) => x > r.x - 50 && x < r.x + r.w + 50 && y > r.y - 50 && y < r.y + r.h + 50);
  for (const r of ROAD_DEFS) {
    const x0 = r.id === 'main' ? 5000 : r.x + 200;
    const y0 = r.id === 'v1' ? 3100 : r.y + 200;
    if (r.dir === 'h') for (let x = x0; x < r.x + r.w; x += 420) { const y = r.y + r.h + (r.kind === 'street' ? 26 : 36); if (!near(x, y + 30)) LAMPS.push([x, y]); }
    else for (let y = y0; y < r.y + r.h; y += 420) { const x = r.x - (r.kind === 'street' ? 22 : 30); if ((y < RIVER_BAND.y - 60 || y > RIVER_BAND.y + RIVER_BAND.h + 60) && !ROAD_DEFS.some((o) => o !== r && o.dir === 'h' && y > o.y - 80 && y < o.y + o.h + 80)) LAMPS.push([x, y]); }
  }
})();
export const POLES = [80, 450, 820, 1190, 1520, 1820, 2190, 2560, 2930, 3300, 3670, 4040, 4410, 4780].map((x) => [x, 1072]);

export const WELL = { x: 4250, y: 2800 };
export const FLAG = { x: 2570, y: 1400 };
export const PICKUP = { x: 2165, y: 874 };

// Thief escape route (loops from index 3)
export const THIEF_ROUTE = [
  [565, 905], [1000, 905], [1450, 915], [1665, 960], [1665, 1250], [1665, 1535], [1200, 1538], [700, 1538],
  [350, 1538], [350, 1300], [350, 1060], [800, 1000], [1300, 995], [1665, 960],
];

export const BUNTING = [
  [[2200, 330], [3140, 300]],
  [[2200, 600], [3140, 620]],
  [[1790, 700], [2160, 690]],
  [[3180, 320], [3860, 300]],
  [[3180, 600], [3860, 620]],
];
