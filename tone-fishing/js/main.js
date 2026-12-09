// Entry point: wires audio, analysis, screens (首页 → 拼音课堂 / 声调钓鱼), lessons, game and the main loop.

import { CONFIG } from './config.js';
import { AudioEngine } from './audio/microphone.js';
import { PitchTracker } from './audio/pitchDetector.js';
import { speakTone, toneDuration } from './audio/toneSynth.js';
import { playWhoosh, playSplash, playSuccess, playTrash } from './audio/sfx.js';
import { FishingScene } from './game/fishing.js';
import { Game } from './game/gameState.js';
import { PitchGraph } from './ui/pitchGraph.js';
import { UI } from './ui/ui.js';
import { Lesson } from './lesson/lesson.js';
import { lessonById, needsMic } from './lesson/catalog.js';
import { HanziNinja } from './games/hanziNinja.js';
import { S } from './data/strings.js';
import { T as tri, getLang, setLang, getTheme, setTheme, initTheme, onLang } from './data/i18n.js';
import { renderCatalog, lessonProgress } from './ui/catalogView.js';
import { toneGlyphSVG } from './ui/toneGlyph.js';
import { fishSVG, fishRow } from './ui/fishIcon.js';
import { clipsForWord } from './audio/clips.js';
import { lastAttempt, diagnosticsJSON } from './diagnostics.js';
import { TONES } from './data/tones.js';
import { playClip, clipsForTone } from './audio/clips.js';
import { ListenGame } from './games/listenGame.js';
import { OddGame } from './games/oddGame.js';
import { renderGames, renderTank, stopTank } from './games/hubViews.js';
import { syncLessons, award, draw, ownedCount, totalCards } from './collection.js';
import { SPECIES, speciesSVG } from './ui/species.js';
import { cardToast } from './ui/cards.js';
import { LESSON_FISH } from './lesson/catalog.js';

const ui = new UI();
initTheme();
const engine = new AudioEngine();
const scene = new FishingScene(document.getElementById('scene'));
const graph = new PitchGraph(document.getElementById('pitchGraph'), { stepSt: CONFIG.tone.chaoToSemitone });
const $ = (id) => document.getElementById(id);

const withCtx = (fn) => () => { if (engine.ctx) fn(engine.ctx); };
let micOn = false;          // the learner's on/off switch (off until they press it)
let listenUntil = 0;        // demo voice: analyse even with the switch off
// The microphone is a classroom loan, not a permanent hot line: it closes by
// itself after a quiet spell (or a hard cap) and always releases on screen exit.
const MIC_IDLE_MS = 15000;
const MIC_MAX_MS = 45000;
let micWatch = null, micOnAt = 0, lastVoiceAt = 0;
const game = new Game({
  ui, scene, graph,
  isMicOn: () => micOn,
  // Every fish caught is a card; a combo (连胜) raises the odds of the rare ones
  onCatch: (combo) => cardToast(draw(1 + 0.25 * Math.min(Math.max(combo - 1, 0), 6))),
  sounds: { whoosh: withCtx(playWhoosh), splash: withCtx(playSplash), success: withCtx(playSuccess), trash: withCtx(playTrash) },
});

let tracker = null;
let mode = 'home'; // 'home' | 'catalog' | 'lesson' | 'title' | 'game' | 'games' | 'mini' | 'tank'
let demoMode = false;
let selectedLevel = 1;

// ---------- per-browser settings (convenience only; the game works without storage) ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};
const prefs = Object.assign({ strictness: 'standard', sensitivity: 'medium' }, store.get('tone-fishing-prefs', {}));
const savePrefs = () => store.set('tone-fishing-prefs', prefs);
const lessonsDone = Object.assign({}, store.get('pinyin-lessons-done', {}));
if (store.get('tone-fishing-lesson-done', false)) lessonsDone.tones = true; // earlier version
syncLessons(lessonsDone); // fish for lessons finished before the fish tank existed
game.strictness = prefs.strictness;

ui.bindSeg(ui.el.segStrict, prefs.strictness, (v) => { prefs.strictness = v; game.strictness = v; savePrefs(); });
ui.bindSeg(ui.el.segSens, prefs.sensitivity, (v) => {
  prefs.sensitivity = v;
  if (tracker) tracker.setSensitivity(CONFIG.sensitivity[v]);
  savePrefs();
});

// ---------- language + theme (shared with the yu-ketang app) ----------
function paintSettingsSegs() {
  ui.bindSeg($('segLang'), getLang(), (v) => setLang(v));
  ui.bindSeg($('segTheme'), getTheme(), (v) => setTheme(v));
}
paintSettingsSegs();
// Language can change from this app's settings or from the yu-ketang settings
// panel (via `yu-lang`): repaint the visible screen, not just the segments.
onLang(() => { paintSettingsSegs(); refreshLang(); });

// ---------- demo voice (no microphone) ----------
// Plays a native recording into the analyser (and the speakers), so the demo
// exercises the same detector a student's voice does. Falls back to the
// synthetic voice if the clip cannot be decoded.
function demoSpeak(target, correct) {
  const ctx = engine.ensureContext();
  let tone = target;
  if (!correct) {
    const others = [1, 2, 3, 4].filter((k) => k !== target);
    tone = others[Math.floor(Math.random() * others.length)];
  }
  const clips = clipsForTone(tone, { okOnly: true });
  const clip = clips[Math.floor(Math.random() * clips.length)];
  listenUntil = engine.now + 3; // the demo voice is heard even with the switch off
  return playClip(ctx, clip, { analysisNode: engine.input })
    .then(({ duration, ended }) => { listenUntil = engine.now + duration + 0.6; return ended; })
    .catch(() => {
      const voices = [110, 145, 190, 235];
      speakTone(ctx, tone, { baseHz: voices[Math.floor(Math.random() * voices.length)], analysisNode: engine.input });
      return new Promise((r) => setTimeout(r, toneDuration(tone) * 1000 + 100));
    });
}

// ---------- lesson ----------
const lesson = new Lesson($('lessonView'), engine, {
  getStrictness: () => prefs.strictness,
  isDemo: () => demoMode,
  isMicOn: () => micOn,
  demoSpeak,
  onStartGame: () => openGame(),
  onBackToList: () => openCatalog(),
  onOpenLesson: (id) => openLesson(id),
  onOpenTank: () => openTank(),
  onComplete: (id) => {
    lessonsDone[id] = true;
    store.set('pinyin-lessons-done', lessonsDone);
    return award(LESSON_FISH[id]); // { id, isNew, n }
  },
});

// ---------- screens ----------
const VIEWS = { home: 'homeView', catalog: 'catalogView', lesson: 'lessonView', game: 'stageView', games: 'gamesView', mini: 'miniView', tank: 'tankView' };
const CHIP = {
  get catalog() { return S.lessonsTitle; },
  get lesson() { return S.lessonsTitle; },
  get games() { return S.gameTitle; },
  get mini() { return S.gameTitle; },
  get tank() { return S.myTank; },
};

/** Fill every `data-i18n` element with the current language string. */
function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = S[el.dataset.i18n];
    if (typeof v === 'string') el.textContent = v;
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const v = S[el.dataset.i18nAria];
    if (typeof v === 'string') el.setAttribute('aria-label', v);
  });
  document.title = S.title;
}

function refreshLang() {
  applyI18n();
  ui.renderLegend();
  ui.renderLevels(selectedLevel, (lvl) => { selectedLevel = lvl; renderLevels(); });
  if (mode === 'home' || mode === 'title') renderHome();
  else if (mode === 'catalog') openCatalog();
  else if (mode === 'games') openGames();
  else if (mode === 'tank') openTank();
  else if (mode === 'lesson' && lesson.lesson) lesson.open(lesson.lesson);
  else if (mode === 'mini') { /* mini games reload themselves */ }
  showView(mode === 'title' ? 'game' : mode);
  if (mode === 'game' || mode === 'title') { ui.el.levelChip.dataset.level = ''; }
}
function showView(next) {
  mode = next === 'game' ? 'title' : next;
  for (const [k, id] of Object.entries(VIEWS)) $(id).hidden = k !== next;
  document.querySelectorAll('.game-only').forEach((e) => { e.hidden = next !== 'game'; });
  $('homeBtn').hidden = next === 'home';
  $('micMeter').hidden = !(next === 'game' || next === 'lesson');
  const chip = ui.el.levelChip;
  chip.hidden = next === 'home';
  if (CHIP[next]) chip.textContent = CHIP[next];
  else if (next === 'game') chip.textContent = chip.dataset.level || S.title;
  window.scrollTo(0, 0);
}

function renderHome() {
  const p = lessonProgress(lessonsDone);
  $('homeProgress').innerHTML = `${fishRow(p.done, p.all, 20)}<span>${p.done
    ? tri(`${p.done} / ${p.all} ders tamam`, `${p.done} / ${p.all} lessons done`, `已完成 ${p.done} / ${p.all} 课`)
    : tri(`Toplam ${p.all} ders`, `${p.all} lessons in total`, `共 ${p.all} 课`)}</span>`;
  $('homeFish').innerHTML = fishSVG({ size: 34 });
  $('homeTankCount').textContent = ownedCount()
    ? tri(`${SPECIES.length} türden ${ownedCount()} tanesi, toplam ${totalCards()} kart`, `${ownedCount()} of ${SPECIES.length} species, ${totalCards()} cards in total`, `已经收集 ${ownedCount()} / ${SPECIES.length} 种鱼，共 ${totalCards()} 张鱼卡`)
    : tri(`Balık tut, oyna, ders çalış; ${SPECIES.length} tür kart topla`, `Fish, play, study; collect ${SPECIES.length} species`, `钓鱼、做游戏、上课，收集 ${SPECIES.length} 种鱼卡`);
  $('homeTankFish').innerHTML = ['goldfish', 'clown', 'sturgeon'].map((id) => speciesSVG(id, { size: 52 })).join('');
  $('homeToneGlyphs').innerHTML = [1, 2, 3, 4].map((k) => toneGlyphSVG(k, { width: 54, height: 30, stroke: 4, staff: false })).join('');
}

/** Stop everything that plays or listens before changing screens. */
function leaveAll() {
  closeMic();
  game.stop();
  lesson.stop();
  listenGame.stop();
  ninjaGame.stop();
  oddGame.stop();
  stopTank();
}

function goHome() {
  leaveAll();
  ui.showOverlay('titleOverlay', false);
  ui.showOverlay('settingsOverlay', false);
  renderHome();
  showView('home');
}

function openCatalog() {
  leaveAll();
  ui.showOverlay('titleOverlay', false);
  renderCatalog($('catalogView'), { done: lessonsDone, onOpen: (id) => openLesson(id), onHome: goHome });
  showView('catalog');
}

function openLesson(id) {
  const def = lessonById(id);
  const go = () => {
    game.stop();
    showView('lesson');
    lesson.open(def);
  };
  // Lessons without speaking (a o e, i u ü) only play sounds: no microphone needed
  if (needsMic(def)) withMic(go);
  else { engine.ensureContext(); ensureTracker(); go(); }
}

// ---------- microphone switch ----------
// Off by default: classroom noise is ignored until the learner presses the switch.
function stopMicWatch() {
  if (micWatch) { clearInterval(micWatch); micWatch = null; }
}
function startMicWatch() {
  stopMicWatch();
  micOnAt = Date.now();
  lastVoiceAt = micOnAt;
  micWatch = setInterval(() => {
    if (!micOn) { stopMicWatch(); return; }
    const now = Date.now();
    if (now - lastVoiceAt > MIC_IDLE_MS || now - micOnAt > MIC_MAX_MS) closeMic(true);
  }, 1000);
}
function setMic(on, auto = false) {
  micOn = on;
  engine.setMicEnabled(on);
  game.segmenter.reset();
  lesson.onMicChange(on);
  if (on) startMicWatch(); else stopMicWatch();
  document.querySelectorAll('.mic-toggle').forEach((b) => {
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.mic-label').textContent = on ? S.micOn : S.micOff;
  });
  if (mode === 'game' && game.phase === 'listening' && ui.el.fbMain.textContent === S.sayIt) {
    ui.setFeedback(S.sayIt, on ? '' : S.micOffHint);
  }
  if (!on && auto) ui.setFeedback(S.micAutoOff, '');
}
/** Mute and release the hardware track: the browser's mic indicator goes away too. */
function closeMic(auto = false) {
  if (!micOn && !engine.hasMic) return;
  setMic(false, auto);
  engine.stopMic();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.mic-toggle');
  if (!b) return;
  if (!micOn && !demoMode && !engine.hasMic) withMic(() => setMic(true));
  else if (micOn) closeMic();
  else setMic(true);
});
// Leaving the tab or the page must not leave a hot microphone behind.
document.addEventListener('visibilitychange', () => { if (document.hidden) closeMic(); });
window.addEventListener('pagehide', () => closeMic());

// ---------- 小游戏 + 我的鱼缸 ----------
const miniOpt = {
  ctx: () => engine.ensureContext(),
  onBack: () => openGames(),
  onCard: (luck, o = {}) => { const g = draw(luck, o); cardToast(g, o.label ? { label: o.label } : {}); return g; },
};
const listenGame = new ListenGame($('miniView'), miniOpt);
const oddGame = new OddGame($('miniView'), miniOpt);
const ninjaGame = new HanziNinja($('miniView'), { ctx: () => engine.ensureContext(), onBack: () => openGames() });

function openGames() {
  leaveAll();
  ui.showOverlay('titleOverlay', false);
  renderGames($('gamesView'), {
    onFishing: () => openGame(),
    onListen: (lvl) => { leaveAll(); showView('mini'); listenGame.open(lvl); },
    onOdd: (lvl) => { leaveAll(); showView('mini'); oddGame.open(lvl); },
    onNinja: (lvl) => { leaveAll(); showView('mini'); ninjaGame.open(lvl); },
    onTank: () => openTank(),
  });
  showView('games');
}

function openTank() {
  leaveAll();
  showView('tank');
  renderTank($('tankView'), { onGames: () => openGames(), onLessons: () => openCatalog() });
}

/** Game start screen: level choice over the live lake. */
function openGame() {
  leaveAll();
  showView('game');
  ui.setMode('busy');
  renderLevels();
  $('firstNote').hidden = !!lessonsDone.tones;
  ui.showOverlay('titleOverlay', true);
}

$('goLessons').onclick = () => openCatalog();
// 鱼 yú / 雨 yǔ: the site's name is a 2nd-vs-3rd tone pair — play both
$('yuPun').onclick = async () => {
  const ctx = engine.ensureContext();
  for (const [h, t] of [['鱼', 2], ['雨', 3]]) {
    const c = clipsForWord(h, 'yu', t).find((x) => x.hanzi === h) || clipsForWord(h, 'yu', t)[0];
    if (!c) continue;
    try { const { ended } = await playClip(ctx, c); await ended; } catch (e) { /* ignore */ }
    await new Promise((r) => setTimeout(r, 350));
  }
};
$('goGame').onclick = () => openGames();
$('goTank').onclick = () => openTank();
$('brandHome').onclick = () => goHome();
$('titleBack').onclick = () => openGames();
renderHome();
applyI18n();
showView('home');

const renderLevels = () => ui.renderLevels(selectedLevel, (lvl) => { selectedLevel = lvl; renderLevels(); });
renderLevels();

// Example round behind the title so the scene is alive at rest
game.round = game.generator.next(1);
scene.setRound(game.round.slots);
graph.setTarget(game.round.tone);
ui.setItem(game.round.item, game.round.tone);
ui.setChances(0, CONFIG.game.attemptsPerRound);
ui.setMode('busy');

function ensureTracker() {
  engine.ensureContext();
  if (!tracker || tracker.sampleRate !== engine.sampleRate) {
    tracker = new PitchTracker(engine.sampleRate, CONFIG.pitch);
    tracker.sampleRate = engine.sampleRate;
    tracker.setSensitivity(CONFIG.sensitivity[prefs.sensitivity]);
  }
}

/** Get the microphone (or demo mode), then run `next`. */
let afterMic = null;
async function withMic(next) {
  engine.ensureContext();
  if (demoMode || engine.hasMic) { ensureTracker(); next(); return; }
  afterMic = next;
  ui.micState('asking');
  ui.showOverlay('micOverlay', true);
  const result = await engine.startMic();
  if (result === 'ok') {
    engine.setMicEnabled(micOn); // permission granted, but stay muted until the switch is pressed
    ui.showOverlay('micOverlay', false);
    setDemo(false);
    ensureTracker();
    afterMic = null;
    next();
  } else {
    ui.micState(result);
  }
}
ui.el.micRetryBtn.onclick = () => withMic(afterMic || goHome);
ui.el.micDemoBtn.onclick = () => {
  ui.showOverlay('micOverlay', false);
  setDemo(true);
  ensureTracker();
  const next = afterMic || goHome;
  afterMic = null;
  next();
};

function setDemo(on) {
  demoMode = on;
  ui.setDemo(on);
}

function startGame() {
  ui.showOverlay('titleOverlay', false);
  withMic(() => {
    lesson.stop();
    showView('game');
    mode = 'game';
    ui.el.levelChip.dataset.level = '';
    game.startLevel(selectedLevel);
    ui.el.levelChip.dataset.level = ui.el.levelChip.textContent;
  });
}

ui.el.startBtn.onclick = () => startGame();

// Always-visible way back to the home page
$('homeBtn').onclick = () => goHome();
$('micBackBtn').onclick = () => { afterMic = null; ui.showOverlay('micOverlay', false); goHome(); };

// ---------- in-game buttons ----------
ui.el.listenBtn.onclick = () => {
  const ctx = engine.ensureContext();
  const dur = speakTone(ctx, game.targetTone, { baseHz: 165 });
  game.mute(engine.now + dur + 0.35); // do not analyse our own example through the mic
};
ui.el.demoRightBtn.onclick = () => demoSpeak(game.targetTone, true);
ui.el.demoWrongBtn.onclick = () => demoSpeak(game.targetTone, false);
ui.el.skipBtn.onclick = () => game.skip();
ui.el.nextBtn.onclick = () => game.newRound();
ui.el.retryBtn.onclick = () => game.newRound(true);

// ---------- settings + diagnostics ----------
function renderDiag() {
  const a = lastAttempt();
  const el = $('diagText');
  if (!a) { el.textContent = S.diagEmpty; return; }
  const name = (k) => (k ? TONES[k].name : tri('belirsiz', 'unclear', '无法判断'));
  const verdict = {
    correct: tri('doğru', 'correct', '判定正确'),
    wrong: tri('yanlış', 'wrong', '判定错误'),
    unclear: tri('net değil', 'not clear', '没有听清'),
  }[a.status];
  el.textContent = tri(
    `Son: hedef ${TONES[a.target].name}, duyulan ${a.status === 'unclear' ? '(belirsiz)' : name(a.heard)}, ${verdict}.`
    + (a.hzMin ? ` Perde ${a.hzMin}–${a.hzMax} Hz, sesli kare ${a.voicedFrames}/${a.totalFrames}, güven ${a.confidence ?? '—'}.` : ' Net bir perde algılanmadı.'),
    `Last: target ${TONES[a.target].name}, heard ${a.status === 'unclear' ? '(unclear)' : name(a.heard)}, ${verdict}.`
    + (a.hzMin ? ` Pitch ${a.hzMin}–${a.hzMax} Hz, voiced frames ${a.voicedFrames}/${a.totalFrames}, confidence ${a.confidence ?? '—'}.` : ' No clear pitch detected.'),
    `上一次：目标${TONES[a.target].name}，听到${a.status === 'unclear' ? '（不确定）' : name(a.heard)}，${verdict}。`
    + (a.hzMin ? ` 音高 ${a.hzMin}–${a.hzMax} 赫兹，有声帧 ${a.voicedFrames}/${a.totalFrames}，可信度 ${a.confidence ?? '—'}。` : ' 没有检测到清晰的音高。'));
}
ui.el.settingsBtn.onclick = () => { applyI18n(); paintSettingsSegs(); renderDiag(); ui.showOverlay('settingsOverlay', true); };
ui.el.settingsDone.onclick = () => ui.showOverlay('settingsOverlay', false);
ui.el.settingsBack.onclick = () => { ui.showOverlay('settingsOverlay', false); goHome(); };
$('diagCopy').onclick = async () => {
  const text = diagnosticsJSON({ prefs, sampleRate: engine.sampleRate, userAgent: navigator.userAgent });
  const area = $('diagArea');
  try {
    await navigator.clipboard.writeText(text);
    $('diagCopy').textContent = S.diagCopied;
    setTimeout(() => { $('diagCopy').textContent = S.diagCopy; }, 1800);
  } catch (e) {
    // Clipboard refused: show the data selected so it can be copied by hand
    area.value = text;
    area.hidden = false;
    area.focus();
    area.select();
  }
};

// ---------- analysis ----------
let lastFrame = null;
function analyse(buf, hop, t) {
  if (!(mode === 'game' || mode === 'lesson') || !tracker) return;
  if (!micOn && t > listenUntil) { lastFrame = null; return; } // switch off: ignore all sound
  const r = tracker.analyze(buf, hop);
  lastFrame = r;
  if (micOn && r && r.voiced) lastVoiceAt = Date.now();
  if (mode === 'game') game.onFrame(r, t);
  else lesson.onFrame(r, t);
}
// Preferred path: every 10 ms of audio from the worklet, independent of the screen
engine.onSamples = (ring, hop, t) => analyse(ring, hop, t);

// ---------- main loop (drawing; analysis only when the worklet is unavailable) ----------
let prev = performance.now();
let lastAudioT = null;
function loop(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  if (!engine.tapActive && engine.analyser && tracker) {
    const buf = engine.read();
    if (buf) {
      const t = engine.now;
      const adt = lastAudioT == null ? 1 / 60 : Math.min(0.1, Math.max(0.001, t - lastAudioT));
      lastAudioT = t;
      analyse(buf, adt, t);
    }
  }
  if (mode === 'game' || mode === 'lesson') {
    if (lastFrame) ui.meter(lastFrame.gate > 0 ? lastFrame.rms / (lastFrame.gate * 4) : 0, lastFrame.voiced);
    else ui.meter(0, false);
  }
  if (mode === 'game' || mode === 'title') scene.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
