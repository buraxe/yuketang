/* 鱼课堂 — koi art, catalog, games hub, listen/odd games, tank.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m42 = (() => {

// A small koi used as the site's mark (鱼课堂) and for lesson progress.

function fishSVG({ size = 28, color = '#e2582f', filled = true, cls = '' } = {}) {
  const fill = filled ? color : 'none';
  const stroke = filled ? 'none' : color;
  return `<svg class="fish-icon ${cls}" viewBox="0 0 48 28" width="${size}" height="${Math.round(size * 28 / 48)}" aria-hidden="true">
    <path d="M10 14 L1 5 Q4 14 1 23 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="26" cy="14" rx="17" ry="10" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
    <path d="M20 5 Q26 -1 32 5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
    <circle cx="35" cy="11.5" r="2.2" fill="${filled ? '#fff' : color}"/>
    ${filled ? '<circle cx="35.6" cy="11.5" r="1.1" fill="#1b1b1b"/>' : ''}
  </svg>`;
}

/** Row of fish: one per lesson, filled when the lesson is finished. */
function fishRow(done, all, size = 22) {
  let s = '';
  for (let i = 0; i < all; i++) s += fishSVG({ size, filled: i < done, color: i < done ? '#e2582f' : '#9db3ae' });
  return `<span class="fish-row" aria-hidden="true">${s}</span>`;
}

return { fishSVG, fishRow };
})();

const __m41 = (() => {
const { GROUPS, LESSONS, LESSON_FISH, lessonTitle, stepLabel, groupName, groupDesc } = __m34;
const { getLang, pick, T: tri } = __m6;
const { FINALS } = __m36;
const { TONES } = __m5;
const { toneGlyphSVG } = __m18;
const { mouthSVG, glideHTML } = __m29;
const { INITIALS, INITIAL_GROUPS } = __m37;
const { speciesSVG, speciesById, RARITY } = __m30;
const { IMAGES } = __m23;
const { fishRow, fishSVG } = __m42;
// 拼音课堂 lesson list: lessons grouped by topic, each with a small preview
// and a 已完成 mark. Clicking a card opens that lesson.











const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const lessonNo = (n) => (getLang() === 'zh' ? `第${NUM[n - 1]}课` : `${n}.`);

function preview(lesson) {
  const I = lesson.intro;
  if (I.type === 'finals') {
    return `<span class="lc-finals">${I.finals.map((f) => {
      const F = FINALS[f];
      const pic = F.img && IMAGES[F.img] ? `<img src="${IMAGES[F.img]}" alt="">` : F.glide ? glideHTML(F.glide, 30) : mouthSVG(f, 46);
      return `<span class="lc-final" style="--tc:${F.color}">${pic}<b>${F.letter}</b></span>`;
    }).join('')}</span>`;
  }
  if (I.type === 'initials') {
    return `<span class="lc-inits">${I.groups.map((g) => INITIAL_GROUPS[g].letters.map((k) => `<b style="--tc:${INITIALS[k].color}">${k}</b>`).join('')).join('')}</span>`;
  }
  if (I.type === 'tones') return `<span class="lc-tones">${[1, 2, 3, 4].map((k) => toneGlyphSVG(k, { width: 56, height: 32, stroke: 4, staff: false })).join('')}</span>`;
  if (I.type === 'contrast') return `<span class="lc-tones">${[2, 3].map((k) => toneGlyphSVG(k, { width: 72, height: 38, stroke: 5, staff: false })).join('')}</span>`;
  return `<span class="lc-mix"><b>a o e i u ü</b><span>${[1, 2, 3, 4].map((k) => `<i style="background:${TONES[k].color}"></i>`).join('')}</span></span>`;
}

function renderCatalog(root, { done, onOpen, onHome }) {
  const doneCount = LESSONS.filter((l) => done[l.id]).length;
  root.innerHTML = `
    <div class="catalog-shell">
      <div class="catalog-head">
        <div>
          <p class="home-kicker">${tri('Bir ders seç', 'Choose a lesson', '选择一课')}</p>
          <h2 class="catalog-title">${tri('Pinyin sınıfı', 'Pinyin classroom', '拼音课堂')}</h2>
        </div>
        <div class="catalog-meta">
          <span class="progress-pill">${fishRow(doneCount, LESSONS.length, 20)}${tri('Tamamlandı', 'Done', '已完成')} ${doneCount} / ${LESSONS.length}${tri(' ders', ' lessons', ' 课')}</span>
        </div>
      </div>
      ${GROUPS.map((g) => `
        <section class="lesson-group">
          <div class="group-head"><h3>${groupName(g)}</h3><p>${groupDesc(g)}</p></div>
          <div class="lesson-cards">${LESSONS.filter((l) => l.group === g.id).map((l) => {
            const n = LESSONS.indexOf(l) + 1;
            return `<button type="button" class="lesson-card-btn ${done[l.id] ? 'is-done' : ''}" data-id="${l.id}">
              <span class="lc-top"><span class="lc-no">${lessonNo(n)}</span>${done[l.id] ? `<span class="lc-done">${fishSVG({ size: 18, color: '#fff' })}${tri('Tamam', 'Done', '已完成')}</span>` : ''}</span>
              ${preview(l)}
              <span class="lc-title">${lessonTitle(l)}</span>
              <span class="lc-desc">${pick(l, 'desc')}</span>
              <span class="lc-steps">${l.steps.map((s) => `<i>${stepLabel(s)}</i>`).join('')}</span>
              ${LESSON_FISH[l.id] ? `<span class="lc-fish ${done[l.id] ? 'got' : ''}" >${speciesSVG(LESSON_FISH[l.id], { size: 40 })}<small>${done[l.id] ? '' : tri('Tamamla, kazan: ', 'Complete to get ', '完成可得 ')}${speciesById(LESSON_FISH[l.id]).name} · <b style="color:${RARITY[speciesById(LESSON_FISH[l.id]).rarity].color}">${RARITY[speciesById(LESSON_FISH[l.id]).rarity].name}</b></small></span>` : ''}
              <span class="lc-go">${done[l.id] ? tri('Tekrar çalış', 'Study again', '再学一遍') : tri('Derse başla', 'Start lesson', '开始学习')}</span>
            </button>`;
          }).join('')}</div>
        </section>`).join('')}
    </div>`;
  root.querySelectorAll('.lesson-card-btn').forEach((b) => { b.onclick = () => onOpen(b.dataset.id); });
  void onHome;
}

function lessonProgress(done) {
  return { done: LESSONS.filter((l) => done[l.id]).length, all: LESSONS.length };
}

return { renderCatalog, lessonProgress };
})();

const __m44 = (() => {

// A strip of water with fish (DOM elements) swimming left and right.
// Each fish is flipped so it always faces the way it swims.

class Pond {
  /** @param host element with position:relative; fish are absolutely positioned inside */
  constructor(host) {
    this.host = host;
    this.fish = [];
    this.running = false;
    this.last = 0;
    this.tick = this.tick.bind(this);
  }

  /**
   * Add a fish element. opts: { lane 0..1 (vertical position), speed px/s, x 0..1 }
   * The element's first child is the picture that gets flipped.
   */
  add(el, { lane = Math.random(), speed = 30 + Math.random() * 25, x = Math.random() } = {}) {
    el.classList.add('pond-fish');
    this.host.appendChild(el);
    const f = { el, lane, speed, x, dir: Math.random() < 0.5 ? -1 : 1, phase: Math.random() * 6.28, pause: 0, frozen: false };
    this.fish.push(f);
    // A fish holds still under the pointer, so it is easy to click
    el.addEventListener('pointerenter', () => { f.hover = true; });
    el.addEventListener('pointerleave', () => { f.hover = false; });
    this.place(f, 0);
    return f;
  }

  clear() {
    for (const f of this.fish) f.el.remove();
    this.fish = [];
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.tick);
  }

  stop() { this.running = false; }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    for (const f of this.fish) this.place(f, dt);
    requestAnimationFrame(this.tick);
  }

  place(f, dt) {
    const W = this.host.clientWidth, H = this.host.clientHeight;
    const w = f.el.offsetWidth || 80, h = f.el.offsetHeight || 50;
    const span = Math.max(1, W - w);
    if (!f.frozen && !f.hover && dt) {
      if (f.pause > 0) f.pause -= dt;
      else {
        f.x += (f.dir * f.speed * dt) / span;
        if (f.x > 1) { f.x = 1; f.dir = -1; }
        if (f.x < 0) { f.x = 0; f.dir = 1; }
        if (Math.random() < dt * 0.12) f.dir *= -1;           // turn now and then
        if (Math.random() < dt * 0.08) f.pause = 0.6 + Math.random(); // rest a little
      }
      f.phase += dt * 2.2;
    }
    const y = f.lane * Math.max(0, H - h) + Math.sin(f.phase) * 4;
    f.el.style.transform = `translate(${(f.x * span).toFixed(1)}px, ${y.toFixed(1)}px)`;
    const pic = f.el.firstElementChild;
    if (pic) pic.style.transform = `scaleX(${f.dir})`;
  }
}

return { Pond };
})();

const __m43 = (() => {
const { TONES } = __m5;
const { markPinyin } = __m26;
const { playClip, fourToneSyllables, randomClip, SPEAKER_NAME, clipsForSyl, pickVaried } = __m24;
const { INITIALS, INITIAL_GROUPS } = __m37;
const { FINALS } = __m36;
const { playSuccess, playTrash } = __m7;
const { fishSVG } = __m42;
const { toneGlyphSVG } = __m18;
const { createToneStage } = __m28;
const { Pond } = __m44;
const { cardHTML, openCard } = __m32;
const { getLang, T: tri } = __m6;
// 听声捞鱼: a native speaker says a syllable; net the fish that carries the
// tone you heard. No microphone. Fish carry the tone-marked pinyin and the
// tone's contour in the tone's color (the same colors as everywhere else).













const LISTEN_LEVELS = {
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

class ListenGame {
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
    this.active = true;
    this.nextRound();
  }

  stop() {
    this.active = false;
    this.token++;
    if (this.pond) { this.pond.stop(); this.pond.clear(); }
  }

  /** Hidden dev-tool hooks (album/kp-dev.js): net the right fish or skip a round. */
  devInfo() {
    if (!this.active || !this.level) return null;
    return { kind: 'listen', canCorrect: !this.answered, canSkip: true, canComplete: true };
  }

  devCorrect() {
    if (!this.active || this.answered || !this.round) return false;
    const sound = !!this.level.kind;
    const key = sound ? this.round.answer : this.round.tone;
    const el = this.root.querySelector(sound
      ? `.pond-btn[data-key="${key}"]`
      : `.pond-btn[data-tone="${key}"]`);
    if (!el) return false;
    this.choose(key, el);
    return true;
  }

  devSkip() {
    if (!this.active) return false;
    this.token++;
    this.nextRound();
    return true;
  }

  devComplete() {
    if (!this.active) return false;
    this.token++;
    this.renderEnd();
    return true;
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
function wonCardsHTML(won) {
  if (!won.length) return '';
  return `<p class="sub">${tri('Bu turda kazanılan balık kartları (büyük görmek için dokun):', 'Fish cards won this round (tap to see them big):', '这一局得到的鱼卡（点一下看大图）：')}</p><div class="won-cards">${won.map((g) => `<button type="button" class="card-btn" data-card="${g.id}">${cardHTML(g.id, { w: 96, mini: true, n: g.n })}</button>`).join('')}</div>`;
}
function bindWonCards(root) {
  root.querySelectorAll('.won-cards [data-card]').forEach((b) => { b.onclick = () => openCard(b.dataset.card); });
}

return { LISTEN_LEVELS, ListenGame, wonCardsHTML, bindWonCards };
})();

const __m45 = (() => {
const { TONES } = __m5;
const { markPinyin } = __m26;
const { playClip, fourToneSyllables, randomClip, SPEAKER_NAME } = __m24;
const { playSuccess, playTrash } = __m7;
const { fishSVG } = __m42;
const { toneGlyphSVG } = __m18;
const { wonCardsHTML, bindWonCards } = __m43;
const { T: tri } = __m6;
// 找不同: three fish each say a syllable. Two share a tone, one does not —
// find it. Voices are mixed at random so only the tone gives the answer.
// No microphone.









const ODD_LEVELS = {
  same: { get name() { return tri('Aynı hece', 'Same syllable', '同一个音节'); }, get desc() { return tri('Üç balık aynı heceyi okur, yalnızca ton farklı olabilir.', 'All three fish say the same syllable; only the tone may differ.', '三条鱼读同一个音节，只是声调可能不一样。'); } },
  mixed: { get name() { return tri('Farklı heceler', 'Different syllables', '不同的音节'); }, get desc() { return tri('Üç balık farklı heceler okur; yalnızca tona göre dinle.', 'The three fish say different syllables; listen to the tone only.', '三条鱼读不同的音节，要只听声调。'); } },
};
const ROUNDS = 8;
const FISH_COLORS = ['#e2582f', '#0f8a8a', '#7a4fb0'];
// 2nd vs 3rd comes up twice as often: it is the pair learners mix up most
const PAIRS = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 3], [2, 4], [3, 4]];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

class OddGame {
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
    this.active = true;
    this.nextRound();
  }

  stop() { this.active = false; this.token++; }

  /** Hidden dev-tool hooks (album/kp-dev.js): pick the odd fish or skip a round. */
  devInfo() {
    if (!this.active || !this.level) return null;
    return { kind: 'odd', canCorrect: !this.answered, canSkip: true, canComplete: true };
  }

  devCorrect() {
    if (!this.active || this.answered || !this.items) return false;
    const idx = this.items.findIndex((x) => x.odd);
    if (idx < 0) return false;
    this.choose(idx);
    return true;
  }

  devSkip() {
    if (!this.active) return false;
    this.token++;
    this.nextRound();
    return true;
  }

  devComplete() {
    if (!this.active) return false;
    this.token++;
    this.renderEnd();
    return true;
  }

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

return { ODD_LEVELS, OddGame };
})();

const __m46 = (() => {
const { LISTEN_LEVELS } = __m43;
const { ODD_LEVELS } = __m45;
const { NINJA_LEVELS } = __m38;
const { SPECIES, RARITY, RARITY_ORDER, speciesSVG } = __m30;
const { has, count, ownedCount, totalCards, odds } = __m33;
const { cardHTML, openCard } = __m32;
const { Pond } = __m44;
const { toneGlyphSVG } = __m18;
const { fishSVG } = __m42;
const { TONES } = __m5;
const { T: tri } = __m6;
// 小游戏 list and 我的鱼缸 (the fish-card collection).












/** opt: { onFishing(), onListen(level), onOdd(level), onNinja(level), onTank() } */
function renderGames(root, opt) {
  root.innerHTML = `
    <div class="catalog-shell">
      <div class="catalog-head">
        <div><p class="home-kicker">${tri('Konuş · dinle · balık kartı topla', 'Speak · listen · collect fish cards', '说一说 · 听一听 · 收集鱼卡')}</p><h2 class="catalog-title">${tri('Oyunlar', 'Mini games', '小游戏')}</h2></div>
        <div class="catalog-meta"><button type="button" class="progress-pill tank-pill" data-act="tank">${fishSVG({ size: 20 })}${tri('Akvaryumum', 'My tank', '我的鱼缸')} ${ownedCount()} / ${SPECIES.length}</button></div>
      </div>
      <p class="odds-note">${tri(
        `Yakalanan her balık ve doğru her cevap bir balık kartı kazandırır. Kartlar beş nadirliktedir: ${RARITY_ORDER.map((r) => RARITY[r].name).join(', ')}; sonrakiler daha zor çıkar.`,
        `Every fish netted and every correct answer earns a fish card. Cards come in five rarities: ${RARITY_ORDER.map((r) => RARITY[r].name).join(', ')}; the later ones are rarer.`,
        `每钓到一条鱼、每答对一题，都能得到一张鱼卡。鱼卡分五种：${RARITY_ORDER.map((r) => RARITY[r].name).join('、')}，越往后越难得。`)}</p>
      <div class="game-cards">
        <article class="game-card" style="--tc:${TONES[3].color}">
          <h3>${tri('Ton balığı', 'Tone fishing', '声调钓鱼')}</h3>
          <p>${tri('Karakteri oku: ton doğruysa olta güçlenir ve balığı yakalarsın. Üst üste yakalamak nadir kart şansını artırır!', 'Read the character: with the right tone the rod fills with power and you catch the fish. Streaks raise the odds of rare cards!', '看字读音：声调说对了，鱼竿蓄满力，就能钓到鱼。连续钓到，更容易得到稀有鱼卡！')}</p>
          <span class="gc-art">${[1, 2, 3, 4].map((k) => toneGlyphSVG(k, { width: 48, height: 26, stroke: 4, staff: false })).join('')}</span>
          <div class="gc-levels"><button type="button" class="btn" data-act="fishing">${tri('Balık tutmaya başla', 'Start fishing', '开始钓鱼')}</button></div>
        </article>
        <article class="game-card" style="--tc:${TONES[1].color}">
          <h3>${tri('Sesi yakala', 'Listen & net', '听声捞鱼')}</h3>
          <p>${tri('Bir hece dinle, doğru tonu taşıyan balığı yakala. Turda on balık. “Dört ton” daha çok nadir kart verir; hepsi doğruysa ödül kartı var.', 'Hear a syllable and net the fish with the right tone. Ten fish per round. “Four tones” gives better rare odds, and a perfect run earns a bonus card.', '听一个音节，捞起声调对的那条鱼。一局十条。“四个声调”更容易出稀有卡，全对还有奖励卡。')}</p>
          <span class="gc-art">${[1, 4].map((k) => `<span class="gc-fish">${fishSVG({ size: 46, color: TONES[k].color })}</span>`).join('')}</span>
          <div class="gc-levels">${['easy', 'pair', 'all'].map((id) => `<button type="button" class="btn ${id === 'all' ? '' : 'ghost'}" data-listen="${id}">${LISTEN_LEVELS[id].name}</button>`).join('')}</div>
        </article>
        <article class="game-card" style="--tc:${TONES[4].color}">
          <h3>${tri('Ünsüz ve ünlü yakala', 'Net initials & finals', '声母韵母捞鱼')}</h3>
          <p>${tri('Bir ünsüz ya da ünlü dinle, doğru yazılışı taşıyan balığı yakala. Ünsüzler söyleniş yerine göre gruplu, ünlüler tekten birleşiğe; hem kulak hem ağız çalışır.', 'Hear an initial or final and net the fish with the right spelling. Initials are grouped by where they are made; finals run from single to compound. Trains ears and mouth.', '听一个声母或韵母，捞起写法对的那条鱼。声母按发音部位分组，韵母从单韵母到复韵母，练耳朵也练口型。')}</p>
          <span class="gc-art"><span class="gc-letters"><b style="color:${TONES[4].color}">b</b><b style="color:${TONES[1].color}">a</b><b style="color:${TONES[2].color}">zh</b><b style="color:${TONES[3].color}">ü</b></span></span>
          <div class="gc-levels">
            <button type="button" class="btn" data-listen="sm">${tri('Ünsüzler 21', 'Initials 21', '声母 21')}</button>
            <button type="button" class="btn ghost" data-listen="ym">${tri('Ünlüler 10', 'Finals 10', '韵母 10')}</button>
          </div>
        </article>
        <article class="game-card" style="--tc:${TONES[2].color}">
          <h3>${tri('Farkı bul', 'Spot the odd one', '找不同')}</h3>
          <p>${tri('Üç balık birer ses okur; birinin tonu farklıdır, onu bul. “Farklı heceler” daha çok nadir kart verir; hepsi doğruysa ödül kartı var.', 'Three fish each say a sound; one has a different tone — find it. “Different syllables” gives better rare odds, and a perfect run earns a bonus card.', '三条鱼各读一个音，有一条的声调不一样，把它找出来。“不同的音节”更容易出稀有卡，全对还有奖励卡。')}</p>
          <span class="gc-art">${['#e2582f', '#0f8a8a', '#7a4fb0'].map((c) => fishSVG({ size: 40, color: c })).join('')}</span>
          <div class="gc-levels">${Object.entries(ODD_LEVELS).map(([id, L]) => `<button type="button" class="btn ${id === 'same' ? '' : 'ghost'}" data-odd="${id}">${L.name}</button>`).join('')}</div>
        </article>
        <article class="game-card ninja-card" style="--tc:${TONES[3].color}">
          <h3>${tri('汉字忍者', 'Hanzi Ninja', '汉字忍者')}</h3>
          <p>${tri('Para keseleri sağdan sola uçar. Merkezde durunca hanziyi doğru vuruş sırasıyla çiz: kese yarılır, altınlar saçılır. Çok vuruş, çok puan! Üç canın var.', 'Money pouches fly in from the right. When one stops at the centre, draw its character in the right stroke order to split it open and scatter the coins. More strokes, more points! You have three lives.', '钱袋从右往左飞来。停在中间时，按正确笔顺写出上面的汉字，就能劈开钱袋、撒出金币。笔画越多，得分越高！你有三条命。')}</p>
          <span class="gc-art ninja-art">${pouchSVG(58)}<i class="ninja-blade" aria-hidden="true"></i></span>
          <div class="gc-levels">${Object.entries(NINJA_LEVELS).map(([id, L]) => `<button type="button" class="btn ${id === 'easy' ? '' : 'ghost'}" data-ninja="${id}">${L.name}</button>`).join('')}</div>
        </article>
      </div>
    </div>`;
  root.querySelector('[data-act=fishing]').onclick = () => opt.onFishing();
  root.querySelector('[data-act=tank]').onclick = () => opt.onTank();
  root.querySelectorAll('[data-listen]').forEach((b) => { b.onclick = () => opt.onListen(b.dataset.listen); });
  root.querySelectorAll('[data-odd]').forEach((b) => { b.onclick = () => opt.onOdd(b.dataset.odd); });
  root.querySelectorAll('[data-ninja]').forEach((b) => { b.onclick = () => opt.onNinja(b.dataset.ninja); });
  /* Word mini games (KP.games) live in their own section of this hub. */
  if (window.KP && KP.games && KP.games.mountHub) KP.games.mountHub(root);
}

/** Small money-pouch drawing used on the games hub card. */
function pouchSVG(size = 58) {
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <path d="M32 9c-4.4 0-8 3-8 6.6 0 2.6 1.6 4.6 4 5.7C17.8 25.5 11 34 11 43c0 6.2 9.4 10.5 21 10.5S53 49.2 53 43c0-9-6.8-17.5-17-21.7 2.4-1.1 4-3.1 4-5.7C40 12 36.4 9 32 9z" fill="#c23a2b" stroke="#8c2118" stroke-width="2"/>
    <path d="M22 20h20l-2 5H24z" fill="#efc65e"/>
    <circle cx="32" cy="41" r="9" fill="#f2c14e" stroke="#b8862a" stroke-width="2"/>
    <rect x="28" y="37" width="8" height="8" fill="#8c2118"/>
    <ellipse cx="23" cy="29" rx="4" ry="7" fill="rgba(255,255,255,0.18)" transform="rotate(-22 23 29)"/>
  </svg>`;
}

let tankPond = null;
function stopTank() { if (tankPond) { tankPond.stop(); tankPond.clear(); tankPond = null; } }

const TANK_MAX = 12; // fish swimming at once (the rarest first; 6 on phones)
let filter = 'all';

/** opt: { onGames(), onLessons() } */
function renderTank(root, opt) {
  stopTank();
  const n = ownedCount();
  const p = odds(1);
  const pct = (x) => (x * 100 >= 10 ? Math.round(x * 100) : (x * 100).toFixed(1));
  root.innerHTML = `
    <div class="catalog-shell">
      <div class="catalog-head">
        <div><p class="home-kicker">${tri('Balık tut, oyna, ders çalış; kart topla', 'Fish, play, study; collect cards', '钓鱼、做游戏、上课，收集鱼卡')}</p><h2 class="catalog-title">${tri('Akvaryumum', 'My tank', '我的鱼缸')}</h2></div>
        <div class="catalog-meta"><span class="progress-pill">${tri(`${n} / ${SPECIES.length} tür · ${totalCards()} kart`, `${n} / ${SPECIES.length} species · ${totalCards()} cards`, `${n} / ${SPECIES.length} 种 · 共 ${totalCards()} 张`)}</span></div>
      </div>
      <div class="tank"><div class="tank-water" data-el="water">${n ? '' : `<p class="tank-empty">${tri('Akvaryumda henüz balık yok. Bir ders çalış ya da bir oyun oyna!', 'No fish in the tank yet. Take a lesson or play a game!', '鱼缸里还没有鱼。去上一课，或者玩一个小游戏吧！')}</p>`}</div>
        <span class="tank-sand" aria-hidden="true"></span></div>
      <div class="coll-stats">
        <button type="button" class="rar-chip all ${filter === 'all' ? 'on' : ''}" data-f="all">${tri('Tümü', 'All', '全部')} <small>${n}/${SPECIES.length}</small></button>
        ${RARITY_ORDER.map((r) => {
          const all = SPECIES.filter((s) => s.rarity === r);
          return `<button type="button" class="rar-chip r-${r} ${filter === r ? 'on' : ''}" data-f="${r}"><i></i>${RARITY[r].name} <small>${all.filter((s) => has(s.id)).length}/${all.length}</small></button>`;
        }).join('')}
      </div>
      <p class="odds-note">${tri(
        `Oyunda çekme şansı: ${RARITY_ORDER.map((r) => `${RARITY[r].name} ${pct(p[r])}%`).join(' · ')}. Ders balıkları o dersi bitirince gelir. Büyük görmek için bir karta dokun.`,
        `In-game draw odds: ${RARITY_ORDER.map((r) => `${RARITY[r].name} ${pct(p[r])}%`).join(' · ')}. Lesson fish arrive when you finish that lesson. Tap a card to see it big.`,
        `游戏里抽到的机会：${RARITY_ORDER.map((r) => `${RARITY[r].name} ${pct(p[r])}%`).join(' · ')}。课堂的鱼要上完那一课才能得到。点一张卡片，可以看大图。`)}</p>
      <div class="card-grid" data-el="grid"></div>
      <div class="buttons center">
        <button type="button" class="btn" data-act="lessons">${tri('Pinyin sınıfına git', 'Go to the pinyin classroom', '去拼音课堂')}</button>
        <button type="button" class="btn ghost" data-act="games">${tri('Oyun oyna', 'Play a game', '去玩小游戏')}</button>
      </div>
    </div>`;
  const grid = root.querySelector('[data-el=grid]');
  const fillGrid = () => {
    const list = SPECIES.filter((s) => filter === 'all' || s.rarity === filter);
    const w = window.innerWidth < 560 ? 104 : 150;
    grid.innerHTML = list.map((s) => {
      const got = has(s.id);
      return `<button type="button" class="card-btn" data-card="${s.id}" ${got ? '' : 'disabled'} aria-label="${got ? s.name : tri('Henüz yakalanmadı', 'Not caught yet', '还没有捉到')}">${cardHTML(s.id, { w, mini: true, locked: !got, n: count(s.id) })}</button>`;
    }).join('');
    grid.querySelectorAll('[data-card]').forEach((b) => { b.onclick = () => openCard(b.dataset.card); });
  };
  fillGrid();
  root.querySelectorAll('[data-f]').forEach((b) => {
    b.onclick = () => {
      filter = b.dataset.f;
      root.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b));
      fillGrid();
    };
  });
  root.querySelector('[data-act=lessons]').onclick = () => opt.onLessons();
  root.querySelector('[data-act=games]').onclick = () => opt.onGames();
  if (!n) return;
  tankPond = new Pond(root.querySelector('[data-el=water]'));
  const small = window.innerWidth < 560;
  const mine = SPECIES.filter((s) => has(s.id)).sort((a, b) => RARITY[b.rarity].rank - RARITY[a.rarity].rank).slice(0, small ? 6 : TANK_MAX);
  mine.forEach((s, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'tank-fish';
    el.innerHTML = `<span class="pf-pic">${speciesSVG(s.id, { size: Math.round((RARITY[s.rarity].rank >= 4 ? 124 : 104) * (small ? 0.72 : 1)) })}</span><span class="tank-name">${s.name}</span>`;
    el.onclick = () => openCard(s.id);
    tankPond.add(el, { lane: mine.length === 1 ? 0.5 : (i % 4) / 3 * 0.9 + 0.05, speed: 12 + Math.random() * 20 });
  });
  tankPond.start();
}

return { renderGames, stopTank, renderTank };
})();

