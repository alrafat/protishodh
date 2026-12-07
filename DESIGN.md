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
- **টাকা:** ছোট দোকান (২টা সাবান, ২টা শ্যাম্পু) → বেচো → লাভ দিয়ে আরো কেনো → দোকান বড় করো। পরে মুরগি/হাঁস ধরে খামার, ডিম বেচা।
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
1. **শহরে নতুন** ✅ — বাসে করে শহরে আসা → চাচার সাথে কথা → চোর চাচার ক্যাশবাক্স নিয়ে পালায় → ৪৫ সেকেন্ডে দৌড়ে চোর ধরো → পুলিশ ধরে নেয় → বাক্স ফেরত দাও → নিজের দোকান পাও
2. **প্রথম দোকান** ✅ — করিমের আড়ত থেকে ২ সাবান + ২ শ্যাম্পু কেনো → তাকে সাজাও → কাউন্টারে বসে ৩ জন কাস্টমারকে ঠিক জিনিস দাও (তাড়াতাড়ি দিলে বকশিশ, কম্বো) → এক অচেনা লোক চাঁদা চায় → চাচা বলে: লাল গামছা = কালো ছায়ার লোক (প্রথম ক্লু)
3. পালানো মুরগি — ৩টা মুরগি ধরো
4. বড় দোকান — ৬টা জিনিস, ১,৫০০ টাকা জমাও
5. কুয়ার রহস্য — পুরানো কুয়ার পাশে পিস্তল (১,৫০০ টাকা)
6. লাল গামছার লোক — প্রথম ছদ্মবেশী গুন্ডা চেনো
7. চাঁদাবাজ — দোকানে চাঁদা চাইতে আসা ৩ গুন্ডাকে নকআউট
8. অফিসের গোপন মিটিং — বসের নাম জানো
9. গুদাম ঘর — গ্যাংয়ের গুদাম খালি করো
10. শেষ গুলি — ছাদ থেকে স্নাইপার (২,০০,০০০ টাকা)

## ম্যাপ
বাস স্ট্যান্ড (শুরু), চায়ের দোকান, তোমার দোকান, পাইকারি দোকান, বাজার, গ্রাম/খামার, বাসা, অফিস, থানা, পুরানো কুয়া।

## Build milestones
- [x] **M1** map, walking (keyboard + touch joystick), talking, Bangla text, save, missions 1–2, shop loop
- [x] **Visual + feel overhaul** (v0.2): all art hand-painted in code (chibi people with outlines, 3/4-view
  buildings, rickshaws/CNG/bus, trees, animals), living town (traffic that honks, walkers who chat, vendors calling,
  crows, hens, a dog), day/night with street lamps, cutscenes with letterbox, chase with timer, counter-serving
  mini-game, portrait dialogs, mission cards and reward screens, synth music + sound effects, painted menu + intro
- [ ] **M2** farm (catch hens, eggs), clue/treasure system, guns 1–3, missions 3–5, shop upgrades
- [ ] **M3** disguised goons, combat (cartoon knockout + police), missions 6–8
- [ ] **M4** guns 4–10, missions 9–10, sniper scope scene, ending
- [ ] **M5** balancing, Android APK (Capacitor)

## How the code is laid out
- `src/art/` paints every texture at startup (people, buildings, vehicles, props, ground, minimap)
- `src/world/` the living town: `World` (map build), `Actor` (anyone who walks/talks), `Traffic`, `Life` (NPCs/animals),
  `Lighting` (day/night), `Shop` (customers + serving), `Director` (cutscene scripts + the chase)
- `src/scenes/` Boot → Menu → Story → Town (+ HUD and UI on top); `?gallery=<key>` shows any painted texture
- Mission steps are data (`src/data/missions.js`): `script`, `talk`, `chase`, `buy`, `stock`, `serve`, `sell`
- Cutscenes live in `SCRIPTS` inside `src/world/Director.js`

## Where to change things
- Bangla text, names: `src/data/bn.js`
- Missions: `src/data/missions.js`
- Shop items and prices: `src/data/items.js`
- Guns and prices: `src/data/guns.js`
- Map (buildings, places): `src/data/map.js`

## Run it
```
npm install
npm run dev      # then open http://127.0.0.1:5190
```
Add `?touch=1` to the URL to force the phone joystick on a PC.
Controls on PC: WASD / arrow keys to walk, Shift to run, E or Space to talk/use, 1–4 to serve at the counter, Esc to stand up.
