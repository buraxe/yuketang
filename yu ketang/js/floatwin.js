/* 鱼课堂 — drag & resize for the small floating windows (hidden dev panel and
   the 鱼老师 quick-ask panel). Pure classic script so the site also works from
   file://. Position and size are remembered per window id in the versioned
   localStorage key `yuketang.floatwin.v1`; double-clicking a title bar (or
   calling reset()) returns the window to its default place. */
(function () {
  'use strict';

  var KEY = 'yuketang.floatwin.v1';
  var MARGIN = 8;

  function loadAll() {
    try {
      var raw = window.localStorage && localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : {};
      return data && typeof data === 'object' ? data : {};
    } catch (e) { return {}; }
  }
  function persistAll() {
    try { if (window.localStorage) localStorage.setItem(KEY, JSON.stringify(saved)); }
    catch (e) { /* storage unavailable */ }
  }
  function clampNum(v, lo, hi) { if (hi < lo) return lo; return Math.min(Math.max(v, lo), hi); }
  function viewW() { return Math.max(0, window.innerWidth || document.documentElement.clientWidth || 0); }
  function viewH() { return Math.max(0, window.innerHeight || document.documentElement.clientHeight || 0); }
  function px(n) { return Math.round(n) + 'px'; }

  var saved = loadAll();
  var items = [];

  function attach(el, opts) {
    if (!el) return null;
    if (el.__floatWin) return el.__floatWin;
    opts = opts || {};
    var id = opts.id || el.id || ('fw' + (items.length + 1));
    var margin = typeof opts.margin === 'number' ? opts.margin : MARGIN;
    var ctl = {
      el: el, id: id, anchored: false, collapsed: false, applied: false,
      sizeW: 0, sizeH: 0, heldHeight: '',
      refresh: refresh, clamp: clamp, save: saveNow, reset: reset, setCollapsed: setCollapsed
    };
    el.__floatWin = ctl;
    items.push(ctl);

    function num(v, fallback) {
      if (typeof v === 'function') { var n = Number(v()); return isFinite(n) ? n : fallback; }
      return typeof v === 'number' && isFinite(v) ? v : fallback;
    }
    function visible() {
      if (!el.isConnected || el.hidden) return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }
    function anchorAt(x, y) {
      if (!ctl.anchored) {
        el.style.position = 'fixed';
        el.style.margin = '0';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        ctl.anchored = true;
      }
      el.style.left = px(x);
      el.style.top = px(y);
    }
    function applySize() {
      if (!ctl.sizeW || !ctl.sizeH) return;
      el.style.maxWidth = 'none';
      el.style.width = px(ctl.sizeW);
      if (ctl.collapsed) return;
      el.style.maxHeight = 'none';
      el.style.height = px(ctl.sizeH);
    }
    function forgetInline() {
      var s = el.style;
      s.position = ''; s.left = ''; s.top = ''; s.right = ''; s.bottom = ''; s.margin = '';
      s.width = ''; s.height = ''; s.maxWidth = ''; s.maxHeight = '';
    }
    function clamp() {
      if (!visible()) return;
      var vw = viewW(), vh = viewH();
      var r = el.getBoundingClientRect();
      if (ctl.sizeW && ctl.sizeH) {
        var roomW = Math.max(num(opts.minW, 180), vw - margin * 2);
        var roomH = Math.max(num(opts.minH, 120), vh - margin * 2);
        var changed = false;
        if (r.width > roomW + 0.5) { ctl.sizeW = roomW; changed = true; }
        if (!ctl.collapsed && r.height > roomH + 0.5) { ctl.sizeH = roomH; changed = true; }
        if (changed) { applySize(); r = el.getBoundingClientRect(); }
      }
      if (!ctl.anchored) return;
      var left = r.left, top = r.top;
      if (r.width <= vw - margin * 2) left = clampNum(left, margin, vw - margin - r.width); else left = margin;
      if (r.height <= vh - margin * 2) top = clampNum(top, margin, vh - margin - r.height); else top = margin;
      if (Math.abs(left - r.left) > 0.5 || Math.abs(top - r.top) > 0.5) anchorAt(left, top);
    }
    function refresh() {
      if (!visible()) return;
      if (!ctl.applied) {
        ctl.applied = true;
        var st = saved[id];
        if (st && typeof st === 'object' && isFinite(st.x) && isFinite(st.y)) {
          ctl.anchored = true;
          el.style.position = 'fixed';
          el.style.margin = '0';
          el.style.right = 'auto';
          el.style.bottom = 'auto';
          el.style.left = px(st.x);
          el.style.top = px(st.y);
          if (isFinite(st.w) && isFinite(st.h) && st.w > 0 && st.h > 0) {
            ctl.sizeW = st.w; ctl.sizeH = st.h;
            applySize();
          }
        }
      } else if (ctl.sizeW && ctl.sizeH) {
        applySize();
      }
      clamp();
    }
    function saveNow() {
      if (!visible() || !ctl.anchored) return;
      var r = el.getBoundingClientRect();
      var rec = { x: Math.round(r.left), y: Math.round(r.top) };
      if (ctl.sizeW && ctl.sizeH) { rec.w = Math.round(ctl.sizeW); rec.h = Math.round(ctl.sizeH); }
      saved[id] = rec;
      persistAll();
    }
    function reset() {
      delete saved[id];
      persistAll();
      ctl.anchored = false;
      ctl.applied = true;
      ctl.sizeW = 0; ctl.sizeH = 0; ctl.heldHeight = '';
      forgetInline();
    }
    function setCollapsed(c) {
      c = !!c;
      if (ctl.collapsed === c) return;
      ctl.collapsed = c;
      if (c) {
        ctl.heldHeight = el.style.height;
        el.style.height = '';
      } else if (ctl.sizeH) {
        applySize();
      } else if (ctl.heldHeight) {
        el.style.height = ctl.heldHeight;
      }
      refresh();
    }

    function handleOf(target) {
      if (!opts.handle || !target || !target.closest) return null;
      var h = target.closest(opts.handle);
      return h && el.contains(h) ? h : null;
    }
    function gripOf(target) {
      if (!opts.resize || !target || !target.closest) return null;
      var h = target.closest(opts.resize);
      return h && el.contains(h) ? h : null;
    }
    function isInteractive(target) {
      return !!(target && target.closest && target.closest('button, a, input, textarea, select, label'));
    }

    function onDown(e) {
      if (e.button != null && e.button !== 0) return;
      if (!visible()) return;
      var grip = gripOf(e.target);
      var h = grip ? null : handleOf(e.target);
      if (!grip && !h) return;
      if (!grip && isInteractive(e.target)) return;
      e.preventDefault();
      if (!ctl.anchored) {
        var r0 = el.getBoundingClientRect();
        anchorAt(r0.left, r0.top);
      }
      var startRect = el.getBoundingClientRect();
      var startX = e.clientX, startY = e.clientY;
      var mode = grip ? 'resize' : 'drag';
      var vw = viewW(), vh = viewH();
      var minW = num(opts.minW, 180), minH = num(opts.minH, 120);
      var maxW = num(opts.maxW, Infinity), maxH = num(opts.maxH, Infinity);
      var startW = startRect.width, startH = startRect.height;
      var startLeft = startRect.left, startTop = startRect.top;
      var moved = false;
      var focusEl = grip || h;
      try { focusEl.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      el.classList.add(mode === 'resize' ? 'fw-resizing' : 'fw-dragging');
      document.documentElement.classList.add('fw-dragging-body');

      function move(ev) {
        var dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (dx !== 0 || dy !== 0) moved = true;
        if (mode === 'drag') {
          var left = startW <= vw - margin * 2
            ? clampNum(startLeft + dx, margin, vw - margin - startW) : margin;
          var top = startH <= vh - margin * 2
            ? clampNum(startTop + dy, margin, vh - margin - startH) : margin;
          anchorAt(left, top);
        } else {
          var roomW = Math.max(minW, vw - margin - startLeft);
          var roomH = Math.max(minH, vh - margin - startTop);
          ctl.sizeW = clampNum(startW + dx, minW, Math.min(maxW, roomW));
          ctl.sizeH = clampNum(startH + dy, minH, Math.min(maxH, roomH));
          applySize();
        }
        if (ev.cancelable) ev.preventDefault();
      }
      function up() {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        el.classList.remove('fw-dragging', 'fw-resizing');
        document.documentElement.classList.remove('fw-dragging-body');
        if (moved) saveNow();
      }
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    }

    function onDbl(e) {
      if (!handleOf(e.target) || isInteractive(e.target)) return;
      e.preventDefault();
      reset();
    }

    function onKey(e) {
      var h = handleOf(e.target);
      if (!h || e.target !== h) return;
      var step = e.shiftKey ? 40 : 16;
      var dx = 0, dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;
      if (!visible()) return;
      e.preventDefault();
      if (!ctl.anchored) {
        var r0 = el.getBoundingClientRect();
        anchorAt(r0.left, r0.top);
      }
      var r = el.getBoundingClientRect();
      var vw = viewW(), vh = viewH();
      var left = clampNum(r.left + dx, margin, Math.max(margin, vw - margin - r.width));
      var top = clampNum(r.top + dy, margin, Math.max(margin, vh - margin - r.height));
      anchorAt(left, top);
      saveNow();
    }

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('dblclick', onDbl);
    el.addEventListener('keydown', onKey);
    ctl._off = function () {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('dblclick', onDbl);
      el.removeEventListener('keydown', onKey);
    };
    return ctl;
  }

  function detach(el) {
    if (!el || !el.__floatWin) return;
    var ctl = el.__floatWin;
    try { if (ctl._off) ctl._off(); } catch (e) { /* ignore */ }
    delete el.__floatWin;
    var i = items.indexOf(ctl);
    if (i >= 0) items.splice(i, 1);
  }

  window.addEventListener('resize', function () {
    items = items.filter(function (c) { return c && c.el && c.el.isConnected; });
    for (var i = 0; i < items.length; i++) {
      try { items[i].refresh(); } catch (e) { /* ignore */ }
    }
  });

  window.FloatWin = {
    key: KEY,
    attach: attach,
    detach: detach,
    reset: function (id) {
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === id) items[i].reset();
      }
      if (saved[id]) { delete saved[id]; persistAll(); }
    }
  };
})();
