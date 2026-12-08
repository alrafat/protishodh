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
  boatman: {
    skin: '#8a5530', hair: '#9e9e9e', hairStyle: 'short', beard: true, headGamcha: '#f9a825', mood: 'happy',
    shirtStyle: 'vest', shirt: '#eeeeee', shirt2: '#eeeeee', legStyle: 'lungi', pants: '#1b5e20', pants2: '#a5d6a7', shoes: '#6d4c41',
    portraitBg: '#0277bd',
  },
  landlord: {
    skin: '#c08552', hair: '#555', hairStyle: 'bald', mustache: true, glasses: true, belly: true, mood: 'neutral',
    shirtStyle: 'panjabi', shirt: '#fff3e0', pants: '#efebe9', shoes: '#5d4037', portraitBg: '#6d4c41',
  },
  dealer: { // a "beggar" who isn't one
    skin: '#94603c', hair: '#4e4e4e', hairStyle: 'long', beard: true, mood: 'neutral',
    shirtStyle: 'kameez', shirt: '#6d5f4b', pants: '#5d4f3b', shoes: '#3e2723', portraitBg: '#37474f',
  },
  kalu: { // gang leader
    skin: '#7a4a2a', hair: '#0d0d0d', hairStyle: 'side', beard: true, shades: true, belly: true, mood: 'angry',
    shirtStyle: 'jacket', shirt: '#1a1a1a', shirt2: '#c62828', pants: '#212121', shoes: '#000', gamcha: '#c62828',
    portraitBg: '#4a0000',
  },
  tailor: {
    skin: '#b07648', hair: '#222', hairStyle: 'short', tupi: true, glasses: true, mood: 'happy',
    shirtStyle: 'panjabi', shirt: '#80cbc4', pants: '#e0f2f1', shoes: '#4e342e', portraitBg: '#00897b',
  },
  // v0.4 middle chapter
  jamal: { // লম্বু জামাল: the gang's right-hand man (drawn tall)
    skin: '#8a5634', hair: '#0d0d0d', hairStyle: 'side', mustache: true, shades: true, mood: 'angry',
    shirtStyle: 'panjabi', shirt: '#f5f5f5', pants: '#1a1a1a', shoes: '#000', gamcha: '#c62828', portraitBg: '#5d0000',
  },
  guard: {
    skin: '#946140', hair: '#121212', hairStyle: 'short', cap: '#263238', mustache: true, mood: 'neutral',
    shirtStyle: 'uniform', shirt: '#37474f', pants: '#212121', shoes: '#000', portraitBg: '#263238',
  },
  ratan: { // বাবার পুরানো বন্ধু (the friend from diary page 6)
    skin: '#a8714a', hair: '#e8e8e8', hairStyle: 'short', glasses: true, mustache: true, mood: 'neutral',
    shirtStyle: 'panjabi', shirt: '#d7ccc8', pants: '#efebe9', shoes: '#5d4037', portraitBg: '#5d4037',
  },
  mechanic: {
    skin: '#9c6a45', hair: '#151515', hairStyle: 'short', cap: '#1565c0', mustache: true, mood: 'happy',
    shirtStyle: 'uniform', shirt: '#455a64', pants: '#263238', shoes: '#111', apron: '#5d4037', portraitBg: '#ff8f00',
  },
  // missions 11–15
  shopkeeper: {
    skin: '#a8714a', hair: '#1b1b1b', hairStyle: 'short', mustache: true, mood: 'happy',
    shirtStyle: 'vest', shirt: '#fff8e1', shirt2: '#8d6e63', legStyle: 'lungi', pants: '#00695c', pants2: '#80cbc4', shoes: '#5d4037', portraitBg: '#00897b',
  },
  mitu: { // সাংবাদিক মিতু আপা
    skin: '#c68642', hair: '#141414', hairStyle: 'bun', glasses: true, mood: 'determined',
    shirtStyle: 'kameez', shirt: '#5e35b1', pants: '#ede7f6', dupatta: '#ffca28', shoes: '#4e342e', portraitBg: '#4527a0',
  },
  nadim: { // হিসাবরক্ষক নাদিম
    skin: '#b07648', hair: '#2b2b2b', hairStyle: 'side', glasses: true, mood: 'neutral',
    shirtStyle: 'stripe', shirt: '#90caf9', pants: '#37474f', shoes: '#212121', portraitBg: '#37474f',
  },
  chowdhury: { // বড় সাহেব
    skin: '#c08552', hair: '#9e9e9e', hairStyle: 'side', mustache: true, belly: true, mood: 'angry',
    shirtStyle: 'jacket', shirt: '#212121', shirt2: '#fafafa', pants: '#212121', shoes: '#000', portraitBg: '#000000',
  },
  bagha: { // চৌধুরীর দেহরক্ষী
    skin: '#7a4a2a', hair: '#0d0d0d', hairStyle: 'bald', shades: true, beard: true, belly: true, mood: 'angry',
    shirtStyle: 'jacket', shirt: '#263238', shirt2: '#455a64', pants: '#111', shoes: '#000', portraitBg: '#263238',
  },
  driver: {
    skin: '#946140', hair: '#121212', hairStyle: 'short', cap: '#fafafa', mustache: true, mood: 'neutral',
    shirtStyle: 'uniform', shirt: '#eceff1', pants: '#263238', shoes: '#000', portraitBg: '#455a64',
  },
};

// কালো ছায়ার ছদ্মবেশী লোক: look like normal people, but wear the red gamcha.
export const GOONS = [
  { skin: '#a1673d', hair: '#111', hairStyle: 'short', mustache: true, shirtStyle: 'stripe', shirt: '#5d4037', shirt2: '#d7ccc8', pants: '#37474f', shoes: '#222', gamcha: '#c62828', mood: 'angry' },
  { skin: '#8d5524', hair: '#151515', hairStyle: 'side', shirtStyle: 'tee', shirt: '#33691e', legStyle: 'lungi', pants: '#4a148c', pants2: '#ce93d8', shoes: '#333', gamcha: '#c62828', mood: 'angry' },
  { skin: '#b07648', hair: '#1c1c1c', hairStyle: 'spiky', shades: true, shirtStyle: 'hoodie', shirt: '#424242', pants: '#1a237e', shoes: '#111', gamcha: '#c62828', mood: 'angry' },
  { skin: '#9a6440', hair: '#141414', hairStyle: 'short', beard: true, shirtStyle: 'vest', shirt: '#eeeeee', shirt2: '#455a64', pants: '#3e2723', shoes: '#2b1d14', gamcha: '#c62828', mood: 'angry' },
];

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
  // v0.4: office worker, school kids with bags, an elder, an auntie in a saree-style dress
  { skin: '#d9a066', hair: '#1b1b1b', hairStyle: 'side', glasses: true, shirtStyle: 'uniform', shirt: '#e3f2fd', pants: '#263238', shoes: '#111', bag: '#3e2723' },
  { skin: '#b5793f', hair: '#111', hairStyle: 'short', shirtStyle: 'uniform', shirt: '#ffffff', legStyle: 'shorts', pants: '#1565c0', shoes: '#111', kid: true, bag: '#e53935' },
  { skin: '#c68642', hair: '#111', hairStyle: 'long', shirtStyle: 'kameez', shirt: '#ffffff', pants: '#0d47a1', dupatta: '#0d47a1', shoes: '#111', kid: true, bag: '#7b1fa2' },
  { skin: '#a8714a', hair: '#d6d6d6', hairStyle: 'short', glasses: true, mustache: true, shirtStyle: 'panjabi', shirt: '#fff8e1', pants: '#fafafa', shoes: '#6d4c41' },
  { skin: '#b07648', hair: '#1a1a1a', hairStyle: 'bun', shirtStyle: 'kameez', shirt: '#ff7043', pants: '#ff7043', dupatta: '#ffd54f', shoes: '#4e342e' },
];
