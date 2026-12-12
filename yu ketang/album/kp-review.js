/* 鱼课堂 — mastery / spaced flashcards.
   Mastery is a separate track from card rarity: a word's stars and due date
   live in the `mastery` map of yuketang.cards.v1 and never read a card frame.
   The flashcard session in 鱼老师 shows the card you own and schedules it. */
(function (KP) {
  'use strict';

  var DAY = 24 * 60 * 60 * 1000;

  function now() { return Date.now(); }

  function blankEntry() {
    return { level: 0, due: 0, seen: 0, ok: 0, lapses: 0, last: 0 };
  }

  function maxLevel() {
    return (KP.CONFIG.review && KP.CONFIG.review.maxLevel) || 5;
  }

  /* Days until a correct answer at this level is due again. */
  function interval(level) {
    var list = (KP.CONFIG.review && KP.CONFIG.review.intervals) || [0];
    return list[Math.max(0, Math.min(level, list.length - 1))] * DAY;
  }

  function entryFor(id) {
    var st = KP.cards.load();
    var e = st.mastery[id];
    if (!e || !(e.level >= 1)) return blankEntry();
    return {
      level: e.level,
      due: e.due || 0,
      seen: e.seen || 0,
      ok: e.ok || 0,
      lapses: e.lapses || 0,
      last: e.last || 0,
    };
  }

  /* Correct: one more star, due later. Wrong: lose one star and come back
     immediately in the next review session. */
  function grade(id, ok) {
    if (!id || !KP.vocabById || !KP.vocabById[id]) return null;
    var st = KP.cards.load();
    var prev = st.mastery[id];
    var e = prev && (prev.level >= 1 || prev.seen > 0) ? {
      level: prev.level,
      due: prev.due || 0,
      seen: prev.seen || 0,
      ok: prev.ok || 0,
      lapses: prev.lapses || 0,
      last: prev.last || 0,
    } : blankEntry();
    e.seen += 1;
    e.last = now();
    if (ok) {
      e.ok += 1;
      e.level = Math.min(maxLevel(), e.level + 1);
      e.due = now() + interval(e.level);
    } else {
      e.lapses += 1;
      e.level = Math.max(0, e.level - 1);
      e.due = now();
    }
    st.mastery[id] = e;
    KP.cards.save(st);
    return e;
  }

  /* A word that was answered wrong at least once is still "studied", even at
     zero stars, and it comes back as due immediately. */
  function studied(e) {
    return !!e && (e.level >= 1 || (e.lapses || 0) > 0);
  }

  function dueCount(maxLv) {
    var st = KP.cards.load();
    var t = now();
    var n = 0;
    KP.VOCAB.forEach(function (w) {
      if (maxLv && w.level > maxLv) return;
      var e = st.mastery[w.id];
      if (studied(e) && (e.due || 0) <= t) n += 1;
    });
    return n;
  }

  function stats(maxLv) {
    var st = KP.cards.load();
    var t = now();
    var out = { total: 0, due: 0, fresh: 0, learning: 0, mastered: 0 };
    KP.VOCAB.forEach(function (w) {
      if (maxLv && w.level > maxLv) return;
      out.total += 1;
      var e = st.mastery[w.id];
      if (!studied(e)) { out.fresh += 1; return; }
      if ((e.due || 0) <= t) out.due += 1;
      if (e.level >= maxLevel()) out.mastered += 1;
      else out.learning += 1;
    });
    return out;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  /* Every due word comes first, whichever HSK level it belongs to (the album
     counts them all). Fresh words fill the rest from the level being studied.
     Card rarity is never consulted. */
  function queue(limit, level) {
    var st = KP.cards.load();
    var t = now();
    var due = [];
    var fresh = [];
    KP.VOCAB.forEach(function (w) {
      var e = st.mastery[w.id];
      if (studied(e)) {
        if ((e.due || 0) <= t) due.push(w);
      } else {
        fresh.push(w);
      }
    });
    due.sort(function (a, b) {
      return (st.mastery[a.id].due || 0) - (st.mastery[b.id].due || 0);
    });
    var out = due.slice(0, limit);
    if (out.length < limit) {
      var preferred = fresh.filter(function (w) { return w.level === level; });
      if (!preferred.length) preferred = fresh;
      out = out.concat(shuffle(preferred).slice(0, limit - out.length));
    }
    return out;
  }

  function daysUntil(due) {
    var t = now();
    if (!due || due <= t) return 0;
    return Math.ceil((due - t) / DAY);
  }

  KP.review = {
    blankEntry: blankEntry,
    entryFor: entryFor,
    grade: grade,
    dueCount: dueCount,
    stats: stats,
    queue: queue,
    daysUntil: daysUntil,
    maxLevel: maxLevel,
  };
})(window.KP);
