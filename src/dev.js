// Dev-only play-test helpers (never shipped: imported only when import.meta.env.DEV).
import * as save from './systems/save.js';
import * as missions from './systems/missions.js';
import * as economy from './systems/economy.js';
import { bus } from './systems/bus.js';
import { pad } from './systems/controls.js';

export function installDev(game) {
  window.__game = game;
  window.__dev = { save, missions, economy, bus, pad };
  window.cash = (n) => economy.addMoney(n);
  window.shot = (name) => {
    const p = new Promise((r) => game.renderer.snapshot((img) => fetch(`/__shot?name=${name}`, { method: 'POST', body: img.src }).then(() => r(name))));
    if (!game.loop.running) window.run(1);
    return p;
  };
  // Step the game by hand (the hidden preview pane only paints ~3 fps). Tweens read Date.now(), so we
  // advance a virtual clock alongside the game clock to keep tweens and timers in step.
  const realNow = Date.now.bind(Date);
  let offset = 0;
  Date.now = () => realNow() + offset;
  window.run = async (frames) => {
    game.loop.sleep();
    const base = Date.now();
    let v = 0;
    Date.now = () => base + v;
    window.__t = Math.max(window.__t || 0, performance.now());
    for (let i = 0; i < frames; i++) { v += 16.67; game.step((window.__t += 16.67), 16.67); await null; await null; }
    offset = base + v - realNow();
    Date.now = () => realNow() + offset;
  };
  window.resume = () => game.loop.wake();
  window.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // fresh(patch, name): new game in slot 1, patch the state, jump straight into the town
  window.fresh = (patch, name = 'রাজু') => {
    localStorage.removeItem('protishodh-save-v2');
    save.newGame(1, name, {});
    if (patch) patch(save.state);
    Object.assign(save.ui, { open: false, cine: false, counter: false, map: false, home: false, fight: false, riding: false });
    game.scene.getScenes(false).forEach((s) => { if (s.sys.isActive() || s.sys.isPaused()) game.scene.stop(s.scene.key); });
    game.scene.start('Town');
  };
  window.town = () => game.scene.getScene('Town');
  window.key = (code, down = true) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { keyCode: code, key: String.fromCharCode(code), bubbles: true }));
  // errors + quick state, dialog skipping
  window.__errs = [];
  window.addEventListener('error', (e) => window.__errs.push(`${e.message} @${(e.filename || '').split('/').pop()}:${e.lineno}`));
  window.addEventListener('unhandledrejection', (e) => window.__errs.push(`rej ${e.reason?.stack || e.reason}`));
  window.skip = async (rounds = 10) => {
    const u = game.scene.getScene('UI');
    for (let k = 0; k < rounds; k++) {
      let n = 0;
      while (u.sys.isActive() && u.mode === 'dialog' && n++ < 40) { u.lineOpenedAt = -1e9; u.advance(); if (u.mode === 'dialog') { u.lineOpenedAt = -1e9; u.advance(); } await window.run(4); }
      await window.run(30);
    }
  };
  window.st = () => {
    const s = save.state; const t = window.town();
    return JSON.stringify({ m: s.mission, money: s.money, p: t?.pa ? [t.pa.x | 0, t.pa.y | 0] : null, ui: { ...save.ui }, errs: window.__errs, scenes: game.scene.getScenes(true).map((x) => x.scene.key) });
  };
  // bot(frames, {heal}): auto-aim at the nearest enemy / can (raiders first) while the game steps
  window.bot = async (frames, opts = {}) => {
    const c = window.town().combat;
    for (let i = 0; i < frames; i += 6) {
      if (c.active) {
        const prac = c.mode === 'practice';
        const tg = prac ? (c.bottles || []).find((b) => !b.broken && b.active) : c.enemies.filter((e) => e.hp > 0).sort((a, b) => (a.raid ? 0 : 1) - (b.raid ? 0 : 1))[0];
        if (tg) c.shootAt(tg.x, tg.y - (prac ? 22 : 45 * (tg.baseScale || 1)));
      }
      if (opts.heal) save.state.hearts = 5;
      await window.run(6);
    }
  };
  window.ok = (n = 1) => { const u = game.scene.getScene('UI'); for (let i = 0; i < n; i++) if (u.modalOk) u.modalOk(); };
}
