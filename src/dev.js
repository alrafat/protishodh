// Dev-only play-test helpers (never shipped: imported only when import.meta.env.DEV).
import * as save from './systems/save.js';
import * as missions from './systems/missions.js';
import * as economy from './systems/economy.js';
import { bus } from './systems/bus.js';
import { pad } from './systems/controls.js';

export function installDev(game) {
  window.__game = game;
  window.__dev = { save, missions, economy, bus, pad };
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
  window.fresh = (patch) => {
    localStorage.removeItem('protishodh-save-v2');
    save.newGame();
    if (patch) patch(save.state);
    game.scene.getScenes(true).forEach((s) => game.scene.stop(s.scene.key));
    game.scene.start('Town');
  };
  window.town = () => game.scene.getScene('Town');
  window.key = (code, down = true) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { keyCode: code, key: String.fromCharCode(code), bubbles: true }));
}
