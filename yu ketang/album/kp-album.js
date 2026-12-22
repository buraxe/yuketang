/* 鱼课堂 — 我的卡册: the HSK 1–3 album.
   Words are always readable; once a word comes out of a pack the same tile
   becomes a framed card in its rarity. No locks, no dimming. */
(function (KP) {
  'use strict';

  var YU = window.YU || null;
  var view = null;
  var state = { level: 1, shown: KP.CONFIG.pageSize, modalId: null, lastFocusId: null, panel: null, flash: '' };

  function S(key, fallback) {
    if (YU && YU.S && typeof YU.S[key] === 'string') return YU.S[key];
    if (YU && YU.S && typeof YU.S[key] === 'function') return YU.S[key];
    return fallback;
  }

  function fmt(key, fallback) {
    var value = S(key, fallback);
    var args = Array.prototype.slice.call(arguments, 2);
    return typeof value === 'function' ? value.apply(null, args) : value;
  }

  function tri(tr, en, zh) {
    if (YU && typeof YU.tri === 'function') return YU.tri(tr, en, zh);
    return tr;
  }

  function lang() {
    try { return (YU && YU.getLang()) || 'zh'; } catch (e) { return 'zh'; }
  }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function rarityLabel(rar) {
    if (!rar) return '';
    return rar[lang()] || rar.zh;
  }

  function rarityClass(rar) {
    return rar ? ' kp-r-' + rar.id : '';
  }

  function gems(rar) {
    var rank = KP.RARITIES.indexOf(rar) + 1;
    return rank > 0 ? new Array(rank + 1).join('◆') : '';
  }

  function hanziClass(text) {
    var n = (text || '').length;
    return 'kp-hz-' + (n >= 4 ? 4 : n || 1);
  }

  /** One line-clamped gloss, chosen for the current interface language. */
  function gloss(word) {
    var l = lang();
    if (l === 'tr') return word.tr || word.en || '';
    if (l === 'en') return word.en || '';
    return word.trad ? '繁体 ' + word.trad : '';
  }

  function meaning(word) {
    var l = lang();
    if (l === 'tr') return word.tr || word.en || '';
    if (l === 'en') return word.en || '';
    return '';
  }

  function pad3(n) {
    return String(n).padStart(3, '0');
  }

  /* A mini trading card: rarity frame, paper inner, HSK corner, pinyin, gloss,
     card number and copy count. Words without a card stay plain — never
     locked, never dimmed. */
  function cardBody(word, entry, index, total, mEntry) {
    var rar = entry ? KP.rarity(entry.rarity) : null;
    var owned = !!rar;
    var copies = owned ? (entry.copies || 1) : 0;
    var tier = owned && rar.id === 'diamond' && (entry.holo || 1) > 1 ? ' ✦' + entry.holo : '';
    var right = owned
      ? '<span class="kp-rar"><span>' + esc(rarityLabel(rar)) + '</span><i aria-hidden="true">' + gems(rar) + '</i></span>'
      : '<span class="kp-seal" aria-hidden="true">词</span>';
    var spark = owned && rar.id === 'diamond' ? '<span class="kp-spark" aria-hidden="true"></span>' : '';
    var lvl = mEntry ? (mEntry.level || 0) : 0;
    var stars = lvl
      ? '<span class="kp-stars" aria-hidden="true">' + '★★★★★'.slice(0, lvl) + '☆☆☆☆☆'.slice(0, 5 - lvl) + '</span>'
      : '';
    return '<span class="kp-inner">' +
      '<span class="kp-headrow"><span class="kp-lv">HSK ' + word.level + '</span>' + right + '</span>' +
      '<span class="kp-art">' +
      '<span class="kp-hanzi ' + hanziClass(word.hanzi) + '">' + esc(word.hanzi) + '</span>' +
      '<span class="kp-py">' + esc(word.pinyin) + '</span>' +
      '</span>' +
      '<span class="kp-gloss">' + esc(gloss(word)) + '</span>' +
      '<span class="kp-foot"><span class="kp-no">' + pad3(index + 1) + ' / ' + total + '</span>' +
      stars +
      (owned ? '<span class="kp-copies">×' + copies + tier + '</span>' : '') +
      '</span>' +
      '</span>' +
      (owned ? '<span class="kp-sheen" aria-hidden="true"></span><span class="kp-holo" aria-hidden="true"></span>' + spark : '');
  }

  function cardMarkup(word, entry, index, total, mEntry) {
    var rar = entry ? KP.rarity(entry.rarity) : null;
    var owned = !!rar;
    var copies = owned ? (entry.copies || 1) : 0;
    var lvl = mEntry ? (mEntry.level || 0) : 0;
    var label = word.hanzi + ' ' + word.pinyin +
      (owned ? ' — ' + rarityLabel(rar) + ' ×' + copies : '') +
      (lvl ? ' — ' + S('albumMastery', '熟练度') + ' ' + lvl + '/5' : '');
    return '<button type="button" class="kp-card ' + (owned ? 'is-owned' + rarityClass(rar) : 'kp-base') + '"' +
      ' data-kp-card="' + esc(word.id) + '" aria-label="' + esc(label) + '">' +
      cardBody(word, entry, index, total, mEntry) +
      '</button>';
  }

  /* A pack result stays non-fusing in the DOM: the collection already holds
     the final card; this is the face of the card that came out. */
  function packCardMarkup(res, i, mastery) {
    var list = KP.byLevel[res.word.level] || [];
    var index = list.indexOf(res.word);
    var finalRarity = res.rarityNow || res.rarity;
    var entry = { rarity: finalRarity.id, copies: res.copies, holo: res.holo };
    var badge = '';
    if (res.isNew) badge = '<span class="kp-badge kp-badge-new">' + esc(S('albumNewCard', '')) + '</span>';
    else if (res.fusedTo) badge = '<span class="kp-badge kp-badge-fuse">' + esc(fmt('albumFused', '', rarityLabel(res.fusedTo))) + '</span>';
    else if (res.holoUp) badge = '<span class="kp-badge kp-badge-holo">✦' + res.holo + '</span>';
    else badge = '<span class="kp-badge kp-badge-dup">×' + res.copies + '</span>';
    var label = res.word.hanzi + ' ' + res.word.pinyin + ' — ' + rarityLabel(finalRarity);
    return '<div class="kp-pack-cell">' +
      '<button type="button" class="kp-card kp-pack-card is-owned kp-r-' + finalRarity.id + '"' +
      ' style="--i:' + i + '" data-kp-pack-card="' + esc(res.word.id) + '" aria-label="' + esc(label) + '">' +
      cardBody(res.word, entry, index < 0 ? 0 : index, list.length, mastery ? mastery[res.word.id] : null) +
      '</button>' + badge +
      '</div>';
  }

  function tabMarkup(level, stats, active) {
    return '<button type="button" class="kp-tab" role="tab" data-kp-level="' + level + '"' +
      ' aria-selected="' + (active ? 'true' : 'false') + '">HSK ' + level +
      '<small>' + stats.owned + '/' + stats.total + '</small></button>';
  }

  function detailMarkup(word, entry) {
    var rar = entry ? KP.rarity(entry.rarity) : null;
    var owned = !!rar;
    var copies = owned ? (entry.copies || 1) : 0;
    var list = KP.byLevel[word.level] || [];
    var index = list.indexOf(word) + 1;
    var stats = [];
    function stat(label, value) {
      if (!value) return;
      stats.push('<div class="kp-stat"><small>' + esc(label) + '</small><b>' + esc(value) + '</b></div>');
    }
    stat(S('albumTraditional', '繁体'), word.trad);
    stat(S('albumPinyinNumbered', '数字拼音'), word.numbered);
    stat(S('albumClassifier', '量词'), word.classifier);
    var mastery = KP.review ? KP.review.entryFor(word.id) : null;
    if (mastery) {
      var lvl = mastery.level || 0;
      var stars = '★★★★★'.slice(0, lvl) + '☆☆☆☆☆'.slice(0, 5 - lvl);
      stat(S('albumMastery', '熟练度'), lvl ? stars + ' ' + lvl + '/5' : S('albumNewWord', '新词'));
      if (lvl) {
        var days = KP.review.daysUntil(mastery.due);
        var dueText = days <= 0
          ? S('albumDueToday', '今天')
          : days === 1 ? S('albumDueTomorrow', '明天') : fmt('albumDueDays', '', days);
        stat(S('albumDue', '下次复习'), dueText);
      }
    }

    var right = owned
      ? '<span class="kp-rar"><span>' + esc(rarityLabel(rar)) + '</span>' +
        '<i aria-hidden="true">' + gems(rar) + '</i><em>×' + copies + '</em>' +
        (rar.id === 'diamond' && (entry.holo || 1) > 1 ? '<em>✦' + entry.holo + '</em>' : '') + '</span>'
      : '<span class="kp-seal" aria-hidden="true">词</span>';
    var band = meaning(word);
    var foil = owned
      ? '<span class="kp-sheet-glow" aria-hidden="true"></span>' +
        '<span class="kp-sheet-sheen" aria-hidden="true"></span>' +
        '<span class="kp-sheet-holo" aria-hidden="true"></span>' +
        '<span class="kp-sheet-spark" aria-hidden="true"></span>'
      : '';

    return '<div class="kp-modal" data-kp-modal>' +
      '<div class="kp-sheet ' + (owned ? 'kp-r-' + rar.id : 'kp-base') + '" role="dialog" aria-modal="true" aria-label="' + esc(word.hanzi) + '">' +
      '<button type="button" class="kp-close" data-kp-close aria-label="' + esc(S('albumClose', '关闭')) + '">×</button>' +
      '<div class="kp-sheet-inner">' +
      '<div class="kp-headrow"><span class="kp-lv">HSK ' + word.level + '</span>' + right + '</div>' +
      '<div class="kp-sheet-art" data-ghost="' + esc(word.hanzi) + '">' +
      '<span class="kp-face-hanzi ' + hanziClass(word.hanzi) + '">' + esc(word.hanzi) + '</span>' +
      (word.trad ? '<span class="kp-face-trad">' + esc(word.trad) + '</span>' : '') +
      '<span class="kp-sheet-py">' + esc(word.pinyin) + '</span>' +
      '</div>' +
      (band ? '<div class="kp-sheet-meaning"><small>' + esc(S('albumMeaning', '释义')) + '</small><p>' + esc(band) + '</p></div>' : '') +
      (owned ? '' : '<p class="kp-hint">' + esc(S('albumEmptyHint', '')) + '</p>') +
      (stats.length ? '<div class="kp-stats">' + stats.join('') + '</div>' : '') +
      '<div class="kp-sheet-foot"><span>鱼课堂 · HSK ' + word.level + '</span>' +
      '<span>' + pad3(index) + ' / ' + list.length + '</span></div>' +
      '</div>' + foil + '</div></div>';
  }

  function reviewStripMarkup() {
    if (!KP.review) return '';
    var due = KP.review.dueCount(3);
    var label = due > 0 ? fmt('albumReviewDue', '', due) : S('albumReviewNew', '新词练习');
    return '<div class="kp-review-row">' +
      '<button type="button" class="kp-review" data-kp-review>' +
      '<span class="kp-review-play" aria-hidden="true">▶</span>' +
      '<span class="kp-review-text"><b>' + esc(S('albumReview', '复习')) + '</b>' +
      '<small>' + esc(label) + '</small></span>' +
      '</button>' +
      '<button type="button" class="kp-games" data-kp-games aria-label="' + esc(S('gameTitle', '小游戏')) + '">' +
      '<span aria-hidden="true">◇</span><b>' + esc(S('gameTitle', '小游戏')) + '</b>' +
      '</button></div>';
  }

  function walletMarkup(profile) {
    var daily = KP.profile.dailyInfo(profile);
    var price = KP.CONFIG.pack.price;
    var foodPrice = KP.CONFIG.food.price;
    var dailyBody = daily.claimed
      ? '<span>' + esc(S('albumDailyDone', '')) + '</span>'
      : '<span>' + esc(S('albumDaily', '每日目标')) + '</span><b>' +
        esc(fmt('albumDailyProgress', '', daily.count, daily.goal)) + '</b>';
    return '<section class="kp-wallet">' +
      '<span class="kp-pearls" title="' + esc(S('albumPearls', '珍珠')) + '"><i aria-hidden="true">◈</i>' +
      '<b>' + profile.pearls + '</b><small>' + esc(S('albumPearls', '珍珠')) + '</small></span>' +
      '<div class="kp-wallet-btns">' +
      '<button type="button" class="kp-buy" data-kp-pack><span>' + esc(S('albumPack', '卡包')) + '</span><b>' + price + ' ◈</b></button>' +
      '<button type="button" class="kp-buy" data-kp-food><span>' + esc(S('albumFood', '鱼食')) + '</span><b>' + foodPrice + ' ◈</b></button>' +
      '<button type="button" class="kp-icon" data-kp-data aria-label="' + esc(S('albumData', '数据')) + '">⋯</button>' +
      '</div>' +
      '<span class="kp-daily' + (daily.claimed ? ' is-done' : '') + '">' + dailyBody + '</span>' +
      '</section>' +
      (state.flash ? '<p class="kp-flash" role="status">' + esc(state.flash) + '</p>' : '');
  }

  function sheetPanel(cls, title, body) {
    return '<div class="kp-modal" data-kp-modal>' +
      '<div class="kp-sheet kp-base kp-panel ' + cls + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<button type="button" class="kp-close" data-kp-close aria-label="' + esc(S('albumPanelClose', '关闭')) + '">×</button>' +
      '<div class="kp-sheet-inner">' + body + '</div></div></div>';
  }

  function panelHead(kicker, title, desc) {
    return '<div class="kp-panel-head"><span class="kp-kicker">' + esc(kicker) + '</span>' +
      '<h3>' + esc(title) + '</h3>' + (desc ? '<p>' + esc(desc) + '</p>' : '') + '</div>';
  }

  function packPanelMarkup(profile, mastery) {
    var panel = state.panel;
    var price = KP.CONFIG.pack.price;
    var title = panel.phase === 'done' ? S('albumPackResult', '') : S('albumPack', '');
    var head = panelHead(S('albumPack', ''), title, S('albumPackDesc', ''));
    if (panel.phase === 'ready') {
      return sheetPanel('kp-pack-sheet', title,
        head +
        '<div class="kp-pack-cover" aria-hidden="true"><span>词</span><b>' + KP.CONFIG.pack.size + '</b></div>' +
        '<div class="kp-panel-actions">' +
        '<button type="button" class="kp-primary" data-kp-pack-open>' + esc(S('albumPackOpen', '')) +
        '<b>' + price + ' ◈</b></button>' +
        '<button type="button" class="kp-secondary" data-kp-close>' + esc(S('albumPanelClose', '')) + '</button>' +
        '</div>');
    }
    var cards = panel.cards.map(function (res, i) { return packCardMarkup(res, i, mastery); }).join('');
    var again = profile.pearls >= price;
    return sheetPanel('kp-pack-sheet', title,
      head +
      '<div class="kp-pack-grid">' + cards + '</div>' +
      '<div class="kp-panel-actions">' +
      '<button type="button" class="kp-primary" data-kp-pack-again' + (again ? '' : ' disabled') + '>' +
      esc(S('albumPackAgain', '')) + '<b>' + price + ' ◈</b></button>' +
      '<button type="button" class="kp-secondary" data-kp-close>' + esc(S('albumPanelClose', '')) + '</button>' +
      '</div>' +
      (again ? '' : '<p class="kp-note">' + esc(S('albumNotEnough', '')) + '</p>'));
  }

  function foodPanelMarkup(profile) {
    var list = [];
    var fish = YU && YU.fish;
    if (fish && Array.isArray(fish.SPECIES) && typeof fish.count === 'function' && typeof fish.speciesSVG === 'function') {
      fish.SPECIES.forEach(function (s) {
        var n = fish.count(s.id);
        if (n > 0) list.push({ species: s, n: n });
      });
      list.sort(function (a, b) {
        return KP.RARITIES.indexOf(KP.rarity(b.species.rarity)) -
          KP.RARITIES.indexOf(KP.rarity(a.species.rarity));
      });
    }
    var price = KP.CONFIG.food.price;
    var rows = list.map(function (row) {
      var info = KP.profile.fishLevel(row.species.id, profile);
      var levelText = info.max ? S('albumFoodMax', '') : fmt('albumFoodLevel', '', info.level);
      var can = !info.max && profile.pearls >= price;
      return '<div class="kp-food-row">' +
        '<span class="kp-food-pic">' + fish.speciesSVG(row.species.id, { size: 52 }) + '</span>' +
        '<span class="kp-food-main"><b>' + esc(row.species.name) + '</b>' +
        '<small>' + esc(row.species.py) + ' · ×' + row.n + '</small>' +
        '<span class="kp-food-meta"><span>' + esc(levelText) + '</span><span>' +
        (info.max ? '' : info.cur + ' / ' + info.need) + '</span></span>' +
        '<span class="kp-xp" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + info.pct + '">' +
        '<i style="width:' + info.pct + '%"></i></span></span>' +
        '<button type="button" class="kp-feed" data-kp-feed="' + esc(row.species.id) + '"' +
        (can ? '' : ' disabled') + '>' + esc(S('albumFoodFeed', '')) +
        '<b>' + price + ' ◈</b></button>' +
        '</div>';
    }).join('');
    var body = panelHead(S('albumFood', ''), S('albumFood', ''), S('albumFoodDesc', '')) +
      (rows ? '<div class="kp-food-list">' + rows + '</div>' : '<p class="kp-empty">' + esc(S('albumFoodNoFish', '')) + '</p>') +
      (state.panel.flash ? '<p class="kp-flash" role="status">' + esc(state.panel.flash) + '</p>' : '') +
      '<div class="kp-panel-actions">' +
      '<button type="button" class="kp-secondary" data-kp-close>' + esc(S('albumPanelClose', '')) + '</button></div>';
    return sheetPanel('kp-food-sheet', S('albumFood', ''), body);
  }

  function dataPanelMarkup() {
    var text = state.panel.text || '';
    var body = panelHead(S('albumData', ''), S('albumDataTitle', ''), S('albumDataDesc', '')) +
      '<label class="kp-field"><span>' + esc(S('albumImportHint', '')) + '</span>' +
      '<textarea class="kp-data-text" data-kp-data-text spellcheck="false" placeholder="' +
      esc(S('albumImportHint', '')) + '">' + esc(text) + '</textarea></label>' +
      (state.panel.flash ? '<p class="kp-flash" role="status">' + esc(state.panel.flash) + '</p>' : '') +
      '<div class="kp-panel-actions">' +
      '<button type="button" class="kp-primary" data-kp-export>' + esc(S('albumExport', '')) + '</button>' +
      '<button type="button" class="kp-secondary" data-kp-import>' + esc(S('albumImport', '')) + '</button>' +
      '<button type="button" class="kp-secondary" data-kp-close>' + esc(S('albumPanelClose', '')) + '</button>' +
      '</div>';
    return sheetPanel('kp-data-sheet', S('albumDataTitle', ''), body);
  }

  function panelMarkup(profile, mastery) {
    if (!state.panel) return '';
    if (state.panel.type === 'pack') return packPanelMarkup(profile, mastery);
    if (state.panel.type === 'food') return foodPanelMarkup(profile);
    if (state.panel.type === 'data') return dataPanelMarkup();
    return '';
  }

  function render() {
    view = view || document.getElementById('albumView');
    if (!view) return;
    var state0 = KP.cards.load();
    var profile = KP.profile.load();
    var stats = KP.cards.levelStats(state0);
    var total = KP.cards.summary(state0);
    var level = KP.byLevel[state.level] ? state.level : 1;
    state.level = level;
    var list = KP.byLevel[level] || [];
    var shown = Math.max(state.shown, KP.CONFIG.pageSize);
    var slice = list.slice(0, shown);
    var pct = stats[level].total ? Math.round(stats[level].owned / stats[level].total * 100) : 0;

    var tabs = Object.keys(KP.byLevel).map(function (lv) {
      return tabMarkup(lv, stats[lv], String(lv) === String(level));
    }).join('');

    var cards = slice.map(function (w, i) {
      return cardMarkup(w, KP.cards.entry(state0, w.id), i, list.length, state0.mastery[w.id]);
    }).join('');

    var more = shown < list.length
      ? '<button type="button" class="btn ghost kp-more-btn" data-kp-more>' +
        esc(S('albumLoadMore', '显示更多')) + ' · ' + (list.length - shown) + '</button>'
      : '';

    view.innerHTML =
      '<div class="kp-album">' +
      '<section class="kp-head">' +
      '<div>' +
      '<h2 class="kp-title">' + esc(S('albumTitle', '我的卡册')) + '</h2>' +
      '<p class="kp-desc">' + esc(S('albumDesc', '')) + '</p>' +
      '</div>' +
      '<div class="kp-total"><b>' + total.owned + '</b><span>/ ' + total.total + '</span></div>' +
      '</section>' +
      walletMarkup(profile) +
      reviewStripMarkup() +
      '<div class="kp-tabs" role="tablist" aria-label="HSK">' + tabs + '</div>' +
      '<section class="kp-progress" aria-live="polite">' +
      '<div class="kp-prog-top"><span>HSK ' + level + '</span><b>' + stats[level].owned + ' / ' + stats[level].total + '</b></div>' +
      '<div class="kp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
      '</section>' +
      '<div class="kp-grid">' + cards + '</div>' +
      '<div class="kp-more">' + more + '</div>' +
      '</div>' +
      panelMarkup(profile, state0.mastery) +
      (state.modalId ? detailMarkupById(state0) : '');

    if (state.modalId || state.panel) wireModal();
  }

  function detailMarkupById(state0) {
    var word = KP.VOCAB.filter(function (w) { return w.id === state.modalId; })[0];
    if (!word) return '';
    return detailMarkup(word, KP.cards.entry(state0, word.id));
  }

  function wireModal() {
    var modal = view.querySelector('[data-kp-modal]');
    if (!modal) return;
    var focus = null;
    if (state.panel) {
      var order = state.panel.type === 'pack'
        ? ['[data-kp-pack-open]', '[data-kp-pack-again]:not([disabled])']
        : state.panel.type === 'food'
          ? ['[data-kp-feed]:not([disabled])']
          : ['[data-kp-export]'];
      for (var i = 0; i < order.length && !focus; i++) focus = modal.querySelector(order[i]);
    }
    focus = focus || modal.querySelector('[data-kp-close]');
    if (focus) {
      try { focus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-kp-close]')) closeLayer();
    });
  }

  function openModal(id) {
    state.lastFocusId = id;
    state.modalId = id;
    state.panel = null;
    render();
  }

  /* The review session lives in 鱼老师; the album only opens the door. */
  function openReview() {
    if (!YU || !YU.hskModule || typeof YU.hskModule.openReview !== 'function') return;
    state.modalId = null;
    state.panel = null;
    try { YU.hskModule.openReview(); } catch (e) { /* older build */ }
  }

  /* Collecting and playing are two doors into the same study session. */
  function openGames() {
    if (!YU || typeof YU.openGames !== 'function') return;
    state.modalId = null;
    state.panel = null;
    try { YU.openGames(); } catch (e) { /* older build */ }
  }

  function closeModal() {
    if (!state.modalId) return;
    var id = state.lastFocusId;
    state.modalId = null;
    render();
    var back = id && view ? view.querySelector('[data-kp-card="' + id + '"]') : null;
    if (back) {
      try { back.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  function openPanel(type) {
    state.modalId = null;
    state.panel = type === 'data'
      ? { type: 'data', text: '', flash: '' }
      : type === 'pack'
        ? { type: 'pack', phase: 'ready', cards: [], flash: '' }
        : { type: 'food', flash: '' };
    render();
  }

  function closePanel() {
    if (!state.panel) return;
    var type = state.panel.type;
    state.panel = null;
    render();
    var back = view ? view.querySelector('[data-kp-' + type + ']') : null;
    if (back) {
      try { back.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  function closeLayer() {
    if (state.panel) closePanel();
    else closeModal();
  }

  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
          return legacyCopy(text);
        });
      }
    } catch (e) { /* fall through */ }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var area = view && view.querySelector('[data-kp-data-text]');
    if (!area) return false;
    try {
      area.value = text;
      area.focus();
      area.select();
      return document.execCommand('copy');
    } catch (e) {
      return false;
    }
  }

  function openPack() {
    var res = KP.packs.open();
    state.flash = '';
    if (!res.ok) {
      state.panel.flash = S('albumNotEnough', '');
      render();
      return;
    }
    state.panel = { type: 'pack', phase: 'done', cards: res.cards, flash: '' };
    render();
  }

  function feedFish(id) {
    var res = KP.profile.feedFish(id);
    if (!res.ok) {
      state.panel.flash = res.reason === 'pearls' ? S('albumNotEnough', '') : '';
    } else {
      state.panel.flash = (res.leveled ? S('albumFoodLevelUp', '') + ' · ' : '') +
        fmt('albumFoodPlus', '', res.gain);
    }
    render();
  }

  function exportData() {
    var text = JSON.stringify(KP.profile.exportAll(), null, 2);
    state.panel.text = text;
    state.panel.flash = '';
    var area = view && view.querySelector('[data-kp-data-text]');
    if (area) area.value = text;
    copyText(text).then(function (ok) {
      if (!state.panel || state.panel.type !== 'data') return;
      state.panel.flash = ok ? S('albumCopied', '') : S('albumCopyFail', '');
      render();
    });
  }

  function importData() {
    var area = view && view.querySelector('[data-kp-data-text]');
    var text = area ? area.value : state.panel.text || '';
    var res = KP.profile.importAll(text);
    state.panel.text = text;
    state.panel.flash = res.ok ? S('albumImportOk', '') : S('albumImportBad', '');
    if (res.ok) state.shown = KP.CONFIG.pageSize;
    render();
  }

  function onKey(e) {
    if (e.key === 'Escape' && (state.modalId || state.panel)) {
      e.preventDefault();
      closeLayer();
      return;
    }
    if (e.key === 'Tab' && (state.modalId || state.panel)) {
      var modal = view && view.querySelector('[data-kp-modal]');
      if (!modal) return;
      var items = Array.prototype.filter.call(
        modal.querySelectorAll('button:not([disabled]), textarea, input, [tabindex]:not([tabindex="-1"])'),
        function (el) { return el.offsetParent !== null; }
      );
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (!modal.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var finePointer = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;

  function canTilt() {
    if (reduceMotion && reduceMotion.matches) return false;
    if (finePointer && !finePointer.matches) return false;
    return true;
  }

  /* A gentle card tilt towards the pointer; diamond sparkles ride along.
     The enlarged detail sheet tilts a little less, like a card held in hand. */
  function onTilt(e) {
    if (!canTilt() || !view) return;
    var target = e.target.closest ? e.target.closest('.kp-card, .kp-sheet') : null;
    if (!target || !view.contains(target)) return;
    var rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var px = (e.clientX - rect.left) / rect.width - .5;
    var py = (e.clientY - rect.top) / rect.height - .5;
    px = Math.max(-.5, Math.min(.5, px));
    py = Math.max(-.5, Math.min(.5, py));
    var sheet = target.classList.contains('kp-sheet');
    target.style.setProperty('--kp-ry', (px * (sheet ? 7 : 8)).toFixed(2) + 'deg');
    target.style.setProperty('--kp-rx', (-py * (sheet ? 5.5 : 6.5)).toFixed(2) + 'deg');
    target.style.setProperty('--kp-mx', ((px + .5) * 100).toFixed(1) + '%');
    target.style.setProperty('--kp-my', ((py + .5) * 100).toFixed(1) + '%');
  }

  function onTiltEnd(e) {
    var target = e.target.closest ? e.target.closest('.kp-card, .kp-sheet') : null;
    if (!target) return;
    var to = e.relatedTarget;
    if (to && to.nodeType && target.contains(to)) return;
    target.style.removeProperty('--kp-rx');
    target.style.removeProperty('--kp-ry');
    target.style.removeProperty('--kp-mx');
    target.style.removeProperty('--kp-my');
  }

  function onClick(e) {
    if (e.target.closest('[data-kp-review]')) { openReview(); return; }
    if (e.target.closest('[data-kp-games]')) { openGames(); return; }
    var card = e.target.closest('[data-kp-card]');
    if (card) { openModal(card.getAttribute('data-kp-card')); return; }
    var packCard = e.target.closest('[data-kp-pack-card]');
    if (packCard) {
      var wordId = packCard.getAttribute('data-kp-pack-card');
      state.panel = null;
      openModal(wordId);
      return;
    }
    var tab = e.target.closest('[data-kp-level]');
    if (tab) {
      var lv = Number(tab.getAttribute('data-kp-level'));
      if (lv && lv !== state.level) {
        state.level = lv;
        state.shown = KP.CONFIG.pageSize;
        render();
      }
      return;
    }
    if (e.target.closest('[data-kp-more]')) {
      state.shown += KP.CONFIG.pageSize;
      render();
      return;
    }
    if (e.target.closest('[data-kp-pack]')) { openPanel('pack'); return; }
    if (e.target.closest('[data-kp-food]')) { openPanel('food'); return; }
    if (e.target.closest('[data-kp-data]')) { openPanel('data'); return; }
    if (e.target.closest('[data-kp-pack-open]') || e.target.closest('[data-kp-pack-again]')) { openPack(); return; }
    var feed = e.target.closest('[data-kp-feed]');
    if (feed) { feedFish(feed.getAttribute('data-kp-feed')); return; }
    if (e.target.closest('[data-kp-export]')) { exportData(); return; }
    if (e.target.closest('[data-kp-import]')) { importData(); return; }
    if (e.target.closest('[data-kp-close]')) { closeLayer(); return; }
  }

  function homeSummary() {
    var sum = KP.cards.summary();
    if (sum.owned > 0) {
      return tri(sum.total + ' kelimeden ' + sum.owned + ' kart',
        sum.owned + ' of ' + sum.total + ' words collected',
        sum.total + ' 个词中已收集 ' + sum.owned + ' 张');
    }
    return tri('HSK 1–3 kelimelerini kart olarak topla',
      'Collect HSK 1–3 words as cards',
      '收集 HSK 1–3 词语卡');
  }

  function syncHome() {
    var el = document.getElementById('homeAlbumCount');
    if (!el) return;
    el.textContent = homeSummary();
  }

  function init() {
    view = document.getElementById('albumView');
    if (view) {
      view.addEventListener('click', onClick);
      view.addEventListener('pointermove', onTilt);
      view.addEventListener('pointerout', onTiltEnd, true);
      document.addEventListener('keydown', onKey);
    }
    syncHome();
  }

  KP.render = render;
  KP.openPanel = function (type) {
    if (type !== 'pack' && type !== 'food' && type !== 'data') return;
    openPanel(type);
  };
  KP.stop = function () { state.modalId = null; state.panel = null; };
  KP.homeSummary = homeSummary;
  KP.syncHome = syncHome;
  KP.profileChanged = function () { if (view && view.isConnected) render(); };
  /* The same trading card, reusable outside the album (the 鱼老师 flashcard
     session). `act` turns the face into a button that triggers that action. */
  KP.flashcard = function (wordId, act) {
    var word = KP.vocabById[wordId];
    if (!word) return '';
    var state0 = KP.cards.load();
    var entry = KP.cards.entry(state0, word.id);
    var rar = entry ? KP.rarity(entry.rarity) : null;
    var owned = !!rar;
    var list = KP.byLevel[word.level] || [];
    var index = list.indexOf(word);
    var face = cardBody(word, entry, index < 0 ? 0 : index, list.length, state0.mastery[word.id]);
    var cls = 'kp-card kp-flash-face ' + (owned ? 'is-owned' + rarityClass(rar) : 'kp-base');
    var label = word.hanzi + ' ' + word.pinyin + (owned ? ' — ' + rarityLabel(rar) : '');
    if (act) {
      return '<button type="button" class="' + cls + '" data-act="' + esc(act) + '"' +
        ' aria-label="' + esc(label) + '">' + face + '</button>';
    }
    return '<div class="' + cls + '" role="img" aria-label="' + esc(label) + '">' + face + '</div>';
  };
  KP.grant = function (wordId, rarityId) {
    var got = KP.cards.grant(wordId, rarityId);
    if (got) { render(); syncHome(); }
    return got;
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window.KP);
