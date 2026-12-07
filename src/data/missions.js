import { NAMES } from './bn.js';

// মিশনের তালিকা। খেলা একটা একটা করে দেয়।
// step types:
//   script -> একটা ছোট সিনেমা/ঘটনা চলে (src/world/scripts.js)
//   talk   -> target এর সাথে কথা বলো (dialog দেখায়)
//   chase  -> কাউকে ধাওয়া করে ধরো (time = সেকেন্ড)
//   buy    -> items: { soap: 2 } কেনো
//   stock  -> count টা জিনিস তাকে সাজাও
//   serve  -> কাউন্টারে বসে count জন কাস্টমারকে ঠিক জিনিস দাও
// ready: false মানে এখনও বানানো হয়নি।

const U = NAMES.uncle;
const R = NAMES.raju;
const K = NAMES.wholesaler;

export const MISSIONS = [
  {
    id: 'm1',
    ready: true,
    num: 1,
    title: 'শহরে নতুন',
    brief: 'খালি হাতে শহরে এসেছো। একটা কাজ খুঁজে বের করো।',
    steps: [
      { type: 'script', name: 'arrival', text: 'শহরে পৌঁছাও' },
      {
        type: 'talk', target: 'uncle', text: 'চায়ের দোকানে চাচার সাথে কথা বলো',
        dialog: [
          { who: U, face: 'uncle', text: 'আরে, তোমারে তো আগে দেখি নাই! নতুন আসছো শহরে?' },
          { who: R, face: 'raju', text: 'জি চাচা। আমার কেউ নেই... একটা কাজ খুঁজতেছি।' },
          { who: U, face: 'uncle', text: 'বসো বসো, আগে এক কাপ গরম চা খাও। তারপর কথা বলি...' },
        ],
      },
      { type: 'script', name: 'snatch', text: 'কী হচ্ছে?!' },
      { type: 'chase', target: 'thief', time: 45, text: 'চোরকে ধরো! (Shift চেপে দৌড়াও)' },
      { type: 'script', name: 'arrest', text: 'পুলিশ আসছে' },
      {
        type: 'talk', target: 'uncle', text: 'ক্যাশবাক্সটা চাচাকে ফেরত দাও',
        dialog: [
          { who: U, face: 'uncle', text: 'আল্লাহ বাঁচাইছে! তুমি না থাকলে আমার সারা মাসের কামাই শেষ হইত।' },
          { who: R, face: 'raju', text: 'ও কিছু না চাচা।' },
          { who: U, face: 'uncle', text: 'এই নাও ১৫০ টাকা, আর পাশের খালি দোকানটা আজ থেকে তোমার। ভাড়া লাগবে না।' },
          { who: U, face: 'uncle', text: 'করিমের আড়ত থেকে জিনিস কিনে আনো, তাকে সাজাও, বেচো। ব্যবসা শুরু!' },
        ],
      },
    ],
    reward: { money: 150, xp: 40 },
  },
  {
    id: 'm2',
    ready: true,
    num: 2,
    title: 'প্রথম দোকান',
    brief: 'নিজের দোকান চালু করো। কিন্তু সাবধান — এই শহরে চোখ রাখছে কেউ...',
    steps: [
      {
        type: 'talk', target: 'wholesaler', text: 'করিমের আড়তে যাও',
        dialog: [
          { who: K, face: 'karim', text: 'আসো আসো! করিমের আড়তে সব পাওয়া যায় পাইকারি দামে!' },
          { who: R, face: 'raju', text: 'আমি পাশের দোকানটা নিছি। কিছু সাবান-শ্যাম্পু লাগবে।' },
          { who: K, face: 'karim', text: 'চাচার লোক? তাইলে তো আপনজন! নাও, দেখো কী কী লাগবে।' },
        ],
      },
      { type: 'buy', target: 'wholesaler', items: { soap: 2, shampoo: 2 }, text: 'কেনো:' },
      { type: 'stock', target: 'myshop', count: 4, text: 'দোকানে গিয়ে তাকে সাজাও' },
      { type: 'serve', target: 'myshop', count: 3, text: 'কাউন্টারে বসো, কাস্টমারকে ঠিক জিনিস দাও' },
      { type: 'script', name: 'extortion', text: 'কে আসলো?' },
      {
        type: 'talk', target: 'uncle', text: 'চাচাকে জিজ্ঞেস করো লোকটা কে',
        dialog: [
          { who: U, face: 'uncle', text: '(ফিসফিস করে) ওর গলার লাল গামছাটা খেয়াল করছো?' },
          { who: U, face: 'uncle', text: 'ওইটা "কালো ছায়া"র চিহ্ন। ওরা সাধারণ মানুষের মতো ঘোরে, কেউ বুঝে না।' },
          { who: R, face: 'raju', text: '...কালো ছায়া। যারা আমার বাবা-মাকে...' },
          { who: R, face: 'raju', text: 'চাচা, আজ থেকে আমি লাল গামছা খুঁজব। একজন একজন করে।' },
        ],
      },
    ],
    reward: { money: 50, xp: 60, unlock: 'biscuit' },
  },

  // ---- পরের মাইলস্টোনে বানানো হবে ----
  { id: 'm3', ready: false, num: 3, title: 'পালানো মুরগি', steps: [] },
  { id: 'm4', ready: false, num: 4, title: 'বড় দোকান', steps: [] },
  { id: 'm5', ready: false, num: 5, title: 'কুয়ার রহস্য', steps: [] },
  { id: 'm6', ready: false, num: 6, title: 'লাল গামছার লোক', steps: [] },
  { id: 'm7', ready: false, num: 7, title: 'চাঁদাবাজ', steps: [] },
  { id: 'm8', ready: false, num: 8, title: 'অফিসের গোপন মিটিং', steps: [] },
  { id: 'm9', ready: false, num: 9, title: 'গুদাম ঘর', steps: [] },
  { id: 'm10', ready: false, num: 10, title: 'শেষ গুলি', steps: [] },
];

// সম্মান (respect) levels: XP needed for each level
export const LEVELS = [0, 50, 120, 220, 350, 520, 750, 1050, 1400, 1800];
