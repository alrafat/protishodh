import { L } from './pair.js';

// দোকানের নাস্তা। buy = করিমের আড়তে কেনার দাম, sell = কাস্টমার যে দামে কেনে। lv = কোন লেভেলে খোলে।
// Snacks are bought ready-made from Karim's aratt. Change prices only here.
export const ITEMS = {
  singara:    { name: L('সিঙ্গারা', 'Singara'),       buy: 6,  sell: 10, lv: 1 },
  samosa:     { name: L('সমুচা', 'Samosa'),           buy: 6,  sell: 10, lv: 1 },
  coffee:     { name: L('কফি', 'Coffee'),             buy: 12, sell: 20, lv: 1 },
  puri:       { name: L('পুরি', 'Puri'),              buy: 6,  sell: 10, lv: 2 },
  jhalmuri:   { name: L('ঝালমুড়ি', 'Jhal Muri'),       buy: 12, sell: 20, lv: 2 },
  fuchka:     { name: L('ফুচকা', 'Fuchka'),           buy: 25, sell: 40, lv: 3 },
  coldcoffee: { name: L('কোল্ড কফি', 'Cold Coffee'),  buy: 30, sell: 50, lv: 4 },
  mughlai:    { name: L('মোগলাই', 'Mughlai'),          buy: 45, sell: 70, lv: 5 },
};
export const ITEM_ORDER = Object.keys(ITEMS);

// প্রতিটা জিনিস তাকে কতগুলো রাখা যায় (per-item shelf limit) and the "বড় তাক" upgrades.
export const START_CAP = 20;
export const CAP_UPGRADES = [
  { cap: 40, price: 400 },
  { cap: 80, price: 1200 },
];

// কাপড়ের দোকান (cloth stall). Shirt styles and leg styles the player can own.
export const OUTFITS = {
  tee:     { name: L('টি-শার্ট', 'T-shirt'),   part: 'shirt', price: 0 },
  jacket:  { name: L('জ্যাকেট', 'Jacket'),      part: 'shirt', price: 0 },
  stripe:  { name: L('ডোরা শার্ট', 'Striped'),  part: 'shirt', price: 0 },
  panjabi: { name: L('পাঞ্জাবি', 'Panjabi'),    part: 'shirt', price: 180 },
  hoodie:  { name: L('হুডি', 'Hoodie'),         part: 'shirt', price: 250 },
  vest:    { name: L('গেঞ্জি', 'Vest'),          part: 'shirt', price: 60 },
  pants:   { name: L('প্যান্ট', 'Trousers'),     part: 'legs', price: 0 },
  shorts:  { name: L('হাফপ্যান্ট', 'Shorts'),    part: 'legs', price: 0 },
  lungi:   { name: L('লুঙ্গি', 'Lungi'),          part: 'legs', price: 90 },
};
export const START_OUTFITS = ['tee', 'jacket', 'stripe', 'pants', 'shorts'];
