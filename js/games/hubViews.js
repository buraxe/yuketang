// 小游戏 list and 我的鱼缸 (the fish-card collection).

import { LISTEN_LEVELS } from './listenGame.js';
import { ODD_LEVELS } from './oddGame.js';
import { SPECIES, RARITY, RARITY_ORDER, speciesSVG } from '../ui/species.js';
import { has, count, ownedCount, totalCards, odds } from '../collection.js';
import { cardHTML, openCard } from '../ui/cards.js';
import { Pond } from '../ui/pond.js';
import { toneGlyphSVG } from '../ui/toneGlyph.js';
import { fishSVG } from '../ui/fishIcon.js';
import { TONES } from '../data/tones.js';

/** opt: { onFishing(), onListen(level), onOdd(level), onTank() } */
export function renderGames(root, opt) {
  root.innerHTML = `
    <div class="catalog-shell">
      <div class="catalog-head">
        <div><p class="home-kicker">说一说 · 听一听 · 收集鱼卡</p><h2 class="catalog-title">小游戏</h2></div>
        <div class="catalog-meta"><button type="button" class="progress-pill tank-pill" data-act="tank">${fishSVG({ size: 20 })}我的鱼缸 ${ownedCount()} / ${SPECIES.length}</button></div>
      </div>
      <p class="odds-note">每钓到一条鱼、每答对一题，都能得到一张鱼卡。鱼卡分五种：${RARITY_ORDER.map((r) => RARITY[r].name).join('、')}，越往后越难得。</p>
      <div class="game-cards">
        <article class="game-card" style="--tc:${TONES[3].color}">
          <span class="gc-tag mic">说 · 要用麦克风</span>
          <h3>声调钓鱼</h3>
          <p>看字读音：声调说对了，鱼竿蓄满力，就能钓到鱼。连续钓到，更容易得到稀有鱼卡！</p>
          <span class="gc-art">${[1, 2, 3, 4].map((k) => toneGlyphSVG(k, { width: 48, height: 26, stroke: 4, staff: false })).join('')}</span>
          <div class="gc-levels"><button type="button" class="btn" data-act="fishing">开始钓鱼</button></div>
        </article>
        <article class="game-card" style="--tc:${TONES[1].color}">
          <span class="gc-tag">听 · 不用麦克风</span>
          <h3>听声捞鱼</h3>
          <p>听一个音节，捞起声调对的那条鱼。一局十条。“四个声调”更容易出稀有卡，全对还有奖励卡。</p>
          <span class="gc-art">${[1, 4].map((k) => `<span class="gc-fish">${fishSVG({ size: 46, color: TONES[k].color })}</span>`).join('')}</span>
          <div class="gc-levels">${Object.entries(LISTEN_LEVELS).map(([id, L]) => `<button type="button" class="btn ${id === 'all' ? '' : 'ghost'}" data-listen="${id}">${L.name}</button>`).join('')}</div>
        </article>
        <article class="game-card" style="--tc:${TONES[2].color}">
          <span class="gc-tag">听 · 不用麦克风</span>
          <h3>找不同</h3>
          <p>三条鱼各读一个音，有一条的声调不一样，把它找出来。“不同的音节”更容易出稀有卡，全对还有奖励卡。</p>
          <span class="gc-art">${['#e2582f', '#0f8a8a', '#7a4fb0'].map((c) => fishSVG({ size: 40, color: c })).join('')}</span>
          <div class="gc-levels">${Object.entries(ODD_LEVELS).map(([id, L]) => `<button type="button" class="btn ${id === 'same' ? '' : 'ghost'}" data-odd="${id}">${L.name}</button>`).join('')}</div>
        </article>
      </div>
    </div>`;
  root.querySelector('[data-act=fishing]').onclick = () => opt.onFishing();
  root.querySelector('[data-act=tank]').onclick = () => opt.onTank();
  root.querySelectorAll('[data-listen]').forEach((b) => { b.onclick = () => opt.onListen(b.dataset.listen); });
  root.querySelectorAll('[data-odd]').forEach((b) => { b.onclick = () => opt.onOdd(b.dataset.odd); });
}

let tankPond = null;
export function stopTank() { if (tankPond) { tankPond.stop(); tankPond.clear(); tankPond = null; } }

const TANK_MAX = 12; // fish swimming at once (the rarest first; 6 on phones)
let filter = 'all';

/** opt: { onGames(), onLessons() } */
export function renderTank(root, opt) {
  stopTank();
  const n = ownedCount();
  const p = odds(1);
  const pct = (x) => (x * 100 >= 10 ? Math.round(x * 100) : (x * 100).toFixed(1));
  root.innerHTML = `
    <div class="catalog-shell">
      <div class="catalog-head">
        <div><p class="home-kicker">钓鱼、做游戏、上课，收集鱼卡</p><h2 class="catalog-title">我的鱼缸</h2></div>
        <div class="catalog-meta"><span class="progress-pill">${n} / ${SPECIES.length} 种 · 共 ${totalCards()} 张</span></div>
      </div>
      <div class="tank"><div class="tank-water" data-el="water">${n ? '' : '<p class="tank-empty">鱼缸里还没有鱼。去上一课，或者玩一个小游戏吧！</p>'}</div>
        <span class="tank-sand" aria-hidden="true"></span></div>
      <div class="coll-stats">
        <button type="button" class="rar-chip all ${filter === 'all' ? 'on' : ''}" data-f="all">全部 <small>${n}/${SPECIES.length}</small></button>
        ${RARITY_ORDER.map((r) => {
          const all = SPECIES.filter((s) => s.rarity === r);
          return `<button type="button" class="rar-chip r-${r} ${filter === r ? 'on' : ''}" data-f="${r}"><i></i>${RARITY[r].name} <small>${all.filter((s) => has(s.id)).length}/${all.length}</small></button>`;
        }).join('')}
      </div>
      <p class="odds-note">游戏里抽到的机会：${RARITY_ORDER.map((r) => `${RARITY[r].name} ${pct(p[r])}%`).join(' · ')}。课堂的鱼要上完那一课才能得到。点一张卡片，可以看大图。</p>
      <div class="card-grid" data-el="grid"></div>
      <div class="buttons center">
        <button type="button" class="btn" data-act="lessons">去拼音课堂</button>
        <button type="button" class="btn ghost" data-act="games">去玩小游戏</button>
      </div>
    </div>`;
  const grid = root.querySelector('[data-el=grid]');
  const fillGrid = () => {
    const list = SPECIES.filter((s) => filter === 'all' || s.rarity === filter);
    const w = window.innerWidth < 560 ? 104 : 150;
    grid.innerHTML = list.map((s) => {
      const got = has(s.id);
      return `<button type="button" class="card-btn" data-card="${s.id}" ${got ? '' : 'disabled'} aria-label="${got ? s.name : '还没有捉到'}">${cardHTML(s.id, { w, mini: true, locked: !got, n: count(s.id) })}</button>`;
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
