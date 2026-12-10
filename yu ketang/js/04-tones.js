/* 鱼课堂 — tone models, vowel synth, sound effects.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m5 = (() => {
const { T } = __m6;
// Pedagogical tone models on the Chao 1-5 pitch scale.
// Each shape is a list of [time 0..1, Chao level] control points.
// `shape` is what the player sees. `variants` are the forms the classifier
// accepts, taken from how native speakers actually say isolated syllables
// (checked against real recordings in tests/real.test.mjs).


const TONES = {
  1: {
    get name() { return T('Birinci ton', 'First tone', '第一声'); },
    get alias() { return T('Düz ton', 'Level', '阴平'); },
    chao: '55', color: '#d2412f',
    shape: [[0, 5], [1, 5]],
    variants: [
      [[0, 5], [1, 5]],
      [[0, 4.2], [0.18, 5], [1, 5]],            // short rise into the vowel after the consonant
    ],
  },
  2: {
    get name() { return T('İkinci ton', 'Second tone', '第二声'); },
    get alias() { return T('Yükselen ton', 'Rising', '阳平'); },
    chao: '35', color: '#d98a12',
    shape: [[0, 3], [0.2, 2.9], [1, 5]],
    variants: [
      [[0, 3], [0.2, 2.9], [1, 5]],
      [[0, 3.3], [0.32, 2.6], [1, 5]],          // small dip before the rise (very common)
    ],
  },
  3: {
    get name() { return T('Üçüncü ton', 'Third tone', '第三声'); },
    get alias() { return T('Alçalıp yükselen', 'Dipping', '上声'); },
    chao: '214', color: '#2f8a52',
    shape: [[0, 2.2], [0.45, 1], [0.6, 1], [1, 4]],
    variants: [
      [[0, 2.2], [0.45, 1], [0.6, 1], [1, 4]],  // textbook 214
      [[0, 3], [0.45, 1], [0.6, 1], [1, 3.6]],  // deeper fall, as natives say it
      [[0, 3], [0.5, 1], [0.8, 1], [1, 1.6]],   // "half third": low dip, rise faint or creaky
    ],
  },
  4: {
    get name() { return T('Dördüncü ton', 'Fourth tone', '第四声'); },
    get alias() { return T('Düşen ton', 'Falling', '去声'); },
    chao: '51', color: '#3657b8',
    shape: [[0, 5], [0.12, 5], [1, 1]],
    variants: [
      [[0, 5], [0.12, 5], [1, 1]],
      [[0, 4.3], [0.25, 5], [1, 1]],            // starts by rising to the peak, then falls
    ],
  },
};

/** Sample a tone shape at n evenly spaced points with cosine easing between control points. */
function sampleShape(shape, n, upTo = 1) {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = (n === 1 ? 0 : i / (n - 1)) * upTo;
    let k = 0;
    while (k < shape.length - 2 && x > shape[k + 1][0]) k++;
    const [x0, y0] = shape[k];
    const [x1, y1] = shape[Math.min(k + 1, shape.length - 1)];
    const u = x1 > x0 ? Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) : 0;
    const e = (1 - Math.cos(Math.PI * u)) / 2;
    out[i] = y0 + (y1 - y0) * e;
  }
  return out;
}

return { TONES, sampleShape };
})();

const __m4 = (() => {
const { TONES, sampleShape } = __m5;
// A small vowel synthesiser that sings a tone contour. Used for 听声调示范
// (play the target contour to the player) and for 示范模式 (feed a synthetic
// voice into the analyser when no microphone is available).


function toneDuration(tone) { return tone === 3 ? 0.62 : 0.46; }

/**
 * Play `tone` on `ctx`. Connects to the speakers and, if given, to `analysisNode`.
 * Returns the duration in seconds.
 */
function speakTone(ctx, tone, { baseHz = 165, stepSt = 1.8, analysisNode = null, volume = 0.22 } = {}) {
  const dur = toneDuration(tone);
  const t0 = ctx.currentTime + 0.05;
  const curve = sampleShape(TONES[tone].shape, 64);
  const hz = new Float32Array(curve.length);
  for (let i = 0; i < curve.length; i++) hz[i] = baseHz * 2 ** (((curve[i] - 3) * stepSt) / 12);

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(hz[0], t0);
  osc.frequency.setValueCurveAtTime(hz, t0, dur);

  // Two formants of an open "a" vowel plus a soft direct path
  const out = ctx.createGain();
  out.gain.value = 0;
  for (const [f, q, g] of [[750, 5, 1.0], [1150, 7, 0.55], [2600, 9, 0.18]]) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = g;
    osc.connect(bp).connect(gain).connect(out);
  }
  const direct = ctx.createBiquadFilter();
  direct.type = 'lowpass';
  direct.frequency.value = 600;
  const dg = ctx.createGain();
  dg.gain.value = 0.25;
  osc.connect(direct).connect(dg).connect(out);

  out.gain.setValueAtTime(0, t0);
  out.gain.linearRampToValueAtTime(volume, t0 + 0.035);
  out.gain.setValueAtTime(volume, t0 + dur - 0.06);
  out.gain.linearRampToValueAtTime(0, t0 + dur);

  out.connect(ctx.destination);
  if (analysisNode) out.connect(analysisNode);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
  osc.onended = () => out.disconnect();
  return dur + 0.05;
}

return { toneDuration, speakTone };
})();

const __m7 = (() => {

// Short synthesised sound effects (no audio files to load).

function noiseBuffer(ctx, seconds) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function playWhoosh(ctx) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 0.4);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(400, t);
  bp.frequency.exponentialRampToValueAtTime(2400, t + 0.3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(t);
}

function playSplash(ctx) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 0.6);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(3000, t);
  lp.frequency.exponentialRampToValueAtTime(300, t + 0.5);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  src.connect(lp).connect(g).connect(ctx.destination);
  src.start(t);
}

/** Rising pentatonic chime for a caught fish. */
function playSuccess(ctx) {
  const t = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = ctx.createGain();
    const s = t + i * 0.09;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.16, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
    o.connect(g).connect(ctx.destination);
    o.start(s);
    o.stop(s + 0.55);
  });
}

/** Soft falling two-note for trash. Gentle on purpose. */
function playTrash(ctx) {
  const t = ctx.currentTime;
  [392, 330].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = ctx.createGain();
    const s = t + i * 0.16;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.12, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.35);
    o.connect(g).connect(ctx.destination);
    o.start(s);
    o.stop(s + 0.4);
  });
}

/** Tiny high blip: one stroke of the character was accepted. */
function playTick(ctx) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(1160, t);
  o.frequency.exponentialRampToValueAtTime(1620, t + 0.06);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.16);
}

/** Metallic coin chime: a couple of high partials with a quick decay. */
function playCoin(ctx) {
  const t = ctx.currentTime;
  [1568, 2093, 2637].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = ctx.createGain();
    const s = t + i * 0.028;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.12 - i * 0.025, s + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.28);
    o.connect(g).connect(ctx.destination);
    o.start(s);
    o.stop(s + 0.3);
  });
}

/** Cloth rip plus a low thud when the pouch splits. */
function playSplit(ctx) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 0.3);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(900, t);
  hp.frequency.exponentialRampToValueAtTime(2600, t + 0.18);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.22, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  src.connect(hp).connect(g).connect(ctx.destination);
  src.start(t);
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(90, t + 0.2);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  o.connect(og).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.26);
}

/** Low, gentle buzz for a wrong stroke or a lost life. */
function playError(ctx) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(120, t + 0.16);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 720;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(lp).connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.22);
}

return { playWhoosh, playSplash, playSuccess, playTrash, playTick, playCoin, playSplit, playError };
})();

