import { MISSIONS } from '../data/missions.js';
import { ITEMS } from '../data/items.js';
import { tr, num, money } from '../i18n.js';
import { state, saveGame } from './save.js';
import { bus } from './bus.js';
import { addMoney, addXp } from './economy.js';

export { level, levelProgress, addXp } from './economy.js';

export function currentMission() {
  const m = MISSIONS[state.mission.index];
  return m && m.ready ? m : null;
}

export function currentStep() {
  const m = currentMission();
  return m ? m.steps[state.mission.step] || null : null;
}

const frac = (a, b) => `${num(Math.min(a, b))}/${num(b)}`;

// HUD line for a step, with progress like "সিঙ্গারা ২/৫".
export function stepLabel(s = currentStep()) {
  if (!s) return null;
  const p = state.mission.progress;
  const t = tr(s.text);
  if (s.type === 'buy') {
    const parts = Object.entries(s.items).map(([id, n]) => `${tr(ITEMS[id].name)} ${frac(p[id] || 0, n)}`);
    return `${t}: ${parts.join(', ')}`;
  }
  if (s.type === 'money') return `${t}: ${money(Math.min(state.money, s.amount))} / ${money(s.amount)}`;
  if (['stock', 'serve', 'targets', 'suspects', 'clue', 'deliver'].includes(s.type) || (s.type === 'sneak' && s.count)) return `${t} (${frac(p.n || 0, s.count)})`;
  return t;
}

export function notify(type, e = {}) {
  const s = currentStep();
  if (!s) return;
  const p = state.mission.progress;
  let done = false;

  if (s.type === 'talk' && type === 'talk' && e.target === s.target) done = true;
  if (s.type === 'pay' && type === 'paid' && e.target === s.target) done = true;
  if (s.type === 'buy' && type === 'bought' && s.items[e.item]) {
    p[e.item] = (p[e.item] || 0) + e.qty;
    done = Object.entries(s.items).every(([id, n]) => (p[id] || 0) >= n);
  }
  if (s.type === 'stock' && type === 'stocked') { p.n = (p.n || 0) + e.moved; done = p.n >= s.count; }
  if (s.type === 'serve' && type === 'served') { p.n = (p.n || 0) + 1; done = p.n >= s.count; }
  if (s.type === 'event' && type === s.event) done = true;
  if (s.type === 'money' && (type === 'money' || type === 'check')) done = state.money >= s.amount;
  if (s.type === 'goto' && type === 'at' && Math.hypot(e.x - s.x, e.y - s.y) < s.r) done = true;
  if ((s.type === 'targets' || s.type === 'suspects') && type === s.type) { p.n = (p.n || 0) + 1; done = p.n >= s.count; }
  if (s.type === 'fight' && type === 'fightWon' && e.name === s.name) done = true;

  if (done) completeStep();
  else if (type !== 'at' && type !== 'check') bus.emit('mission:update');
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
  // a "save up money" / "open the shop" step may already be done
  const next = currentStep();
  if (next?.type === 'money') notify('check');
  if (next?.type === 'event' && next.event === 'shopOpen' && state.shopOpen) setTimeout(() => notify('shopOpen'), 600);
}

function complete(m) {
  const r = m.reward || {};
  m.stats = state.mission.stats || { shots: 0, hits: 0, faints: 0 };
  state.mission.stats = { shots: 0, hits: 0, faints: 0 };
  state.mission.index++;
  state.mission.step = 0;
  state.mission.progress = {};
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
  bus.on('served', (e) => notify('served', e));
  bus.on('money', () => notify('money'));
  bus.on('wardrobe', () => notify('wardrobe'));
  bus.on('slept', () => notify('slept'));
  bus.on('shop:open', (v) => { if (v) notify('shopOpen'); });
  bus.on('paid', (e) => notify('paid', e));
  bus.on('target:hit', () => notify('targets'));
  bus.on('suspect:down', () => notify('suspects'));
  bus.on('fight:won', (name) => notify('fightWon', { name }));
}
