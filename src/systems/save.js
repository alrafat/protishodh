import { START_CAP, START_OUTFITS } from '../data/items.js';
import { settings, saveSettings } from './settings.js';

// 3 player slots per device. Each slot is one person's whole game.
export const SLOTS = [1, 2, 3];
const keyOf = (slot) => `protishodh-save-v3-s${slot}`;
const OLD_KEY = 'protishodh-save-v2';

const fresh = () => ({
  version: 3,
  name: 'রাজু',
  look: {},                // overrides of CAST.raju (colours, styles)
  outfits: [...START_OUTFITS],
  money: 0,
  xp: 0,
  bag: {},                 // কেনা জিনিস, এখনও তাকে রাখা হয়নি
  shelf: {},               // দোকানের তাকে
  cap: START_CAP,          // per-item shelf limit
  capLevel: 0,
  mission: { index: 0, step: 0, progress: {} },
  shopOpen: false,
  stats: { sold: 0, earned: 0, tips: 0 },
  guns: [],
  gun: null,               // equipped gun id
  ammo: 0,
  hearts: 5,
  clues: [],
  home: false,             // rented the village room?
  vehicles: {},            // { cycle: {x,y}, bike: {x,y} } parked where you left them
  riding: null,
  clock: 7 * 60 + 30,      // minutes since midnight
  day: 1,
  player: null,            // {x, y}
  created: Date.now(),
  playMs: 0,
});

// The whole saved game. Everything that should survive a reload lives here.
export const state = fresh();
export let slot = settings.slot || 1;

// Runtime-only state (not saved).
export const ui = { open: false, closedAt: 0, cine: false, counter: false, map: false, home: false, fight: false };

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

// v0.2 had one save: move it into slot 1 (as রাজু), refunding the old soap/shampoo stock.
function migrate() {
  try {
    const old = read(OLD_KEY);
    if (!old || localStorage.getItem(keyOf(1))) return;
    const OLD_PRICES = { soap: 20, shampoo: 30, biscuit: 15 };
    let refund = 0;
    for (const box of [old.bag || {}, old.shelf || {}]) for (const [id, n] of Object.entries(box)) refund += (OLD_PRICES[id] || 0) * n;
    const s = { ...fresh(), ...old, version: 3, name: 'রাজু', bag: {}, shelf: {}, cap: START_CAP, money: (old.money || 0) + refund };
    s.mission = { index: old.mission?.index || 0, step: old.mission?.step || 0, progress: {} };
    delete s.unlocked; delete s.shelfCap;
    localStorage.setItem(keyOf(1), JSON.stringify(s));
    localStorage.removeItem(OLD_KEY);
  } catch { /* ignore */ }
}
migrate();

export function slotInfo(n) {
  const d = read(keyOf(n));
  if (!d) return null;
  return { name: d.name, money: d.money || 0, xp: d.xp || 0, mission: d.mission?.index || 0, look: d.look || {}, day: d.day || 1 };
}

export function hasSave(n = slot) { return !!slotInfo(n); }

function replaceState(data) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh(), data);
}

export function useSlot(n) {
  slot = n;
  settings.slot = n;
  saveSettings();
}

export function loadGame(n = slot) {
  const data = read(keyOf(n));
  if (!data) return false;
  useSlot(n);
  replaceState(data);
  return true;
}

export function saveGame() {
  try { localStorage.setItem(keyOf(slot), JSON.stringify(state)); } catch { /* storage full/blocked */ }
}

export function newGame(n = slot, name = 'রাজু', look = {}) {
  useSlot(n);
  replaceState({ name, look });
  saveGame();
}

export function deleteSlot(n) {
  try { localStorage.removeItem(keyOf(n)); } catch { /* ignore */ }
}
export function deleteAll() {
  SLOTS.forEach(deleteSlot);
  try { localStorage.removeItem(OLD_KEY); } catch { /* ignore */ }
}
