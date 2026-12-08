# প্রতিশোধ — Game Design (working title)

Designed by my little brother (told in Bangla via Wispr Flow), built with Claude.
Update this file whenever he adds new ideas.

## গল্প / Story
রাজু (নাম বদলানো যাবে) ছোট্ট গ্রামে বাবা-মায়ের সাথে থাকত। "কালো ছায়া" নামের শয়তান দল তার বাবা-মাকে মেরে ফেলে।
রাজু খালি হাতে শহরে আসে। আস্তে আস্তে টাকা কামায়, বন্দুক খুঁজে পায়, শহরের সবচেয়ে বড় বস হয়,
আর শেষে স্নাইপার দিয়ে কালো ছায়ার আসল খুনিকে ধরে।

Raju arrives in town with nothing. His parents were killed by the "Black Shadow" gang. He grows from a tiny
shop to the top boss, finds hidden guns, and at the end takes down the real killer with a sniper.

## খেলার নিয়ম / Rules
- **টাকা:** নাস্তার দোকান (সিঙ্গারা, সমুচা, কফি… পরে পুরি, ঝালমুড়ি, ফুচকা, কোল্ড কফি, মোগলাই) → আড়ত থেকে একসাথে কেনো ("সব ভরে দাও") → তাকে তোলো → কাউন্টারে বসে বেচো → তাক বড় করো। দোকান খোলা/বন্ধ করা যায়।
- **নিজের নাম ও জামা:** ৩টা প্লেয়ার স্লট; নিজের নাম, জামা-প্যান্ট-চুল বেছে নাও; বাসার আলমারিতে বদলাও, দর্জির দোকানে নতুন জামা।
- **যাতায়াত:** হেঁটে (ক্লিক/ট্যাপ করলেই হাঁটে), বাস (৩টা স্টপ), রিকশা/সিএনজি ভাড়া, নিজের সাইকেল/মোটরসাইকেল (গ্যারেজ)।
- **ভাষা:** বাংলা ⇄ English (সেটিংস থেকে)।
- **বন্দুক:** কোনো বন্দুকের দোকান নেই। ম্যাপে লুকানো। ক্লু পেয়ে খুঁজে বের করতে হয়, তারপর টাকা দিয়ে আনলক।
- **শত্রু:** গ্যাংয়ের লোকেরা সাধারণ মানুষের মতো দেখতে। ১-২টা ইঙ্গিত (লাল গামছা, ট্যাটু, কথা শুনে) দেখে চিনতে হয়।
- **মারামারি:** কার্টুন নকআউট — গুন্ডার মাথায় তারা ঘোরে, পুলিশ ধরে নিয়ে যায়। রক্ত নেই।
- **মিশন:** খেলা একটা একটা মিশন দেয়। প্রথম ৫-৭টা সহজ, পরে কঠিন। শেষটা প্রায় impossible।

## ১০টা বন্দুক (প্রতিটা আগেরটার ~১.৭ গুণ)
| # | বন্দুক | দাম |
|---|--------|-----|
| ১ | পুরানো পিস্তল | ৳১,৫০০ |
| ২ | রিভলভার | ৳২,৫০০ |
| ৩ | দোনলা বন্দুক | ৳৪,৫০০ |
| ৪ | এসএমজি | ৳৭,৫০০ |
| ৫ | পাম্প শটগান | ৳১৩,০০০ |
| ৬ | শিকারি রাইফেল | ৳২২,০০০ |
| ৭ | অ্যাসল্ট রাইফেল | ৳৪০,০০০ |
| ৮ | মেশিন গান | ৳৬৭,০০০ |
| ৯ | মার্কসম্যান রাইফেল | ৳১,১৫,০০০ |
| ১০ | স্নাইপার | ৳২,০০,০০০ + সব ক্লু |

পরে ১৫টা পর্যন্ত বাড়ানো যাবে (`src/data/guns.js`)।

## মিশন
1. **শহরে নতুন** ✅ — বাসে করে শহরে আসা → চাচার সাথে কথা → চোর চাচার ক্যাশবাক্স নিয়ে পালায় → দৌড়ে চোর ধরো → পুলিশ ধরে নেয় → বাক্স ফেরত দাও → নিজের দোকান পাও
2. **প্রথম দোকান** ✅ — আড়ত থেকে সিঙ্গারা/সমুচা/কফি একসাথে কেনো → সব তাকে তোলো → দোকান খোলো → কাউন্টারে বসে ৫ জনকে ঠিক জিনিস দাও (শেষ হলে "নেই") → চাঁদাবাজ আসে → চাচা বলে: লাল গামছা = কালো ছায়ার লোক
3. **নিজের ঠিকানা** ✅ — গ্রামে ঘর ভাড়া নাও → আলমারিতে জামা বদলাও → ঘুমাও → সকালে দোকান খুলে ১,৫০০ টাকা জমাও
4. **কুয়ার রহস্য** ✅ — ঘাটের মাঝি ক্লু দেয় → পুরানো কুয়ায় ছদ্মবেশী বিক্রেতা → ১,৫০০ টাকায় পুরানো পিস্তল → ৬টা বোতলে নিশানা
5. **লাল গামছার দল** ✅ — বাজারে চাঁদাবাজি → ভিড়ের মধ্যে ৩ জন লাল গামছা গুন্ডা খুঁজে লড়াই → গুদাম ঘরে ঢেউয়ে ঢেউয়ে গুন্ডা + বস "কালু" → কালুর কাছে "অফিস"-এর চিরকুট
6. **অফিসের গোপন মিটিং** ✅ — রাতে নতুন শহরের অফিসে টর্চওয়ালা পাহারা এড়িয়ে লুকিয়ে ঢোকো → মিটিং শোনো: "লম্বু জামাল"
7. **বাজার বাঁচাও** ✅ — জামালের লোকেরা ঢেউয়ে ঢেউয়ে বাজারে হামলা করে, দোকানদারদের বাঁচাও
8. **ঘড়ির টাওয়ারের ধাঁধা** ✅ — শহর জুড়ে ক্লু খোঁজো → রিভলভার → চলন্ত টিনে নিশানা
9. **ট্রাক ধাওয়া** ✅ — করিম অপহরণ → জিপে গ্যাংয়ের ট্রাকের পিছু নাও → ঘাটে লড়াই, করিমকে ছাড়াও
10. **ইটভাটার যুদ্ধ** ✅ — দোনলা বন্দুক → ইটভাটায় আড়াল থেকে লড়াই → বস জামাল → পুরানো ছবি (cliffhanger)
11. **চায়ের ছদ্মবেশ** ✅ — নিউ এরা টাওয়ারে সময়ের মধ্যে ৩ জনকে চা দাও → কালো গাড়িতে চৌধুরীকে প্রথম দেখা
12. **সাংবাদিক আপা** ✅ — মিতু আপার সাথে দেখা → রাতে ঘাটে লুকিয়ে ৩টা ছবি তোলো
13. **থানায় হামলা** ✅ — থানা রক্ষা করো (৩ ঢেউ) → কালু মুখ খোলে
14. **লাল খাতার পেছনে** ✅ — জিপ চালিয়ে হিসাবরক্ষক নাদিমের সিএনজি ধাওয়া করে থামাও → লাল খাতা
15. **স্টেডিয়ামের সমাবেশ** ✅ — চৌধুরীর সমাবেশ → দেহরক্ষী আর বস "বাঘা" → চৌধুরী পালায়, মিতু আপাকে তুলে নেয় (চলবে…)
16–20. পরের বিল্ড — মিতু আপাকে বাঁচাও … শেষ মিশন ২০-এ চৌধুরীর পতন (গেমের প্রথম ভার্সনের শেষ)

## ম্যাপ
৯৬০০ × ৬৪০০ শহর: পুরান শহর (দোকান, আড়ত, বাজার, গ্রাম, কুয়া, গুদাম), নতুন শহর (অফিস, নিউ এরা টাওয়ার, ব্যাংক), থানা, রেলস্টেশন, হাইওয়ে + বাস টার্মিনাল, নদী আর ঘাট, ইটভাটা, পার্ক, স্টেডিয়াম। ম্যাপ খোলো M / "ম্যাপ" বোতাম / মিনিম্যাপে ট্যাপ করে; জায়গায় ট্যাপ করে হাঁটো, রিকশা নাও, 🧭 GPS বা 🚖 ট্যাক্সি (আগে গেছ এমন জায়গায়)।

## Build milestones
- [x] **M1** map, walking (keyboard + touch joystick), talking, Bangla text, save, missions 1–2, shop loop
- [x] **Visual + feel overhaul** (v0.2): all art hand-painted in code (chibi people with outlines, 3/4-view
  buildings, rickshaws/CNG/bus, trees, animals), living town (traffic that honks, walkers who chat, vendors calling,
  crows, hens, a dog), day/night with street lamps, cutscenes with letterbox, chase with timer, counter-serving
  mini-game, portrait dialogs, mission cards and reward screens, synth music + sound effects, painted menu + intro
- [x] **v0.3** your own name + clothes (3 slots), Bangla/English, start page + settings, mouse/touch play (click-to-walk,
  pan, zoom), 4800×3000 world with river + full map, snack shop (bulk buy, fill all, stock all, open/close, 2-item orders,
  "নেই", chairs), home (rent, sleep, wardrobe), tailor, pistol fights, missions 1–5, bus / rickshaw / CNG / cycle / motorbike
- [x] **v0.4** HD 2.5D look, 9600×6400 city (districts, highway, station, river, stadium), road graph with lane traffic
  (vehicles scaled to their lanes), drive car / jeep / truck, Google-Maps-style map with GPS + taxi fast travel,
  15 diary pages, sneak / defend / clue / tail / deliver / chase missions, revolver + double-barrel, cover, bosses,
  mission stars + recap cards, missions 6–15
- [ ] **next** missions 16–20 (Chowdhury falls in 20), more guns, sniper scope scene, ending
- [ ] **M5** balancing, Android APK (Capacitor)

## How the code is laid out
- `src/art/` paints every texture at startup (people, buildings, vehicles, props, ground, minimap)
- `src/world/` the living town: `World` (map build), `Actor` (anyone who walks/talks), `Traffic`, `Life` (NPCs/animals),
  `Lighting` (day/night), `Shop` (customers + serving), `Director` (cutscene scripts + the chase)
- `src/world/` also: `Combat` (fights, bullets, waves), `Rides` (bus/rickshaw/bikes), `Nav` (A* paths for click-to-walk)
- `src/scenes/` Boot → Menu → CreatePlayer → Story → Town / Home (+ HUD and UI on top); `?gallery=<key>` shows any painted texture
- Mission steps are data (`src/data/missions.js`): `script`, `talk`, `chase`, `buy`, `stock`, `serve`, `sell`
- Cutscenes live in `SCRIPTS` inside `src/world/Director.js`

## Where to change things
- Text (every string is a Bangla + English pair): `src/data/text.js`, plus the data files below; helpers in `src/i18n.js`
- Missions: `src/data/missions.js`
- Shop items and prices: `src/data/items.js`
- Guns and prices: `src/data/guns.js`
- Map (buildings, places): `src/data/map.js`

## Run it
```
npm install
npm run dev      # then open http://127.0.0.1:5190
```
Add `?touch=1` to the URL to force the phone controls on a PC.
Controls on PC: click anywhere to walk (double-click to run), click people/shops to use them, drag to move the screen,
wheel to zoom. Keys still work: WASD / arrows, Shift run, E/Space use, 1–8 serve, B get on/off a bike, M map, G draw / put away the pistol, J/click fire, R reload,
Esc stand up / pause. Phone: tap to walk, joystick, Use / Run / Fire buttons, pinch to zoom.

Publishing: work on localhost first; push + tag a version (`git push --follow-tags`) only when a build is complete.
GitHub Actions deploys `main` to https://alrafat.github.io/protishodh/.
