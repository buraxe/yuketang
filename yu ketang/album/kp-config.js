/* 鱼课堂 — card album configuration.
   Every tunable number lives here: rarities, pack odds, prices, pearl rewards
   and the fish-food curve. Change values here, not in the UI code. */
window.KP = window.KP || {};
(function (KP) {
  'use strict';

  KP.STORAGE = { cards: 'yuketang.cards.v1', profile: 'yuketang.profile.v1', version: 1 };

  /* Five rarities, shared names with the fish cards (青铜 → 钻石).
     `weight` is the pack probability (sums to 100); `fuse` is how many copies
     of the same card upgrade it one step (the last rarity has no next step). */
  KP.RARITIES = [
    { id: 'bronze',  zh: '青铜', tr: 'Bronz',  en: 'Bronze',  weight: 45, fuse: 5 },
    { id: 'silver',  zh: '白银', tr: 'Gümüş',  en: 'Silver',  weight: 27, fuse: 5 },
    { id: 'gold',    zh: '黄金', tr: 'Altın',  en: 'Gold',    weight: 15, fuse: 5 },
    { id: 'jade',    zh: '翡翠', tr: 'Yeşim',  en: 'Jade',    weight: 9,  fuse: 5 },
    { id: 'diamond', zh: '钻石', tr: 'Elmas',  en: 'Diamond', weight: 4,  fuse: 0 },
  ];

  KP.CONFIG = {
    pageSize: 60,

    /* Pearls are the only currency. Lessons pay pearls; pearls buy packs and
       fish food. Nothing hands out packs directly. */
    pearls: {
      lesson: 20,        // finishing a themed lesson
      grammar: 5,        // one grammar point reviewed
      word: 2,           // one word learned / answered correctly for the first time
      dailyGoal: 30,     // hitting the daily review goal
    },

    pack: {
      size: 5,
      price: 100,        // pearls
      guarantee: 'silver', // at least one card of this rarity or better
      /* Weighted to the current study level; the picker reads KP.byLevel. */
    },

    /* Fish food raises a fish's level. A duplicate fish of the same rarity is
       worth less each time (diminishing returns), and one food is worth less
       than one duplicate, so duplicates stay the main way to level a fish. */
    food: {
      price: 60,         // pearls per food
      base: 8,           // progress one food gives
      duplicateScale: [1, 0.8, 0.6, 0.5], // 1st, 2nd, 3rd, 4th+ duplicate
      levels: [0, 40, 100, 180, 280, 400], // cumulative progress per level
    },

    cards: {
      holoMax: 10,       // diamond: every extra copy raises the holo tier
    },

    /* The mastery track is independent of rarity: every HSK word has a level
       0–5 and a due date. A correct review raises the level and pushes the card
       out; a wrong one drops a level and brings it back next session. */
    review: {
      maxLevel: 5,
      session: 10,       // words per review session
      intervals: [0, 1, 3, 7, 16, 35], // days until due after a correct answer at levels 0–5
    },

    fish: {
      duplicateBase: 20, // first duplicate fish; food is deliberately less
    },
  };

  KP.rarity = function (id) {
    for (var i = 0; i < KP.RARITIES.length; i++) if (KP.RARITIES[i].id === id) return KP.RARITIES[i];
    return null;
  };
})(window.KP);
