/* 鱼课堂 — 我的卡册 profile: pearls, daily goal, fish XP and backup.
   One versioned localStorage key. Every read and write is guarded, so a
   browser without storage only loses the wallet, never the page. */
(function (KP) {
  'use strict';

  var KEY = KP.STORAGE.profile;
  var YU = window.YU || null;

  function S(key, fallback) {
    if (YU && YU.S && YU.S[key] != null) return YU.S[key];
    return fallback;
  }

  function int(n, min) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < min) return min;
    return n;
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function blank() {
    return {
      v: KP.STORAGE.version,
      pearls: 0,
      fish: {},                                         // fish id -> { xp }
      seen: { words: {}, grammar: {}, lessons: {} },    // one-time rewards
      daily: { day: '', count: 0, claimed: false },
      dailyGame: '',                                    // last day the daily word-game was cleared
      fishSeeded: false,
      stats: { earned: 0, packs: 0, food: 0 },
    };
  }

  function copyMap(raw) {
    var out = {};
    if (raw && typeof raw === 'object') {
      Object.keys(raw).forEach(function (k) {
        if (k && raw[k]) out[k] = 1;
      });
    }
    return out;
  }

  function normalize(raw) {
    var p = blank();
    if (!raw || typeof raw !== 'object') return p;
    if (raw.v !== KP.STORAGE.version) return p; // future: migrate here
    p.pearls = int(raw.pearls, 0);
    if (raw.fish && typeof raw.fish === 'object') {
      Object.keys(raw.fish).forEach(function (id) {
        var e = raw.fish[id];
        if (e && typeof e === 'object') p.fish[id] = { xp: int(e.xp, 0) };
      });
    }
    var seen = raw.seen && typeof raw.seen === 'object' ? raw.seen : {};
    p.seen = {
      words: copyMap(seen.words),
      grammar: copyMap(seen.grammar),
      lessons: copyMap(seen.lessons),
    };
    var d = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};
    p.daily = {
      day: typeof d.day === 'string' ? d.day : '',
      count: int(d.count, 0),
      claimed: !!d.claimed,
    };
    p.dailyGame = typeof raw.dailyGame === 'string' ? raw.dailyGame : '';
    p.fishSeeded = !!raw.fishSeeded;
    var st = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
    p.stats = {
      earned: int(st.earned, 0),
      packs: int(st.packs, 0),
      food: int(st.food, 0),
    };
    return p;
  }

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      return normalize(raw ? JSON.parse(raw) : null);
    } catch (e) {
      return blank();
    }
  }

  function save(p) {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* A fish's duplicate XP shrinks with each copy; food gives a fixed, smaller
     amount, so duplicates stay the main path to a higher level. */
  function copyXp(n) {
    if (n < 2) return 0;
    var scale = KP.CONFIG.food.duplicateScale;
    var i = Math.min(n - 2, scale.length - 1);
    return Math.round(KP.CONFIG.fish.duplicateBase * scale[i]);
  }

  function xpForCopies(n) {
    var xp = 0;
    for (var k = 2; k <= n; k++) xp += copyXp(k);
    return xp;
  }

  function fishCount(id) {
    if (!YU || !YU.fish || typeof YU.fish.count !== 'function') return 0;
    try { return YU.fish.count(id) || 0; } catch (e) { return 0; }
  }

  /* Once, turn fish already caught before this update into XP. */
  function seedFish(p) {
    if (p.fishSeeded) return p;
    if (!YU || !YU.fish || typeof YU.fish.count !== 'function' || !Array.isArray(YU.fish.SPECIES)) return p;
    YU.fish.SPECIES.forEach(function (s) {
      var n = fishCount(s.id);
      if (n > 1) p.fish[s.id] = { xp: xpForCopies(n) };
    });
    p.fishSeeded = true;
    return p;
  }

  function load() {
    var p = read();
    if (!p.fishSeeded) {
      var before = p.fishSeeded;
      seedFish(p);
      if (!before) save(p);
    }
    return p;
  }

  function levelInfo(xp) {
    var levels = KP.CONFIG.food.levels;
    var i = levels.length - 1;
    while (i > 0 && xp < levels[i]) i--;
    var max = i >= levels.length - 1;
    var next = max ? null : levels[i + 1];
    return {
      level: i + 1,
      xp: xp,
      cur: xp - levels[i],
      need: max ? 0 : next - levels[i],
      pct: max ? 100 : Math.min(100, Math.round((xp - levels[i]) / (next - levels[i]) * 100)),
      max: max,
    };
  }

  function fishLevel(id, p) {
    var s = p || load();
    return levelInfo((s.fish[id] && s.fish[id].xp) || 0);
  }

  function dailyInfo(p) {
    var s = p || load();
    var d = s.daily || {};
    if (d.day !== today()) return { count: 0, goal: KP.CONFIG.pearls.dailyGoal, claimed: false };
    return { count: d.count || 0, goal: KP.CONFIG.pearls.dailyGoal, claimed: !!d.claimed };
  }

  var toastBox = null;
  function toast(n) {
    if (typeof document === 'undefined' || !document.body || !n) return;
    if (!toastBox || !toastBox.parentNode) {
      toastBox = document.createElement('div');
      toastBox.className = 'kp-toast-box';
      document.body.appendChild(toastBox);
    }
    var el = document.createElement('span');
    el.className = 'kp-toast';
    el.textContent = '+' + n + ' ' + S('albumPearls', '珍珠');
    toastBox.appendChild(el);
    while (toastBox.children.length > 3) toastBox.firstElementChild.remove();
    if (window.setTimeout) {
      window.setTimeout(function () { el.classList.add('out'); }, 1500);
      window.setTimeout(function () { el.remove(); }, 2050);
    }
  }

  function earn(p, n) {
    if (!n) return 0;
    p.pearls = int(p.pearls + n, 0);
    p.stats.earned = int(p.stats.earned + n, 0);
    return n;
  }

  function addPearls(n) {
    var p = load();
    var got = earn(p, int(n, 0));
    save(p);
    if (got) toast(got);
    return p.pearls;
  }

  function spend(n) {
    var p = load();
    n = int(n, 0);
    if (p.pearls < n) return false;
    p.pearls -= n;
    save(p);
    return true;
  }

  function awardLesson(id) {
    if (!id) return 0;
    var p = load();
    if (p.seen.lessons[id]) return 0;
    p.seen.lessons[id] = 1;
    var n = earn(p, KP.CONFIG.pearls.lesson);
    save(p);
    if (n) toast(n);
    return n;
  }

  function awardGrammar(id) {
    if (!id) return 0;
    var p = load();
    if (p.seen.grammar[id]) return 0;
    p.seen.grammar[id] = 1;
    var n = earn(p, KP.CONFIG.pearls.grammar);
    save(p);
    if (n) toast(n);
    return n;
  }

  function awardWord(level, hanzi) {
    if (!level || !hanzi) return 0;
    var id = level + '-' + hanzi;
    if (!KP.vocabById || !KP.vocabById[id]) return 0;
    var p = load();
    if (p.seen.words[id]) return 0;
    p.seen.words[id] = 1;
    var n = earn(p, KP.CONFIG.pearls.word);
    save(p);
    if (n) toast(n);
    return n;
  }

  function tickDaily() {
    var p = load();
    var day = today();
    if (!p.daily || p.daily.day !== day) p.daily = { day: day, count: 0, claimed: false };
    p.daily.count = int(p.daily.count + 1, 0);
    var n = 0;
    if (p.daily.count >= KP.CONFIG.pearls.dailyGoal && !p.daily.claimed) {
      p.daily.claimed = true;
      n = earn(p, KP.CONFIG.pearls.dailyGoal);
    }
    save(p);
    if (n) toast(n);
    return { count: p.daily.count, awarded: n };
  }

  function onFishCopy(id) {
    var n = fishCount(id);
    if (!id || n < 2) return 0;
    var p = load();
    var add = copyXp(n);
    p.fish[id] = { xp: ((p.fish[id] && p.fish[id].xp) || 0) + add };
    save(p);
    return add;
  }

  function feedFish(id) {
    if (!fishCount(id)) return { ok: false, reason: 'none' };
    var p = load();
    var before = fishLevel(id, p);
    if (before.max) return { ok: false, reason: 'max' };
    var price = KP.CONFIG.food.price;
    if (p.pearls < price) return { ok: false, reason: 'pearls' };
    p.pearls -= price;
    p.stats.food = int(p.stats.food + 1, 0);
    var xp = ((p.fish[id] && p.fish[id].xp) || 0) + KP.CONFIG.food.base;
    p.fish[id] = { xp: xp };
    var after = fishLevel(id, p);
    save(p);
    return {
      ok: true,
      gain: KP.CONFIG.food.base,
      level: after.level,
      leveled: after.level > before.level,
      max: after.max,
      xp: xp,
    };
  }

  function exportAll() {
    return {
      app: 'yuketang',
      v: KP.STORAGE.version,
      exported: Date.now(),
      cards: KP.cards.load(),
      profile: load(),
    };
  }

  function importAll(text) {
    var data;
    try { data = JSON.parse(String(text || '').trim()); } catch (e) { return { ok: false }; }
    if (!data || typeof data !== 'object' || !data.cards || typeof data.cards !== 'object') return { ok: false };
    if (!data.cards.owned || typeof data.cards.owned !== 'object') return { ok: false };
    var cards = KP.cards.normalize(data.cards);
    if (!KP.cards.save(cards)) return { ok: false };
    if (data.profile && typeof data.profile === 'object') {
      var p = normalize(data.profile);
      save(p);
    }
    return { ok: true, cards: KP.cards.summary(cards), pearls: load().pearls };
  }

  function dailyGameDone() { return load().dailyGame === today(); }
  function markDailyGame() {
    var p = load();
    p.dailyGame = today();
    save(p);
  }

  KP.profile = {
    key: KEY,
    blank: blank,
    normalize: normalize,
    load: load,
    save: save,
    addPearls: addPearls,
    spend: spend,
    awardLesson: awardLesson,
    awardGrammar: awardGrammar,
    awardWord: awardWord,
    tickDaily: tickDaily,
    dailyInfo: dailyInfo,
    dailyGameDone: dailyGameDone,
    markDailyGame: markDailyGame,
    fishLevel: fishLevel,
    fishLevelInfo: function (id) { return fishLevel(id); },
    feedFish: feedFish,
    onFishCopy: onFishCopy,
    copyXp: copyXp,
    exportAll: exportAll,
    importAll: importAll,
  };

  /* Seed from fish caught before this update as soon as the module is ready. */
  load();
})(window.KP);
