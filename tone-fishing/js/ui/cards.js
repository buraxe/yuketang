// Fish cards: a trading-card view of each fish, framed by rarity
// (青铜 · 白银 · 黄金 · 翡翠 · 钻石). Cards tilt toward the pointer; gold, jade and
// diamond cards have a moving sheen, diamond cards a rainbow holo foil.
// Also: the big-card overlay and the small "获得卡片" toast.

import { SPECIES, RARITY, speciesById, speciesSVG } from './species.js';
import { TONES } from '../data/tones.js';
import { count } from '../collection.js';
import { lessonById, lessonTitle } from '../lesson/catalog.js';
import { T as tri } from '../data/i18n.js';

const TONE_OF = {};
for (const [k, chars] of Object.entries({ 1: 'āēīōūǖ', 2: 'áéíóúǘ', 3: 'ǎěǐǒǔǚ', 4: 'àèìòùǜ' })) for (const c of chars) TONE_OF[c] = Number(k);
const toneOf = (syl) => { for (const c of syl) if (TONE_OF[c]) return TONE_OF[c]; return 0; };

/** Pinyin with each syllable in its tone colour (neutral tone grey). */
export function tonePinyin(py) {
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
export function cardHTML(id, { w = 300, mini = false, locked = false, n = count(id) } = {}) {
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

export function openCard(id, { isNew = false } = {}) {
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

export function closeCard() { if (overlay) overlay.hidden = true; }

// ---------- "获得卡片" toast ----------
let toasts = null;
/** got: { id, isNew, n } from collection.award / draw */
export function cardToast(got, { label = tri('Kart kazandın', 'Card won', '获得卡片') } = {}) {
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
