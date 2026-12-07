// ১০টা বন্দুক। দোকানে পাওয়া যায় না, ম্যাপে লুকানো। ক্লু পেয়ে জায়গায় গিয়ে দাম দিয়ে আনলক করতে হয়।
// প্রতিটা আগেরটার প্রায় ১.৭ গুণ দাম। (Used from milestone M2 onward.)
// spot = লুকানোর জায়গা (map coordinates), clue = ইঙ্গিত। পরে বদলানো যাবে।
export const GUNS = [
  { id: 'pistol',   name: 'পুরানো পিস্তল',     price: 1500,   spot: [2300, 1400], clue: 'পুরানো কুয়ার পাশে কেউ একজন অপেক্ষা করে...' },
  { id: 'revolver', name: 'রিভলভার',          price: 2500,   spot: null, clue: '' },
  { id: 'double',   name: 'দোনলা বন্দুক',      price: 4500,   spot: null, clue: '' },
  { id: 'smg',      name: 'এসএমজি',           price: 7500,   spot: null, clue: '' },
  { id: 'shotgun',  name: 'পাম্প শটগান',       price: 13000,  spot: null, clue: '' },
  { id: 'hunting',  name: 'শিকারি রাইফেল',     price: 22000,  spot: null, clue: '' },
  { id: 'assault',  name: 'অ্যাসল্ট রাইফেল',   price: 40000,  spot: null, clue: '' },
  { id: 'lmg',      name: 'মেশিন গান',         price: 67000,  spot: null, clue: '' },
  { id: 'marksman', name: 'মার্কসম্যান রাইফেল', price: 115000, spot: null, clue: '' },
  { id: 'sniper',   name: 'স্নাইপার',          price: 200000, spot: null, clue: '', needsAllClues: true },
];
