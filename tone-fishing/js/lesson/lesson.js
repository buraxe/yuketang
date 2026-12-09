// 拼音课堂 lesson runner. A lesson (see catalog.js) is a list of steps; each
// step runs one or more phases. Everything the learner sees is Chinese.
//
// Phases
//   watch    tone: animated contour + hand, 口诀, gesture, tip, example words
//   fwatch   final: mouth picture, 口诀, mouth tip, listen and repeat (no tones)
//   cwatch   2nd vs 3rd side by side
//   listen   hear a recording, choose the tone (or the final)
//   speak    say one word (must be correct; hints + model on misses)
//   seq      read a row of syllables, n of them right to pass
//   iwatch   a group of initials (b p m f …): letters, 口诀, how each is read
//   awatch   有气/无气: paper-strip demo for unaspirated vs aspirated pairs
//
// Research principles kept throughout: perception before production, sound and
// picture always match (only the heard tone is animated), several voices.

import { CONFIG } from '../config.js';
import { TONES } from '../data/tones.js';
import { IMAGES } from '../data/images.js';
import { UtteranceSegmenter } from '../audio/segmenter.js';
import { analyzeUtterance, analyzeLive } from '../audio/toneClassifier.js';
import { playClip, pickVaried, clipsForWord, clipsForTone, clipsForSyl, listeningSet, contrastSet, finalsSet, clipLabel, SPEAKER_NAME } from '../audio/clips.js';
import { speakWord } from '../audio/speech.js';
import { PitchGraph } from '../ui/pitchGraph.js';
import { toneGlyphSVG } from '../ui/toneGlyph.js';
import { createToneStage } from '../ui/toneAnim.js';
import { mouthSVG, glideHTML } from '../ui/mouth.js';
import { speciesById, RARITY } from '../ui/species.js';
import { cardHTML, openCard } from '../ui/cards.js';
import { recordAttempt } from '../diagnostics.js';
import { pronunciationHint, heardToneName } from './hints.js';
import { FINALS, FINALS_COMPARE, SIX_FINALS_SONG, SIX_FINALS_SONG_I18N, COMPOUND_LEAD, COMPOUND_LEAD_I18N } from './finalsData.js';
import { INITIALS, INITIAL_GROUPS, INITIALS_COMPARE, INITIALS_LEAD, INITIALS_LEAD_I18N, ASPIR } from './initialsData.js';
import { LESSON_TONES, LESSON_TEXT as T, COMPARE_23, TONE_MOVES, TONE_SONG, toneSong, THREE_STEPS, MINIMAL_MA, DAILY_PRACTICE } from './lessonData.js';
import { LESSONS, LESSON_FISH, lessonTitle, stepLabel } from './catalog.js';
import { getLang, pick, text as iText, T as tri } from '../data/i18n.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SKIP_AFTER = 3;          // speak: show 跳过 after this many misses
const SEQ_TRIES = 3;           // seq: tries per syllable before moving on
const LISTEN_PASS = 0.75;

const PHASE_NAMES_ZH = { watch: '看一看', fwatch: '看一看', iwatch: '看一看', cwatch: '比一比', awatch: '比一比', listen: '听一听', speak: '说一说', seq: '读一读' };
const PHASE_NAMES_I18N = {
  tr: { watch: 'İncele', fwatch: 'İncele', iwatch: 'İncele', cwatch: 'Karşılaştır', awatch: 'Karşılaştır', listen: 'Dinle', speak: 'Konuş', seq: 'Oku' },
  en: { watch: 'Look', fwatch: 'Look', iwatch: 'Look', cwatch: 'Compare', awatch: 'Compare', listen: 'Listen', speak: 'Speak', seq: 'Read' },
};
const phaseName = (p) => (PHASE_NAMES_I18N[getLang()] || PHASE_NAMES_ZH)[p] || PHASE_NAMES_ZH[p];
const arr = (tr, en, zh) => (getLang() === 'en' ? en : getLang() === 'zh' ? zh : tr);
const i18nOf = (o) => (o && o.i18n && o.i18n[getLang()]) || null;
// Finals and initials share one table: letter, syl (how it is read and recorded), color, rhyme
const SOUND = { ...FINALS, ...INITIALS };
const finalSyl = (f) => SOUND[f].syl;
const COMPARE_TIPS = { ...FINALS_COMPARE, ...INITIALS_COMPARE };

/** The color of a step (tone, final, or initials group). */
function stepTint(s) {
  if (!s) return 'var(--jade)';
  if (s.tone) return TONES[s.tone].color;
  if (s.final) return FINALS[s.final].color;
  if (s.kind === 'initials') return INITIAL_GROUPS[s.group].color;
  if (s.kind === 'aspir') return INITIALS[s.pairs[0][0]].color;
  return 'var(--jade)';
}

export class Lesson {
  /**
   * @param root    container element
   * @param engine  AudioEngine
   * @param opt     { getStrictness, isDemo, demoSpeak(tone, correct), onStartGame, onBackToList, onOpenLesson(id), onComplete(id) }
   */
  constructor(root, engine, opt) {
    this.root = root;
    this.engine = engine;
    this.opt = opt;
    this.segmenter = new UtteranceSegmenter(CONFIG.segment);
    this.state = 'idle';
    this.muteUntil = 0;
  }

  // ======================= flow =======================

  open(lesson) {
    this.lesson = lesson;
    this.results = {};
    this.totals = { listenRight: 0, listenAll: 0, seqRight: 0, seqAll: 0 };
    this.state = 'intro';
    this.stepIdx = -1;
    this.cleanup();
    this.renderIntro();
  }

  stop() {
    this.state = 'idle';
    this.cleanup();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  cleanup() {
    clearTimeout(this.timer);
    this.token = (this.token || 0) + 1; // cancels pending async UI work
  }

  openStep(i) {
    this.stepIdx = i;
    this.step = this.lesson.steps[i];
    const s = this.step;
    this.phases = {
      final: ['fwatch'],
      pickFinal: ['listen'],
      tone: ['watch', ...(s.listen ? ['listen'] : []), 'speak'],
      compare23: ['cwatch'],
      contrast: ['listen', 'seq'],
      check: ['seq'],
      mix: ['listen'],
      initials: ['iwatch'],
      aspir: ['awatch', 'listen'],
    }[s.kind];
    this.phaseIdx = 0;
    this.wordIdx = 0;
    this.renderPhase();
  }

  nextPhase() {
    if (this.phaseIdx < this.phases.length - 1) {
      this.phaseIdx++;
      this.renderPhase();
      return;
    }
    if (!this.results[this.step.id]) this.results[this.step.id] = 'pass';
    if (this.stepIdx < this.lesson.steps.length - 1) this.openStep(this.stepIdx + 1);
    else this.renderDone();
  }

  skipStep() {
    this.results[this.step.id] = 'skip';
    this.phaseIdx = this.phases.length - 1;
    this.nextPhase();
  }

  get phase() { return this.phases[this.phaseIdx]; }

  renderPhase() {
    this.cleanup();
    this.state = this.phase;
    this.segmenter.reset();
    ({
      watch: () => this.renderWatch(), fwatch: () => this.renderFinalWatch(), cwatch: () => this.renderCompare(),
      iwatch: () => this.renderInitials(), awatch: () => this.renderAspir(),
      listen: () => this.renderListen(), speak: () => this.renderSpeak(), seq: () => this.renderSeq(),
    })[this.phase]();
  }

  stepColor() { return stepTint(this.step); }

  // ======================= shared UI =======================

  stepper(current) {
    return `<ol class="lesson-steps" style="--n:${this.lesson.steps.length}">${this.lesson.steps.map((s, i) => {
      const r = this.results[s.id];
      const cls = r === 'pass' ? 'done' : r === 'skip' ? 'skipped' : i === current ? 'current' : '';
      const color = stepTint(s);
      return `<li class="${cls}" style="--tc:${color}"><span class="dot">${r === 'pass' ? '✓' : i + 1}</span><span class="lbl">${stepLabel(s)}</span></li>`;
    }).join('')}</ol>`;
  }

  crumb() {
    const no = LESSONS.indexOf(this.lesson) + 1;
    return `<nav class="crumb"><button type="button" class="crumb-back" data-act="toList">${T.backToList}</button><span>${T.lessonN(no)} · ${lessonTitle(this.lesson)}</span></nav>`;
  }

  phaseStrip() {
    if (this.phases.length < 2) return '';
    return `<ol class="phase-strip">${this.phases.map((p, i) => `<li class="${i < this.phaseIdx ? 'done' : i === this.phaseIdx ? 'current' : ''}"><span>${i + 1}</span>${phaseName(p)}</li>`).join('')}</ol>`;
  }

  frame(inner, { color } = {}) {
    const c = color || this.stepColor();
    this.root.innerHTML = `
      <div class="lesson-shell" style="--tc:${c};--t-color:${c}">
        ${this.crumb()}
        ${this.stepper(this.stepIdx)}
        <section class="lesson-card">
          <div class="card-top"><span class="lesson-no">${T.stepN(this.stepIdx + 1)} · ${stepLabel(this.step)}</span>${this.phaseStrip()}</div>
          ${inner}
        </section>
      </div>`;
    this.bindCrumb();
  }

  bindCrumb() {
    const b = this.root.querySelector('[data-act=toList]');
    if (b) b.onclick = () => this.opt.onBackToList();
  }

  bind(map) {
    this.root.querySelectorAll('[data-act]').forEach((b) => {
      const fn = map[b.dataset.act];
      if (fn) b.onclick = fn;
    });
  }

  $(sel) { return this.root.querySelector(sel); }
  ctx() { return this.engine.ensureContext(); }

  /** Play a native clip (the mic is muted meanwhile); animate `stage` in step. */
  async playClipWith(clip, stage) {
    if (!clip) return;
    this.muteUntil = Infinity;
    this.segmenter.reset();
    const sp = this.$('[data-el=speaker]');
    if (sp) sp.textContent = SPEAKER_NAME[clip.sp];
    try {
      const { duration, ended } = await playClip(this.ctx(), clip);
      if (stage) stage.play(duration);
      await ended;
    } catch (e) {
      await speakWord(this.ctx(), clip.hanzi || '', clip.tone); // decoding failed: fall back
    } finally {
      this.muteUntil = this.engine.now + 0.3;
    }
  }

  playWord(word, tone, stage) {
    const clips = clipsForWord(word.hanzi, word.syl, tone);
    const clip = pickVaried(clips.length ? clips : clipsForTone(tone));
    return this.playClipWith(clip, stage);
  }

  finalPic(f, size = 'big') {
    const F = SOUND[f];
    if (INITIALS[f]) return `<span class="init-tile ${size}" style="--tc:${F.color}"><b>${F.letter}</b><small>${tri('Okunuşu', 'Read as', '读作')} ${F.syl}</small></span>`;
    if (F.glide) return `<span class="mouth-svg glide ${size}">${glideHTML(F.glide, size === 'big' ? 120 : 46)}</span>`;
    return F.img && IMAGES[F.img]
      ? `<img class="mouth-img ${size}" src="${IMAGES[F.img]}" alt="">`
      : `<span class="mouth-svg ${size}">${mouthSVG(f, size === 'big' ? 180 : 64)}</span>`;
  }

  // ======================= intro =======================

  renderIntro() {
    const L = this.lesson, I = L.intro;
    const no = LESSONS.indexOf(L) + 1;
    const li = i18nOf(L);
    const lead = (li && li.lead) || (I.lead === COMPOUND_LEAD
      ? tri(COMPOUND_LEAD_I18N.tr, COMPOUND_LEAD_I18N.en, COMPOUND_LEAD)
      : I.lead || '');
    let body = '';
    if (I.type === 'finals') {
      body = `
        <p class="lead">${lead}</p>
        <div class="final-cards n${I.finals.length}">${I.finals.map((f) => `
          <button type="button" class="final-card" data-final="${f}" style="--tc:${FINALS[f].color}">
            ${this.finalPic(f, 'small')}
            <span class="fc-letter">${FINALS[f].letter}</span>
            <span class="fc-rhyme">${pick(FINALS[f], 'rhyme')}</span>
          </button>`).join('')}
        </div>
        ${L.id === 'iuv' ? `<p class="song">${tri(SIX_FINALS_SONG_I18N.tr, SIX_FINALS_SONG_I18N.en, SIX_FINALS_SONG)}</p>` : ''}`;
    } else if (I.type === 'initials') {
      body = `
        <p class="lead">${tri(INITIALS_LEAD_I18N.tr, INITIALS_LEAD_I18N.en, INITIALS_LEAD)}</p>
        ${I.groups.map((g) => { const G = INITIAL_GROUPS[g]; return `
        <div class="init-group" style="--tc:${G.color}">
          <span class="ig-place">${pick(G, 'place')}</span>
          <div class="ig-letters">${G.letters.map((k) => `<button type="button" class="ig-letter" data-init="${k}">${INITIALS[k].letter}<small>${INITIALS[k].syl}</small></button>`).join('')}</div>
        </div>`; }).join('')}
        <p class="how">${tri('Öğrenme sırası: önce ağız şekli ve tekerleme, sonra kağıt şerit deneyiyle havayı karşılaştır, en son dinle.', 'Learning order: first the mouth shape and rhyme, then compare the airflow with the paper-strip demo, then listen.', '学习顺序：先看口型和口诀，再用“纸条实验”比一比气流，最后听一听。')}</p>`;
    } else if (I.type === 'tones') {
      body = `
        <p class="lead">${tri('Aynı ma nasıl dört farklı anlam olur? Harfler aynı; sadece üstteki küçük işaret, yani ton işareti farklı.', 'How can the same ma have four meanings? The letters are identical; only the little mark above, the tone mark, changes.', '同一个 ma，怎么会有四个意思？字母一模一样，只差头上的小符号——调号。')}</p>
        <div class="minimal">${MINIMAL_MA.map((m, i) => `
          <button type="button" class="minimal-item" data-i="${i}" style="--tc:${TONES[m.tone].color}">
            <img class="meaning-img" src="${IMAGES[m.img]}" alt="">
            <span class="m-hanzi">${m.hanzi}</span>
            <span class="m-pinyin">${m.pinyin}</span>
            <span class="m-stage" data-stage="${i}"></span>
            <span class="m-name">${pick(m, 'meaning')}</span>
          </button>`).join('')}
        </div>
        <ol class="three-steps">${THREE_STEPS.map((s, i) => `<li><b>${i + 1}</b><span>${pick(s, 'name')}</span><small>${pick(s, 'text')}</small></li>`).join('')}</ol>
        <p class="song">${toneSong()}</p>
        <p class="how">${tri('Öğrenme sırası: önce kolay birinci ve dördüncü ton, sonra ikinci ve üçüncü ton, en son geçme sınavı.', 'Learning order: first the easier first and fourth tones, then the second and third, and finally the pass challenge.', '学习顺序：先学容易的第一声、第四声，再学第二声、第三声，最后过关。')}</p>`;
    } else if (I.type === 'contrast') {
      body = `
        <p class="lead">${tri('Öğrencilerin en çok karıştırdığı şey ikinci ve üçüncü tondur.', 'The tones students confuse most are the second and the third.', '同学们最容易混的，就是第二声和第三声。')}</p>
        <div class="compare-row">${COMPARE_23.points.map((p) => `
          <div class="compare-item" style="--tc:${TONES[p.tone].color}">${toneGlyphSVG(p.tone, { width: 96, height: 50, stroke: 5 })}<span>${pick(p, 'text')}</span></div>`).join('')}
        </div>
        <p class="compare-key">${pick(COMPARE_23, 'key')}</p>`;
    } else {
      body = `
        <p class="lead">${tri('Öğrendiğin ünlüleri ve tonları birlikte çalış. Her soruyu farklı bir kişi okuyabilir.', 'Practice the finals and tones you have learned together. Each question may be read by a different speaker.', '把学过的韵母和声调放在一起练。每一题都可能是不同的人在读。')}</p>
        <p class="song">${tri(SIX_FINALS_SONG_I18N.tr, SIX_FINALS_SONG_I18N.en, SIX_FINALS_SONG)}</p>
        <p class="song">${toneSong()}</p>`;
    }
    this.root.innerHTML = `
      <div class="lesson-shell">
        ${this.crumb()}
        ${this.stepper(-1)}
        <section class="lesson-intro">
          <p class="lesson-no">${T.lessonN(no)}</p>
          <h2>${lessonTitle(L)}</h2>
          ${body}
          <div class="buttons center">
            <button class="btn big" type="button" data-act="begin">${T.begin}</button>
          </div>
        </section>
      </div>`;
    this.bindCrumb();
    this.bind({ begin: () => this.openStep(0) });
    this.root.querySelectorAll('.ig-letter').forEach((b) => {
      b.onclick = () => this.playClipWith(pickVaried(clipsForSyl(INITIALS[b.dataset.init].syl, 1)), null);
    });
    this.root.querySelectorAll('.final-card').forEach((b) => {
      b.onclick = () => this.playClipWith(pickVaried(clipsForSyl(finalSyl(b.dataset.final), 1)), null);
    });
    const stages = [];
    this.root.querySelectorAll('[data-stage]').forEach((h) => {
      const i = Number(h.dataset.stage);
      stages[i] = createToneStage(h, MINIMAL_MA[i].tone, { width: 120, height: 56, labels: false });
    });
    this.root.querySelectorAll('.minimal-item').forEach((b) => {
      const i = Number(b.dataset.i), m = MINIMAL_MA[i];
      b.onclick = () => this.playWord(m, m.tone, stages[i]);
    });
  }

  // ======================= 看一看：声调 =======================

  renderWatch() {
    const k = this.step.tone, t = TONES[k], L = LESSON_TONES[k];
    const path = (i18nOf(L) && i18nOf(L).path) || L.path;
    this.watchIdx = 0;
    this.frame(`
      <div class="watch">
        <div class="watch-head">
          <h2 class="teach-title">${t.name}<small>${pick(L, 'style')} · ${tri('Ton değeri', 'Pitch value', '调值')} ${t.chao}</small></h2>
          <p class="rule">${pick(L, 'rhyme')}</p>
        </div>
        <div class="watch-main">
          <div class="stage-box">
            <div class="stage-host" data-el="stage"></div>
            <div class="stage-foot"><span class="speaker-chip" data-el="speaker"></span><span class="watch-hint">${T.watchHint}</span></div>
          </div>
          <div class="watch-side">
            <ol class="path-chips">${path.map((p, i) => `<li><span>${[arr('Başlangıç', 'Start', '起点'), arr('Yön', 'Direction', '走向'), arr('Bitiş', 'End', '终点')][i]}</span>${p}</li>`).join('')}</ol>
            <p class="gesture">${pick(L, 'gesture')}</p>
            <p class="picture">${pick(L, 'picture')}</p>
            <p class="tip">${tri('İpucu: ', 'Tip: ', '小提示：')}${pick(L, 'tip')}</p>
          </div>
        </div>
        <p class="ex-label">${T.examples}</p>
        <div class="examples">${L.words.map((w, i) => `
          <button type="button" class="ex" data-i="${i}"><span class="ex-hanzi">${w.hanzi}</span><span class="ex-pinyin">${w.pinyin}</span>${pick(w, 'meaning') ? `<span class="ex-meaning">${pick(w, 'meaning')}</span>` : ''}</button>`).join('')}
        </div>
        <div class="buttons">
          <button class="btn ghost" type="button" data-act="again">${T.listenAgain}</button>
          <button class="btn" type="button" data-act="next" hidden>${T.next}</button>
        </div>
      </div>`);
    // Only the tone being heard is drawn while it plays (sound and picture must match)
    const stage = createToneStage(this.$('[data-el=stage]'), k);
    const play = async (i) => {
      this.root.querySelectorAll('.ex').forEach((b) => b.classList.toggle('on', Number(b.dataset.i) === i));
      await this.playWord(L.words[i], k, stage);
      const n = this.$('[data-act=next]');
      if (n) n.hidden = false;
    };
    this.root.querySelectorAll('.ex').forEach((b) => { b.onclick = () => { this.watchIdx = Number(b.dataset.i); play(this.watchIdx); }; });
    this.bind({
      again: () => { this.watchIdx = (this.watchIdx + 1) % L.words.length; play(this.watchIdx); },
      next: () => this.nextPhase(),
    });
    const tok = this.token;
    this.timer = setTimeout(() => { if (tok === this.token) play(0); }, 450);
  }

  // ======================= 看一看：韵母 =======================

  renderFinalWatch() {
    const f = this.step.final, F = FINALS[f];
    this.frame(`
      <div class="fwatch">
        <div class="fwatch-main">
          <div class="mouth-box">${this.finalPic(f, 'big')}</div>
          <div class="fwatch-text">
            <div class="final-head"><span class="final-letter">${F.letter}</span><p class="rule">${pick(F, 'rhyme')}</p></div>
            <p class="gesture">${tri('Ağız: ', 'Mouth: ', '口型：')}${pick(F, 'mouth')}</p>
            <p class="picture">${pick(F, 'picture')}</p>
            ${F.note ? `<p class="note">${pick(F, 'note')}</p>` : ''}
          </div>
        </div>
        <div class="repeat-box">
          <p class="repeat-title">${T.repeatTitle}</p>
          <p class="repeat-line">${F.repeat}</p>
          <p class="tip">${pick(F, 'action')}</p>
          <div class="buttons">
            <button class="btn" type="button" data-act="hear">${T.hearFinal}</button>
            <button class="btn ghost" type="button" data-act="three">${T.hearThree}</button>
            <span class="speaker-chip" data-el="speaker"></span>
          </div>
        </div>
        <div class="buttons"><button class="btn" type="button" data-act="next" hidden>${T.next}</button></div>
      </div>`);
    // First-tone recordings only: the vowel sound is the point here, not the tone
    const clips = clipsForSyl(F.syl, 1);
    const showNext = () => { const n = this.$('[data-act=next]'); if (n) n.hidden = false; };
    const hear = async () => { await this.playClipWith(pickVaried(clips), null); showNext(); };
    const three = async () => {
      const tok = this.token;
      for (let i = 0; i < 3; i++) {
        if (tok !== this.token) return;
        await this.playClipWith(pickVaried(clips), null);
        await wait(700); // time to repeat after the model
      }
      showNext();
    };
    this.bind({ hear, three, next: () => this.nextPhase() });
    const tok = this.token;
    this.timer = setTimeout(() => { if (tok === this.token) hear(); }, 450);
  }

  // ======================= 看一看：声母 =======================

  renderInitials() {
    const G = INITIAL_GROUPS[this.step.group];
    this.frame(`
      <div class="iwatch">
        <div class="iw-head"><span class="ig-place big">${pick(G, 'place')}</span><p class="tip">${pick(G, 'tip')}</p></div>
        <div class="init-cards n${G.letters.length}">${G.letters.map((k) => { const I = INITIALS[k]; return `
          <button type="button" class="init-card" data-init="${k}">
            <span class="ic-letter">${I.letter}</span>
            <span class="ic-syl">${tri('Okunuşu', 'Read as', '读作')} ${I.syl}</span>
            <span class="ic-rhyme">${pick(I, 'rhyme')}</span>
          </button>`; }).join('')}
        </div>
        <div class="init-detail" data-el="detail" hidden></div>
        ${G.note ? `<p class="note">${pick(G, 'note')}</p>` : ''}
        <div class="repeat-box">
          <p class="repeat-title">${T.repeatTitle}</p>
          <p class="repeat-line">${G.letters.map((k) => INITIALS[k].syl).join(' — ')}</p>
          <div class="buttons">
            <button class="btn" type="button" data-act="all">${tri('Sırayla dinle', 'Listen in order', '按顺序听一遍')}</button>
            <span class="speaker-chip" data-el="speaker"></span>
          </div>
        </div>
        <div class="buttons"><button class="btn" type="button" data-act="next" hidden>${T.next}</button></div>
      </div>`, { color: G.color });
    const showNext = () => { const n = this.$('[data-act=next]'); if (n) n.hidden = false; };
    const show = (k) => {
      const I = INITIALS[k];
      this.root.querySelectorAll('.init-card').forEach((b) => b.classList.toggle('on', b.dataset.init === k));
      const d = this.$('[data-el=detail]');
      d.hidden = false;
      d.innerHTML = `<span class="id-letter">${I.letter}</span><div><p class="gesture">${tri('Söyleniş: ', 'Sound: ', '发音：')}${pick(I, 'mouth')}</p><p class="picture">${pick(I, 'picture')}</p></div>`;
    };
    const one = async (k) => { show(k); await this.playClipWith(pickVaried(clipsForSyl(INITIALS[k].syl, 1)), null); showNext(); };
    const all = async () => {
      const tok = this.token;
      for (const k of G.letters) {
        if (tok !== this.token) return;
        await one(k);
        await wait(600); // time to repeat
      }
    };
    this.root.querySelectorAll('.init-card').forEach((b) => { b.onclick = () => one(b.dataset.init); });
    this.bind({ all, next: () => this.nextPhase() });
    const tok = this.token;
    this.timer = setTimeout(() => { if (tok === this.token) one(G.letters[0]); }, 450);
  }

  // ======================= 比一比：送气 / 不送气 =======================

  renderAspir() {
    const pairs = this.step.pairs;
    // Side view: a face on the left, a paper strip hanging in front of the mouth
    const paper = `<span class="paper" aria-hidden="true"><svg viewBox="0 0 120 96" width="120" height="96">
        <path d="M44 8 C18 8 6 26 8 48 C10 70 22 88 44 88 L44 74 L52 72 L52 62 L56 60 L50 54 L56 50 L52 44 L52 38 L46 26 C46 18 46 12 44 8Z" fill="#f6d3b6" stroke="#c9a283" stroke-width="1.5"/>
        <circle cx="38" cy="32" r="3" fill="#3a2a24"/>
        <path d="M30 12 C40 4 50 8 46 22 C36 18 26 20 18 26 C18 18 22 14 30 12Z" fill="#4a3428"/>
        <path class="puff" d="M58 52 q10 -2 18 0 M58 58 q12 2 22 6" fill="none" stroke="var(--tc)" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M76 4 H104" stroke="#8a7a66" stroke-width="2.5" stroke-linecap="round"/>
        <path class="strip" d="M82 6 H98 V88 H82Z" fill="#fffdf6" stroke="#b9ab96" stroke-width="1.5"/></svg></span>`;
    this.frame(`
      <div class="awatch">
        <p class="listen-prompt">${pick(ASPIR, 'title')}</p>
        <p class="tip">${pick(ASPIR, 'how')}</p>
        ${pairs.map(([a, b]) => `
        <div class="air-pair">
          ${[a, b].map((k) => { const I = INITIALS[k]; return `
          <button type="button" class="air-card ${I.air}" data-init="${k}" style="--tc:${I.color}">
            <span class="air-mouth">${paper}</span>
            <span class="ac-letter">${I.letter}</span>
            <span class="ac-syl">${I.syl}</span>
            <span class="ac-air">${I.air === 'strong' ? pick(ASPIR, 'strong') : pick(ASPIR, 'weak')}</span>
          </button>`; }).join('')}
        </div>`).join('')}
        <p class="compare-key">${pick(ASPIR, 'key')}</p>
        <div class="buttons"><span class="speaker-chip" data-el="speaker"></span><button class="btn" type="button" data-act="next">${T.next}</button></div>
      </div>`);
    const play = async (b) => {
      const k = b.dataset.init;
      b.classList.remove('blow');
      void b.offsetWidth; // restart the animation
      b.classList.add('blow');
      await this.playClipWith(pickVaried(clipsForSyl(INITIALS[k].syl, 1)), null);
    };
    this.root.querySelectorAll('.air-card').forEach((b) => { b.onclick = () => play(b); });
    this.bind({ next: () => this.nextPhase() });
    // Demonstrate the first pair: weak, then strong
    const tok = this.token;
    this.timer = setTimeout(async () => {
      const cards = this.root.querySelectorAll('.air-card');
      for (const i of [0, 1]) {
        if (tok !== this.token || !cards[i]) return;
        await play(cards[i]);
        await wait(400);
      }
    }, 450);
  }

  // ======================= 比一比：二声 / 三声 =======================

  renderCompare() {
    this.frame(`
      <div class="cwatch">
        <p class="listen-prompt">${pick(COMPARE_23, 'title')}</p>
        <div class="cmp-grid">${COMPARE_23.points.map((p) => `
          <div class="cmp-col" style="--tc:${TONES[p.tone].color}">
            <h3>${TONES[p.tone].name}</h3>
            <div class="cmp-stage" data-stage="${p.tone}"></div>
            <p class="cmp-text">${pick(p, 'text')}</p>
            <p class="gesture small">${pick(p, 'gesture')}</p>
            <button class="btn ghost" type="button" data-play="${p.tone}"><span class="cmp-word">${p.word.hanzi}</span> ${p.word.pinyin}</button>
          </div>`).join('')}
        </div>
        <p class="compare-key">${pick(COMPARE_23, 'key')}</p>
        <p class="task">${pick(COMPARE_23, 'task')}</p>
        <div class="buttons"><span class="speaker-chip" data-el="speaker"></span><button class="btn" type="button" data-act="next">${T.next}</button></div>
      </div>`, { color: TONES[3].color });
    const stages = {};
    this.root.querySelectorAll('[data-stage]').forEach((h) => { stages[h.dataset.stage] = createToneStage(h, Number(h.dataset.stage), { width: 300, height: 130 }); });
    const play = (k) => {
      const p = COMPARE_23.points.find((x) => x.tone === k);
      return this.playWord(p.word, k, stages[k]);
    };
    this.root.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => play(Number(b.dataset.play)); });
    this.bind({ next: () => this.nextPhase() });
    const tok = this.token;
    this.timer = setTimeout(async () => {
      if (tok !== this.token) return;
      await play(2);
      await wait(400);
      if (tok === this.token) play(3);
    }, 450);
  }

  // ======================= 听一听 =======================

  /** Build the listening set and the answer options for the current step. */
  listenSetup() {
    const s = this.step;
    if (s.kind === 'aspir') {
      const keys = s.pairs.flat();
      return {
        mode: 'final', prompt: tri('Dinle: hangi ünsüz?', 'Listen: which initial?', '听一听，是哪一个声母？'),
        items: finalsSet(keys, finalSyl, s.n, 1),
        options: keys,
        why: (k) => (INITIALS[k].air === 'strong'
          ? tri(`${INITIALS[k].letter} aspiralı, hava güçlü.`, `${INITIALS[k].letter} is aspirated, strong air.`, `${INITIALS[k].letter} 送气，气流强。`)
          : tri(`${INITIALS[k].letter} aspirasyonsuz, hava zayıf.`, `${INITIALS[k].letter} is unaspirated, weak air.`, `${INITIALS[k].letter} 不送气，气流弱。`)),
      };
    }
    if (s.kind === 'pickFinal') {
      return {
        mode: 'final', prompt: INITIALS[s.finals[0]] ? tri('Dinle: hangi ünsüz?', 'Listen: which initial?', '听一听，是哪个声母？') : T.listenPromptFinal,
        items: finalsSet(s.finals, finalSyl, s.n, s.plain1 ? 1 : null),
        options: s.finals,
      };
    }
    const cfg = s.listen;
    const clips = cfg.contrast ? contrastSet(cfg.n) : listeningSet(cfg.tones, cfg.n);
    return {
      mode: 'tone', prompt: cfg.contrast ? T.listenPromptPair : T.listenPrompt,
      items: clips.map((c) => ({ clip: c, answer: c.tone })),
      options: cfg.contrast ? [2, 3] : [...new Set(cfg.tones)].sort((a, b) => a - b),
    };
  }

  renderListen() {
    this.listen = this.listenSetup();
    this.itemIdx = 0;
    this.listenRight = 0;
    this.renderItem();
  }

  renderItem() {
    const L = this.listen, i = this.itemIdx, n = L.items.length, item = L.items[i];
    const opts = L.options.map((k) => (L.mode === 'tone'
      ? `<button type="button" class="option" data-k="${k}" style="--tc:${TONES[k].color}">
           <span class="opt-stage" data-stage="${k}"></span><b>${TONES[k].name}</b></button>`
      : INITIALS[k]
        ? `<button type="button" class="option final-opt init-opt" data-k="${k}" style="--tc:${INITIALS[k].color}">
           <b class="opt-letter">${INITIALS[k].letter}</b><small>${INITIALS[k].syl}</small></button>`
        : `<button type="button" class="option final-opt" data-k="${k}" style="--tc:${FINALS[k].color}">
           ${this.finalPic(k, 'small')}<b class="opt-letter">${FINALS[k].letter}</b></button>`)).join('');
    this.frame(`
      <div class="listen">
        <div class="listen-head">
          <p class="listen-prompt">${L.prompt}</p>
          <span class="item-count">${T.itemN(i + 1, n)}</span>
        </div>
        <div class="listen-play">
          <button class="play-big" type="button" data-act="replay" aria-label="${T.listenAgain}"><span></span></button>
          <span class="speaker-chip" data-el="speaker"></span>
          <span class="reveal" data-el="reveal"></span>
        </div>
        <div class="options n${L.options.length}">${opts}</div>
        <p class="listen-feedback" data-el="fb" aria-live="polite"></p>
        <div class="buttons"><button class="btn" type="button" data-act="nextItem" hidden>${i + 1 < n ? T.nextItem : T.next}</button></div>
      </div>`);
    const stages = {};
    if (L.mode === 'tone') for (const k of L.options) stages[k] = createToneStage(this.$(`[data-stage="${k}"]`), k, { width: 160, height: 74, labels: false });
    this.answered = false;
    this.bind({
      replay: () => this.playClipWith(item.clip, this.answered && L.mode === 'tone' ? stages[item.answer] : null),
      nextItem: () => {
        if (this.itemIdx + 1 < L.items.length) { this.itemIdx++; this.renderItem(); } else this.renderListenResult();
      },
    });
    this.root.querySelectorAll('.option').forEach((b) => {
      b.onclick = () => this.answer(L.mode === 'tone' ? Number(b.dataset.k) : b.dataset.k, item, stages);
    });
    const tok = this.token;
    this.timer = setTimeout(() => { if (tok === this.token) this.playClipWith(item.clip, null); }, 350);
  }

  async answer(choice, item, stages) {
    if (this.answered) return;
    this.answered = true;
    const L = this.listen;
    const ok = choice === item.answer;
    if (ok) this.listenRight++;
    this.totals.listenRight += ok ? 1 : 0;
    this.totals.listenAll += 1;
    this.root.querySelectorAll('.option').forEach((b) => {
      const k = L.mode === 'tone' ? Number(b.dataset.k) : b.dataset.k;
      b.disabled = true;
      if (k === item.answer) b.classList.add('correct');
      if (k === choice && !ok) b.classList.add('wrong');
    });
    const lab = clipLabel(item.clip);
    const F = L.mode === 'final' ? SOUND[item.answer] : null;
    // Finals lessons come before tones: show the final (and its yi/wu/yu spelling), no tone marks
    this.$('[data-el=reveal]').innerHTML = F
      ? `<b>${F.letter}${F.syl !== F.letter ? `（${F.syl}）` : ''}</b>`
      : `<b>${lab.hanzi ? `${lab.hanzi} ` : ''}${lab.pinyin}</b>`;
    const fb = this.$('[data-el=fb]');
    fb.className = `listen-feedback ${ok ? 'good' : 'warn'}`;
    const why = L.mode === 'tone' ? TONE_MOVES[item.answer] : this.listen.why ? this.listen.why(item.answer) : SOUND[item.answer].rhyme;
    const name = L.mode === 'tone' ? TONES[item.answer].name : SOUND[item.answer].letter;
    fb.textContent = ok ? `${T.right} ${why}` : `${T.wrongWas(name)}${why}`;
    // Congruent feedback: replay the same sound while its contour is drawn
    const tok = this.token;
    await wait(250);
    if (tok !== this.token) return;
    await this.playClipWith(item.clip, L.mode === 'tone' ? stages[item.answer] : null);
    if (tok !== this.token) return;
    const n = this.$('[data-act=nextItem]');
    if (n) n.hidden = false;
  }

  renderListenResult() {
    const a = this.listenRight, n = this.listen.items.length;
    const good = a / n >= LISTEN_PASS;
    const tips = this.step.compare ? COMPARE_TIPS[this.step.compare] : null;
    this.frame(`
      <div class="listen-result">
        <p class="score-line">${T.scoreLine(a, n)}</p>
        <p class="score-note ${good ? 'good' : ''}">${good ? T.scoreGood : T.scoreLow}</p>
        ${tips ? `<ul class="final-tips">${tips.map((t) => `<li><b>${t.pair}</b>${t.text}</li>`).join('')}</ul>` : ''}
        <div class="buttons center">
          ${good ? `<button class="btn big" type="button" data-act="next">${T.next}</button>
                    <button class="btn ghost" type="button" data-act="more">${T.moreSet}</button>`
                 : `<button class="btn big" type="button" data-act="more">${T.moreSet}</button>
                    <button class="btn ghost" type="button" data-act="next">${T.goOn}</button>`}
        </div>
      </div>`);
    this.bind({ next: () => this.nextPhase(), more: () => this.renderListen() });
  }

  // ======================= 说一说（一个字） =======================

  renderSpeak() {
    const k = this.step.tone, t = TONES[k], L = LESSON_TONES[k];
    const word = L.words[this.wordIdx % L.words.length];
    if (!this.keepAttempts) this.attempts = 0;
    this.keepAttempts = false;
    this.state = 'speak';
    this.speakTarget = { word, tone: k };
    this.frame(`
      <div class="speak">
        <p class="practice-head">${T.sayThis}</p>
        <div class="practice-word">
          <div class="tianzige"><span class="hanzi">${word.hanzi}</span></div>
          <div class="practice-info">
            <div class="pinyin">${word.pinyin}</div>
            <div class="tone-name">${t.name} · ${pick(L, 'rhyme')}</div>
            <div class="mini-stage" data-el="stage"></div>
          </div>
        </div>
        <p class="gesture small">${T.sayGesture}${pick(L, 'gesture').replace(/^(手势：|El: |Hand: )/, '')}</p>
        ${this.micBlock()}
        ${this.graphBlock()}
        ${this.feedbackBlock()}
        <div class="buttons" data-el="actions"></div>
      </div>`);
    this.stage = createToneStage(this.$('[data-el=stage]'), k, { width: 200, height: 80, labels: false });
    this.mountGraph(k);
    this.setFeedback(T.sayThis, this.micHint(), '');
    this.setActions('listening');
  }

  /** The microphone switch shown wherever the learner speaks (state is shared app-wide). */
  micBlock() {
    const on = this.opt.isMicOn();
    return `<button type="button" class="mic-toggle ${on ? 'on' : ''}" aria-pressed="${on}">
      <span class="mic-dot" aria-hidden="true"></span><span class="mic-label">${on ? T.micOn : T.micOff}</span></button>`;
  }

  micHint() { return this.opt.isMicOn() ? '' : T.micOffHint; }

  /** Called by the app when the microphone is switched on or off. */
  onMicChange(on) {
    this.segmenter.reset();
    const p = this.$('[data-el=problem]');
    const m = this.$('[data-el=main]');
    if (!p || !m || m.classList.contains('good')) return;
    if (!on) { p.textContent = T.micOffHint; this.$('[data-el=fix]').textContent = ''; }
    else if (p.textContent === T.micOffHint) p.textContent = '';
  }

  graphBlock() {
    return `<div class="graph-wrap">
      <div class="graph-head">
        <span class="legend legend-target"><i></i>${tri('Hedef ton', 'Target tone', '目标声调')}</span>
        <span class="legend legend-you"><i></i>${tri('Senin sesin', 'Your voice', '你的发音')}</span>
      </div>
      <canvas class="lesson-graph"></canvas>
    </div>`;
  }

  feedbackBlock() {
    return `<div class="lesson-feedback" aria-live="polite">
      <p class="lf-main" data-el="main"></p>
      <p class="lf-problem" data-el="problem"></p>
      <p class="lf-fix" data-el="fix"></p>
    </div>`;
  }

  mountGraph(tone) {
    this.graph = new PitchGraph(this.$('.lesson-graph'), { stepSt: CONFIG.tone.chaoToSemitone });
    this.graph.setTarget(tone);
  }

  setFeedback(main, problem, fix, cls = '') {
    const m = this.$('[data-el=main]');
    if (!m) return;
    m.textContent = main;
    m.className = `lf-main ${cls}`;
    this.$('[data-el=problem]').textContent = problem;
    this.$('[data-el=fix]').textContent = fix;
  }

  setActions(mode) {
    const box = this.$('[data-el=actions]');
    if (!box) return;
    const b = [];
    if (mode === 'passed') {
      b.push(`<button class="btn" type="button" data-act="next">${T.next}</button>`);
      if (this.state === 'passed' && this.phase === 'speak') b.push(`<button class="btn ghost" type="button" data-act="more">${T.practiceMore}</button>`);
    } else if (mode === 'seqDone') {
      // buttons are set by renderSeqResult
    } else {
      b.push(`<button class="btn ghost" type="button" data-act="model">${T.listenModel}</button>`);
      if (this.opt.isDemo()) {
        b.push(`<button class="btn" type="button" data-act="demo-right">${tri('Doğru telaffuz örneği', 'Demo the correct tone', '示范正确发音')}</button>`);
        b.push(`<button class="btn ghost" type="button" data-act="demo-wrong">${tri('Yanlış telaffuz örneği', 'Demo a wrong tone', '示范错误发音')}</button>`);
      }
      if (this.phase === 'speak' && this.attempts >= 2) b.push(`<button class="btn ghost" type="button" data-act="change">${T.changeWord}</button>`);
      if (this.phase === 'speak' && this.attempts >= SKIP_AFTER) b.push(`<button class="btn text" type="button" data-act="skip">${T.skipStep}</button>`);
    }
    box.innerHTML = b.join('');
    const tgt = this.speakTarget;
    this.bind({
      next: () => this.nextPhase(),
      more: () => { this.wordIdx++; this.renderSpeak(); },
      change: () => { this.wordIdx++; this.keepAttempts = true; this.renderSpeak(); },
      skip: () => this.skipStep(),
      model: () => this.playWord(tgt.word, tgt.tone, this.stage),
      'demo-right': () => this.opt.demoSpeak(tgt.tone, true),
      'demo-wrong': () => this.opt.demoSpeak(tgt.tone, false),
    });
  }

  // ======================= 读一读（一排音节） =======================

  seqWords() {
    return this.step.words.map((w) => ({ ...w, shown: w.pinyin }));
  }

  renderSeq() {
    this.seq = { words: this.seqWords(), pos: 0, marks: [], tries: 0 };
    this.seq.need = this.step.need || Math.ceil(this.seq.words.length * 0.75);
    this.renderSeqWord();
  }

  renderSeqWord() {
    const S = this.seq, w = S.words[S.pos];
    this.speakTarget = { word: w, tone: w.tone };
    this.state = 'seq';
    const s = this.step;
    const prompt = s.kind === 'check' ? T.seqCheck : s.kind === 'contrast' ? T.seqPairs : T.seqPrompt;
    const chips = S.words.map((x, i) => {
      const cls = i < S.pos ? (S.marks[i] ? 'ok' : 'miss') : i === S.pos ? 'current' : '';
      const pic = x.img && IMAGES[x.img] ? `<img src="${IMAGES[x.img]}" alt="">` : '';
      return `<div class="seq-chip ${cls}" style="--tc:${TONES[x.tone].color}">
        ${pic}
        <span class="sc-main">${x.hanzi || x.shown}</span>
        <span class="sc-sub">${x.pinyin}</span>
        <span class="sc-mark">${i < S.pos ? (S.marks[i] ? '✓' : '✗') : ''}</span>
      </div>`;
    }).join('');
    this.frame(`
      <div class="speak seq">
        <p class="practice-head">${prompt}${s.kind === 'check' ? ` <span class="rule-chip">${T.seqCheckRule}</span>` : ''}</p>
        <div class="seq-row n${S.words.length}">${chips}</div>
        <div class="seq-now">
          <div class="mini-stage" data-el="stage"></div>
          ${this.micBlock()}
          <p class="seq-line">${TONES[w.tone].name} · ${pick(LESSON_TONES[w.tone], 'rhyme')}</p>
        </div>
        ${this.graphBlock()}
        ${this.feedbackBlock()}
        <div class="buttons" data-el="actions"></div>
      </div>`, { color: TONES[w.tone].color });
    this.stage = createToneStage(this.$('[data-el=stage]'), w.tone, { width: 200, height: 80, labels: false });
    this.mountGraph(w.tone);
    this.setFeedback(`${w.hanzi ? `${w.hanzi} ` : ''}${w.shown}`, this.micHint(), '');
    this.setActions('listening');
  }

  seqAdvance(ok) {
    const S = this.seq;
    S.marks[S.pos] = ok;
    this.totals.seqRight += ok ? 1 : 0;
    this.totals.seqAll += 1;
    S.pos++;
    S.tries = 0;
    this.state = 'wait';
    const tok = this.token;
    this.timer = setTimeout(() => {
      if (tok !== this.token) return;
      if (S.pos < S.words.length) this.renderSeqWord();
      else this.renderSeqResult();
    }, ok ? 800 : 1600);
  }

  renderSeqResult() {
    const S = this.seq;
    const right = S.marks.filter(Boolean).length;
    const pass = right >= S.need;
    if (!pass) this.results[this.step.id] = 'skip';
    const rows = S.words.map((x, i) => `<div class="seq-chip ${S.marks[i] ? 'ok' : 'miss'}" style="--tc:${TONES[x.tone].color}">
      <span class="sc-main">${x.hanzi || x.shown}</span><span class="sc-sub">${x.pinyin}</span><span class="sc-mark">${S.marks[i] ? '✓' : '✗'}</span></div>`).join('');
    this.frame(`
      <div class="listen-result">
        <p class="score-line">${T.seqResult(right, S.words.length)}</p>
        <p class="score-note ${pass ? 'good' : ''}">${pass ? T.seqPass : T.scoreLow}</p>
        <div class="seq-row n${S.words.length}">${rows}</div>
        <div class="buttons center">
          ${pass ? `<button class="btn big" type="button" data-act="next">${T.next}</button><button class="btn ghost" type="button" data-act="again">${T.seqRetry}</button>`
                 : `<button class="btn big" type="button" data-act="again">${T.seqRetry}</button><button class="btn ghost" type="button" data-act="next">${T.goOn}</button>`}
        </div>
      </div>`, { color: 'var(--jade)' });
    this.bind({ next: () => this.nextPhase(), again: () => { delete this.results[this.step.id]; this.renderSeq(); } });
  }

  // ======================= done =======================

  renderDone() {
    this.cleanup();
    this.state = 'done';
    this.stepIdx = this.lesson.steps.length;
    const L = this.lesson;
    const idx = LESSONS.indexOf(L);
    const next = LESSONS[idx + 1];
    const skipped = L.steps.filter((s) => this.results[s.id] === 'skip').map((s) => stepLabel(s));
    const { listenRight, listenAll, seqRight, seqAll } = this.totals;
    const fishId = LESSON_FISH[L.id];
    const got = this.opt.onComplete ? this.opt.onComplete(L.id) : null;
    const isNew = !!(got && got.isNew);
    const sp = fishId && speciesById(fishId);
    const practice = L.id === 'tones' || L.id === 'review' ? `
      <div class="practice-card">
        <img src="${IMAGES.practice}" alt="">
        <div>
          <h3>${pick(DAILY_PRACTICE, 'title')}</h3>
          <ol>${DAILY_PRACTICE.steps.map((s) => `<li><b>${pick(s, 'name')}</b>${pick(s, 'text')}</li>`).join('')}</ol>
          <p class="homework">${pick(DAILY_PRACTICE, 'homework')}</p>
          <p class="motto">${pick(DAILY_PRACTICE, 'motto')}</p>
        </div>
      </div>` : '';
    this.root.innerHTML = `
      <div class="lesson-shell">
        ${this.crumb()}
        ${this.stepper(L.steps.length)}
        <section class="lesson-done">
          <h2>${T.doneTitle(lessonTitle(L))}</h2>
          ${sp ? `<div class="done-card"><button type="button" class="card-btn" data-card="${fishId}">${cardHTML(fishId, { w: 150, mini: true, n: got ? got.n : 1 })}</button>
            <p class="new-fish ${isNew ? 'is-new' : ''}">${isNew
              ? tri(`Yeni balık kartı! <b>${sp.name}</b> (${RARITY[sp.rarity].name}) kazandın; akvaryumuna yüzdü.`, `New fish card! You got <b>${sp.name}</b> (${RARITY[sp.rarity].name}); it swam into your tank.`, `新鱼卡！你得到了<b>${sp.name}</b>（${RARITY[sp.rarity].name}），它游进了你的鱼缸。`)
              : tri(`Bir <b>${sp.name}</b> kartı daha (${RARITY[sp.rarity].name}); artık ${got ? got.n : 1} tane var.`, `Another <b>${sp.name}</b> card (${RARITY[sp.rarity].name}); you now have ${got ? got.n : 1}.`, `又得到一张<b>${sp.name}</b>卡（${RARITY[sp.rarity].name}），现在有 ${got ? got.n : 1} 张。`)}</p></div>` : ''}
          ${listenAll ? `<p class="sub">${T.doneListen(listenRight, listenAll)}</p>` : ''}
          ${seqAll ? `<p class="sub">${T.doneSpeak(seqRight, seqAll)}</p>` : ''}
          ${skipped.length ? `<p class="sub">${T.doneSkipped(skipped.join(tri('、', ', ', '、')))}</p>` : ''}
          ${practice}
          <div class="buttons center">
            ${next ? `<button class="btn big" type="button" data-act="nextLesson">${T.nextLesson(lessonTitle(next))}</button>` : ''}
            <button class="btn ${next ? 'ghost' : 'big'}" type="button" data-act="game">${T.startGame}</button>
            <button class="btn ghost" type="button" data-act="again">${T.again}</button>
            <button class="btn ghost" type="button" data-act="tank">${tri('Akvaryumuma bak', 'See my tank', '看看我的鱼缸')}</button>
          </div>
        </section>
      </div>`;
    this.bindCrumb();
    this.bind({
      nextLesson: () => this.opt.onOpenLesson(next.id),
      game: () => this.opt.onStartGame(),
      again: () => this.open(L),
      tank: () => this.opt.onOpenTank(),
    });
    const cb = this.root.querySelector('.done-card [data-card]');
    if (cb) cb.onclick = () => openCard(fishId, { isNew });
  }

  // ======================= microphone =======================

  onFrame(r, t) {
    if (!(this.state === 'speak' || this.state === 'seq') || t < this.muteUntil) return;
    const ev = this.segmenter.push(t, r);
    if (!ev) return;
    if (ev.type === 'start') this.setFeedback(tri('Dinliyor…', 'Listening…', '正在听……'), '', '');
    if (ev.type === 'start' || ev.type === 'update') {
      const live = analyzeLive(ev.frames, this.speakTarget.tone, CONFIG);
      if (live && this.graph) this.graph.setContour(live.contour, false);
    } else if (ev.type === 'end') {
      this.evaluate(ev.frames);
    }
  }

  evaluate(frames) {
    const { tone: k, word } = this.speakTarget;
    const verdict = analyzeUtterance(frames, k, CONFIG, CONFIG.strictness[this.opt.getStrictness()]);
    recordAttempt({ where: 'lesson', target: k, frames, verdict });
    if (verdict.contour) this.graph.setContour(verdict.contour, true);

    if (this.state === 'seq') {
      if (verdict.status === 'correct') {
        this.setFeedback(T.passed, '', '', 'good');
        this.seqAdvance(true);
        return;
      }
      if (verdict.status === 'wrong') this.seq.tries++;
      const hint = pronunciationHint(verdict, k);
      const heard = verdict.status === 'wrong' ? heardToneName(verdict) : null;
      const problem = (heard && heard !== TONES[k].name ? T.soundsLike(heard) : '') + hint.problem;
      if (this.seq.tries >= SEQ_TRIES) {
        this.setFeedback(T.movedOn, problem, hint.fix, 'warn');
        this.seqAdvance(false);
        return;
      }
      this.setFeedback(verdict.status === 'unclear' ? T.sayAgain : T.tryAgain, problem, hint.fix, 'warn');
      if (verdict.status === 'wrong') {
        const tok = this.token;
        this.timer = setTimeout(() => { if (tok === this.token) this.playWord(word, k, this.stage); }, 700);
      }
      return;
    }

    if (verdict.status === 'correct') {
      this.state = 'passed';
      this.results[this.step.id] = 'pass';
      this.setFeedback(T.passed, T.passedDetail(TONES[k].name), '', 'good');
      this.setActions('passed');
      return;
    }

    this.attempts++;
    const hint = pronunciationHint(verdict, k);
    const heard = verdict.status === 'wrong' ? heardToneName(verdict) : null;
    const main = verdict.status === 'unclear' ? T.sayAgain : T.tryAgain;
    const problem = (heard && heard !== TONES[k].name ? T.soundsLike(heard) : '') + hint.problem;
    this.setFeedback(main, problem, hint.fix, 'warn');
    this.setActions('listening');
    // Immediate, congruent correction: replay the model while its contour is drawn
    if (verdict.status === 'wrong') {
      const tok = this.token;
      this.timer = setTimeout(() => { if (tok === this.token) this.playWord(word, k, this.stage); }, 700);
    }
  }
}
