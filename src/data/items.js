// দোকানের জিনিস। buy = পাইকারি দোকানে কেনার দাম, sell = কাস্টমার যে দামে কেনে।
// লাভ = sell - buy. দাম বদলাতে শুধু এখানে বদলাও।
export const ITEMS = {
  soap:    { name: 'সাবান',    buy: 20, sell: 30, color: 0x9be7ff },
  shampoo: { name: 'শ্যাম্পু', buy: 30, sell: 45, color: 0xff9ecf },
  biscuit: { name: 'বিস্কুট',  buy: 15, sell: 25, color: 0xe0b070 }, // মিশন ২ শেষে খোলে
};

export const START_UNLOCKED = ['soap', 'shampoo'];
export const START_SHELF_CAP = 4;
