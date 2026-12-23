/* 鱼课堂 — word mini games (ported from the HSK trading-card game).
   Played with the same HSK 1–3 words as 我的卡册. Every answer is shown on the
   card you own (rarity frame included); rewards are pearls in the shared
   wallet, never packs. All classes are kp-wg- prefixed. */
(function (KP) {
  'use strict';

  var YU = window.YU || null;
  var view = null;
  var session = null;
  var state = { level: 0 };

  var QUESTIONS = 10;
  var TIME_PER_Q = 15;
  var MIN_TIME = 3;
  var DAILY_BONUS = 50;
  var MEM_PAIRS = 6;
  var LIVES = 3;
  var LEVEL_RATE = { 1: 3, 2: 4, 3: 6 };

  /* Curated look-alike character groups (from the HSK TCG, HSK 1–3 chars). */
  var LOOKALIKE = [
    { t: '木', p: 'mù', c: ['木', '林', '森', '本', '未', '末', '术', '禾'] },
    { t: '人', p: 'rén', c: ['人', '入', '八', '个', '大', '太', '天', '久'] },
    { t: '大', p: 'dà', c: ['大', '太', '天', '夫', '犬', '尖', '头'] },
    { t: '口', p: 'kǒu', c: ['口', '日', '中', '田', '由', '甲', '申', '白'] },
    { t: '日', p: 'rì', c: ['日', '目', '白', '百', '自', '曰', '旦'] },
    { t: '白', p: 'bái', c: ['白', '百', '自', '日', '目', '的'] },
    { t: '上', p: 'shàng', c: ['上', '土', '士', '工', '干', '王', '止', '正'] },
    { t: '中', p: 'zhōng', c: ['中', '口', '日', '田', '由', '甲', '申', '串'] },
    { t: '了', p: 'le', c: ['了', '子', '丁', '下', '才', '寸'] },
    { t: '儿', p: 'ér', c: ['儿', '几', '九', '丸', '凡', '风'] },
    { t: '生', p: 'shēng', c: ['生', '主', '王', '玉', '丰', '牛', '午', '干'] },
    { t: '月', p: 'yuè', c: ['月', '朋', '明', '用', '甩'] },
    { t: '水', p: 'shuǐ', c: ['水', '永', '冰', '泳', '泉', '承'] },
    { t: '火', p: 'huǒ', c: ['火', '灭', '灰', '灯', '伙', '灾'] }
  ];

  function S(key, fallback) {
    if (YU && YU.S && YU.S[key] != null) return YU.S[key];
    return fallback;
  }

  function tri(tr, en, zh) {
    if (YU && typeof YU.tri === 'function') return YU.tri(tr, en, zh);
    return tr;
  }

  function lang() {
    try { return (YU && YU.getLang && YU.getLang()) || 'zh'; } catch (e) { return 'zh'; }
  }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function rate(level) { return LEVEL_RATE[level] || LEVEL_RATE[1]; }
  function streakBonus(level) { return Math.max(1, Math.round(rate(level) / 3)); }

  function pool(level) {
    var p = (KP.byLevel && KP.byLevel[level]) || [];
    return p.length >= 8 ? p : (KP.VOCAB || p);
  }

  function shuffle(arr, rnd) {
    var a = arr.slice();
    var r = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function uniq(list) {
    var seen = {};
    return list.filter(function (x) {
      if (!x || seen[x]) return false;
      seen[x] = true;
      return true;
    });
  }

  /* The meaning in the current UI language. Chinese has no Chinese gloss bank,
     so it uses the English gloss (the card shows the traditional form). */
  function gloss(w) {
    if (!w) return '';
    var l = lang();
    if (l === 'en' || l === 'zh') return w.en || w.tr || '';
    return w.tr || w.en || '';
  }

  function wordLine(w) {
    if (!w) return '';
    var g = gloss(w);
    return w.hanzi + (w.pinyin ? ' ' + w.pinyin : '') + (g ? ' — ' + g : '');
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashCode(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    return h;
  }

  var MODES = [
    {
      id: 'meaning', icon: '义',
      name: function () { return tri('Anlamı seç', 'Pick the meaning', '选释义'); },
      desc: function () { return tri('Kelimenin anlamını dört seçenekten bul. 10 soru, 3 can.', 'Choose the meaning from four options. 10 questions, 3 lives.', '从四个选项中选出释义。10 题，3 条命。'); }
    },
    {
      id: 'pinyin', icon: '音',
      name: function () { return tri('Pinyin seç', 'Pick the pinyin', '选拼音'); },
      desc: function () { return tri('Kartta pinyin gizli; doğru okunuşu seç. 10 soru, 3 can.', 'Pinyin is hidden on the card; choose the right reading. 10 questions, 3 lives.', '卡片上不显示拼音，选出正确读音。10 题，3 条命。'); }
    },
    {
      id: 'reverse', icon: '逆',
      name: function () { return tri('Ters çevir', 'Reverse', '看义选字'); },
      desc: function () { return tri('Anlamı gör, doğru karakteri seç. 10 soru, 3 can.', 'See the meaning and pick the characters. 10 questions, 3 lives.', '看释义，选出正确的汉字。10 题，3 条命。'); }
    },
    {
      id: 'survival', icon: '战',
      name: function () { return tri('Hayatta kal', 'Survival', '生存模式'); },
      desc: function () { return tri('Süre her doğru cevapta kısalır. 3 canla kaç doğru yapabilirsin?', 'The timer shrinks with every correct answer. How far can you go with 3 lives?', '每答对一题时间变短。3 条命你能答对多少？'); }
    },
    {
      id: 'daily', icon: '日',
      name: function () { return tri('Günlük görev', 'Daily challenge', '每日挑战'); },
      desc: function () { return tri('Günde bir kez 10 karışık soru; hepsini bitirirsen +50 inci.', 'Once a day, 10 mixed questions; finish them all for +50 pearls.', '每天一次 10 道混合题，全部完成 +50 珍珠。'); }
    },
    {
      id: 'memory', icon: '忆',
      name: function () { return tri('Hafıza', 'Memory', '记忆配对'); },
      desc: function () { return tri('6 kelimeyi anlamlarıyla eşleştir. Her çift inci kazandırır.', 'Match 6 words with their meanings. Every pair pays pearls.', '把 6 个词和释义配对，每对都有珍珠。'); }
    },
    {
      id: 'hunt', icon: '猎',
      name: function () { return tri('Kelime avı', 'Character hunt', '找汉字'); },
      desc: function () { return tri('Pinyin verilen karakteri benzerlerinin arasından bul. 3 can.', 'Find the character for the given pinyin among look-alikes. 3 lives.', '根据拼音在相似字中找出正确的汉字。3 条命。'); }
    },
    {
      id: 'fillblank', icon: '填',
      name: function () { return tri('Boşluk doldurma', 'Fill in the blank', '填空'); },
      desc: function () { return tri('Ders diyaloğundaki cümlede boşluğa uygun kelimeyi seç.', 'Pick the right word for the blank in a lesson dialogue line.', '选出合适的词填进课文对话的空格。'); }
    }
  ];

  function modeById(id) {
    for (var i = 0; i < MODES.length; i++) if (MODES[i].id === id) return MODES[i];
    return null;
  }

  function modeTitle(id) {
    var m = modeById(id);
    if (m) return m.name();
    if (id === 'daily') return tri('Günlük görev', 'Daily challenge', '每日挑战');
    return tri('Kelime oyunu', 'Word game', '词语游戏');
  }

  /* ---------- question builders ---------- */

  function optionSet(correct, values, rnd) {
    var out = [correct];
    var rest = shuffle(uniq(values.filter(function (v) { return v && v !== correct; })), rnd);
    for (var i = 0; i < rest.length && out.length < 4; i++) out.push(rest[i]);
    return shuffle(out, rnd);
  }

  function makeQuestion(kind, level, word, rnd) {
    var list = pool(level);
    var r = rnd || Math.random;
    var w = word || list[Math.floor(r() * list.length)];
    var others = list.filter(function (x) { return x.id !== w.id; });
    var q = { kind: kind, word: w, level: level };
    if (kind === 'pinyin') {
      q.correct = w.pinyin;
      q.options = optionSet(q.correct, others.map(function (x) { return x.pinyin; }), rnd);
    } else if (kind === 'reverse') {
      q.correct = w.hanzi;
      q.options = optionSet(q.correct, others.map(function (x) { return x.hanzi; }), rnd);
    } else {
      q.kind = 'meaning';
      q.correct = gloss(w);
      q.options = optionSet(q.correct, others.map(function (x) { return gloss(x); }), rnd);
    }
    if (!q.correct || q.options.length < 2) return makeQuestion('pinyin', level, w, rnd);
    return q;
  }

  function buildQuestions(mode, level, rnd) {
    var list = pool(level);
    if (mode === 'daily') {
      var r = rnd || mulberry32(hashCode(today()));
      var words = shuffle(list, r).slice(0, QUESTIONS);
      var kinds = shuffle(['meaning', 'pinyin', 'reverse'], r);
      return words.map(function (w, i) { return makeQuestion(kinds[i % kinds.length], level, w, r); });
    }
    var kind = mode === 'pinyin' ? 'pinyin' : mode === 'reverse' ? 'reverse' : 'meaning';
    return shuffle(list, rnd).slice(0, QUESTIONS).map(function (w) {
      return makeQuestion(kind, level, w, rnd);
    });
  }

  /* Fill-in-the-blank from the HSK lesson dialogues (same HSK 1–3 data). */
  function buildFillBlank(level) {
    var data = window.YU_DATA;
    var lessons = data && Array.isArray(data.lessons) ? data.lessons : [];
    var vocab = (KP.byLevel && KP.byLevel[level]) || [];
    var byLen = vocab.slice().sort(function (a, b) { return b.hanzi.length - a.hanzi.length; });
    var out = [];
    var seen = {};
    for (var i = 0; i < lessons.length; i++) {
      var L = lessons[i];
      if (!L || L.l !== level || !Array.isArray(L.dialog)) continue;
      for (var j = 0; j < L.dialog.length; j++) {
        var line = L.dialog[j];
        if (!line || !line.zh || line.zh.length < 4) continue;
        var pick = null;
        for (var k = 0; k < byLen.length; k++) {
          if (line.zh.indexOf(byLen[k].hanzi) >= 0) { pick = byLen[k]; break; }
        }
        if (!pick) continue;
        var text = line.zh.replace(pick.hanzi, '____');
        if (text.indexOf('____') < 0 || seen[text]) continue;
        seen[text] = 1;
        var wrongs = shuffle(vocab.filter(function (w) {
          return w.id !== pick.id && w.hanzi !== pick.hanzi;
        })).slice(0, 3).map(function (w) { return w.hanzi; });
        if (uniq(wrongs).length < 3) continue;
        out.push({
          kind: 'fillblank', level: level, word: pick, answer: pick.hanzi,
          correct: pick.hanzi, text: text, line: line,
          options: shuffle([pick.hanzi].concat(uniq(wrongs).slice(0, 3)))
        });
      }
    }
    return shuffle(out).slice(0, QUESTIONS);
  }

  /* ---------- feedback ---------- */

  function tickDaily() {
    try {
      if (KP.profile && KP.profile.tickDaily) KP.profile.tickDaily();
    } catch (e) { /* storage unavailable */ }
  }

  function feedbackFor(q, ok) {
    var head;
    if (q.kind === 'fillblank') {
      var full = q.line && q.line.zh ? q.line.zh : '';
      var tr = lang() === 'en' ? (q.line && q.line.en) || ''
        : lang() === 'zh' ? ''
          : (q.line && q.line.tr) || '';
      head = ok
        ? tri('Doğru! ', 'Correct! ', '对了！')
        : tri('Doğru cevap: ', 'Answer: ', '正确答案：') + q.answer + ' · ';
      return head + full + (tr ? ' — ' + tr : '');
    }
    if (ok) return tri('Doğru! ', 'Correct! ', '对了！') + wordLine(q.word);
    if (q.kind === 'meaning') return tri('Doğru cevap: ', 'Answer: ', '正确答案：') + wordLine(q.word);
    return tri('Doğru cevap: ', 'Answer: ', '正确答案：') + q.correct + ' — ' + wordLine(q.word);
  }

  /* ---------- shared shell ---------- */

  function crumb(mode, level) {
    return '<nav class="crumb"><button type="button" class="crumb-back" data-wg-act="back">' +
      esc(S('gameTitle', 'Oyunlar')) + '</button><span>' + esc(modeTitle(mode)) +
      ' · HSK ' + level + '</span></nav>';
  }

  function hearts(n) {
    var s = '';
    for (var i = 0; i < LIVES; i++) s += i < n ? '♥' : '♡';
    return '<span class="kp-wg-hearts" role="img" aria-label="' +
      esc(tri(n + ' can', n + ' lives', n + ' 条命')) + '">' + s + '</span>';
  }

  function hudHTML(s) {
    if (s.mode === 'memory') {
      return '<div class="kp-wg-hud">' +
        '<span class="kp-wg-prog">' + esc(tri(s.matched + ' / ' + s.pairs + ' eşleşme', s.matched + ' / ' + s.pairs + ' pairs', s.matched + ' / ' + s.pairs + ' 对')) + '</span>' +
        '<span>' + esc(tri('Hamle', 'Moves', '步数')) + ' <b>' + s.moves + '</b></span>' +
        '<span class="kp-wg-pearls">◈ <b>' + s.pearls + '</b></span></div>';
    }
    var prog = '';
    if (s.mode === 'survival') prog = '#' + (s.i + 1);
    else if (s.mode === 'hunt') prog = '';
    else prog = (s.i + 1) + ' / ' + s.questions.length;
    return '<div class="kp-wg-hud">' + hearts(s.lives) +
      (s.streak > 0 ? '<span class="kp-wg-streak">🔥 ' + s.streak + '</span>' : '') +
      (prog ? '<span class="kp-wg-prog">' + esc(prog) + '</span>' : '<span class="kp-wg-prog"></span>') +
      '<span class="kp-wg-pearls">◈ <b>' + s.pearls + '</b></span></div>';
  }

  function paintHud() {
    if (!view || !session) return;
    var el = view.querySelector('[data-wg="hud"]');
    if (el) el.innerHTML = hudHTML(session);
  }

  function setFb(text, ok) {
    if (!view) return;
    var fb = view.querySelector('[data-wg="fb"]');
    if (!fb) return;
    fb.textContent = text || '';
    fb.className = 'kp-wg-fb' + (text ? (ok ? ' is-ok' : ' is-bad') : '');
  }

  function clearTimer() {
    if (session && session.timer) { clearInterval(session.timer); session.timer = null; }
  }

  function clearTimeout_() {
    if (session && session.timeout) { clearTimeout(session.timeout); session.timeout = null; }
  }

  /* ---------- main quiz loop (meaning / pinyin / reverse / survival / daily / fillblank) ---------- */

  function startTimer() {
    clearTimer();
    var s = session;
    if (!s || !s.timed || s.done || s.mode === 'memory' || s.mode === 'hunt') return;
    s.timeLeft = s.timePerQ;
    var fill = view.querySelector('.kp-wg-timer i');
    if (fill) fill.style.width = '100%';
    s.timer = setInterval(function () {
      if (session !== s || s.done || s.locked) { clearTimer(); return; }
      s.timeLeft -= 0.1;
      if (fill) fill.style.width = Math.max(0, (s.timeLeft / s.timePerQ) * 100).toFixed(1) + '%';
      if (s.timeLeft <= 0) { clearTimer(); timeout(); }
    }, 100);
  }

  function showQuestion() {
    var s = session;
    if (!s || s.done) { return; }
    clearTimer();
    clearTimeout_();
    if (s.mode !== 'fillblank' && s.mode !== 'memory' && s.mode !== 'hunt' && s.lives <= 0) { finish(); return; }
    if (s.mode === 'survival') {
      while (s.questions.length <= s.i) {
        s.questions.push(makeQuestion('meaning', s.level));
      }
    }
    var q = s.questions[s.i];
    if (!q) { finish(); return; }
    s.q = q;
    s.locked = false;

    var body = '';
    var hint = '';
    var optsCls = 'kp-wg-opts';
    var isPy = q.kind === 'pinyin';
    if (q.kind === 'fillblank') {
      hint = tri('Boşluğa uygun kelimeyi seç', 'Choose the word for the blank', '选出合适的词填空');
      optsCls += ' kp-wg-opts-hanzi';
      body = '<div class="kp-wg-stage"><p class="kp-wg-sentence" lang="zh">' +
        esc(q.text) + '</p></div>';
    } else if (q.kind === 'reverse') {
      hint = tri('Karakteri seç', 'Choose the characters', '选择汉字');
      optsCls += ' kp-wg-opts-hanzi';
      body = '<div class="kp-wg-stage"><div class="kp-wg-prompt kp-wg-prompt-text">' +
        esc(gloss(q.word)) + '</div></div>';
    } else {
      hint = isPy
        ? tri('Pinyin seç', 'Choose the pinyin', '选择拼音')
        : tri('Anlamı seç', 'Choose the meaning', '选择释义');
      // The owned card (rarity frame) is the prompt for meaning / pinyin questions.
      var cardHTML = typeof KP.flashcard === 'function' ? KP.flashcard(q.word.id) : '';
      if (!cardHTML) cardHTML = '<div class="kp-wg-card"><div class="kp-wg-prompt" lang="zh">' +
        esc(q.word.hanzi) + '</div></div>';
      /* The pinyin is visually hidden; keep it out of the spoken label too. */
      if (isPy) cardHTML = cardHTML.replace(/aria-label="[^"]*"/, 'aria-label="' + esc(q.word.hanzi) + '"');
      body = '<div class="kp-wg-stage' + (isPy ? ' kp-wg-hidepy' : '') + '">' +
        '<div class="kp-wg-cardwrap">' + cardHTML + '</div></div>';
    }

    view.innerHTML = '<div class="mini-shell kp-wg">' +
      crumb(s.mode, s.level) +
      '<div data-wg="hud">' + hudHTML(s) + '</div>' +
      '<div class="kp-wg-timer" aria-hidden="true"><i></i></div>' +
      body +
      '<p class="kp-wg-ask">' + esc(hint) + '</p>' +
      '<div class="' + optsCls + '">' +
      q.options.map(function (o, k) {
        return '<button type="button" class="kp-wg-opt" data-wg-opt="' + k + '">' + esc(o) + '</button>';
      }).join('') +
      '</div>' +
      '<p class="kp-wg-fb" data-wg="fb" aria-live="polite"></p>' +
      '</div>';
    startTimer();
  }

  function handlePick(k) {
    var s = session;
    if (!s || s.locked || s.done || !s.q) return;
    s.locked = true;
    clearTimer();
    var q = s.q;
    var ok = q.options[k] === q.correct;
    s.answered = (s.answered || 0) + 1;
    var opts = view.querySelectorAll('.kp-wg-opt');
    opts.forEach(function (b, j) {
      b.disabled = true;
      if (q.options[j] === q.correct) b.classList.add('is-ok');
      else if (j === k && !ok) b.classList.add('is-bad');
    });
    if (ok) {
      s.correct++;
      s.streak++;
      if (s.streak > s.bestStreak) s.bestStreak = s.streak;
      s.pearls += rate(s.level) + (s.streak >= 3 ? streakBonus(s.level) : 0);
      if (s.mode === 'survival') s.timePerQ = Math.max(MIN_TIME, s.timePerQ * 0.95);
      tickDaily();
    } else {
      s.lives--;
      s.streak = 0;
    }
    paintHud();
    setFb(feedbackFor(q, ok), ok);
    var wait = ok ? 750 : 1250;
    s.timeout = setTimeout(function () {
      if (session !== s || s.done) return;
      if (s.lives <= 0) { finish(); return; }
      s.i++;
      showQuestion();
    }, wait);
  }

  function timeout() {
    var s = session;
    if (!s || s.locked || s.done || !s.q) return;
    s.locked = true;
    clearTimer();
    s.lives--;
    s.streak = 0;
    s.answered = (s.answered || 0) + 1;
    var q = s.q;
    var opts = view.querySelectorAll('.kp-wg-opt');
    opts.forEach(function (b, j) {
      b.disabled = true;
      if (q.options[j] === q.correct) b.classList.add('is-ok');
    });
    paintHud();
    setFb(tri('Süre doldu! Doğru cevap: ', 'Time is up! Answer: ', '时间到！正确答案：') +
      q.correct + ' — ' + wordLine(q.word), false);
    s.timeout = setTimeout(function () {
      if (session !== s || s.done) return;
      if (s.lives <= 0) { finish(); return; }
      s.i++;
      showQuestion();
    }, 1300);
  }

  /* ---------- memory ---------- */

  function tileText(t) {
    var w = KP.vocabById ? KP.vocabById[t.wordId] : null;
    if (!w) return '';
    return t.face === 'hanzi' ? w.hanzi : gloss(w);
  }

  function renderMemory() {
    var s = session;
    if (!s || s.done) return;
    var grid = s.tiles.map(function (t, idx) {
      var text = tileText(t);
      var flipped = !!s.flipped[idx];
      var matched = !!s.matchedSet[idx];
      return '<button type="button" class="kp-wg-tile' + (flipped ? ' is-flipped' : '') +
        (matched ? ' is-matched' : '') + '" data-wg-tile="' + idx + '"' +
        (matched ? ' disabled' : '') +
        ' aria-label="' + esc(tri('Kart', 'Card', '卡片')) + ' ' + (idx + 1) + '">' +
        '<span class="kp-wg-tile-in">' +
        '<span class="kp-wg-tile-back" aria-hidden="true">?</span>' +
        '<span class="kp-wg-tile-face' + (t.face === 'hanzi' ? ' is-hanzi' : '') + '"' +
        (flipped ? '' : ' aria-hidden="true"') + '>' + esc(text) + '</span>' +
        '</span></button>';
    }).join('');
    view.innerHTML = '<div class="mini-shell kp-wg">' +
      crumb('memory', s.level) +
      '<div data-wg="hud">' + hudHTML(s) + '</div>' +
      '<div class="kp-wg-mem" role="group" aria-label="' + esc(modeTitle('memory')) + '">' + grid + '</div>' +
      '<p class="kp-wg-fb" data-wg="fb" aria-live="polite"></p></div>';
  }

  function onMemoryTile(btn, idx) {
    var s = session;
    if (!s || s.mode !== 'memory' || s.lock || s.done) return;
    if (s.matchedSet[idx] || s.flipped[idx]) return;
    s.flipped[idx] = 1;
    btn.classList.add('is-flipped');
    var face = btn.querySelector('.kp-wg-tile-face');
    if (face) face.removeAttribute('aria-hidden');
    if (s.first === null) { s.first = idx; return; }
    var firstIdx = s.first;
    s.first = null;
    s.moves++;
    s.lock = true;
    paintHud();
    var a = s.tiles[firstIdx], b = s.tiles[idx];
    if (a.wordId === b.wordId) {
      s.timeout = setTimeout(function () {
        if (session !== s || s.done) return;
        delete s.flipped[firstIdx];
        delete s.flipped[idx];
        s.matchedSet[firstIdx] = 1;
        s.matchedSet[idx] = 1;
        s.matched++;
        s.correct = s.matched;
        s.pearls = rate(s.level) * s.matched;
        s.streak = s.matched;
        if (s.matched > s.bestStreak) s.bestStreak = s.matched;
        tickDaily();
        s.lock = false;
        renderMemory();
        var fb = view.querySelector('[data-wg="fb"]');
        if (fb) {
          var w = KP.vocabById ? KP.vocabById[a.wordId] : null;
          fb.textContent = tri('Eşleşti! ', 'A pair! ', '配对成功！') + wordLine(w);
          fb.className = 'kp-wg-fb is-ok';
        }
        if (s.matched >= s.pairs) { finish(); }
      }, 380);
    } else {
      s.timeout = setTimeout(function () {
        if (session !== s || s.done) return;
        delete s.flipped[firstIdx];
        delete s.flipped[idx];
        s.lock = false;
        renderMemory();
      }, 900);
    }
  }

  /* ---------- character hunt ---------- */

  function renderHunt() {
    var s = session;
    if (!s || s.done || !s.hunt) return;
    view.innerHTML = '<div class="mini-shell kp-wg">' +
      crumb('hunt', s.level) +
      '<div data-wg="hud">' + hudHTML(s) + '</div>' +
      '<div class="kp-wg-stage"><div class="kp-wg-prompt kp-wg-pinyin" lang="zh">' +
      esc(s.hunt.pinyin) + '</div></div>' +
      '<p class="kp-wg-ask">' + esc(tri('Bu pinyin hangi karakter?', 'Which character has this pinyin?', '这个拼音是哪个字？')) + '</p>' +
      '<div class="kp-wg-hunt">' +
      s.hunt.chars.map(function (ch, k) {
        return '<button type="button" class="kp-wg-hunt-char" data-wg-hunt="' + k + '" lang="zh">' +
          esc(ch) + '</button>';
      }).join('') +
      '</div>' +
      '<p class="kp-wg-fb" data-wg="fb" aria-live="polite"></p></div>';
  }

  function nextHunt() {
    var s = session;
    if (!s || s.done) return;
    clearTimeout_();
    if (s.lives <= 0) { finish(); return; }
    s.lock = false;
    var g = LOOKALIKE[Math.floor(Math.random() * LOOKALIKE.length)];
    s.hunt = { target: g.t, pinyin: g.p, chars: shuffle(g.c) };
    renderHunt();
  }

  function onHuntPick(btn, k) {
    var s = session;
    if (!s || s.mode !== 'hunt' || s.lock || s.done) return;
    s.lock = true;
    clearTimeout_();
    var ch = s.hunt.chars[k];
    var all = view.querySelectorAll('.kp-wg-hunt-char');
    all.forEach(function (b) { b.disabled = true; });
    if (ch === s.hunt.target) {
      s.correct++;
      s.score++;
      s.streak++;
      if (s.streak > s.bestStreak) s.bestStreak = s.streak;
      s.pearls += rate(s.level) + (s.streak >= 3 ? streakBonus(s.level) : 0);
      btn.classList.add('is-ok');
      tickDaily();
      paintHud();
      setFb(tri('Doğru! ', 'Correct! ', '对了！') + s.hunt.target + ' ' + s.hunt.pinyin, true);
      s.timeout = setTimeout(function () {
        if (session === s && !s.done) { s.i++; nextHunt(); }
      }, 450);
    } else {
      s.lives--;
      s.streak = 0;
      btn.classList.add('is-bad');
      all.forEach(function (b) {
        if (b.textContent === s.hunt.target) b.classList.add('is-ok');
      });
      paintHud();
      setFb(tri('Doğru cevap: ', 'Answer: ', '正确答案：') + s.hunt.target + ' ' + s.hunt.pinyin, false);
      s.timeout = setTimeout(function () {
        if (session === s && !s.done) { s.i++; nextHunt(); }
      }, 900);
    }
  }

  /* ---------- results ---------- */

  function showResults() {
    var s = session;
    if (!s) return;
    clearTimer();
    clearTimeout_();
    var isSurv = s.mode === 'survival';
    var isHunt = s.mode === 'hunt';
    var isMem = s.mode === 'memory';
    var total = s.total || 0;
    var line;
    if (isMem) {
      line = tri(s.matched + ' eşleşme · ' + s.moves + ' hamle', s.matched + ' pairs · ' + s.moves + ' moves', s.matched + ' 对 · ' + s.moves + ' 步');
    } else if (s.mode === 'fillblank') {
      line = tri(s.correct + ' / ' + s.questions.length + ' doğru', s.correct + ' / ' + s.questions.length + ' correct', '答对 ' + s.correct + ' / ' + s.questions.length + ' 题');
    } else if (isSurv || isHunt) {
      line = tri(s.correct + ' doğru', s.correct + ' correct', '答对 ' + s.correct + ' 题');
    } else {
      line = tri(s.correct + ' / ' + s.questions.length + ' doğru', s.correct + ' / ' + s.questions.length + ' correct', '答对 ' + s.correct + ' / ' + s.questions.length + ' 题');
    }
    var again = s.mode === 'daily' ? '' :
      '<button class="btn big" type="button" data-wg-act="again">' + esc(tri('Tekrar oyna', 'Play again', '再玩一次')) + '</button>';
    view.innerHTML = '<div class="mini-shell kp-wg">' +
      crumb(s.mode, s.level) +
      '<section class="kp-wg-done">' +
      '<span class="kp-wg-done-ico" aria-hidden="true">◈</span>' +
      '<h2>' + esc(line) + '</h2>' +
      '<p class="kp-wg-earned">+' + total + ' ◈</p>' +
      (s.bonus ? '<p class="kp-wg-bonus">' + esc(tri('Günlük bonus +' + s.bonus, 'Daily bonus +' + s.bonus, '每日奖励 +' + s.bonus)) + '</p>' : '') +
      (s.mode === 'daily' && !s.bonus ? '<p class="kp-wg-sub">' + esc(dailyDoneToday()
        ? tri('Bugünkü günlük bonus zaten alındı; yarın yeni sorularla tekrar gel.', "Today's daily bonus was already claimed; come back tomorrow for new questions.", '今天的每日奖励已领取，明天再来吧。')
        : tri('Günlük bonusu almak için 10 sorunun hepsini cevapla.', 'Answer all 10 questions to earn the daily bonus.', '答完 10 题即可领取每日奖励。')) + '</p>' : '') +
      (!isMem && s.bestStreak > 0 ? '<p class="kp-wg-sub">' + esc(tri('En iyi seri: ' + s.bestStreak, 'Best streak: ' + s.bestStreak, '最佳连击：' + s.bestStreak)) + '</p>' : '') +
      '<div class="kp-wg-actions">' + again +
      '<button class="btn ghost" type="button" data-wg-act="back">' + esc(tri('Başka oyun', 'Another game', '换一个游戏')) + '</button>' +
      '</div></section></div>';
  }

  function finish() {
    var s = session;
    if (!s || s.done) return;
    s.done = true;
    clearTimer();
    clearTimeout_();
    var bonus = 0;
    if (s.mode === 'daily' && (s.answered || 0) >= s.questions.length && !dailyDoneToday()) {
      bonus = DAILY_BONUS;
      try { if (KP.profile && KP.profile.markDailyGame) KP.profile.markDailyGame(); } catch (e) { /* ignore */ }
    }
    var total = s.pearls + bonus;
    s.bonus = bonus;
    s.total = total;
    if (total > 0) {
      try { if (KP.profile && KP.profile.addPearls) KP.profile.addPearls(total); } catch (e) { /* storage unavailable */ }
    }
    showResults();
  }

  /* ---------- session start / stop ---------- */

  function stop() {
    clearTimer();
    clearTimeout_();
    session = null;
  }

  /* ---------- hidden dev tool hooks ---------- */

  function devInfo() {
    var s = session;
    if (!s || s.done) return null;
    var canCorrect = false;
    if (s.mode === 'hunt') canCorrect = !s.lock && !!s.hunt;
    else if (s.mode !== 'memory') canCorrect = !s.locked && !!s.q;
    return {
      mode: s.mode,
      title: modeTitle(s.mode),
      canCorrect: canCorrect,
      canSkip: s.mode !== 'memory',
      canComplete: true
    };
  }

  function devCorrect() {
    var s = session;
    if (!s || s.done) return false;
    if (s.mode === 'memory') return false;
    if (s.mode === 'hunt') {
      if (s.lock || !s.hunt || !view) return false;
      var idx = s.hunt.chars.indexOf(s.hunt.target);
      var btn = idx >= 0 ? view.querySelector('[data-wg-hunt="' + idx + '"]') : null;
      if (idx < 0 || !btn) return false;
      onHuntPick(btn, idx);
      return true;
    }
    if (s.locked || !s.q) return false;
    var k = s.q.options.indexOf(s.q.correct);
    if (k < 0) return false;
    handlePick(k);
    return true;
  }

  function devSkip() {
    var s = session;
    if (!s || s.done || s.mode === 'memory') return false;
    clearTimer();
    clearTimeout_();
    s.locked = false;
    s.q = null;
    s.i++;
    if (s.mode === 'hunt') {
      nextHunt();
      return true;
    }
    showQuestion();
    return true;
  }

  function devComplete() {
    var s = session;
    if (!s || s.done) return false;
    finish();
    return true;
  }

  function start(mode, level) {
    stop();
    level = +level;
    if (!(level >= 1 && level <= 3)) level = state.level >= 1 && state.level <= 3 ? state.level : 1;
    state.level = level;
    var s = {
      mode: mode, level: level, lives: LIVES, correct: 0, score: 0, streak: 0, bestStreak: 0,
      pearls: 0, i: 0, locked: false, done: false, timePerQ: TIME_PER_Q, timed: true,
      questions: [], q: null, timer: null, timeout: null, total: 0, bonus: 0
    };
    session = s;
    if (mode === 'daily') {
      s.questions = buildQuestions('daily', level);
      showQuestion();
      return;
    }
    if (mode === 'survival') {
      s.questions = [];
      showQuestion();
      return;
    }
    if (mode === 'memory') {
      s.timed = false;
      s.pairs = MEM_PAIRS;
      s.matched = 0;
      s.moves = 0;
      s.first = null;
      s.lock = false;
      s.flipped = {};
      s.matchedSet = {};
      var words = shuffle(pool(level)).slice(0, MEM_PAIRS);
      var tiles = [];
      words.forEach(function (w) {
        tiles.push({ wordId: w.id, face: 'hanzi' });
        tiles.push({ wordId: w.id, face: 'gloss' });
      });
      s.tiles = shuffle(tiles);
      renderMemory();
      return;
    }
    if (mode === 'hunt') {
      s.timed = false;
      s.lives = LIVES;
      s.hunt = null;
      nextHunt();
      return;
    }
    if (mode === 'fillblank') {
      s.timed = false;
      s.questions = buildFillBlank(level);
      if (!s.questions.length) { finish(); return; }
      showQuestion();
      return;
    }
    s.questions = buildQuestions(mode, level);
    showQuestion();
  }

  function play(mode, level) {
    if (!modeById(mode)) mode = 'meaning';
    if (YU) {
      try { YU.leaveAll(); } catch (e) { /* older build */ }
      try { YU.showView('mini'); } catch (e) { /* older build */ }
    }
    view = document.getElementById('miniView');
    if (!view) return;
    view.onclick = onViewClick;
    var lv = +level;
    if (!(lv >= 1 && lv <= 3)) lv = state.level >= 1 && state.level <= 3 ? state.level : 1;
    start(mode, lv);
    if (YU && typeof YU.navPush === 'function') {
      try { YU.navPush({ v: 'mini', game: 'word', mode: mode, level: lv }); } catch (e) { /* ignore */ }
    }
  }

  function onViewClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-wg-act],[data-wg-opt],[data-wg-tile],[data-wg-hunt]') : null;
    if (!t || !view || !view.contains(t)) return;
    var s = session;
    var act = t.getAttribute('data-wg-act');
    if (act === 'back') {
      if (YU && typeof YU.navBackTo === 'function' && YU.navBackTo('games')) return;
      if (YU && typeof YU.openGames === 'function') YU.openGames();
      return;
    }
    if (act === 'again') {
      if (s) start(s.mode, s.level);
      return;
    }
    if (t.hasAttribute('data-wg-opt')) {
      if (s && !s.done) handlePick(+t.getAttribute('data-wg-opt'));
      return;
    }
    if (t.hasAttribute('data-wg-tile')) {
      if (s && s.mode === 'memory') onMemoryTile(t, +t.getAttribute('data-wg-tile'));
      return;
    }
    if (t.hasAttribute('data-wg-hunt')) {
      if (s && s.mode === 'hunt') onHuntPick(t, +t.getAttribute('data-wg-hunt'));
    }
  }

  function rerender() {
    var s = session;
    if (!s) return;
    view = document.getElementById('miniView');
    if (!view) { session = null; return; }
    view.onclick = onViewClick;
    if (s.done) { showResults(); return; }
    if (s.mode === 'memory') { renderMemory(); return; }
    if (s.mode === 'hunt') { renderHunt(); return; }
    /* After a language switch the options of the current meaning/reverse
       question would still be in the old language; rebuild them. */
    if (s.q && (s.q.kind === 'meaning' || s.q.kind === 'reverse' || s.q.kind === 'pinyin')) {
      var rebuilt = makeQuestion(s.q.kind, s.level, s.q.word);
      s.q = rebuilt;
      s.questions[s.i] = rebuilt;
    }
    showQuestion();
  }

  /* ---------- hub section in the Games screen ---------- */

  function noteHTML(level) {
    var r = rate(level);
    return tri(
      'HSK ' + level + ' kelimeleriyle oyna, inci kazan. Doğru cevap: ' + r + ' ◈; üst üste 3 doğrudan sonra her doğru +' + streakBonus(level) + ' ◈. Sorularda sahip olduğun kart görünür.',
      'Play with HSK ' + level + ' words and earn pearls. Correct answer: ' + r + ' ◈; after a 3-answer streak each correct one pays +' + streakBonus(level) + ' ◈. Questions show the card you own.',
      '用 HSK ' + level + ' 词语边玩边赚珍珠。答对 +' + r + ' ◈；连续答对 3 题后每题再 +' + streakBonus(level) + ' ◈。题目会显示你拥有的卡片。');
  }

  function dailyDoneToday() {
    try { return !!(KP.profile && KP.profile.dailyGameDone && KP.profile.dailyGameDone()); } catch (e) { return false; }
  }

  function syncHub(sec) {
    sec.querySelectorAll('[data-wg-lv]').forEach(function (b) {
      var on = +b.getAttribute('data-wg-lv') === state.level;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    var note = sec.querySelector('[data-wg-note]');
    if (note) note.textContent = noteHTML(state.level);
    var daily = sec.querySelector('[data-wg-mode="daily"]');
    if (daily) {
      var done = dailyDoneToday();
      daily.classList.toggle('is-done', done);
      var tag = daily.querySelector('.kp-wg-done-tag');
      if (done && !tag) {
        tag = document.createElement('em');
        tag.className = 'kp-wg-done-tag';
        tag.textContent = '✓ ' + tri('Bugün tamam', 'Done today', '今日已完成');
        daily.appendChild(tag);
      } else if (!done && tag) tag.remove();
    }
  }

  function mountHub(hubView) {
    if (!hubView) return;
    var shell = hubView.querySelector('.catalog-shell');
    if (!shell) return;
    var old = shell.querySelector('.kp-wg-hub');
    if (old) old.remove();
    if (!state.level) {
      var lv = 1;
      try {
        var p = YU && YU.hskModule && YU.hskModule.P;
        if (p && p.level >= 1 && p.level <= 3) lv = p.level;
      } catch (e) { /* ignore */ }
      state.level = lv;
    }
    var sec = document.createElement('section');
    sec.className = 'kp-wg-hub';
    sec.setAttribute('aria-labelledby', 'kpWgTitle');
    sec.innerHTML =
      '<div class="kp-wg-hub-head">' +
        '<div><p class="home-kicker">' + esc(tri('Kelime · kart · inci', 'Words · cards · pearls', '词语 · 卡片 · 珍珠')) + '</p>' +
        '<h3 id="kpWgTitle">' + esc(tri('Kelime Oyunları', 'Word mini games', '词语小游戏')) + '</h3></div>' +
        '<div class="kp-wg-lvs" role="group" aria-label="' + esc(tri('HSK seviyesi', 'HSK level', 'HSK 级别')) + '">' +
        [1, 2, 3].map(function (n) {
          return '<button type="button" class="kp-wg-lv" data-wg-lv="' + n + '" aria-pressed="false">HSK ' + n + '</button>';
        }).join('') +
        '</div>' +
      '</div>' +
      '<p class="kp-wg-note" data-wg-note></p>' +
      '<div class="kp-wg-grid">' +
      MODES.map(function (m) {
        return '<button type="button" class="kp-wg-mode" data-wg-mode="' + m.id + '">' +
          '<span class="kp-wg-ico" aria-hidden="true">' + m.icon + '</span>' +
          '<b>' + esc(m.name()) + '</b>' +
          '<span>' + esc(m.desc()) + '</span></button>';
      }).join('') +
      '</div>' +
      '<p class="kp-wg-hubfb" data-wg-hubfb role="status" hidden></p>';
    var anchor = shell.querySelector('.odds-note') || shell.querySelector('.game-cards');
    if (anchor) shell.insertBefore(sec, anchor); else shell.appendChild(sec);
    syncHub(sec);
    sec.addEventListener('click', function (e) {
      var lvBtn = e.target.closest('[data-wg-lv]');
      if (lvBtn) { state.level = +lvBtn.getAttribute('data-wg-lv'); syncHub(sec); return; }
      var mBtn = e.target.closest('[data-wg-mode]');
      if (!mBtn) return;
      var id = mBtn.getAttribute('data-wg-mode');
      var fb = sec.querySelector('[data-wg-hubfb]');
      if (id === 'daily' && dailyDoneToday()) {
        if (fb) {
          fb.hidden = false;
          fb.textContent = tri('Bugünkü günlük görevi tamamladın. Yarın yeni sorularla tekrar gel!',
            "You finished today's daily challenge. Come back tomorrow for new questions!",
            '今天的每日挑战已完成，明天再来吧！');
        }
        return;
      }
      play(id, state.level);
    });
  }

  KP.games = {
    MODES: MODES,
    mountHub: mountHub,
    play: play,
    stop: stop,
    isActive: function () { return !!session; },
    rerender: rerender,
    pearlRate: rate,
    devInfo: devInfo,
    devCorrect: devCorrect,
    devSkip: devSkip,
    devComplete: devComplete
  };
})(window.KP);
