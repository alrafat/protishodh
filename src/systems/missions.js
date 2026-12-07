import { MISSIONS, LEVELS } from '../data/missions.js';
import { ITEMS } from '../data/items.js';
import { bnNum } from '../data/bn.js';
import { state, saveGame } from './save.js';
import { bus } from './bus.js';
import { addMoney } from './economy.js';

export function currentMission() {
  const m = MISSIONS[state.mission.index];
  return m && m.ready ? m : null;
}

export function currentStep() {
  const m = currentMission();
  return m ? m.steps[state.mission.step] || null : null;
}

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
  if (level() > before) bus.emit('levelup', level());
}

const frac = (a, b) => `${bnNum(Math.min(a, b))}/${bnNum(b)}`;

// HUD lines for a step, with progress like "সাবান ১/২".
export function stepLabel(s = currentStep()) {
  if (!s) return null;
  const p = state.mission.progress;
  if (s.type === 'buy') {
    const parts = Object.entries(s.items).map(([id, n]) => `${ITEMS[id].name} ${frac(p[id] || 0, n)}`);
    return `${s.text} ${parts.join(', ')}`;
  }
  if (s.type === 'stock' || s.type === 'serve' || (s.type === 'sell' && s.count > 1)) return `${s.text} (${frac(p.n || 0, s.count)})`;
  return s.text;
}

function notify(type, e = {}) {
  const s = currentStep();
  if (!s) return;
  const p = state.mission.progress;
  let done = false;

  if (s.type === 'talk' && type === 'talk' && e.target === s.target) done = true;
  if (s.type === 'buy' && type === 'bought' && s.items[e.item]) {
    p[e.item] = (p[e.item] || 0) + e.qty;
    done = Object.entries(s.items).every(([id, n]) => (p[id] || 0) >= n);
  }
  if (s.type === 'stock' && type === 'stocked') { p.n = (p.n || 0) + e.moved; done = p.n >= s.count; }
  if (s.type === 'sell' && type === 'sold') { p.n = (p.n || 0) + 1; done = p.n >= s.count; }
  if (s.type === 'serve' && type === 'served') { p.n = (p.n || 0) + 1; done = p.n >= s.count; }

  if (done) completeStep();
  else bus.emit('mission:update');
}

// Finish the current step (scripts and chases call this directly).
export function completeStep() {
  const m = currentMission();
  if (!m) return;
  state.mission.step++;
  state.mission.progress = {};
  if (state.mission.step >= m.steps.length) { complete(m); return; }
  saveGame();
  bus.emit('mission:update');
  bus.emit('mission:step', currentStep());
}

function complete(m) {
  const r = m.reward || {};
  state.mission.index++;
  state.mission.step = 0;
  state.mission.progress = {};
  if (r.unlock && !state.unlocked.includes(r.unlock)) state.unlocked.push(r.unlock);
  if (r.shelfCap) state.shelfCap = r.shelfCap;
  if (r.money) addMoney(r.money);
  if (r.xp) addXp(r.xp);
  saveGame();
  bus.emit('mission:complete', m);
  bus.emit('mission:update');
}

// Called when the player closes the mission-complete card.
export function startNextMission() {
  const m = currentMission();
  if (m) {
    bus.emit('mission:start', m);
    bus.emit('mission:step', currentStep());
  }
}

export const talkedTo = (target) => notify('talk', { target });

let wired = false;
export function initMissions() {
  if (wired) return;
  wired = true;
  bus.on('bought', (e) => notify('bought', e));
  bus.on('stocked', (e) => notify('stocked', e));
  bus.on('sold', (e) => notify('sold', e));
  bus.on('served', (e) => notify('served', e));
}
