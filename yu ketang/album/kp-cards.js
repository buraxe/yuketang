/* 鱼课堂 — card ownership storage.
   One versioned localStorage key, read and written through try/catch, so a
   locked-down browser only loses features, never breaks the page. */
(function (KP) {
  'use strict';

  var KEY = KP.STORAGE.cards;

  function blank() {
    return {
      v: KP.STORAGE.version,
      owned: {},                       // "level-hanzi" -> { rarity, copies, first }
      mastery: {},                     // reserved for the SRS track (phase 3)
      progress: { correct: 0, reviewsToday: 0, day: '' },
      packs: { unopened: 0 },
    };
  }

  function normalize(raw) {
    var state = blank();
    if (!raw || typeof raw !== 'object') return state;
    if (raw.v !== KP.STORAGE.version) return state; // future: migrate here
    if (raw.owned && typeof raw.owned === 'object') state.owned = raw.owned;
    if (raw.mastery && typeof raw.mastery === 'object') state.mastery = raw.mastery;
    if (raw.progress && typeof raw.progress === 'object') state.progress = raw.progress;
    if (raw.packs && typeof raw.packs === 'object') state.packs = raw.packs;
    return state;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      return normalize(raw ? JSON.parse(raw) : null);
    } catch (e) {
      return blank();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function entry(state, wordId) {
    return state.owned[wordId] || null;
  }

  /* One copy of a card. Copies above 1 are kept; the fuse step reads them. */
  function addCopy(state, wordId, rarityId) {
    var prev = state.owned[wordId];
    var rar = KP.rarity(rarityId) || KP.rarity('bronze');
    if (!prev) {
      state.owned[wordId] = { rarity: rar.id, copies: 1, first: Date.now() };
    } else {
      prev.copies = (prev.copies || 1) + 1;
      // never downgrade a card that was already rarer
      var a = KP.rarity(prev.rarity);
      var b = rar;
      if (a && b && b.weight < a.weight) prev.rarity = b.id;
    }
    return state.owned[wordId];
  }

  /* Dev helper for testing before packs exist: KP.grant('1-爱', 'gold'). */
  function grant(wordId, rarityId) {
    var state = load();
    if (!KP.VOCAB.some(function (w) { return w.id === wordId; })) return null;
    var got = addCopy(state, wordId, rarityId);
    save(state);
    return got;
  }

  function summary(state) {
    var s = state || load();
    var owned = 0;
    Object.keys(s.owned).forEach(function (id) {
      if (s.owned[id] && s.owned[id].rarity) owned++;
    });
    return { owned: owned, total: KP.totalWords };
  }

  function levelStats(state) {
    var s = state || load();
    var out = {};
    Object.keys(KP.byLevel).forEach(function (level) {
      var list = KP.byLevel[level];
      var owned = 0;
      list.forEach(function (w) { if (s.owned[w.id] && s.owned[w.id].rarity) owned++; });
      out[level] = { owned: owned, total: list.length };
    });
    return out;
  }

  KP.cards = {
    key: KEY,
    blank: blank,
    load: load,
    save: save,
    entry: entry,
    addCopy: addCopy,
    grant: grant,
    summary: summary,
    levelStats: levelStats,
  };
})(window.KP);
