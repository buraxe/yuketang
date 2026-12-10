/* 鱼课堂 — DOM bindings, tone glyphs, hints, attempt log.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m18 = (() => {
const { TONES, sampleShape } = __m5;
// Small SVG drawing of a tone contour on the five-level Chao staff.


/** Large teaching staff: five Chao levels numbered 1-5, the tone path, start/end dots. */
function toneStaffSVG(tone, { width = 440, height = 150 } = {}) {
  const t = TONES[tone];
  const left = 34, right = 14, top = 14, bottom = 14;
  const pts = Array.from(sampleShape(t.shape, 48));
  const X = (u) => left + u * (width - left - right);
  const Y = (lvl) => top + ((5 - lvl) / 4) * (height - top - bottom);
  let g = '';
  for (let k = 1; k <= 5; k++) {
    g += `<line x1="${left}" x2="${width - right}" y1="${Y(k)}" y2="${Y(k)}" stroke="currentColor" stroke-opacity="${k === 3 ? 0.18 : 0.1}" stroke-width="1"/>`;
    g += `<text x="${left - 12}" y="${Y(k)}" font-size="12" font-weight="700" fill="currentColor" fill-opacity="0.45" text-anchor="middle" dominant-baseline="central">${k}</text>`;
  }
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i / (pts.length - 1)).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  const s = pts[0], e = pts[pts.length - 1];
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" style="display:block;max-width:${width}px;margin:0 auto" aria-hidden="true">${g}
    <path class="staff-path" d="${d}" fill="none" stroke="${t.color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
    <circle cx="${X(0)}" cy="${Y(s)}" r="7" fill="#fff" stroke="${t.color}" stroke-width="4"/>
    <circle cx="${X(1)}" cy="${Y(e)}" r="7" fill="${t.color}"/></svg>`;
}

function toneGlyphSVG(tone, { width = 96, height = 56, staff = true, stroke = 5 } = {}) {
  const t = TONES[tone];
  const pad = stroke + 2;
  const pts = Array.from(sampleShape(t.shape, 32));
  const X = (i) => pad + (i / (pts.length - 1)) * (width - 2 * pad);
  const Y = (lvl) => pad + ((5 - lvl) / 4) * (height - 2 * pad);
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  let lines = '';
  if (staff) {
    for (let k = 1; k <= 5; k++) {
      lines += `<line x1="${pad}" x2="${width - pad}" y1="${Y(k)}" y2="${Y(k)}" stroke="currentColor" stroke-opacity="0.13" stroke-width="1"/>`;
    }
  }
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">${lines}<path d="${d}" fill="none" stroke="${t.color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

return { toneStaffSVG, toneGlyphSVG };
})();

const __m17 = (() => {
const { S } = __m10;
const { TONES } = __m5;
const { LEVELS } = __m15;
const { toneGlyphSVG } = __m18;
// DOM bindings. All text shown here comes from data/strings.js or vocabulary.





const $ = (id) => document.getElementById(id);

class UI {
  constructor() {
    this.el = {};
    for (const id of [
      'hanzi', 'pinyin', 'toneName', 'toneAlias', 'toneGlyph', 'matchVal', 'fbMain', 'fbDetail',
      'chances', 'score', 'combo', 'pbFill', 'pbVal', 'powerbar', 'banner', 'levelChip', 'demoBadge',
      'micMeter', 'listenBtn', 'skipBtn', 'retryBtn', 'nextBtn', 'demoRightBtn', 'demoWrongBtn',
      'titleOverlay', 'micOverlay', 'settingsOverlay', 'micMsg', 'micRetryBtn', 'micDemoBtn',
      'toneLegend', 'levels', 'startBtn', 'settingsBtn', 'settingsDone', 'settingsBack', 'segStrict', 'segSens', 'segLang', 'segTheme',
    ]) this.el[id] = $(id);
    this.meterBars = Array.from(this.el.micMeter.querySelectorAll('i'));
    this.demo = false;
    this.renderLegend();
  }

  renderLegend() {
    const examples = { 1: 'mā', 2: 'má', 3: 'mǎ', 4: 'mà' };
    this.el.toneLegend.innerHTML = [1, 2, 3, 4]
      .map((k) => `<div class="tone-chip">${toneGlyphSVG(k, { width: 72, height: 40, stroke: 4 })}<b>${TONES[k].name}</b><span style="color:${TONES[k].color}">${examples[k]}</span></div>`)
      .join('');
  }

  renderLevels(selected, onPick) {
    this.el.levels.innerHTML = LEVELS.map((l) => `
      <button type="button" class="level${l.id === selected ? ' active' : ''}" data-level="${l.id}" ${l.playable ? '' : 'disabled'}>
        <b>${l.name}</b><small>${l.playable ? l.desc : `${l.desc} · ${S.locked}`}</small>
      </button>`).join('');
    this.el.levels.querySelectorAll('.level:not([disabled])').forEach((b) => {
      b.onclick = () => onPick(Number(b.dataset.level));
    });
  }

  setLevel(level) { this.el.levelChip.textContent = LEVELS.find((l) => l.id === level).name; }

  setItem(item, tone) {
    const t = TONES[tone];
    document.documentElement.style.setProperty('--t-color', t.color);
    this.el.hanzi.textContent = item.hanzi;
    this.el.hanzi.classList.remove('swap');
    void this.el.hanzi.offsetWidth;
    this.el.hanzi.classList.add('swap');
    this.el.pinyin.textContent = item.syllables.map((s) => s.pinyin).join(' ');
    this.el.toneName.textContent = t.name;
    this.el.toneAlias.textContent = `${t.alias} · ${t.chao}`;
    this.el.toneGlyph.innerHTML = toneGlyphSVG(tone);
    this.setMatch(null);
  }

  setScore(score, combo, bump) {
    this.el.score.textContent = score;
    this.el.combo.textContent = combo;
    if (bump) for (const e of [this.el.score, this.el.combo]) {
      e.classList.remove('bump');
      void e.offsetWidth;
      e.classList.add('bump');
    }
  }

  setFeedback(main, detail = '', cls = '') {
    this.el.fbMain.textContent = main;
    this.el.fbMain.className = `fb-main ${cls}`;
    this.el.fbDetail.innerHTML = detail;
  }

  setMatch(v) { this.el.matchVal.textContent = v == null ? '—' : String(v); }

  setPower(p, full = false) {
    const pct = Math.round(Math.max(0, Math.min(1, p)) * 100);
    this.el.pbFill.style.width = `${pct}%`;
    this.el.pbVal.textContent = `${pct}%`;
    this.el.powerbar.classList.toggle('full', full);
  }

  shakePower() {
    const pb = this.el.powerbar;
    pb.classList.remove('shake');
    void pb.offsetWidth;
    pb.classList.add('shake');
  }

  setChances(used, total) {
    this.el.chances.innerHTML = Array.from({ length: total }, (_, i) => `<span class="${i < used ? 'used' : ''}"></span>`).join('');
  }

  banner(text, cls = '', ms = 1200) {
    const b = this.el.banner;
    clearTimeout(this.bannerTimer);
    b.textContent = text;
    b.className = `banner ${cls}`;
    b.hidden = false;
    if (ms) this.bannerTimer = setTimeout(() => { b.hidden = true; }, ms);
  }

  hideBanner() { clearTimeout(this.bannerTimer); this.el.banner.hidden = true; }

  /** mode: 'listening' | 'busy' | 'success' | 'fail' */
  setMode(mode) {
    const e = this.el;
    const listening = mode === 'listening';
    e.listenBtn.hidden = !listening;
    e.skipBtn.hidden = !listening;
    e.demoRightBtn.hidden = !(listening && this.demo);
    e.demoWrongBtn.hidden = !(listening && this.demo);
    e.retryBtn.hidden = mode !== 'fail';
    e.nextBtn.hidden = !(mode === 'fail' || mode === 'success');
  }

  setDemo(on) {
    this.demo = on;
    this.el.demoBadge.hidden = !on;
  }

  meter(level, voiced) {
    const n = Math.round(Math.min(1, level) * this.meterBars.length);
    this.meterBars.forEach((b, i) => {
      b.classList.toggle('on', i < n);
      b.classList.toggle('voiced', voiced && i < n);
    });
  }

  showOverlay(name, on) { this.el[name].hidden = !on; }

  micState(state) {
    const e = this.el;
    e.micMsg.textContent = state === 'asking' ? S.micAsk : state === 'insecure' ? S.micInsecure : S.micDenied;
    e.micRetryBtn.hidden = state === 'asking';
    e.micDemoBtn.hidden = state === 'asking';
  }

  bindSeg(el, value, onChange) {
    const btns = el.querySelectorAll('button');
    const paint = (v) => btns.forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    paint(value);
    btns.forEach((b) => { b.onclick = () => { paint(b.dataset.v); onChange(b.dataset.v); }; });
  }
}

function toneLine(targetTone, heardTone) {
  const t = TONES[targetTone], h = heardTone ? TONES[heardTone] : null;
  let s = `${S.targetIs('')}<span class="t" style="color:${t.color}">${t.name}</span>`;
  if (h) s += `　${S.yoursIs('')}<span class="t" style="color:${h.color}">${h.name}</span>`;
  return s;
}

return { UI, toneLine };
})();

const __m19 = (() => {
const { TONES } = __m5;
const { T } = __m6;
// Pronunciation hints: turn what the classifier measured (pitch-contour
// features in semitones) into one concrete sentence about what to change.



const TONE_TIPS = {
  get 1() { return T('Birinci ton: biraz yüksek başla, hiç değiştirmeden uzun bir nota gibi tut.', 'First tone: start a little high and hold it flat, like a long sung note.', '第一声：用稍高的声音开始，保持不动，像唱一个长音。'); },
  get 2() { return T('İkinci ton: ortadan başlayıp yukarı çık; şaşkınca “ha?” der gibi.', 'Second tone: start in the middle and rise, like an surprised “huh?”', '第二声：从中间开始往上扬，像惊讶地问“啊？”'); },
  get 3() { return T('Üçüncü ton: önce en alta in, kısa bir dur, sonra yüksel.', 'Third tone: sink to the bottom first, pause, then rise.', '第三声：先沉到最低，停一下，再升上来。'); },
  get 4() { return T('Dördüncü ton: en yüksekten kesin bir inişle düş, “hayır!” der gibi.', 'Fourth tone: drop firmly from the top, like saying “no!”', '第四声：从最高处干脆地降下来，像说“不！”'); },
};

/**
 * @param verdict  result of analyzeUtterance (status, result, contour)
 * @param target   target tone 1-4
 * @returns { problem, fix } short sentences in the current language
 */
function pronunciationHint(verdict, target) {
  if (!verdict.contour || !verdict.result) {
    return {
      problem: T('Duyamadım.', 'I could not hear that.', '没有听清楚。'),
      fix: T('Biraz daha yüksek sesle, mikrofona yakın ve heceyi yarım saniye kadar uzatarak oku.', 'Speak a little louder, closer to the microphone, and stretch the syllable to about half a second.', '声音大一点，靠近麦克风，把这个字拉长到半秒左右。'),
    };
  }
  const f = verdict.result.features;
  const heard = verdict.result.top;

  if (verdict.status === 'unclear') {
    return {
      problem: T('Ton yeterince net değil, karar veremedim.', 'The tone is not clear enough to judge.', '声调不够清楚，无法判断。'),
      fix: f.range < 1.5 && target !== 1
        ? T('Sesin perde değişimini biraz daha belirgin yap.', 'Make the pitch movement a little more obvious.', '让声音的高低变化更明显一些。')
        : TONE_TIPS[target],
    };
  }

  switch (target) {
    case 1:
      if (f.net < -2) return { problem: T('Sesin düştü.', 'Your voice dropped.', '声音往下掉了。'), fix: T('Birinci ton yüksekte kalmalı; sonunda düşürme.', 'The first tone stays high; do not let it fall at the end.', '第一声要一直停在高处，结尾不要降下来。') };
      if (f.net > 2) return { problem: T('Sesin yükseldi.', 'Your voice rose.', '声音往上扬了。'), fix: T('Birinci ton ne çıkar ne iner: yüksek başla ve öyle kal.', 'The first tone neither rises nor falls: start high and stay there.', '第一声不升也不降，开头就用高音，然后保持。') };
      if (heard === 3) return { problem: T('Ses önce indi sonra çıktı.', 'The voice dipped and then rose.', '声音先降后升了。'), fix: T('Aynı yükseklikte kal, aşağı bastırma.', 'Stay at one height; do not press down.', '保持在同一个高度，不要往下压。') };
      return { problem: T('Perde dalgalandı.', 'The pitch wandered.', '音高有起伏。'), fix: T('Şarkı gibi uzun bir nota: aynı yükseklikte yarım saniye tut.', 'Like a long sung note: hold one height for half a second.', '像唱歌拉长音一样：保持同一个高度，拉长半秒。') };

    case 2:
      if (f.net < -2) return { problem: T('Sesin düştü; yön tam tersi.', 'Your voice fell; the direction is reversed.', '声音往下降了，方向正好相反。'), fix: T('İkinci ton yükselir: ortadan başla, sonunu yükselt.', 'The second tone rises: start in the middle and lift the end.', '第二声是往上升的：从中间开始，结尾提高。') };
      if (heard === 3 || f.fallDepth > 1.8) return { problem: T('Başta aşağı bastırdın.', 'You pressed down at the start.', '开头先往下压了。'), fix: T('Önce indirme; ortadan doğrudan yukarı çık.', 'Do not dip first; go straight up from the middle.', '不要先降，从中间直接往上走。') };
      if (heard === 1 || f.range < 3) return { problem: T('Yükselme yeterli değil, düz duyuluyor.', 'The rise is too small; it sounds flat.', '上升得不够，听起来比较平。'), fix: T('Başlangıcı biraz alçalt, sonu belirgin yükselt; “ha?” der gibi.', 'Lower the start a little and lift the end clearly, like “huh?”', '开头放低一点，结尾明显提高，像问“啊？”') };
      return { problem: T('Yükselen şekil yeterince net değil.', 'The rising shape is not clear enough.', '上升的形状不够清楚。'), fix: TONE_TIPS[2] };

    case 3:
      if (heard === 2 || (f.fallDepth < 1.2 && f.net > 1)) return { problem: T('Başta aşağı inmedi.', 'It did not sink at the start.', '开头没有往下沉。'), fix: T('Önce sesi en alta bastır, orada kısa bir dur, sonra yüksel.', 'Press the voice to the bottom first, pause there, then rise.', '先把声音压到最低，在低处停一下，再升起来。') };
      if (heard === 4 || (f.lowFrac < 0.2 && f.riseAfter < 0.8)) return { problem: T('Hep indi, geri çıkmadı.', 'It kept falling and did not come back up.', '一直往下降，没有升回来。'), fix: T('En alta indikten sonra dur ve yukarı çık; heceyi uzat.', 'After sinking to the bottom, pause and rise; stretch the syllable.', '降到最低以后要停一下，再往上扬，整个字读长一点。') };
      if (heard === 1 || f.range < 2.5) return { problem: T('Perde değişimi çok küçük.', 'The pitch change is too small.', '高低变化太小。'), fix: T('Üçüncü ton en alçak tondur: güçlüce aşağı in, sonra yüksel.', 'The third tone is the lowest: sink hard, then lift.', '第三声是最低的声调：用力往下沉，再抬起来。') };
      return { problem: T('İnip yükselen şekil yeterince belirgin değil.', 'The dip-then-rise shape is not clear enough.', '先降后升的形状不够明显。'), fix: TONE_TIPS[3] };

    case 4:
      if (heard === 3 && f.riseAfter > 1.5) return { problem: T('İndikten sonra yeniden yükseldi.', 'It rose again after falling.', '降下去以后又升上来了。'), fix: T('Dördüncü ton yalnızca iner: yüksekten tek nefeste en alta in ve bitir.', 'The fourth tone only falls: from the top, drop to the bottom in one breath and stop.', '第四声只降不升：从高处一口气降到底就结束。') };
      if (f.net > 2) return { problem: T('Sesin yukarı çıktı.', 'Your voice went up.', '声音往上走了。'), fix: T('Dördüncü ton aşağı iner: yüksekten başla, hızla düş.', 'The fourth tone falls: start high and drop quickly.', '第四声是往下降的：从高处开始，快速落下。') };
      if (heard === 1 || f.range < 3 || f.net > -3) return { problem: T('İniş yeterli değil, düz duyuluyor.', 'The fall is too small; it sounds flat.', '下降得不够，听起来比较平。'), fix: T('Başlangıç yüksek olsun, sonra tek nefeste en alta in; kızgınca “hayır!” der gibi.', 'Start high, then drop all the way in one breath, like an angry “no!”', '开头要高，然后一口气降到最低，像生气地说“不！”') };
      if (heard === 3 || f.lowFrac > 0.4) return { problem: T('Çok yavaş indi, altta fazla durdu.', 'It fell too slowly and stayed low too long.', '降得太慢，在低处停太久。'), fix: T('Kısa ve güçlü bir iniş yap; en alta inince bitir.', 'Make a short, strong fall; stop when you reach the bottom.', '短促有力地降下来，降到底就结束。') };
      return { problem: T('İnen şekil yeterince net değil.', 'The falling shape is not clear enough.', '下降的形状不够清楚。'), fix: TONE_TIPS[4] };
  }
  return { problem: '', fix: TONE_TIPS[target] };
}

function heardToneName(verdict) {
  const r = verdict.result;
  return r && r.tone !== 'unknown' ? TONES[r.tone].name : null;
}

return { pronunciationHint, heardToneName };
})();

const __m20 = (() => {

// Keeps a short history of what the detector heard (pitch numbers only, never
// audio) so a teacher can see why an attempt failed and copy the data to report it.

const MAX = 12;
const items = [];

function recordAttempt({ where, target, frames, verdict }) {
  const voiced = frames.filter((f) => f.voiced);
  const hz = voiced.map((f) => f.f0);
  const peak = frames.reduce((m, f) => Math.max(m, f.rms), 0);
  items.push({
    time: new Date().toISOString(),
    where,
    target,
    status: verdict.status,
    heard: verdict.result ? verdict.result.tone : null,
    top: verdict.result ? verdict.result.top : null,
    confidence: verdict.result ? +verdict.result.confidence.toFixed(2) : null,
    score: verdict.score ?? null,
    probs: verdict.result ? Object.fromEntries(Object.entries(verdict.result.probs).map(([k, v]) => [k, +v.toFixed(2)])) : null,
    features: verdict.result ? Object.fromEntries(Object.entries(verdict.result.features).map(([k, v]) => [k, +v.toFixed(2)])) : null,
    voicedFrames: voiced.length,
    totalFrames: frames.length,
    peakLevel: +peak.toFixed(4),
    hzMin: hz.length ? Math.round(Math.min(...hz)) : null,
    hzMax: hz.length ? Math.round(Math.max(...hz)) : null,
    track: frames.map((f) => [+f.t.toFixed(3), f.voiced ? Math.round(f.f0) : 0, +f.rms.toFixed(4), +f.clarity.toFixed(2)]),
  });
  while (items.length > MAX) items.shift();
}

function lastAttempt() { return items[items.length - 1] || null; }

function diagnosticsJSON(extra = {}) {
  return JSON.stringify({ app: 'tone-fishing', version: 2, ...extra, attempts: items }, null, 0);
}

return { recordAttempt, lastAttempt, diagnosticsJSON };
})();

