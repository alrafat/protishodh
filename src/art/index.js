import { makePersonSheet, makePortrait } from './people.js';
import { makeVehicles } from './vehicles.js';
import { makeProps } from './props.js';
import { paintBuilding } from './buildings.js';
import { paintGround, paintMinimap } from './ground.js';
import { CAST, CITIZENS } from '../data/cast.js';
import { BUILDINGS } from '../data/map.js';

export const BUILT = {};   // building id -> { key, ox, oy, lights }
export let GROUND = [];
export let MINIMAP_SCALE = 0.075;

// Paint every texture the game uses. Called once in Boot after the Bangla font is loaded.
export function paintAll(scene) {
  for (const [id, c] of Object.entries(CAST)) {
    makePersonSheet(scene, `p_${id}`, c);
    makePortrait(scene, `face_${id}`, c, c.portraitBg || '#3a5f8f');
  }
  CITIZENS.forEach((c, i) => makePersonSheet(scene, `p_cit${i}`, c));
  makeVehicles(scene);
  makeProps(scene);
  for (const b of BUILDINGS) BUILT[b.id] = paintBuilding(scene, b);
  GROUND = paintGround(scene);
  MINIMAP_SCALE = paintMinimap(scene, BUILDINGS);
}

export function repaintBuilding(scene, id, changes) {
  const b = BUILDINGS.find((x) => x.id === id);
  Object.assign(b, changes);
  BUILT[id] = paintBuilding(scene, b);
}

export const CITIZEN_SHEETS = CITIZENS.map((c, i) => ({ key: `p_cit${i}`, kid: !!c.kid }));
