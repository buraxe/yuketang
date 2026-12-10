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

  function cardMarkup(word, entry) {
    var rar = entry ? KP.rarity(entry.rarity) : null;
    var owned = !!rar;
    var copies = owned && entry.copies > 1 ? '<span class="kp-copies">×' + entry.copies + '</span>' : '';
    var foot = owned
      ? '<span class="kp-card-foot"><i class="kp-dot"></i>' + esc(rarityLabel(rar)) + '</span>'
      : '';
    var label = word.hanzi + ' ' + word.pinyin + (owned ? ' — ' + rarityLabel(rar) : '');
    return '<button type="button" class="kp-card' + (owned ? ' is-owned' + rarityClass(rar) : '') + '"' +
      ' data-kp-card="' + esc(word.id) + '" aria-label="' + esc(label) + '">' +
      '<span class="kp-card-hanzi">' + esc(word.hanzi) + '</span>' +
      '<span class="kp-card-pinyin">' + esc(word.pinyin) + '</span>' +
      foot + copies +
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
    var facts = [];
    function fact(label, value) {
      if (value) facts.push('<div class="kp-fact"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>');
    }
    fact(S('albumMeaningTr', 'Türkçe'), word.tr);
    fact(S('albumMeaningEn', 'English'), word.en);
    fact(S('albumClassifier', '量词'), word.classifier);
    fact(S('albumTraditional', '繁体'), word.trad);
    fact(S('albumPinyinNumbered', '数字拼音'), word.numbered);
    fact(S('albumPos', '词性'), word.pos);

    var status = owned
      ? rarityLabel(rar) + (entry.copies > 1 ? ' ×' + entry.copies : '')
      : S('albumNotOwned', '还没有这张卡');
    if (owned) facts.unshift('<div class="kp-fact kp-fact-status"><dt>' + esc(S('albumRarity', '稀有度')) + '</dt><dd>' + esc(status) + '</dd></div>');

    return '<div class="kp-modal" data-kp-modal>' +
      '<div class="kp-sheet' + (owned ? rarityClass(rar) : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(word.hanzi) + '">' +
      '<button type="button" class="kp-close" data-kp-close aria-label="' + esc(S('albumClose', '关闭')) + '">×</button>' +
      '<div class="kp-face">' +
      '<span class="kp-face-hanzi">' + esc(word.hanzi) + '</span>' +
      (word.trad ? '<span class="kp-face-trad">' + esc(word.trad) + '</span>' : '') +
      '<span class="kp-face-pinyin">' + esc(word.pinyin) + '</span>' +
      '<span class="kp-face-meta">HSK ' + word.level + (owned ? ' · ' + esc(rarityLabel(rar)) : '') + '</span>' +
      '</div>' +
      (owned ? '' : '<p class="kp-hint">' + esc(S('albumEmptyHint', '')) + '</p>') +
      '<dl class="kp-facts">' + facts.join('') + '</dl>' +
      '</div></div>';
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

    var cards = slice.map(function (w) {
      return cardMarkup(w, KP.cards.entry(state0, w.id));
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
