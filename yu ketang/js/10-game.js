/* 鱼课堂 — game loop and pitch graph.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m9 = (() => {
const { CONFIG } = __m1;
const { S } = __m10;
const { TONES } = __m5;
const { UtteranceSegmenter } = __m11;
const { analyzeUtterance, analyzeLive } = __m12;
const { livePowerStep } = __m13;
const { TargetGenerator } = __m14;
const { Scoring } = __m16;
const { toneLine } = __m17;
const { pronunciationHint } = __m19;
const { recordAttempt } = __m20;
// Round flow: listen → live charging → verdict → cast → catch → next round.












const wait = (ms) => new Promise((r) => setTimeout(r, ms));

class Game {
  constructor({ ui, scene, graph, sounds, isMicOn = () => true, onCatch = null }) {
    this.isMicOn = isMicOn;
    this.onCatch = onCatch; // called on every fish caught (used by the fish collection)
    this.ui = ui;
    this.scene = scene;
    this.graph = graph;
    this.sounds = sounds; // { whoosh, splash, success, trash }
    this.segmenter = new UtteranceSegmenter(CONFIG.segment);
    this.generator = new TargetGenerator();
    this.scoring = new Scoring(CONFIG.game);
    this.level = 1;
    this.strictness = 'standard';
    this.phase = 'idle';
    this.power = 0;
    this.energy = 0;
    this.muteUntil = 0;
    this.lastT = null;
    this.round = null;
    this.roundId = 0;
  }

  startLevel(level) {
    this.level = level;
    this.ui.setLevel(level);
    this.scoring = new Scoring(CONFIG.game);
    this.ui.setScore(0, 0, false);
    this.newRound();
  }

  stop() {
    this.phase = 'idle';
    clearTimeout(this.autoNext);
    this.roundId++;
  }

  newRound(repeat = false) {
    clearTimeout(this.autoNext);
    this.roundId++;
    this.round = this.generator.next(this.level, repeat && this.round ? this.round.item : null);
    this.attempts = 0;
    this.power = 0;
    this.segmenter.reset();
    this.scene.setRound(this.round.slots);
    this.graph.setTarget(this.round.tone);
    this.ui.setItem(this.round.item, this.round.tone);
    this.ui.setPower(0);
    this.ui.setChances(0, CONFIG.game.attemptsPerRound);
    this.ui.setFeedback(S.sayIt, this.isMicOn() ? '' : S.micOffHint);
    this.ui.hideBanner();
    this.ui.setMode('listening');
    this.phase = 'listening';
  }

  /** Ignore analysis until `until` (seconds, audio clock), e.g. while a demo tone plays aloud. */
  mute(until) { this.muteUntil = Math.max(this.muteUntil, until); this.segmenter.reset(); }

  /** One analysed frame from the audio loop. */
  onFrame(r, t) {
    // Voice energy for the rod / ripples
    const level = r.gate > 0 ? Math.max(0, r.rms / r.gate - 1) / 4 : 0;
    this.energy += ((r.voiced ? Math.min(1, level) : 0) - this.energy) * 0.25;

    if (this.phase !== 'listening' || t < this.muteUntil) {
      this.lastT = t;
      this.scene.setCharge(this.power, 0, 'idle');
      return;
    }
    const ev = this.segmenter.push(t, r);
    const dt = this.lastT == null ? 0 : Math.min(0.1, t - this.lastT);
    this.lastT = t;

    if (ev && (ev.type === 'start' || ev.type === 'update')) {
      if (ev.type === 'start') this.ui.setFeedback(S.listening, '');
      const live = analyzeLive(ev.frames, this.round.tone, CONFIG);
      const step = livePowerStep(this.power, live, this.round.tone, dt, CONFIG.power);
      this.power = step.power;
      this.liveFeedback(step.mood, live);
      if (live) {
        this.graph.setContour(live.contour, false);
        this.ui.setMatch(live.score);
      }
    } else if (ev && ev.type === 'end') {
      this.finishUtterance(ev.frames);
    }
    this.ui.setPower(this.power);
    this.scene.setCharge(this.power, this.energy, this.mood || 'idle');
  }

  liveFeedback(mood, live) {
    this.mood = mood;
    if (!live) return;
    const text = { close: S.veryClose, good: S.good, partial: S.partial, conflict: S.watchContour }[mood];
    if (text) this.ui.setFeedback(text, '', mood === 'close' || mood === 'good' ? 'good' : mood === 'conflict' ? 'warn' : '');
    if (mood === 'conflict' && !this.shookAt) { this.ui.shakePower(); this.shookAt = performance.now(); }
    if (this.shookAt && performance.now() - this.shookAt > 700) this.shookAt = 0;
  }

  async finishUtterance(frames) {
    const v = analyzeUtterance(frames, this.round.tone, CONFIG, CONFIG.strictness[this.strictness]);
    recordAttempt({ where: 'game', target: this.round.tone, frames, verdict: v });
    this.mood = 'idle';
    if (v.contour) this.graph.setContour(v.contour, true);
    if (v.score != null) this.ui.setMatch(v.score);

    if (v.status === 'unclear') {
      this.ui.setFeedback(S.sayAgain, pronunciationHint(v, this.round.tone).fix, 'warn');
      return;
    }
    if (v.status === 'correct') {
      await this.castSuccess();
      return;
    }

    // Wrong tone: gentle feedback, keep part of the charge
    this.attempts++;
    this.power *= CONFIG.power.wrongKeep;
    this.ui.setPower(this.power);
    this.ui.shakePower();
    this.ui.setChances(this.attempts, CONFIG.game.attemptsPerRound);
    const left = CONFIG.game.attemptsPerRound - this.attempts;
    const hint = pronunciationHint(v, this.round.tone);
    const detail = toneLine(this.round.tone, v.result.tone) + `<br>${hint.problem}${hint.fix}` + (left > 0 ? `<br>${S.chancesLeft(left)}` : '');
    this.ui.setFeedback(S.watchContour, detail, 'warn');
    if (left <= 0) await this.castFail(v.result.tone);
  }

  async animatePower(to, ms) {
    const from = this.power, start = performance.now();
    while (true) {
      const u = Math.min(1, (performance.now() - start) / ms);
      this.power = from + (to - from) * (1 - (1 - u) ** 3);
      this.ui.setPower(this.power, u >= 1 && to >= 1);
      this.scene.setCharge(this.power, 0.4, 'good');
      if (u >= 1) break;
      await wait(16);
    }
  }

  async castSuccess() {
    const id = this.roundId;
    this.phase = 'casting';
    this.ui.setMode('busy');
    this.ui.setFeedback(S.readyCast, '', 'good');
    await this.animatePower(1, 380);
    this.ui.banner(S.readyCast, '', 700);
    await wait(500);
    if (id !== this.roundId) return;
    this.sounds.whoosh();
    await this.scene.castTo(this.round.fishIndex, () => this.sounds.splash());
    if (id !== this.roundId) return;
    this.sounds.success();
    const points = this.scoring.success();
    this.ui.setScore(this.scoring.score, this.scoring.combo, true);
    this.ui.setPower(0);
    this.power = 0;
    this.ui.banner(S.caught, 'good', 1800);
    if (this.onCatch) this.onCatch(this.scoring.combo);
    this.ui.setFeedback(S.caught, `${S.toneCorrect}${this.scoring.combo >= 3 ? S.great : ''}　+${points}`, 'good');
    this.phase = 'result';
    this.ui.setMode('success');
    this.autoNext = setTimeout(() => { if (id === this.roundId) this.newRound(); }, CONFIG.game.autoNextMs);
  }

  async castFail(heardTone) {
    const id = this.roundId;
    this.phase = 'casting';
    this.ui.setMode('busy');
    await this.animatePower(1, 300);
    await wait(250);
    if (id !== this.roundId) return;
    const trashSlots = this.round.slots.map((k, i) => (k === 'fish' ? -1 : i)).filter((i) => i >= 0);
    const pick = trashSlots[Math.floor(Math.random() * trashSlots.length)];
    this.sounds.whoosh();
    await this.scene.castTo(pick, () => this.sounds.splash());
    if (id !== this.roundId) return;
    this.sounds.trash();
    this.scoring.miss();
    this.ui.setScore(this.scoring.score, this.scoring.combo, false);
    this.power = 0;
    this.ui.setPower(0);
    this.ui.banner(S.caughtTrash, 'trash', 1800);
    this.ui.setFeedback(S.caughtTrash, toneLine(this.round.tone, heardTone === 'unknown' ? null : heardTone), 'warn');
    this.phase = 'result';
    this.ui.setMode('fail');
  }

  skip() {
    this.scoring.miss();
    this.ui.setScore(this.scoring.score, this.scoring.combo, false);
    this.newRound();
  }

  /** Hidden dev-tool hooks (album/kp-dev.js): land or skip a round without the mic. */
  devInfo() {
    if (this.phase === 'idle' || !this.round) return null;
    return { kind: 'fishing', canCorrect: this.phase === 'listening', canSkip: true, canComplete: true };
  }

  devCorrect() {
    if (this.phase !== 'listening' || !this.round) return false;
    this.castSuccess();
    return true;
  }

  devSkip() {
    if (this.phase === 'idle' || !this.round) return false;
    this.newRound();
    return true;
  }

  devComplete() {
    if (this.phase === 'idle') return false;
    this.stop();
    return true;
  }

  get targetTone() { return this.round ? this.round.tone : 1; }
  toneName(k) { return TONES[k].name; }
}

return { Game };
})();

const __m21 = (() => {
const { TONES, sampleShape } = __m5;
const { getTheme, onTheme, onLang, T } = __m6;
// Real-time pitch graph: target tone contour (dashed) vs the player's contour.
// Vertical axis is semitones around the player's own mean, so voices of any
// range line up with the target shape the same way the classifier sees them.



const LIGHT = {
  bg: '#f4f7f3', grid: 'rgba(31,42,46,0.08)', axis: 'rgba(31,42,46,0.35)',
  player: '#1f2a2e', playerSoft: 'rgba(31,42,46,0.35)',
};
const DARK = {
  bg: 'transparent', grid: 'rgba(233,241,238,0.10)', axis: 'rgba(233,241,238,0.52)',
  player: '#e9f1ee', playerSoft: 'rgba(233,241,238,0.45)',
};
let theme = getTheme();
const instances = new Set();
onTheme(() => { theme = getTheme(); instances.forEach((g) => g.draw()); });
onLang(() => instances.forEach((g) => g.draw()));

class PitchGraph {
  constructor(canvas, { stepSt = 1.8 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stepSt = stepSt;
    this.tone = 1;
    this.live = null;
    this.final = false;
    this.center = null;
    instances.add(this);
    this.resize();
    if (window.ResizeObserver) new ResizeObserver(() => { this.resize(); this.draw(); }).observe(canvas);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.dpr = dpr;
    this.W = r.width;
    this.H = r.height;
  }

  setTarget(tone) { this.tone = tone; this.live = null; this.final = false; this.draw(); }

  /** contour: { t: number[], st: number[] } in seconds / semitones, or null. */
  setContour(contour, final) {
    this.live = contour;
    this.final = final;
    if (contour && contour.st.length) {
      const m = contour.st.reduce((a, b) => a + b, 0) / contour.st.length;
      this.center = this.center == null || final ? m : this.center + (m - this.center) * 0.3;
    }
    this.draw();
  }

  draw() {
    const { ctx, W, H, dpr } = this;
    if (!W || !H) return;
    const G = theme === 'dark' ? DARK : LIGHT;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const padL = 22, padR = 10, padT = 10, padB = 10;
    const iw = W - padL - padR, ih = H - padT - padB;
    const span = 9; // ± semitones shown
    const center = this.center ?? 0;
    const X = (u) => padL + u * iw;
    const Y = (st) => padT + ih / 2 - ((st - center) / span) * (ih / 2);

    // Background + Chao level guides (5 lines)
    ctx.fillStyle = G.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = G.grid;
    ctx.lineWidth = 1;
    for (let k = 1; k <= 5; k++) {
      const y = Y(center + (k - 3) * this.stepSt);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
    }
    ctx.fillStyle = G.axis;
    ctx.font = '600 12px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(T('Yüksek', 'High', '高'), 4, Y(center + 2 * this.stepSt));
    ctx.fillText(T('Alçak', 'Low', '低'), 4, Y(center - 2 * this.stepSt));

    // Target contour, mean-centred like the classifier compares it
    const tone = TONES[this.tone];
    const tpl = Array.from(sampleShape(tone.shape, 48)).map((c) => c * this.stepSt);
    const tm = tpl.reduce((a, b) => a + b, 0) / tpl.length;
    ctx.strokeStyle = tone.color;
    ctx.lineWidth = 7;
    ctx.globalAlpha = 0.22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.path(tpl.map((v, i) => [X(i / (tpl.length - 1)), Y(center + v - tm)]));
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    this.path(tpl.map((v, i) => [X(i / (tpl.length - 1)), Y(center + v - tm)]));
    ctx.setLineDash([]);

    // Player contour
    const c = this.live;
    if (c && c.t.length > 1) {
      const t0 = c.t[0];
      const dur = c.t[c.t.length - 1] - t0;
      const width = this.final ? dur : Math.max(0.5, dur);
      const pts = c.t.map((t, i) => [X(width > 0 ? (t - t0) / width : 0), Y(c.st[i])]);
      ctx.strokeStyle = this.final ? G.player : G.playerSoft;
      ctx.lineWidth = 3.2;
      this.path(pts);
      ctx.fillStyle = G.player;
      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(last[0], last[1], 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  path(pts) {
    const ctx = this.ctx;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
}

return { PitchGraph };
})();

