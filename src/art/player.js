import { makePersonSheet, makePortrait } from './people.js';
import { shade } from './util.js';
import { CAST } from '../data/cast.js';
import { state } from '../systems/save.js';

// The player's look = রাজু's base look + the choices saved in state.look.
export function playerLook(look = state.look) {
  const c = { ...CAST.raju, ...look };
  if (c.legStyle === 'lungi' && !look.pants2) c.pants2 = shade(c.pants, 0.55);
  if (c.shirtStyle === 'stripe' && !look.shirt2) c.shirt2 = '#f3efe6';
  c.portraitBg = shade(c.shirt, -0.1);
  return c;
}

// Repaint p_player / face_player in place (every sprite using them updates at once).
export function repaintPlayer(scene, look) {
  const c = playerLook(look);
  makePersonSheet(scene, 'p_player', c);
  makePortrait(scene, 'face_player', c, c.portraitBg);
  return c;
}

// Small portrait for a saved slot (painted on demand).
export function paintSlotFace(scene, key, look) {
  const c = playerLook(look || {});
  makePortrait(scene, key, c, c.portraitBg);
}

// Choices shown in the character maker / wardrobe.
export const PALETTE = {
  skin: ['#f1c27d', '#e0ac69', '#c88a5c', '#a96b43', '#8d5524', '#6b3e22'],
  hair: ['#1c1418', '#3b2416', '#6d4c41', '#a1662f', '#d9d9d9', '#c0392b'],
  hairStyle: ['spiky', 'short', 'side', 'long', 'bun'],
  shirt: ['#2f6fe0', '#e53935', '#43a047', '#fdd835', '#8e24aa', '#ff7043', '#26a69a', '#f5f5f5', '#212121', '#ec407a'],
  pants: ['#283350', '#3e2723', '#455a64', '#1b5e20', '#8d6e63', '#212121', '#1565c0', '#d7ccc8'],
  shoes: ['#f4f4f4', '#212121', '#6d4c41', '#e53935', '#1e88e5'],
  gamcha: [null, '#e0352b', '#1e88e5', '#43a047', '#fdd835'],
};
