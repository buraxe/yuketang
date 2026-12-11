/* 鱼课堂 — album vocabulary.
   Built from data/yu-data.js so the words are never duplicated: the album and
   鱼老师 read the same 978 HSK 1–3 entries. */
(function (KP) {
  'use strict';

  var data = window.YU_DATA;
  var source = data && Array.isArray(data.v) ? data.v : [];

  KP.VOCAB = source.map(function (w) {
    return {
      id: w.l + '-' + w.s,
      level: w.l,
      hanzi: w.s,
      trad: w.t && w.t !== w.s ? w.t : '',
      pinyin: w.p || '',
      numbered: w.n || '',
      pos: w.pos || '',
      en: w.m || '',
      tr: w.tr || '',
      classifier: w.c || '',
    };
  });

  KP.byLevel = { 1: [], 2: [], 3: [] };
  KP.vocabById = {};
  KP.VOCAB.forEach(function (w) {
    KP.vocabById[w.id] = w;
    (KP.byLevel[w.level] = KP.byLevel[w.level] || []).push(w);
  });

  KP.counts = {};
  Object.keys(KP.byLevel).forEach(function (level) {
    KP.counts[level] = KP.byLevel[level].length;
  });

  KP.totalWords = KP.VOCAB.length;
})(window.KP);
