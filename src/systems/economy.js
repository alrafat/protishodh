import { ITEMS, ITEM_ORDER, CAP_UPGRADES } from '../data/items.js';
import { LEVELS } from '../data/missions.js';
import { state } from './save.js';
import { bus } from './bus.js';

const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);
export const shelfTotal = () => sum(state.shelf);
export const bagTotal = () => sum(state.bag);

// ---------------------------------------------------------------- level (সম্মান)
export function level() {
  let lv = 1;
  LEVELS.forEach((need, i) => { if (state.xp >= need) lv = i + 1; });
  return lv;
}
export function levelProgress() {
  const lv = level();
  const a = LEVELS[lv - 1];
  const b = LEVELS[lv] ?? a + 500;
  return { lv, frac: (state.xp - a) / (b - a) };
}
export function addXp(n) {
  const before = level();
  state.xp += n;
  bus.emit('xp', n);
  const after = level();
  if (after > before) {
    const fresh = ITEM_ORDER.filter((id) => ITEMS[id].lv > before && ITEMS[id].lv <= after);
    bus.emit('levelup', after, fresh);
  }
}

// Items the supplier sells you right now (unlocked by level).
export const unlocked = () => ITEM_ORDER.filter((id) => ITEMS[id].lv <= level());
export const cheapest = () => Math.min(...unlocked().map((id) => ITEMS[id].buy));

// ---------------------------------------------------------------- money
export function addMoney(n) {
  state.money += n;
  bus.emit('money', state.money, n);
}

// How many more of this item fit (shelf + bag) under the per-item cap.
export const room = (id) => Math.max(0, state.cap - (state.shelf[id] || 0) - (state.bag[id] || 0));

export function buyItem(id, qty = 1) {
  const it = ITEMS[id];
  qty = Math.min(qty, room(id), Math.floor(state.money / it.buy));
  if (!it || qty <= 0) return 0;
  state.bag[id] = (state.bag[id] || 0) + qty; // before addMoney: the 'money' event redraws menus
  addMoney(-it.buy * qty);
  bus.emit('bought', { item: id, qty });
  return qty;
}

// "সব ভরে দাও": what it would take to fill every shelf to the cap (cheap items first while money lasts).
export function fillPlan() {
  const plan = {};
  let left = state.money;
  let cost = 0;
  const ids = unlocked().sort((a, b) => ITEMS[a].buy - ITEMS[b].buy);
  // round-robin so every item gets some stock even when money is short
  let progress = true;
  while (progress) {
    progress = false;
    for (const id of ids) {
      const want = room(id) - (plan[id] || 0);
      if (want > 0 && left >= ITEMS[id].buy) {
        plan[id] = (plan[id] || 0) + 1;
        left -= ITEMS[id].buy;
        cost += ITEMS[id].buy;
        progress = true;
      }
    }
  }
  return { plan, cost };
}
export function buyPlan(plan) {
  let n = 0;
  for (const [id, q] of Object.entries(plan)) n += buyItem(id, q);
  return n;
}

// Move everything from the bag onto the shelf.
export function stockAll() {
  let moved = 0;
  for (const id of Object.keys(state.bag)) {
    const n = state.bag[id];
    if (!n) continue;
    state.shelf[id] = (state.shelf[id] || 0) + n;
    state.bag[id] = 0;
    moved += n;
  }
  if (moved) bus.emit('stocked', { moved });
  return moved;
}

export const inStock = () => Object.keys(state.shelf).filter((id) => state.shelf[id] > 0);

// Sell one item from the shelf. tip = extra money for good service.
export function sellItem(id, tip = 0) {
  if (!state.shelf[id]) return null;
  state.shelf[id]--;
  const price = ITEMS[id].sell;
  state.stats.sold++;
  state.stats.earned += price + tip;
  state.stats.tips = (state.stats.tips || 0) + tip;
  addMoney(price + tip);
  bus.emit('sold', { item: id, price, tip });
  return { item: id, price, tip };
}

// "বড় তাক" upgrade
export const nextCapUpgrade = () => CAP_UPGRADES[state.capLevel] || null;
export function buyCapUpgrade() {
  const u = nextCapUpgrade();
  if (!u || state.money < u.price) return false;
  addMoney(-u.price);
  state.cap = u.cap;
  state.capLevel++;
  bus.emit('capup', u.cap);
  return true;
}

export function setShopOpen(v) {
  if (state.shopOpen === v) return;
  state.shopOpen = v;
  bus.emit('shop:open', v);
}
