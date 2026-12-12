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

  function cleanEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var rar = KP.rarity(raw.rarity);
    if (!rar) return null;
    var copies = Math.floor(Number(raw.copies));
    if (!isFinite(copies) || copies < 1) copies = 1;
    var holo = Math.floor(Number(raw.holo));
    if (!isFinite(holo) || holo < 1) holo = 1;
    return {
      rarity: rar.id,
      copies: copies,
      holo: Math.min(holo, KP.CONFIG.cards.holoMax),
      first: Number(raw.first) || Date.now(),
    };
  }

  function cleanMastery(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    var max = (KP.CONFIG.review && KP.CONFIG.review.maxLevel) || 5;
    Object.keys(raw).forEach(function (id) {
      var e = raw[id];
      if (!e || typeof e !== 'object') return;
      var level = Math.floor(Number(e.level));
      if (!isFinite(level) || level < 0) return;
      var seen = Math.max(0, Math.floor(Number(e.seen)) || 0);
      if (level < 1 && !seen) return; // a lapsed word keeps its history
      out[id] = {
        level: Math.min(max, level),
        due: Math.max(0, Number(e.due) || 0),
        seen: seen,
        ok: Math.max(0, Math.floor(Number(e.ok)) || 0),
        lapses: Math.max(0, Math.floor(Number(e.lapses)) || 0),
        last: Math.max(0, Number(e.last) || 0),
      };
    });
    return out;
  }

  function normalize(raw) {
    var state = blank();
    if (!raw || typeof raw !== 'object') return state;
    if (raw.v !== KP.STORAGE.version) return state; // future: migrate here
    if (raw.owned && typeof raw.owned === 'object') {
      var owned = {};
      Object.keys(raw.owned).forEach(function (id) {
        var e = cleanEntry(raw.owned[id]);
        if (e) owned[id] = e;
      });
      state.owned = owned;
    }
    state.mastery = cleanMastery(raw.mastery);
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

  /* Every 5 copies of a card become 1 card of the next rarity. A diamond has
     no next rarity, so extra copies raise its holo tier instead (2 copies →
     +1, capped by cards.holoMax). */
  function fuseEntry(entry) {
    var guard = 0;
    while (guard++ < 20) {
      var rar = KP.rarity(entry.rarity);
      if (!rar || rar.id === 'diamond' || (entry.copies || 0) < 5) break;
      var next = KP.RARITIES[KP.RARITIES.indexOf(rar) + 1];
      if (!next) break;
      entry.copies -= 4;              // five old copies leave one new card
      entry.rarity = next.id;
      entry.holo = 1;
    }
    if (entry.rarity === 'diamond' && entry.copies > 1) {
      entry.holo = Math.min(KP.CONFIG.cards.holoMax, (entry.holo || 1) + entry.copies - 1);
      entry.copies = 1;
    }
    return entry;
  }

  /* One copy of a card, then fuse whatever reached the threshold. */
  function addCopy(state, wordId, rarityId) {
    var prev = state.owned[wordId];
    var rar = KP.rarity(rarityId) || KP.rarity('bronze');
    if (!prev) {
      state.owned[wordId] = fuseEntry({ rarity: rar.id, copies: 1, holo: 1, first: Date.now() });
    } else {
      prev.copies = (prev.copies || 1) + 1;
      if (!prev.holo) prev.holo = 1;
      // never downgrade a card that was already rarer
      var a = KP.rarity(prev.rarity);
      var b = rar;
      if (a && b && b.weight < a.weight) prev.rarity = b.id;
      fuseEntry(prev);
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
    normalize: normalize,
    load: load,
    save: save,
    entry: entry,
    addCopy: addCopy,
    fuseEntry: fuseEntry,
    grant: grant,
    summary: summary,
    levelStats: levelStats,
  };
})(window.KP);
