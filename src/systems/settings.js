// Device-wide settings (shared by all player slots).
const KEY = 'protishodh-settings';

export const settings = {
  lang: 'bn',        // 'bn' | 'en'
  music: 0.7,        // 0..1
  sfx: 0.9,          // 0..1
  quality: 'high',   // 'high' | 'low' (low: no night darkness layer, fewer particles)
  controls: 'auto',  // 'auto' | 'joystick' | 'tap'
  slot: 1,           // last played slot
};
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* ignore */ }

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* blocked */ }
}
