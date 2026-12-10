/* 鱼课堂 — fish cards and toasts.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m33 = (() => {
const { SPECIES, RARITY, RARITY_ORDER } = __m30;
const { LESSON_FISH } = __m34;
// 我的鱼缸: the fish cards this browser has collected, and how many of each.
// Kept in localStorage (a per-viewer convenience); everything still works
// when storage is unavailable.
//
// Cards come from:
//   lessons       finishing a lesson gives its own fish (only obtainable there)
//   声调钓鱼      every fish caught draws a card; a combo raises the odds
//   听声捞鱼/找不同 every right answer draws a card; a perfect game draws a bonus card



const KEY = 'yu-cards';
const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* unavailable */ } };

const cards = Object.assign({}, read(KEY, {})); // id → { n, first }
// Fish earned with the earlier one-of-each version count as one card each
for (const id of Object.keys(read('yu-fish', {}))) if (!cards[id]) cards[id] = { n: 1, first: Date.now() };
write(KEY, cards);

const POOL = SPECIES.filter((s) => !s.lesson);

/** Fish for lessons finished before the collection existed. */
function syncLessons(done) {
  let changed = false;
  for (const [lesson, fish] of Object.entries(LESSON_FISH)) {
    if (done[lesson] && !cards[fish]) { cards[fish] = { n: 1, first: Date.now() }; changed = true; }
  }
  if (changed) write(KEY, cards);
}

/** Add one card of a fish. Returns { id, isNew, n }. */
function award(id) {
  if (!id) return null;
  const c = cards[id] || { n: 0, first: Date.now() };
  c.n += 1;
  cards[id] = c;
  write(KEY, cards);
  return { id, isNew: c.n === 1, n: c.n };
}

/** Chance of each rarity; `luck` (≥1) multiplies the three rarest. */
function odds(luck = 1, { bonus = false } = {}) {
  const w = {};
  for (const r of RARITY_ORDER) {
    w[r] = RARITY[r].weight * (RARITY[r].rank >= 3 ? luck : 1);
    if (bonus && RARITY[r].rank < 3) w[r] = 0; // bonus card: 黄金 or better
  }
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  for (const r of RARITY_ORDER) w[r] /= sum;
  return w;
}

/** Draw a random card from the game pool and add it. */
function draw(luck = 1, opts = {}) {
  const p = odds(luck, opts);
  let x = Math.random(), rar = RARITY_ORDER[0];
  for (const r of RARITY_ORDER) { if (x < p[r]) { rar = r; break; } x -= p[r]; }
  const pool = POOL.filter((s) => s.rarity === rar);
  const s = pool[Math.floor(Math.random() * pool.length)];
  return award(s.id);
}

const count = (id) => (cards[id] ? cards[id].n : 0);
const has = (id) => count(id) > 0;
const ownedCount = () => SPECIES.filter((s) => has(s.id)).length;
const totalCards = () => Object.values(cards).reduce((a, c) => a + c.n, 0);

return { syncLessons, award, odds, draw, count, has, ownedCount, totalCards };
})();

const __m32 = (() => {
const { SPECIES, RARITY, speciesById, speciesSVG } = __m30;
const { TONES } = __m5;
const { count } = __m33;
const { lessonById, lessonTitle } = __m34;
const { T: tri } = __m6;
// Fish cards: a trading-card view of each fish, framed by rarity
// (青铜 · 白银 · 黄金 · 翡翠 · 钻石). Cards tilt toward the pointer; gold, jade and
// diamond cards have a moving sheen, diamond cards a rainbow holo foil.
// Also: the big-card overlay and the small "获得卡片" toast.






const TONE_OF = {};
for (const [k, chars] of Object.entries({ 1: 'āēīōūǖ', 2: 'áéíóúǘ', 3: 'ǎěǐǒǔǚ', 4: 'àèìòùǜ' })) for (const c of chars) TONE_OF[c] = Number(k);
const toneOf = (syl) => { for (const c of syl) if (TONE_OF[c]) return TONE_OF[c]; return 0; };

/** Pinyin with each syllable in its tone colour (neutral tone grey). */
function tonePinyin(py) {
  return py.split(' ').map((s) => {
    const k = toneOf(s);
    return `<span style="color:${k ? TONES[k].color : '#8a949a'}">${s}</span>`;
  }).join('');
}

const gems = (rar) => '◆'.repeat(RARITY[rar].rank);
const pad = (n) => String(n).padStart(2, '0');

function sourceText(s) {
  if (s.lesson) { const L = lessonById(s.lesson); return tri(`“${L ? lessonTitle(L) : ''}” dersini bitirince`, `Earned by finishing “${L ? lessonTitle(L) : ''}”`, `完成「${L ? L.title : ''}」获得`); }
  return tri('Balık tutarak ve oyunlarda kazanılır', 'Earned by fishing and in the games', '钓鱼和小游戏中获得');
}

/**
 * One card. w: width in px (the whole card scales with it).
 * mini: thumbnail (name, art, count). locked: not caught yet (silhouette).
 */
function cardHTML(id, { w = 300, mini = false, locked = false, n = count(id) } = {}) {
  const s = speciesById(id), R = RARITY[s.rarity];
  const art = speciesSVG(id, { size: Math.round(w * (mini ? 0.78 : 0.74)) });
  const fx = '<span class="fc-holo"></span><span class="fc-spark"></span><span class="fc-sheen"></span><span class="fc-glare"></span>';
  if (mini) {
    return `<span class="fcard mini r-${s.rarity} ${locked ? 'locked' : ''} hab-${s.habitat}" style="--w:${w}" data-t=".6">
      <span class="fc-inner">
        <span class="fc-head"><b class="fc-name">${locked ? '？？？' : s.name}</b><span class="fc-gems">${gems(s.rarity)}</span></span>
        <span class="fc-art">${art}</span>
        <span class="fc-foot"><span>${pad(s.no)}</span>${locked ? '' : `<b class="fc-count">×${n}</b>`}</span>
      </span>${locked ? '' : fx}</span>`;
  }
  return `<div class="fcard r-${s.rarity} hab-${s.habitat}" style="--w:${w}" data-t="1">
    <div class="fc-inner">
      <div class="fc-head"><b class="fc-name">${s.name}</b><span class="fc-rar">${R.name}<i>${gems(s.rarity)}</i></span></div>
      <div class="fc-py">${tonePinyin(s.py)}</div>
      <div class="fc-art">${art}<span class="fc-no">${tri('No.', 'No.', '编号')} ${pad(s.no)} / ${SPECIES.length}</span></div>
      <div class="fc-stats">
        <span><small>${tri('Yaşam alanı', 'Habitat', '栖息地')}</small><b>${s.habitatName}</b></span>
        <span><small>${tri('Boy', 'Size', '体长')}</small><b>${s.size}</b></span>
        <span><small>${tri('Yakalanan', 'Caught', '已捕获')}</small><b>×${n}</b></span>
      </div>
      <p class="fc-fact">${s.fact}</p>
      <div class="fc-foot"><span>${sourceText(s)}</span><span>${tri('Yu Ketang', 'Yu Ketang', '鱼课堂')}</span></div>
    </div>${fx}</div>`;
}

// ---------- tilt toward the pointer ----------
let active = null;
function resetTilt(c) {
  c.classList.remove('tilting');
  c.style.removeProperty('--rx'); c.style.removeProperty('--ry');
  c.style.removeProperty('--mx'); c.style.removeProperty('--my');
}
function onMove(e) {
  const c = e.target.closest ? e.target.closest('.fcard:not(.locked)') : null;
  if (active && active !== c) { resetTilt(active); active = null; }
  if (!c) return;
  active = c;
  const r = c.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  const t = Number(c.dataset.t || 1);
  c.classList.add('tilting');
  c.style.setProperty('--rx', `${((0.5 - y) * 16 * t).toFixed(2)}deg`);
  c.style.setProperty('--ry', `${((x - 0.5) * 20 * t).toFixed(2)}deg`);
  c.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
  c.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
}
if (typeof document !== 'undefined') { // (tests import this module in Node)
  document.addEventListener('pointermove', onMove);
  document.documentElement.addEventListener('pointerleave', () => { if (active) { resetTilt(active); active = null; } });
}

// ---------- big card overlay ----------
let overlay = null;
function ensureOverlay() {
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.className = 'card-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `<div class="card-stage" data-el="stage"></div><p class="card-new" data-el="new" hidden></p><button type="button" class="btn" data-act="close">${tri('Kapat', 'Close', '关闭')}</button>`;
  overlay.addEventListener('click', (e) => { if (e.target === overlay || e.target.closest('[data-act=close]')) closeCard(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) closeCard(); });
  (document.getElementById('app') || document.body).appendChild(overlay);
  return overlay;
}

function openCard(id, { isNew = false } = {}) {
  const o = ensureOverlay();
  const w = Math.min(340, Math.floor(window.innerWidth - 48));
  o.querySelector('[data-el=stage]').innerHTML = cardHTML(id, { w });
  const nw = o.querySelector('[data-el=new]');
  nw.hidden = !isNew;
  nw.textContent = isNew ? tri(`Yeni kart! İlk kez ${speciesById(id).name} yakaladın`, `New card! First time catching ${speciesById(id).name}`, `新卡片！第一次捉到${speciesById(id).name}`) : '';
  o.hidden = false;
  o.classList.remove('show');
  void o.offsetWidth;
  o.classList.add('show');
}

function closeCard() { if (overlay) overlay.hidden = true; }

// ---------- "获得卡片" toast ----------
let toasts = null;
/** got: { id, isNew, n } from collection.award / draw */
function cardToast(got, { label = tri('Kart kazandın', 'Card won', '获得卡片') } = {}) {
  if (!got) return;
  if (!toasts) {
    toasts = document.createElement('div');
    toasts.className = 'card-toasts';
    (document.getElementById('app') || document.body).appendChild(toasts);
  }
  const s = speciesById(got.id), R = RARITY[s.rarity];
  const t = document.createElement('button');
  t.type = 'button';
  t.className = `card-toast r-${s.rarity}`;
  t.innerHTML = `${cardHTML(got.id, { w: 74, mini: true, n: got.n })}
    <span class="ct-text"><small>${label}${got.isNew ? `<em>${tri('Yeni!', 'New!', '新！')}</em>` : ''}</small><b>${s.name}</b><span class="ct-rar" style="color:${R.color}">${R.name} ${gems(s.rarity)}</span></span>`;
  t.onclick = () => { openCard(got.id, { isNew: got.isNew }); t.remove(); };
  toasts.prepend(t);
  while (toasts.children.length > 3) toasts.lastElementChild.remove();
  setTimeout(() => t.classList.add('out'), R.rank >= 4 ? 5200 : 3800);
  setTimeout(() => t.remove(), R.rank >= 4 ? 5800 : 4400);
}

return { tonePinyin, cardHTML, openCard, closeCard, cardToast };
})();

