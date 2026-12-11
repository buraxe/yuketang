/* 鱼课堂 — card packs.
   Five cards per pack, weighted by the site-wide rarity table and lightly
   biased toward the learner's current HSK level. One card is always silver
   or better. Every copy is immediately added, so a fifth copy fuses. */
(function (KP) {
  'use strict';

  var YU = window.YU || null;

  function studyLevel() {
    try {
      var lv = Number(YU && YU.hskModule && YU.hskModule.P && YU.hskModule.P.level);
      if (lv >= 1 && lv <= 3) return lv;
    } catch (e) { /* storage unavailable */ }
    return 1;
  }

  function levelWeights() {
    var base = studyLevel();
    var out = {}, total = 0;
    [1, 2, 3].forEach(function (level) {
      var distance = Math.abs(level - base);
      var w = distance === 0 ? 60 : distance === 1 ? 25 : 15;
      out[level] = w;
      total += w;
    });
    Object.keys(out).forEach(function (level) { out[level] /= total; });
    return out;
  }

  function pickLevel() {
    var w = levelWeights();
    var x = Math.random();
    for (var i = 1; i <= 3; i++) {
      if (x < w[i]) return i;
      x -= w[i];
    }
    return studyLevel();
  }

  function rollRarity(minIndex) {
    var pool = KP.RARITIES.slice(minIndex || 0);
    var total = 0;
    pool.forEach(function (r) { total += r.weight; });
    var x = Math.random() * total;
    for (var i = 0; i < pool.length; i++) {
      if (x < pool[i].weight) return pool[i];
      x -= pool[i].weight;
    }
    return pool[pool.length - 1];
  }

  function pickWord(level) {
    var list = KP.byLevel[level] || [];
    return list[Math.floor(Math.random() * list.length)];
  }

  function draw() {
    var out = [];
    var size = KP.CONFIG.pack.size;
    for (var i = 0; i < size; i++) {
      out.push({ word: pickWord(pickLevel()), rarity: rollRarity(0) });
    }
    var guarantee = KP.rarity(KP.CONFIG.pack.guarantee) || KP.rarity('silver');
    var minIndex = KP.RARITIES.indexOf(guarantee);
    var hasGood = out.some(function (c) { return KP.RARITIES.indexOf(c.rarity) >= minIndex; });
    if (minIndex > 0 && !hasGood) {
      var last = out.length - 1;
      out[last] = { word: out[last].word, rarity: rollRarity(minIndex) };
    }
    return out;
  }

  function odds() {
    var total = 0;
    KP.RARITIES.forEach(function (r) { total += r.weight; });
    var out = {};
    KP.RARITIES.forEach(function (r) { out[r.id] = r.weight / total; });
    return out;
  }

  /* Charge pearls, draw, add every card and report what changed. */
  function open() {
    var price = KP.CONFIG.pack.price;
    if (!KP.profile.spend(price)) return { ok: false, reason: 'pearls' };
    var drawn = draw();
    var state = KP.cards.load();
    var results = drawn.map(function (d) {
      var before = state.owned[d.word.id];
      var beforeRank = before ? KP.RARITIES.indexOf(KP.rarity(before.rarity)) : -1;
      var beforeHolo = before ? (before.holo || 1) : 1;
      var drawnRank = KP.RARITIES.indexOf(d.rarity);
      var entry = KP.cards.addCopy(state, d.word.id, d.rarity.id);
      var afterRank = KP.RARITIES.indexOf(KP.rarity(entry.rarity));
      return {
        word: d.word,
        rarity: d.rarity,
        rarityNow: KP.rarity(entry.rarity),
        isNew: !before,
        copies: entry.copies,
        holo: entry.holo || 1,
        fusedTo: afterRank > Math.max(beforeRank, drawnRank) ? KP.rarity(entry.rarity) : null,
        holoUp: (entry.holo || 1) > beforeHolo,
      };
    });
    KP.cards.save(state);
    var p = KP.profile.load();
    p.stats.packs = (p.stats.packs || 0) + 1;
    KP.profile.save(p);
    return { ok: true, cards: results, price: price, pearls: p.pearls };
  }

  KP.packs = {
    open: open,
    draw: draw,
    odds: odds,
    pickLevel: pickLevel,
    levelWeights: levelWeights,
  };
})(window.KP);
