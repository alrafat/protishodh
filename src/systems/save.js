import { START_UNLOCKED, START_SHELF_CAP } from '../data/items.js';

const KEY = 'protishodh-save-v2';

const fresh = () => ({
  version: 2,
  money: 0,
  xp: 0,
  bag: {},                 // কেনা জিনিস, এখনও তাকে রাখা হয়নি
  shelf: {},               // দোকানের তাকে
  shelfCap: START_SHELF_CAP,
  unlocked: [...START_UNLOCKED],
  mission: { index: 0, step: 0, progress: {} },
  shopOpen: false,
  stats: { sold: 0, earned: 0, tips: 0 },
  guns: [],
  clock: 7 * 60 + 30,      // minutes since midnight
  day: 1,
  player: null,            // {x, y}
});

// The whole saved game. Everything that should survive a reload lives here.
export const state = fresh();

// Runtime-only state (not saved).
export const ui = { open: false, closedAt: 0, cine: false, counter: false };

export function hasSave() {
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

export function loadGame() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data) {
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, fresh(), data);
      return true;
    }
  } catch { /* corrupted save: ignore */ }
  return false;
}

export function saveGame() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
}

export function newGame() {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh());
  saveGame();
}
