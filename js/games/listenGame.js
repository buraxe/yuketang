// 听声捞鱼: a native speaker says a syllable; net the fish that carries the
// tone you heard. No microphone. Fish carry the tone-marked pinyin and the
// tone's contour in the tone's color (the same colors as everywhere else).

import { TONES } from '../data/tones.js';
import { markPinyin } from '../data/pinyin.js';
import { playClip, fourToneSyllables, randomClip, SPEAKER_NAME } from '../audio/clips.js';
import { playSuccess, playTrash } from '../audio/sfx.js';
import { fishSVG } from '../ui/fishIcon.js';
import { toneGlyphSVG } from '../ui/toneGlyph.js';
import { createToneStage } from '../ui/toneAnim.js';
import { Pond } from '../ui/pond.js';
import { cardHTML, openCard } from '../ui/cards.js';

export const LISTEN_LEVELS = {
  easy: { name: '一声和四声', tones: [1, 4] },
  pair: { name: '二声和三声', tones: [2, 3] },
  all: { name: '四个声调', tones: [1, 2, 3, 4] },
};
const ROUNDS = 10;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export class ListenGame {
  /** opt: { ctx(), onBack(), onCard(luck, { bonus, label }) → card won (also shown as a toast) } */
  constructor(root, opt) {
    this.root = root;
    this.opt = opt;
    this.pond = null;
    this.token = 0;
  }

  open(levelId) {
    this.stop();
    this.levelId = levelId;
    this.level = LISTEN_LEVELS[levelId];
    this.roundNo = 0;
    this.caught = 0;
    this.won = [];
    this.plan = this.makePlan();
    this.renderShell();
    this.nextRound();
  }

  stop() {
    this.token++;
    if (this.pond) { this.pond.stop(); this.pond.clear(); }
  }

  /** Balanced targets over the level's tones, different syllables in a row. */
  makePlan() {
    const syls = fourToneSyllables();
    const tones = [];
    for (let i = 0; i < ROUNDS; i++) tones.push(this.level.tones[i % this.level.tones.length]);
    shuffle(tones);
    let last = null;
    return tones.map((t) => {
      let s;
      do { s = syls[Math.floor(Math.random() * syls.length)]; } while (s === last && syls.length > 1);
      last = s;
      return { syl: s, tone: t, clip: randomClip(s, t) };
    });
  }

  renderShell() {
    this.root.innerHTML = `
      <div class="mini-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">小游戏</button><span>听声捞鱼 · ${this.level.name}</span></nav>
        <div class="mini-head">
          <p class="listen-prompt">听一听，捞起声调对的那条鱼！</p>
          <span class="item-count" data-el="count"></span>
          <span class="bucket" data-el="bucket"></span>
        </div>
        <div class="pond-wrap"><div class="pond" data-el="pond"></div></div>
        <div class="listen-play">
          <button class="play-big" type="button" data-act="replay" aria-label="再听一遍"><span></span></button>
          <span class="speaker-chip" data-el="speaker"></span>
          <span class="mini-stage" data-el="stage"></span>
        </div>
        <p class="listen-feedback" data-el="fb" aria-live="polite"></p>
        <div class="buttons"><button class="btn" type="button" data-act="next" hidden>下一条</button></div>
      </div>`;
    this.pond = new Pond(this.root.querySelector('[data-el=pond]'));
    this.root.querySelector('[data-act=back]').onclick = () => { this.stop(); this.opt.onBack(); };
    this.root.querySelector('[data-act=replay]').onclick = () => this.play(false);
    this.root.querySelector('[data-act=next]').onclick = () => this.nextRound();
  }

  $(sel) { return this.root.querySelector(sel); }

  setBucket() {
    this.$('[data-el=bucket]').innerHTML = `${fishSVG({ size: 22 })}<b>${this.caught}</b>`;
    this.$('[data-el=count]').textContent = `第 ${this.roundNo} / ${ROUNDS} 条`;
  }

  nextRound() {
    if (this.roundNo >= ROUNDS) { this.renderEnd(); return; }
    this.token++;
    this.round = this.plan[this.roundNo];
    this.roundNo++;
    this.answered = false;
    this.setBucket();
    this.$('[data-act=next]').hidden = true;
    const fb = this.$('[data-el=fb]');
    fb.textContent = '';
    fb.className = 'listen-feedback';
    this.$('[data-el=stage]').innerHTML = '';
    this.pond.clear();
    const tones = shuffle([...this.level.tones]);
    const n = tones.length;
    tones.forEach((t, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'pond-btn';
      el.dataset.tone = t;
      el.style.setProperty('--tc', TONES[t].color);
      el.innerHTML = `<span class="pf-pic">${fishSVG({ size: 92, color: TONES[t].color })}</span>
        <span class="pf-label"><b>${markPinyin(this.round.syl, t)}</b>${toneGlyphSVG(t, { width: 40, height: 20, stroke: 3, staff: false })}</span>`;
      el.setAttribute('aria-label', `${markPinyin(this.round.syl, t)} ${TONES[t].name}`);
      el.onclick = () => this.choose(t, el);
      this.pond.add(el, { lane: n === 1 ? 0.5 : i / (n - 1), speed: 18 + Math.random() * 16 });
    });
    this.pond.start();
    const tok = this.token;
    setTimeout(() => { if (tok === this.token) this.play(false); }, 500);
  }

  async play(withStage) {
    const c = this.round.clip;
    if (!c) return;
    this.$('[data-el=speaker]').textContent = SPEAKER_NAME[c.sp];
    try {
      const { duration, ended } = await playClip(this.opt.ctx(), c);
      if (withStage && this.stage) this.stage.play(duration);
      await ended;
    } catch (e) { /* decoding failed: nothing to play */ }
  }

  async choose(t, el) {
    if (this.answered) return;
    this.answered = true;
    const tok = this.token;
    const ok = t === this.round.tone;
    const right = this.root.querySelector(`.pond-btn[data-tone="${this.round.tone}"]`);
    const ctx = this.opt.ctx();
    const fb = this.$('[data-el=fb]');
    const T = TONES[this.round.tone];
    // Show the heard tone's contour, then replay the sound with it (sound and picture match)
    this.stage = createToneStage(this.$('[data-el=stage]'), this.round.tone, { width: 150, height: 64, labels: false });
    if (ok) {
      this.caught++;
      el.classList.add('caught');
      for (const f of this.pond.fish) if (f.el === el) f.frozen = true;
      try { playSuccess(ctx); } catch (e) { /* ignore */ }
      fb.className = 'listen-feedback good';
      fb.textContent = `捞到了！${markPinyin(this.round.syl, this.round.tone)} 是${T.name}。`;
      this.setBucket();
      // Every fish netted is a card; the four-tone level has better odds
      const g = this.opt.onCard(this.levelId === 'all' ? 1.6 : 1);
      if (g) this.won.push(g);
    } else {
      el.classList.add('wrong');
      if (right) right.classList.add('glow');
      try { playTrash(ctx); } catch (e) { /* ignore */ }
      fb.className = 'listen-feedback warn';
      fb.textContent = `差一点！听到的是 ${markPinyin(this.round.syl, this.round.tone)}，${T.name}。`;
    }
    for (const f of this.pond.fish) f.el.disabled = true;
    await wait(500);
    if (tok !== this.token) return;
    await this.play(true);
    if (tok !== this.token) return;
    if (ok && this.roundNo < ROUNDS) {
      await wait(700);
      if (tok === this.token) this.nextRound();
    } else {
      const b = this.$('[data-act=next]');
      b.textContent = this.roundNo < ROUNDS ? '下一条' : '看结果';
      b.hidden = false;
    }
  }

  renderEnd() {
    this.stop();
    const perfect = this.caught === ROUNDS;
    if (perfect) { const g = this.opt.onCard(1, { bonus: true, label: '全对奖励' }); if (g) this.won.push(g); }
    const all = this.levelId === 'all';
    this.root.innerHTML = `
      <div class="mini-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">小游戏</button><span>听声捞鱼 · ${this.level.name}</span></nav>
        <section class="lesson-done">
          <span class="done-fish">${fishSVG({ size: 64 })}</span>
          <h2>捞到 ${this.caught} / ${ROUNDS} 条鱼</h2>
          <p class="sub">${perfect ? '全部捞到了，耳朵真灵！还得到一张奖励卡（黄金以上）。' : this.caught >= 8 ? '很棒！声调听得很准。全对还有奖励卡哦。' : '每捞到一条鱼，就得到一张鱼卡。再试一次吧！'}</p>
          ${wonCardsHTML(this.won)}
          <div class="buttons center">
            <button class="btn big" type="button" data-act="again">再玩一次</button>
            ${!all ? '<button class="btn ghost" type="button" data-act="harder">挑战四个声调</button>' : ''}
            <button class="btn ghost" type="button" data-act="back2">换一个游戏</button>
          </div>
        </section>
      </div>`;
    const back = () => this.opt.onBack();
    bindWonCards(this.root);
    this.root.querySelector('[data-act=back]').onclick = back;
    this.root.querySelector('[data-act=back2]').onclick = back;
    this.root.querySelector('[data-act=again]').onclick = () => this.open(this.levelId);
    const h = this.root.querySelector('[data-act=harder]');
    if (h) h.onclick = () => this.open('all');
  }
}

/** Cards won in one game, shown on the result screen (tap to see the big card). */
export function wonCardsHTML(won) {
  if (!won.length) return '';
  return `<p class="sub">这一局得到的鱼卡（点一下看大图）：</p><div class="won-cards">${won.map((g) => `<button type="button" class="card-btn" data-card="${g.id}">${cardHTML(g.id, { w: 96, mini: true, n: g.n })}</button>`).join('')}</div>`;
}
export function bindWonCards(root) {
  root.querySelectorAll('.won-cards [data-card]').forEach((b) => { b.onclick = () => openCard(b.dataset.card); });
}
