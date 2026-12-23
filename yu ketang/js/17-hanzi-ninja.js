/* 鱼课堂 — stroke matching and 汉字忍者.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m40 = (() => {

// Stroke matching for 汉字忍者.
//
// The learner draws one stroke with a mouse, finger or pen. We compare that
// freehand polyline with the expected stroke centre line (hanzi-writer
// `medians`, already scaled to the 0-100 glyph box). The match is deliberately
// forgiving: a handwriting game should reward the right movement, not pixel
// accuracy, and fingers on a phone are imprecise.
//
// All coordinates are in the character's 0-100 box.

const MATCH_POINTS = 12;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Remove accidental duplicate points (pointer streams repeat coordinates). */
function clean(points) {
  const out = [];
  for (const p of points) {
    if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.01) out.push([p[0], p[1]]);
  }
  return out;
}

/** Resample a polyline to exactly n points, evenly by arc length. */
function resample(points, n = MATCH_POINTS) {
  const pts = clean(points);
  if (pts.length === 0) return [];
  if (pts.length === 1) return [pts[0]];
  if (n < 2) return [pts[0]];
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i], pts[i - 1]);
    seg.push(d);
    total += d;
  }
  if (total <= 1e-6) return [pts[0]];
  const out = [pts[0]];
  const step = total / (n - 1);
  let si = 0;
  let acc = 0;
  for (let k = 1; k < n - 1; k++) {
    const target = step * k;
    while (si < seg.length - 1 && acc + seg[si] < target) { acc += seg[si]; si++; }
    const t = clamp01((target - acc) / (seg[si] || 1));
    const a = pts[si];
    const b = pts[si + 1] || a;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function pathLength(points) {
  const pts = clean(points);
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i], pts[i - 1]);
  return len;
}

/** Distance from a point to a segment. */
function pointSeg(p, a, b) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const wx = p[0] - a[0];
  const wy = p[1] - a[1];
  const vv = vx * vx + vy * vy;
  let t = vv > 1e-9 ? (wx * vx + wy * vy) / vv : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(p[0] - (a[0] + vx * t), p[1] - (a[1] + vy * t));
}

function pointToPolyline(p, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const d = pointSeg(p, line[i - 1], line[i]);
    if (d < best) best = d;
  }
  return best;
}

/** Rough Hausdorff distance: worst point of a against the polyline b. */
function oneWay(a, b) {
  let worst = 0;
  for (const p of a) {
    const d = pointToPolyline(p, b);
    if (d > worst) worst = d;
  }
  return worst;
}

/** Unit vector from the first to the last point, or null for a closed shape. */
function chordDir(points) {
  const a = points[0];
  const b = points[points.length - 1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  return [dx / len, dy / len];
}

/**
 * Compare one freehand stroke with the expected centre line.
 *
 * @param {number[][]} user   drawn polyline, 0-100 glyph box
 * @param {number[][]} expected expected centre line, 0-100 glyph box
 * @param {{ scale?: number }} [opts] scale > 1 is more forgiving
 * @returns {{ok:boolean, tooShort:boolean, stray:boolean, start?:number, end?:number, mean?:number, dir?:number, lenRatio?:number}}
 */
function matchStroke(user, expected, opts = {}) {
  const scale = Number.isFinite(opts.scale) && opts.scale > 0 ? opts.scale : 1;
  const u = resample(user, MATCH_POINTS);
  const e = resample(expected, MATCH_POINTS);
  if (u.length < 2 || e.length < 2) return { ok: false, tooShort: true, stray: false };

  const ulen = pathLength(u);
  const elen = pathLength(e);
  if (ulen < 4) return { ok: false, tooShort: true, stray: false };
  if (elen < 1e-6) return { ok: false, tooShort: false, stray: false };

  const dstStart = dist(u[0], e[0]);
  const dstEnd = dist(u[u.length - 1], e[e.length - 1]);

  // A long stroke that starts far from the expected start is most likely a
  // decorative slash, not an attempt.
  const stray = dstStart > 34 * scale && ulen > 8;
  if (stray) return { ok: false, tooShort: false, stray: true, start: dstStart };

  let mean = 0;
  for (let i = 0; i < Math.min(u.length, e.length); i++) mean += dist(u[i], e[i]);
  mean /= Math.min(u.length, e.length);

  // Worst deviation in either direction. This catches a shortcut (a straight
  // line across a hook) that would slip through an average-only test.
  const haus = Math.max(oneWay(u, e), oneWay(e, u));

  // Short strokes (dots, ticks) need their own, looser tolerances.
  const short = elen < 12;
  const startTol = (short ? 25 : 18) * scale;
  const endTol = (short ? 27 : 20) * scale;
  const meanTol = (short ? 15 : 11) * scale;
  const hausTol = (short ? 22 : 14.5) * scale;

  let dir = 1;
  const du = chordDir(u);
  const de = chordDir(e);
  if (du && de && dist(e[0], e[e.length - 1]) >= 8) {
    dir = du[0] * de[0] + du[1] * de[1];
  }

  const lenRatio = ulen / elen;
  const minLen = short ? 0.3 : 0.6;
  const maxLen = short ? 3.0 : 1.9;
  const ok = dstStart <= startTol
    && dstEnd <= endTol
    && mean <= meanTol
    && haus <= hausTol
    && dir >= -0.15
    && lenRatio >= minLen
    && lenRatio <= maxLen;

  return { ok, tooShort: false, stray: false, start: dstStart, end: dstEnd, mean, haus, dir, lenRatio };
}

return { MATCH_POINTS, resample, pathLength, matchStroke };
})();

const __m38 = (() => {
const { HANZI_ENTRIES, HANZI_LEVELS } = __m39;
const { matchStroke } = __m40;
const { playWhoosh, playCoin, playSplit, playError, playTick } = __m7;
const { T: tri, getTheme } = __m6;
// 汉字忍者 / Hanzi Ninja: money pouches fly in from the right and stop at
// the centre. Draw the character they carry, stroke by stroke and in the
// right order, to slice the pouch open and scatter its coins.
//
// One 2D canvas does the scene (pouch, ink, blade trail, coins) and the HUD is
// regular DOM so it stays crisp and easy to translate. Pointer Events cover
// mouse, finger and pen; touch-action is disabled in CSS so a swipe writes
// instead of scrolling the page.





const NINJA_LEVELS = {
  easy: {
    pool: 1,
    hint: 'full',
    get name() { return tri('Kolay · HSK 1', 'Easy · HSK 1', '简单 · HSK 1'); },
  },
  normal: {
    pool: 2,
    hint: 'start',
    get name() { return tri('Normal · HSK 1-2', 'Normal · HSK 1-2', '普通 · HSK 1-2'); },
  },
  hard: {
    pool: 3,
    hint: 'none',
    get name() { return tri('Zor · HSK 1-3', 'Hard · HSK 1-3', '困难 · HSK 1-3'); },
  },
};

const LIVES = 3;
const BEST_KEY = 'hanzi-ninja-best-v1';
const SOUND_KEY = 'hanzi-ninja-sound-v1';
const WRONG_PENALTY = 0.7; // seconds lost for a wrong stroke
const SPLIT_TIME = 1.15; // seconds of coin-scatter before the next pouch

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const NINJA_LIVES = LIVES;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (e) { return fallback; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
}
function readBests() {
  const v = readJSON(BEST_KEY, {});
  return v && typeof v === 'object' ? v : {};
}
function readSound() {
  const v = readJSON(SOUND_KEY, true);
  return v !== false;
}

/** Seconds allowed per character: more strokes need more time. */
function timeLimitFor(strokes, levelId) {
  const mult = levelId === 'normal' ? 0.92 : levelId === 'hard' ? 0.84 : 1;
  return Math.max(6, (4.5 + strokes * 1.5) * mult);
}

/** Rounded rectangle path (ctx.roundRect is still missing on older Safari). */
function rrect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function palette() {
  const dark = getTheme() === 'dark';
  return dark
    ? {
      sky1: '#0b1a22', sky2: '#123039', sky3: '#091418',
      hill1: '#0d2a2c', hill2: '#081d20',
      orb: '#e6efe9', orbGlow: 'rgba(198, 228, 246, 0.22)',
      star: 'rgba(226, 241, 236, 0.85)', cloud: 'rgba(226,241,236,0.10)',
      ink: '#f2f7f4', inkSoft: '#a7bab5', ghostFill: 'rgba(233, 241, 238, 0.15)',
      ghostLine: 'rgba(233, 241, 238, 0.22)', number: 'rgba(233,241,238,0.62)',
      jade: '#57b6a8', gold: '#efc75e', ko: '#ff6a44',
      pouch: '#9c392d', pouch2: '#5c1e17', trim: '#efc75e',
      coin: '#f3c85a', coinEdge: '#a97c24', bar: 'rgba(233,241,238,0.16)',
      floatGold: '#ffe08a', vignette: 'rgba(0,0,0,0.34)',
    }
    : {
      sky1: '#fdf5e2', sky2: '#d8ece4', sky3: '#a9d6cb',
      hill1: '#7cb5a7', hill2: '#5d998d',
      orb: '#f4cb62', orbGlow: 'rgba(244, 203, 98, 0.4)',
      star: 'rgba(255,255,255,0)', cloud: 'rgba(255,255,255,0.55)',
      ink: '#1f2a2e', inkSoft: '#56676b', ghostFill: 'rgba(31, 42, 46, 0.15)',
      ghostLine: 'rgba(31, 42, 46, 0.24)', number: 'rgba(31,42,46,0.6)',
      jade: '#2c7a72', gold: '#e0a92f', ko: '#e2582f',
      pouch: '#c23a2b', pouch2: '#8c2118', trim: '#efc65e',
      coin: '#f2c14e', coinEdge: '#b8862a', bar: 'rgba(31,42,46,0.14)',
      floatGold: '#a06f0e', vignette: 'rgba(31,42,46,0.10)',
    };
}

class HanziNinja {
  /** opt: { ctx() → AudioContext, onBack() } */
  constructor(root, opt) {
    this.root = root;
    this.opt = opt;
    this.raf = 0;
    this.running = false;
    this.ro = null;
    this.lastT = 0;
    this.sound = readSound();
    this.bests = readBests();
    this.levelId = 'easy';
    this.pal = palette();
    this.pathCache = new Map();
    this.activeStroke = null;
    this.coins = [];
    this.sparks = [];
    this.floats = [];
    this.slashes = [];
    this.trail = [];

    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onUp = this.onUp.bind(this);
    this.onCancel = this.onCancel.bind(this);
    this.loop = this.loop.bind(this);
    this.onTheme = () => { this.pal = palette(); };
    this.onKey = (e) => { if (e.key === 'Escape') this.opt.onBack(); };
  }

  // ---------------------------------------------------------------- lifecycle
  open(levelId) {
    this.stop();
    this.levelId = NINJA_LEVELS[levelId] ? levelId : 'easy';
    this.level = NINJA_LEVELS[this.levelId];
    this.bests = readBests();
    this.best = this.bests[this.levelId] || 0;
    this.score = 0;
    this.combo = 0;
    this.lives = LIVES;
    this.rounds = 0;
    this.lastChar = null;
    this.state = 'flying';
    this.stateT = 0;
    this.coins = [];
    this.sparks = [];
    this.floats = [];
    this.slashes = [];
    this.trail = [];
    this.activeStroke = null;
    this.pointing = false;
    this.round = null;
    this.renderShell();
    this.bind();
    this.startRound();
    this.running = true;
    this.lastT = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (this.ro) { this.ro.disconnect(); this.ro = null; }
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.onDown);
      this.canvas.removeEventListener('pointermove', this.onMove);
      this.canvas.removeEventListener('pointerup', this.onUp);
      this.canvas.removeEventListener('pointercancel', this.onCancel);
      this.canvas.removeEventListener('pointerleave', this.onCancel);
      this.canvas.removeEventListener('contextmenu', this.noMenu);
    }
    window.removeEventListener('tone-theme', this.onTheme);
    document.removeEventListener('keydown', this.onKey);
    this.canvas = null;
    this.ctx = null;
  }

  noMenu(e) { e.preventDefault(); }

  bind() {
    this.wrap = this.$('[data-el=wrap]');
    this.canvas = this.$('[data-el=canvas]');
    this.ctx = this.canvas.getContext('2d');
    this.pal = palette();
    this.layout();
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.wrap);
    this.canvas.addEventListener('pointerdown', this.onDown);
    this.canvas.addEventListener('pointermove', this.onMove);
    this.canvas.addEventListener('pointerup', this.onUp);
    this.canvas.addEventListener('pointercancel', this.onCancel);
    this.canvas.addEventListener('pointerleave', this.onCancel);
    this.noMenu = (e) => e.preventDefault();
    this.canvas.addEventListener('contextmenu', this.noMenu);
    window.addEventListener('tone-theme', this.onTheme);
    document.addEventListener('keydown', this.onKey);

    this.$('[data-act=back]').onclick = () => { this.stop(); this.opt.onBack(); };
    this.$('[data-act=sound]').onclick = () => {
      this.sound = !this.sound;
      writeJSON(SOUND_KEY, this.sound);
      this.updateSound();
    };
    this.updateSound();
  }

  // ------------------------------------------------------------------- layout
  layout() {
    if (!this.canvas || !this.wrap) return;
    const rect = this.wrap.getBoundingClientRect();
    // A hidden container reports 0x0; keep a sane fallback so the first frame
    // can still lay out a round before ResizeObserver fires.
    this.W = Math.max(280, Math.round(rect.width || this.wrap.clientWidth || 640));
    this.H = Math.max(280, Math.round(rect.height || this.wrap.clientHeight || 420));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const size = Math.round(Math.min(this.W * 0.82, this.H * 0.6));
    this.box = {
      size,
      x: (this.W - size) / 2,
      y: (this.H - size) / 2 + this.H * 0.05,
    };
    this.pouchR = clamp(size * 0.2, 40, 100);
    this.buildScenery();
  }

  buildScenery() {
    const rnd = (seed) => {
      let s = seed;
      return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    };
    const r = rnd(7);
    this.stars = Array.from({ length: 42 }, () => ({
      x: r(), y: r() * 0.62, s: 0.6 + r() * 1.8, tw: r() * 6.28,
    }));
    this.clouds = Array.from({ length: 4 }, (_, i) => ({
      x: 0.12 + i * 0.24, y: 0.12 + r() * 0.2, w: 0.16 + r() * 0.12, a: 0.5 + r() * 0.4,
    }));
  }

  // ------------------------------------------------------------------- rounds
  roundPool() {
    return HANZI_LEVELS[this.level.pool] || HANZI_LEVELS[1];
  }

  startRound() {
    const pool = this.roundPool();
    let ch = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (ch === this.lastChar && guard++ < 12) ch = pool[Math.floor(Math.random() * pool.length)];
    let entry = HANZI_ENTRIES[ch];
    guard = 0;
    while (!entry && guard++ < 20) {
      ch = pool[Math.floor(Math.random() * pool.length)];
      entry = HANZI_ENTRIES[ch];
    }
    if (!entry) return;
    this.lastChar = ch;
    this.rounds++;
    this.round = {
      char: ch,
      entry,
      strokes: entry.m,
      index: 0,
      timeLimit: timeLimitFor(entry.m.length, this.levelId),
      timeLeft: 0,
      shake: 0,
      flash: 0,
      splitDir: { x: 1, y: -1 },
    };
    this.state = 'flying';
    this.stateT = 0;
    this.pouch = {
      t: 0,
      dur: 0.8,
      x0: this.W + this.pouchR * 1.5,
      y0: this.H * 0.1,
      x1: this.box.x + this.box.size / 2,
      y1: this.box.y + this.box.size * 0.5,
      rot0: -0.55,
    };
    this.updatePrompt();
    this.updateHud();
  }

  nextRound() {
    this.startRound();
  }

  // -------------------------------------------------------------------- input
  screenPt(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.W / rect.width),
      y: (e.clientY - rect.top) * (this.H / rect.height),
    };
  }

  glyphPt(e) {
    const s = this.screenPt(e);
    return [((s.x - this.box.x) / this.box.size) * 100, ((s.y - this.box.y) / this.box.size) * 100];
  }

  addSlash(e, big = false) {
    const s = this.screenPt(e);
    this.slashes.push({
      x: s.x, y: s.y, t: performance.now() / 1000,
      angle: Math.random() * Math.PI, big, life: big ? 0.5 : 0.28,
      r0: big ? this.pouchR * 0.7 : 8, r1: big ? this.pouchR * 1.7 : 42,
    });
  }

  onDown(e) {
    if (!this.running) return;
    e.preventDefault();
    try { this.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    this.pointing = true;
    if (this.state !== 'drawing') { this.addSlash(e); return; }
    if (this.activeStroke) return;
    const p = this.glyphPt(e);
    this.activeStroke = { id: e.pointerId, pts: [p] };
    this.addSlash(e);
    this.nudgeSound(playWhoosh);
  }

  onMove(e) {
    if (!this.running) return;
    const s = this.screenPt(e);
    const now = performance.now() / 1000;
    this.trail.push({ x: s.x, y: s.y, t: now });
    if (this.trail.length > 48) this.trail.shift();
    if (!this.activeStroke || e.pointerId !== this.activeStroke.id) return;
    e.preventDefault();
    const p = this.glyphPt(e);
    const last = this.activeStroke.pts[this.activeStroke.pts.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.3) this.activeStroke.pts.push(p);
  }

  onUp(e) {
    this.pointing = false;
    if (!this.activeStroke || e.pointerId !== this.activeStroke.id) return;
    const pts = this.activeStroke.pts;
    this.activeStroke = null;
    try { this.canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (this.state !== 'drawing' || !this.round) return;
    const expected = this.round.strokes[this.round.index];
    if (!expected) return;
    const res = matchStroke(pts, expected, { scale: 1.06 });
    if (res.tooShort) return; // a tap is just a sword flourish
    if (res.ok) this.goodStroke(expected);
    else this.badStroke();
  }

  onCancel(e) {
    this.pointing = false;
    if (this.activeStroke && e.pointerId === this.activeStroke.id) this.activeStroke = null;
  }

  nudgeSound(fn) {
    if (!this.sound) return;
    try { fn(this.opt.ctx()); } catch (e) { /* audio not ready */ }
  }

  goodStroke(expected) {
    this.round.index++;
    this.spawnStrokeSparks(expected);
    this.nudgeSound(playTick);
    if (this.round.index >= this.round.strokes.length) {
      const a = expected[0];
      const b = expected[expected.length - 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      this.successSplit({ x: dx / len, y: dy / len });
    } else {
      this.updatePrompt();
    }
  }

  badStroke() {
    this.round.timeLeft = Math.max(0.001, this.round.timeLeft - WRONG_PENALTY);
    this.round.shake = 0.4;
    this.round.flash = 0.45;
    this.nudgeSound(playError);
    this.updateHud();
  }

  // ------------------------------------------------------------------ scoring
  comboMult() { return 1 + Math.min(this.combo, 10) * 0.05; }

  successSplit(dir) {
    const n = this.round.strokes.length;
    const gain = Math.round(n * 10 * this.comboMult());
    this.score += gain;
    this.state = 'splitting';
    this.stateT = 0;
    this.round.splitDir = dir;
    this.round.flash = 0;
    this.spawnCoins(n, gain);
    const cx = this.box.x + this.box.size / 2;
    const cy = this.box.y + this.box.size * 0.5;
    this.floats.push({ text: '+' + gain, x: cx, y: cy - this.pouchR, t: 0, life: 1.1 });
    this.slashes.push({
      x: cx, y: cy, t: performance.now() / 1000, angle: Math.atan2(dir.y, dir.x),
      big: true, life: 0.5, r0: this.pouchR * 0.6, r1: this.pouchR * 1.9,
    });
    this.combo++;
    this.nudgeSound(playSplit);
    setTimeout(() => { if (this.running) this.nudgeSound(playCoin); }, 70);
    this.updateHud();
  }

  spawnCoins(n, gain) {
    const cx = this.box.x + this.box.size / 2;
    const cy = this.box.y + this.box.size * 0.5;
    const count = clamp(3 + n * 2, 5, 16);
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.12 + Math.random() * 0.76);
      const sp = 170 + Math.random() * 300;
      this.coins.push({
        x: cx + (Math.random() - 0.5) * this.pouchR * 0.7,
        y: cy + (Math.random() - 0.5) * this.pouchR * 0.5,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        r: 5 + Math.random() * 5,
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 14,
        life: 1.3 + Math.random() * 0.5,
        age: 0,
      });
    }
    this.coins.push({
      x: cx, y: cy, vx: 0, vy: -160, r: 12, rot: 0, spin: 4,
      life: 1.2, age: 0, special: true, value: gain,
    });
  }

  spawnStrokeSparks(stroke) {
    for (let i = 0; i < stroke.length; i += 3) {
      const [gx, gy] = stroke[i];
      const x = this.box.x + (gx / 100) * this.box.size;
      const y = this.box.y + (gy / 100) * this.box.size;
      for (let k = 0; k < 2; k++) {
        const a = Math.random() * 6.28;
        const sp = 40 + Math.random() * 140;
        this.sparks.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
          life: 0.35 + Math.random() * 0.3, age: 0,
          r: 1.5 + Math.random() * 2.2,
          color: Math.random() < 0.5 ? this.pal.gold : this.pal.jade,
        });
      }
    }
  }

  // ------------------------------------------------------------------- update
  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastT) / 1000));
    this.lastT = now;
    this.stateT += dt;
    this.update(dt, now / 1000);
    this.draw(now / 1000);
    if (this.running) this.raf = requestAnimationFrame(this.loop);
  }

  update(dt, now) {
    this.trail = this.trail.filter((p) => now - p.t < 0.3);
    this.slashes = this.slashes.filter((s) => now - s.t < s.life);
    this.sparks = this.sparks.filter((p) => {
      p.age += dt;
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.age < p.life;
    });
    this.coins = this.coins.filter((c) => {
      c.age += dt;
      c.vy += 1050 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.spin * dt;
      const floor = this.H - c.r - 6;
      if (c.y > floor) { c.y = floor; c.vy *= -0.42; c.vx *= 0.72; c.spin *= 0.7; }
      return c.age < c.life && c.y < this.H + 40;
    });
    this.floats = this.floats.filter((f) => {
      f.t += dt;
      f.y -= 34 * dt;
      return f.t < f.life;
    });
    if (this.round) {
      this.round.shake = Math.max(0, this.round.shake - dt);
      this.round.flash = Math.max(0, this.round.flash - dt * 1.6);
    }

    if (this.state === 'flying') {
      this.pouch.t = Math.min(1, this.pouch.t + dt / this.pouch.dur);
      if (this.pouch.t >= 1) {
        this.state = 'drawing';
        this.stateT = 0;
        this.round.timeLeft = this.round.timeLimit;
        this.updatePrompt();
        this.nudgeSound(playTick);
      }
    } else if (this.state === 'drawing') {
      this.round.timeLeft -= dt;
      if (this.round.timeLeft <= 0) this.timeout();
      else this.updateTimer();
    } else if (this.state === 'splitting') {
      if (this.stateT >= SPLIT_TIME) { this.nextRound(); }
    } else if (this.state === 'failing') {
      if (this.stateT >= 1.15) {
        if (this.lives <= 0) this.renderEnd();
        else this.nextRound();
      }
    }
  }

  timeout() {
    this.lives--;
    this.combo = 0;
    this.state = 'failing';
    this.stateT = 0;
    this.round.timeLeft = 0;
    this.round.flash = 0.6;
    this.round.shake = 0.5;
    this.updateHud();
    this.nudgeSound(playError);
  }

  /** Hidden dev-tool hooks (album/kp-dev.js): finish the character or skip it. */
  devInfo() {
    if (!this.running || !this.round) return null;
    return {
      kind: 'ninja',
      canCorrect: this.state === 'flying' || this.state === 'drawing',
      canSkip: !(this.state === 'failing' && this.lives <= 0),
      canComplete: true,
    };
  }

  devCorrect() {
    if (!this.running || !this.round) return false;
    if (this.state === 'flying') {
      this.pouch.t = 1;
      this.state = 'drawing';
      this.stateT = 0;
      this.round.timeLeft = this.round.timeLimit;
      this.updatePrompt();
    }
    if (this.state !== 'drawing') return false;
    this.activeStroke = null;
    while (this.round.index < this.round.strokes.length) {
      this.goodStroke(this.round.strokes[this.round.index]);
    }
    return true;
  }

  devSkip() {
    if (!this.running || !this.round) return false;
    if (this.state === 'failing' && this.lives <= 0) { this.renderEnd(); return true; }
    this.activeStroke = null;
    this.startRound();
    return true;
  }

  devComplete() {
    if (!this.running) return false;
    this.activeStroke = null;
    this.renderEnd();
    return true;
  }

  // --------------------------------------------------------------------- draw
  draw(now) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    this.drawBackground(ctx, now);
    this.drawPouchLayer(ctx);
    const cutaway = this.state === 'splitting' && this.stateT > 0.22;
    if (this.state !== 'flying' && this.round && !cutaway) this.drawGlyph(ctx, now);
    if (this.state === 'drawing') this.drawTimer(ctx);
    this.drawCoins(ctx);
    this.drawSparks(ctx);
    this.drawFloats(ctx);
    this.drawBlade(ctx, now);
    if (this.round && this.round.flash > 0) {
      ctx.fillStyle = `rgba(255, 92, 60, ${this.round.flash * 0.22})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  drawBackground(ctx, now) {
    const p = this.pal;
    const g = ctx.createLinearGradient(0, 0, 0, this.H);
    g.addColorStop(0, p.sky1);
    g.addColorStop(0.58, p.sky2);
    g.addColorStop(1, p.sky3);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, this.H);

    // Sun by day, moon by night.
    const ox = this.W * 0.8;
    const oy = this.H * 0.18;
    const orad = Math.min(this.W, this.H) * 0.09;
    const glow = ctx.createRadialGradient(ox, oy, orad * 0.3, ox, oy, orad * 3.1);
    glow.addColorStop(0, p.orbGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ox, oy, orad * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.orb;
    ctx.beginPath();
    ctx.arc(ox, oy, orad, 0, Math.PI * 2);
    ctx.fill();
    if (getTheme() === 'dark') {
      // A soft crescent bite makes the moon read as a moon, not a light bulb.
      ctx.fillStyle = p.sky1;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(ox + orad * 0.5, oy - orad * 0.3, orad * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (getTheme() === 'dark') {
      for (const s of this.stars) {
        const tw = 0.55 + 0.45 * Math.sin(now * 1.6 + s.tw);
        ctx.globalAlpha = tw;
        ctx.fillStyle = p.star;
        ctx.beginPath();
        ctx.arc(s.x * this.W, s.y * this.H, s.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      for (const c of this.clouds) {
        const x = ((c.x + now * 0.006) % 1.15 - 0.08) * this.W;
        const y = c.y * this.H;
        ctx.fillStyle = p.cloud;
        ctx.globalAlpha = c.a;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(x + i * c.w * this.W * 0.34, y + (i % 2) * 6, c.w * this.W * 0.28, c.w * this.W * 0.15, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    // Two soft hills along the bottom.
    ctx.fillStyle = p.hill1;
    ctx.beginPath();
    ctx.moveTo(0, this.H);
    ctx.lineTo(0, this.H * 0.83);
    ctx.quadraticCurveTo(this.W * 0.24, this.H * 0.69, this.W * 0.52, this.H * 0.86);
    ctx.quadraticCurveTo(this.W * 0.78, this.H * 1.0, this.W, this.H * 0.8);
    ctx.lineTo(this.W, this.H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.hill2;
    ctx.beginPath();
    ctx.moveTo(0, this.H);
    ctx.lineTo(0, this.H * 0.94);
    ctx.quadraticCurveTo(this.W * 0.36, this.H * 0.83, this.W * 0.64, this.H * 0.96);
    ctx.quadraticCurveTo(this.W * 0.84, this.H * 1.04, this.W, this.H * 0.9);
    ctx.lineTo(this.W, this.H);
    ctx.closePath();
    ctx.fill();

    const v = ctx.createRadialGradient(this.W / 2, this.H * 0.48, Math.min(this.W, this.H) * 0.2,
      this.W / 2, this.H * 0.48, Math.max(this.W, this.H) * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, p.vignette);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, this.W, this.H);
  }

  pouchPos() {
    const pu = this.pouch;
    if (!pu) return null;
    if (this.state === 'flying') {
      const t = pu.t;
      const e = 1 - Math.pow(1 - t, 3);
      return {
        x: pu.x0 + (pu.x1 - pu.x0) * e,
        y: pu.y0 + (pu.y1 - pu.y0) * e - Math.sin(Math.PI * e) * this.H * 0.06,
        rot: pu.rot0 * (1 - e),
        alpha: 1,
        scale: 1,
      };
    }
    if (this.state === 'drawing') {
      return { x: pu.x1, y: pu.y1, rot: 0, alpha: 0.34, scale: 1 };
    }
    if (this.state === 'splitting') {
      return { x: pu.x1, y: pu.y1, rot: 0, alpha: 0, scale: 1 };
    }
    if (this.state === 'failing') {
      const t = clamp(this.stateT / 1.15, 0, 1);
      return {
        x: pu.x1 + Math.sin(t * 7) * 10,
        y: pu.y1 + t * t * this.H * 0.5,
        rot: t * 1.4,
        alpha: 1 - t * 0.7,
        scale: 1 - t * 0.15,
      };
    }
    return null;
  }

  drawPouchLayer(ctx) {
    if (!this.pouch) return;
    const r = this.pouchR;
    if (this.state === 'splitting') {
      const t = clamp(this.stateT / SPLIT_TIME, 0, 1);
      const d = this.stateT;
      const dir = this.round ? this.round.splitDir : { x: 1, y: -1 };
      const nx = dir.x || 0.7;
      const ny = dir.y || -0.7;
      const spread = r * (0.3 + d * 2.3);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(this.pouch.x1 + nx * spread * side, this.pouch.y1 + ny * spread * side + d * d * 240);
        ctx.rotate(nx * side * (0.5 + d * 1.6));
        ctx.beginPath();
        if (side < 0) ctx.rect(-r * 3, -r * 3, r * 3, r * 6);
        else ctx.rect(0, -r * 3, r * 3, r * 6);
        ctx.clip();
        ctx.globalAlpha = 1 - t * 0.45;
        this.paintPouch(ctx, r);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return;
    }
    const pos = this.pouchPos();
    if (!pos) return;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(pos.rot);
    ctx.scale(pos.scale, pos.scale);
    ctx.globalAlpha = pos.alpha;
    this.paintPouch(ctx, r);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  paintPouch(ctx, r) {
    const p = this.pal;
    const body = ctx.createLinearGradient(-r * 0.6, -r * 0.5, r * 0.7, r * 1.1);
    body.addColorStop(0, p.pouch);
    body.addColorStop(1, p.pouch2);

    // Bag body.
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.28);
    ctx.bezierCurveTo(r * 0.52, -r * 0.2, r * 0.94, r * 0.36, r * 0.72, r * 0.82);
    ctx.bezierCurveTo(r * 0.52, r * 1.2, -r * 0.52, r * 1.2, -r * 0.72, r * 0.82);
    ctx.bezierCurveTo(-r * 0.94, r * 0.36, -r * 0.52, -r * 0.2, 0, -r * 0.28);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.stroke();

    // Gathered neck.
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, -r * 0.3);
    ctx.quadraticCurveTo(-r * 0.34, -r * 0.62, -r * 0.1, -r * 0.68);
    ctx.quadraticCurveTo(0, -r * 0.71, r * 0.1, -r * 0.68);
    ctx.quadraticCurveTo(r * 0.34, -r * 0.62, r * 0.28, -r * 0.3);
    ctx.closePath();
    ctx.fillStyle = p.pouch2;
    ctx.fill();

    // Gold tie.
    ctx.fillStyle = p.trim;
    rrect(ctx, -r * 0.31, -r * 0.42, r * 0.62, r * 0.13, r * 0.06);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = Math.max(1, r * 0.015);
    ctx.stroke();

    // Coin emblem with a square hole.
    ctx.beginPath();
    ctx.arc(0, r * 0.34, r * 0.31, 0, Math.PI * 2);
    ctx.fillStyle = p.coin;
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.strokeStyle = p.coinEdge;
    ctx.stroke();
    ctx.fillStyle = p.pouch2;
    ctx.fillRect(-r * 0.1, r * 0.24, r * 0.2, r * 0.2);

    // Little shine.
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.02, r * 0.16, r * 0.26, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
  }

  drawGlyph(ctx, now) {
    const { box, pal: p } = this;
    const r = this.round;
    let sx = 0;
    let sy = 0;
    if (r.shake > 0) {
      const amp = r.shake * 7;
      sx = Math.sin(now * 56) * amp;
      sy = Math.cos(now * 47) * amp * 0.4;
    }
    ctx.save();
    ctx.translate(box.x + sx, box.y + sy);
    ctx.scale(box.size / 100, box.size / 100);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const hint = this.level.hint;
    const entry = r.entry;
    const strokes = r.strokes;

    if (hint === 'full' && entry.p) {
      const paths = this.glyphPaths(r.char);
      for (let i = 0; i < paths.length; i++) {
        if (i < r.index) {
          ctx.fillStyle = p.ink;
          ctx.fill(paths[i]);
        } else {
          ctx.fillStyle = p.ghostFill;
          ctx.fill(paths[i]);
        }
      }
    } else {
      // Skeleton from the stroke centre lines. Even 'hard' keeps a very faint
      // target so a learner can read the character they are asked to write.
      const ghostAlpha = hint === 'start' ? 0.9 : 0.55;
      ctx.strokeStyle = p.ghostLine;
      ctx.globalAlpha = ghostAlpha;
      ctx.lineWidth = hint === 'start' ? 3.2 : 2.6;
      for (const s of strokes) this.traceLine(ctx, s);
      ctx.globalAlpha = 1;
      // Completed strokes fill in as ink.
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = hint === 'start' ? 4.6 : 4.2;
      for (let i = 0; i < r.index; i++) this.traceLine(ctx, strokes[i]);
      // The current stroke gets a soft glow so it reads as "your turn".
      if (r.index < strokes.length && this.state === 'drawing') {
        ctx.strokeStyle = p.jade;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 6;
        this.traceLine(ctx, strokes[r.index]);
        ctx.globalAlpha = 1;
      }
    }

    // Start point and stroke numbers (easy: numbers + dot, normal: dot only).
    if (this.state === 'drawing' && r.index < strokes.length) {
      const start = strokes[r.index][0];
      if (hint === 'full' || hint === 'start') {
        const rad = hint === 'full' ? 3.4 : 2.9;
        const pulse = 1 + Math.sin(now * 5) * 0.16;
        ctx.beginPath();
        ctx.arc(start[0], start[1], rad * 1.9 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(87,182,168,0.22)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(start[0], start[1], rad, 0, Math.PI * 2);
        ctx.fillStyle = p.jade;
        ctx.fill();
        ctx.lineWidth = 0.9;
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.stroke();
      }
      if (hint === 'full') {
        ctx.font = '800 5px "Noto Sans SC", "PingFang SC", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < strokes.length; i++) {
          const [x, y] = strokes[i][0];
          ctx.fillStyle = i < r.index ? p.jade : i === r.index ? p.ink : p.number;
          ctx.fillText(String(i + 1), x + 5.2, y - 4.4);
        }
      }
    }
    ctx.restore();
  }

  glyphPaths(ch) {
    if (this.pathCache.has(ch)) return this.pathCache.get(ch);
    const entry = HANZI_ENTRIES[ch];
    const list = entry && entry.p ? entry.p.map((d) => {
      try { return new Path2D(d); } catch (e) { return null; }
    }).filter(Boolean) : [];
    this.pathCache.set(ch, list);
    return list;
  }

  traceLine(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }

  drawTimer(ctx) {
    const p = this.pal;
    const r = this.round;
    const frac = clamp(r.timeLeft / r.timeLimit, 0, 1);
    const w = this.box.size * 0.9;
    const x = this.box.x + (this.box.size - w) / 2;
    let y = this.box.y + this.box.size + 16;
    if (y > this.H - 12) y = this.box.y - 18;
    const h = 9;
    ctx.fillStyle = p.bar;
    rrect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    const color = frac > 0.5 ? p.jade : frac > 0.22 ? p.gold : p.ko;
    ctx.fillStyle = color;
    rrect(ctx, x, y, Math.max(h, w * frac), h, h / 2);
    ctx.fill();
    if (frac <= 0.22) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(performance.now() / 90);
      ctx.fillStyle = p.ko;
      rrect(ctx, x, y, Math.max(h, w * frac), h, h / 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawCoins(ctx) {
    const p = this.pal;
    for (const c of this.coins) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, c.age - c.life * 0.7) / (c.life * 0.3));
      ctx.fillStyle = p.coin;
      ctx.strokeStyle = p.coinEdge;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const hole = c.r * 0.34;
      ctx.fillStyle = p.pouch2;
      ctx.fillRect(-hole, -hole, hole * 2, hole * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, c.r * 0.66, -2.4, -1.2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawSparks(ctx) {
    for (const s of this.sparks) {
      const a = 1 - s.age / s.life;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.6 + a * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloats(ctx) {
    const p = this.pal;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of this.floats) {
      const a = 1 - f.t / f.life;
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = '800 26px "Noto Sans SC", "PingFang SC", system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = p.floatGold;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawBlade(ctx, now) {
    const p = this.pal;
    const boost = this.pointing ? 1 : 0.42;
    // Fading pointer trail: a wide coloured glow, a thinner core, then white.
    if (this.trail.length > 1) {
      const pts = this.trail;
      if (ctx.globalCompositeOperation !== undefined) ctx.globalCompositeOperation = 'lighter';
      for (const [w, color, alpha] of [
        [20, p.gold, 0.10 * boost],
        [11, p.jade, 0.20 * boost],
        [4.5, '#ffffff', 0.9 * boost],
      ]) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = w;
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (ctx.globalCompositeOperation !== undefined) ctx.globalCompositeOperation = 'source-over';
    }
    // Short expanding arcs at each tap / slash.
    for (const s of this.slashes) {
      const t = clamp((now - s.t) / s.life, 0, 1);
      const rad = s.r0 + (s.r1 - s.r0) * t;
      const a = (1 - t) * 0.85;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.beginPath();
      ctx.arc(0, 0, rad, -0.9, 0.9);
      ctx.lineCap = 'round';
      ctx.lineWidth = s.big ? 7 * (1 - t) + 2 : 5 * (1 - t) + 1.5;
      ctx.strokeStyle = s.big ? p.gold : '#ffffff';
      ctx.globalAlpha = a;
      ctx.stroke();
      ctx.lineWidth = Math.max(1, ctx.lineWidth * 0.35);
      ctx.strokeStyle = p.jade;
      ctx.globalAlpha = a * 0.7;
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------- HUD
  updateHud() {
    if (!this.$('[data-el=score]')) return;
    this.$('[data-el=score]').textContent = String(this.score);
    this.$('[data-el=best]').textContent = String(Math.max(this.best || 0, this.score));
    const comboBox = this.$('[data-el=comboBox]');
    const combo = this.$('[data-el=combo]');
    if (this.combo > 0) {
      comboBox.hidden = false;
      combo.textContent = '×' + this.comboMult().toFixed(2);
    } else {
      comboBox.hidden = true;
    }
    const lives = this.$('[data-el=lives]');
    lives.textContent = '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, LIVES - this.lives));
    lives.classList.toggle('low', this.lives <= 1);
  }

  updateSound() {
    const b = this.$('[data-act=sound]');
    if (!b) return;
    b.textContent = this.sound ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', String(this.sound));
    b.setAttribute('aria-label', tri('Sesi aç/kapat', 'Toggle sound', '开关声音'));
  }

  updatePrompt() {
    const r = this.round;
    if (!r) return;
    const n = r.strokes.length;
    const charEl = this.$('[data-el=char]');
    if (charEl) charEl.textContent = r.char;
    const meta = this.$('[data-el=meta]');
    if (meta) {
      const done = Math.min(r.index, n);
      meta.textContent = tri(
        `${Math.min(r.index + 1, n)} / ${n} vuruş`,
        `stroke ${Math.min(r.index + 1, n)} / ${n}`,
        `第 ${Math.min(r.index + 1, n)} / ${n} 笔`);
      meta.dataset.done = String(done);
    }
  }

  updateTimer() { /* timer is painted on the canvas; nothing to do for the DOM */ }

  // ------------------------------------------------------------------ result
  renderEnd() {
    this.stop();
    const prev = this.bests[this.levelId] || 0;
    const isNew = this.score > prev;
    if (isNew) {
      this.bests[this.levelId] = this.score;
      writeJSON(BEST_KEY, this.bests);
    }
    const best = Math.max(prev, this.score);
    this.root.innerHTML = `
      <div class="mini-shell ninja-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">${tri('Oyunlar', 'Games', '小游戏')}</button><span>${tri('汉字忍者', 'Hanzi Ninja', '汉字忍者')} · ${this.level.name}</span></nav>
        <section class="lesson-done ninja-done">
          <span class="ninja-done-art" aria-hidden="true">🪙</span>
          <h2>${tri(`${this.score} puan`, `${this.score} points`, `得分 ${this.score}`)}</h2>
          <p class="sub">${isNew
            ? tri('Yeni rekor! Bıçak bugün çok keskin.', 'A new personal best! The blade is sharp today.', '新纪录！今天的刀法真利落。')
            : tri(`Bu seviyede en iyin: ${best} puan.`, `Your best on this level: ${best} points.`, `这一关的最好成绩：${best} 分。`)}</p>
          <div class="ninja-result-stats">
            <span><small>${tri('Tur', 'Rounds', '回合')}</small><b>${this.rounds}</b></span>
            <span><small>${tri('En iyi', 'Best', '最好')}</small><b>${best}</b></span>
            <span><small>${tri('Can', 'Lives left', '剩余生命')}</small><b>${Math.max(0, this.lives)} / ${LIVES}</b></span>
          </div>
          <div class="buttons center">
            <button class="btn big" type="button" data-act="again">${tri('Bir daha oyna', 'Play again', '再玩一次')}</button>
            <button class="btn ghost" type="button" data-act="back2">${tri('Başka oyun', 'Another game', '换一个游戏')}</button>
          </div>
        </section>
      </div>`;
    const back = () => this.opt.onBack();
    this.$('[data-act=back]').onclick = back;
    this.$('[data-act=back2]').onclick = back;
    this.$('[data-act=again]').onclick = () => this.open(this.levelId);
  }

  // ------------------------------------------------------------------- shell
  renderShell() {
    this.root.innerHTML = `
      <div class="mini-shell ninja-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">${tri('Oyunlar', 'Games', '小游戏')}</button><span>${tri('汉字忍者', 'Hanzi Ninja', '汉字忍者')} · ${this.level.name}</span></nav>
        <div class="ninja-top">
          <div class="ninja-stat"><small>${tri('Puan', 'Score', '分数')}</small><b data-el="score">0</b></div>
          <div class="ninja-stat combo" data-el="comboBox" hidden><small>${tri('Kombo', 'Combo', '连击')}</small><b data-el="combo">×1.00</b></div>
          <div class="ninja-stat"><small>${tri('En iyi', 'Best', '最好')}</small><b data-el="best">${this.best}</b></div>
          <div class="ninja-spacer"></div>
          <div class="ninja-lives" data-el="lives" aria-label="${tri('Canlar', 'Lives', '生命')}">♥♥♥</div>
          <button type="button" class="ninja-sound" data-act="sound" aria-pressed="true">🔊</button>
        </div>
        <div class="ninja-wrap" data-el="wrap">
          <canvas class="ninja-canvas" data-el="canvas"></canvas>
          <div class="ninja-prompt" data-el="prompt">
            <b class="np-char" data-el="char"></b>
            <span class="np-meta" data-el="meta"></span>
          </div>
          <p class="ninja-tip">${this.hintText()}</p>
        </div>
      </div>`;
  }

  hintText() {
    const hint = this.level.hint;
    if (hint === 'full') {
      return tri('Soluk karakteri izle: noktadan başla, numaraları sırayla çiz.',
        'Trace the faint character: start at the dot and follow the numbers.',
        '照着淡字写：从圆点开始，按号码顺序一笔一笔写。');
    }
    if (hint === 'start') {
      return tri('Noktadan başla; vuruş sırasını kendin hatırla.',
        'Start at the dot; remember the stroke order yourself.',
        '从圆点开始，笔顺要自己记住。');
    }
    return tri('İpucu yok: başlangıç noktası da yok. Karakteri doğru sırayla yaz.',
      'No hints: not even a start point. Write the character in the right order.',
      '没有提示，也没有起点：按正确笔顺写出这个字。');
  }

  $(sel) { return this.root.querySelector(sel); }
}

return { NINJA_LEVELS, NINJA_LIVES, timeLimitFor, HanziNinja };
})();

