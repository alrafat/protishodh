// চরিত্রদের চেহারা। রং বদলালেই খেলায় চেহারা বদলে যাবে।
// hairStyle: spiky | short | side | long | bun | bald
// shirtStyle: tee | jacket | panjabi | kameez | vest | uniform | hoodie | stripe
// legStyle: pants | lungi | shorts

export const CAST = {
  raju: {
    skin: '#c88a5c', hair: '#1c1418', hairStyle: 'spiky', mood: 'determined',
    shirtStyle: 'jacket', shirt: '#2f6fe0', shirt2: '#f3efe6', pants: '#283350', shoes: '#f4f4f4',
    gamcha: '#e0352b', portraitBg: '#2f6fe0',
  },
  uncle: {
    skin: '#b6784c', hair: '#dddddd', hairStyle: 'bald', tupi: true, beard: true, glasses: true, mood: 'happy',
    shirtStyle: 'panjabi', shirt: '#f4f0e3', legStyle: 'lungi', pants: '#35577f', pants2: '#a9cce3', shoes: '#6b4a35',
    portraitBg: '#8a5a2b',
  },
  karim: {
    skin: '#a5683e', hair: '#1b1b1b', hairStyle: 'short', mustache: true, belly: true, mood: 'happy',
    shirtStyle: 'vest', shirt: '#f7f3e9', shirt2: '#4b6b3c', legStyle: 'lungi', pants: '#7b2d26', pants2: '#e8c07d', shoes: '#5a3d2b',
    portraitBg: '#c58b22',
  },
  thief: {
    skin: '#9c6a45', hair: '#111', hairStyle: 'short', mask: true, hood: true, mood: 'angry',
    shirtStyle: 'hoodie', shirt: '#3a3946', pants: '#22222a', shoes: '#111',
    portraitBg: '#444',
  },
  goon: {
    skin: '#9a6440', hair: '#141414', hairStyle: 'side', shades: true, mustache: true, mood: 'angry',
    shirtStyle: 'tee', shirt: '#26262b', pants: '#3b4a66', shoes: '#2b1d14', gamcha: '#c62828',
    portraitBg: '#7a1010',
  },
  police: {
    skin: '#a8714a', hair: '#151515', hairStyle: 'short', mustache: true, beret: '#1d2742', mood: 'neutral',
    shirtStyle: 'uniform', shirt: '#5a6b8c', pants: '#2f3a52', shoes: '#111',
    portraitBg: '#25406e',
  },
  puller: {
    skin: '#8d5a36', hair: '#181818', hairStyle: 'short', headGamcha: '#2e7d32',
    shirtStyle: 'vest', shirt: '#e8e8e8', shirt2: '#e8e8e8', legStyle: 'lungi', pants: '#4a3b7a', pants2: '#cfc6ff', shoes: '#4a3a2a',
  },
};

// সাধারণ মানুষ (citizens): random mix.
export const CITIZENS = [
  { skin: '#c68642', hair: '#1a1a1a', hairStyle: 'long', shirtStyle: 'kameez', shirt: '#d81b60', pants: '#f8bbd0', dupatta: '#ffca28', shoes: '#7b3f00' },
  { skin: '#e0ac69', hair: '#2b1d14', hairStyle: 'side', glasses: true, shirtStyle: 'tee', shirt: '#90caf9', pants: '#5d6470', shoes: '#222' },
  { skin: '#8d5524', hair: '#111', hairStyle: 'short', shirtStyle: 'stripe', shirt: '#ef6c00', shirt2: '#fff3e0', pants: '#37474f', shoes: '#333' },
  { skin: '#b07648', hair: '#cfcfcf', hairStyle: 'bun', shirtStyle: 'kameez', shirt: '#43a047', pants: '#c8e6c9', dupatta: '#fff59d', shoes: '#5d4037' },
  { skin: '#c68642', hair: '#111', hairStyle: 'short', cap: '#e53935', shirtStyle: 'tee', shirt: '#fdd835', legStyle: 'shorts', pants: '#1565c0', shoes: '#fff', kid: true },
  { skin: '#a1673d', hair: '#151515', hairStyle: 'short', mustache: true, shirtStyle: 'tee', shirt: '#26a69a', legStyle: 'lungi', pants: '#3949ab', pants2: '#9fa8da', shoes: '#4e342e' },
  { skin: '#d4a373', hair: '#3b2416', hairStyle: 'long', shirtStyle: 'kameez', shirt: '#7e57c2', pants: '#ede7f6', dupatta: '#4dd0e1', shoes: '#4a148c' },
  { skin: '#b5793f', hair: '#1c1c1c', hairStyle: 'side', shirtStyle: 'tee', shirt: '#ffffff', legStyle: 'shorts', pants: '#1a237e', shoes: '#111', kid: true },
  { skin: '#9c6644', hair: '#e0e0e0', hairStyle: 'bald', tupi: true, beard: true, shirtStyle: 'panjabi', shirt: '#cfd8dc', pants: '#eceff1', shoes: '#5d4037' },
  { skin: '#c98b5e', hair: '#222', hairStyle: 'short', shirtStyle: 'tee', shirt: '#8bc34a', pants: '#455a64', shoes: '#212121', apron: '#795548' },
];
