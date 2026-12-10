/* 鱼课堂 — pinyin mark, clips, speech, tone staff, mouth shapes.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m26 = (() => {

// Numbered pinyin → tone-marked pinyin ("ma3" → "mǎ", "shui3" → "shuǐ").

const MARKS = {
  a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ',
};

function markPinyin(syl, tone) {
  const s = syl.replace('v', 'ü');
  if (!tone || tone > 4) return s;
  // Standard rule: a or e takes the mark; in "ou" the o does; otherwise the last vowel
  let idx = s.search(/[ae]/);
  if (idx < 0) idx = s.indexOf('ou');
  if (idx < 0) {
    for (let i = s.length - 1; i >= 0; i--) if ('iouü'.includes(s[i])) { idx = i; break; }
  }
  if (idx < 0) return s;
  const v = s[idx];
  return s.slice(0, idx) + MARKS[v][tone - 1] + s.slice(idx + 1);
}

return { markPinyin };
})();

const __m24 = (() => {
const { AUDIO_BANK } = __m25;
const { markPinyin } = __m26;
// Native-speaker clips from the audio bank: decode once, play with optional
// routing into the analyser (used as the demo voice), pick varied speakers.



const buffers = new Map();

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function decode(ctx, clip) {
  if (buffers.has(clip.id)) return buffers.get(clip.id);
  const bytes = b64ToBytes(clip.data);
  const buf = await new Promise((resolve, reject) => {
    // Safari still wants the callback form
    const p = ctx.decodeAudioData(bytes.buffer, resolve, reject);
    if (p && p.then) p.then(resolve, reject);
  });
  buffers.set(clip.id, buf);
  return buf;
}

const SPEAKER_NAME = { A: '发音人一', B: '发音人二', C: '发音人三' };

function clipLabel(clip) {
  return { hanzi: clip.hanzi, pinyin: markPinyin(clip.syl, clip.tone) };
}

/**
 * Play a clip. Resolves with { duration } as soon as playback starts and
 * exposes `ended` (a promise) for when it finishes.
 */
async function playClip(ctx, clip, { analysisNode = null, gain = 1 } = {}) {
  const buf = await decode(ctx, clip);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(g);
  g.connect(ctx.destination);
  if (analysisNode) g.connect(analysisNode);
  const ended = new Promise((r) => { src.onended = () => { g.disconnect(); r(); }; });
  src.start();
  return { duration: buf.duration, ended };
}

/** Preload a set of clips so the first play starts without delay. */
function preload(ctx, clips) {
  return Promise.all(clips.map((c) => decode(ctx, c).catch(() => null)));
}

let lastSpeaker = null;

/** Clips for a lesson word: the character recording plus syllable recordings of the same tone. */
function clipsForWord(hanzi, syl, tone) {
  return AUDIO_BANK.filter((c) => c.tone === tone && (c.hanzi === hanzi || (!c.hanzi && c.syl === syl)));
}

/** Pick one clip, rotating speakers so the learner hears different voices. */
function pickVaried(clips) {
  if (!clips.length) return null;
  const other = clips.filter((c) => c.sp !== lastSpeaker);
  const pool = other.length ? other : clips;
  const c = pool[Math.floor(Math.random() * pool.length)];
  lastSpeaker = c.sp;
  return c;
}

/** Any clip of a tone; okOnly = only clips the detector recognises (for the demo voice). */
function clipsForTone(tone, { okOnly = false } = {}) {
  return AUDIO_BANK.filter((c) => c.tone === tone && (!okOnly || c.ok));
}

/**
 * A listening set: n items over the given tones, balanced, shuffled,
 * different speakers and syllables, no tone three times in a row.
 */
function listeningSet(tones, n) {
  const want = [];
  for (let i = 0; i < n; i++) want.push(tones[i % tones.length]);
  for (let i = want.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [want[i], want[j]] = [want[j], want[i]];
  }
  const items = [];
  let lastSyl = null;
  for (const t of want) {
    const pool = AUDIO_BANK.filter((c) => c.tone === t && c.syl !== lastSyl);
    const c = pickVaried(pool.length ? pool : clipsForTone(t));
    lastSyl = c.syl;
    items.push(c);
  }
  return items;
}

/** Clips of one syllable (optionally one tone), e.g. 'a' or 'yi'. */
function clipsForSyl(syl, tone = null) {
  return AUDIO_BANK.filter((c) => c.syl === syl && (tone == null || c.tone === tone));
}

/**
 * Listening set for finals: n items, balanced over `keys`, random tones and voices.
 * sylOf maps a final ('ü') to how its recordings are named ('yu').
 */
function finalsSet(keys, sylOf, n, tone = null) {
  const want = [];
  for (let i = 0; i < n; i++) want.push(keys[i % keys.length]);
  for (let i = want.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [want[i], want[j]] = [want[j], want[i]];
  }
  return want.map((k) => ({ clip: pickVaried(clipsForSyl(sylOf(k), tone)), answer: k }));
}

/** Minimal-pair listening: same syllable and speaker, 2nd vs 3rd tone. */
function contrastSet(n) {
  const pairs = [];
  for (const a of AUDIO_BANK.filter((c) => c.tone === 2 && !c.hanzi)) {
    const b = AUDIO_BANK.find((c) => c.tone === 3 && c.sp === a.sp && c.syl === a.syl && !c.hanzi);
    if (b) pairs.push([a, b]);
  }
  const items = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
    items.push(i % 2 === 0 ? a : b);
  }
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Syllables recorded in all four tones (plain syllables, not characters): for the listening games. */
function fourToneSyllables() {
  const by = new Map();
  for (const c of AUDIO_BANK) {
    if (c.hanzi) continue;
    if (!by.has(c.syl)) by.set(c.syl, new Set());
    by.get(c.syl).add(c.tone);
  }
  return [...by].filter(([, t]) => t.size === 4).map(([s]) => s);
}

/** One random clip of a plain syllable in a tone (any speaker). */
function randomClip(syl, tone) {
  const pool = AUDIO_BANK.filter((c) => !c.hanzi && c.syl === syl && c.tone === tone);
  return pool[Math.floor(Math.random() * pool.length)] || null;
}

return { SPEAKER_NAME, clipLabel, playClip, preload, clipsForWord, pickVaried, clipsForTone, listeningSet, clipsForSyl, finalsSet, contrastSet, fourToneSyllables, randomClip };
})();

const __m27 = (() => {
const { speakTone } = __m4;
// Spoken examples. Uses the browser's built-in Mandarin voice (Web Speech API)
// when one is installed; otherwise sings the tone contour with toneSynth.
// Returns a promise that resolves when playback has finished.


let zhVoice = null;
let voicesReady = false;

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return;
  voicesReady = true;
  const zh = voices.filter((v) => /^zh(-|_)?(CN|Hans)?/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang + v.name));
  zhVoice = zh.find((v) => v.localService) || zh[0] || null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}

function hasMandarinVoice() {
  if (!voicesReady) pickVoice();
  return !!zhVoice;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Say a word with a real Mandarin voice; falls back to the tone contour. */
async function speakWord(ctx, hanzi, tone) {
  if (hasMandarinVoice()) {
    const ok = await new Promise((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(hanzi);
        u.voice = zhVoice;
        u.lang = zhVoice.lang;
        u.rate = 0.75;
        let started = false;
        u.onstart = () => { started = true; };
        u.onend = () => resolve(true);
        u.onerror = () => resolve(false);
        window.speechSynthesis.speak(u);
        // Some browsers never fire events when speech is blocked
        setTimeout(() => { if (!started) { window.speechSynthesis.cancel(); resolve(false); } }, 2500);
        setTimeout(() => resolve(true), 4000);
      } catch (e) {
        resolve(false);
      }
    });
    if (ok) return;
  }
  const dur = speakTone(ctx, tone, { baseHz: 175 });
  await wait(dur * 1000);
}

/** Sing just the contour on "a" (makes the pitch shape easy to hear). */
async function singTone(ctx, tone) {
  const dur = speakTone(ctx, tone, { baseHz: 175 });
  await wait(dur * 1000);
}


return { hasMandarinVoice, speakWord, singTone };
})();

const __m28 = (() => {
const { TONES, sampleShape } = __m5;
// Animated tone staff: the contour is drawn in step with the audio while a hand
// marker travels along it, so sound, picture and gesture always show the same
// movement at the same moment.


const HAND = `
  <g class="hand-icon">
    <circle r="17" class="hand-halo"/>
    <g transform="translate(0,3)">
      <rect x="-8" y="-4" width="16" height="13" rx="5"/>
      <rect x="-8" y="-15" width="3.6" height="13" rx="1.8"/>
      <rect x="-3.8" y="-17.5" width="3.6" height="15" rx="1.8"/>
      <rect x="0.4" y="-16.5" width="3.6" height="14" rx="1.8"/>
      <rect x="4.6" y="-13.5" width="3.4" height="11" rx="1.7"/>
      <rect x="-14" y="-3" width="9" height="3.6" rx="1.8" transform="rotate(-35 -9 -1)"/>
    </g>
  </g>`;

/** Build an animated staff inside `host`. Returns { play(seconds), reset() }. */
function createToneStage(host, tone, { width = 440, height = 170, labels = true, ghost = null } = {}) {
  const t = TONES[tone];
  const left = labels ? 34 : 14, right = 22, top = 24, bottom = 18;
  const X = (u) => left + u * (width - left - right);
  const Y = (lvl) => top + ((5 - lvl) / 4) * (height - top - bottom);
  const pathOf = (shape) => Array.from(sampleShape(shape, 60)).map((v, i) => `${i ? 'L' : 'M'}${X(i / 59).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');

  let grid = '';
  for (let k = 1; k <= 5; k++) {
    grid += `<line x1="${left}" x2="${width - right}" y1="${Y(k)}" y2="${Y(k)}" class="staff-line${k === 3 ? ' mid' : ''}"/>`;
    if (labels) grid += `<text x="${left - 14}" y="${Y(k)}" class="staff-num">${k}</text>`;
  }
  const ghostPath = ghost ? `<path d="${pathOf(TONES[ghost].shape)}" class="ghost-path" stroke="${TONES[ghost].color}"/>` : '';
  host.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" class="tone-stage" style="--tc:${t.color}" aria-hidden="true">
      ${grid}
      ${ghostPath}
      <path d="${pathOf(t.shape)}" class="track-path" stroke="${t.color}"/>
      <path d="${pathOf(t.shape)}" class="live-path" stroke="${t.color}" pathLength="1000"/>
      <circle class="start-dot" cx="${X(0)}" cy="${Y(t.shape[0][1])}" r="6" stroke="${t.color}"/>
      <g class="hand" style="--tc:${t.color}">${HAND}</g>
    </svg>`;

  const svg = host.querySelector('svg');
  const live = svg.querySelector('.live-path');
  const hand = svg.querySelector('.hand');
  const total = live.getTotalLength ? live.getTotalLength() : 0;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;

  const place = (u) => {
    live.style.strokeDashoffset = String(1000 * (1 - u));
    if (total) {
      const p = live.getPointAtLength(total * u);
      hand.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    }
  };
  const reset = () => { cancelAnimationFrame(raf); place(0); svg.classList.remove('playing'); };
  reset();
  place(1);

  return {
    el: svg,
    reset,
    /** Draw the contour over `seconds` (the length of the audio being played). */
    play(seconds) {
      cancelAnimationFrame(raf);
      if (reduced) { place(1); return Promise.resolve(); }
      svg.classList.add('playing');
      const start = performance.now();
      const dur = Math.max(0.25, seconds) * 1000;
      return new Promise((resolve) => {
        const step = (now) => {
          const u = Math.min(1, (now - start) / dur);
          place(u);
          if (u < 1) raf = requestAnimationFrame(step);
          else { svg.classList.remove('playing'); resolve(); }
        };
        place(0);
        raf = requestAnimationFrame(step);
      });
    },
  };
}

return { createToneStage };
})();

const __m29 = (() => {

// Small front-view faces showing the mouth shape of each single final.
// Used where the slides have no picture (i, u, ü) and as answer icons.

const SKIN = '#f6d3b6', CHEEK = '#f3a99a', INK = '#3a2a24', LIP = '#c9534a', DARK = '#7a2630', TEETH = '#ffffff';

const MOUTHS = {
  // wide open, tall
  a: `<ellipse cx="50" cy="69" rx="13" ry="12" fill="${DARK}" stroke="${LIP}" stroke-width="3"/>
      <ellipse cx="50" cy="75" rx="7" ry="4" fill="#e07a7a"/>
      <rect x="40" y="58" width="20" height="4" rx="2" fill="${TEETH}"/>`,
  // rounded, medium
  o: `<ellipse cx="50" cy="69" rx="8" ry="9" fill="${DARK}" stroke="${LIP}" stroke-width="4"/>`,
  // flat, slightly open, smiling corners
  e: `<path d="M36 66 Q50 76 64 66 Q50 71 36 66 Z" fill="${DARK}" stroke="${LIP}" stroke-width="3" stroke-linejoin="round"/>`,
  // teeth together, lips spread
  i: `<path d="M34 66 Q50 74 66 66" fill="none" stroke="${LIP}" stroke-width="3" stroke-linecap="round"/>
      <rect x="38" y="65" width="24" height="5" rx="2.5" fill="${TEETH}" stroke="${LIP}" stroke-width="1.5"/>`,
  // lips pushed forward, small opening
  u: `<ellipse cx="50" cy="69" rx="7" ry="6" fill="${LIP}"/>
      <ellipse cx="50" cy="69" rx="3" ry="2.6" fill="${DARK}"/>
      <path d="M43 63 Q50 60 57 63" fill="none" stroke="${LIP}" stroke-width="1.6"/>`,
  // whistle: very small round opening, tight lips
  ü: `<ellipse cx="50" cy="69" rx="5.5" ry="5.5" fill="${LIP}"/>
      <circle cx="50" cy="69" r="1.8" fill="${DARK}"/>
      <path d="M58 64 q6 -4 10 -2 M60 69 q6 0 9 2" fill="none" stroke="#7ab7d6" stroke-width="2" stroke-linecap="round"/>`,
};

function mouthSVG(final, size = 72) {
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="mouth-face" aria-hidden="true">
    <circle cx="50" cy="52" r="40" fill="${SKIN}"/>
    <circle cx="30" cy="60" r="6" fill="${CHEEK}" opacity=".55"/>
    <circle cx="70" cy="60" r="6" fill="${CHEEK}" opacity=".55"/>
    <circle cx="36" cy="44" r="4" fill="${INK}"/>
    <circle cx="64" cy="44" r="4" fill="${INK}"/>
    <path d="M18 34 Q24 12 50 12 Q76 12 82 34 Q70 22 50 22 Q30 22 18 34 Z" fill="#4a3428"/>
    ${MOUTHS[final] || ''}
  </svg>`;
}

/** Compound final: the two mouth shapes it glides through, with an arrow between. */
function glideHTML(glide, size = 72) {
  const [a, b] = glide;
  return `<span class="mouth-glide">${mouthSVG(a, size)}<i aria-hidden="true">→</i>${mouthSVG(b, size)}</span>`;
}

return { mouthSVG, glideHTML };
})();

