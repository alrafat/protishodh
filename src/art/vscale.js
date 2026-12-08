// Vehicle display scale, so vehicles fit inside their road lanes (main roads ~80 per lane, streets ~50).
// The textures stay painted at full size (sharp); only the shown size shrinks.
// Your own cycle and motorbike stay at 1 because you sit on them.
const TABLE = [
  ['rickshaw', 0.74], ['hire', 0.74], ['cng', 0.72],
  ['tcar', 0.64], ['car', 0.64], ['jeep', 0.64], ['pickup', 0.66],
  ['bus', 0.6], ['truck', 0.6],
];

export function vscale(key = '') {
  for (const [p, s] of TABLE) if (key.startsWith(p)) return s;
  return 1;
}

// set a vehicle sprite's scale from its texture key
export const fitV = (spr) => spr.setScale(vscale(spr.texture.key));
