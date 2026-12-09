// 拼音课堂 lesson list: lessons grouped by topic, each with a small preview
// and a 已完成 mark. Clicking a card opens that lesson.

import { GROUPS, LESSONS, LESSON_FISH, lessonTitle, stepLabel, groupName, groupDesc } from '../lesson/catalog.js';
import { getLang, pick, T as tri } from '../data/i18n.js';
import { FINALS } from '../lesson/finalsData.js';
import { TONES } from '../data/tones.js';
import { toneGlyphSVG } from './toneGlyph.js';
import { mouthSVG, glideHTML } from './mouth.js';
import { INITIALS, INITIAL_GROUPS } from '../lesson/initialsData.js';
import { speciesSVG, speciesById, RARITY } from './species.js';
import { IMAGES } from '../data/images.js';
import { fishRow, fishSVG } from './fishIcon.js';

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

export function renderCatalog(root, { done, onOpen, onHome }) {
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

export function lessonProgress(done) {
  return { done: LESSONS.filter((l) => done[l.id]).length, all: LESSONS.length };
}
