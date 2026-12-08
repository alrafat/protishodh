import { L, ME } from './pair.js';
import { NAMES } from './text.js';

// মিশনের তালিকা। খেলা একটা একটা করে দেয়। (Missions, played in order.)
// step types:
//   script  -> একটা ছোট সিনেমা/ঘটনা চলে (Director.js SCRIPTS[name])
//   talk    -> target এর সাথে কথা বলো (dialog দেখায়)
//   chase   -> কাউকে ধাওয়া করে ধরো (time = সেকেন্ড)
//   buy     -> items: { singara: 5 } কেনো
//   stock   -> count টা জিনিস তাকে সাজাও
//   serve   -> কাউন্টারে বসে count জন কাস্টমারকে ঠিক জিনিস দাও
//   pay     -> target এর কাছে গিয়ে amount টাকা দাও (dialog আগে)
//   event   -> একটা কাজ করো (event = 'wardrobe' | 'slept' | 'shopOpen' ...)
//   money   -> amount টাকা জমাও
//   goto    -> একটা জায়গায় যাও (x, y, r)
//   targets -> count টা বোতল গুলি করে ভাঙো
//   suspects-> ভিড়ের মধ্যে count জন লাল গামছাওয়ালাকে খুঁজে লড়াই করো
//   fight   -> name অনুযায়ী লড়াই (Combat.js)
// {name} = খেলোয়াড়ের নাম। who: ME = খেলোয়াড় নিজে।

const U = { who: NAMES.uncle, face: 'uncle' };
const K = { who: NAMES.karim, face: 'karim' };
const M = { who: ME, face: 'player' };
const B = { who: NAMES.boatman, face: 'boatman' };
const D = { who: NAMES.landlord, face: 'landlord' };
const F = { who: NAMES.dealer, face: 'dealer' };
const RT = { who: NAMES.ratan, face: 'ratan' };
const MC = { who: NAMES.mechanic, face: 'mechanic' };
const MT = { who: NAMES.mitu, face: 'mitu' };
const say = (sp, bn, en) => ({ ...sp, text: L(bn, en) });

export const MISSIONS = [
  {
    id: 'm1', ready: true, num: 1,
    title: L('শহরে নতুন', 'New in Town'),
    brief: L('খালি হাতে শহরে এসেছো। একটা কাজ খুঁজে বের করো।', 'You came to the city with nothing. Find some work.'),
    steps: [
      { type: 'script', name: 'arrival', text: L('শহরে পৌঁছাও', 'Arrive in the city') },
      {
        type: 'talk', target: 'uncle', text: L('চায়ের দোকানে চাচার সাথে কথা বলো', 'Talk to Uncle at the tea stall'),
        dialog: [
          say(U, 'আরে, তোমারে তো আগে দেখি নাই! নতুন আসছো শহরে? নাম কী?', 'Hey, never seen you before! New in town? What\'s your name?'),
          say(M, 'আমি {name}, চাচা। আমার কেউ নেই... একটা কাজ খুঁজতেছি।', 'I\'m {name}, Uncle. I have no one... I\'m looking for work.'),
          say(U, 'বসো বসো {name}, আগে এক কাপ গরম চা খাও। তারপর কথা বলি...', 'Sit down, {name}, have a hot cup of tea first. Then we\'ll talk...'),
        ],
      },
      { type: 'script', name: 'snatch', text: L('কী হচ্ছে?!', 'What\'s happening?!') },
      { type: 'chase', target: 'thief', time: 45, text: L('চোরকে ধরো! (দৌড়াও!)', 'Catch the thief! (Run!)') },
      { type: 'script', name: 'arrest', text: L('পুলিশ আসছে', 'Police are coming') },
      {
        type: 'talk', target: 'uncle', text: L('ক্যাশবাক্সটা চাচাকে ফেরত দাও', 'Give the cashbox back to Uncle'),
        dialog: [
          say(U, 'আল্লাহ বাঁচাইছে! তুমি না থাকলে আমার সারা মাসের কামাই শেষ হইত।', 'Thank God! Without you I\'d have lost a whole month\'s earnings.'),
          say(M, 'ও কিছু না চাচা।', 'It was nothing, Uncle.'),
          say(U, 'এই নাও ২০০ টাকা, আর পাশের খালি দোকানটা আজ থেকে তোমার। ভাড়া লাগবে না।', 'Here\'s 200 Tk, and the empty shop next door is yours from today. No rent.'),
          say(U, 'সিঙ্গারা-সমুচা-কফির দোকান দাও! করিমের আড়ত থেকে বানানো নাস্তা কিনে আনো, তাকে সাজাও, বেচো।', 'Open a snack shop! Buy ready snacks from Karim\'s aratt, fill the shelf, and sell.'),
        ],
      },
    ],
    reward: { money: 200, xp: 40 },
  },
  {
    id: 'm2', ready: true, num: 2,
    title: L('প্রথম দোকান', 'First Shop'),
    brief: L('নিজের নাস্তার দোকান চালু করো। কিন্তু সাবধান — কেউ চোখ রাখছে...', 'Start your own snack shop. But careful — someone is watching...'),
    steps: [
      {
        type: 'talk', target: 'wholesaler', text: L('করিমের আড়তে যাও', 'Go to Karim\'s aratt'),
        dialog: [
          say(K, 'আসো আসো! করিমের আড়তে সব পাওয়া যায় পাইকারি দামে!', 'Come in! Karim\'s aratt has everything at wholesale prices!'),
          say(M, 'আমি পাশের দোকানটা নিছি। সিঙ্গারা, সমুচা আর কফি লাগবে।', 'I took the shop next to Uncle\'s. I need singara, samosa and coffee.'),
          say(K, 'চাচার লোক? তাইলে তো আপনজন! আমার কারিগর গরম গরম বানায়। বেশি করে নাও, "সব ভরে দাও" চাপলে সব তাক ভরে যাবে!', 'Uncle\'s friend? Then you\'re family! My cooks make them fresh. Buy plenty — "Fill all" fills every shelf!'),
        ],
      },
      { type: 'buy', target: 'wholesaler', items: { singara: 5, samosa: 5, coffee: 3 }, text: L('কেনো', 'Buy') },
      { type: 'stock', target: 'myshop', count: 13, text: L('দোকানে গিয়ে সব তাকে তোলো', 'Go to your shop and put it all on the shelf') },
      { type: 'serve', target: 'myshop', count: 5, text: L('কাউন্টারে বসো, কাস্টমারকে ঠিক নাস্তা দাও', 'Sit at the counter, give customers the right snack') },
      { type: 'script', name: 'extortion', text: L('কে আসলো?', 'Who\'s that?') },
      {
        type: 'talk', target: 'uncle', text: L('চাচাকে জিজ্ঞেস করো লোকটা কে', 'Ask Uncle who that man was'),
        dialog: [
          say(U, '(ফিসফিস করে) ওর গলার লাল গামছাটা খেয়াল করছো?', '(whispering) Did you notice the red scarf round his neck?'),
          say(U, 'ওইটা "কালো ছায়া"র চিহ্ন। ওরা সাধারণ মানুষের মতো ঘোরে, কেউ বুঝে না।', 'That\'s the sign of "Black Shadow". They walk around like ordinary people.'),
          say(M, '...কালো ছায়া। যারা আমার বাবা-মাকে...', '...Black Shadow. The ones who took my parents...'),
          say(M, 'চাচা, আজ থেকে আমি লাল গামছা খুঁজব। একজন একজন করে।', 'Uncle, from today I\'ll hunt the red scarves. One by one.'),
        ],
      },
    ],
    reward: { money: 50, xp: 60 },
  },
  {
    id: 'm3', ready: true, num: 3,
    title: L('নিজের ঠিকানা', 'A Place of My Own'),
    brief: L('দোকান চলছে। এবার মাথা গোঁজার একটা ঘর চাই, আর টাকা জমাতে হবে।', 'The shop is running. Now you need a home — and savings.'),
    steps: [
      {
        type: 'talk', target: 'uncle', text: L('চাচার সাথে কথা বলো', 'Talk to Uncle'),
        dialog: [
          say(U, '{name}, রাতে কই ঘুমাও? দোকানের বেঞ্চে? এভাবে হয় না বাবা।', '{name}, where do you sleep? On the shop bench? That won\'t do.'),
          say(U, 'গ্রামের দিকে (উপরে বাম দিকে) আমার পরিচিত বাড়িওয়ালা আছে। ১০০ টাকায় একটা ঘর ভাড়া দেয়।', 'Up in the village (top left) there\'s a landlord I know. He rents a room for 100 Tk.'),
          say(M, 'ঠিক আছে চাচা, এখনই যাচ্ছি।', 'Okay Uncle, I\'ll go right now.'),
        ],
      },
      {
        type: 'pay', target: 'landlord', amount: 100, text: L('বাড়িওয়ালাকে ১০০ টাকা দিয়ে ঘর ভাড়া নাও', 'Pay the landlord 100 Tk to rent a room'),
        dialog: [
          say(D, 'চাচা পাঠাইছে? ভালো ছেলে মনে হয়। ঘর ছোট, কিন্তু পরিষ্কার। ভাড়া ১০০ টাকা।', 'Uncle sent you? Looks like a good kid. The room is small but clean. 100 Tk.'),
          say(M, 'এই নেন।', 'Here you go.'),
          say(D, 'এই নাও চাবি। ভিতরে খাট আর আলমারি আছে। রাতে দরজা লাগায়ে ঘুমাইও।', 'Here\'s the key. There\'s a bed and a wardrobe inside. Lock the door at night.'),
        ],
        poor: say(D, 'ভাড়া ১০০ টাকা বাবা। দোকান চালায়ে টাকা নিয়ে আসো।', 'Rent is 100 Tk, son. Run your shop and come back with the money.'),
      },
      { type: 'event', event: 'wardrobe', target: 'home', text: L('ঘরে ঢুকে আলমারি থেকে জামা বদলাও', 'Go home and change clothes at the wardrobe') },
      { type: 'event', event: 'slept', target: 'home', text: L('খাটে ঘুমাও', 'Sleep in the bed') },
      { type: 'event', event: 'shopOpen', target: 'myshop', text: L('সকালে দোকান খোলো', 'Open your shop in the morning') },
      { type: 'money', amount: 1500, target: 'myshop', text: L('দোকান চালিয়ে টাকা জমাও', 'Run the shop and save money') },
    ],
    reward: { money: 100, xp: 80 },
  },
  {
    id: 'm4', ready: true, num: 4,
    title: L('কুয়ার রহস্য', 'Secret of the Well'),
    brief: L('শহরে গুজব: নদীর ঘাটের মাঝি অনেক কিছু জানে...', 'Rumour has it the boatman at the river ghat knows a lot...'),
    steps: [
      {
        type: 'talk', target: 'boatman', text: L('নদীর ঘাটে মাঝির সাথে কথা বলো', 'Talk to the boatman at the river ghat'),
        dialog: [
          say(B, 'কী গো? এত রাগী চোখে কী খুঁজো?', 'What is it? What are you looking for with those angry eyes?'),
          say(M, 'লাল গামছার লোকগুলারে চিনেন? ওদের সাথে লড়তে হলে... কিছু একটা লাগবে।', 'Do you know the red-scarf men? To fight them... I need something.'),
          say(B, '(চারপাশ দেখে) নদীর ওপারে, বাঁশঝাড়ের পাশে পুরানো কুয়া আছে। সেখানে এক "ফকির" বসে থাকে।', '(looks around) Across the river, by the bamboo, there\'s an old well. A "beggar" sits there.'),
          say(B, 'ও আসলে ফকির না। গিয়ে বলবা "লাল চাঁদ"। কিন্তু টাকা নিয়ে যাইও — ১,৫০০ টাকা।', 'He\'s no beggar. Tell him "red moon". But bring money — 1,500 Tk.'),
        ],
      },
      { type: 'goto', x: 4180, y: 2850, r: 220, target: 'well', text: L('ব্রিজ পার হয়ে পুরানো কুয়ার কাছে যাও', 'Cross the bridge and go to the old well') },
      {
        type: 'pay', target: 'dealer', amount: 1500, gun: 'pistol', text: L('ফকিরকে পাসওয়ার্ড বলো, ১,৫০০ টাকা দাও', 'Tell the beggar the password, pay 1,500 Tk'),
        dialog: [
          say(F, 'আল্লাহর নামে কিছু দেন বাবা...', 'Spare something, for God\'s sake...'),
          say(M, '(আস্তে) লাল চাঁদ।', '(quietly) Red moon.'),
          say(F, '...(গলা বদলে) কে পাঠাইছে? মাঝি? হুম। টাকা আনছো?', '...(voice changes) Who sent you? The boatman? Hmm. Got the money?'),
          say(F, 'এই নাও, পুরানো পিস্তল। শুধু শত্রুর জন্য। আর কাউকে বলবা না যে আমারে চিনো।', 'Here, an old pistol. Only for enemies. And never tell anyone you know me.'),
        ],
        poor: say(F, '(ফিসফিস) টাকা ছাড়া কথা নাই। ১,৫০০ নিয়া আসো।', '(whisper) No money, no talk. Bring 1,500.'),
      },
      { type: 'targets', count: 6, target: 'bottles', text: L('দেয়ালের বোতলগুলো ভাঙো', 'Shoot the bottles on the wall') },
    ],
    reward: { money: 0, xp: 100 },
  },
  {
    id: 'm5', ready: true, num: 5,
    title: L('লাল গামছার দল', 'The Red Scarf Gang'),
    brief: L('কালো ছায়ার লোকেরা বাজারে চাঁদা তুলছে। এবার রুখে দাঁড়াও!', 'Black Shadow\'s men are extorting the bazar. Time to stand up!'),
    steps: [
      { type: 'script', name: 'bazarTrouble', text: L('বাজারে কিছু একটা হচ্ছে...', 'Something is happening at the bazar...') },
      { type: 'suspects', count: 3, target: 'bazar', text: L('বাজারের ভিড়ে লাল গামছা পরা লোকদের খুঁজে ধরো', 'Find the red-scarf men in the bazar crowd') },
      { type: 'goto', x: 3420, y: 1730, r: 160, target: 'godown', text: L('গুদাম এলাকার গেটে যাও', 'Go to the godown compound gate') },
      { type: 'fight', name: 'godown', target: 'godown', text: L('গুদামে কালুর দলকে হারাও', 'Defeat Kalu\'s gang at the godown') },
      { type: 'script', name: 'kaluDown', text: L('কালু ধরা পড়েছে', 'Kalu is caught') },
    ],
    reward: { money: 1000, xp: 150 },
  },
  {
    id: 'm6', ready: true, num: 6,
    title: L('অফিসের গোপন মিটিং', 'The Secret Office Meeting'),
    recap: L('আগে যা ঘটেছে: কালু ধরা পড়েছে। তার পকেটে ছিল একটা চিরকুট — "রাত ১০টা, আলো গ্রুপ অফিসের পেছনে। জামাল ভাই আসবে।"', 'Previously: Kalu was arrested. In his pocket was a note — "10 pm, behind the Alo Group office. Jamal bhai is coming."'),
    brief: L('রাতে অফিসের পেছনের পার্কে লুকিয়ে ঢুকে গ্যাংয়ের মিটিং শুনে ফেলো। পাহারাদাররা যেন দেখে না ফেলে!', 'Sneak into the park behind the office at night and overhear the gang\'s meeting. Don\'t let the guards see you!'),
    steps: [
      { type: 'script', name: 'officeNight', text: L('রাতে আলো গ্রুপ অফিসের পেছনে যাও', 'Go behind the Alo Group office at night') },
      { type: 'sneak', target: 'park', text: L('পাহারাদারদের চোখ এড়িয়ে পার্কের শেষ মাথায় পৌঁছাও', 'Slip past the guards to the far end of the park') },
      { type: 'script', name: 'meeting', text: L('মিটিং শোনো...', 'Listen to the meeting...') },
    ],
    reward: { money: 600, xp: 160 },
  },
  {
    id: 'm7', ready: true, num: 7,
    title: L('বাজার বাঁচাও', 'Save the Bazar'),
    recap: L('আগে যা ঘটেছে: মিটিংয়ে শুনেছো — লম্বু জামালের লোকেরা আজ বাজারে হামলা করবে। আর একজন "বড় সাহেব" আছে, যাকে কেউ দেখেনি।', 'Previously: At the meeting you heard Tall Jamal\'s men will attack the bazar today. And there is a "Big Boss" nobody has ever seen.'),
    brief: L('জামালের লোকেরা বাজারের দোকান ভাঙতে আসছে। দোকানিদের বাঁচাও — কেউ যেন মার খেয়ে পড়ে না যায়!', 'Jamal\'s men are coming to smash the bazar stalls. Protect the shopkeepers — don\'t let anyone get knocked down!'),
    steps: [
      { type: 'defend', name: 'bazar', target: 'bazar', r: 520, text: L('বাজারে যাও — দোকানিদের বাঁচাও!', 'Go to the bazar — protect the shopkeepers!') },
      { type: 'script', name: 'bazarThanks', text: L('দোকানিরা কিছু বলতে চায়', 'The shopkeepers want to say something') },
    ],
    reward: { money: 800, xp: 180 },
  },
  {
    id: 'm8', ready: true, num: 8,
    title: L('ঘড়ির টাওয়ারের ধাঁধা', 'The Clock Tower Riddle'),
    recap: L('আগে যা ঘটেছে: বাজার বেঁচে গেছে। দোকানিরা বলেছে, বাবার পুরানো বন্ধু রতন চাচা ঘড়ির টাওয়ারে থাকেন।', 'Previously: The bazar is safe. The shopkeepers told you about Uncle Ratan, Father\'s old friend at the clock tower.'),
    brief: L('রতন চাচা কী জানেন? ঘড়ির টাওয়ারে গিয়ে খুঁজে বের করো।', 'What does Uncle Ratan know? Find him at the clock tower.'),
    steps: [
      {
        type: 'talk', target: 'ratan', text: L('ঘড়ির টাওয়ারে রতন চাচার সাথে কথা বলো', 'Talk to Uncle Ratan at the clock tower'),
        dialog: [
          say(RT, 'কে? ...তুমি! তোমার চোখ দুইটা একদম তোমার বাবার মতো।', 'Who...? You! You have your father\'s eyes.'),
          say(M, 'আপনি আমার বাবাকে চিনতেন?', 'You knew my father?'),
          say(RT, 'আমরা ছোটবেলার বন্ধু। মরার কয়দিন আগে সে আমার কাছে একটা জিনিস রেখে গেছিল — একটা তালাবন্ধ বাক্স।', 'We were childhood friends. A few days before he died, he left something with me — a locked box.'),
          say(RT, 'তালার নম্বর আমি জানি না। সে শুধু তিনটা ধাঁধা দিয়ে গেছিল, ঘড়ির তিন কাঁটা নিয়ে।', 'I don\'t know the lock\'s number. He only left three riddles, about the clock\'s three hands.'),
          say(RT, 'ঘণ্টার কাঁটা: "যেখানে লোহার সাপ থামে, আর বাঁশি বাজে।" খুঁজে দেখো তো বাবা।', 'The hour hand: "Where the iron snake stops and the whistle blows." Go and look, son.'),
        ],
      },
      { type: 'clue', count: 3, target: 'clue', text: L('ধাঁধার জায়গাগুলোতে চিরকুট খোঁজো', 'Find the notes where the riddles point') },
      {
        type: 'pay', target: 'ratan', amount: 2500, gun: 'revolver', text: L('রতন চাচাকে ৩-৭-৯ বলো (বাক্সের তালা সারাতে ২,৫০০ টাকা)', 'Tell Uncle Ratan 3-7-9 (2,500 Tk to fix the old lock)'),
        dialog: [
          say(M, 'চাচা, নম্বর পেয়েছি — ৩-৭-৯!', 'Uncle, I got the number — 3-7-9!'),
          say(RT, '(তালা ঘুরিয়ে) ক্লিক! ...কিন্তু মরচে ধরা কব্জা ভেঙে গেছে, মিস্ত্রি দিয়ে খোলাতে টাকা লাগল।', '(turns the dial) Click! ...but the rusty hinge broke, the locksmith charged me to open it.'),
          say(RT, 'ভিতরে তোমার বাবার রিভলভার। ৬ গুলি, পিস্তলের দ্বিগুণ জোর। আর একটা চিঠি: "আমার ছেলে যদি কোনোদিন আসে..."', 'Inside: your father\'s revolver. 6 rounds, twice the pistol\'s punch. And a letter: "If my son ever comes..."'),
          say(RT, 'চলো, টাওয়ারের পেছনে টিনের কৌটা সাজাই। চলন্ত নিশানায় হাত পাকাও।', 'Come, let\'s set up tin cans behind the tower. Practise on moving targets.'),
        ],
        poor: say(RT, 'তালা খোলাতে ২,৫০০ টাকা লাগবে বাবা। দোকান চালিয়ে জমাও, তারপর আসো।', 'Opening the lock costs 2,500 Tk, son. Run your shop, save up, then come back.'),
      },
      { type: 'targets', count: 6, target: 'cans', text: L('টাওয়ারের পেছনে চলন্ত কৌটাগুলো গুলি করো', 'Shoot the moving cans behind the tower') },
    ],
    reward: { money: 500, xp: 200 },
  },
  {
    id: 'm9', ready: true, num: 9,
    title: L('ট্রাক ধাওয়া', 'The Truck Chase'),
    recap: L('আগে যা ঘটেছে: বাবার রিভলভার এখন তোমার হাতে। বাবার চিঠিতে লেখা ছিল — "ইটভাটার ট্রাকে ইট যায় না।"', 'Previously: Father\'s revolver is in your hand. His letter said — "The kiln trucks don\'t carry bricks."'),
    brief: L('জামালের লোকেরা করিম ভাইকে তুলে নিয়ে গেছে! ট্রাকের পিছু নিয়ে তাকে খুঁজে বের করো।', 'Jamal\'s men have taken Karim! Follow the truck and find him.'),
    steps: [
      { type: 'script', name: 'karimTaken', text: L('আড়তে কী হয়েছে?', 'What happened at the aratt?') },
      {
        type: 'talk', target: 'garage', text: L('গ্যারেজে হাসান মিস্ত্রির কাছে যাও', 'Go to Hasan the mechanic at the garage'),
        dialog: [
          say(MC, 'কী হইছে? এত হাঁপাইতেছ কেন?', 'What\'s wrong? Why are you so out of breath?'),
          say(M, 'করিম ভাইকে গ্যাংয়ের লোকেরা ধরে নিয়ে গেছে। ট্রাকের পিছু নিতে একটা গাড়ি লাগবে!', 'The gang took Karim bhai. I need a car to follow their truck!'),
          say(MC, 'করিম আমার পুরানো দোস্ত। আমার জিপটা নাও — তেল ভরা আছে। কিন্তু ট্রাকের বেশি কাছে যাইও না, টের পাইলে করিমের বিপদ।', 'Karim is my old friend. Take my jeep — the tank is full. But don\'t get too close to the truck; if they notice, Karim is in danger.'),
        ],
      },
      { type: 'script', name: 'lendJeep', text: L('জিপ নাও', 'Take the jeep') },
      { type: 'goto', x: 8500, y: 3960, r: 420, target: 'truckyard', text: L('জিপ চালিয়ে ট্রাক ইয়ার্ডে যাও', 'Drive the jeep to the truck yard') },
      { type: 'tail', target: 'truck', text: L('ট্রাকের পিছু নাও — বেশি কাছে না, বেশি দূরে না!', 'Tail the truck — not too close, not too far!') },
      { type: 'battle', name: 'docks', target: 'docks', text: L('ডকে গ্যাংকে হারিয়ে করিম ভাইকে বাঁচাও', 'Beat the gang at the docks and save Karim') },
      { type: 'script', name: 'karimFree', text: L('করিম ভাই মুক্ত!', 'Karim is free!') },
    ],
    reward: { money: 1500, xp: 250 },
  },
  {
    id: 'm10', ready: true, num: 10,
    title: L('ইটভাটার যুদ্ধ', 'Battle at the Brick Kiln'),
    recap: L('আগে যা ঘটেছে: করিম ভাই মুক্ত। ট্রাকে ছিল অস্ত্রের বাক্স — সব আসে জামালের ইটভাটা থেকে। জামালের লোকদের হাতে ঢাল আছে।', 'Previously: Karim is free. The truck carried boxes of guns — all from Jamal\'s brick kiln. Jamal\'s men carry shields.'),
    brief: L('পিস্তলে হবে না। বাবার ডায়েরির ৮ নম্বর পাতায় দাদার দোনলা বন্দুকের কথা আছে... জেলেপাড়ায়।', 'A pistol won\'t do. Page 8 of Father\'s diary mentions Grandpa\'s double-barrel gun... in the fishermen\'s village.'),
    steps: [
      { type: 'search', need: 'd8', target: 'boat', text: L('ডায়েরির ৮ নম্বর পাতা খোঁজো, তারপর জেলেপাড়ার ভাঙা নৌকার নিচে দেখো', 'Find diary page 8, then look under the broken boat in the fishermen\'s village') },
      {
        type: 'pay', target: 'garage', amount: 4500, gun: 'double', text: L('গ্যারেজে দোনলা বন্দুক সারাও (৪,৫০০ টাকা)', 'Get the double-barrel repaired at the garage (4,500 Tk)'),
        dialog: [
          say(MC, 'বাপরে! এ তো পুরানো আমলের দোনলা! মরচে ধরা, কিন্তু নল এখনো ঠিক আছে।', 'Wow! An old-school double-barrel! Rusty, but the barrels are still good.'),
          say(MC, '(ঠুক ঠাক ঠুক...) নাও, নতুনের মতো। ২ গুলি, কিন্তু কাছ থেকে একবারে ৫টা ছররা। ঢাল-টাল সব ভেঙে যাবে।', '(clink clank...) There, like new. 2 shells, but 5 pellets at once up close. It\'ll break any shield.'),
          say(M, 'ধন্যবাদ চাচা। এবার ইটভাটা।', 'Thank you. Now — the kiln.'),
        ],
        poor: say(MC, 'এইটা সারাতে পার্টস লাগবে — ৪,৫০০ টাকা। জমাইয়া নিয়া আসো।', 'Fixing this needs parts — 4,500 Tk. Save up and bring it.'),
      },
      { type: 'battle', name: 'kiln', target: 'kiln', r: 460, text: L('জামালের ইটভাটায় হামলা করো! (কাঠের বাক্সের আড়ালে থাকো)', 'Storm Jamal\'s brick kiln! (Stay behind the crates)') },
      { type: 'script', name: 'cliffhanger', text: L('জামাল পড়ে গেছে...', 'Jamal is down...') },
    ],
    reward: { money: 3000, xp: 320 },
  },
  {
    id: 'm11', ready: true, num: 11,
    title: L('চায়ের ছদ্মবেশ', 'The Tea Disguise'),
    recap: L('আগে যা ঘটেছে: জামাল ধরা পড়েছে। ছবির পেছনে লেখা — "সে শহরের সবচেয়ে বড় অফিসে বসে…" — মানে নতুন শহরের কাঁচের নিউ এরা টাওয়ার।', 'Previously: Jamal is caught. The photo said — "He sits in the biggest office in the city…" — the glass New Era Tower in the New Town.'),
    brief: L('চা-ওয়ালা সেজে নিউ এরা টাওয়ারে ঢোকো। কান খোলা রাখো — বড় সাহেবের নামটা জানতে হবে।', 'Go into New Era Tower dressed as a tea boy. Keep your ears open — you need the Big Boss\'s name.'),
    steps: [
      {
        type: 'talk', target: 'uncle', text: L('চাচার সাথে কথা বলো', 'Talk to Uncle'),
        dialog: [
          say(U, '{name}, শুনলাম তুমি জামালরে ধরাইছো! আল্লাহ তোমারে হেফাজত করুক।', '{name}, I heard you got Jamal caught! May God protect you.'),
          say(M, 'চাচা, নিউ এরা টাওয়ারে ঢুকতে হবে। কিন্তু ওখানে পাহারা অনেক...', 'Uncle, I need to get into New Era Tower. But it\'s heavily guarded...'),
          say(U, 'হা হা! চা-ওয়ালারে কেউ সন্দেহ করে না, বাবা। টাওয়ারের লোকেরা রোজ আমার চা নেয়। আজকের অর্ডার তুমি নিয়া যাও।', 'Ha ha! Nobody suspects the tea boy, son. The tower people take my tea every day. Take today\'s order.'),
          say(U, 'কিন্তু জলদি — চা ঠান্ডা হলে কেউ নেয় না!', 'But hurry — nobody takes cold tea!'),
        ],
      },
      { type: 'goto', x: 5600, y: 920, r: 240, target: 'tower', text: L('চায়ের ফ্লাস্ক নিয়ে নিউ এরা টাওয়ারে যাও', 'Take the tea flask to New Era Tower') },
      { type: 'deliver', name: 'tower', count: 3, time: 75, text: L('তিনজনকে গরম চা দাও, আর কান খোলা রাখো', 'Give hot tea to three people — and listen') },
      { type: 'script', name: 'blackCar', text: L('কালো গাড়িটা...', 'The black car...') },
    ],
    reward: { money: 900, xp: 220 },
  },
  {
    id: 'm12', ready: true, num: 12,
    title: L('সাংবাদিক আপা', 'The Journalist'),
    recap: L('আগে যা ঘটেছে: বড় সাহেবের নাম চৌধুরী — নিউ এরা টাওয়ারের মালিক। তার কব্জিতে কালো ছায়ার উল্কি।', 'Previously: The Big Boss is Chowdhury — owner of New Era Tower. He has the black-shadow tattoo on his wrist.'),
    brief: L('একা লড়ে চৌধুরীকে হারানো যাবে না। সাংবাদিক মিতু আপা সবাইকে সত্যটা জানাতে পারেন — কিন্তু তাঁর প্রমাণ লাগবে।', 'You can\'t beat Chowdhury alone. Journalist Mitu apa can tell everyone the truth — but she needs proof.'),
    steps: [
      {
        type: 'talk', target: 'mitu', text: L('হোটেলের সামনে সাংবাদিক মিতু আপার সাথে দেখা করো', 'Meet journalist Mitu apa outside the hotel'),
        dialog: [
          say(MT, 'তুমি সেই ছেলে, যে জামালকে ধরিয়েছে? বসো। আমি অনেক বছর ধরে চৌধুরীর পেছনে লেগে আছি।', 'You\'re the boy who got Jamal caught? Sit. I\'ve been after Chowdhury for years.'),
          say(M, 'চৌধুরীই বড় সাহেব। আমি নিজের চোখে উল্কিটা দেখেছি!', 'Chowdhury is the Big Boss. I saw the tattoo with my own eyes!'),
          say(MT, 'আমি তোমাকে বিশ্বাস করি। কিন্তু পত্রিকায় ছাপতে প্রমাণ লাগবে। শুনেছি ডকের গুদামে ওর অস্ত্রের বাক্স রাখা।', 'I believe you. But to print it, I need proof. I hear his gun crates are in the dock warehouses.'),
          say(MT, 'এই ক্যামেরাটা নাও। রাতে গিয়ে তিনটা বাক্সের ছবি তুলে আনো। ধরা খেও না!', 'Take this camera. Go at night and photograph three crates. Don\'t get caught!'),
        ],
      },
      { type: 'script', name: 'docksNight', text: L('রাতে ডকে যাও', 'Go to the docks at night') },
      { type: 'sneak', name: 'docks', count: 3, target: 'docks', text: L('পাহারাদারদের এড়িয়ে তিনটা বাক্সের ছবি তোলো, তারপর ডকের শেষ মাথা দিয়ে বেরোও', 'Photograph three crates without being seen, then slip out at the far end') },
      {
        type: 'talk', target: 'mitu', text: L('ছবিগুলো মিতু আপাকে দাও', 'Give the photos to Mitu apa'),
        dialog: [
          say(MT, '(ছবি দেখে) কালো ছায়ার ছাপ... অস্ত্রের বাক্স! দারুণ কাজ, {name}!', '(looking) The black-shadow stamp... gun crates! Brilliant, {name}!'),
          say(MT, 'কিন্তু চৌধুরী বলবে, "ওগুলো আমার না।" আমাদের লাগবে একজন সাক্ষী, আর টাকার হিসাব।', 'But Chowdhury will say, "Those aren\'t mine." We need a witness, and the money trail.'),
          say(M, 'সাক্ষী — কালু! সে থানায় আটকা। ওর সাথে কথা বলব।', 'A witness — Kalu! He\'s locked up at the police station. I\'ll talk to him.'),
        ],
      },
    ],
    reward: { money: 1000, xp: 230 },
  },
  {
    id: 'm13', ready: true, num: 13,
    title: L('থানায় হামলা', 'Attack on the Station'),
    recap: L('আগে যা ঘটেছে: ডকের বাক্সের ছবি মিতু আপার হাতে। এখন একজন সাক্ষী লাগবে — থানায় আটক কালু।', 'Previously: Mitu apa has the crate photos. Now a witness is needed — Kalu, held at the police station.'),
    brief: L('কালু সাক্ষী দিতে রাজি। চৌধুরী তাকে চুপ করাতে লোক পাঠিয়েছে। থানা বাঁচাও!', 'Kalu agreed to testify. Chowdhury has sent men to silence him. Defend the station!'),
    steps: [
      { type: 'script', name: 'thanaCall', text: L('থানায় যাও', 'Go to the police station') },
      { type: 'defend', name: 'thana', target: 'thana', r: 480, text: L('কালু আর ওসি সাহেবকে বাঁচাও!', 'Protect Kalu and the police chief!') },
      { type: 'script', name: 'kaluTalks', text: L('কালু কিছু বলতে চায়', 'Kalu wants to talk') },
    ],
    reward: { money: 1200, xp: 250 },
  },
  {
    id: 'm14', ready: true, num: 14,
    title: L('লাল খাতার পেছনে', 'After the Red Ledger'),
    recap: L('আগে যা ঘটেছে: কালু বেঁচে গেছে। সে বলেছে, চৌধুরীর সব টাকার হিসাব একটা লাল খাতায় — হিসাবরক্ষক নাদিম শুক্রবারে খাতা নিয়ে যায়।', 'Previously: Kalu survived. He said all of Chowdhury\'s money is in a red ledger — Nadim the accountant carries it on Fridays.'),
    brief: L('আজ শুক্রবার। ব্যাংকের সামনে নাদিমকে ধরো, খাতাটা চাই!', 'Today is Friday. Catch Nadim outside the bank — get that ledger!'),
    steps: [
      { type: 'script', name: 'bankMorning', text: L('ব্যাংকের সামনে', 'Outside the bank') },
      { type: 'pursue', target: 'cng', text: L('জিপ চালিয়ে নাদিমের সিএনজির পাশে গিয়ে থামাও!', 'Drive the jeep right beside Nadim\'s CNG to stop it!') },
      { type: 'script', name: 'ledger', text: L('লাল খাতা', 'The red ledger') },
    ],
    reward: { money: 1500, xp: 270 },
  },
  {
    id: 'm15', ready: true, num: 15,
    title: L('স্টেডিয়ামের সমাবেশ', 'The Stadium Rally'),
    recap: L('আগে যা ঘটেছে: লাল খাতা তোমার হাতে। নাদিম বলেছে — সেই রাতে চৌধুরী নিজে ইটভাটায় গিয়েছিল। আজ তার বড় সমাবেশ।', 'Previously: The red ledger is yours. Nadim said Chowdhury himself went to the kiln that night. Today is his big rally.'),
    brief: L('চৌধুরী মেয়র হতে চায়। মিতু আপা সমাবেশে সবার সামনে সত্যটা বলবেন — তাঁকে পাহারা দাও।', 'Chowdhury wants to be mayor. Mitu apa will tell the truth in front of everyone — keep her safe.'),
    steps: [
      { type: 'goto', x: 4980, y: 5250, r: 300, target: 'stadium', text: L('স্টেডিয়ামে চৌধুরীর সমাবেশে যাও', 'Go to Chowdhury\'s rally at the stadium') },
      { type: 'script', name: 'rally', text: L('সমাবেশ', 'The rally') },
      { type: 'battle', name: 'stadium', target: 'stadium', r: 520, text: L('চৌধুরীর দেহরক্ষীদের হারাও!', 'Beat Chowdhury\'s bodyguards!') },
      { type: 'script', name: 'escape', text: L('চৌধুরী কোথায়?', 'Where is Chowdhury?') },
    ],
    reward: { money: 3500, xp: 350 },
  },
];

// The next build's missions (shown as "coming soon").
export const NEXT_TEASER = L('চলবে... মিশন ১৬ আসছে: মিতু আপাকে বাঁচাও!', 'To be continued... Mission 16 is coming: save Mitu apa!');

// সম্মান (respect) levels: XP needed for each level
export const LEVELS = [0, 50, 120, 220, 350, 520, 750, 1050, 1400, 1800];
