// শহরের ম্যাপ। Buildings use y = the ground line of their front wall (where the door meets the street).
export const WORLD = { w: 3200, h: 2000 };

export const SPAWN = { x: 240, y: 880 };

// Main road: two lanes. Bangladesh drives on the LEFT, so eastbound traffic uses the north lane.
export const MAIN_ROAD = { y: 880, h: 160 };
export const LANE_EAST_Y = 925;   // moving right
export const LANE_WEST_Y = 1000;  // moving left
export const V_ROAD = { x: 1600, w: 130 };

export const ROADS = [
  { x: 0, y: 880, w: 3200, h: 160 },
  { x: 1600, y: 0, w: 130, h: 2000 },
];
export const SIDEWALKS = [
  { x: 0, y: 840, w: 3200, h: 40 },
  { x: 0, y: 1040, w: 3200, h: 40 },
  { x: 1570, y: 0, w: 30, h: 2000 },
  { x: 1730, y: 0, w: 30, h: 2000 },
];
export const LANES = [ // brick lanes
  { x: 0, y: 1500, w: 1570, h: 70 },
  { x: 1760, y: 1400, w: 1440, h: 70 },
];
export const ZEBRAS = [{ x: 1040, y: 880, w: 70, h: 160, dir: 'v' }, { x: 1560, y: 1060, w: 210, h: 50, dir: 'h' }];

export const ZONES = [
  { type: 'paddy', x: 80, y: 90, w: 620, h: 440 },
  { type: 'dirt', x: 740, y: 160, w: 720, h: 260 },     // village yard
  { type: 'plaza', x: 2180, y: 140, w: 980, h: 690 },   // bazar
  { type: 'dirt', x: 120, y: 1620, w: 700, h: 320, cricket: true },
  { type: 'park', x: 2280, y: 1530, w: 880, h: 430 },
  { type: 'dirt', x: 1780, y: 120, w: 380, h: 600 },    // behind the aratt
];
export const PONDS = [
  { x: 1010, y: 560, rx: 150, ry: 80, ghat: true },
  { x: 1160, y: 1790, rx: 230, ry: 120, ghat: true },
];
export const PATHS = [
  { pts: [[400, 842], [395, 700], [470, 600], [620, 560], [760, 430]], w: 46 },
  { pts: [[2300, 1570], [2500, 1700], [2750, 1760], [3000, 1700], [3140, 1600]], w: 40 },
];

const SIGN = {
  bus: 'বাস স্ট্যান্ড',
  tea: 'রহিম চাচার চা',
  myshopEmpty: 'ভাড়া দেওয়া হবে',
  myshop: 'রাজুর দোকান',
  mobile: 'মোবাইল রিচার্জ',
  pharmacy: 'শিফা ফার্মেসী',
  aratt: 'করিম ট্রেডার্স · পাইকারি আড়ত',
  office: 'আলো গ্রুপ অফিস',
  police: 'থানা',
};
export { SIGN };

export const BUILDINGS = [
  // north row, facing the main road
  { id: 'busstop', style: 'busstop', x: 120, y: 838, w: 190, wallH: 64, roofH: 26, sign: SIGN.bus, solid: false },
  { id: 'tea', style: 'stall', kind: 'tea', x: 470, y: 838, w: 190, wallH: 88, roofH: 40, wall: '#d9b48f', roof: '#8a5a3c', sign: SIGN.tea, signBg: '#c62828', awning: '#d32f2f' },
  { id: 'myshop', style: 'stall', kind: 'myshop', x: 720, y: 838, w: 190, wallH: 88, roofH: 40, wall: '#cfd8dc', roof: '#607d8b', sign: SIGN.myshopEmpty, signBg: '#546e7a', awning: '#1e88e5' },
  { id: 'mobile', style: 'stall', kind: 'mobile', x: 970, y: 838, w: 170, wallH: 88, roofH: 40, wall: '#fff3e0', roof: '#a1887f', sign: SIGN.mobile, signBg: '#6a1b9a', awning: '#8e24aa' },
  { id: 'pharmacy', style: 'stall', kind: 'pharmacy', x: 1180, y: 838, w: 180, wallH: 88, roofH: 40, wall: '#e8f5e9', roof: '#78909c', sign: SIGN.pharmacy, signBg: '#2e7d32', awning: '#43a047' },
  { id: 'mosque', style: 'mosque', x: 1395, y: 820, w: 160, wallH: 92, roofH: 64 },
  { id: 'aratt', style: 'aratt', x: 1790, y: 838, w: 360, wallH: 116, roofH: 60, roof: '#8d6e63', sign: SIGN.aratt },
  // market stalls
  { id: 'st_fish', style: 'stall', kind: 'market', goods: 'goods_fish', x: 2300, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#455a64', sign: 'মাছ', signBg: '#0277bd', awning: '#0288d1' },
  { id: 'st_veg', style: 'stall', kind: 'market', goods: 'goods_veg', x: 2560, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#5d4037', sign: 'সবজি', signBg: '#2e7d32', awning: '#43a047' },
  { id: 'st_fruit', style: 'stall', kind: 'market', goods: 'goods_fruit', x: 2820, y: 450, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#6d4c41', sign: 'ফল', signBg: '#ef6c00', awning: '#fb8c00' },
  { id: 'st_cloth', style: 'stall', kind: 'market', goods: 'goods_cloth', x: 2430, y: 730, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#4e342e', sign: 'কাপড়', signBg: '#ad1457', awning: '#d81b60' },
  { id: 'st_veg2', style: 'stall', kind: 'market', goods: 'goods_veg', x: 2700, y: 730, w: 170, wallH: 70, roofH: 32, wall: '#d7ccc8', roof: '#37474f', sign: 'মুদি', signBg: '#5d4037', awning: '#fbc02d' },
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
];

// Interaction points (where you stand to talk / use)
export const INTERACT = {
  uncle: { x: 565, y: 884, prompt: 'চাচার সাথে কথা বলো' },
  myshop: { x: 815, y: 884, prompt: 'তোমার দোকান' },
  wholesaler: { x: 1960, y: 884, prompt: 'করিমের আড়ত' },
};
export const NPC_SPOTS = {
  uncle: { x: 545, y: 832 },        // behind the tea counter
  karim: { x: 1905, y: 872 },
  counter: { x: 815, y: 832 },      // where Raju stands when serving
  cashbox: { x: 610, y: 812 },
  kettle: { x: 628, y: 812 },
};
export const QUEUE = [{ x: 872, y: 888 }, { x: 936, y: 898 }, { x: 998, y: 906 }]; // beside the counter so Raju stays visible

export const LAMPS = [
  [360, 878], [960, 878], [1460, 878], [2230, 878], [2560, 878], [2880, 878], [3150, 878],
  [200, 1076], [700, 1076], [1200, 1076], [1900, 1076], [2420, 1076], [2900, 1076],
  [1588, 600], [1588, 1300], [1742, 300], [1742, 1700],
];
export const POLES = [80, 450, 820, 1190, 1520, 1820, 2190, 2560, 2930].map((x) => [x, 1072]);

export const WELL = { x: 2750, y: 1780 };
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
];
