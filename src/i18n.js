// Language system. tr(pair) picks the current language; {name} and {names} insert the player's name.
import { settings, saveSettings } from './systems/settings.js';
import { state } from './systems/save.js';
import { bus } from './systems/bus.js';

export { L, ME } from './data/pair.js';

const DIGITS = '০১২৩৪৫৬৭৮৯';

// 200000 -> "২,০০,০০০" (Bangla digits, Bangladeshi grouping)
export function bnNum(n) {
  const neg = n < 0;
  const s = String(Math.abs(Math.round(n)));
  let last3 = s.slice(-3);
  let rest = s.slice(0, -3);
  if (rest) last3 = ',' + last3;
  rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (neg ? '-' : '') + (rest + last3).replace(/\d/g, (d) => DIGITS[d]);
}

export const lang = () => settings.lang;
export const isBn = () => settings.lang !== 'en';

export function num(n) {
  return isBn() ? bnNum(n) : Math.round(n).toLocaleString('en-IN');
}
// digits only (no grouping), e.g. clock minutes
export function digits(n, pad = 0) {
  const s = String(n).padStart(pad, '0');
  return isBn() ? s.replace(/\d/g, (d) => DIGITS[d]) : s;
}

// The ৳ sign looks almost like ৬ in Hind Siliguri, so money is "১৫০ টাকা" / "150 Tk".
export function money(n) {
  return isBn() ? `${bnNum(n)} টাকা` : `${num(n)} Tk`;
}

export const playerName = () => state.name || 'রাজু';

const BN_VOWEL_END = /[া-ৌঅ-ঔৗ]$/; // vowel sign or independent vowel
// "রাজু" -> "রাজুর", "রাফাত" -> "রাফাতের", "Rafat" -> "Rafat-এর" / "Rafat's"
export function possessive(name) {
  const n = name.trim();
  if (!isBn()) return /s$/i.test(n) ? `${n}'` : `${n}'s`;
  if (/[ঀ-৿]$/.test(n)) return BN_VOWEL_END.test(n) ? `${n}র` : `${n}ের`;
  return `${n}-এর`;
}

export function tr(x, vars) {
  if (x == null) return '';
  let s = typeof x === 'object' ? (x[settings.lang] ?? x.bn ?? '') : String(x);
  if (s.includes('{')) {
    s = s.replace(/\{(\w+)\}/g, (m, k) => {
      if (k === 'name') return playerName();
      if (k === 'names') return possessive(playerName());
      if (vars && k in vars) return vars[k];
      return m;
    });
  }
  return s;
}

export function setLang(l) {
  if (settings.lang === l) return;
  settings.lang = l;
  saveSettings();
  document.documentElement.lang = l;
  bus.emit('lang', l);
}
document.documentElement.lang = settings.lang;
