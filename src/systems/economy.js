import Phaser from 'phaser';
import { ITEMS } from '../data/items.js';
import { state } from './save.js';
import { bus } from './bus.js';

const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);
export const shelfTotal = () => sum(state.shelf);
export const bagTotal = () => sum(state.bag);
export const cheapest = () => Math.min(...state.unlocked.map((id) => ITEMS[id].buy));

export function addMoney(n) {
  state.money += n;
  bus.emit('money', state.money, n);
}

export function buyItem(id) {
  const it = ITEMS[id];
  if (!it || state.money < it.buy) return false;
  state.bag[id] = (state.bag[id] || 0) + 1; // before addMoney: the 'money' event redraws menus
  addMoney(-it.buy);
  bus.emit('bought', { item: id, qty: 1 });
  return true;
}

// Move everything from the bag onto the shelf, up to shelf capacity.
export function stockAll() {
  let moved = 0;
  for (const id of Object.keys(state.bag)) {
    while (state.bag[id] > 0 && shelfTotal() < state.shelfCap) {
      state.bag[id]--;
      state.shelf[id] = (state.shelf[id] || 0) + 1;
      moved++;
    }
  }
  if (moved) {
    state.shopOpen = true;
    bus.emit('stocked', { moved });
  }
  return moved;
}

export const inStock = () => Object.keys(state.shelf).filter((id) => state.shelf[id] > 0);

// Sell one item from the shelf (random if id is not given). tip = extra money for good service.
export function sellItem(id = null, tip = 0) {
  const ids = inStock();
  if (!ids.length) return null;
  if (!id || !state.shelf[id]) id = Phaser.Utils.Array.GetRandom(ids);
  state.shelf[id]--;
  const price = ITEMS[id].sell;
  state.stats.sold++;
  state.stats.earned += price + tip;
  state.stats.tips = (state.stats.tips || 0) + tip;
  addMoney(price + tip);
  bus.emit('sold', { item: id, price, tip });
  return { item: id, price, tip };
}
export const sellOne = () => sellItem();
