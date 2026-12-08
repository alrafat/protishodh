import { L } from './pair.js';

// ১০টা বন্দুক। দোকানে পাওয়া যায় না, ম্যাপে লুকানো। ক্লু পেয়ে জায়গায় গিয়ে দাম দিয়ে আনলক করতে হয়।
// প্রতিটা আগেরটার প্রায় ১.৭ গুণ দাম। spot = লুকানোর জায়গা, clue = ইঙ্গিত।
export const GUNS = [
  { id: 'pistol',   name: 'পুরানো পিস্তল',     price: 1500,   spot: [2300, 1400], clue: 'পুরানো কুয়ার পাশে কেউ একজন অপেক্ষা করে...' },
  { id: 'revolver', name: 'রিভলভার',          price: 2500,   spot: [6155, 1560], clue: 'ঘড়ির টাওয়ার পথ দেখাবে। তিনটা কাঁটা, তিনটা জায়গা।' },
  { id: 'double',   name: 'দোনলা বন্দুক',      price: 4500,   spot: [5420, 2930], clue: 'জেলেপাড়ার ভাঙা নৌকার নিচে...' },
  { id: 'smg',      name: 'এসএমজি',           price: 7500,   spot: null, clue: '' },
  { id: 'shotgun',  name: 'পাম্প শটগান',       price: 13000,  spot: null, clue: '' },
  { id: 'hunting',  name: 'শিকারি রাইফেল',     price: 22000,  spot: null, clue: '' },
  { id: 'assault',  name: 'অ্যাসল্ট রাইফেল',   price: 40000,  spot: null, clue: '' },
  { id: 'lmg',      name: 'মেশিন গান',         price: 67000,  spot: null, clue: '' },
  { id: 'marksman', name: 'মার্কসম্যান রাইফেল', price: 115000, spot: null, clue: '' },
  { id: 'sniper',   name: 'স্নাইপার',          price: 200000, spot: null, clue: '', needsAllClues: true },
];

// How each gun you can own so far fires. dmg = hearts of damage per bullet, pellets = bullets per shot,
// spread = radians between pellets, life = how far (ms) a bullet flies, muzzle = barrel length in px.
export const GUN_STATS = {
  pistol: { name: L('পিস্তল', 'Pistol'), tex: 'pistol', mag: 8, gap: 230, reload: 1100, dmg: 1, pellets: 1, spread: 0, life: 700, muzzle: 44, shake: 0.003 },
  revolver: { name: L('রিভলভার', 'Revolver'), tex: 'revolver', mag: 6, gap: 430, reload: 1500, dmg: 2, pellets: 1, spread: 0, life: 800, muzzle: 50, shake: 0.006 },
  double: { name: L('দোনলা', 'Double-barrel'), tex: 'dbarrel', mag: 2, gap: 330, reload: 1700, dmg: 1, pellets: 5, spread: 0.11, life: 420, muzzle: 80, shake: 0.011 },
};
