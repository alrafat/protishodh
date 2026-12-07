// সব বাংলা লেখা এখানে। (All in-game Bangla text lives here.)
// নাম বা ডায়ালগ বদলাতে চাইলে শুধু এই ফাইলটা বদলাও।

const DIGITS = '০১২৩৪৫৬৭৮৯';

// 200000 -> "২,০০,০০০" (Bangla digits, Indian/Bangladeshi grouping)
export function bnNum(n) {
  const neg = n < 0;
  const s = String(Math.abs(Math.round(n)));
  let last3 = s.slice(-3);
  let rest = s.slice(0, -3);
  if (rest) last3 = ',' + last3;
  rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (neg ? '-' : '') + (rest + last3).replace(/\d/g, (d) => DIGITS[d]);
}

// The ৳ sign looks almost like ৬ in this font, so money is written as "১৫০ টাকা".
export const taka = (n) => `${bnNum(n)} টাকা`;

export const NAMES = {
  raju: 'রাজু',
  uncle: 'চা-ওয়ালা চাচা',
  wholesaler: 'পাইকার করিম',
};

export const BN = {
  title: 'প্রতিশোধ',
  subtitle: 'একটা ছেলে। একটা শহর। একটা প্রতিজ্ঞা।',
  newGame: 'নতুন খেলা',
  continueGame: 'চালিয়ে যাও',
  confirmNew: 'আবার চাপো — পুরানো সেভ মুছে যাবে!',
  tapToContinue: 'চাপ দাও বা E চাপো',
  skip: 'বাদ দাও ▶',
  close: 'বন্ধ করো',

  intro: [
    'এক ছোট্ট গ্রামে রাজু তার বাবা-মায়ের সাথে সুখে থাকত।',
    'এক রাতে "কালো ছায়া" নামের এক শয়তান দল এসে সব কেড়ে নিল।\nরাজুর বাবা-মা আর কখনো ফিরল না।',
    'রাজুর হাতে এখন কিছুই নেই। না টাকা, না ঘর।\nআছে শুধু একটা প্রতিজ্ঞা...',
    'সে শহরে যাবে। আস্তে আস্তে বড় হবে।\nআর কালো ছায়ার আসল খুনিকে খুঁজে বের করবে।',
  ],

  // জায়গার নাম (map labels)
  places: {
    tea: 'চায়ের দোকান',
    myshop: 'তোমার দোকান',
    wholesale: 'পাইকারি দোকান',
    house: 'বাসা',
    office: 'অফিস',
    police: 'থানা',
    farm: 'গ্রাম / খামার',
    farmShed: 'খামারের ঘর',
    market: 'বাজার',
    well: 'পুরানো কুয়া',
    busStop: 'বাস স্ট্যান্ড',
    stalls: ['মাছ', 'সবজি', 'ফল', 'কাপড়'],
  },

  prompts: {
    uncle: 'চাচার সাথে কথা বলো',
    wholesaler: 'পাইকারের কাছ থেকে কেনো',
    myshop: 'তোমার দোকান দেখো',
  },
  actionBtn: 'চাপো',

  hud: {
    mission: 'মিশন',
    missionDone: 'মিশন শেষ!',
    newMission: 'নতুন মিশন',
    moreSoon: 'পরের মিশন শীঘ্রই আসছে...',
    moreSoonHint: 'দোকান চালিয়ে টাকা জমাও। প্রথম বন্দুক: ১,৫০০ টাকা',
    unlocked: 'পাইকারি দোকানে নতুন জিনিস',
    soldOut: 'খালি!',
    shopOpen: 'খোলা',
    shopClosed: 'বন্ধ',
  },

  wholesale: {
    title: 'পাইকারি দোকান',
    buyPrice: 'কেনা',
    sellPrice: 'বেচা',
    inBag: 'ব্যাগে',
    buy: 'কেনো',
    money: 'তোমার টাকা',
  },

  myshop: {
    title: 'তোমার দোকান',
    shelf: 'তাকে আছে',
    bag: 'ব্যাগে',
    stockAll: 'সব তাকে সাজাও',
    sold: 'মোট বিক্রি',
    earned: 'মোট আয়',
    emptyBag: 'ব্যাগ খালি। পাইকারি দোকান থেকে জিনিস কিনে আনো।',
    shelfFull: 'তাক ভর্তি! কাস্টমার কেনার জন্য অপেক্ষা করো।',
    pieces: 'টা',
  },

  needUncleFirst: [{ who: NAMES.raju, text: 'আগে চায়ের দোকানের চাচার সাথে দেখা করি।' }],

  uncleTips: [
    [{ who: NAMES.uncle, text: 'তাকে জিনিস রাখলেই কাস্টমার আসবে। খালি তাকে কেউ আসে না।' }],
    [{ who: NAMES.uncle, text: 'শহরের সবাইরে বিশ্বাস কইরো না, বাবা।' }],
    [{ who: NAMES.uncle, text: 'টাকা জমাও। এই শহরে টাকা ছাড়া কিছুই হয় না।' }],
  ],
  uncleHelp: [{ who: NAMES.uncle, text: 'কি রে, সব টাকা শেষ? এই নাও ৫০ টাকা। এবার হিসাব করে কিনবা।' }],
};
