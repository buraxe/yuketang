/* 鱼课堂 — hidden dev tool (KP.dev).
   Not rendered at all during normal use. Activate it from the browser
   console with `KP.dev.enable()` or open the page with `?dev=1` (also works
   from a terminal shortcut). `?dev=0` or `KP.dev.disable()` hides it again.
   All classes are kp-dev- prefixed and the flag is stored in its own
   versioned localStorage key. */
window.KP = window.KP || {};
(function (KP) {
  'use strict';

  var KEY = 'yuketang.dev.v1';
  var LOOP_MS = 500;
  var YU = window.YU || null;

  var enabled = false;
  var open = true;
  var wrap = null;
  var loopId = null;
  var builtLang = null;
  var ctxSig = '';
  var lastStatus = '';

  function tri(tr, en, zh) {
    if (YU && typeof YU.tri === 'function') return YU.tri(tr, en, zh);
    return tr;
  }

  function curLang() {
    try { return (YU && YU.getLang && YU.getLang()) || 'tr'; } catch (e) { return 'tr'; }
  }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtNum(n) {
    var v = Number(n);
    if (!isFinite(v)) return '0';
    var lang = curLang();
    try { return v.toLocaleString(lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'tr-TR'); }
    catch (e) { return String(v); }
  }

  function loadFlag() {
    try { return window.localStorage && localStorage.getItem(KEY) === '1'; }
    catch (e) { return false; }
  }

  function saveFlag(on) {
    try {
      if (!window.localStorage) return;
      if (on) localStorage.setItem(KEY, '1');
      else localStorage.removeItem(KEY);
    } catch (e) { /* storage unavailable */ }
  }

  function currentPearls() {
    try { return (KP.profile && KP.profile.load) ? (Number(KP.profile.load().pearls) || 0) : 0; }
    catch (e) { return 0; }
  }

  function refreshPearlUI() {
    try {
      var av = document.getElementById('albumView');
      if (av && !av.hidden && KP.render) KP.render();
    } catch (e) { /* ignore */ }
    try { if (KP.syncHome) KP.syncHome(); } catch (e) { /* ignore */ }
  }

  function setStatus(text) {
    lastStatus = text || '';
    if (!wrap) return;
    var el = wrap.querySelector('#kpDevStatus');
    if (el) el.textContent = lastStatus;
  }

  /* ---------- what is running right now? ---------- */

  function fishContext() {
    if (!YU || !YU.gameDev || typeof YU.gameDev.info !== 'function') return null;
    var info = YU.gameDev.info();
    if (!info) return null;
    return { kind: info.kind || 'fishgame', canCorrect: !!info.canCorrect, canSkip: !!info.canSkip, canComplete: !!info.canComplete };
  }

  function context() {
    if (typeof document === 'undefined') return null;
    var hv = document.getElementById('hskView');
    if (hv && !hv.hidden && YU && YU.hskModule && typeof YU.hskModule.devInfo === 'function') {
      var hi = YU.hskModule.devInfo();
      if (hi) return { kind: 'hsk', sub: hi.kind, canCorrect: !!hi.canCorrect, canSkip: !!hi.canSkip, canComplete: !!hi.canComplete };
    }
    var lv = document.getElementById('lessonView');
    if (lv && !lv.hidden && YU && YU.lesson && YU.lesson.lesson) {
      var st = YU.lesson.state;
      if (st && st !== 'idle' && st !== 'done') return { kind: 'pinyin', canCorrect: false, canSkip: true, canComplete: true };
    }
    var mv = document.getElementById('miniView');
    if (mv && !mv.hidden) {
      if (KP.games && typeof KP.games.devInfo === 'function') {
        var gi = KP.games.devInfo();
        if (gi) return { kind: 'game', mode: gi.mode, title: gi.title, canCorrect: !!gi.canCorrect, canSkip: !!gi.canSkip, canComplete: !!gi.canComplete };
      }
      var fg = fishContext();
      if (fg) return fg;
    }
    var sv = document.getElementById('stageView');
    if (sv && !sv.hidden) {
      var tg = fishContext();
      if (tg) return tg;
    }
    return null;
  }

  function contextLabel(c) {
    if (!c) return '';
    if (c.kind === 'hsk') {
      if (c.sub === 'vocab') return tri('HSK kelime sınavı', 'HSK vocabulary quiz', 'HSK 词语练习');
      if (c.sub === 'grammar') return tri('HSK gramer sınavı', 'HSK grammar quiz', 'HSK 语法练习');
      if (c.sub === 'lessonQuiz') return tri('HSK ders testi', 'HSK lesson quiz', 'HSK 课程练习');
      if (c.sub === 'flash') return tri('Kart tekrarı', 'Flashcards', '卡片复习');
      if (c.sub === 'lessonPage') return tri('HSK dersi', 'HSK lesson', 'HSK 课程');
      return tri('HSK alıştırması', 'HSK practice', 'HSK 练习');
    }
    if (c.kind === 'pinyin') return tri('Pinyin dersi', 'Pinyin lesson', '拼音课程');
    if (c.kind === 'game') return c.title || tri('Kelime oyunu', 'Word game', '词语游戏');
    if (c.kind === 'fishing') return tri('Ton balığı', 'Tone fishing', '声调钓鱼');
    if (c.kind === 'listen') return tri('Sesi yakala', 'Listen & net', '听声捞鱼');
    if (c.kind === 'odd') return tri('Farkı bul', 'Spot the odd one', '找不同');
    if (c.kind === 'ninja') return tri('汉字忍者', 'Hanzi Ninja', '汉字忍者');
    return '';
  }

  function correctLabel(c) {
    if (!c || !c.canCorrect) return '';
    if (c.kind === 'fishing') return tri('Doğru tonu ver', 'Give right tone', '给出正确声调');
    return tri('Doğru yanıt ver', 'Answer correctly', '答对');
  }

  function skipLabel(c) {
    if (!c) return '';
    if (c.kind === 'hsk') {
      if (c.sub === 'flash') return tri('Kartı atla', 'Skip card', '跳过卡片');
      if (c.sub === 'lessonPage') return '';
      return tri('Soruyu atla', 'Skip question', '跳过此题');
    }
    if (c.kind === 'pinyin') return tri('Adımı atla', 'Skip step', '跳过这一步');
    if (c.kind === 'fishing') return tri('Turu atla', 'Skip round', '跳过这一轮');
    if (c.kind === 'listen' || c.kind === 'odd') return tri('Soruyu atla', 'Skip question', '跳过此题');
    if (c.kind === 'ninja') return tri('Karakteri atla', 'Skip character', '跳过此字');
    if (c.kind === 'game') return tri('Soruyu atla', 'Skip question', '跳过此题');
    return tri('Atla', 'Skip', '跳过');
  }

  function completeLabel(c) {
    if (!c) return '';
    if (c.kind === 'hsk') {
      if (c.sub === 'flash') return tri('Kartları bitir', 'Finish cards', '完成卡片');
      if (c.sub === 'lessonQuiz' || c.sub === 'lessonPage') return tri('Dersi tamamla', 'Complete lesson', '完成课程');
      return tri('Testi bitir', 'Finish quiz', '结束练习');
    }
    if (c.kind === 'pinyin') return tri('Dersi bitir', 'Finish lesson', '完成课程');
    if (c.kind === 'game') return tri('Oyunu bitir', 'Finish game', '结束游戏');
    if (c.kind === 'fishing' || c.kind === 'listen' || c.kind === 'odd' || c.kind === 'ninja') return tri('Oyunu bitir', 'Finish game', '结束游戏');
    return tri('Bitir', 'Finish', '完成');
  }

  /* ---------- actions (also available from the console) ---------- */

  function addPearls(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n <= 0) {
      setStatus(tri('Pozitif bir sayı gir', 'Enter a positive number', '请输入正整数'));
      sync();
      return currentPearls();
    }
    var after = currentPearls();
    try {
      if (KP.profile && typeof KP.profile.addPearls === 'function') after = KP.profile.addPearls(n);
    } catch (e) { /* ignore */ }
    if (after == null) after = currentPearls();
    refreshPearlUI();
    setStatus('+' + fmtNum(n) + ' ◈');
    sync();
    return after;
  }

  function skip() {
    var c = context();
    if (!c || !c.canSkip) return false;
    var ok = false;
    if (c.kind === 'hsk' && YU && YU.hskModule && typeof YU.hskModule.devSkip === 'function') ok = !!YU.hskModule.devSkip();
    else if (c.kind === 'pinyin' && YU && YU.lesson && typeof YU.lesson.devSkip === 'function') ok = !!YU.lesson.devSkip();
    else if (c.kind === 'game' && KP.games && typeof KP.games.devSkip === 'function') ok = !!KP.games.devSkip();
    else if (YU && YU.gameDev && typeof YU.gameDev.skip === 'function') ok = !!YU.gameDev.skip();
    if (ok) refreshPearlUI();
    sync();
    return ok;
  }

  function complete() {
    var c = context();
    if (!c || !c.canComplete) return false;
    var ok = false;
    if (c.kind === 'hsk' && YU && YU.hskModule && typeof YU.hskModule.devComplete === 'function') ok = !!YU.hskModule.devComplete();
    else if (c.kind === 'pinyin' && YU && YU.lesson && typeof YU.lesson.devComplete === 'function') ok = !!YU.lesson.devComplete();
    else if (c.kind === 'game' && KP.games && typeof KP.games.devComplete === 'function') ok = !!KP.games.devComplete();
    else if (YU && YU.gameDev && typeof YU.gameDev.complete === 'function') ok = !!YU.gameDev.complete();
    if (ok) refreshPearlUI();
    sync();
    return ok;
  }

  function correct() {
    var c = context();
    if (!c || !c.canCorrect) {
      setStatus(tri('Şu an doğru yanıt verilemez', 'Cannot answer correctly right now', '现在无法答对'));
      sync();
      return false;
    }
    var ok = false;
    if (c.kind === 'game' && KP.games && typeof KP.games.devCorrect === 'function') ok = !!KP.games.devCorrect();
    else if (YU && YU.gameDev && typeof YU.gameDev.correct === 'function') ok = !!YU.gameDev.correct();
    if (ok) refreshPearlUI();
    setStatus(ok ? tri('Doğru yanıt ✓', 'Answered correctly ✓', '已答对 ✓') : tri('Doğru yanıt verilemedi', 'Could not answer correctly', '答对失败'));
    sync();
    return ok;
  }

  /* ---------- panel (built only while enabled) ---------- */

  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-dev]') : null;
    if (!t || !wrap || !wrap.contains(t)) return;
    var act = t.getAttribute('data-dev');
    if (act === 'collapse') { open = !open; sync(); return; }
    if (act === 'hide') { open = false; sync(); return; }
    if (act === 'disable') { disable(); return; }
    if (act === 'pearls') { addPearls(Number(t.getAttribute('data-amount')) || 0); return; }
    if (act === 'pearlsCustom') {
      var inp = wrap.querySelector('#kpDevAmount');
      addPearls(inp && inp.value);
      return;
    }
    if (act === 'correct') { correct(); return; }
    if (act === 'skip') {
      var s = skip();
      setStatus(s ? tri('Atlandı ✓', 'Skipped ✓', '已跳过 ✓') : tri('Atlanacak aktif soru yok', 'No active question to skip', '没有可跳过的题目'));
      return;
    }
    if (act === 'complete') {
      var d = complete();
      setStatus(d ? tri('Tamamlandı ✓', 'Completed ✓', '已完成 ✓') : tri('Tamamlanacak aktif ders yok', 'No active lesson to complete', '没有可完成的课程'));
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && open) { e.preventDefault(); open = false; sync(); }
  }

  function ensureMounted() {
    if (typeof document === 'undefined' || !document.body) return false;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'kpDev';
      wrap.className = 'kp-dev';
      wrap.addEventListener('click', onClick);
      wrap.addEventListener('keydown', onKeyDown);
    }
    if (wrap.parentNode !== document.body) document.body.appendChild(wrap);
    if (window.FloatWin && typeof window.FloatWin.attach === 'function' && !wrap.__floatWin) {
      window.FloatWin.attach(wrap, {
        id: 'dev',
        handle: '.kp-dev-bar',
        resize: '.kp-dev-resize',
        minW: 220,
        minH: 150,
        margin: 8
      });
    }
    return true;
  }

  function buildPanel() {
    if (!wrap) return;
    builtLang = curLang();
    var moveHint = tri('Taşımak için sürükle; ok tuşlarıyla kaydır, çift tıklayınca başlangıç yerine döner',
      'Drag to move; arrow keys nudge it, double-click to reset', '拖动可移动；方向键微调，双击复位');
    wrap.innerHTML =
      '<div class="kp-dev-bar" tabindex="0" aria-label="' + esc(moveHint) + '">' +
        '<span class="kp-dev-title">🛠 DEV</span>' +
        '<button type="button" class="kp-dev-collapse" data-dev="collapse" aria-expanded="true" aria-label="' +
          esc(tri('Gizle', 'Hide', '收起')) + '">–</button>' +
      '</div>' +
      '<div class="kp-dev-body">' +
        '<div class="kp-dev-pearls"><span aria-hidden="true">◈</span><b id="kpDevPearls">0</b></div>' +
        '<div class="kp-dev-row">' +
          '<button type="button" class="kp-dev-btn" data-dev="pearls" data-amount="100">+100</button>' +
          '<button type="button" class="kp-dev-btn" data-dev="pearls" data-amount="1000">+1000</button>' +
        '</div>' +
        '<div class="kp-dev-row kp-dev-custom">' +
          '<input id="kpDevAmount" type="number" inputmode="numeric" min="1" step="1" value="500" aria-label="' +
            esc(tri('Eklenecek inci', 'Pearls to add', '要增加的珍珠')) + '">' +
          '<button type="button" class="kp-dev-btn" data-dev="pearlsCustom">+</button>' +
        '</div>' +
        '<div class="kp-dev-ctx" id="kpDevCtx"></div>' +
        '<div class="kp-dev-status" id="kpDevStatus" role="status" aria-live="polite"></div>' +
        '<div class="kp-dev-foot">' +
          '<button type="button" class="kp-dev-link" data-dev="hide">' + esc(tri('Gizle', 'Hide', '隐藏')) + '</button>' +
          '<button type="button" class="kp-dev-link kp-dev-off" data-dev="disable">' + esc(tri('Devre dışı', 'Disable', '停用')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="kp-dev-resize" aria-hidden="true"></div>';
    ctxSig = '';
  }

  function syncCtx() {
    if (!wrap) return;
    var c = context();
    var sig = c
      ? [c.kind, c.sub || c.mode || '', c.title || '', !!c.canCorrect, !!c.canSkip, !!c.canComplete,
          contextLabel(c), correctLabel(c), skipLabel(c), completeLabel(c), curLang()].join('|')
      : 'none|' + curLang();
    if (sig === ctxSig) return;
    ctxSig = sig;
    var box = wrap.querySelector('#kpDevCtx');
    if (!box) return;
    if (!c) {
      box.innerHTML = '<p class="kp-dev-hint">' +
        esc(tri('Şu an aktif soru veya ders yok.', 'No active question or lesson right now.', '当前没有进行中的题目或课程。')) +
        '</p>';
      return;
    }
    var html = '<div class="kp-dev-ctx-name">' + esc(contextLabel(c)) + '</div><div class="kp-dev-row">';
    if (c.canCorrect) html += '<button type="button" class="kp-dev-btn is-correct" data-dev="correct">' + esc(correctLabel(c)) + '</button>';
    if (c.canSkip) html += '<button type="button" class="kp-dev-btn is-skip" data-dev="skip">' + esc(skipLabel(c)) + '</button>';
    if (c.canComplete) html += '<button type="button" class="kp-dev-btn is-done" data-dev="complete">' + esc(completeLabel(c)) + '</button>';
    html += '</div>';
    box.innerHTML = html;
  }

  function sync() {
    if (!enabled) return;
    if (!ensureMounted()) return;
    if (builtLang !== curLang()) buildPanel();
    wrap.hidden = false;
    wrap.dataset.collapsed = open ? 'false' : 'true';
    var body = wrap.querySelector('.kp-dev-body');
    if (body) body.hidden = !open;
    if (wrap.__floatWin) {
      wrap.__floatWin.setCollapsed(!open);
      wrap.__floatWin.refresh();
    }
    var col = wrap.querySelector('[data-dev="collapse"]');
    if (col) {
      col.textContent = open ? '–' : '+';
      col.setAttribute('aria-expanded', String(!!open));
      col.setAttribute('aria-label', open ? tri('Gizle', 'Hide', '收起') : tri('Aç', 'Open', '展开'));
    }
    var pel = wrap.querySelector('#kpDevPearls');
    if (pel) pel.textContent = fmtNum(currentPearls());
    syncCtx();
    var st = wrap.querySelector('#kpDevStatus');
    if (st) st.textContent = lastStatus || '';
  }

  function startLoop() {
    if (loopId != null) return;
    loopId = setInterval(function () { if (enabled) sync(); }, LOOP_MS);
  }

  function stopLoop() {
    if (loopId == null) return;
    clearInterval(loopId);
    loopId = null;
  }

  function enable() {
    enabled = true;
    saveFlag(true);
    open = true;
    builtLang = null;
    ctxSig = '';
    lastStatus = '';
    startLoop();
    sync();
    try { console.info('[KP.dev] enabled. Commands: KP.dev.addPearls(n), KP.dev.correct(), KP.dev.skip(), KP.dev.complete(), KP.dev.disable()'); }
    catch (e) { /* console unavailable */ }
    return API;
  }

  function disable() {
    enabled = false;
    saveFlag(false);
    stopLoop();
    if (wrap && window.FloatWin && typeof window.FloatWin.detach === 'function') window.FloatWin.detach(wrap);
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    wrap = null;
    builtLang = null;
    ctxSig = '';
    lastStatus = '';
    return API;
  }

  function toggle() { return enabled ? disable() : enable(); }

  var API = {
    version: 1,
    key: KEY,
    enable: enable,
    disable: disable,
    toggle: toggle,
    isEnabled: function () { return enabled; },
    addPearls: addPearls,
    correct: correct,
    skip: skip,
    complete: complete,
    context: context,
    refresh: function () { sync(); }
  };
  KP.dev = API;

  /* `?dev=1` activates / `?dev=0` deactivates from a URL or terminal command. */
  function applyQuery() {
    var search = '';
    try { search = (window.location && window.location.search) || ''; } catch (e) { search = ''; }
    if (!search) return;
    var params;
    try { params = new URLSearchParams(search); } catch (e) { return; }
    if (!params.has('dev')) return;
    var v = String(params.get('dev') || '').toLowerCase();
    var on = !v || v === '1' || v === 'on' || v === 'true' || v === 'yes';
    var off = v === '0' || v === 'off' || v === 'false' || v === 'no';
    if (on) { enabled = true; saveFlag(true); }
    else if (off) { enabled = false; saveFlag(false); }
    try {
      params.delete('dev');
      var q = params.toString();
      var clean = location.pathname + (q ? '?' + q : '') + (location.hash || '');
      history.replaceState(history.state, '', clean);
    } catch (e) { /* file:// or older browser */ }
  }

  function init() {
    if (!enabled) return;
    startLoop();
    sync();
  }

  enabled = loadFlag();
  applyQuery();
  try {
    window.addEventListener('yu-lang', function () { if (enabled) { builtLang = null; sync(); } });
    window.addEventListener('tone-lang', function () { if (enabled) { builtLang = null; sync(); } });
  } catch (e) { /* no window events */ }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', function () { if (enabled) setTimeout(sync, 0); }, true);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(window.KP);
