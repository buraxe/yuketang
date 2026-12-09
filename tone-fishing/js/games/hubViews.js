// 小游戏 list and 我的鱼缸 (the fish-card collection).

import { LISTEN_LEVELS } from './listenGame.js';
import { ODD_LEVELS } from './oddGame.js';
import { NINJA_LEVELS } from './hanziNinja.js';
import { SPECIES, RARITY, RARITY_ORDER, speciesSVG } from '../ui/species.js';
import { has, count, ownedCount, totalCards, odds } from '../collection.js';
import { cardHTML, openCard } from '../ui/cards.js';
import { Pond } from '../ui/pond.js';
import { toneGlyphSVG } from '../ui/toneGlyph.js';
import { fishSVG } from '../ui/fishIcon.js';
import { TONES } from '../data/tones.js';
import { T as tri } from '../data/i18n.js';

/** opt: { onFishing(), onListen(level), onOdd(level), onNinja(level), onTank() } */
export function renderGames(root, opt) {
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
          <span class="gc-tag mic">${tri('Konuş · mikrofon gerekir', 'Speak · microphone needed', '说 · 要用麦克风')}</span>
          <h3>${tri('Ton balığı', 'Tone fishing', '声调钓鱼')}</h3>
          <p>${tri('Karakteri oku: ton doğruysa olta güçlenir ve balığı yakalarsın. Üst üste yakalamak nadir kart şansını artırır!', 'Read the character: with the right tone the rod fills with power and you catch the fish. Streaks raise the odds of rare cards!', '看字读音：声调说对了，鱼竿蓄满力，就能钓到鱼。连续钓到，更容易得到稀有鱼卡！')}</p>
          <span class="gc-art">${[1, 2, 3, 4].map((k) => toneGlyphSVG(k, { width: 48, height: 26, stroke: 4, staff: false })).join('')}</span>
          <div class="gc-levels"><button type="button" class="btn" data-act="fishing">${tri('Balık tutmaya başla', 'Start fishing', '开始钓鱼')}</button></div>
        </article>
        <article class="game-card" style="--tc:${TONES[1].color}">
          <span class="gc-tag">${tri('Dinle · mikrofon gerekmez', 'Listen · no microphone', '听 · 不用麦克风')}</span>
          <h3>${tri('Sesi yakala', 'Listen & net', '听声捞鱼')}</h3>
          <p>${tri('Bir hece dinle, doğru tonu taşıyan balığı yakala. Turda on balık. “Dört ton” daha çok nadir kart verir; hepsi doğruysa ödül kartı var.', 'Hear a syllable and net the fish with the right tone. Ten fish per round. “Four tones” gives better rare odds, and a perfect run earns a bonus card.', '听一个音节，捞起声调对的那条鱼。一局十条。“四个声调”更容易出稀有卡，全对还有奖励卡。')}</p>
          <span class="gc-art">${[1, 4].map((k) => `<span class="gc-fish">${fishSVG({ size: 46, color: TONES[k].color })}</span>`).join('')}</span>
          <div class="gc-levels">${['easy', 'pair', 'all'].map((id) => `<button type="button" class="btn ${id === 'all' ? '' : 'ghost'}" data-listen="${id}">${LISTEN_LEVELS[id].name}</button>`).join('')}</div>
        </article>
        <article class="game-card" style="--tc:${TONES[4].color}">
          <span class="gc-tag">${tri('Dinle · mikrofon gerekmez', 'Listen · no microphone', '听 · 不用麦克风')}</span>
          <h3>${tri('Ünsüz ve ünlü yakala', 'Net initials & finals', '声母韵母捞鱼')}</h3>
          <p>${tri('Bir ünsüz ya da ünlü dinle, doğru yazılışı taşıyan balığı yakala. Ünsüzler söyleniş yerine göre gruplu, ünlüler tekten birleşiğe; hem kulak hem ağız çalışır.', 'Hear an initial or final and net the fish with the right spelling. Initials are grouped by where they are made; finals run from single to compound. Trains ears and mouth.', '听一个声母或韵母，捞起写法对的那条鱼。声母按发音部位分组，韵母从单韵母到复韵母，练耳朵也练口型。')}</p>
          <span class="gc-art"><span class="gc-letters"><b style="color:${TONES[4].color}">b</b><b style="color:${TONES[1].color}">a</b><b style="color:${TONES[2].color}">zh</b><b style="color:${TONES[3].color}">ü</b></span></span>
          <div class="gc-levels">
            <button type="button" class="btn" data-listen="sm">${tri('Ünsüzler 21', 'Initials 21', '声母 21')}</button>
            <button type="button" class="btn ghost" data-listen="ym">${tri('Ünlüler 10', 'Finals 10', '韵母 10')}</button>
          </div>
        </article>
        <article class="game-card" style="--tc:${TONES[2].color}">
          <span class="gc-tag">${tri('Dinle · mikrofon gerekmez', 'Listen · no microphone', '听 · 不用麦克风')}</span>
          <h3>${tri('Farkı bul', 'Spot the odd one', '找不同')}</h3>
          <p>${tri('Üç balık birer ses okur; birinin tonu farklıdır, onu bul. “Farklı heceler” daha çok nadir kart verir; hepsi doğruysa ödül kartı var.', 'Three fish each say a sound; one has a different tone — find it. “Different syllables” gives better rare odds, and a perfect run earns a bonus card.', '三条鱼各读一个音，有一条的声调不一样，把它找出来。“不同的音节”更容易出稀有卡，全对还有奖励卡。')}</p>
          <span class="gc-art">${['#e2582f', '#0f8a8a', '#7a4fb0'].map((c) => fishSVG({ size: 40, color: c })).join('')}</span>
          <div class="gc-levels">${Object.entries(ODD_LEVELS).map(([id, L]) => `<button type="button" class="btn ${id === 'same' ? '' : 'ghost'}" data-odd="${id}">${L.name}</button>`).join('')}</div>
        </article>
        <article class="game-card ninja-card" style="--tc:${TONES[3].color}">
          <span class="gc-tag">${tri('Çiz · mikrofon gerekmez', 'Draw · no microphone', '写 · 不用麦克风')}</span>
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
