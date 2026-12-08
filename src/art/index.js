import { makePersonSheet, makePortrait } from './people.js';
import { makeVehicles } from './vehicles.js';
import { makeVehicleViews } from './vehicles2.js';
import { makeCars } from './cars.js';
import { makeGuns } from './guns.js';
import { makeProps } from './props.js';
import { makeProps2 } from './props2.js';
import { paintBuilding } from './buildings.js';
import './buildings2.js';
import { paintWorldMap, MAP_SCALE } from './ground.js';
import { repaintPlayer } from './player.js';
import { CAST, CITIZENS, GOONS } from '../data/cast.js';
import { BUILDINGS, FILLER } from '../data/map.js';

export const BUILT = {};   // building id -> { key, ox, oy, lights }
export { MAP_SCALE };

// Paint every texture the game uses. Called once in Boot after the Bangla font is loaded.
export function paintAll(scene) {
  for (const [id, c] of Object.entries(CAST)) {
    makePersonSheet(scene, `p_${id}`, c);
    makePortrait(scene, `face_${id}`, c, c.portraitBg || '#3a5f8f');
  }
  CITIZENS.forEach((c, i) => makePersonSheet(scene, `p_cit${i}`, c));
  GOONS.forEach((c, i) => makePersonSheet(scene, `p_goon${i}`, c));
  makeVehicles(scene);
  makeVehicleViews(scene);
  makeCars(scene);
  makeProps(scene);
  makeProps2(scene);
  makeGuns(scene);
  for (const b of BUILDINGS) BUILT[b.id] = paintBuilding(scene, b);
  paintWorldMap(scene, [...BUILDINGS, ...FILLER]);
  repaintPlayer(scene);
}

export function repaintBuilding(scene, id, changes) {
  const b = BUILDINGS.find((x) => x.id === id);
  Object.assign(b, changes);
  BUILT[id] = paintBuilding(scene, b);
}

export const CITIZEN_SHEETS = CITIZENS.map((c, i) => ({ key: `p_cit${i}`, kid: !!c.kid }));

// Language changed: repaint every building that has a sign.
export function repaintSigns(scene) {
  for (const b of BUILDINGS) if (b.sign || b.closed) BUILT[b.id] = paintBuilding(scene, b);
}
