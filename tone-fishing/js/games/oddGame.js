// 找不同: three fish each say a syllable. Two share a tone, one does not —
// find it. Voices are mixed at random so only the tone gives the answer.
// No microphone.

import { TONES } from '../data/tones.js';
import { markPinyin } from '../data/pinyin.js';
import { playClip, fourToneSyllables, randomClip, SPEAKER_NAME } from '../audio/clips.js';
import { playSuccess, playTrash } from '../audio/sfx.js';
import { fishSVG } from '../ui/fishIcon.js';
import { toneGlyphSVG } from '../ui/toneGlyph.js';
import { wonCardsHTML, bindWonCards } from './listenGame.js';
import { T as tri } from '../data/i18n.js';

export const ODD_LEVELS = {
  same: { get name() { return tri('Aynı hece', 'Same syllable', '同一个音节'); }, get desc() { return tri('Üç balık aynı heceyi okur, yalnızca ton farklı olabilir.', 'All three fish say the same syllable; only the tone may differ.', '三条鱼读同一个音节，只是声调可能不一样。'); } },
  mixed: { get name() { return tri('Farklı heceler', 'Different syllables', '不同的音节'); }, get desc() { return tri('Üç balık farklı heceler okur; yalnızca tona göre dinle.', 'The three fish say different syllables; listen to the tone only.', '三条鱼读不同的音节，要只听声调。'); } },
};
const ROUNDS = 8;
const FISH_COLORS = ['#e2582f', '#0f8a8a', '#7a4fb0'];
// 2nd vs 3rd comes up twice as often: it is the pair learners mix up most
const PAIRS = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 3], [2, 4], [3, 4]];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class OddGame {
  /** opt: { ctx(), onBack(), onCard(luck, { bonus, label }) → card won } */
  constructor(root, opt) {
    this.root = root;
    this.opt = opt;
    this.token = 0;
  }

  open(levelId) {
    this.stop();
    this.levelId = levelId;
    this.level = ODD_LEVELS[levelId];
    this.roundNo = 0;
    this.right = 0;
    this.won = [];
    this.nextRound();
  }

  stop() { this.token++; }

  makeRound() {
    const syls = fourToneSyllables();
    const [a, b] = pick(PAIRS);
    const [same, odd] = Math.random() < 0.5 ? [a, b] : [b, a];
    const oddAt = Math.floor(Math.random() * 3);
    const base = pick(syls);
    const used = new Set();
    return [0, 1, 2].map((i) => {
      const tone = i === oddAt ? odd : same;
      let syl = base;
      if (this.levelId === 'mixed') {
        do { syl = pick(syls); } while (used.has(syl) && used.size < syls.length);
        used.add(syl);
      }
      return { syl, tone, odd: i === oddAt, clip: randomClip(syl, tone) };
    });
  }

  $(sel) { return this.root.querySelector(sel); }

  nextRound() {
    if (this.roundNo >= ROUNDS) { this.renderEnd(); return; }
    this.token++;
    this.items = this.makeRound();
    this.roundNo++;
    this.answered = false;
    this.root.innerHTML = `
      <div class="mini-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">${tri('Oyunlar', 'Games', '小游戏')}</button><span>${tri('Farkı bul', 'Spot the odd one', '找不同')} · ${this.level.name}</span></nav>
        <div class="mini-head">
          <p class="listen-prompt">${tri('Üç balıktan hangisinin tonu farklı?', 'Which of the three fish has a different tone?', '三条鱼里，哪一条的声调不一样？')}</p>
          <span class="item-count">${tri(`Soru ${this.roundNo} / ${ROUNDS}`, `Question ${this.roundNo} / ${ROUNDS}`, `第 ${this.roundNo} / ${ROUNDS} 题`)}</span>
          <span class="bucket">${tri('Doğru', 'Right', '答对')} <b>${this.right}</b></span>
        </div>
        <div class="odd-row">${this.items.map((it, i) => `
          <div class="odd-card" data-i="${i}" style="--tc:${FISH_COLORS[i]}">
            <button type="button" class="odd-fish" data-play="${i}" aria-label="${tri(`${i + 1}. balığı dinle`, `Listen to fish ${i + 1}`, `听第${i + 1}条鱼`)}">
              <span class="odd-no">${i + 1}</span>
              <span class="odd-pic">${fishSVG({ size: 110, color: FISH_COLORS[i] })}</span>
              <span class="odd-bubble" aria-hidden="true"></span>
            </button>
            <span class="odd-reveal" data-el="rev${i}"></span>
            <button type="button" class="btn ghost odd-pick" data-pick="${i}">${tri('Bu!', 'This one', '就是它')}</button>
          </div>`).join('')}
        </div>
        <div class="listen-play">
          <button class="btn ghost" type="button" data-act="all">${tri('Üç balığı yeniden dinle', 'Hear the three fish again', '三条鱼再读一遍')}</button>
          <span class="speaker-chip" data-el="speaker"></span>
        </div>
        <p class="listen-feedback" data-el="fb" aria-live="polite">${this.levelId === 'mixed' ? tri('Hece farklı olsa da önemli değil; yalnızca tona göre dinle.', 'Different syllables are fine; listen to the tone only.', '音节不一样没关系，只听声调。') : tri('Tek tek dinlemek için bir balığa dokun.', 'Tap a fish to hear it alone.', '点一条鱼，可以单独听它。')}</p>
        <div class="buttons"><button class="btn" type="button" data-act="next" hidden>${this.roundNo < ROUNDS ? tri('Sonraki', 'Next', '下一题') : tri('Sonucu gör', 'See results', '看结果')}</button></div>
      </div>`;
    this.$('[data-act=back]').onclick = () => { this.stop(); this.opt.onBack(); };
    this.$('[data-act=all]').onclick = () => this.playAll();
    this.$('[data-act=next]').onclick = () => this.nextRound();
    this.root.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => this.playOne(Number(b.dataset.play)); });
    this.root.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => this.choose(Number(b.dataset.pick)); });
    const tok = this.token;
    setTimeout(() => { if (tok === this.token) this.playAll(); }, 500);
  }

  async playOne(i) {
    const it = this.items[i];
    const card = this.root.querySelector(`.odd-card[data-i="${i}"]`);
    if (!it.clip || !card) return;
    this.root.querySelectorAll('.odd-card').forEach((c) => c.classList.remove('talking'));
    card.classList.add('talking');
    this.$('[data-el=speaker]').textContent = SPEAKER_NAME[it.clip.sp];
    try {
      const { ended } = await playClip(this.opt.ctx(), it.clip);
      await ended;
    } catch (e) { /* ignore */ }
    card.classList.remove('talking');
  }

  async playAll() {
    const tok = this.token;
    for (let i = 0; i < 3; i++) {
      if (tok !== this.token) return;
      await this.playOne(i);
      await wait(450);
    }
  }

  async choose(i) {
    if (this.answered) return;
    this.answered = true;
    const tok = this.token;
    const ok = this.items[i].odd;
    if (ok) {
      this.right++;
      const g = this.opt.onCard(this.levelId === 'mixed' ? 1.6 : 1);
      if (g) this.won.push(g);
    }
    const oddIdx = this.items.findIndex((x) => x.odd);
    this.items.forEach((it, k) => {
      const card = this.root.querySelector(`.odd-card[data-i="${k}"]`);
      card.classList.add(it.odd ? 'is-odd' : 'is-same');
      if (k === i && !ok) card.classList.add('wrong');
      card.style.setProperty('--tone', TONES[it.tone].color);
      this.$(`[data-el=rev${k}]`).innerHTML = `<b style="color:${TONES[it.tone].color}">${markPinyin(it.syl, it.tone)}</b>${toneGlyphSVG(it.tone, { width: 44, height: 22, stroke: 3, staff: false })}<small>${TONES[it.tone].name}</small>`;
    });
    this.root.querySelectorAll('.odd-pick').forEach((b) => { b.disabled = true; });
    this.root.querySelector('.bucket b').textContent = this.right;
    const same = this.items.find((x) => !x.odd).tone, odd = this.items[oddIdx].tone;
    const fb = this.$('[data-el=fb]');
    fb.className = `listen-feedback ${ok ? 'good' : 'warn'}`;
    fb.textContent = ok
      ? tri(`Doğru! ${oddIdx + 1}. balık ${TONES[odd].name}, diğer ikisi ${TONES[same].name}.`, `Correct! Fish ${oddIdx + 1} is the ${TONES[odd].name}; the other two are ${TONES[same].name}.`, `对了！第 ${oddIdx + 1} 条是${TONES[odd].name}，另外两条是${TONES[same].name}。`)
      : tri(`Olmadı. ${oddIdx + 1}. balık ${TONES[odd].name}, diğer ikisi ${TONES[same].name}. Bir daha dinle.`, `Not quite. Fish ${oddIdx + 1} is the ${TONES[odd].name}; the other two are ${TONES[same].name}. Listen again.`, `不对哦。第 ${oddIdx + 1} 条才是${TONES[odd].name}，另外两条是${TONES[same].name}。再听一遍。`);
    try { (ok ? playSuccess : playTrash)(this.opt.ctx()); } catch (e) { /* ignore */ }
    await wait(600);
    if (tok !== this.token) return;
    if (!ok) await this.playAll();
    if (tok !== this.token) return;
    this.$('[data-act=next]').hidden = false;
  }

  renderEnd() {
    this.stop();
    const perfect = this.right === ROUNDS;
    if (perfect) { const g = this.opt.onCard(1, { bonus: true, label: tri('Hepsi doğru', 'Perfect bonus', '全对奖励') }); if (g) this.won.push(g); }
    this.root.innerHTML = `
      <div class="mini-shell">
        <nav class="crumb"><button type="button" class="crumb-back" data-act="back">${tri('Oyunlar', 'Games', '小游戏')}</button><span>${tri('Farkı bul', 'Spot the odd one', '找不同')} · ${this.level.name}</span></nav>
        <section class="lesson-done">
          <span class="done-fish">${fishSVG({ size: 64 })}</span>
          <h2>${tri(`${ROUNDS} sorudan ${this.right} doğru`, `${this.right} / ${ROUNDS} correct`, `答对 ${this.right} / ${ROUNDS} 题`)}</h2>
          <p class="sub">${perfect
            ? tri('Hepsi doğru! Bir ödül kartı da kazandın (altın ve üstü).', 'All correct! You also won a bonus card (gold or better).', '全部答对！还得到一张奖励卡（黄金以上）。')
            : this.right >= 6
              ? tri('Harika! Farklı tonu hemen duyuyorsun. Hepsini doğru yaparsan ödül kartı var.', 'Great! You spot the different tone at once. A perfect run earns a bonus card.', '很棒！不一样的声调，一下就听出来了。全对还有奖励卡哦。')
              : tri('Her doğru cevap bir kart. Bir daha dene!', 'Every correct answer is a card. Try again!', '每答对一题，就得到一张鱼卡。再试一次吧！')}</p>
          ${wonCardsHTML(this.won)}
          <div class="buttons center">
            <button class="btn big" type="button" data-act="again">${tri('Bir daha oyna', 'Play again', '再玩一次')}</button>
            ${this.levelId === 'same' ? `<button class="btn ghost" type="button" data-act="harder">${tri('Farklı hecelerle dene', 'Try different syllables', '挑战不同的音节')}</button>` : ''}
            <button class="btn ghost" type="button" data-act="back2">${tri('Başka oyun', 'Another game', '换一个游戏')}</button>
          </div>
        </section>
      </div>`;
    const back = () => this.opt.onBack();
    bindWonCards(this.root);
    this.$('[data-act=back]').onclick = back;
    this.$('[data-act=back2]').onclick = back;
    this.$('[data-act=again]').onclick = () => this.open(this.levelId);
    const h = this.$('[data-act=harder]');
    if (h) h.onclick = () => this.open('mixed');
  }
}
