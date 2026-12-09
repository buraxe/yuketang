// 听声捞鱼: a native speaker says a syllable; net the fish that carries the
// tone you heard. No microphone. Fish carry the tone-marked pinyin and the
// tone's contour in the tone's color (the same colors as everywhere else).

import { TONES } from '../data/tones.js';
import { markPinyin } from '../data/pinyin.js';
import { playClip, fourToneSyllables, randomClip, SPEAKER_NAME, clipsForSyl, pickVaried } from '../audio/clips.js';
import { INITIALS, INITIAL_GROUPS } from '../lesson/initialsData.js';
import { FINALS } from '../lesson/finalsData.js';
import { playSuccess, playTrash } from '../audio/sfx.js';
import { fishSVG } from '../ui/fishIcon.js';
import { toneGlyphSVG } from '../ui/toneGlyph.js';
import { createToneStage } from '../ui/toneAnim.js';
import { Pond } from '../ui/pond.js';
import { cardHTML, openCard } from '../ui/cards.js';
import { getLang, T as tri } from '../data/i18n.js';

export const LISTEN_LEVELS = {
  easy: { get name() { return TONES[1].name + ' + ' + TONES[4].name; }, tones: [1, 4] },
  pair: { get name() { return TONES[2].name + ' + ' + TONES[3].name; }, tones: [2, 3] },
  all: { get name() { return tri('Dört ton', 'Four tones', '四个声调'); }, tones: [1, 2, 3, 4] },
  // 声母 / 韵母 versions: hear the sound, net the matching letter fish.
  sm: { get name() { return tri('Ünsüzler', 'Initials', '声母'); }, kind: 'initial', keys: Object.keys(INITIALS) },
  ym: { get name() { return tri('Ünlüler', 'Finals', '韵母'); }, kind: 'final', keys: Object.keys(FINALS) },
};
const FINAL_GROUPS = [['a', 'o', 'e', 'i', 'u', 'ü'], ['ai', 'ei', 'ao', 'ou']];
const kindName = (kind) => (kind === 'initial' ? tri('ünsüz', 'initial', '声母') : tri('ünlü', 'final', '韵母'));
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
    if (this.level.kind) return this.makeSoundPlan();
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

  /** 声母/韵母 plan: every letter appears evenly, with four similar choices. */
  makeSoundPlan() {
    const want = [];
    const keys = this.level.keys;
    for (let i = 0; i < ROUNDS; i++) want.push(keys[i % keys.length]);
    shuffle(want);
    return want.map((k) => {
      const meta = this.level.kind === 'initial' ? INITIALS[k] : FINALS[k];
      return {
        answer: k,
        syl: meta.syl,
        meta,
        options: this.soundOptions(k),
        clip: pickVaried(clipsForSyl(meta.syl)),
      };
    });
  }

  soundOptions(correct) {
    const groups = this.level.kind === 'initial'
      ? Object.values(INITIAL_GROUPS).map((g) => g.letters)
      : FINAL_GROUPS;
    let pool = (groups.find((g) => g.includes(correct)) || this.level.keys).filter((k) => k !== correct);
    if (pool.length < 3) pool = this.level.keys.filter((k) => k !== correct);
    return shuffle([correct, ...shuffle(pool).slice(0, 3)]);
  }

  renderShell() {
    this.root.innerHTML = `
      <div class="mini-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">${tri('Oyunlar', 'Games', '小游戏')}</button><span>${tri('Sesi yakala', 'Listen & net', '听声捞鱼')} · ${this.level.name}</span></nav>
        <div class="mini-head">
          <p class="listen-prompt">${this.level.kind ? tri(`Dinle, duyduğun ${kindName(this.level.kind)} balığını yakala!`, `Listen and net the fish with the ${kindName(this.level.kind)} you hear!`, `听一听，捞起听到的${kindName(this.level.kind)}！`) : tri('Dinle, doğru tonun balığını yakala!', 'Listen and net the fish with the right tone!', '听一听，捞起声调对的那条鱼！')}</p>
          <span class="item-count" data-el="count"></span>
          <span class="bucket" data-el="bucket"></span>
        </div>
        <div class="pond-wrap"><div class="pond" data-el="pond"></div></div>
        <div class="listen-play">
          <button class="play-big" type="button" data-act="replay" aria-label="${tri('Yeniden dinle', 'Listen again', '再听一遍')}"><span></span></button>
          <span class="speaker-chip" data-el="speaker"></span>
          <span class="mini-stage" data-el="stage"></span>
        </div>
        <p class="listen-feedback" data-el="fb" aria-live="polite"></p>
        <div class="buttons"><button class="btn" type="button" data-act="next" hidden>${tri('Sonraki', 'Next', '下一条')}</button></div>
      </div>`;
    this.pond = new Pond(this.root.querySelector('[data-el=pond]'));
    this.root.querySelector('[data-act=back]').onclick = () => { this.stop(); this.opt.onBack(); };
    this.root.querySelector('[data-act=replay]').onclick = () => this.play(false);
    this.root.querySelector('[data-act=next]').onclick = () => this.nextRound();
  }

  $(sel) { return this.root.querySelector(sel); }

  setBucket() {
    this.$('[data-el=bucket]').innerHTML = `${fishSVG({ size: 22 })}<b>${this.caught}</b>`;
    this.$('[data-el=count]').textContent = tri(`${this.roundNo} / ${ROUNDS} balık`, `Fish ${this.roundNo} / ${ROUNDS}`, `第 ${this.roundNo} / ${ROUNDS} 条`);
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
    const sound = !!this.level.kind;
    const options = shuffle(sound ? [...this.round.options] : [...this.level.tones]);
    const n = options.length;
    options.forEach((k, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'pond-btn';
      if (sound) {
        const meta = this.level.kind === 'initial' ? INITIALS[k] : FINALS[k];
        el.dataset.key = k;
        el.style.setProperty('--tc', meta.color);
        el.innerHTML = `<span class="pf-pic">${fishSVG({ size: 92, color: meta.color })}</span>
          <span class="pf-label"><b class="sound-letter">${k}</b><small>${kindName(this.level.kind)}</small></span>`;
        el.setAttribute('aria-label', `${k} ${kindName(this.level.kind)}`);
      } else {
        el.dataset.tone = k;
        el.style.setProperty('--tc', TONES[k].color);
        el.innerHTML = `<span class="pf-pic">${fishSVG({ size: 92, color: TONES[k].color })}</span>
          <span class="pf-label"><b>${markPinyin(this.round.syl, k)}</b>${toneGlyphSVG(k, { width: 40, height: 20, stroke: 3, staff: false })}</span>`;
        el.setAttribute('aria-label', `${markPinyin(this.round.syl, k)} ${TONES[k].name}`);
      }
      el.onclick = () => this.choose(k, el);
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

  async choose(k, el) {
    if (this.answered) return;
    this.answered = true;
    const tok = this.token;
    const sound = !!this.level.kind;
    const ok = sound ? k === this.round.answer : k === this.round.tone;
    const right = sound
      ? this.root.querySelector(`.pond-btn[data-key="${this.round.answer}"]`)
      : this.root.querySelector(`.pond-btn[data-tone="${this.round.tone}"]`);
    const ctx = this.opt.ctx();
    const fb = this.$('[data-el=fb]');
    if (sound) {
      const meta = this.round.meta;
      this.stage = null;
      this.$('[data-el=stage]').innerHTML = `<span class="sound-big" style="color:${meta.color}">${this.round.answer}</span>`;
    } else {
      // Show the heard tone's contour, then replay the sound with it (sound and picture match)
      this.stage = createToneStage(this.$('[data-el=stage]'), this.round.tone, { width: 150, height: 64, labels: false });
    }
    if (ok) {
      this.caught++;
      el.classList.add('caught');
      for (const f of this.pond.fish) if (f.el === el) f.frozen = true;
      try { playSuccess(ctx); } catch (e) { /* ignore */ }
      fb.className = 'listen-feedback good';
      fb.textContent = sound
        ? tri(`Yakaladın! Bu ${kindName(this.level.kind)} ${this.round.answer}${this.level.kind === 'initial' ? `, okunuşu ${this.round.syl}` : ''}.`, `Netted! That is the ${kindName(this.level.kind)} ${this.round.answer}${this.level.kind === 'initial' ? `, read ${this.round.syl}` : ''}.`, `捞到了！这是${kindName(this.level.kind)} ${this.round.answer}${this.level.kind === 'initial' ? `，读 ${this.round.syl}` : ''}。`)
        : tri(`Yakaladın! ${markPinyin(this.round.syl, this.round.tone)} ${TONES[this.round.tone].name}.`, `Netted! ${markPinyin(this.round.syl, this.round.tone)} is the ${TONES[this.round.tone].name}.`, `捞到了！${markPinyin(this.round.syl, this.round.tone)} 是${TONES[this.round.tone].name}。`);
      this.setBucket();
      // Every fish netted is a card; the four-tone / sound levels have better odds
      const g = this.opt.onCard(this.levelId === 'all' || sound ? 1.6 : 1);
      if (g) this.won.push(g);
    } else {
      el.classList.add('wrong');
      if (right) right.classList.add('glow');
      try { playTrash(ctx); } catch (e) { /* ignore */ }
      fb.className = 'listen-feedback warn';
      fb.textContent = sound
        ? tri(`Az kaldı! Duyduğun ${kindName(this.level.kind)} ${this.round.answer}${this.level.kind === 'initial' ? `, okunuşu ${this.round.syl}` : ''}.`, `So close! You heard the ${kindName(this.level.kind)} ${this.round.answer}${this.level.kind === 'initial' ? `, read ${this.round.syl}` : ''}.`, `差一点！听到的是${kindName(this.level.kind)} ${this.round.answer}${this.level.kind === 'initial' ? `，读 ${this.round.syl}` : ''}。`)
        : tri(`Az kaldı! Duyduğun ${markPinyin(this.round.syl, this.round.tone)}, ${TONES[this.round.tone].name}.`, `So close! You heard ${markPinyin(this.round.syl, this.round.tone)}, the ${TONES[this.round.tone].name}.`, `差一点！听到的是 ${markPinyin(this.round.syl, this.round.tone)}，${TONES[this.round.tone].name}。`);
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
      b.textContent = this.roundNo < ROUNDS ? tri('Sonraki', 'Next', '下一条') : tri('Sonucu gör', 'See results', '看结果');
      b.hidden = false;
    }
  }

  renderEnd() {
    this.stop();
    const perfect = this.caught === ROUNDS;
    if (perfect) { const g = this.opt.onCard(1, { bonus: true, label: tri('Hepsi doğru', 'Perfect bonus', '全对奖励') }); if (g) this.won.push(g); }
    const sound = !!this.level.kind;
    const harder = this.levelId === 'easy' || this.levelId === 'pair';
    this.root.innerHTML = `
      <div class="mini-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">${tri('Oyunlar', 'Games', '小游戏')}</button><span>${tri('Sesi yakala', 'Listen & net', '听声捞鱼')} · ${this.level.name}</span></nav>
        <section class="lesson-done">
          <span class="done-fish">${fishSVG({ size: 64 })}</span>
          <h2>${tri(`${ROUNDS} balıktan ${this.caught} tanesini yakaladın`, `Netted ${this.caught} / ${ROUNDS} fish`, `捞到 ${this.caught} / ${ROUNDS} 条鱼`)}</h2>
          <p class="sub">${perfect
            ? tri('Hepsini yakaladın, kulağın çok iyi! Bir ödül kartı da kazandın (altın ve üstü).', 'You netted them all, great ears! You also won a bonus card (gold or better).', '全部捞到了，耳朵真灵！还得到一张奖励卡（黄金以上）。')
            : this.caught >= 8
              ? (sound ? tri('Harika! Ünsüzleri ve ünlüleri çok iyi duyuyorsun. Hepsini doğru yaparsan ödül kartı var.', 'Great! You hear the initials and finals well. A perfect run earns a bonus card.', '很棒！声母韵母听得很准。全对还有奖励卡哦。') : tri('Harika! Tonları çok iyi duyuyorsun. Hepsini doğru yaparsan ödül kartı var.', 'Great! You hear the tones well. A perfect run earns a bonus card.', '很棒！声调听得很准。全对还有奖励卡哦。'))
              : tri('Her yakalanan balık bir kart. Bir daha dene!', 'Every fish netted is a card. Try again!', '每捞到一条鱼，就得到一张鱼卡。再试一次吧！')}</p>
          ${wonCardsHTML(this.won)}
          <div class="buttons center">
            <button class="btn big" type="button" data-act="again">${tri('Bir daha oyna', 'Play again', '再玩一次')}</button>
            ${harder ? `<button class="btn ghost" type="button" data-act="harder">${tri('Dört tonla dene', 'Try four tones', '挑战四个声调')}</button>` : ''}
            <button class="btn ghost" type="button" data-act="back2">${tri('Başka oyun', 'Another game', '换一个游戏')}</button>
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
  return `<p class="sub">${tri('Bu turda kazanılan balık kartları (büyük görmek için dokun):', 'Fish cards won this round (tap to see them big):', '这一局得到的鱼卡（点一下看大图）：')}</p><div class="won-cards">${won.map((g) => `<button type="button" class="card-btn" data-card="${g.id}">${cardHTML(g.id, { w: 96, mini: true, n: g.n })}</button>`).join('')}</div>`;
}
export function bindWonCards(root) {
  root.querySelectorAll('.won-cards [data-card]').forEach((b) => { b.onclick = () => openCard(b.dataset.card); });
}
