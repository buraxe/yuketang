/* 鱼课堂 — 我的卡册: the HSK 1–3 album.
   Words are always readable; once a word comes out of a pack the same tile
   becomes a framed card in its rarity. No locks, no dimming. */
(function (KP) {
  'use strict';

  var YU = window.YU || null;
  var view = null;
  var state = { level: 1, shown: KP.CONFIG.pageSize, modalId: null, lastFocusId: null };

  function S(key, fallback) {
    if (YU && YU.S && typeof YU.S[key] === 'string') return YU.S[key];
    return fallback;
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
  function cardMarkup(word, entry, index, total) {
    var rar = entry ? KP.rarity(entry.rarity) : null;
    var owned = !!rar;
    var copies = owned ? (entry.copies || 1) : 0;
    var right = owned
      ? '<span class="kp-rar"><span>' + esc(rarityLabel(rar)) + '</span><i aria-hidden="true">' + gems(rar) + '</i></span>'
      : '<span class="kp-seal" aria-hidden="true">词</span>';
    var label = word.hanzi + ' ' + word.pinyin + (owned ? ' — ' + rarityLabel(rar) + ' ×' + copies : '');
    var spark = owned && rar.id === 'diamond' ? '<span class="kp-spark" aria-hidden="true"></span>' : '';
    return '<button type="button" class="kp-card ' + (owned ? 'is-owned' + rarityClass(rar) : 'kp-base') + '"' +
      ' data-kp-card="' + esc(word.id) + '" aria-label="' + esc(label) + '">' +
      '<span class="kp-inner">' +
      '<span class="kp-headrow"><span class="kp-lv">HSK ' + word.level + '</span>' + right + '</span>' +
      '<span class="kp-art">' +
      '<span class="kp-hanzi ' + hanziClass(word.hanzi) + '">' + esc(word.hanzi) + '</span>' +
      '<span class="kp-py">' + esc(word.pinyin) + '</span>' +
      '</span>' +
      '<span class="kp-gloss">' + esc(gloss(word)) + '</span>' +
      '<span class="kp-foot"><span class="kp-no">' + pad3(index + 1) + ' / ' + total + '</span>' +
      (owned ? '<span class="kp-copies">×' + copies + '</span>' : '') +
      '</span>' +
      '</span>' +
      (owned ? '<span class="kp-sheen" aria-hidden="true"></span><span class="kp-holo" aria-hidden="true"></span>' + spark : '') +
      '</button>';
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

    var right = owned
      ? '<span class="kp-rar"><span>' + esc(rarityLabel(rar)) + '</span>' +
        '<i aria-hidden="true">' + gems(rar) + '</i><em>×' + copies + '</em></span>'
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

  function render() {
    view = view || document.getElementById('albumView');
    if (!view) return;
    var state0 = KP.cards.load();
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
      return cardMarkup(w, KP.cards.entry(state0, w.id), i, list.length);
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
      '<div class="kp-tabs" role="tablist" aria-label="HSK">' + tabs + '</div>' +
      '<section class="kp-progress" aria-live="polite">' +
      '<div class="kp-prog-top"><span>HSK ' + level + '</span><b>' + stats[level].owned + ' / ' + stats[level].total + '</b></div>' +
      '<div class="kp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
      '</section>' +
      '<div class="kp-grid">' + cards + '</div>' +
      '<div class="kp-more">' + more + '</div>' +
      '</div>' +
      (state.modalId ? detailMarkupById(state0) : '');

    if (state.modalId) wireModal();
  }

  function detailMarkupById(state0) {
    var word = KP.VOCAB.filter(function (w) { return w.id === state.modalId; })[0];
    if (!word) return '';
    return detailMarkup(word, KP.cards.entry(state0, word.id));
  }

  function wireModal() {
    var modal = view.querySelector('[data-kp-modal]');
    if (!modal) return;
    var close = modal.querySelector('[data-kp-close]');
    if (close) close.focus({ preventScroll: true });
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-kp-close]')) closeModal();
    });
  }

  function openModal(id) {
    state.lastFocusId = id;
    state.modalId = id;
    render();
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

  function onKey(e) {
    if (e.key === 'Escape' && state.modalId) {
      e.preventDefault();
      closeModal();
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
    var card = e.target.closest('[data-kp-card]');
    if (card) { openModal(card.getAttribute('data-kp-card')); return; }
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
    }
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
  KP.stop = function () { state.modalId = null; };
  KP.homeSummary = homeSummary;
  KP.syncHome = syncHome;
  KP.grant = function (wordId, rarityId) {
    var got = KP.cards.grant(wordId, rarityId);
    if (got) { render(); syncHome(); }
    return got;
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window.KP);
