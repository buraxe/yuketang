/* 鱼课堂 — screen switching, settings, handlers, main loop.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m0 = (() => {
const { CONFIG } = __m1;
const { AudioEngine } = __m2;
const { PitchTracker } = __m3;
const { speakTone, toneDuration } = __m4;
const { playWhoosh, playSplash, playSuccess, playTrash } = __m7;
const { FishingScene } = __m8;
const { Game } = __m9;
const { PitchGraph } = __m21;
const { UI } = __m17;
const { Lesson } = __m22;
const { lessonById, needsMic } = __m34;
const { HanziNinja } = __m38;
const { S } = __m10;
const { T: tri, getLang, setLang, getTheme, setTheme, initTheme, onLang } = __m6;
const { renderCatalog, lessonProgress } = __m41;
const { toneGlyphSVG } = __m18;
const { fishSVG, fishRow } = __m42;
const { clipsForWord } = __m24;
const { lastAttempt, diagnosticsJSON } = __m20;
const { TONES } = __m5;
const { playClip, clipsForTone } = __m24;
const { ListenGame } = __m43;
const { OddGame } = __m45;
const { renderGames, renderTank, stopTank } = __m46;
const { syncLessons, award, draw, count, ownedCount, totalCards } = __m33;
const { SPECIES, speciesSVG } = __m30;
const { cardToast } = __m32;
// Entry point: wires audio, analysis, screens (首页 → 拼音课堂 / 声调钓鱼), lessons, game and the main loop.

// ---------- card album bridge ----------
// The album loads after this file, so every call reads window.KP at use time.
// Fish duplicates feed the album's fish XP; lessons hand out pearls, never packs.
function kpProfile() {
  return (typeof window !== 'undefined' && window.KP && window.KP.profile) ? window.KP.profile : null;
}
function kpReview() {
  return (typeof window !== 'undefined' && window.KP && window.KP.review) ? window.KP.review : null;
}
function pearlLesson(id) {
  const p = kpProfile();
  if (p && id) { try { return p.awardLesson(id) || 0; } catch (e) { /* album absent */ } }
  return 0;
}
function pearlGrammar(id) {
  const p = kpProfile();
  if (p && id) { try { p.awardGrammar(id); } catch (e) { /* album absent */ } }
}
function pearlWord(level, hanzi) {
  const p = kpProfile();
  if (p && level && hanzi) { try { p.awardWord(level, hanzi); } catch (e) { /* album absent */ } }
}
function pearlDaily() {
  const p = kpProfile();
  if (p) { try { p.tickDaily(); } catch (e) { /* album absent */ } }
}
function noteFishCopy(got) {
  const p = kpProfile();
  if (p && got && got.id) { try { p.onFishCopy(got.id); } catch (e) { /* album absent */ } }
}





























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

// ---------- in-app history (browser Back/Forward stays inside the app) ----------
const nav = { ready: false, stack: [], i: 0, nid: 0, suppress: 0, gen: 0 };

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
  onBackToList: () => { if (!navBackTo('catalog')) openCatalog(); },
  onOpenLesson: (id) => openLesson(id),
  onOpenTank: () => openTank(),
  onComplete: (id) => {
    lessonsDone[id] = true;
    store.set('pinyin-lessons-done', lessonsDone);
    return pearlLesson('pinyin-' + id); // lessons award pearls, not fish cards
  },
});

// ---------- 鱼老师 · AI 智能体 (offline + Gemini + Claude) ----------
const hskModule = (() => {
  const DATA = (window.YU_DATA && Array.isArray(window.YU_DATA.v)) ? window.YU_DATA : { v: [], g: [], lessons: [], meta: {} };
  const VOCAB = DATA.v;
  const GRAMMAR = DATA.g;
  const LESSONS = Array.isArray(DATA.lessons) ? DATA.lessons : [];
  const HAS_DATA = VOCAB.length > 0;
  // Stroke geometry comes from HSK TCG (hanzi-writer-data, Arphic Public License).
  const STROKE = (typeof window !== 'undefined' && Array.isArray(window.STROKE_CHARS)) ? window.STROKE_CHARS : [];
  const STROKE_BY_CHAR = new Map(STROKE.map((x) => [x.char, x]));

  const KEY = 'yu-hsk';
  const GEMINI_DEFAULT = 'gemini-3.8-flash';
  const API_PRESETS = {
    openai: { label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4.1-mini', style: 'openai' },
    deepseek: { label: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat', style: 'openai' },
    groq: { label: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', style: 'openai' },
    openrouter: { label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'google/gemini-3.5-flash', style: 'openai' },
    mistral: { label: 'Mistral', base: 'https://api.mistral.ai/v1', model: 'mistral-small-latest', style: 'openai' },
    alibaba: { label: 'Alibaba / Qwen', base: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', style: 'openai' },
    ollama: { label: 'Ollama (yerel)', base: 'http://localhost:11434/v1', model: 'llama3.2', style: 'openai' },
    anthropic: { label: 'Anthropic', base: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-5', style: 'anthropic' },
    custom: { label: '自定义', base: '', model: '', style: 'openai' },
  };
  const DEF = () => ({
    level: 1, lang: 'tr', wrong: [], done: [], provider: 'offline',
    geminiKey: '', geminiModel: GEMINI_DEFAULT,
    apiStyle: 'openai', apiPreset: 'openai', apiKey: '',
    apiBase: 'https://api.openai.com/v1', apiModel: 'gpt-4.1-mini',
  });
  const P = (() => { try { return Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return DEF(); } })();
  // Retired model ids (and the old rolling alias) return 404 for new keys.
  if (!P.geminiModel || /^gemini-(1\.5|2\.0|2\.5)-/i.test(P.geminiModel) || /^gemini-flash(-lite)?-latest$/i.test(P.geminiModel)) P.geminiModel = GEMINI_DEFAULT;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* storage unavailable */ } };
  const LANG = { tr: 'Türkçe', en: 'English', zh: '中文' };
  // Language is shared with the rest of the site through `yu-lang`: adopt the
  // value saved by the general settings panel when the app loads.
  try {
    const sharedLang = localStorage.getItem('yu-lang') || localStorage.getItem('tone-fishing-lang');
    if (sharedLang && LANG[sharedLang]) P.lang = sharedLang;
  } catch (e) { /* storage unavailable */ }
  const UI = {
    tr: {
      lead: 'HSK 1–3 kelime ve gramer. Varsayılan olarak çevrimdışı motor çalışır, internet gerekmez; Gemini veya başka bir API de bağlayabilirsin. Doğru cevaplar inci kazandırır, yanlışlar otomatik kaydedilir.',
      level: 'Seviye', lang: 'Açıklama dili', engine: 'AI motoru',
      lessonsBtn: 'Kelime Dersleri', lessonsSub: 'ders · kelime + diyalog',
      grammarBtn: 'Gramer Kursu', grammarSub: 'nokta · açıklama + örnek',
      bankBtn: 'Sözlük', bankSub: 'kelime · arama',
      vocabBtn: 'Kelime Alıştırması', vocabSub: 'Kelime · 5 soru',
      grammarQuizBtn: 'Gramer Alıştırması', grammarQuizSub: 'Gramer · 5 soru',
      chatBtn: '鱼老师\'ye Sor', chatSub: 'Soru sor · cümle düzelt',
      wrongBook: 'Yanlış defteri', noWrong: 'Henüz yanlış yok.', clearWrong: 'Yanlışları temizle', copyPrompt: 'Agent istemini kopyala', aiSettings: 'AI Ayarları',
      lessonsTitle: 'Kelime Dersleri',
      lessonsLead: 'Her ders: kelime → gramer → diyalog → kısa alıştırma. Dersleri sırayla bitir; her ders sonunda inci kazanırsın (paket veya balık kartı değil).',
      words: 'Kelimeler', grammar: 'Gramer', dialog: 'Diyalog',
      practice: 'Bu dersi çalış', markDone: 'Tamamlandı işaretle', completed: 'Tamamlandı ✓', backLessons: 'Derslere dön', lessons: 'Ders listesi',
      goal: 'Ders hedefi', autoNote: 'Bu bir ek kelime dersidir: önce kelimelere bak, sonra alıştırma yap. Gramer noktaları yine HSK seviyesine göre sıralanır.',
      course: 'Ders', done: 'Tamamlandı',
      bankTitle: 'Sözlük', bankLead: 'Bir kelimeye dokun, sesli okunsun.', bankSearch: '中文 / pinyin / Türkçe ara…', clear: 'Temizle', wordCount: 'kelime',
      grammarTitle: 'Gramer Kursu', grammarLead: 'Kalıbı, Türkçe açıklamayı ve örnekleri oku. 🔊 ile cümleyi dinleyebilirsin.',
      metaWords: 'kelime', metaGrammar: 'gramer', metaDialog: 'diyalog', metaExtra: 'ek',
      hanziBtn: 'Hanzi Öğretimi', hanziSub: 'vuruş animasyonu · sunum',
      hanziTitle: 'Hanzi Öğretimi · Vuruş Sırası', hanziLead: 'Bir karaktere dokun: fırça darbeleri sırayla kendiliğinden yazılır. Sunum için büyük ekran, tekrar ve hız düğmeleri var.',
      hanziSearch: '汉字 / pinyin / anlam ara…', hanziAll: 'Tümü', hanziBack: 'Karakterler',
      hanziReplay: 'Vuruşları tekrar oynat', hanziPause: 'Duraklat', hanziPrev: 'Önceki', hanziNext: 'Sonraki',
      hanziFull: 'Tam ekran', hanziSpeed: 'Hız', hanziStrokes: 'vuruş', hanziNoData: 'Bu karakter için henüz vuruş verisi yok.',
      hanziEmpty: 'Karakter bulunamadı.',
      hzCourseBtn: 'Hanzi Dersi', hzCourseSub: 'tarih · altı yazı türü · sunum',
      hzCourseTitle: 'Hanzi Dersi · Genel Sunum', hzCourseLead: 'Hanzi tarihi, altı yazı türü (六书), temel vuruşlar, vuruş sırası kuralları, yapı ve radikaller (部首). 12 slayt; ok tuşları veya düğmelerle ilerle.',
      hzStart: 'Hanzi dersini başlat', hzCourseBack: 'Hanzi Öğretimi', hzDemoHint: 'Bir karaktere dokun: vuruşlar kendiliğinden yazılır.',
      hzPrevSlide: '← Önceki', hzNextSlide: 'Sonraki →', hzSlideOf: 'slayt', hzFull: 'Tam ekran', hzExitFull: 'Tam ekrandan çık',
    },
    en: {
      lead: 'HSK 1–3 vocabulary and grammar. The offline engine works without a network; you can also connect Gemini or another API. Correct answers earn pearls, and mistakes are saved automatically.',
      level: 'Level', lang: 'Explanation language', engine: 'AI engine',
      lessonsBtn: 'Vocabulary Lessons', lessonsSub: 'lessons · words + dialogue',
      grammarBtn: 'Grammar Course', grammarSub: 'points · explanation + examples',
      bankBtn: 'Word Bank', bankSub: 'words · search',
      vocabBtn: 'Vocabulary Practice', vocabSub: 'Vocabulary · 5 questions',
      grammarQuizBtn: 'Grammar Practice', grammarQuizSub: 'Grammar · 5 questions',
      chatBtn: 'Ask Teacher Yu', chatSub: 'Ask · correction',
      wrongBook: 'Mistake notebook', noWrong: 'No mistakes yet.', clearWrong: 'Clear mistakes', copyPrompt: 'Copy agent prompt', aiSettings: 'AI settings',
      lessonsTitle: 'Vocabulary Lessons',
      lessonsLead: 'Each lesson: vocabulary → grammar → dialogue → short practice. Finish lessons in order; each completed lesson earns pearls (not packs or fish cards).',
      words: 'Vocabulary', grammar: 'Grammar', dialog: 'Dialogue',
      practice: 'Practice this lesson', markDone: 'Mark complete', completed: 'Completed ✓', backLessons: 'Back to lessons', lessons: 'Lesson list',
      goal: 'Lesson goal', autoNote: 'This is an extra-vocabulary lesson: review the words, then practice. Grammar points still follow the HSK level.',
      course: 'Lesson', done: 'Completed',
      bankTitle: 'Word Bank', bankLead: 'Tap a word to hear it.', bankSearch: 'Search Chinese / pinyin / English…', clear: 'Clear', wordCount: 'words',
      grammarTitle: 'Grammar Course', grammarLead: 'Read the pattern, the explanation and the examples. Tap 🔊 to listen.',
      metaWords: 'words', metaGrammar: 'grammar', metaDialog: 'dialogue', metaExtra: 'extra',
      hanziBtn: 'Hanzi Teaching', hanziSub: 'stroke order · presentation',
      hanziTitle: 'Hanzi Teaching · Stroke Order', hanziLead: 'Tap a character: the strokes write themselves in order. Presentation controls: big screen, replay, pause and speed.',
      hanziSearch: 'Search character / pinyin / meaning…', hanziAll: 'All', hanziBack: 'Characters',
      hanziReplay: 'Replay strokes', hanziPause: 'Pause', hanziPrev: 'Previous', hanziNext: 'Next',
      hanziFull: 'Full screen', hanziSpeed: 'Speed', hanziStrokes: 'strokes', hanziNoData: 'No stroke data for this character yet.',
      hanziEmpty: 'No character found.',
      hzCourseBtn: 'Hanzi Course', hzCourseSub: 'history · 六书 · presentation',
      hzCourseTitle: 'Hanzi Course · Presentation', hzCourseLead: 'The history of hanzi, the six script types, basic strokes, stroke-order rules, structure and radicals. 12 slides; use the arrow keys or the buttons.',
      hzStart: 'Start the Hanzi course', hzCourseBack: 'Hanzi Teaching', hzDemoHint: 'Tap a character: its strokes write themselves.',
      hzPrevSlide: '← Previous', hzNextSlide: 'Next →', hzSlideOf: 'slide', hzFull: 'Full screen', hzExitFull: 'Exit full screen',
    },
    zh: {
      lead: 'HSK 1–3 词语和语法。默认使用离线引擎，不需要网络；也可以接入 Gemini 或其他 API。答对一题得珍珠，错题会自动记录。',
      level: '等级', lang: '解释语言', engine: 'AI 引擎',
      lessonsBtn: '词语课程', lessonsSub: '课 · 生词 + 对话',
      grammarBtn: '语法课程', grammarSub: '个语法点 · 解释 + 例句',
      bankBtn: '词库', bankSub: '个词 · 搜索',
      vocabBtn: '词语练习', vocabSub: '词语 · 5 题',
      grammarQuizBtn: '语法练习', grammarQuizSub: '语法 · 5 题',
      chatBtn: '问问鱼老师', chatSub: '提问 · 改句',
      wrongBook: '错题本', noWrong: '还没有错题。', clearWrong: '清空错题', copyPrompt: '复制智能体提示词', aiSettings: 'AI 设置',
      lessonsTitle: '词语课程',
      lessonsLead: '每课：生词 → 语法 → 对话 → 小练习。按顺序完成课程，每课结束可以获得珍珠（不是卡包或鱼卡）。',
      words: '生词', grammar: '语法', dialog: '对话',
      practice: '做本课练习', markDone: '标记完成', completed: '已完成 ✓', backLessons: '返回课程', lessons: '课程列表',
      goal: '本课目标', autoNote: '这是扩展词汇课：先看词，再做练习。语法点仍按 HSK 等级排列。',
      course: '课程', done: '已完成',
      bankTitle: '词库', bankLead: '点一个词，听发音。', bankSearch: '中文 / 拼音 / 释义搜索…', clear: '清空', wordCount: '个词',
      grammarTitle: '语法课程', grammarLead: '读句型、解释和例句。点 🔊 听句子。',
      metaWords: '词', metaGrammar: '语法', metaDialog: '对话', metaExtra: '扩展',
      hanziBtn: '汉字教学', hanziSub: '笔顺动画 · 演示',
      hanziTitle: '汉字教学 · 笔顺', hanziLead: '点一个字，笔画会按顺序自动写出来。演示时可以全屏、重播、暂停和调速度。',
      hanziSearch: '搜汉字 / 拼音 / 释义…', hanziAll: '全部', hanziBack: '字表',
      hanziReplay: '重播笔顺', hanziPause: '暂停', hanziPrev: '上一个', hanziNext: '下一个',
      hanziFull: '全屏', hanziSpeed: '速度', hanziStrokes: '笔', hanziNoData: '这个字暂时没有笔顺数据。',
      hanziEmpty: '没有找到这个字。',
      hzCourseBtn: '汉字课', hzCourseSub: '历史 · 六书 · 演示',
      hzCourseTitle: '汉字课 · 演示', hzCourseLead: '汉字的历史、六书、基本笔画、笔顺规则、结构和部首。12 张幻灯片，用方向键或按钮翻页。',
      hzStart: '开始汉字课', hzCourseBack: '汉字教学', hzDemoHint: '点一个字：笔顺会自动写出来。',
      hzPrevSlide: '← 上一张', hzNextSlide: '下一张 →', hzSlideOf: '张', hzFull: '全屏', hzExitFull: '退出全屏',
    },
  };
  const T = (k) => (UI[P.lang] && UI[P.lang][k]) || UI.tr[k] || k;
  const L = (tr, en, zh) => (P.lang === 'en' ? en : P.lang === 'zh' ? zh : tr);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuf = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const randItem = (a) => a[Math.floor(Math.random() * a.length)];
  const uniq = (a) => [...new Set(a)];
  const hasClaude = () => !!(window.claude && typeof window.claude.use === 'function');

  const PERSONA = '你是“鱼老师”，一个陪外国学生学汉语的 AI 智能体，只教 HSK 1–3 级范围内的词汇和语法。规则：1) 严格控制在学生所选 HSK 等级以内，超纲的词必须加拼音和解释；2) 解释语言按学生设置；3) 先肯定、再纠错，纠错只指出最重要的一处；4) 每次回答不超过 4 句，最后给一个小问题让学生继续练习；5) 不确定时直接说不确定，不要编造。';
  const SITE_GUIDE = '本站（鱼课堂）功能：1) 我的卡册：全部 HSK 1–3 词语，无锁定/变暗，未拥有时是无边框素纸卡；拥有后显示稀有度边框（青铜 45% / 白银 27% / 黄金 15% / 翡翠 9% / 钻石 4%）、闪卡效果和副本数；同词每 5 张副本合成到下一稀有度，钻石后每多 1 张闪度 +1（最高 ✦10）；卡册顶部有卡包、鱼食、闪卡复习、数据备份按钮。2) 卡包 100 珍珠一包 5 张，至少 1 张白银+，按学习等级 60/25/15 加权。3) 鱼食 60 珍珠 +8 XP；同鱼重复卡 XP 20/16/12/10 递减；鱼共 6 级，门槛 0/40/100/180/280/400。4) 珍珠是唯一货币：主题课首次 +20、语法点首次 +5、新词首次 +2、每日目标（30 道正确题）+30、词语小游戏（HSK 1/2/3 每对 3/4/6 珍珠加连击奖励，每日挑战全对 +50）；课程和练习只给珍珠，不给卡包或鱼卡。5) 闪卡复习（“卡片”）：正面是拥有的卡（3D 翻转），背面释义/拼音/汉字/掌握星星/下次复习；掌握 0–5 级，间隔 0/1/3/7/16/35 天，答对 +1、答错 −1 并立刻到期；每次 10 张，先到期后当前等级新词；与稀有度无关。6) 8 个词语小游戏（选释义、选拼音、看义选字、生存、每日挑战、记忆配对、找汉字、填空，10 题/3 命/15 秒）；鱼类小游戏（声调钓鱼、听声捞鱼、声母韵母、找不同、汉字忍者）奖励鱼卡；“我的鱼缸”有 39 种鱼，与词语卡分开。7) 拼音课堂、鱼老师：53 节词语课、77 个语法点、978 词词库、汉字笔顺教学和 12 张汉字课幻灯片、5 题词语/语法练习和错题本。8) 数据存在浏览器本地（yuketang.cards.v1 / yuketang.profile.v1），卡册 → 数据可导出/导入 JSON；右上角设置可切换语言（Türkçe / English / 中文）和浅色/深色主题。离线快捷助手可执行导航命令：“打开卡册”“买卡包”“复习闪卡”“打开游戏”“玩生存模式”“打开鱼缸”“换个主题”等。只教 HSK 1–3。';
  const persona = () => `${PERSONA}\n学生等级：HSK ${P.level}。解释语言：${LANG[P.lang]}。\n${SITE_GUIDE}`;

  // ---------- indexes ----------
  const normPy = (s) => String(s || '').toLowerCase()
    .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e')
    .replace(/[īíǐì]/g, 'i').replace(/[ōóǒò]/g, 'o')
    .replace(/[ūúǔù]/g, 'u').replace(/[ǖǘǚǜü]/g, 'v')
    .replace(/[0-9]/g, '').replace(/[^a-z]/g, '');
  const tokens = (s) => String(s || '').toLowerCase().split(/[^a-zçğıöşü]+/).filter((t) => t.length >= 2);
  const push = (map, k, v) => { if (!k) return; if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  const uniqBy = (arr, fn) => { const seen = new Set(); const out = []; for (const x of arr) { const k = fn(x); if (!seen.has(k)) { seen.add(k); out.push(x); } } return out; };

  const byWord = new Map();
  const byPy = new Map();
  const byGloss = new Map();
  const byClf = new Map();
  const byLevel = { 1: [], 2: [], 3: [] };
  for (const e of VOCAB) {
    byWord.set(e.s, e);
    if (e.p) { push(byPy, normPy(e.p), e); if (e.n) push(byPy, normPy(e.n), e); }
    for (const t of tokens(e.tr)) push(byGloss, t, e);
    for (const t of tokens(e.m)) push(byGloss, t, e);
    for (const c of String(e.c || '').split(',')) if (c) push(byClf, c, e);
    if (byLevel[e.l]) byLevel[e.l].push(e);
  }

  // Character → the best vocabulary entry for pinyin/meaning. Single-character
  // words win; otherwise the first word containing the character supplies context.
  const CHAR_INFO = new Map();
  // Split a word's pinyin into one syllable per character when possible, so a
  // character taken from 妈妈 shows “mā”, not the whole word “mā ma”.
  const charPy = (e, ch) => {
    const word = String(e.s || '');
    const parts = String(e.p || '').trim().split(/\s+/).filter(Boolean);
    const i = word.indexOf(ch);
    return (parts.length === word.length && i >= 0 && parts[i]) ? parts[i] : (e.p || '');
  };
  for (const e of VOCAB) {
    if (String(e.s || '').length === 1) CHAR_INFO.set(e.s, Object.assign({}, e));
  }
  for (const e of VOCAB) {
    for (const ch of String(e.s || '')) {
      if (!CHAR_INFO.has(ch) && /[\u4e00-\u9fff]/.test(ch)) CHAR_INFO.set(ch, Object.assign({}, e, { p: charPy(e, ch) }));
    }
  }
  // Teaching-only characters (not in the HSK 1–3 word list).
  const EXTRA_CHARS = {
    '永': { s: '永', p: 'yǒng', tr: 'sonsuz; ebedî', m: 'forever; perpetual', l: 0 },
  };
  for (const [ch, e] of Object.entries(EXTRA_CHARS)) if (!CHAR_INFO.has(ch)) CHAR_INFO.set(ch, e);

  // ---------- 汉字课 · general presentation ----------
  const L3 = (tr, en, zh) => ({ tr, en, zh });
  const HZ_COURSE = [
    {
      demo: '字',
      kicker: L3('01 · Giriş', '01 · Introduction', '01 · 入门'),
      title: L3('Hanzi nedir?', 'What is a hanzi?', '汉字是什么？'),
      lead: L3(
        'Hanzi bir alfabe harfi değil; anlam taşıyan ve tek heceyle okunan yazı birimidir. 字 karakteri “çocuk” 子 ile “çatı” 宀 bileşiminden gelir.',
        'A hanzi is not an alphabet letter: it is a meaning-bearing unit read as one syllable. 字 combines 子 (child) under 宀 (roof).',
        '汉字不是字母，而是表意的书写单位，一般一个汉字读一个音节。“字”由“宀”（屋顶）和“子”（孩子）组成。'),
      bullets: {
        tr: ['Çince yazı morfem tabanlıdır: her karakter çoğu zaman bir hece + bir anlam taşır.', 'Bu uygulamanın HSK 1–3 kelime listesinde 653 farklı karakter vardır.', 'Aynı karakter kelimeden kelimeye aynı anlam çekirdeğini korur: 学 → 学生, 学习, 学校.'],
        en: ['Chinese writing is morpheme-based: one character usually carries one syllable and one meaning.', 'The HSK 1–3 word list in this app contains 653 different characters.', 'The same character keeps a core meaning across words: 学 → 学生, 学习, 学校.'],
        zh: ['汉字是表意单位：一个字通常一个音节、一个意思。', '本应用的 HSK 1–3 词表共有 653 个不同的汉字。', '同一个字在不同词里保持核心意思：学 → 学生、学习、学校。'],
      },
      points: [
        { zh: '字', p: 'zì', tr: 'karakter', en: 'character' },
        { zh: '词', p: 'cí', tr: 'kelime', en: 'word' },
        { zh: '语', p: 'yǔ', tr: 'dil', en: 'language' },
      ],
    },
    {
      demo: '日',
      kicker: L3('02 · Tarih', '02 · History', '02 · 历史'),
      title: L3('汉字的来历', 'Where hanzi come from', '汉字的来历'),
      lead: L3(
        'En eski Çince yazılar yaklaşık 3.200 yıl önceki 甲骨文 (fal kemikleri yazısı). Rivayete göre 仓颉 karakterleri icat etti; gerçekte yazı yüzyıllar içinde yavaş yavaş gelişti.',
        'The oldest Chinese writing is 甲骨文 (oracle-bone script), about 3,200 years old. Legend credits 仓颉 with inventing characters; in reality the script evolved gradually over centuries.',
        '最早的汉字是约三千二百年前的甲骨文。传说仓颉造字，实际上汉字是长期逐渐发展出来的。'),
      timeline: [
        { zh: '甲骨文', tr: 'Fal kemikleri', en: 'Oracle bones', note: L3('Kabuk ve kemiklere kazındı; resimsel.', 'Scratched on shells and bones; pictographic.', '刻在龟甲兽骨上，象形性强。') },
        { zh: '金文', tr: 'Bronz yazı', en: 'Bronze script', note: L3('Bronz kaplara döküldü; daha yuvarlak.', 'Cast into bronze vessels; rounder.', '铸在青铜器上，线条更圆润。') },
        { zh: '小篆', tr: 'Küçük mühür', en: 'Small seal', note: L3('Qin hanedanı standardı.', 'Qin dynasty standard.', '秦朝统一文字的标准。') },
        { zh: '隶书', tr: 'Klerikal', en: 'Clerical', note: L3('Fırça hızlandı; çizgiler düzleşti.', 'Brush writing sped up; lines flattened.', '书写加快，笔画变平直。') },
        { zh: '楷书', tr: 'Düzenli yazı', en: 'Regular script', note: L3('Bugünkü temel biçim.', 'The basis of modern forms.', '今天通行的楷体基础。') },
      ],
      bullets: {
        tr: ['Her aşamada çizgiler sadeleşti, ama anlam çekirdeği korundu.', 'Aynı karakterin farklı yazı stilleri, aynı kelimeyi temsil eder.'],
        en: ['Each stage simplified the lines while keeping the core meaning.', 'Different script styles of one character represent the same word.'],
        zh: ['每个阶段都在简化线条，但核心意思保留下来。', '同一个字的不同字体，代表的是同一个词。'],
      },
    },
    {
      demo: '山',
      kicker: L3('03 · 象形', '03 · Pictographs', '03 · 象形'),
      title: L3('Resimden yazıya', 'From drawing to writing', '从图画到文字'),
      lead: L3(
        'İlk karakterler doğadaki şeylerin basit çizimleriydi. Zamanla çizgiler sadeleşti; bugün hâlâ resmin izini görebilirsin.',
        'The first characters were simple drawings of things in the world. Over time the lines were simplified, but you can still see the picture.',
        '最早的汉字是具体事物的简单图画。后来线条简化了，但今天仍能看出图画的影子。'),
      pictos: ['日', '月', '山', '水', '人', '火', '木', '鱼'],
      bullets: {
        tr: ['日 güneş, 月 ay, 山 dağ, 水 su.', '人 insan, 火 ateş, 木 ağaç, 鱼 balık.', 'Bu gruptaki karakterler 象形 (piktogram) olarak başladı.'],
        en: ['日 sun, 月 moon, 山 mountain, 水 water.', '人 person, 火 fire, 木 tree, 鱼 fish.', 'These characters began as 象形 (pictographs).'],
        zh: ['日、月、山、水都是自然事物的象形。', '人、火、木、鱼也能看出原来的图画。', '这一类字叫“象形字”。'],
      },
    },
    {
      demo: '明',
      kicker: L3('04 · 六书', '04 · Six scripts', '04 · 六书'),
      title: L3('六书：altı yazı türü', 'The six script types', '六书：六种造字法'),
      lead: L3(
        'Geleneksel sınıflandırma. İlk dördü yeni karakter üretir; son ikisi mevcut karakterlerin anlam ve kullanımını genişletir.',
        'The traditional classification. The first four create new characters; the last two extend meaning and usage.',
        '传统的汉字分类。前四种能造新字，后两种主要扩展已有字的用法。'),
      points: [
        { zh: '象形', p: 'xiàngxíng', tr: 'Piktogram', en: 'Pictograph', ex: '日 月 山 水' },
        { zh: '指事', p: 'zhǐshì', tr: 'İşaret', en: 'Indicative', ex: '上 下 本 末' },
        { zh: '会意', p: 'huìyì', tr: 'Bileşik anlam', en: 'Compound ideograph', ex: '明 休 林 森' },
        { zh: '形声', p: 'xíngshēng', tr: 'Ses + anlam', en: 'Phono-semantic', ex: '妈 清 湖 们' },
        { zh: '转注', p: 'zhuǎnzhù', tr: 'Anlam kayması', en: 'Derivative', ex: '老 考' },
        { zh: '假借', p: 'jiǎjiè', tr: 'Ödünç yazım', en: 'Loan', ex: '令 长' },
      ],
      bullets: {
        tr: ['En yaygın tür 形声: bir parça anlamı, bir parça okunuşu verir.', '明 = 日 + 月: “aydınlık”, güneş ve ay birlikte.'],
        en: ['The most common type is 形声: one part gives meaning, one hints at sound.', '明 = 日 + 月: “bright”, sun and moon together.'],
        zh: ['最常见的是形声字：一部分表意，一部分表音。', '明 = 日 + 月，日月同辉，表示“明亮”。'],
      },
    },
    {
      demo: '永',
      kicker: L3('05 · 笔画', '05 · Strokes', '05 · 笔画'),
      title: L3('基本笔画：永字八法', 'Basic strokes: 永字八法', '基本笔画：永字八法'),
      lead: L3(
        'Sekiz temel fırça hareketi. 永 karakteri bu hareketlerin çoğunu bir arada gösterdiği için yazı alıştırmalarında kullanılır.',
        'Eight basic brush movements. 永 is used for handwriting practice because it demonstrates most of them together.',
        '八种基本运笔方法。“永”字一个字就包含了大部分笔画，所以常用来练字。'),
      points: [
        { zh: '横', p: 'héng', tr: 'yatay', en: 'horizontal', ex: '一' },
        { zh: '竖', p: 'shù', tr: 'dikey', en: 'vertical', ex: '丨' },
        { zh: '撇', p: 'piě', tr: 'sola çekme', en: 'left-falling', ex: '丿' },
        { zh: '点', p: 'diǎn', tr: 'nokta', en: 'dot', ex: '丶' },
        { zh: '捺', p: 'nà', tr: 'sağa bastırma', en: 'right-falling', ex: '㇏' },
        { zh: '提', p: 'tí', tr: 'yukarı kaldırma', en: 'rising', ex: '㇀' },
        { zh: '折', p: 'zhé', tr: 'kırılma', en: 'turn', ex: '𠃍' },
        { zh: '钩', p: 'gōu', tr: 'kanca', en: 'hook', ex: '亅' },
      ],
      bullets: {
        tr: ['Her vuruşun başı, yönü ve sonu vardır.', 'Yavaş yaz, sonra hızlan: doğru hareket hızla birleşir.'],
        en: ['Every stroke has a start, a direction and an end.', 'Write slowly first, then speed up: correct movement becomes fast.'],
        zh: ['每一笔都有起笔、方向和收笔。', '先慢后快：动作对了，速度自然会上去。'],
      },
    },
    {
      demo: '十',
      kicker: L3('06 · 笔顺 1', '06 · Stroke order 1', '06 · 笔顺 1'),
      title: L3('笔顺规则 1', 'Stroke-order rules 1', '笔顺规则 1'),
      lead: L3('Doğru sıra yazıyı hızlandırır ve karakteri tanınır kılar. En sık kullanılan dört kural:', 'Correct order makes writing faster and characters recognisable. The four most common rules:', '正确的笔顺让书写更快、字形更清楚。最常用的四条规则：'),
      points: [
        { zh: '三', p: 'sān', tr: '从上到下: üstten alta', en: 'Top to bottom', ex: '三' },
        { zh: '川', p: 'chuān', tr: '从左到右: soldan sağa', en: 'Left to right', ex: '川' },
        { zh: '十', p: 'shí', tr: '先横后竖', en: 'Horizontal, then vertical', ex: '十' },
        { zh: '人', p: 'rén', tr: '先撇后捺', en: 'Left-falling, then right-falling', ex: '人' },
      ],
      bullets: {
        tr: ['Kuralı karakterin tamamına uygula; parçaları da aynı sırayla yaz.', 'Yanlış sıra karakteri bozmasa da akıcılığı ve hatırlamayı zayıflatır.'],
        en: ['Apply the rule to the whole character and to each component.', 'A wrong order may still look similar, but it weakens fluency and memory.'],
        zh: ['整字和每个部件都按同样的顺序写。', '笔顺错了字形可能差不多，但书写和记忆会变差。'],
      },
    },
    {
      demo: '国',
      kicker: L3('07 · 笔顺 2', '07 · Stroke order 2', '07 · 笔顺 2'),
      title: L3('笔顺规则 2', 'Stroke-order rules 2', '笔顺规则 2'),
      lead: L3('Çerçeveli ve simetrik karakterlerde sıra değişir. Önce dış, sonra iç; en son kapat.', 'Framed and symmetrical characters follow a different order: outside first, inside next, close last.', '包围结构和对称结构的顺序不同：先外后内，最后封口。'),
      points: [
        { zh: '月', p: 'yuè', tr: '先外后内', en: 'Outside, then inside', ex: '月' },
        { zh: '小', p: 'xiǎo', tr: '先中间后两边', en: 'Middle, then sides', ex: '小' },
        { zh: '国', p: 'guó', tr: '先里头后封口', en: 'Inside, then close', ex: '国' },
        { zh: '犬', p: 'quǎn', tr: '点在最后', en: 'Dot last', ex: '犬' },
      ],
      bullets: {
        tr: ['国: önce 冂 çerçevesi, sonra 玉, en son alt çizgi.', '月: önce sol dikey ve üst, sonra iç çizgiler.'],
        en: ['国: first the 冂 frame, then 玉, then the bottom line closes it.', '月: first the left vertical and top, then the inner lines.'],
        zh: ['国：先写冂，再写玉，最后封口。', '月：先写左边的竖和上边，再写里面的横。'],
      },
    },
    {
      demo: '你',
      kicker: L3('08 · 结构', '08 · Structure', '08 · 结构'),
      title: L3('汉字结构', 'Character structure', '汉字结构'),
      lead: L3('Karakteri parçalara ayırmak ezberi ve yazımı kolaylaştırır. Altı yaygın yapı:', 'Breaking a character into parts makes it easier to remember and write. Six common structures:', '把汉字拆成部件，更容易记和写。六种常见结构：'),
      points: [
        { zh: '独体', tr: 'tek parça', en: 'single body', ex: '人 山 水' },
        { zh: '左右', tr: 'sol-sağ', en: 'left-right', ex: '你 好 明' },
        { zh: '上下', tr: 'üst-alt', en: 'top-bottom', ex: '字 学 男' },
        { zh: '包围', tr: 'çevreleyen', en: 'enclosure', ex: '国 园 回' },
        { zh: '半包围', tr: 'yarı çevre', en: 'semi-enclosure', ex: '这 问 风' },
        { zh: '品字', tr: 'üçlü', en: 'triple', ex: '森 品 晶' },
      ],
      bullets: {
        tr: ['你 = 亻 + 尔; 好 = 女 + 子.', '学 = ⺍ + 冖 + 子: üst, örtü ve alt parça.'],
        en: ['你 = 亻 + 尔; 好 = 女 + 子.', '学 = ⺍ + 冖 + 子: top, cover and bottom.'],
        zh: ['你 = 亻 + 尔；好 = 女 + 子。', '学 = ⺍ + 冖 + 子：上、盖、下三部分。'],
      },
    },
    {
      demo: '河',
      kicker: L3('09 · 部首', '09 · Radicals', '09 · 部首'),
      title: L3('部首：anlam anahtarı', 'Radicals: meaning keys', '部首：意义的钥匙'),
      lead: L3('部首 çoğu zaman anlam hakkında ipucu verir; sözlükte karakteri bulmak için de kullanılır.', 'A radical often hints at meaning and is also used to look characters up in a dictionary.', '部首常常提示意思，也是字典查字的重要工具。'),
      points: [
        { zh: '氵', tr: 'su', en: 'water', ex: '河 海 洗' },
        { zh: '亻', tr: 'insan', en: 'person', ex: '你 他 们' },
        { zh: '口', tr: 'ağız', en: 'mouth', ex: '吃 喝 叫' },
        { zh: '心', tr: 'kalp', en: 'heart', ex: '想 忙 忘' },
        { zh: '艹', tr: 'bitki', en: 'plant', ex: '茶 花 菜' },
        { zh: '木', tr: 'ağaç', en: 'wood', ex: '林 桌 椅' },
        { zh: '讠', tr: 'söz', en: 'speech', ex: '说 话 请' },
      ],
      bullets: {
        tr: ['氵 olan karakterler genelde su, sıvı veya yıkamayla ilgilidir.', '讠 olan karakterler genelde konuşma ve dille ilgilidir.'],
        en: ['Characters with 氵 usually relate to water, liquid or washing.', 'Characters with 讠 usually relate to speech and language.'],
        zh: ['带“氵”的字多和水、液体、洗涤有关。', '带“讠”的字多和说话、语言有关。'],
      },
    },
    {
      demo: '妈',
      kicker: L3('10 · 形声', '10 · Phono-semantic', '10 · 形声'),
      title: L3('形声字：anlam + ses', 'Phono-semantic: meaning + sound', '形声字：形旁 + 声旁'),
      lead: L3('Çince karakterlerin büyük çoğunluğu 形声字. Bir bileşen anlamı, diğeri okunuşa yakın sesi verir.', 'Most Chinese characters are 形声字. One component gives meaning, the other hints at the sound.', '大多数汉字是形声字：一个部件表意，另一个部件提示读音。'),
      points: [
        { zh: '妈', p: 'mā', tr: 'anne = 女 + 马', en: 'mother = 女 + 马', ex: '女 anlam + 马 ses' },
        { zh: '清', p: 'qīng', tr: 'temiz = 氵 + 青', en: 'clear = 氵 + 青', ex: 'su + qing sesi' },
        { zh: '湖', p: 'hú', tr: 'göl = 氵 + 胡', en: 'lake = 氵 + 胡', ex: 'su + hu sesi' },
        { zh: '们', p: 'men', tr: 'çoğul = 亻 + 门', en: 'plural = 亻 + 门', ex: 'insan + men sesi' },
      ],
      bullets: {
        tr: ['Ses her zaman tam aynı değildir; tarihsel ses değişimini hesaba kat.', 'Anlam parçası karakterin hangi anlam alanına ait olduğunu gösterir.'],
        en: ['The sound is not always identical; historical sound change matters.', 'The meaning part shows the semantic field of the character.'],
        zh: ['声旁不一定和今音完全相同，要注意历史音变。', '形旁提示这个字属于哪个意思范围。'],
      },
    },
    {
      demo: '大',
      kicker: L3('11 · Pratik', '11 · Practice', '11 · 练习'),
      title: L3('一起写：temel karakterler', 'Let’s write: basic characters', '一起写：基础汉字'),
      lead: L3('Bir karaktere dokun, büyük ekranda 笔顺 kendiliğinden yazılsın. Sunumda sırayla gösterebilirsin.', 'Tap a character and its stroke order writes itself on the big screen. Use it step by step in class.', '点一个字，大屏上会自动写出笔顺。上课时可以按顺序演示。'),
      points: [
        { zh: '一', p: 'yī', tr: 'bir', en: 'one' }, { zh: '二', p: 'èr', tr: 'iki', en: 'two' },
        { zh: '三', p: 'sān', tr: 'üç', en: 'three' }, { zh: '人', p: 'rén', tr: 'insan', en: 'person' },
        { zh: '大', p: 'dà', tr: 'büyük', en: 'big' }, { zh: '天', p: 'tiān', tr: 'gökyüzü', en: 'sky' },
        { zh: '山', p: 'shān', tr: 'dağ', en: 'mountain' }, { zh: '水', p: 'shuǐ', tr: 'su', en: 'water' },
        { zh: '火', p: 'huǒ', tr: 'ateş', en: 'fire' }, { zh: '日', p: 'rì', tr: 'güneş', en: 'sun' },
        { zh: '月', p: 'yuè', tr: 'ay', en: 'moon' }, { zh: '学', p: 'xué', tr: 'öğrenmek', en: 'study' },
      ],
      bullets: {
        tr: ['Öğrenciler havaya veya masaya parmakla yazsın.', 'Sonra deftere geçsinler; her karakteri üç kez yazsınlar.'],
        en: ['Students write in the air or on the desk with a finger.', 'Then write in the notebook, three times per character.'],
        zh: ['先让学生在空中或桌上用手指写。', '再写到本子上，每个字写三遍。'],
      },
    },
    {
      demo: '学',
      kicker: L3('12 · Özet', '12 · Summary', '12 · 总结'),
      title: L3('Nasıl çalışmalı?', 'How to study', '怎么学？'),
      lead: L3('Karakter öğrenmek ezber değil, parçaları ve mantığı görmektir. Küçük ve düzenli tekrar en etkilisidir.', 'Learning characters is not rote memorisation: see the parts and the logic. Small, regular repetition works best.', '学汉字不是死记硬背，而是看部件和规律。少量、经常复习最有效。'),
      bullets: {
        tr: ['Her gün 5 karakter: oku, anlamını söyle, havaya yaz.', 'Önce iskeleti tanı: 部首 ve bileşenler.', '笔顺 kurallarını uygula; yavaş ve doğru yaz.', 'Karakteri kelime içinde öğren: 学 → 学生, 学习, 学校.', 'HSK 1–3 için ~600 karakter yeterli bir çekirdek.'],
        en: ['Five characters a day: read, say the meaning, write in the air.', 'Learn the skeleton first: radicals and components.', 'Apply the stroke-order rules; write slowly and correctly.', 'Learn characters inside words: 学 → 学生, 学习, 学校.', 'About 600 characters form a solid core for HSK 1–3.'],
        zh: ['每天五个字：读、说意思、空写。', '先认骨架：部首和部件。', '按笔顺规则写，先慢后快。', '把字放在词里学：学 → 学生、学习、学校。', 'HSK 1–3 掌握约 600 个汉字就够了。'],
      },
      points: [
        { zh: '学', p: 'xué', tr: 'öğrenmek', en: 'study' },
        { zh: '生', p: 'shēng', tr: 'öğrenci', en: 'student' },
        { zh: '习', p: 'xí', tr: 'alıştırma', en: 'practice' },
      ],
    },
  ];
  const HZ_PICTO = {
    '日': '<circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="4" fill="currentColor"/>',
    '月': '<path d="M64 16 C42 24 34 44 40 62 C46 79 62 84 76 75 C58 73 48 61 48 47 C48 33 55 23 64 16 Z"/>',
    '山': '<path d="M14 80 L38 32 L50 54 L64 24 L86 80 Z"/>',
    '水': '<path d="M50 14 C43 32 43 52 50 86 M50 30 C36 40 29 54 25 70 M50 44 C64 52 71 66 75 78"/>',
    '人': '<path d="M50 14 C46 38 40 58 22 84 M50 24 C56 44 65 63 80 84"/>',
    '火': '<path d="M50 10 C42 30 33 42 33 56 C33 70 41 80 50 84 C59 80 67 70 67 56 C67 42 58 30 50 10 Z M50 40 C46 52 44 60 44 68"/>',
    '木': '<path d="M50 12 V86 M50 34 L24 58 M50 34 L76 58 M50 56 L26 84 M50 56 L74 84"/>',
    '鱼': '<path d="M16 50 C32 28 60 26 76 50 C60 74 32 72 16 50 Z M76 50 L90 36 L90 64 Z"/><circle cx="36" cy="45" r="3" fill="currentColor"/>',
  };

  const G_BY_ID = new Map(GRAMMAR.map((g) => [g.id, g]));
  const lessonWords = (l) => (l && l.words ? l.words : []).map((s) => byWord.get(s)).filter(Boolean);
  const lessonGrammar = (l) => (l && l.g ? l.g : []).map((id) => G_BY_ID.get(id)).filter(Boolean);
  const isDone = (id) => (P.done || []).includes(id);

  // Language-aware content helpers (lessons / bank / grammar course).
  function glossOf(e) {
    if (!e) return '';
    if (P.lang === 'en') return e.m || e.tr || '';
    if (P.lang === 'zh') return `HSK ${e.l} 级${e.c ? ` · 量词：${e.c}` : ''}`;
    return e.tr || e.m || '';
  }
  function lessonSub(l) {
    if (!l) return '';
    if (P.lang === 'en') return l.en || l.tr || '';
    if (P.lang === 'zh') return '';
    return l.tr || '';
  }
  function lessonGoalText(l) {
    if (!l) return '';
    if (P.lang === 'en') return l.goalEn || l.goal || '';
    if (P.lang === 'zh') return `本课目标：学习「${l.zh}」相关的词语和语法。`;
    return l.goal || '';
  }
  function grammarText(g) {
    if (!g) return '';
    if (P.lang === 'en') return g.en || g.tr || '';
    if (P.lang === 'zh') return '';
    return g.tr || '';
  }
  function grammarPattern(g) {
    if (!g) return '';
    if (P.lang === 'en') return g.patternEn || g.pattern || '';
    if (P.lang === 'zh') return '';
    return g.pattern || '';
  }
  function grammarTitle(g) {
    if (!g) return '';
    if (P.lang === 'en') return g.zhEn || g.zh || '';
    return g.zh || '';
  }
  function grammarPitfall(g) {
    if (!g) return '';
    if (P.lang === 'en') return (g.pitfallsEn && g.pitfallsEn[0]) || '';
    if (P.lang !== 'tr' || !g.pitfalls || !g.pitfalls.length) return '';
    return g.pitfalls[0];
  }
  function exampleText(x) {
    if (!x) return '';
    if (P.lang === 'en') return x.en || x.tr || '';
    return P.lang === 'tr' ? (x.tr || '') : '';
  }
  function dialogText(x) {
    if (P.lang === 'en') return (x && x.en) || '';
    if (P.lang === 'zh') return '';
    return (x && x.tr) || '';
  }
  function lessonMeta(l) {
    const words = lessonWords(l).length;
    const gs = lessonGrammar(l).length;
    const sep = P.lang === 'zh' ? ' · ' : ' · ';
    const tail = l.auto ? T('metaExtra') : T('metaDialog');
    return `${words} ${T('metaWords')}${sep}${gs} ${T('metaGrammar')}${sep}${tail}`;
  }

  let zhVoice = null;
  function speakZh(text) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      if (!zhVoice) zhVoice = synth.getVoices().find((v) => /zh|Chinese|Mandarin/i.test(v.lang + ' ' + v.name)) || null;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.82;
      if (zhVoice) u.voice = zhVoice;
      synth.speak(u);
    } catch (e) { /* speech unavailable */ }
  }

  const GRAMMAR_KEYS = ['把', '被', '了', '过', '着', '的', '得', '地', '比', '是', '有', '在', '吗', '呢', '吧', '都', '也', '和', '因为', '所以', '虽然', '但是', '如果', '就', '才', '再', '又', '越来越', '越', '连', '除了', '只有', '只要', '不但', '而且', '正在', '已经', '刚', '会', '能', '可以', '要', '别', '从', '到', '离', '跟', '给', '对', '每', '一边', '先', '然后', '为', '为了', '关于', '对于', '根据', '其实', '最好', '次', '遍', '趟', '起来', '下去', '出来', '过来', '完', '见', '懂'];

  function grammarMatches(text) {
    const out = [];
    for (const g of GRAMMAR) {
      const runs = g.zh.match(/[\u4e00-\u9fff]+/g) || [];
      let score = 0;
      for (const r of runs) {
        if (text.includes(r)) score = Math.max(score, r.length * 2);
        else if (r.length >= 2 && text.includes(r[0])) score = Math.max(score, 1);
      }
      if (score) out.push({ g, score });
    }
    out.sort((a, b) => b.score - a.score || a.g.l - b.g.l);
    return out.map((x) => x.g);
  }

  function hanWords(text) {
    const found = [];
    const runs = String(text).match(/[\u4e00-\u9fff]+/g) || [];
    for (const run of runs) {
      let i = 0;
      while (i < run.length) {
        let matched = null;
        for (let len = Math.min(6, run.length - i); len >= 1; len--) {
          const sub = run.slice(i, i + len);
          if (byWord.has(sub)) { matched = sub; break; }
        }
        if (matched) { found.push(byWord.get(matched)); i += matched.length; }
        else i += 1;
      }
    }
    return uniqBy(found, (e) => e.s);
  }

  function pinyinWords(text) {
    const out = [];
    for (const t of String(text).split(/[\s,.;:!?，。；：！？、]+/)) {
      const k = normPy(t);
      if (k && byPy.has(k)) out.push(...byPy.get(k));
    }
    const joined = normPy(text);
    if (joined && byPy.has(joined)) out.push(...byPy.get(joined));
    return uniqBy(out, (e) => e.s);
  }

  const STOP = new Set(['ne', 'nedir', 'demek', 'anlam', 'anlami', 'anlamı', 'nasil', 'nasıl', 'denir', 'cince', 'çince', 'mi', 'mı', 'mu', 'mü', 'bir', 'bu', 'su', 'şu', 'o', 've', 'ile', 'icin', 'için', 'var', 'yok', 'what', 'meaning', 'mean', 'means', 'does', 'do', 'in', 'chinese', 'how', 'say', 'the', 'a', 'an', 'is', 'are', 'of', 'to', 'for', 'and', 'word', 'this', 'that']);
  function glossWords(text) {
    const out = [];
    const phrase = String(text).toLowerCase().trim();
    if (byGloss.has(phrase)) out.push(...byGloss.get(phrase));
    for (const t of tokens(text)) if (!STOP.has(t) && byGloss.has(t)) out.push(...byGloss.get(t));
    return uniqBy(out, (e) => e.s);
  }

  // ---------- offline brain ----------
  const MEASURES = ['个', '本', '只', '条', '张', '杯', '件', '双', '间', '位', '名', '口', '块', '辆', '台', '部', '家', '种', '次', '遍', '趟', '层', '段', '封', '句', '声', '页', '斤', '公斤', '米', '岁', '点', '分', '元', '毛', '角', '瓶', '盘', '碗', '把', '支', '根', '棵', '座', '场', '篇', '首', '幅', '朵', '群'];

  function wordCard(e, lang) {
    if (lang === 'en') {
      return `「${e.s}」 ${e.p} — ${e.m || '—'}  (HSK ${e.l})${e.c ? ` · classifier: ${e.c}` : ''}${e.pos ? ` · ${e.pos}` : ''}`;
    }
    if (lang === 'zh') {
      return `「${e.s}」 ${e.p}，HSK ${e.l} 级词语。${e.c ? ` 量词：${e.c}。` : ''}`;
    }
    return `「${e.s}」 ${e.p} — ${e.tr || e.m || '—'}  (HSK ${e.l})${e.c ? ` · ölçü: ${e.c}` : ''}${e.pos ? ` · tür: ${e.pos}` : ''}`;
  }

  function wordCards(list, lang) {
    const cards = list.map((e) => wordCard(e, lang));
    if (cards.length > 1) {
      const head = lang === 'en' ? 'I found several matches:' : lang === 'zh' ? '找到几个：' : 'Birkaç eşleşme buldum:';
      return head + '\n\n' + cards.join('\n\n');
    }
    return cards[0] || '';
  }

  function grammarCard(g, lang) {
    const ex = (g.examples || []).slice(0, 2);
    if (lang === 'en') {
      return `【${grammarTitle(g)}】 HSK ${g.l}\nPattern: ${g.patternEn || g.pattern}\n${g.en || g.tr}\n` +
        ex.map((x) => `• ${x.zh}  ${x.py}`).join('\n') +
        ((g.pitfallsEn && g.pitfallsEn.length) ? `\nNote: ${g.pitfallsEn[0]}` : '');
    }
    if (lang === 'zh') {
      return `【${g.zh}】 HSK ${g.l}\n` +
        ex.map((x) => `• ${x.zh}  ${x.py}`).join('\n');
    }
    return `【${g.zh}】 HSK ${g.l}\nKalıp: ${g.pattern}\n${g.tr}\n` +
      ex.map((x) => `• ${x.zh}  ${x.py}\n  — ${x.tr}`).join('\n') +
      ((g.pitfalls && g.pitfalls.length) ? `\nDikkat: ${g.pitfalls[0]}` : '');
  }

  function correctSentence(input) {
    let out = String(input).trim();
    const notes = [];
    if (/比[^，。！？]*?(很|太|最)/.test(out)) {
      out = out.replace(/(比[^，。！？]*?)(很|太|最)/g, '$1');
      notes.push('「比」 karşılaştırma cümlesinde 很/太/最 kullanılmaz.');
    }
    if (/没[^，。！？]*了/.test(out)) {
      out = out.replace(/(没[^，。！？]*)了/g, '$1');
      notes.push('Olumsuz geçmişte 没 ile 了 birlikte kullanılmaz.');
    }
    if (out.includes('不有')) { out = out.replace(/不有/g, '没有'); notes.push('「有」 olumsuzu 没有 olur, 不有 değil.'); }
    if (/是(很|太|非常|特别)/.test(out)) {
      out = out.replace(/是(很|太|非常|特别)/g, '$1');
      notes.push('Sıfat yükleminde 是 kullanılmaz.');
    }
    if (/[跑走说做写吃喝看听]的(很|不|快|慢|好|早|晚)/.test(out)) {
      out = out.replace(/([跑走说做写吃喝看听])的/g, '$1得');
      notes.push('Fiilden sonra derece tamamlayıcısı 得 gelir.');
    }
    if (/(慢慢|高兴|认真|努力|安静|清楚|热情)的([走跑说做写看听])/.test(out)) {
      out = out.replace(/(慢慢|高兴|认真|努力|安静|清楚|热情)的/g, '$1地');
      notes.push('Fiilden önce zarf eki 地 kullanılır.');
    }
    if (/太[^，。！？]{1,6}$/.test(out) && !out.endsWith('了')) {
      out += '了';
      notes.push('「太 + sıfat + 了」 kalıbında 了 gerekir.');
    }
    if (out.includes('虽然') && !out.includes('但是') && !out.includes('但')) {
      notes.push('虽然 genelde 但是 ile birlikte kullanılır.');
    }
    if (out.includes('如果') && !out.includes('就')) {
      notes.push('如果 cümlesinde sonuç genelde 就 ile bağlanır.');
    }
    const m = out.match(/([一二两三四五六七八九十百千万几]+)([个本只条张杯件双间位名口块辆台部家种次遍趟层段封句声页斤公斤米岁点分元毛角瓶盘碗把支根棵座场篇首幅朵群])([\u4e00-\u9fff]{1,3})/);
    if (m) {
      const num = m[1], clf = m[2], noun = m[3];
      const e = byWord.get(noun);
      if (e && e.c) {
        const cs = String(e.c).split(',').filter(Boolean);
        if (cs.length && !cs.includes(clf)) {
          out = out.replace(num + clf + noun, num + cs[0] + noun);
          notes.push(`「${noun}」 için ölçü sözcüğü ${cs[0]} olmalı.`);
        }
      }
    }
    if (/买[^，。！？]*东西很多/.test(out)) {
      out = out.replace(/买[^，。！？]*东西很多/g, '买了很多东西');
      notes.push('「很多」 nesnenin önüne gelir: 买了很多东西.');
    }
    if (out.includes('很很')) { out = out.replace(/很很/g, '很'); notes.push('İki 很 üst üste kullanılmaz.'); }
    if (out.includes('把') && /把[^，。！？]*[放拿写吃喝看做买开送给][。！？]?$/.test(out)) {
      notes.push('把 cümlesinde fiilden sonra 了/在/到/完/好 gibi bir tamamlayıcı gerekir.');
    }
    return { out, notes: uniq(notes) };
  }

  // ---------- site guide: the offline brain knows every feature of 鱼课堂 ----------
  let navFn = null;
  function setNavigator(fn) { navFn = typeof fn === 'function' ? fn : null; }

  function siteFacts() {
    const KP = (typeof window !== 'undefined' && window.KP) || null;
    const C = (KP && KP.CONFIG) || {};
    const PC = C.pearls || {}, KC = C.pack || {}, FC = C.food || {}, RC = C.review || {};
    const defRar = [
      { id: 'bronze', tr: 'Bronz', en: 'Bronze', zh: '青铜', weight: 45 },
      { id: 'silver', tr: 'Gümüş', en: 'Silver', zh: '白银', weight: 27 },
      { id: 'gold', tr: 'Altın', en: 'Gold', zh: '黄金', weight: 15 },
      { id: 'jade', tr: 'Yeşim', en: 'Jade', zh: '翡翠', weight: 9 },
      { id: 'diamond', tr: 'Elmas', en: 'Diamond', zh: '钻石', weight: 4 },
    ];
    const f = {
      pearls: null, cardsOwned: null, cardsTotal: VOCAB.length || 978, due: null, daily: null, fishOwned: null, fishTotal: 39,
      rar: (KP && Array.isArray(KP.RARITIES) && KP.RARITIES.length) ? KP.RARITIES : defRar,
      pear: { lesson: PC.lesson || 20, grammar: PC.grammar || 5, word: PC.word || 2, dailyGoal: PC.dailyGoal || 30 },
      pack: { size: KC.size || 5, price: KC.price || 100, guarantee: KC.guarantee || 'silver' },
      food: { price: FC.price || 60, base: FC.base || 8, levels: FC.levels || [0, 40, 100, 180, 280, 400] },
      review: { maxLevel: RC.maxLevel || 5, session: RC.session || 10, intervals: RC.intervals || [0, 1, 3, 7, 16, 35] },
      holoMax: (C.cards && C.cards.holoMax) || 10,
      dupBase: (C.fish && C.fish.duplicateBase) || 20,
      levels: { 1: 0, 2: 0, 3: 0 },
      grammar: GRAMMAR.length, lessons: LESSONS.length, lessonsWithDialog: LESSONS.filter((l) => l && Array.isArray(l.dialog) && l.dialog.length).length,
      hskLevel: P.level,
    };
    for (const e of VOCAB) if (f.levels[e.l] != null) f.levels[e.l] += 1;
    try {
      if (KP && KP.profile && KP.profile.load) {
        const p = KP.profile.load();
        f.pearls = p.pearls || 0;
        if (KP.profile.dailyInfo) f.daily = KP.profile.dailyInfo(p);
        f.fishOwned = Object.keys(p.fish || {}).filter((id) => p.fish[id]).length;
      }
    } catch (e) { /* storage unavailable */ }
    try {
      if (KP && KP.cards && KP.cards.summary) {
        const sum = KP.cards.summary();
        if (sum) { f.cardsOwned = sum.owned || 0; f.cardsTotal = sum.total || f.cardsTotal; }
      }
    } catch (e) { /* storage unavailable */ }
    try { if (KP && KP.review && KP.review.dueCount) f.due = KP.review.dueCount(); } catch (e) { /* storage unavailable */ }
    try {
      const sp = window.YU && window.YU.fish && window.YU.fish.SPECIES;
      if (Array.isArray(sp) && sp.length) f.fishTotal = sp.length;
    } catch (e) { /* bridge not ready */ }
    return f;
  }

  const GAME_NAMES = {
    meaning: { tr: 'Anlamı seç', en: 'Pick the meaning', zh: '选释义' },
    pinyin: { tr: 'Pinyin seç', en: 'Pick the pinyin', zh: '选拼音' },
    reverse: { tr: 'Ters çevir', en: 'Reverse', zh: '看义选字' },
    survival: { tr: 'Hayatta kal', en: 'Survival', zh: '生存模式' },
    daily: { tr: 'Günlük görev', en: 'Daily challenge', zh: '每日挑战' },
    memory: { tr: 'Hafıza', en: 'Memory', zh: '记忆配对' },
    hunt: { tr: 'Kelime avı', en: 'Character hunt', zh: '找汉字' },
    fillblank: { tr: 'Boşluk doldurma', en: 'Fill in the blank', zh: '填空' },
  };

  const SITE_TOPICS = [
    {
      id: 'ai',
      re: /\bai\b|yapay zeka|çevrimdışı|cevrimdisi|offline|internet|gemini|openai|anthropic|claude|api key|sen kimsin|kimsin|who are you|你是谁|离线|人工智能/,
      say: (l, f) => l === 'en'
        ? `I am Teacher Yu (鱼老师), an offline assistant that works without internet. I know HSK 1–3 words (${f.cardsTotal}), ${f.grammar} grammar points, sentence correction, pinyin/classifiers/examples — and every feature of this site: card album, pearls, packs, fish food, flashcard review, daily goal, lessons, quizzes, word mini games, fish games, tank, settings and backups. Without internet I still answer from this offline brain; you can optionally connect Gemini, an OpenAI-compatible API or Anthropic in 鱼老师 → AI settings, and it falls back to offline if the connection fails. Try short commands: "open my album", "buy a pack", "review flashcards", "open games".`
        : l === 'zh'
          ? `我是鱼老师，一个不需要网络的离线 AI 助手。我熟悉 HSK 1–3 的 ${f.cardsTotal} 个词语、${f.grammar} 个语法点、改句、拼音/量词/例句，也熟悉本站所有功能：卡册、珍珠、卡包、鱼食、闪卡复习、每日目标、课程、练习、词语小游戏、声调/听力小游戏、鱼缸、设置和数据备份。没有网络我也能用这个离线大脑回答；也可以在「鱼老师 → AI 设置」里接入 Gemini、OpenAI 兼容 API 或 Anthropic，连接失败会自动回到离线模式。可以试试短命令：“打开卡册”“买卡包”“复习闪卡”“打开游戏”。`
          : `Ben 鱼老师, internetsiz de çalışan çevrimdışı bir asistanım. HSK 1–3 kelimelerini (${f.cardsTotal}), ${f.grammar} gramer noktasını, cümle düzeltmeyi, pinyin/ölçü sözcüğü/örnek sormayı ve sitenin tüm özelliklerini bilirim: kart albümü, inciler, paketler, balık yemi, flashcard tekrarı, günlük hedef, dersler, alıştırmalar, kelime mini oyunları, balık oyunları, akvaryum, ayarlar ve yedekleme. İnternet olmadan da bu çevrimdışı beyinden yanıt veririm; istersen 鱼老师 → AI Ayarları'ndan Gemini, OpenAI uyumlu bir API veya Anthropic bağlayabilirsin, bağlantı kurulamazsa otomatik olarak çevrimdışına dönerim. Kısa komutlar dene: "kart albümünü aç", "paket al", "kartları tekrar et", "oyunları aç".`,
    },
    {
      id: 'scope',
      re: /hsk ?[4-6]|kapsam|scope|kaç kelime|kelime sayısı|kaç tane kelime|how many words|which levels|hangi seviye|hangi kelimeler|词汇量|多少词|哪些级别|hsk nedir/,
      say: (l, f) => l === 'en'
        ? `This site covers only HSK 1–3: ${f.cardsTotal} words (HSK 1: ${f.levels[1]}, HSK 2: ${f.levels[2]}, HSK 3: ${f.levels[3]}), ${f.grammar} grammar points and ${f.lessons} vocabulary lessons. HSK 4–6 words and outside dictionaries are not included.`
        : l === 'zh'
          ? `本站只包含 HSK 1–3：${f.cardsTotal} 个词语（HSK 1：${f.levels[1]}，HSK 2：${f.levels[2]}，HSK 3：${f.levels[3]}）、${f.grammar} 个语法点、${f.lessons} 节词语课。没有 HSK 4–6 或站外词典的内容。`
          : `Bu sitede yalnızca HSK 1–3 var: ${f.cardsTotal} kelime (HSK 1: ${f.levels[1]}, HSK 2: ${f.levels[2]}, HSK 3: ${f.levels[3]}), ${f.grammar} gramer noktası ve ${f.lessons} kelime dersi. HSK 4–6 kelimeleri ve sözlük dışı içerik yok.`,
    },
    {
      id: 'status',
      re: /durumum|ilerlemem|ilerleme|kaç incim var|kaç kartım var|kaç balığım|my progress|my status|how many (?:cards|pearls|fish) do i have|我的进度|我有多少|我的卡册有/,
      say: (l, f) => {
        const parts = [];
        if (f.pearls != null) parts.push(l === 'en' ? `${f.pearls} pearls` : l === 'zh' ? `${f.pearls} 珍珠` : `${f.pearls} inci`);
        if (f.cardsOwned != null) parts.push(l === 'en' ? `${f.cardsOwned} / ${f.cardsTotal} word cards` : l === 'zh' ? `${f.cardsOwned} / ${f.cardsTotal} 张词语卡` : `${f.cardsOwned} / ${f.cardsTotal} kelime kartı`);
        if (f.due != null) parts.push(l === 'en' ? `${f.due} cards due for review` : l === 'zh' ? `${f.due} 张卡等待复习` : `${f.due} kart tekrar bekliyor`);
        if (f.daily) parts.push(l === 'en' ? `daily goal ${f.daily.count}/${f.daily.goal}${f.daily.claimed ? ' ✓' : ''}` : l === 'zh' ? `每日目标 ${f.daily.count}/${f.daily.goal}${f.daily.claimed ? ' ✓' : ''}` : `günlük hedef ${f.daily.count}/${f.daily.goal}${f.daily.claimed ? ' ✓' : ''}`);
        if (f.fishOwned != null) parts.push(l === 'en' ? `${f.fishOwned} fish species in the tank` : l === 'zh' ? `鱼缸里有 ${f.fishOwned} 种鱼` : `akvaryumda ${f.fishOwned} balık türü`);
        const lead = l === 'en' ? 'Your progress right now: ' : l === 'zh' ? '你现在的进度：' : 'Şu anki durumun: ';
        const tail = l === 'en' ? ' Ask me how to earn pearls, open packs or review cards.' : l === 'zh' ? '可以问我怎么赚珍珠、开卡包或复习卡片。' : ' İnci kazanmayı, paket açmayı veya kart tekrarını sorabilirsin.';
        return lead + parts.join(l === 'zh' ? '，' : ', ') + '.' + tail;
      },
    },
    {
      id: 'pack',
      re: /\bpaket|\bpack|booster|卡包|抽卡|开包|kart aç(?!ık)|kart (?:kazan|kazanılır|kazanilir|çıkar|çıkarılır|cikar|nasıl alınır|nasıl kazanılır)|how (?:do i |to )?get (?:word )?cards|卡片怎么/,
      say: (l, f) => l === 'en'
        ? `A card pack costs ${f.pack.price} pearls and gives ${f.pack.size} word cards; at least one is Silver or better. Cards are weighted to your study level: your current HSK level gets 60%, the neighbouring levels 25% and 15%. Every copy is added at once, so a 5th copy fuses to the next rarity. Open it in Card Album → Pack (or say "open pack"). Packs are bought only with pearls; lessons and quizzes never give packs.${f.pearls != null ? ` You have ${f.pearls} pearls now.` : ''}`
        : l === 'zh'
          ? `卡包 ${f.pack.price} 珍珠一包，共 ${f.pack.size} 张词语卡，至少 1 张是白银或更高。卡片按学习等级加权：当前 HSK 等级 60%，相邻等级 25% 和 15%。每张副本立即加入，第 5 张会合成到下一稀有度。在「我的卡册 → 卡包」打开（或说“买卡包”）。卡包只能用珍珠购买；课程和练习不会直接送卡包。${f.pearls != null ? `你现在有 ${f.pearls} 珍珠。` : ''}`
          : `Kart paketi ${f.pack.price} inciye ${f.pack.size} kelime kartı verir; en az 1 kart Gümüş veya üstüdür. Kartlar çalıştığın seviyeye göre ağırlıklı seçilir: bulunduğun HSK seviyesi %60, komşu seviyeler %25 ve %15. Her kopya anında eklenir; 5. kopya bir üst nadirliğe birleşir. Kart Albümüm → Kart paketi'nden açabilirsin (ya da "paket al" de). Paketler yalnızca incilerle alınır; dersler ve testler paket vermez.${f.pearls != null ? ` Şu an ${f.pearls} incin var.` : ''}`,
    },
    {
      id: 'fusion',
      re: /birleş|birlestir|birleştir|fusion|fuse|kopya|duplicate|tekrar kart|fazla kopya|holo|parıltı|parilti|合成|重复|副本|闪度/,
      say: (l, f) => l === 'en'
        ? `Every 5 copies of the same word fuse into one card of the next rarity: Bronze → Silver → Gold → Jade → Diamond. Diamond is the top rarity: each extra copy after that raises the holo tier by +1, up to ✦${f.holoMax}. Copies are added as soon as they come out of a pack; nothing is lost.`
        : l === 'zh'
          ? `同一个词的每 5 张副本会合成一张更高稀有度的卡：青铜 → 白银 → 黄金 → 翡翠 → 钻石。钻石是最高稀有度，之后每多一张副本，闪度（holo）就 +1，最高 ✦${f.holoMax}。副本在卡包开出时立即加入，不会丢失。`
          : `Aynı kelimeden her 5 kopya bir üst nadirliğe birleşir: Bronz → Gümüş → Altın → Yeşim → Elmas. Elmas en üst nadirliktir; ondan sonraki her fazla kopya parıltı (holo) seviyesini +1 artırır, en çok ✦${f.holoMax}. Kopyalar paketten çıktığı anda eklenir, hiçbir şey kaybolmaz.`,
    },
    {
      id: 'rarities',
      re: /nadirlik|rarity|rarities|稀有度|(?:bronz|gümüş|gumus|altın|yeşim|yesim|elmas|bronze|silver|gold|jade|diamond|青铜|白银|黄金|翡翠|钻石)[^]{0,24}(?:nadirlik|çerçeve|cerceve|kart|paket|şans|oran|yüzde|kaç|稀有|卡|边框|概率)|(?:nadirlik|çerçeve|cerceve|kart|paket)[^]{0,16}(?:bronz|gümüş|gumus|altın|yeşim|yesim|elmas|bronze|silver|gold|jade|diamond|青铜|白银|黄金|翡翠|钻石)/,
      say: (l, f) => {
        const rn = (r) => l === 'en' ? r.en : l === 'zh' ? r.zh : r.tr;
        const list = f.rar.map((r) => `${rn(r)} %${r.weight}`).join(', ');
        return l === 'en'
          ? `There are five rarities: ${list}. A pack has ${f.pack.size} cards with at least one Silver+. Five copies of a card fuse into the next rarity; extra Diamond copies raise the holo tier (max ✦${f.holoMax}). Rarity is only cosmetic — the flashcard review never uses it.`
          : l === 'zh'
            ? `稀有度共五种：${list}。每包 ${f.pack.size} 张，至少 1 张白银或更高。5 张相同副本合成到下一稀有度；钻石的多余副本提升闪度（最高 ✦${f.holoMax}）。稀有度只影响外观，闪卡复习完全不看稀有度。`
            : `Beş nadirlik var: ${list}. Bir pakette ${f.pack.size} kart olur ve en az 1 tanesi Gümüş veya üstüdür. 5 aynı kopya bir üst nadirliğe birleşir; Elmas'ta fazla kopyalar parıltı seviyesini artırır (en çok ✦${f.holoMax}). Nadirlik yalnızca görünümdür; flashcard tekrarı nadirliğe hiç bakmaz.`;
      },
    },
    {
      id: 'daily',
      re: /günlük (hedef|goal|bonus|ödül|doğru)|daily (goal|bonus|streak)|每日目标|每日奖励|每天.*正确|günlük hedef/,
      say: (l, f) => {
        const now = f.daily ? (l === 'en' ? ` Today: ${f.daily.count}/${f.daily.goal}${f.daily.claimed ? ' ✓' : ''}.` : l === 'zh' ? ` 今天：${f.daily.count}/${f.daily.goal}${f.daily.claimed ? ' ✓' : ''}。` : ` Bugün: ${f.daily.count}/${f.daily.goal}${f.daily.claimed ? ' ✓' : ''}.`) : '';
        return l === 'en'
          ? `Daily goal: give ${f.pear.dailyGoal} correct answers in a day to earn +${f.pear.dailyGoal} pearls (once per day). Correct answers count from lesson quizzes, vocabulary/grammar practice, word mini games and flashcards.${now} Separately, the "Daily challenge" mini game asks 10 mixed questions once a day; finish all 10 for +50 pearls.`
          : l === 'zh'
            ? `每日目标：一天内答对 ${f.pear.dailyGoal} 题，获得 +${f.pear.dailyGoal} 珍珠（每天一次）。答对题数来自课文练习、词语/语法练习、词语小游戏和闪卡。${now} 另外，“每日挑战”小游戏每天一次 10 道混合题，全部答完 +50 珍珠。`
            : `Günlük hedef: bir günde ${f.pear.dailyGoal} doğru cevap verince +${f.pear.dailyGoal} inci kazanırsın (günde bir kez). Doğru cevaplar ders quizlerinden, kelime/gramer alıştırmalarından, kelime mini oyunlarından ve flashcard'lardan sayılır.${now} Ayrıca "Günlük görev" mini oyunu günde bir kez 10 karışık soru sorar; 10'unu da cevaplayınca +50 inci gelir.`;
      },
    },
    {
      id: 'food',
      re: /\bbalık yemi\b|\bbalik yemi\b|\byem\b|fish food|feed (?:the )?fish|balık besle|balik besle|balığı besle|\bbesle\b|\bxp\b|balık seviye|fish level|seviye atla|鱼食|喂鱼|鱼等级/,
      say: (l, f) => {
        const lv = f.food.levels.join(' / ');
        const scale = [f.dupBase, Math.round(f.dupBase * 0.8), Math.round(f.dupBase * 0.6), Math.round(f.dupBase * 0.5)].join('/');
        return l === 'en'
          ? `Fish food costs ${f.food.price} pearls and gives +${f.food.base} XP to the fish you choose. Duplicate copies of the same fish give more XP, shrinking each time: ${scale} (first duplicate ${f.dupBase}); that is why duplicates are the main way to level a fish and food is the smaller boost. Level thresholds (total XP): ${lv}, i.e. six levels (Level 1–${f.food.levels.length}). Feed fish in Card Album → Fish food.`
          : l === 'zh'
            ? `鱼食 ${f.food.price} 珍珠一份，给选中的鱼 +${f.food.base} XP。同一种鱼的重复卡给的 XP 更多，但会递减：${scale}（第一张重复 +${f.dupBase}）；所以重复卡是升级的主要方式，鱼食只是较小的补充。等级门槛（累计 XP）：${lv}，共 ${f.food.levels.length} 级（1–${f.food.levels.length} 级）。在「我的卡册 → 鱼食」喂鱼。`
            : `Balık yemi ${f.food.price} inciye alınır ve seçtiğin balığa +${f.food.base} XP verir. Aynı balığın tekrar kopyaları daha çok XP verir ama her seferinde azalır: ${scale} (ilk tekrar +${f.dupBase}); bu yüzden tekrarlar seviye atlamanın ana yolu, yem ise daha küçük bir destektir. Seviye eşikleri (toplam XP): ${lv}, yani ${f.food.levels.length} seviye (Seviye 1–${f.food.levels.length}). Yemi Kart Albümüm → Balık yemi panelinden verebilirsin.`;
      },
    },
    {
      id: 'fishgames',
      re: /balık oyun|balik oyun|balık tut|balık kart|fish (?:game|card|fishing)|tone fishing|ton balığı|ton baligi|sesi yakala|listen & net|farkı bul|farkı bul|hanzi ninja|ninja|akvaryum|my tank|fish tank|鱼缸|钓鱼|声调钓鱼|听声捞鱼|找不同|汉字忍者|鱼卡/,
      say: (l, f) => l === 'en'
        ? `Fish games (Games hub): Tone fishing (say the tone — with microphone or demo sounds — to catch fish), Listen & net (catch the fish with the tone you hear), Net initials & finals (pinyin initials/finals), Spot the odd one (find the fish with a different tone) and Hanzi Ninja (draw the character in the right stroke order to split the money pouch). These pay fish cards: ${f.fishTotal} species in 5 rarities (Bronze → Diamond); streaks raise rare odds. Fish cards are a separate collection from word cards. Your tank ("My tank") shows the species you own; you can feed fish there/fish food panel with pearls to raise their level. For pearls and word cards use Word mini games and the album.`
        : l === 'zh'
          ? `鱼类小游戏（“小游戏”页面）：声调钓鱼（用麦克风或示范声音读声调钓鱼）、听声捞鱼（按听到的声调捞鱼）、声母韵母捞鱼（拼音声母/韵母）、找不同（找出声调不同的鱼）、汉字忍者（按正确笔顺画汉字劈开钱袋）。这些游戏奖励鱼卡：${f.fishTotal} 种鱼、5 种稀有度（青铜→钻石），连击会提高稀有卡概率。鱼卡和词语卡是两套不同的收藏。“我的鱼缸”里可以看已有鱼种；“鱼食”面板可以用珍珠喂鱼升级。想赚珍珠和词语卡请玩词语小游戏和卡册。`
          : `Balık oyunları (Oyunlar): Ton balığı (mikrofonla ya da örnek sesle ton söyleyip balık tutma), Sesi yakala (duyduğun tonun balığını yakala), İnsüz ve ünlü yakala (pinyin başlangıç/sonları), Farkı bul (tonu farklı balığı bul) ve 汉字忍者 (hanziyi doğru vuruş sırasıyla çizip para kesesini böl). Bunlar balık kartı verir: ${f.fishTotal} tür, 5 nadirlik (Bronz → Elmas); seriler nadir kart şansını artırır. Balık kartları kelime kartlarından ayrı bir koleksiyondur. Akvaryumum'da sahip olduğun türleri görürsün; balık yemi panelinden incilerle balıkları besleyip seviye atlatabilirsin. İnci ve kelime kartı için Kelime Oyunları ile kart albümünü kullan.`,
    },
    {
      id: 'wordgames',
      re: /kelime oyun|kelime mini|word mini|word game|mini oyun|oyun merkezi|oyunlar(?:ı)? (?:nasıl|neler|nedir|sayfası|aç|neden)|günlük görev|daily (?:challenge|game)|每日挑战|(?:hafıza|memory)[^]{0,12}(?:oyun|game|配对|pair)|(?:oyun|game|配对)[^]{0,12}(?:hafıza|memory)|kelime avı|kelime avi|character hunt|word hunt|boşluk doldurma|fill in the blank|fillblank|hayatta kal(?:ma)?[^]{0,16}(?:oyun|mod|nasıl|süre|kaç)|(?:oyun|mod|nasıl)[^]{0,12}hayatta kal|survival|词语游戏|词语小游戏|小游戏|记忆配对|找汉字|填空|生存模式/,
      say: (l, f) => l === 'en'
        ? `Word mini games (in the Games hub): 8 modes — Pick the meaning, Pick the pinyin, Reverse (meaning → characters), Survival (the timer shrinks to 3 s), Daily challenge (10 mixed questions once a day, +50 pearls), Memory (6 pairs), Character hunt (find the right character among look-alikes from the pinyin) and Fill in the blank (sentences from lesson dialogues). They use HSK 1–3 words: 10 questions, 3 lives, 15 s per question. Each correct answer pays 3 pearls on HSK 1, 4 on HSK 2, 6 on HSK 3; after a 3-answer streak each correct one adds +1/+1/+2. Wrong answers cost no pearls; questions show the card you own (with its rarity frame) and correct answers count toward the daily goal.`
        : l === 'zh'
          ? `词语小游戏（在“小游戏”页面）：共 8 种——选释义、选拼音、看义选字、生存模式（时间随答对缩短，最少 3 秒）、每日挑战（每天一次 10 道混合题，+50 珍珠）、记忆配对（6 对）、找汉字（根据拼音在相似字中找出正确汉字）、填空（课文对话中的句子）。使用 HSK 1–3 词语：10 题，3 条命，每题 15 秒。答对一题：HSK 1 得 3 珍珠、HSK 2 得 4、HSK 3 得 6；连续答对 3 题后每题再 +1/+1/+2。答错不扣珍珠；题目会显示你拥有的卡片（带稀有度边框），答对计入每日目标。`
          : `Kelime Oyunları (Oyunlar sayfasında): 8 mod — Anlamı seç, Pinyin seç, Ters çevir (anlamdan karaktere), Hayatta kal (süre her doğruda kısalır, en az 3 sn), Günlük görev (günde bir 10 karışık soru, +50 inci), Hafıza (6 çift), Kelime avı (pinyin'den benzer karakterler arasında doğruyu bulma) ve Boşluk doldurma (ders diyaloglarından cümleler). HSK 1–3 kelimeleriyle oynanır: 10 soru, 3 can, soru başına 15 sn. Her doğru cevap HSK 1'de 3, HSK 2'de 4, HSK 3'te 6 inci; 3'lük seriden sonra her doğruya +1/+1/+2 bonus. Yanlış cevap inci kaybettirmez; sorularda sahip olduğun kart (nadirlik çerçevesiyle) görünür ve doğrular günlük hedefe sayılır.`,
    },
    {
      id: 'review',
      re: /flash ?card|tekrar (et|bölüm|sistemi|aralı|sırası)|tekrar nedir|kart (çevir|çevirme)|kartları çevir|ustalık|mastery|srs|ezber|flip|复习|闪卡|掌握|间隔/,
      say: (l, f) => {
        const now = f.due != null ? (l === 'en' ? ` Right now ${f.due} cards are due.` : l === 'zh' ? ` 现在有 ${f.due} 张卡待复习。` : ` Şu an ${f.due} kart tekrar bekliyor.`) : '';
        return l === 'en'
          ? `The review section ("Cards") is a flashcard: you first see the card you own (plain paper if not owned), click/tap it to flip in 3D and see the meaning, pinyin, hanzi, mastery stars and next review date. Mastery has 6 levels (0–5 stars): a correct answer raises the level by +1, a wrong one drops it by −1 and makes the card due immediately. Intervals in days for levels 0–5: ${f.review.intervals.join(' / ')}. One session is ${f.review.session} cards: all due cards first (oldest first), then fresh words from your current HSK level. Rarity and mastery are independent tracks — the review never looks at rarity.${now}`
          : l === 'zh'
            ? `复习区（“卡片”）是闪卡：先看到你拥有的卡（没有卡时是素纸卡），点击后 3D 翻转，背面显示释义、拼音、汉字、掌握星星和下次复习时间。掌握度 0–5 级（星星）：答对 +1 级，答错 −1 级并立刻重新到期。0–5 级的间隔（天）：${f.review.intervals.join(' / ')}。每次复习 ${f.review.session} 张：先复习所有到期的卡（最早到期优先），再从当前 HSK 等级补新词。稀有度和掌握度互不相关——复习完全不看稀有度。${now}`
            : `Tekrar bölümü ("Kartlar") bir flashcard'dır: önce sahip olduğun kartı görürsün (kartın yoksa sade kâğıt), tıklayınca 3B dönüşle arkası açılır: anlam, pinyin, hanzi, ustalık yıldızları ve sıradaki tekrar tarihi. Ustalık 6 seviyedir (0–5 yıldız): doğru cevap seviyeyi +1 yükseltir, yanlış −1 düşürür ve kartı hemen tekrar sırasına sokar. 0–5. seviyeler için gün cinsinden aralıklar: ${f.review.intervals.join(' / ')}. Bir oturum ${f.review.session} karttır: önce tüm gecikmiş kartlar (en eski önce), sonra bulunduğun HSK seviyesinden yeni kelimeler gelir. Nadirlik ile ustalık ayrı yollardır — tekrar sistemi nadirliğe hiç bakmaz.${now}`;
      },
    },
    {
      id: 'hanzi',
      re: /hanzi|汉字|笔顺|vuruş|vurus|stroke|radikal|六书|slayt|karakter (nasıl|öğren|yaz)/,
      say: (l, f) => l === 'en'
        ? `Hanzi Teaching (鱼老师 → Hanzi Teaching): tap a character and its strokes write themselves in order; there are replay, pause, speed, previous/next and full-screen presentation controls. The Hanzi Course is a 12-slide presentation on hanzi history, the six script types (六书), basic strokes, stroke-order rules, structure and radicals. Stroke data covers every character used by the ${f.cardsTotal} HSK 1–3 words. Searching works with character, pinyin or meaning.`
        : l === 'zh'
          ? `汉字教学（鱼老师 → 汉字教学）：点一个字，笔画会按笔顺自动写出来；有重播、暂停、速度、上一个/下一个和全屏演示。汉字课是 12 张幻灯片，讲汉字历史、六书、基本笔画、笔顺规则、结构和部首。${f.cardsTotal} 个 HSK 1–3 词语用到的每个字都有笔顺数据，可按汉字、拼音或释义搜索。`
          : `Hanzi Öğretimi (鱼老师 → Hanzi Öğretimi): bir karaktere dokununca vuruşları sırayla kendiliğinden yazılır; tekrar oynat, duraklat, hız, önceki/sonraki ve tam ekran sunum düğmeleri var. Hanzi Dersi 12 slaytlık bir sunumdur: hanzi tarihi, 六书 (altı yazı türü), temel vuruşlar, vuruş sırası kuralları, yapı ve radikaller. ${f.cardsTotal} HSK 1–3 kelimesindeki her karakterin vuruş verisi vardır; karakter, pinyin veya anlamla arayabilirsin.`,
    },
    {
      id: 'grammar',
      re: /gramer|grammar|语法|dilbilgisi/,
      say: (l, f) => l === 'en'
        ? `Grammar Course (鱼老师 → Grammar Course): ${f.grammar} HSK 1–3 points grouped by level. Each point has a pattern, an explanation in your language, examples with pinyin that you can listen to (🔊) and common pitfalls. Reading a point for the first time earns +${f.pear.grammar} pearls. Grammar practice gives a 5-question round and wrong answers are saved in the mistake notebook.`
        : l === 'zh'
          ? `语法课程（鱼老师 → 语法课程）：${f.grammar} 个 HSK 1–3 语法点，按等级分组。每个语法点有句型、所选语言的解释、带拼音的例句（可点 🔊 听）和常见错误提示。第一次看一个语法点 +${f.pear.grammar} 珍珠。语法练习每次 5 题，错题会自动记在错题本。`
          : `Gramer Kursu (鱼老师 → Gramer Kursu): ${f.grammar} HSK 1–3 gramer noktası seviyeye göre gruplu. Her noktada kalıp, seçtiğin dilde açıklama, pinyinli örnekler (🔊 ile dinlenebilir) ve sık hatalar var. Bir noktayı ilk kez okumak +${f.pear.grammar} inci kazandırır. Gramer alıştırması 5 soruluk turdur; yanlışlar yanlış defterine kaydedilir.`,
    },
    {
      id: 'learn',
      re: /pinyin (ders|class|lesson|course|课堂)|拼音课堂|拼音课|\bdersler\b|lessons|kelime ders|vocab lesson|课程|课堂|nasıl öğren|nereden başla|çalışma (?:plan|program)|study plan/,
      say: (l, f) => l === 'en'
        ? `Learning paths: 1) Pinyin class (home): a o e, the four tones, initials, finals and pinyin lessons — some use the microphone, some only listening. 2) 鱼老师 HSK: ${f.lessons} vocabulary lessons (words → grammar → dialogue → short practice), ${f.grammar} grammar points, a ${f.cardsTotal}-word dictionary, hanzi stroke teaching, ${f.lessonsWithDialog} lessons with dialogues, 5-question vocabulary/grammar practice and chat. Lessons and quizzes give pearls only (lesson +${f.pear.lesson} first time, grammar point +${f.pear.grammar}, new word +${f.pear.word}) — never packs or fish cards.`
        : l === 'zh'
          ? `学习路径：1）拼音课堂（首页）：a o e、四个声调、声母、韵母和拼音课——有的需要麦克风，有的只练听力。2）鱼老师 HSK：${f.lessons} 节词语课（生词 → 语法 → 对话 → 小练习）、${f.grammar} 个语法点、${f.cardsTotal} 词的词库、汉字笔顺教学、${f.lessonsWithDialog} 节带对话的课、5 题词语/语法练习和聊天。课程和练习只给珍珠（第一次完成课程 +${f.pear.lesson}，语法点 +${f.pear.grammar}，新词 +${f.pear.word}），不给卡包或鱼卡。`
          : `Öğrenme yolları: 1) 拼音课堂 (ana sayfa): a o e, dört ton, ünsüzler, ünlüler ve pinyin dersleri — bazıları mikrofon ister, bazıları yalnızca dinleme. 2) 鱼老师 HSK: ${f.lessons} kelime dersi (kelime → gramer → diyalog → kısa alıştırma), ${f.grammar} gramer noktası, ${f.cardsTotal} kelimelik sözlük, hanzi vuruş sırası öğretimi, ${f.lessonsWithDialog} diyaloglu ders, 5 soruluk kelime/gramer alıştırmaları ve sohbet. Dersler ve testler yalnızca inci verir (ilk ders +${f.pear.lesson}, gramer noktası +${f.pear.grammar}, yeni kelime +${f.pear.word}); asla paket veya balık kartı vermez.`,
    },
    {
      id: 'album',
      re: /albüm|album|kart alb|kartlar|kartlarım|koleksiyon|çerçeve|cerceve|sade kart|kilitli|卡册|卡片|收藏|收集|卡面/,
      say: (l, f) => l === 'en'
        ? `My Card Album (我的卡册) holds all ${f.cardsTotal} HSK 1–3 words (HSK 1: ${f.levels[1]}, HSK 2: ${f.levels[2]}, HSK 3: ${f.levels[3]}). No card is locked or dimmed: every word always shows hanzi and pinyin. A word without a card is plain paper with no frame; a word you own gets a rarity frame (Bronze, Silver, Gold, Jade, Diamond), holo effects and a copy count. Hover tilts the card and sparkles follow; clicking opens the enlarged card with meaning, traditional form, classifier and mastery. Meaning is shown in the current UI language. Pack, fish food, review and data backup are in the album header; you can filter by HSK level.${f.cardsOwned != null ? ` You have ${f.cardsOwned}/${f.cardsTotal} cards.` : ''}`
        : l === 'zh'
          ? `我的卡册里有全部 ${f.cardsTotal} 个 HSK 1–3 词语（HSK 1：${f.levels[1]}，HSK 2：${f.levels[2]}，HSK 3：${f.levels[3]}）。卡片不会锁定或变暗：每个词始终显示汉字和拼音。没有卡时是素纸卡、没有边框；拥有的卡会显示稀有度边框（青铜、白银、黄金、翡翠、钻石）、闪卡效果和副本数。悬停时卡片倾斜并跟随闪光，点击打开大卡看释义、繁体、量词和掌握度，释义使用当前界面语言。卡册顶部有卡包、鱼食、复习和数据备份按钮，可按 HSK 等级筛选。${f.cardsOwned != null ? ` 你现在有 ${f.cardsOwned}/${f.cardsTotal} 张卡。` : ''}`
          : `Kart Albümüm (我的卡册) ${f.cardsTotal} HSK 1–3 kelimesinin hepsini tutar (HSK 1: ${f.levels[1]}, HSK 2: ${f.levels[2]}, HSK 3: ${f.levels[3]}). Kilitli veya soluk kart yoktur: her kelime her zaman hanzi ve pinyinle görünür. Kartın yoksa çerçevesiz sade kâğıttır; sahip olduğun kelime nadirlik çerçevesi (Bronz, Gümüş, Altın, Yeşim, Elmas), parıltı efekti ve kopya sayısı kazanır. Üzerine gelince kart hafifçe eğilir, parıltılar imleci izler; tıklayınca büyük kart açılır: anlam, geleneksel yazım, ölçü sözcüğü ve ustalık. Anlam seçili arayüz dilinde gösterilir. Başlıkta kart paketi, balık yemi, tekrar ve veri yedeği düğmeleri var; HSK seviyesine göre süzebilirsin.${f.cardsOwned != null ? ` Şu an ${f.cardsOwned}/${f.cardsTotal} kartın var.` : ''}`,
    },
    {
      id: 'pearls',
      re: /\binci\b|inciler|incim|pearls?|para birim|currency|珍珠|货币|(?:inci|pearl|para|puan)[^]{0,20}(?:kazan|earn)|(?:kazan|earn)[^]{0,20}(?:inci|pearl)/,
      say: (l, f) => l === 'en'
        ? `Pearls are the only currency. Earn: finishing a themed lesson +${f.pear.lesson} (first time), reading a grammar point +${f.pear.grammar} (first time), a new word answered/learned +${f.pear.word} (first time), the daily goal (${f.pear.dailyGoal} correct answers) +${f.pear.dailyGoal}, and word mini games (3/4/6 per correct answer on HSK 1/2/3 plus streak bonuses; the daily challenge +50). Spend: card pack ${f.pack.price} pearls, fish food ${f.food.price} pearls. Nothing else costs pearls.${f.pearls != null ? ` You have ${f.pearls} pearls right now.` : ''}`
        : l === 'zh'
          ? `珍珠是本站唯一的货币。获取：完成主题课程 +${f.pear.lesson}（首次）、读一个语法点 +${f.pear.grammar}（首次）、学会/答对一个新词 +${f.pear.word}（首次）、每日目标（${f.pear.dailyGoal} 道正确题）+${f.pear.dailyGoal}，以及词语小游戏（HSK 1/2/3 每答对一题 3/4/6 珍珠，另有连击奖励；每日挑战 +50）。花费：卡包 ${f.pack.price} 珍珠、鱼食 ${f.food.price} 珍珠，没有其他花费。${f.pearls != null ? ` 你现在有 ${f.pearls} 珍珠。` : ''}`
          : `İnci sitenin tek para birimidir. Kazanma: temalı ders tamamlama +${f.pear.lesson} (ilk kez), gramer noktası okuma +${f.pear.grammar} (ilk kez), yeni kelime öğrenme/doğru cevaplama +${f.pear.word} (ilk kez), günlük hedef (${f.pear.dailyGoal} doğru cevap) +${f.pear.dailyGoal} ve kelime mini oyunları (HSK 1/2/3'te doğru başına 3/4/6 inci + seri bonusu; günlük görev +50). Harcama: kart paketi ${f.pack.price} inci, balık yemi ${f.food.price} inci; başka harcama yok.${f.pearls != null ? ` Şu an ${f.pearls} incin var.` : ''}`,
    },
    {
      id: 'data',
      re: /\byedek|\bbackup|export|import|geri yükle|\bveri\b|veriler|veriyi|localstorage|\bdata\b|\bsil\b|sıfırla|\breset\b|备份|导出|导入|数据/,
      say: (l, f) => l === 'en'
        ? `Data is saved in your browser: yuketang.cards.v1 for cards, copies, holo tiers and mastery; yuketang.profile.v1 for pearls, fish food/levels, daily goal and stats. In Card Album → Data you can export a JSON backup ("Backup") or paste one back ("Restore"). Settings (language, light/dark theme, tone strictness, mic sensitivity, voice diagnostics) are in the top-right Settings button.`
        : l === 'zh'
          ? `数据保存在浏览器里：yuketang.cards.v1 保存卡片、副本、闪度和掌握度；yuketang.profile.v1 保存珍珠、鱼食/等级、每日目标和统计。在「我的卡册 → 数据」里可以导出 JSON 备份（“备份”）或粘贴恢复（“恢复”）。设置（语言、浅色/深色主题、声调判定标准、麦克风灵敏度、声音诊断）在右上角“设置”里。`
          : `Veriler tarayıcında saklanır: kartlar, kopyalar, holo seviyeleri ve ustalık için yuketang.cards.v1; inciler, balık yemi/seviyeleri, günlük hedef ve istatistikler için yuketang.profile.v1. Kart Albümüm → Veri panelinden JSON yedek alabilir ("Yedek al") ya da yapıştırıp geri yükleyebilirsin ("Geri yükle"). Ayarlar (dil, açık/koyu tema, ton ölçütü, mikrofon hassasiyeti, ses teşhisi) sağ üstteki Ayarlar düğmesinde.`,
    },
    {
      id: 'settings',
      re: /\bayarlar\b|\bayarları\b|ayar (?:menüsü|paneli|nasıl|ne işe)|\bsettings?\b|\btema\b|theme|\bkoyu tema|açık tema|acik tema|dark (?:theme|mode)|light (?:theme|mode)|hangi dil|dil değiştir|dili değiştir|arayüz dili|switch language|change language|语言|主题|设置/,
      say: (l, f) => l === 'en'
        ? `Settings (top right): interface language (Türkçe / English / 中文), theme (light / dark), tone strictness (lenient / standard / strict), microphone sensitivity and voice diagnostics. Changing the language switches the whole site and all card meanings; in the Chinese interface cards show the traditional form instead of a Turkish/English gloss.`
        : l === 'zh'
          ? `设置（右上角）：界面语言（Türkçe / English / 中文）、主题（浅色/深色）、声调判定标准（宽松/标准/严格）、麦克风灵敏度和声音诊断。切换语言后全站和卡片释义都会跟着变；中文界面下卡片显示繁体字而不是土语/英语释义。`
          : `Ayarlar (sağ üst): arayüz dili (Türkçe / English / 中文), tema (açık / koyu), ton değerlendirme ölçütü (gevşek / standart / sıkı), mikrofon hassasiyeti ve ses teşhisi. Dil değişince tüm site ve kart anlamları seçilen dile geçer; Çince arayüzde kartlarda Türkçe/İngilizce anlam yerine geleneksel yazım gösterilir.`,
    },
    {
      id: 'site',
      re: /neler var|neler yapabilir|ne yapabilirim|\bsite\w*|web sitesi|\buygulama|^yardım$|^help$|yardım (?:et|menüsü|lazım|ister)|help me|özellik|ozellik|feature|nereden başla(?:rım|malıyım|yayım|yalım)?|başlamak istiyorum|where (?:do i |to )?start|how to start|guide|介绍|帮助|功能|怎么用|能做什么|首页|ana sayfa/,
      say: (l, f) => l === 'en'
        ? `What 鱼课堂 has: Pinyin class (pinyin and tone lessons), Games (fish games + 8 word mini games), 鱼老师 (HSK 1–3 lessons, grammar, word bank, hanzi strokes, quizzes, chat), My Card Album (${f.cardsTotal} word cards, packs, fish food, flashcard review, data backup) and My Tank (fish cards). The floating 鱼老师 button at the bottom right is available on every screen and works offline. Ask me how to do something, or give a short command like "open album", "open games" or "review flashcards".`
        : l === 'zh'
          ? `鱼课堂有这些内容：拼音课堂（拼音和声调课）、小游戏（鱼类游戏 + 8 种词语小游戏）、鱼老师（HSK 1–3 课程、语法、词库、汉字笔顺、练习、聊天）、我的卡册（${f.cardsTotal} 张词语卡、卡包、鱼食、闪卡复习、数据备份）和我的鱼缸（鱼卡）。右下角的鱼老师按钮在每个页面都能用，离线也工作。可以问我怎么做某件事，或说短命令：“打开卡册”“打开游戏”“复习闪卡”。`
          : `鱼课堂'ta neler var: 拼音课堂 (pinyin ve ton dersleri), Oyunlar (balık oyunları + 8 kelime mini oyunu), 鱼老师 (HSK 1–3 dersleri, gramer, sözlük, hanzi vuruş sırası, alıştırmalar, sohbet), Kart Albümüm (${f.cardsTotal} kelime kartı, paketler, balık yemi, flashcard tekrarı, veri yedeği) ve Akvaryumum (balık kartları). Sağ alttaki 鱼老师 düğmesi her ekranda açık ve çevrimdışı çalışır. Bir şeyin nasıl yapıldığını sorabilir ya da "kart albümünü aç", "oyunları aç", "kartları tekrar et" gibi kısa komutlar verebilirsin.`,
    },
  ];

  function siteAnswer(raw, lang) {
    const t = String(raw || '').toLowerCase();
    for (const topic of SITE_TOPICS) if (topic.re.test(t)) return topic.say(lang, siteFacts());
    return null;
  }

  function navAllowed(t) {
    return !/nasıl|nedir|ne demek|kaç|ne kadar|nerede|neden|niçin|hangi|kim|mısın\?|mı\?|mu\?|mü\?|\bhow\b|\bwhat\b|\bwhy\b|\bwhere\b|\bwhich\b|\bwho\b|\bdoes\b|\bdo i\b|\bcan i\b|\bis it\b|are there|怎么|什么|多少|为什么|哪个|哪里|吗|？|\?/.test(t);
  }

  const NAV_VERB = /aç(?!ık)|göster|götür|git|başlat|open|show|go|start|take me|打开|去|开始|看看/;

  function siteIntent(raw) {
    const t = String(raw || '').toLowerCase().trim();
    if (!t || !navAllowed(t)) return null;
    const reply = (obj) => obj;
    const mk = (target, tr, en, zh) => ({ target, reply: { tr, en, zh } });
    if (/^(ana sayfa|home|başlangıç|首页|主页|go home|eve dön|返回首页)$/.test(t) || (/(ana sayfa|home|başlangıç|首页|主页|eve dön|返回首页)/.test(t) && NAV_VERB.test(t))) return mk('home', 'Ana sayfaya dönülüyor.', 'Back to the home screen.', '正在返回首页。');
    if (/(tekrar et|tekrar edelim|tekrar yap|kartları çevir|kart çevir|flash ?card|flashcards?|start review|review cards|复习闪卡|开始复习|闪卡)/.test(t) || /^(tekrar|review|复习|闪卡)$/.test(t)) {
      return mk('review', 'Flashcard tekrarı başlıyor.', 'Starting your flashcard review.', '正在开始闪卡复习。');
    }
    if (/(paket|pack|卡包|抽卡|开包|kart aç)/.test(t) && /aç|al(?:ır|alım)?|open|buy|get|开|抽/.test(t)) {
      return mk('pack', 'Kart paketi paneli açılıyor.', 'Opening the card pack panel.', '正在打开卡包面板。');
    }
    if (/(balık yemi|balik yemi|yem ver|fish food|feed fish|喂鱼|鱼食)/.test(t)) {
      return mk('food', 'Balık yemi paneli açılıyor.', 'Opening the fish food panel.', '正在打开鱼食面板。');
    }
    if (/(veri|veriler|verileri|veriyi|yedek|yedekle|backup|export|import|data|备份|数据)/.test(t) && /aç|al|göster|open|show|panel|yedekle|backup|export|import|备份|导出|导入/.test(t)) {
      return mk('data', 'Veri (yedekleme) paneli açılıyor.', 'Opening the backup panel.', '正在打开数据备份面板。');
    }
    const gameRules = [
      ['fillblank', /boşluk doldurma|bosluk doldurma|fill (?:in )?the blank|fill ?blank|填空/],
      ['memory', /haf[ıi]za|memory|记忆配对/],
      ['hunt', /kelime av[ıi]|karakter av[ıi]|character hunt|word hunt|找汉字/],
      ['survival', /hayatta kal|survival|生存模式/],
      ['daily', /günlük görev|gunluk gorev|daily challenge|daily game|每日挑战/],
      ['reverse', /ters çevir|ters cevir|reverse|看义选字/],
      ['pinyin', /pinyin seç|pinyin sec|pick the pinyin|choose the pinyin|选拼音/],
      ['meaning', /anlam[ıi] seç|anlam[ıi] sec|pick the meaning|choose the meaning|选释义/],
    ];
    for (const [mode, re] of gameRules) {
      if (re.test(t) && (/oyna|başlat|aç|play|start|open|玩|开始/.test(t) || t.length <= 24)) {
        const n = GAME_NAMES[mode];
        return mk('game:' + mode, `${n.tr} başlıyor (HSK ${P.level}).`, `${n.en} is starting (HSK ${P.level}).`, `${n.zh}开始（HSK ${P.level}）。`);
      }
    }
    if (/(akvaryum|akvaryumum|tank|鱼缸)/.test(t) && (NAV_VERB.test(t) || /^(akvaryum|akvaryumum|my tank|tank|鱼缸|我的鱼缸)$/.test(t))) {
      return mk('tank', 'Akvaryumum açılıyor.', 'Opening your tank.', '正在打开我的鱼缸。');
    }
    if (/(ton balığı|ton baligi|tone fishing|sesi yakala|listen|farkı bul|farki bul|ninja|balık oyun|balik oyun|fish game|balık tut|balik tut|钓鱼|声调钓鱼)/.test(t) && NAV_VERB.test(t)) {
      return mk('games', 'Oyunlar açılıyor.', 'Opening the games hub.', '正在打开小游戏。');
    }
    if (/(oyunlar|oyun merkezi|mini oyun|kelime oyunu|word games?|game hub|games|小游戏|游戏)/.test(t) && (NAV_VERB.test(t) || /^(oyunlar|oyun merkezi|mini oyunlar|kelime oyunu|kelime oyunları|games|word games|小游戏|游戏)$/.test(t))) {
      return mk('games', 'Oyunlar açılıyor.', 'Opening the games hub.', '正在打开小游戏。');
    }
    if (/(albüm|album|kart albüm|kartlar|kartlarım|koleksiyon|卡册|卡片|收集)/.test(t) && (NAV_VERB.test(t) || /^(albüm|album|kart albümüm|kartlar|kartlarım|kart koleksiyonum|我的卡册|卡册)$/.test(t))) {
      return mk('album', 'Kart Albümüm açılıyor.', 'Opening your card album.', '正在打开我的卡册。');
    }
    if (/(gramer|grammar|语法)/.test(t) && (NAV_VERB.test(t) || /^(gramer|grammar|语法|gramer kursu)$/.test(t))) {
      return mk('grammar', 'Gramer Kursu açılıyor.', 'Opening the grammar course.', '正在打开语法课程。');
    }
    if (/(sözlük|sozluk|kelime bankası|word bank|dictionary|词库|词典)/.test(t) && (NAV_VERB.test(t) || /^(sözlük|sozluk|kelime bankası|word bank|dictionary|词库)$/.test(t))) {
      return mk('bank', 'Sözlük açılıyor.', 'Opening the word bank.', '正在打开词库。');
    }
    if (/(hanzi|汉字|笔顺|stroke)/.test(t) && (NAV_VERB.test(t) || /^(hanzi|汉字|汉字教学|笔顺)$/.test(t))) {
      return mk('hanzi', 'Hanzi Öğretimi açılıyor.', 'Opening Hanzi Teaching.', '正在打开汉字教学。');
    }
    if (/(sohbet|chat|ask teacher|鱼老师'?ye sor|和鱼老师|跟鱼老师)/.test(t) && (NAV_VERB.test(t) || /^(sohbet|chat|ask teacher yu|和鱼老师聊天)$/.test(t))) {
      return mk('chat', '鱼老师 sohbeti açılıyor.', 'Opening the chat with Teacher Yu.', '正在打开鱼老师聊天。');
    }
    if (/(pinyin ders|pinyin class|pinyin lesson|pinyin course|拼音课堂|拼音课|dersler|lessons|ders listesi|课堂|catalog|课程)/.test(t) && (NAV_VERB.test(t) || /^(dersler|pinyin|pinyin dersleri|lessons|拼音课堂|课程|课堂)$/.test(t))) {
      return mk('catalog', '拼音课堂 açılıyor.', 'Opening the pinyin class.', '正在打开拼音课堂。');
    }
    if (/(鱼老师|öğretmen|ogretmen|teacher yu|hsk|课程|hsk merkezi|hsk alanı)/.test(t) && (NAV_VERB.test(t) || /^(鱼老师|öğretmen|teacher yu|hsk|hsk merkezi|课程|ask teacher yu)$/.test(t))) {
      return mk('hsk', '鱼老师 HSK bölümü açılıyor.', "Opening Teacher Yu's HSK area.", '正在打开鱼老师 HSK 区域。');
    }
    // Language and theme commands: only when the message clearly talks about
    // the interface (so "Türkçe çevir" stays a translation request).
    const langVerb = /(switch|change|set|geç|gec|değiştir|degistir|çevir|cevir|yap|换|切换|切到|用)/.test(t);
    const langNoun = /(arayüz|arayuz|dil|language|interface|语言|界面)/.test(t);
    const langDirect = /(?:türkçe|turkce|turkish|ingilizce|english|çince|cinge|chinese|中文|汉语)[^]{0,6}(?:çevir|cevir|yap|geç|gec|switch|change|set)|(?:switch|change|translate|set|切换|切到|换)[^]{0,12}(?:türkçe|turkce|turkish|土耳其语|土语|ingilizce|english|çince|chinese|英语|英文|中文)|(?:çevir|cevir)[^]{0,12}(?:türkçe|turkce|ingilizce|english|çince|chinese)/.test(t);
    const themeVerb = /(aç|ac|geç|gec|yap|switch|set|use|turn on|切|开|打开|换)/;
    if ((langVerb && langNoun) || langDirect) {
      if (/türkçe|turkce|turkish|土耳其语|土语/.test(t)) return mk('lang:tr', 'Arayüz dili Türkçe yapıldı.', 'Interface language switched to Turkish.', '界面语言已切换为土耳其语。');
      if (/ingilizce|english|英语|英文/.test(t)) return mk('lang:en', 'Arayüz dili İngilizce yapıldı.', 'Interface language switched to English.', '界面语言已切换为英语。');
      if (/çince|chinese|中文|汉语/.test(t)) return mk('lang:zh', 'Arayüz dili 中文 yapıldı.', 'Interface language switched to 中文.', '界面语言已切换为中文。');
    }
    if (/(koyu tema|karanlık tema|karanlik tema|dark theme|dark mode|深色主题|暗色模式|夜间模式)/.test(t) && (themeVerb.test(t) || t.length <= 26)) {
      return mk('theme:dark', 'Koyu temaya geçildi.', 'Switched to the dark theme.', '已切换到深色主题。');
    }
    if (/(açık tema|acik tema|aydınlık tema|aydinlik tema|light theme|light mode|浅色主题|亮色模式)/.test(t) && (themeVerb.test(t) || t.length <= 26)) {
      return mk('theme:light', 'Açık temaya geçildi.', 'Switched to the light theme.', '已切换到浅色主题。');
    }
    return null;
  }

  /* Run a navigation command if one is recognised and a navigator is attached.
     Returns the confirmation line, or null to continue with a normal answer. */
  function tryNavigate(raw, lang) {
    const nav = siteIntent(raw);
    if (!nav || typeof navFn !== 'function') return null;
    let ok = false;
    try { ok = navFn(nav.target) !== false; } catch (e) { ok = false; }
    if (!ok) return null;
    // A language switch should confirm in the language it just switched to.
    const replyLang = nav.target.indexOf('lang:') === 0 ? nav.target.slice(5) : lang;
    return nav.reply[replyLang] || nav.reply[lang] || nav.reply.tr;
  }

  function answer(text, ctx) {
    const lang = (ctx && ctx.lang) || 'tr';
    const level = (ctx && ctx.level) || 1;
    const raw = String(text || '').trim();
    if (!raw) return lang === 'en' ? 'Type a word or a sentence.' : lang === 'zh' ? '请输入一个词或句子。' : 'Bir kelime veya cümle yaz.';

    const low = raw.toLowerCase();
    const gm = grammarMatches(raw);

    if (raw.length <= 14 && /^(merhaba|selam|hey|hello|hi|你好|您好|早上好|晚上好|晚安|teşekkür|tesekkur|sağ ol|sagol|thank|谢谢)(?![a-zçğıöşü])/i.test(low)) {
      return lang === 'en'
        ? 'Hello! I am Teacher Yu. Ask me about an HSK 1–3 word, grammar, or any site feature (cards, pearls, packs, flashcards, games) — or say “quiz me”, “open album”, “buy a pack”.'
        : lang === 'zh'
          ? '你好！我是鱼老师。你可以问我 HSK 1–3 的词语、语法或本站任何功能（卡册、珍珠、卡包、闪卡、游戏），也可以说“出题”“打开卡册”“买卡包”。'
          : 'Merhaba! Ben 鱼老师. HSK 1–3 kelime, gramer ya da sitenin herhangi bir özelliğini (kartlar, inciler, paketler, flashcard, oyunlar) sorabilirsin; “bana soru sor”, “kart albümünü aç”, “paket al” da diyebilirsin.';
    }
    const navMsg = tryNavigate(raw, lang);
    if (navMsg) return navMsg;
    const site = siteAnswer(raw, lang);
    if (site) return site;
    if (/soru|test|sınav|sinav|quiz|alıştırma|alistirma|çalış|calis|出题|练习/.test(low)) {
      return lang === 'en' ? 'Sure! Tap “Vocabulary” or “Grammar” above to start a 5-question round.'
        : lang === 'zh' ? '好，点上面的“词语练习”或“语法练习”开始 5 道题。'
          : 'Tabii! Yukarıdaki “词语练习” veya “语法练习” ile 5 soruluk bir tur başlat.';
    }
    if (/düzelt|duzelt|doğru mu|dogru mu|yanlış|yanlis|correct|fix|检查|纠正|对吗|改/.test(low)) {
      const r = correctSentence(raw);
      if (lang === 'en') {
        return r.notes.length
          ? `Correction: ${r.out}\nWhy: ${r.notes.join(' ')}\n(Offline check — limited to common patterns.)`
          : `Your sentence looks fine to me. (Offline check — limited to common patterns.)`;
      }
      if (lang === 'zh') {
        return r.notes.length ? `修改：${r.out}\n原因：${r.notes.join(' ')}（离线检查，范围有限。）` : '这句话看起来没问题。（离线检查，范围有限。）';
      }
      return r.notes.length
        ? `Düzeltme: ${r.out}\nNeden: ${r.notes.join(' ')}\n(Çevrimdışı kontrol — yaygın kalıplarla sınırlı.)`
        : 'Cümlen bana doğru göründü. (Çevrimdışı kontrol — yaygın kalıplarla sınırlı.)';
    }
    if (/pinyin|okunu|nasıl okunur|nasil okunur|telaffuz|怎么读|拼音/.test(low)) {
      const list = hanWords(raw).concat(pinyinWords(raw), glossWords(raw));
      const u = uniqBy(list, (e) => e.s);
      if (u.length) return wordCards(u.slice(0, 3), lang);
      return lang === 'en' ? 'I could not find that word in the HSK 1–3 bank.' : lang === 'zh' ? '在 HSK 1–3 词库里没找到。' : 'Bu kelimeyi HSK 1–3 bankasında bulamadım.';
    }
    if (/ne demek|anlam|meaning|什么意思|是什么意思|nedir|ne anlama/.test(low)) {
      const hw0 = hanWords(raw);
      const list = hw0.length ? hw0 : glossWords(raw).concat(pinyinWords(raw));
      const u = uniqBy(list, (e) => e.s);
      if (u.length) {
        let out = wordCards(u.slice(0, 3), lang);
        if (gm.length && !hw0.length && lang !== 'zh') out += '\n\n' + grammarCard(gm[0], lang);
        return out;
      }
      return lang === 'en' ? 'I could not find that in the HSK 1–3 bank. Try the Chinese word or a simpler Turkish word.' : lang === 'zh' ? '在 HSK 1–3 词库里没找到。试试中文词或更简单的说法。' : 'Bunu HSK 1–3 bankasında bulamadım. Çince kelimeyi veya daha basit bir Türkçe kelimeyi dene.';
    }
    if (/çince|cinge|nasıl denir|nasil denir|ne denir|how do you say|怎么说|翻译|translate/.test(low)) {
      const list = glossWords(raw).concat(hanWords(raw), pinyinWords(raw));
      const u = uniqBy(list, (e) => e.s);
      if (u.length) return wordCards(u.slice(0, 3), lang);
      return lang === 'en' ? 'I could not find a Chinese equivalent in the HSK 1–3 bank.' : lang === 'zh' ? '在 HSK 1–3 词库里没找到对应的词。' : 'HSK 1–3 bankasında karşılığını bulamadım.';
    }
    if (/ölçü|olcu|classifier|量词|tane|sayı sözcüğü/.test(low)) {
      const list = hanWords(raw).concat(glossWords(raw));
      const u = uniqBy(list, (e) => e.s).filter((e) => e.c);
      if (u.length) {
        return u.slice(0, 3).map((e) => `${lang === 'en' ? 'Classifier for' : lang === 'zh' ? '量词：' : 'Ölçü sözcüğü:'} 「${e.s}」 → ${e.c}`).join('\n');
      }
      return lang === 'en' ? `Common classifiers: ${MEASURES.slice(0, 12).join(' ')}` : lang === 'zh' ? `常用量词：${MEASURES.slice(0, 12).join(' ')}` : `Yaygın ölçü sözcükleri: ${MEASURES.slice(0, 12).join(' ')}`;
    }
    if (/cümle|cumle|örnek|ornek|example|造句|句子/.test(low)) {
      if (gm.length) return grammarCard(gm[0], lang);
      const list = hanWords(raw).concat(glossWords(raw));
      const target = list[0];
      if (target) {
        const hits = [];
        for (const g of GRAMMAR) for (const ex of (g.examples || [])) if (ex.zh.includes(target.s)) hits.push(ex);
        if (hits.length) return hits.slice(0, 2).map((x) => `${x.zh}\n${x.py}\n— ${x.tr}`).join('\n\n');
        return wordCard(target, lang) + (lang === 'en' ? '\n(No ready example for this word in the offline bank.)' : lang === 'zh' ? '\n（离线词库暂无这个词的例句。）' : '\n(Bu kelime için çevrimdışı bankada hazır örnek yok.)');
      }
      return lang === 'en' ? 'Tell me a word or grammar point, e.g. “把 example”.' : lang === 'zh' ? '告诉我一个词或语法点，比如“把 例句”。' : 'Bir kelime veya gramer noktası söyle, örn. “把 örnek”.';
    }
    const hanCount = (raw.match(/[\u4e00-\u9fff]/g) || []).length;
    const sentenceLike = hanCount >= 4 && (/[。！？，、；]/.test(raw) || hanCount >= 6);
    if (sentenceLike) {
      const r = correctSentence(raw);
      if (r.notes.length) {
        if (lang === 'en') return `Correction: ${r.out}\nWhy: ${r.notes.join(' ')}\n(Offline check — limited to common patterns.)`;
        if (lang === 'zh') return `修改：${r.out}\n原因：${r.notes.join(' ')}（离线检查，范围有限。）`;
        return `Düzeltme: ${r.out}\nNeden: ${r.notes.join(' ')}\n(Çevrimdışı kontrol — yaygın kalıplarla sınırlı.)`;
      }
      const tip = gm.length ? '\n\n' + grammarCard(gm[0], lang) : '';
      if (lang === 'en') return `Your sentence looks fine to me. (Offline check — limited to common patterns.)${tip}`;
      if (lang === 'zh') return `这句话看起来没问题。（离线检查，范围有限。）${tip}`;
      return `Cümlen bana doğru göründü. (Çevrimdışı kontrol — yaygın kalıplarla sınırlı.)${tip}`;
    }

    if (gm.length && (/nasıl kullan|nasil kullan|kullanım|kullanim|grammar|dilbilgisi|句型|用法|kalıp|kalip/.test(low) || /[\u4e00-\u9fff]/.test(raw))) {
      return grammarCard(gm[0], lang);
    }

    const hw = hanWords(raw);
    if (hw.length) return wordCards(hw.slice(0, 3), lang);
    const pw = pinyinWords(raw);
    if (pw.length) return wordCards(pw.slice(0, 3), lang);
    const gw = glossWords(raw);
    if (gw.length) return wordCards(gw.slice(0, 3), lang);
    if (gm.length) return grammarCard(gm[0], lang);

    const sample = shuf(byLevel[level] || []).slice(0, 3).map((e) => wordCard(e, lang)).join('\n\n');
    if (lang === 'en') return `I could not find that in the offline bank. Try: “苹果 meaning”, “把 usage”, “what is the card album?”, “how do flashcards work?”, “quiz me”, or a command like “open games”.\n\n${sample}`;
    if (lang === 'zh') return `离线词库里没找到。试试：“苹果 什么意思”“把 怎么用”“卡册是什么”“闪卡怎么复习”“出题”，或者命令“打开游戏”。\n\n${sample}`;
    return `Bunu çevrimdışı bankada bulamadım. Şunları dene: “苹果 ne demek”, “把 nasıl kullanılır”, “kart albümü nedir”, “flashcard nasıl çalışır”, “bana soru sor” ya da “oyunları aç” gibi komutlar.\n\n${sample}`;
  }

  function optsFor(correct, pool, n = 3) {
    const out = [correct];
    for (const x of shuf(pool)) {
      if (out.length >= n + 1) break;
      if (x && !out.includes(x)) out.push(x);
    }
    return shuf(out);
  }

  function makeVocabItem(e, type, level) {
    const others = (byLevel[level] || []).filter((x) => x.s !== e.s);
    const gloss = glossOf(e);
    if (type === 'meaning') {
      // Chinese mode has no Chinese gloss bank; use pinyin / character / classifier instead.
      if (P.lang === 'zh') return null;
      const correct = gloss;
      if (!correct) return null;
      const pool = uniq(others.map((x) => glossOf(x)).filter(Boolean));
      const opts = optsFor(correct, pool);
      if (opts.length < 4) return null;
      return {
        stem: `「${e.s}」 = ____`, py: e.p, correct, point: e.s,
        why: `${e.s} ${e.p} — ${correct}`,
        whyFor: { tr: `${e.s} ${e.p} — ${e.tr || e.m}`, en: `${e.s} ${e.p} — ${e.m || e.tr}`, zh: `「${e.s}」读作 ${e.p}。` },
        opts,
      };
    }
    if (type === 'pinyin') {
      if (!e.p) return null;
      const pool = uniq(others.map((x) => x.p).filter(Boolean));
      const opts = optsFor(e.p, pool);
      if (opts.length < 4) return null;
      return {
        stem: `「${e.s}」的拼音是 ____。`, py: '', correct: e.p, point: e.s,
        why: `${e.s} ${e.p} — ${gloss}`,
        whyFor: { tr: `${e.s} ${e.p} — ${e.tr || e.m}`, en: `${e.s} ${e.p} — ${e.m || e.tr}`, zh: `「${e.s}」的拼音是 ${e.p}。` },
        opts,
      };
    }
    if (type === 'char') {
      if (P.lang === 'zh') {
        const opts = optsFor(e.s, others.map((x) => x.s));
        if (opts.length < 4) return null;
        return {
          stem: `「${e.p}」 = ____`, py: '', correct: e.s, point: e.s,
          why: `「${e.p}」是「${e.s}」。`,
          whyFor: { tr: `${e.s} ${e.p}`, en: `${e.s} ${e.p}`, zh: `「${e.p}」是「${e.s}」。` },
          opts,
        };
      }
      const clue = gloss;
      if (!clue) return null;
      const pool = uniq(others.map((x) => x.s).filter(Boolean));
      const opts = optsFor(e.s, pool);
      if (opts.length < 4) return null;
      return {
        stem: `${clue} = ____`, py: e.p, correct: e.s, point: e.s,
        why: `${e.s} ${e.p} — ${clue}`,
        whyFor: { tr: `${e.s} ${e.p} — ${e.tr || e.m}`, en: `${e.s} ${e.p} — ${e.m || e.tr}`, zh: `「${e.s}」读作 ${e.p}。` },
        opts,
      };
    }
    if (type === 'clf') {
      const cs = String(e.c || '').split(',').filter(Boolean);
      if (!cs.length) return null;
      const opts = optsFor(cs[0], MEASURES.filter((m) => m !== cs[0]));
      if (opts.length < 4) return null;
      const whyTr = `「${e.s}」 için ölçü sözcüğü ${cs[0]}.`;
      const whyEn = `The classifier for 「${e.s}」 is ${cs[0]}.`;
      const whyZh = `「${e.s}」的量词是「${cs[0]}」。`;
      return {
        stem: `一 ____ ${e.s}`, py: '', correct: cs[0], point: e.s,
        why: P.lang === 'en' ? whyEn : P.lang === 'zh' ? whyZh : whyTr,
        whyFor: { tr: whyTr, en: whyEn, zh: whyZh },
        opts,
      };
    }
    return null;
  }

  function quiz(kind, level, n = 5) {
    const items = [];
    if (kind === 'grammar') {
      const flat = [];
      for (const g of GRAMMAR) if (g.l === level && Array.isArray(g.quiz)) for (const q of g.quiz) flat.push({ g, q });
      for (const { g, q } of shuf(flat).slice(0, n)) {
        const opts = optsFor(q.correct, q.wrong || []);
        if (opts.length >= 4) items.push({
          stem: q.stem, py: '', correct: q.correct, point: grammarTitle(g),
          why: q.why, whyFor: { tr: q.why, en: q.whyEn || g.en || q.why, zh: `考查语法点：${g.zh}` }, opts,
        });
      }
    } else {
      const pool = (byLevel[level] || []).filter((e) => e.tr || e.m);
      const weak = new Set(P.wrong.filter((w) => w.lv === level).map((w) => w.point));
      const ordered = shuf(pool).sort((a, b) => (weak.has(b.s) ? 1 : 0) - (weak.has(a.s) ? 1 : 0));
      const types = P.lang === 'zh' ? ['pinyin', 'char', 'clf'] : ['meaning', 'pinyin', 'char', 'clf'];
      let guard = 0;
      for (const e of ordered) {
        if (items.length >= n || guard++ > 400) break;
        const item = makeVocabItem(e, randItem(types), level);
        if (item) items.push(item);
      }
    }
    return items.slice(0, n);
  }

  // ---------- AI providers ----------
  let sampleFn;
  async function getSample() {
    if (sampleFn !== undefined) return sampleFn;
    try { sampleFn = (hasClaude() && (await window.claude.use('sample'))) || null; } catch (e) { sampleFn = null; }
    return sampleFn;
  }

  function geminiUrl(model, stream) {
    const clean = String(model || GEMINI_DEFAULT).trim().replace(/^models\//i, '');
    const m = encodeURIComponent(clean || GEMINI_DEFAULT);
    return `https://generativelanguage.googleapis.com/v1beta/models/${m}:${stream ? 'streamGenerateContent?alt=sse&' : 'generateContent?'}key=${encodeURIComponent(P.geminiKey)}`;
  }

  async function httpError(res) {
    let msg = 'HTTP ' + res.status;
    try {
      const j = await res.json();
      if (j && j.error && j.error.message) msg = j.error.message;
    } catch (e) { /* not json */ }
    const err = new Error(msg);
    err.status = res.status;
    return err;
  }

  function normUsage(input, output, total) {
    input = Number(input) || 0;
    output = Number(output) || 0;
    total = Number(total) || (input + output);
    if (!input && !output && !total) return null;
    return { input: input, output: output, total: total };
  }

  function geminiUsage(u) {
    if (!u) return null;
    const input = Number(u.promptTokenCount) || 0;
    const output = (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0);
    return normUsage(input, output, Number(u.totalTokenCount) || (input + output));
  }

  function openaiUsage(u) {
    if (!u) return null;
    const input = Number(u.prompt_tokens != null ? u.prompt_tokens : u.input_tokens) || 0;
    const output = Number(u.completion_tokens != null ? u.completion_tokens : u.output_tokens) || 0;
    return normUsage(input, output, Number(u.total_tokens) || (input + output));
  }

  function anthropicUsage(u) {
    if (!u) return null;
    const input = (Number(u.input_tokens) || 0) +
      (Number(u.cache_creation_input_tokens) || 0) +
      (Number(u.cache_read_input_tokens) || 0);
    const output = Number(u.output_tokens) || 0;
    return normUsage(input, output, input + output);
  }

  async function geminiCall(model, body, signal) {
    const res = await fetch(geminiUrl(model, false), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
    });
    if (!res.ok) throw await httpError(res);
    const data = await res.json();
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (!text) throw new Error('Model boş yanıt döndürdü.');
    return { text, usage: geminiUsage(data.usageMetadata) };
  }

  async function geminiModels() {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${encodeURIComponent(P.geminiKey)}`;
    const res = await fetch(url);
    if (!res.ok) throw await httpError(res);
    const data = await res.json();
    return (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter(Boolean);
  }

  const RETIRED = /^gemini-(1\.5|2\.0|2\.5)-/i;
  const MODEL_FALLBACKS = [GEMINI_DEFAULT, 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
  const isModelError = (e) => e && (e.status === 404 || /not found|no longer available|not supported for generateContent|is not found for API version/i.test(e.message || ''));

  // Try the configured model, then known-good ids, then whatever the key actually lists.
  async function geminiRun(buildBody, signal, jsonMode) {
    const tried = [];
    const attempt = async (model) => {
      tried.push(model);
      try {
        const out = await geminiCall(model, buildBody(model, jsonMode), signal);
        return { model, text: out.text, usage: out.usage };
      } catch (e) {
        if (jsonMode && e.status === 400 && /responseMimeType|response_mime_type|unknown name|invalid json/i.test(e.message || '')) {
          const out = await geminiCall(model, buildBody(model, false), signal);
          return { model, text: out.text, usage: out.usage };
        }
        throw e;
      }
    };
    let lastErr = null;
    for (const m of uniq([P.geminiModel, ...MODEL_FALLBACKS].filter((m) => m && !RETIRED.test(m)))) {
      try {
        const out = await attempt(m);
        if (m !== P.geminiModel) { P.geminiModel = m; save(); }
        return out;
      } catch (e) {
        lastErr = e;
        if (!isModelError(e) || (signal && signal.aborted)) throw e;
      }
    }
    let list = [];
    try { list = await geminiModels(); } catch (e) { lastErr = lastErr || e; }
    const usable = list.filter((m) => !RETIRED.test(m) && /flash/i.test(m) && !/image|tts|audio|live|embedding|robotics|computer|deep-research|veo|lyria|aqa|transcribe/i.test(m));
    for (const m of usable) {
      if (tried.includes(m)) continue;
      try {
        const out = await attempt(m);
        P.geminiModel = m; save();
        return out;
      } catch (e) {
        lastErr = e;
        if (!isModelError(e)) throw e;
      }
    }
    if (lastErr && !lastErr.tried) lastErr.tried = tried;
    throw lastErr || new Error('Uygun Gemini modeli bulunamadı.');
  }

  async function geminiChat(messages, signal) {
    const build = (model, jsonMode) => ({
      systemInstruction: { parts: [{ text: persona() }] },
      contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: 2048 },
    });
    const out = await geminiRun(build, signal, false);
    return { text: out.text, usage: out.usage || null };
  }

  function parseJsonLoose(text) {
    const raw = String(text || '').trim();
    const candidates = [];
    // Prefer a fenced JSON block when the model wraps its answer in Markdown.
    const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) candidates.push(fence[1].trim());
    candidates.push(raw);
    for (const c of candidates) {
      try { return JSON.parse(c); } catch (e) { /* scan below */ }
      // Find the first complete JSON object/array, ignoring braces inside strings.
      for (let start = 0; start < c.length; start++) {
        const first = c[start];
        if (first !== '{' && first !== '[') continue;
        let depth = 0, inStr = false, escape = false;
        for (let i = start; i < c.length; i++) {
          const ch = c[i];
          if (inStr) {
            if (escape) escape = false;
            else if (ch === '\\') escape = true;
            else if (ch === '"') inStr = false;
            continue;
          }
          if (ch === '"') { inStr = true; continue; }
          if (ch === '{' || ch === '[') depth++;
          else if (ch === '}' || ch === ']') {
            depth--;
            if (depth === 0) {
              try { return JSON.parse(c.slice(start, i + 1)); } catch (e) { /* try next start */ }
              break;
            }
          }
        }
      }
    }
    throw new Error('Model geçerli JSON döndürmedi.');
  }

  async function geminiJson(prompt, signal) {
    const build = (model, jsonMode) => ({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: jsonMode ? { maxOutputTokens: 3000, responseMimeType: 'application/json' } : { maxOutputTokens: 3000 },
    });
    const out = await geminiRun(build, signal, true);
    return parseJsonLoose(out.text);
  }

  function providerReady() {
    if (P.provider === 'gemini') return !!P.geminiKey;
    if (P.provider === 'openai') return !!(P.apiBase && P.apiModel) && (!!P.apiKey || /localhost|127\.0\.0\.1/i.test(P.apiBase));
    if (P.provider === 'anthropic') return !!(P.apiKey && P.apiBase && P.apiModel);
    if (P.provider === 'claude') return hasClaude();
    return false;
  }

  function apiBaseUrl() {
    let b = String(P.apiBase || '').trim().replace(/\/+$/, '');
    // People often paste the full endpoint from the provider docs. Keep the
    // version root so apiUrl() does not append /chat/completions twice.
    b = b.replace(/\/chat\/completions$/i, '').replace(/\/messages$/i, '');
    return b.replace(/\/+$/, '');
  }
  function apiUrl(path) {
    return apiBaseUrl() + (path.startsWith('/') ? path : '/' + path);
  }
  function apiHeaders() {
    const h = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (P.apiStyle === 'anthropic') {
      h['x-api-key'] = P.apiKey;
      h['anthropic-version'] = '2023-06-01';
      h['anthropic-dangerous-direct-browser-access'] = 'true';
    } else if (P.apiKey) {
      h.Authorization = 'Bearer ' + P.apiKey;
    }
    return h;
  }
  const isDashScope = () => /dashscope|aliyuncs/i.test(P.apiBase || '');
  const isQwenThinking = () => /qwen3|thinking/i.test(P.apiModel || '');
  function messageText(msg) {
    if (!msg) return '';
    const c = msg.content;
    if (typeof c === 'string') return c;
    if (Array.isArray(c)) return c.map((p) => (typeof p === 'string' ? p : (p && (p.text || p.content)) || '')).join('');
    if (c && typeof c === 'object') return c.text || c.content || '';
    return '';
  }

  async function openaiChat(messages, signal, jsonMode) {
    const msgs = [{ role: 'system', content: persona() }, ...messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))];
    const bodyFor = (withFormat, tokens, disableThinking) => {
      const body = {
        model: P.apiModel,
        messages: msgs,
        max_tokens: tokens,
        temperature: 0.7,
        stream: false,
      };
      if (jsonMode && withFormat) body.response_format = { type: 'json_object' };
      // Qwen3 thinking models spend the token budget on reasoning and can
      // return an empty content field. Quiz JSON must be non-thinking.
      if (isDashScope() && disableThinking) body.enable_thinking = false;
      return body;
    };
    const call = async (body) => {
      const res = await fetch(apiUrl('/chat/completions'), { method: 'POST', headers: apiHeaders(), body: JSON.stringify(body), signal });
      if (!res.ok) throw await httpError(res);
      return res.json();
    };
    const read = (data) => {
      const choice = data && data.choices && data.choices[0];
      return {
        text: messageText(choice && choice.message),
        finish: choice && choice.finish_reason,
        usage: openaiUsage(data && data.usage),
      };
    };
    let body = bodyFor(jsonMode, jsonMode ? 4096 : 2048, jsonMode && isQwenThinking());
    let data;
    try {
      data = await call(body);
    } catch (e) {
      // Alibaba/DashScope and some OpenAI-compatible servers reject
      // response_format or enable_thinking for certain models. Retry once
      // without those extras before giving up.
      if (jsonMode && e && e.status >= 400 && e.status < 500) {
        body = bodyFor(false, 4096, false);
        data = await call(body);
      } else {
        throw e;
      }
    }
    let out = read(data);
    if (!out.text || out.finish === 'length') {
      // One more attempt with a larger budget, no response_format and no
      // hidden reasoning. Keep the first answer if the retry fails.
      try {
        const retry = await call(bodyFor(false, jsonMode ? 8192 : 4096, isDashScope()));
        const out2 = read(retry);
        if (out2.text && (!out.text || out2.text.length >= out.text.length)) out = out2;
      } catch (e) { /* keep the first answer */ }
    }
    if (!out.text) throw new Error('Model boş yanıt döndürdü.');
    return { text: String(out.text).trim(), usage: out.usage || null };
  }

  async function anthropicChat(messages, signal) {
    const body = {
      model: P.apiModel,
      max_tokens: 2048,
      system: persona(),
      messages: messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })),
    };
    const res = await fetch(apiUrl('/messages'), { method: 'POST', headers: apiHeaders(), body: JSON.stringify(body), signal });
    if (!res.ok) throw await httpError(res);
    const data = await res.json();
    const text = (data.content || []).map((x) => x.text || '').join('').trim();
    if (!text) throw new Error('Model boş yanıt döndürdü.');
    return { text, usage: anthropicUsage(data.usage) };
  }

  async function apiChat(messages, signal, jsonMode) {
    if (!P.apiBase || !P.apiModel) throw new Error('API Base URL ve model adı gerekli.');
    if (P.apiStyle === 'anthropic') return anthropicChat(messages, signal);
    return openaiChat(messages, signal, jsonMode);
  }

  async function apiModels() {
    const res = await fetch(apiUrl('/models'), { headers: apiHeaders() });
    if (!res.ok) throw await httpError(res);
    const data = await res.json();
    const arr = Array.isArray(data) ? data : (data.data || data.models || []);
    return arr.map((m) => (typeof m === 'string' ? m : (m.id || m.name || '')))
      .map((s) => String(s).replace(/^models\//, '')).filter(Boolean);
  }

  async function jsonAI(prompt, signal) {
    if (P.provider === 'gemini') return geminiJson(prompt, signal);
    if ((P.provider === 'openai' || P.provider === 'anthropic') && providerReady()) {
      const out = await apiChat([{ role: 'user', content: prompt }], signal, true);
      try {
        return parseJsonLoose(out.text);
      } catch (e) {
        // Some models add prose or a second JSON object. Ask once more with a
        // stricter reminder before falling back to the offline bank.
        const retry = `${prompt}\n\n重要：只输出一个合法的 JSON 对象。不要 Markdown，不要解释，不要重复。`;
        const again = await apiChat([{ role: 'user', content: retry }], signal, true);
        return parseJsonLoose(again.text);
      }
    }
    return null;
  }

  async function chatAI(messages, { signal, onText }) {
    // Navigation commands are handled by the site itself, even when an online
    // provider is selected, so "open my album" works from every chat surface.
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.role === 'user') {
      const nav = tryNavigate(lastMsg.content, P.lang);
      if (nav) {
        if (onText) onText({ text: nav });
        return { text: nav };
      }
    }
    if (P.provider === 'gemini' && P.geminiKey) {
      const out = await geminiChat(messages, signal);
      if (onText) onText({ text: out.text });
      return { text: out.text, usage: out.usage || null };
    }
    if ((P.provider === 'openai' || P.provider === 'anthropic') && providerReady()) {
      const out = await apiChat(messages, signal, false);
      if (onText) onText({ text: out.text });
      return { text: out.text, usage: out.usage || null };
    }
    if (P.provider === 'claude' && hasClaude()) {
      const s = await getSample();
      if (s) return await s(messages, { signal, modelTier: 'quick', cache: false, onText });
    }
    const last = messages[messages.length - 1] || { content: '' };
    const text = answer(last.content, { level: P.level, lang: P.lang });
    if (onText) onText({ text });
    return { text };
  }

  const clean = (d) => {
    const arr = Array.isArray(d) ? d : (d && Array.isArray(d.items) ? d.items : []);
    const out = [];
    for (const x of arr) {
      if (!x || typeof x.stem !== 'string') continue;
      let stem = x.stem.replace(/_{2,}/g, '____').trim();
      if (!stem.includes('____')) continue;
      const parts = stem.split('____');
      if (parts.length > 2) stem = parts[0] + '____' + parts.slice(1).join('');
      const correct = x.correct == null ? '' : String(x.correct).trim();
      const wrong = (Array.isArray(x.wrong) ? x.wrong : [])
        .map((w) => String(w == null ? '' : w).trim()).filter(Boolean);
      if (!correct || wrong.length < 3) continue;
      const opts = [correct, ...wrong.slice(0, 3)];
      if (new Set(opts).size !== 4) continue;
      out.push({
        stem,
        py: String(x.py || '').trim(),
        correct,
        point: String(x.point || correct).trim(),
        why: String(x.why || '').trim(),
        opts: shuf(opts),
      });
      if (out.length >= 5) break;
    }
    return out;
  };

  const qPrompt = (kind) => {
    const weak = P.wrong.filter((w) => w.lv === P.level).slice(-6).map((w) => w.point).join('、');
    return `${persona()}\n任务：为 HSK ${P.level} 级学生出 5 道${kind === 'vocab' ? '词语题（考词义或用法）' : '语法题（考一个语法点）'}，形式是句子填空的单选题。${weak ? `学生最近做错了：${weak}。请把其中一两个放进新题里复习。` : ''}\n只输出 JSON，不要代码块和多余文字：{"items":[{"point":"考点（词或语法点）","stem":"只含一个 ____ 的自然汉语句子","py":"整句拼音（带声调）","correct":"正确选项","wrong":["错误选项1","错误选项2","错误选项3"],"why":"用${LANG[P.lang]}解释，最多 2 句"}]}\n要求：三个错误选项放进空格后必须确实错误；不要出现 HSK ${P.level} 级以外的生词。`;
  };

  // ---------- UI ----------
  let root = null, ctl = null, run = null, busy = false;
  let hanziQuery = '', hanziLevel = 0, hanziChar = null, hzTimer = null, hanziSpeed = 1;
  let hzSlide = 0, hzDeckOpen = false;
  let view = 'menu', lastLesson = null;
  let noNavPush = false;
  const chat = [];
  function stop() { if (ctl) { ctl.abort(); ctl = null; } busy = false; hzPause(); hanziChar = null; hzDeckOpen = false; }
  /* Tell the outer history controller which 鱼老师 section is open. */
  function hskPush(extra) {
    if (noNavPush) return;
    if (typeof navPush === 'function') navPush(Object.assign({ v: 'hsk' }, extra));
  }
  /* Back buttons prefer the browser's own Back when it lands on the target. */
  function hskBack(target, fallback) {
    if (typeof navBackTo === 'function' && navBackTo(target)) return;
    fallback();
  }

  function providerChips() {
    const labels = {
      offline: L('Çevrimdışı', 'Offline', '离线引擎'),
      gemini: 'Gemini',
      openai: L('OpenAI uyumlu', 'OpenAI-compatible', 'OpenAI 兼容'),
      anthropic: 'Anthropic',
      claude: 'Claude',
    };
    const list = ['offline', 'gemini', 'openai', 'anthropic'];
    if (hasClaude()) list.push('claude');
    return list.map((k) => `<button class="ai-chip" data-prov="${k}" aria-pressed="${P.provider === k}">${labels[k]}</button>`).join('');
  }

  function statusText() {
    if (!HAS_DATA) return L('Veri yüklenmedi: data/yu-data.js dosyasının bu sayfayla aynı klasörde olduğundan emin ol.', 'Word data not loaded: keep data/yu-data.js next to this page.', '词库未加载：请确认 data/yu-data.js 和本页在同一个文件夹。');
    if (P.provider === 'gemini') {
      if (P.geminiKey) return L('Gemini yapılandırıldı. Çevrimdışı banka yine yedek olarak kullanılır.', 'Gemini is configured. The offline bank is still the fallback.', 'Gemini 已配置。离线词库仍会作为兜底。');
      return L('Gemini API Key henüz yok; çevrimdışı motor kullanılacak.', 'No Gemini API key yet; the offline engine will be used.', 'Gemini 还没有 API Key，会自动使用离线引擎。');
    }
    if (P.provider === 'openai') {
      if (providerReady()) return L(`API hazır · ${P.apiModel}`, `API ready · ${P.apiModel}`, `API 已就绪 · ${P.apiModel}`);
      return L('API Key / Base URL / model doldurulmadı; o zamana kadar çevrimdışı motor kullanılır.', 'Fill in API key, Base URL and model; the offline engine will be used until then.', 'API Key / Base URL / 模型还没填好，会先用离线引擎。');
    }
    if (P.provider === 'anthropic') {
      if (providerReady()) return L(`Anthropic hazır · ${P.apiModel}`, `Anthropic ready · ${P.apiModel}`, `Anthropic 已就绪 · ${P.apiModel}`);
      return L('Anthropic Key ve model doldurulmadı; çevrimdışı motor kullanılır.', 'Fill in the Anthropic key and model; the offline engine will be used until then.', 'Anthropic Key 和模型还没填好，会先用离线引擎。');
    }
    if (P.provider === 'claude') return hasClaude() ? 'Claude ✓' : L('Claude bu ortamda yok; çevrimdışı motor kullanılacak.', 'Claude is not available here; using the offline engine.', '当前环境没有 Claude，会自动使用离线引擎。');
    return L(
      `Çevrimdışı motor · ${DATA.meta && DATA.meta.words ? DATA.meta.words : VOCAB.length} HSK 1–3 + ${GRAMMAR.length} gramer`,
      `Offline engine · ${DATA.meta && DATA.meta.words ? DATA.meta.words : VOCAB.length} HSK 1–3 + ${GRAMMAR.length} grammar`,
      `离线引擎 · ${DATA.meta && DATA.meta.words ? DATA.meta.words : VOCAB.length} HSK 1–3 + ${GRAMMAR.length} 语法`
    );
  }

  function settingsPanel() {
    const saveLabel = L('Kaydet', 'Save', '保存');
    const modelsLabel = L('Modelleri getir', 'Get models', '获取可用模型');
    const testLabel = L('Bağlantıyı test et', 'Test connection', '测试连接');
    if (P.provider === 'gemini') {
      return `<div class="ai-set">
        <label>Gemini API Key</label>
        <div class="ai-mini"><input id="aiKey" type="password" value="${esc(P.geminiKey)}" placeholder="AIza..." autocomplete="off"><button class="btn ghost small" data-act="savekey" type="button">${saveLabel}</button></div>
        <label>Model</label>
        <div class="ai-mini"><input id="aiModel" value="${esc(P.geminiModel)}" placeholder="${GEMINI_DEFAULT}" autocomplete="off"><button class="btn ghost small" data-act="savemodel" type="button">${saveLabel}</button><button class="btn ghost small" data-act="listmodels" type="button">${modelsLabel}</button></div>
        <div class="ai-row" id="aiModels"></div>
        <div class="ai-row"><button class="btn ghost small" data-act="test" type="button">${testLabel}</button><span class="ai-status" id="aiTest"></span></div>
        <p class="ai-lead">${L(
          'Key yalnızca bu tarayıcıda localStorage içinde saklanır. Google AI Studio ücretsiz Key verir. Varsayılan model gemini-3.8-flash; 404 alırsa otomatik olarak kullanılabilir modele geçer.',
          'The key is stored only in this browser localStorage. Google AI Studio offers a free key. The default model is gemini-3.8-flash; on 404 it switches to an available model automatically.',
          'Key 只保存在本机 localStorage。Google AI Studio 可以免费申请。默认模型是 gemini-3.8-flash；遇到 404 会自动切换到可用模型。'
        )}</p>
      </div>`;
    }
    if (P.provider === 'openai') {
      return `<div class="ai-set">
        <label>${L('API sağlayıcı / hazır ayar', 'API provider / preset', 'API 提供方 / 预设')}</label>
        <div class="ai-row">${Object.entries(API_PRESETS).map(([k, v]) => `<button class="ai-chip" data-apipreset="${k}" aria-pressed="${P.apiPreset === k}" type="button">${esc(k === 'custom' ? L('Özel', 'Custom', '自定义') : v.label)}</button>`).join('')}</div>
        <label>API Key</label>
        <div class="ai-mini"><input id="aiApiKey" type="password" value="${esc(P.apiKey)}" placeholder="sk-..." autocomplete="off"><button class="btn ghost small" data-act="apisave" type="button">${saveLabel}</button></div>
        <label>Base URL</label>
        <div class="ai-mini"><input id="aiApiBase" value="${esc(P.apiBase)}" placeholder="https://api.openai.com/v1" autocomplete="off"><button class="btn ghost small" data-act="apisave" type="button">${saveLabel}</button></div>
        <label>Model</label>
        <div class="ai-mini"><input id="aiApiModel" value="${esc(P.apiModel)}" placeholder="gpt-4.1-mini" autocomplete="off"><button class="btn ghost small" data-act="apisave" type="button">${saveLabel}</button><button class="btn ghost small" data-act="apimodels" type="button">${modelsLabel}</button></div>
        <div class="ai-row" id="aiModels"></div>
        <div class="ai-row"><button class="btn ghost small" data-act="test" type="button">${testLabel}</button><span class="ai-status" id="aiTest"></span></div>
        <p class="ai-lead">${L(
          'OpenAI, DeepSeek, Groq, OpenRouter, Mistral, Alibaba DashScope, Ollama / LM Studio gibi OpenAI uyumlu servisler. Base URL genelde <code>/v1</code> ile biter. Alibaba için hazır ayar: <b>Alibaba / Qwen</b> (qwen-plus). Key yalnızca bu tarayıcıda saklanır.',
          'OpenAI-compatible services such as OpenAI, DeepSeek, Groq, OpenRouter, Mistral, Alibaba DashScope, Ollama / LM Studio. The Base URL usually ends with <code>/v1</code>. For Alibaba use the <b>Alibaba / Qwen</b> preset (qwen-plus). The key is stored only in this browser.',
          'OpenAI 兼容服务：OpenAI、DeepSeek、Groq、OpenRouter、Mistral、Alibaba DashScope、Ollama / LM Studio 等。Base URL 通常以 <code>/v1</code> 结尾。阿里云请选 <b>Alibaba / Qwen</b> 预设（qwen-plus）。Key 只保存在本浏览器。'
        )}</p>
      </div>`;
    }
    if (P.provider === 'anthropic') {
      return `<div class="ai-set">
        <label>Anthropic API Key</label>
        <div class="ai-mini"><input id="aiApiKey" type="password" value="${esc(P.apiKey)}" placeholder="sk-ant-..." autocomplete="off"><button class="btn ghost small" data-act="apisave" type="button">${saveLabel}</button></div>
        <label>Base URL</label>
        <div class="ai-mini"><input id="aiApiBase" value="${esc(P.apiBase)}" placeholder="https://api.anthropic.com/v1" autocomplete="off"><button class="btn ghost small" data-act="apisave" type="button">${saveLabel}</button></div>
        <label>Model</label>
        <div class="ai-mini"><input id="aiApiModel" value="${esc(P.apiModel)}" placeholder="claude-sonnet-4-5" autocomplete="off"><button class="btn ghost small" data-act="apisave" type="button">${saveLabel}</button><button class="btn ghost small" data-act="apimodels" type="button">${modelsLabel}</button></div>
        <div class="ai-row" id="aiModels"></div>
        <div class="ai-row"><button class="btn ghost small" data-act="test" type="button">${testLabel}</button><span class="ai-status" id="aiTest"></span></div>
        <p class="ai-lead">${L(
          'Anthropic Messages API doğrudan tarayıcıdan kullanılır; gerekli CORS başlığı otomatik eklenir. Key yalnızca localStorage içinde tutulur.',
          'The Anthropic Messages API is called directly from the browser; the required CORS header is added automatically. The key is kept only in localStorage.',
          'Anthropic Messages API 可直接从浏览器调用，会自动添加必要的 CORS 头。Key 只保存在 localStorage。'
        )}</p>
      </div>`;
    }
    if (P.provider === 'claude') {
      return `<p class="ai-lead">${L('Claude yalnızca window.claude destekleyen ortamlarda kullanılabilir; aksi halde çevrimdışı motor devreye girer.', 'Claude is available only where window.claude exists; otherwise the offline engine is used.', 'Claude 只在支持 window.claude 的环境里可用；否则自动使用离线引擎。')}</p>`;
    }
    return `<p class="ai-lead">${L(
      'Çevrimdışı motor API Key gerektirmez. Gemini, OpenAI uyumlu servisler veya Anthropic seçebilirsin; bağlantı kurulamazsa otomatik olarak çevrimdışına döner.',
      'The offline engine needs no API key. You can choose Gemini, an OpenAI-compatible service or Anthropic; if the connection fails it falls back to offline automatically.',
      '离线引擎不需要 API Key。Gemini、OpenAI 兼容服务或 Anthropic 均可选择；连接失败会自动回到离线。'
    )}</p>`;
  }

  function menu() {
    view = 'menu';
    const weak = P.wrong.filter((w) => w.lv === P.level);
    const rv = kpReview();
    const dueReview = rv ? rv.dueCount() : 0;
    const reviewSub = dueReview
      ? L(`${dueReview} kart hazır`, `${dueReview} cards ready`, `${dueReview} 张卡待复习`)
      : L('Sahip olduğun kartlarla çalış', 'Study with the cards you own', '用你拥有的卡片学习');
    root.innerHTML = `<div class="ai-wrap">
      <div class="ai-card"><p class="section-label">鱼老师 · AI 智能体</p>
        <p class="ai-lead">${esc(T('lead'))}</p>
        <div class="ai-row"><b>${esc(T('level'))}</b>${[1, 2, 3].map((n) => `<button class="ai-chip" data-lv="${n}" aria-pressed="${P.level === n}">HSK ${n}</button>`).join('')}</div>
        <div class="ai-row"><b>${esc(T('engine'))}</b>${providerChips()}</div>
        <p class="ai-status ${providerReady() ? 'ok' : ''}">${esc(statusText())}</p>
      </div>
      <div class="ai-card">
        <p class="section-label">${L('Dersler', 'Courses', '学习课程')}</p>
        <div class="ai-modes">
          <button class="ai-mode" data-go="lessons" type="button"${HAS_DATA && LESSONS.length ? '' : ' disabled'}><b>${esc(T('lessonsBtn'))}</b><span>${LESSONS.length || 0} ${esc(T('lessonsSub'))}</span></button>
          <button class="ai-mode" data-go="gl" type="button"${HAS_DATA && GRAMMAR.length ? '' : ' disabled'}><b>${esc(T('grammarBtn'))}</b><span>${GRAMMAR.length} ${esc(T('grammarSub'))}</span></button>
          <button class="ai-mode" data-go="bank" type="button"${HAS_DATA ? '' : ' disabled'}><b>${esc(T('bankBtn'))}</b><span>${VOCAB.length} ${esc(T('bankSub'))}</span></button>
          <button class="ai-mode" data-go="hzlesson" type="button"><b>${esc(T('hzCourseBtn'))}</b><span>${HZ_COURSE.length} ${esc(T('hzCourseSub'))}</span></button>
          <button class="ai-mode" data-go="hanzi" type="button"${STROKE.length ? '' : ' disabled'}><b>${esc(T('hanziBtn'))}</b><span>${STROKE.length} ${esc(T('hanziSub'))}</span></button>
        </div>
      </div>
      <div class="ai-card">
        <p class="section-label">${L('Alıştırma & Soru', 'Practice & Q&A', '练习与问答')}</p>
        <div class="ai-modes">
          <button class="ai-mode" data-go="flash" type="button"${HAS_DATA ? '' : ' disabled'}><b>${L('Kartlar', 'Flashcards', '抽认卡')}</b><span>${esc(reviewSub)}</span></button>
          <button class="ai-mode" data-go="vocab" type="button"${HAS_DATA ? '' : ' disabled'}><b>${esc(T('vocabBtn'))}</b><span>${esc(T('vocabSub'))}</span></button>
          <button class="ai-mode" data-go="grammar" type="button"${HAS_DATA ? '' : ' disabled'}><b>${esc(T('grammarQuizBtn'))}</b><span>${esc(T('grammarQuizSub'))}</span></button>
          <button class="ai-mode" data-go="chat" type="button"><b>${esc(T('chatBtn'))}</b><span>${esc(T('chatSub'))}</span></button>
        </div>
      </div>
      <div class="ai-card"><div class="ai-row"><b>${esc(T('wrongBook'))} · HSK ${P.level}</b>${weak.length ? weak.map((w) => `<span class="ai-tag">${esc(w.point)}</span>`).join('') : `<span class="ai-lead">${esc(T('noWrong'))}</span>`}</div>
        <div class="ai-row"><button class="btn ghost small" data-act="clear" type="button">${esc(T('clearWrong'))}</button><button class="btn ghost small" data-act="copy" type="button">${esc(T('copyPrompt'))}</button></div>
      </div>
      <div class="ai-card">
        <p class="section-label">${esc(T('aiSettings'))}</p>
        ${settingsPanel()}
      </div>
    </div>`;
    mountFloat();
    hskPush({ hsk: 'menu' });
  }

  // ---------- course / lessons ----------
  function lessonCard(l) {
    const done = isDone(l.id);
    const sub = lessonSub(l);
    return `<button class="ai-lesson${done ? ' done' : ''}" data-lesson="${esc(l.id)}" type="button">
      <span class="ai-lesson-top"><b>${esc(l.zh)}</b>${done ? '<i class="ai-check">✓</i>' : ''}</span>
      ${sub ? `<span class="ai-lesson-tr">${esc(sub)}</span>` : ''}
      <span class="ai-lesson-meta">${esc(lessonMeta(l))}</span>
    </button>`;
  }

  function openLessons() {
    stop();
    view = 'lessons';
    hskPush({ hsk: 'lessons' });
    const done = LESSONS.filter((l) => isDone(l.id)).length;
    root.innerHTML = `<div class="ai-wrap">
      <div class="ai-card">
        <div class="ai-row ai-head"><b>${esc(T('lessonsTitle'))}</b><span class="ai-tag">${done} / ${LESSONS.length}</span><button class="btn text small" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div>
        <p class="ai-lead">${esc(T('lessonsLead'))}</p>
      </div>
      ${[1, 2, 3].map((lv) => {
        const list = LESSONS.filter((l) => l.l === lv);
        if (!list.length) return '';
        const n = list.filter((l) => isDone(l.id)).length;
        return `<div class="ai-card">
          <div class="ai-row ai-head"><p class="section-label">HSK ${lv}</p><span class="ai-tag">${n} / ${list.length}</span></div>
          <div class="ai-lessons">${list.map(lessonCard).join('')}</div>
        </div>`;
      }).join('')}
    </div>`;
    mountFloat();
  }

  function openLesson(id) {
    const l = LESSONS.find((x) => x.id === id);
    if (!l) { openLessons(); return; }
    stop();
    view = 'lesson';
    lastLesson = id;
    hskPush({ hsk: 'lesson', id: id });
    const words = lessonWords(l);
    const gs = lessonGrammar(l);
    const done = isDone(l.id);
    const sub = lessonSub(l);
    root.innerHTML = `<div class="ai-wrap">
      <div class="ai-card">
        <div class="ai-row ai-head"><span class="ai-chip" aria-pressed="true">HSK ${l.l}</span><span class="ai-tag">${done ? esc(T('completed')) : esc(T('course'))}</span><button class="btn text small" data-act="lessons" type="button">${esc(T('lessons'))}</button></div>
        <h2 class="ai-lesson-title">${esc(l.zh)}${sub ? `<span>${esc(sub)}</span>` : ''}</h2>
        <p class="ai-lead"><b>${esc(T('goal'))}:</b> ${esc(lessonGoalText(l))}</p>
        ${l.auto ? `<p class="ai-note">${esc(T('autoNote'))}</p>` : ''}
      </div>
      <div class="ai-card">
        <p class="section-label">1 · ${esc(T('words'))} · ${words.length}</p>
        <div class="ai-words">${words.map((e) => `<button class="ai-word" data-sayzh="${esc(e.s)}" type="button" title="🔊">
          <b>${esc(e.s)}</b><span>${esc(e.p)}</span><em>${esc(glossOf(e))}</em>${e.c ? `<i>${esc(e.c)}</i>` : ''}
        </button>`).join('')}</div>
      </div>
      ${gs.length ? `<div class="ai-card">
        <p class="section-label">2 · ${esc(T('grammar'))} · ${gs.length}</p>
        ${gs.map((g) => `<div class="ai-gcard">
          <div class="ai-ghead"><b>${esc(grammarTitle(g))}</b><span class="ai-tag">HSK ${g.l}</span></div>
          <code>${esc(grammarPattern(g))}</code>
          ${grammarText(g) ? `<p>${esc(grammarText(g))}</p>` : ''}
          ${(g.examples || []).slice(0, 2).map((x) => `<div class="ai-ex"><button class="ai-say" data-sayzh="${esc(x.zh)}" type="button">🔊</button><span>${esc(x.zh)}</span><small>${esc(x.py)}</small>${exampleText(x) ? `<em>${esc(exampleText(x))}</em>` : ''}</div>`).join('')}
          ${grammarPitfall(g) ? `<p class="ai-pitfall">⚠ ${esc(grammarPitfall(g))}</p>` : ''}
        </div>`).join('')}
      </div>` : ''}
      ${l.dialog && l.dialog.length ? `<div class="ai-card">
        <p class="section-label">3 · ${esc(T('dialog'))}</p>
        <div class="ai-dialog">${l.dialog.map((x) => `<div class="ai-line">
          <b>${esc(x.who || '')}</b><span>${esc(x.zh)}</span><small>${esc(x.py || '')}</small>${dialogText(x) ? `<em>${esc(dialogText(x))}</em>` : ''}
          <button class="ai-say" data-sayzh="${esc(x.zh)}" type="button">🔊</button>
        </div>`).join('')}</div>
      </div>` : ''}
      <div class="ai-card"><div class="ai-row">
        <button class="btn big" data-act="lessonQuiz" data-lesson="${esc(l.id)}" type="button">${esc(T('practice'))}</button>
        <button class="btn ghost big" data-act="lessondone" data-lesson="${esc(l.id)}" type="button">${done ? esc(T('completed')) : esc(T('markDone'))}</button>
        <button class="btn ghost big" data-act="lessons" type="button">${esc(T('backLessons'))}</button>
      </div></div>
    </div>`;
    mountFloat();
  }

  function markDone(id) {
    const first = !isDone(id);
    P.done = uniq([...(P.done || []), id]).slice(-400);
    save();
    if (first) {
      pearlLesson('hsk-' + id);
    }
    openLesson(id);
  }

  function lessonQuiz(id) {
    const l = LESSONS.find((x) => x.id === id);
    if (!l) { openLessons(); return; }
    stop();
    view = 'quiz';
    const words = lessonWords(l);
    const items = [];
    const types = P.lang === 'zh' ? ['pinyin', 'char', 'clf'] : ['meaning', 'pinyin', 'char', 'clf'];
    for (const e of shuf(words)) {
      if (items.length >= 4) break;
      const it = makeVocabItem(e, randItem(types), l.l);
      if (it) items.push(it);
    }
    for (const g of shuf(lessonGrammar(l))) {
      if (items.length >= 6) break;
      for (const q of shuf(g.quiz || []).slice(0, 1)) {
        const opts = optsFor(q.correct, q.wrong || []);
        if (opts.length >= 4) items.push({
          stem: q.stem, py: '', correct: q.correct, point: grammarTitle(g),
          why: q.why || '', whyFor: { tr: q.why || '', en: q.whyEn || g.en || q.why || '', zh: `考查语法点：${g.zh}` }, opts,
        });
      }
    }
    if (!items.length) items.push(...quiz('vocab', l.l, 4));
    if (!items.length) { openLesson(id); return; }
    run = { kind: 'lesson', level: l.l, lesson: id, items: items.slice(0, 6), i: 0, ok: 0, note: '', locked: false };
    hskPush({ hsk: 'lessonQuiz', id: id });
    question();
  }

  function openGrammar() {
    stop();
    view = 'grammar';
    hskPush({ hsk: 'grammar' });
    const list = GRAMMAR.filter((g) => g.l === P.level);
    root.innerHTML = `<div class="ai-wrap">
      <div class="ai-card">
        <div class="ai-row ai-head"><b>${esc(T('grammarTitle'))}</b><span class="ai-tag">${list.length} ${L('nokta', 'points', '个语法点')}</span><button class="btn text small" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div>
        <div class="ai-row"><b>${esc(T('level'))}</b>${[1, 2, 3].map((n) => `<button class="ai-chip" data-glv="${n}" aria-pressed="${P.level === n}">HSK ${n}</button>`).join('')}</div>
        <p class="ai-lead">${esc(T('grammarLead'))}</p>
      </div>
      <div class="ai-card">${list.map((g, i) => `<details class="ai-gcard" data-gid="${esc(g.id)}"${i === 0 ? ' open' : ''}>
        <summary><b>${esc(grammarTitle(g))}</b><span>${esc(grammarPattern(g))}</span></summary>
        ${grammarText(g) ? `<p>${esc(grammarText(g))}</p>` : ''}
        ${(g.examples || []).map((x) => `<div class="ai-ex"><button class="ai-say" data-sayzh="${esc(x.zh)}" type="button">🔊</button><span>${esc(x.zh)}</span><small>${esc(x.py)}</small>${exampleText(x) ? `<em>${esc(exampleText(x))}</em>` : ''}</div>`).join('')}
        ${grammarPitfall(g) ? `<p class="ai-pitfall">⚠ ${esc(grammarPitfall(g))}</p>` : ''}
      </details>`).join('')}</div>
    </div>`;
    mountFloat();
    if (list[0]) pearlGrammar(list[0].id);
  }

  function openBank() {
    stop();
    view = 'bank';
    hskPush({ hsk: 'bank' });
    const list = byLevel[P.level] || [];
    root.innerHTML = `<div class="ai-wrap">
      <div class="ai-card">
        <div class="ai-row ai-head"><b>${esc(T('bankTitle'))}</b><span class="ai-tag" id="aiBankCount">${list.length} ${esc(T('wordCount'))}</span><button class="btn text small" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div>
        <div class="ai-row"><b>${esc(T('level'))}</b>${[1, 2, 3].map((n) => `<button class="ai-chip" data-banklv="${n}" aria-pressed="${P.level === n}">HSK ${n}</button>`).join('')}</div>
        <div class="ai-in"><input id="aiBankSearch" placeholder="${esc(T('bankSearch'))}" autocomplete="off"><button class="btn ghost" data-act="bankclear" type="button">${esc(T('clear'))}</button></div>
        <p class="ai-lead">${esc(T('bankLead'))}</p>
      </div>
      <div class="ai-card"><div class="ai-bank" id="aiBankList">${list.map((e) => `<button class="ai-brow" data-sayzh="${esc(e.s)}" data-key="${esc((e.s + ' ' + e.p + ' ' + (e.tr || '') + ' ' + (e.m || '')).toLowerCase())}" type="button">
        <b>${esc(e.s)}</b><span>${esc(e.p)}</span><em>${esc(glossOf(e))}</em>${e.c ? `<i>${esc(e.c)}</i>` : ''}
      </button>`).join('')}</div></div>
    </div>`;
    mountFloat();
  }

  // ---------- 汉字教学 (stroke order, auto-writing) ----------
  function hanziInfo(ch) {
    const e = CHAR_INFO.get(ch);
    if (!e) return { p: '', gloss: '', word: '', l: 0 };
    return {
      p: e.p || '',
      gloss: P.lang === 'zh' ? '' : (P.lang === 'en' ? (e.m || e.tr || '') : (e.tr || e.m || '')),
      word: e.s === ch ? '' : e.s,
      l: e.l || 0,
    };
  }

  function hanziVisible() {
    const q = hanziQuery.trim().toLowerCase();
    const qp = normPy(hanziQuery);
    return STROKE.map((x) => x.char).filter((ch) => {
      const info = CHAR_INFO.get(ch);
      if (hanziLevel && (!info || info.l !== hanziLevel)) return false;
      if (!q && !qp) return true;
      const hay = (ch + ' ' + (info ? `${info.p} ${info.tr || ''} ${info.m || ''}` : '')).toLowerCase();
      return hay.includes(q) || (!!qp && normPy(info ? info.p : '').includes(qp));
    });
  }

  function renderHanziGrid() {
    const grid = $('hanziGrid');
    if (!grid) return;
    const list = hanziVisible();
    const count = $('hanziCount');
    if (count) count.textContent = `${list.length} ${L('karakter', 'characters', '字')}`;
    grid.innerHTML = list.length
      ? list.map((ch) => {
        const info = hanziInfo(ch);
        return `<button class="hz-cell" data-hz="${esc(ch)}" type="button" title="${esc(info.gloss)}"><b>${esc(ch)}</b><small>${esc(info.p)}</small></button>`;
      }).join('')
      : `<p class="ai-lead">${esc(T('hanziEmpty'))}</p>`;
  }

  function openHanzi() {
    stop();
    view = 'hanzi';
    hanziChar = null;
    hskPush({ hsk: 'hanzi' });
    root.innerHTML = `<div class="ai-wrap">
      <div class="ai-card hz-banner">
        <div><b>${esc(T('hzCourseTitle'))}</b><p class="ai-lead">${esc(T('hzCourseLead'))}</p></div>
        <button class="btn big" data-act="hzlesson" type="button">${esc(T('hzStart'))}</button>
      </div>
      <div class="ai-card">
        <div class="ai-row ai-head"><b>${esc(T('hanziTitle'))}</b><span class="ai-tag" id="hanziCount">${hanziVisible().length} ${L('karakter', 'characters', '字')}</span><button class="btn text small" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div>
        <p class="ai-lead">${esc(T('hanziLead'))}</p>
        <div class="ai-row"><input class="hz-search" id="hanziSearch" placeholder="${esc(T('hanziSearch'))}" value="${esc(hanziQuery)}" autocomplete="off"></div>
        <div class="ai-row"><b>${esc(T('level'))}</b>
          <button class="ai-chip" data-hzlv="0" aria-pressed="${hanziLevel === 0}">${esc(T('hanziAll'))}</button>
          ${[1, 2, 3].map((n) => `<button class="ai-chip" data-hzlv="${n}" aria-pressed="${hanziLevel === n}">HSK ${n}</button>`).join('')}
        </div>
      </div>
      <div class="ai-card"><div class="hz-grid" id="hanziGrid"></div></div>
    </div>`;
    renderHanziGrid();
    mountFloat();
  }

  function openHanziChar(ch) {
    const entry = STROKE_BY_CHAR.get(ch);
    if (!entry) { openHanzi(); return; }
    stop();
    view = 'hanziChar';
    hanziChar = ch;
    hskPush({ hsk: 'hanziChar', ch: ch });
    const info = hanziInfo(ch);
    const total = entry.strokes.length;
    let ghost = '', draw = '', dots = '';
    entry.strokes.forEach((s, i) => {
      ghost += `<path d="${s.path}" class="hz-ghost"/>`;
      draw += `<path d="${s.path}" class="hz-stroke"/>`;
      dots += `<circle cx="${s.sx}" cy="${s.sy}" r="3.3" class="hz-dot"/><text x="${s.sx}" y="${(s.sy + 2.2).toFixed(1)}" class="hz-num">${i + 1}</text>`;
    });
    root.innerHTML = `<div class="ai-wrap">
      <div class="ai-card">
        <div class="ai-row ai-head"><b>${esc(T('hanziTitle'))}</b><span class="ai-tag">${total} ${esc(T('hanziStrokes'))}${info.l ? ` · HSK ${info.l}` : ''}</span><button class="btn text small" data-act="hzback" type="button">${esc(T('hanziBack'))}</button></div>
        <div class="hz-stage" id="hzStage">
          <svg class="hz-svg" id="hzSvg" viewBox="0 0 100 100" role="img" aria-label="${esc(ch)} ${esc(T('hanziTitle'))}">${ghost}${draw}${dots}</svg>
        </div>
        <div class="hz-info"><b>${esc(info.p)}</b>${info.gloss ? `<span>${esc(info.gloss)}</span>` : ''}${info.word ? `<small>${esc(info.word)}</small>` : ''}</div>
        <p class="hz-counter" id="hzCounter">0 / ${total} ${esc(T('hanziStrokes'))}</p>
        <div class="hz-controls">
          <button class="btn" data-act="hzplay" type="button">${esc(T('hanziReplay'))}</button>
          <button class="btn ghost" data-act="hzpause" type="button">${esc(T('hanziPause'))}</button>
          <button class="btn ghost" data-act="hzprev" type="button">${esc(T('hanziPrev'))}</button>
          <button class="btn ghost" data-act="hznext" type="button">${esc(T('hanziNext'))}</button>
          <button class="btn ghost" data-act="hzspeed" type="button">${esc(T('hanziSpeed'))} ${hanziSpeed}×</button>
          <button class="btn ghost" data-act="hzfull" type="button">${esc(T('hanziFull'))}</button>
          <button class="btn ghost" data-act="hzlesson" type="button">${esc(T('hzCourseBtn'))}</button>
        </div>
      </div>
    </div>`;
    mountFloat();
    root.setAttribute('tabindex', '-1');
    try { root.focus({ preventScroll: true }); } catch (e) { /* older browsers */ }
    hzPlay();
  }

  function hzPause() {
    if (hzTimer) { clearTimeout(hzTimer); hzTimer = null; }
  }

  function hzPlay() {
    hzPause();
    const svg = $('hzSvg');
    if (!svg) return;
    const paths = [...svg.querySelectorAll('.hz-stroke')];
    paths.forEach((p) => p.classList.remove('on'));
    const counter = $('hzCounter');
    if (counter) counter.textContent = `0 / ${paths.length} ${T('hanziStrokes')}`;
    let i = 0;
    const delay = Math.max(180, Math.round(620 / hanziSpeed));
    const step = () => {
      if (!document.body.contains(svg)) { hzTimer = null; return; }
      if (i >= paths.length) { hzTimer = null; return; }
      paths[i].classList.add('on');
      i++;
      if (counter) counter.textContent = `${i} / ${paths.length} ${T('hanziStrokes')}`;
      hzTimer = setTimeout(step, delay);
    };
    hzTimer = setTimeout(step, 220);
  }

  function hzStep(dir) {
    const list = hanziVisible();
    if (!list.length) return;
    const i = list.indexOf(hanziChar);
    const next = list[(i + dir + list.length) % list.length];
    openHanziChar(next);
  }

  function hzFull() {
    const stage = $('hzStage');
    if (!stage) return;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (stage.requestFullscreen) stage.requestFullscreen().catch(() => { /* denied */ });
  }

  // ---------- 汉字课 · slides ----------
  function hzSvgMarkup(ch, cls = 'hz-svg', dots = true) {
    const entry = STROKE_BY_CHAR.get(ch);
    if (!entry) return '';
    let ghost = '', draw = '', marks = '';
    entry.strokes.forEach((s, i) => {
      ghost += `<path d="${s.path}" class="hz-ghost"/>`;
      draw += `<path d="${s.path}" class="hz-stroke"/>`;
      if (dots) marks += `<circle cx="${s.sx}" cy="${s.sy}" r="3.3" class="hz-dot"/><text x="${s.sx}" y="${(s.sy + 2.2).toFixed(1)}" class="hz-num">${i + 1}</text>`;
    });
    return `<svg class="${cls}" data-hzchar="${esc(ch)}" viewBox="0 0 100 100" role="img" aria-label="${esc(ch)}">${ghost}${draw}${marks}</svg>`;
  }

  function hzAnimate(svg, delay = 220, step = 0) {
    hzPause();
    if (!svg) return;
    const paths = [...svg.querySelectorAll('.hz-stroke')];
    paths.forEach((p) => p.classList.remove('on'));
    if (!paths.length) return;
    const gap = step || Math.max(150, Math.round(620 / hanziSpeed));
    let i = 0;
    const tick = () => {
      if (!document.body.contains(svg)) { hzTimer = null; return; }
      if (i >= paths.length) { hzTimer = null; return; }
      paths[i].classList.add('on');
      i++;
      hzTimer = setTimeout(tick, gap);
    };
    hzTimer = setTimeout(tick, delay);
  }

  const hzL = (o) => (o && (o[P.lang] || o.tr)) || '';

  function hzPointsHTML(s) {
    return `<div class="hz-points">${(s.points || []).map((p) => {
      const clickable = /^[\u4e00-\u9fff]$/.test(p.zh) && STROKE_BY_CHAR.has(p.zh);
      const gloss = P.lang === 'zh' ? '' : (p[P.lang] || p.tr || '');
      const inner = `<b>${esc(p.zh)}</b>${p.p ? `<span>${esc(p.p)}</span>` : ''}${gloss ? `<em>${esc(gloss)}</em>` : ''}${p.ex ? `<small>${esc(p.ex)}</small>` : ''}`;
      return clickable
        ? `<button class="hz-point clickable" data-hzdemo="${esc(p.zh)}" type="button">${inner}</button>`
        : `<div class="hz-point">${inner}</div>`;
    }).join('')}</div>`;
  }

  function hzTimelineHTML(s) {
    return `<div class="hz-timeline">${s.timeline.map((t, i) => `${i ? '<i class="hz-arrow">→</i>' : ''}<div class="hz-tl"><b>${esc(t.zh)}</b><span>${esc(hzL(t))}</span><small>${esc(hzL(t.note))}</small></div>`).join('')}</div>`;
  }

  function hzPictosHTML(s) {
    return `<div class="hz-pictos">${s.pictos.map((ch) => `<button class="hz-picto" data-hzdemo="${esc(ch)}" type="button" title="${esc(ch)}"><svg viewBox="0 0 100 100" aria-hidden="true">${HZ_PICTO[ch] || ''}</svg><b>${esc(ch)}</b></button>`).join('')}</div>`;
  }

  function hzSlideHTML() {
    const s = HZ_COURSE[hzSlide];
    const bullets = (s.bullets && (s.bullets[P.lang] || s.bullets.tr)) || [];
    const demo = s.demo || '';
    const entry = STROKE_BY_CHAR.get(demo);
    const total = entry ? entry.strokes.length : 0;
    return `<div class="hz-deck" id="hzDeck">
      <div class="hz-deck-top">
        <button class="btn text small" data-act="hzlessonclose" type="button">← ${esc(T('hzCourseBack'))}</button>
        <span class="hz-deck-count">${hzSlide + 1} / ${HZ_COURSE.length} · ${esc(T('hzSlideOf'))}</span>
        <button class="btn ghost small" data-act="hzslidefull" type="button">${esc(T('hzFull'))}</button>
      </div>
      <div class="hz-slide">
        <div class="hz-slide-main">
          <p class="hz-slide-kicker">${esc(hzL(s.kicker))}</p>
          <h2>${esc(hzL(s.title))}</h2>
          <p class="hz-slide-lead">${esc(hzL(s.lead))}</p>
          ${s.timeline ? hzTimelineHTML(s) : ''}
          ${s.pictos ? hzPictosHTML(s) : ''}
          ${bullets.length ? `<ul class="hz-slide-list">${bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
          ${s.points ? hzPointsHTML(s) : ''}
          <p class="hz-slide-hint">${esc(T('hzDemoHint'))}</p>
        </div>
        <aside class="hz-slide-demo">
          <div id="hzSlideDemo">${demo ? hzSvgMarkup(demo, 'hz-slide-svg', false) : ''}</div>
          <div class="hz-slide-charlabel"><b>${esc(demo)}</b><span>${total} ${esc(T('hanziStrokes'))}</span></div>
        </aside>
      </div>
      <div class="hz-deck-nav">
        <button class="btn ghost" data-act="hzslideprev" type="button"${hzSlide === 0 ? ' disabled' : ''}>${esc(T('hzPrevSlide'))}</button>
        <span class="hz-deck-dots">${HZ_COURSE.map((_, i) => `<i class="${i === hzSlide ? 'on' : ''}"></i>`).join('')}</span>
        <button class="btn" data-act="hzslidenext" type="button"${hzSlide === HZ_COURSE.length - 1 ? ' disabled' : ''}>${esc(T('hzNextSlide'))}</button>
      </div>
    </div>`;
  }

  function renderHanziSlide() {
    root.innerHTML = `<div class="ai-wrap hz-deck-wrap">${hzSlideHTML()}</div>`;
    mountFloat();
    root.setAttribute('tabindex', '-1');
    try { root.focus({ preventScroll: true }); } catch (e) { /* older browsers */ }
    hzAnimate(root.querySelector('.hz-slide-svg'), 260);
  }

  function openHanziLesson() {
    stop();
    view = 'hzlesson';
    hzDeckOpen = true;
    hzSlide = 0;
    hskPush({ hsk: 'hzlesson' });
    renderHanziSlide();
  }

  function hzGo(delta) {
    if (!hzDeckOpen) return;
    const next = Math.max(0, Math.min(HZ_COURSE.length - 1, hzSlide + delta));
    if (next === hzSlide) return;
    hzSlide = next;
    renderHanziSlide();
  }

  function hzSetDemo(ch) {
    if (!hzDeckOpen || !STROKE_BY_CHAR.has(ch)) return;
    const box = $('hzSlideDemo');
    if (!box) return;
    box.innerHTML = hzSvgMarkup(ch, 'hz-slide-svg', false);
    const label = box.parentElement && box.parentElement.querySelector('.hz-slide-charlabel');
    if (label) label.innerHTML = `<b>${esc(ch)}</b><span>${STROKE_BY_CHAR.get(ch).strokes.length} ${esc(T('hanziStrokes'))}</span>`;
    hzAnimate(box.querySelector('svg'), 120);
  }

  function hzDeckFull() {
    const deck = $('hzDeck');
    if (!deck) return;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (deck.classList.contains('presenting')) { deck.classList.remove('presenting'); return; }
    // Some browsers refuse fullscreen on file:// pages. Fall back to a fixed
    // full-window deck so the presentation still works.
    const fallback = () => {
      if (document.body.contains(deck) && !document.fullscreenElement) deck.classList.add('presenting');
    };
    try {
      const p = deck.requestFullscreen ? deck.requestFullscreen() : null;
      if (p && typeof p.then === 'function') p.then(() => deck.classList.remove('presenting')).catch(fallback);
      else fallback();
    } catch (e) {
      fallback();
    }
    setTimeout(fallback, 400);
  }

  /* Flashcard session: 鱼老师 shows the trading card itself — the one you own,
     with its rarity frame — and grades your self-check. The schedule comes
     from KP.review; card rarity never affects it. */
  function flashMeaning(id) {
    const w = window.KP && window.KP.vocabById ? window.KP.vocabById[id] : null;
    if (!w) return '';
    if (P.lang === 'zh') return w.trad || w.hanzi || '';
    if (P.lang === 'en') return w.en || w.tr || '';
    return w.tr || w.en || '';
  }

  function flashMeta(id) {
    const rv = kpReview();
    if (!rv) return '';
    const e = rv.entryFor(id);
    const lvl = e.level || 0;
    if (!lvl) return '';
    const stars = '<span class="kp-stars" aria-hidden="true">' + '★★★★★'.slice(0, lvl) + '☆☆☆☆☆'.slice(0, 5 - lvl) + '</span>';
    let out = '<span>' + esc(S.albumMastery || 'Mastery') + ' ' + stars + ' ' + lvl + '/5</span>';
    const days = rv.daysUntil(e.due);
    const due = days <= 0 ? (S.albumDueToday || '') :
      days === 1 ? (S.albumDueTomorrow || '') :
      (typeof S.albumDueDays === 'function' ? S.albumDueDays(days) : String(days));
    out += '<span>' + esc(S.albumDue || '') + ' ' + esc(due) + '</span>';
    return '<div class="kp-flash-meta">' + out + '</div>';
  }

  function flashActions(open) {
    if (open) {
      return `<button class="btn ghost big" data-act="flashdont" type="button">${L('Bilmiyorum', "Don't know yet", '还不认识')}</button>
        <button class="btn big kp-flash-know" data-act="flashknow" type="button">${L('Biliyorum', 'I know it', '我认识')}</button>`;
    }
    return `<button class="btn big" data-act="flashflip" type="button">${L('Kartı çevir', 'Flip the card', '翻开卡片')}</button>`;
  }

  function flashHint(open) {
    return open
      ? L('Arkadaki anlamı kontrol et, sonra kendini değerlendir.', 'Check the meaning on the back, then grade yourself.', '看看背面的意思，然后给自己评分。')
      : L('Anlamını hatırla, sonra kartı çevir.', 'Recall the meaning, then flip the card.', '先回忆意思，然后翻开卡片。');
  }

  /* The reverse side of the same card: the meaning in the current UI
     language, plus the mastery stars and the next review date. */
  function flashBack(id) {
    const w = window.KP && window.KP.vocabById ? window.KP.vocabById[id] : null;
    if (!w) return '';
    return '<div class="kp-back">' +
      '<span class="kp-back-glow" aria-hidden="true"></span>' +
      '<span class="kp-back-kicker">' + esc(S.albumMeaning || 'Meaning') + '</span>' +
      '<p class="kp-back-meaning">' + esc(flashMeaning(id) || '—') + '</p>' +
      '<p class="kp-back-hanzi">' + esc(w.hanzi) + (w.pinyin ? ' · ' + esc(w.pinyin) : '') + '</p>' +
      flashMeta(id) +
      '<span class="kp-back-foot">鱼课堂 · HSK ' + w.level + '</span></div>';
  }

  function flashRarityClass(kp, id) {
    const st = kp.cards.load();
    const entry = kp.cards.entry ? kp.cards.entry(st, id) : null;
    const rar = entry && kp.rarity ? kp.rarity(entry.rarity) : null;
    return rar ? 'kp-r-' + rar.id : 'kp-base';
  }

  function flashQuestion() {
    const r = run;
    if (!r || r.kind !== 'flash') return;
    if (r.i >= r.ids.length) { finish(); return; }
    const id = r.ids[r.i];
    const kp = window.KP;
    const w = kp && kp.vocabById ? kp.vocabById[id] : null;
    if (!kp || typeof kp.flashcard !== 'function' || !w) { menu(); return; }
    const open = !!r.flipped;
    const card = kp.flashcard(id);
    const rcls = flashRarityClass(kp, id);
    root.innerHTML = `<div class="ai-wrap"><div class="ai-card kp-flash">
      <div class="ai-row ai-head"><span class="ai-chip" aria-pressed="true">HSK ${w.level} · ${esc(L('Kart', 'Flashcard', '卡片'))}</span><span>${r.i + 1} / ${r.ids.length}</span><button class="btn text small" data-act="menu" type="button">${L('Çık', 'Exit', '退出')}</button></div>
      <div class="kp-flash-stage">
        <div class="kp-flip ${rcls}${open ? ' is-flipped' : ''}">
          <div class="kp-flip-inner"${open ? '' : ` data-act="flashflip" role="button" tabindex="0" aria-label="${esc(L('Kartı çevir', 'Flip the card', '翻开卡片'))}"`}>
            <div class="kp-flip-face kp-flip-front"${open ? ' aria-hidden="true"' : ''}>${card}</div>
            <div class="kp-flip-face kp-flip-back-face"${open ? '' : ' aria-hidden="true"'}>${flashBack(id)}</div>
          </div>
        </div>
      </div>
      <p class="kp-flash-hint">${esc(flashHint(open))}</p>
      <div class="kp-flash-actions">${flashActions(open)}</div>
    </div></div>`;
    mountFloat();
    const focus = root.querySelector(open ? '[data-act="flashknow"]' : '[data-act="flashflip"]');
    if (focus) { try { focus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  /* Flip in place (no re-render) so the 3D turn can actually animate, then
     swap the flip button for the self-grade buttons. */
  function flashFlip() {
    const r = run;
    if (!r || r.kind !== 'flash' || r.flipped) return;
    r.flipped = true;
    const flip = root.querySelector('.kp-flip');
    const inner = flip && flip.querySelector('.kp-flip-inner');
    if (!flip || !inner) { flashQuestion(); return; }
    inner.removeAttribute('data-act');
    inner.removeAttribute('role');
    inner.removeAttribute('tabindex');
    flip.classList.add('is-flipped');
    const front = flip.querySelector('.kp-flip-front');
    const back = flip.querySelector('.kp-flip-back-face');
    if (front) front.setAttribute('aria-hidden', 'true');
    if (back) back.removeAttribute('aria-hidden');
    const hint = root.querySelector('.kp-flash-hint');
    if (hint) hint.textContent = flashHint(true);
    const actions = root.querySelector('.kp-flash-actions');
    if (actions) actions.innerHTML = flashActions(true);
    const focus = root.querySelector('[data-act="flashknow"]');
    if (focus) setTimeout(() => { if (run === r) { try { focus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } }, 320);
  }

  function canTilt() {
    if (typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(hover: hover)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* Same pointer tilt as the album: the card leans toward the cursor and the
     foil/sparkle highlight follows it. */
  function flashTilt(e) {
    if (!canTilt()) return;
    const flip = e.target && e.target.closest ? e.target.closest('.kp-flip') : null;
    if (!flip) return;
    const rect = flip.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    let px = (e.clientX - rect.left) / rect.width - .5;
    let py = (e.clientY - rect.top) / rect.height - .5;
    px = Math.max(-.5, Math.min(.5, px));
    py = Math.max(-.5, Math.min(.5, py));
    flip.style.setProperty('--kp-ry', (px * 8).toFixed(2) + 'deg');
    flip.style.setProperty('--kp-rx', (-py * 6.5).toFixed(2) + 'deg');
    const mx = ((px + .5) * 100).toFixed(1) + '%';
    const my = ((py + .5) * 100).toFixed(1) + '%';
    flip.style.setProperty('--kp-mx', mx);
    flip.style.setProperty('--kp-my', my);
    /* the card itself declares --kp-mx/--kp-my defaults, so the foil and the
       diamond sparkles need the values on the card, not only on the wrapper */
    const card = flip.querySelector('.kp-flip-front .kp-card');
    if (card) {
      card.style.setProperty('--kp-mx', mx);
      card.style.setProperty('--kp-my', my);
    }
  }

  function flashTiltEnd(e) {
    const flip = e.target && e.target.closest ? e.target.closest('.kp-flip') : null;
    if (!flip) return;
    const to = e.relatedTarget;
    if (to && to.nodeType && flip.contains(to)) return;
    ['--kp-rx', '--kp-ry', '--kp-mx', '--kp-my'].forEach((p) => flip.style.removeProperty(p));
    const card = flip.querySelector('.kp-flip-front .kp-card');
    if (card) { card.style.removeProperty('--kp-mx'); card.style.removeProperty('--kp-my'); }
  }

  function startFlash() {
    stop();
    view = 'quiz';
    if (!HAS_DATA) { menu(); return; }
    const rv = kpReview();
    const kp = window.KP;
    if (!rv || !kp || typeof kp.flashcard !== 'function') { menu(); return; }
    hskPush({ hsk: 'flash' });
    const cfg = kp.CONFIG && kp.CONFIG.review;
    const limit = (cfg && cfg.session) || 10;
    const ids = rv.queue(limit, P.level).map((w) => w.id);
    if (!ids.length) {
      root.innerHTML = `<div class="ai-wrap"><div class="ai-card ai-end"><p class="ai-stem">✓</p>
        <p>${L('Şu an tekrar bekleyen kart yok. Yeni kartlarla devam edebilirsin.', 'No cards are due right now. You can keep going with new cards.', '现在没有待复习的卡片，可以继续学新卡片。')}</p>
        <div class="ai-row"><button class="btn big" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div></div></div>`;
      mountFloat();
      return;
    }
    run = { kind: 'flash', ids, i: 0, ok: 0, flipped: false, locked: false };
    flashQuestion();
  }

  function flashGrade(ok) {
    const r = run;
    if (!r || r.kind !== 'flash' || r.locked) return;
    const id = r.ids[r.i];
    if (!id) return;
    r.locked = true;
    const rv = kpReview();
    const w = window.KP && window.KP.vocabById ? window.KP.vocabById[id] : null;
    if (rv) rv.grade(id, !!ok);
    if (ok) {
      r.ok++;
      if (w) pearlWord(w.level, w.hanzi);
      pearlDaily();
    }
    r.i++;
    r.flipped = false;
    r.locked = false;
    flashQuestion();
  }

  async function start(kind) {
    if (kind === 'flash') { startFlash(); return; }
    stop();
    view = 'quiz';
    if (!HAS_DATA) { menu(); return; }
    hskPush({ hsk: 'quiz', kind: kind });
    ctl = new AbortController();
    const sig = ctl.signal;
    root.innerHTML = `<div class="ai-wrap"><div class="ai-card ai-load">${L('鱼老师 soruları hazırlıyor…', 'Teacher Yu is preparing questions…', '鱼老师正在出题…')}<div><button class="btn ghost small" data-act="menu" type="button">${L('İptal', 'Cancel', '取消')}</button></div></div></div>`;
    mountFloat();
    let items = null, note = '';
    if (providerReady()) {
      try {
        if (P.provider === 'claude') {
          const s = await getSample();
          if (s) items = clean(await s.json(qPrompt(kind), { signal: sig, modelTier: 'quick', cache: false }));
        } else {
          items = clean(await jsonAI(qPrompt(kind), sig));
        }
        if (!items.length) { items = null; note = P.lang === 'en' ? 'The AI reply had the wrong format; using the offline question bank.' : P.lang === 'zh' ? 'AI 返回格式不对，改用离线题库。' : 'AI yanıtı beklenen biçimde değil; çevrimdışı soru bankası kullanılıyor.'; }
      } catch (e) {
        if (sig.aborted) return;
        console.warn('[yu] AI quiz request failed:', e);
        const detail = e && e.message ? ` (${e.message})` : '';
        note = P.lang === 'en'
          ? `Could not reach the AI; using the offline question bank.${detail}`
          : P.lang === 'zh'
            ? `AI 连不上，改用离线题库。${detail}`
            : `AI'ya ulaşılamadı; çevrimdışı soru bankası kullanılıyor.${detail}`;
      }
    } else if (P.provider !== 'offline') {
      note = L('AI henüz yapılandırılmadı; çevrimdışı soru bankası kullanılıyor.', 'The AI is not configured yet; using the offline question bank.', 'AI 还没有配置好，先用离线题库。');
    }
    if (!items) items = quiz(kind, P.level, 5);
    if (!items.length) items = quiz(kind, P.level, 5);
    run = { kind, items, i: 0, ok: 0, note, locked: false };
    question();
  }

  function question() {
    const r = run, q = r.items[r.i];
    if (!q) { finish(); return; }
    r.locked = false;
    const kindLabel = r.kind === 'vocab'
      ? L('Kelime', 'Vocabulary', '词语')
      : r.kind === 'grammar'
        ? L('Gramer', 'Grammar', '语法')
        : L('Ders alıştırması', 'Lesson practice', '课程练习');
    const shownLevel = q.level || r.level || P.level;
    root.innerHTML = `<div class="ai-wrap"><div class="ai-card">
      <div class="ai-row ai-head"><span class="ai-chip" aria-pressed="true">HSK ${shownLevel} · ${kindLabel}</span><span>${r.i + 1} / ${r.items.length}</span><button class="btn text small" data-act="${r.kind === 'lesson' ? 'lessonBack' : 'menu'}"${r.kind === 'lesson' ? ` data-lesson="${esc(r.lesson)}"` : ''} type="button">${L('Çık', 'Exit', '退出')}</button></div>
      ${r.note && r.i === 0 ? `<p class="ai-note">${esc(r.note)}</p>` : ''}
      <p class="ai-stem">${esc(q.stem).replace('____', '<span class="ai-blank">____</span>')}</p>
      <div class="ai-opts">${q.opts.map((o, k) => `<button class="ai-opt${(/[a-zA-ZçğıöşüÇĞİÖŞÜ]/.test(o) && String(o).length > 4) ? ' text' : ''}" data-pick="${k}" type="button">${esc(o)}</button>`).join('')}</div>
      <div id="aiFb"></div></div></div>`;
    mountFloat();
  }

  function pick(k) {
    const r = run;
    if (!r || r.locked) return;
    r.locked = true;
    const q = r.items[r.i], ok = q.opts[k] === q.correct;
    root.querySelectorAll('.ai-opt').forEach((b, j) => { b.disabled = true; if (q.opts[j] === q.correct) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    const blank = root.querySelector('.ai-blank');
    if (blank) blank.textContent = q.correct;
    const key = q.point || q.correct;
    P.wrong = P.wrong.filter((w) => w.point !== key);
    if (ok) {
      r.ok++;
      if (r.kind !== 'grammar') pearlWord(q.level || r.level || P.level, q.point);
      pearlDaily();
    } else {
      P.wrong.push({ point: key, lv: r.level || P.level });
    }
    P.wrong = P.wrong.slice(-20);
    save();
    const why = q.whyFor ? (q.whyFor[P.lang] || q.why) : q.why;
    const good = L('Doğru!', 'Correct!', '答对了！');
    const bad = L(`Tam değil — doğru cevap「${esc(q.correct)}」`, `Not quite — the correct answer is「${esc(q.correct)}」`, `再想想，正确答案是「${esc(q.correct)}」`);
    const next = r.i + 1 < r.items.length
      ? L('Sonraki', 'Next', '下一题')
      : L('Sonuçları gör', 'See results', '看结果');
    $('aiFb').innerHTML = `<div class="ai-why ${ok ? 'ok' : 'no'}"><b>${ok ? good : bad}</b>
      ${q.py ? `<div class="ai-py">${esc(q.py)}</div>` : ''}${q.point ? `<div class="ai-tag">${esc(q.point)}</div>` : ''}
      <p>${esc(why)}</p></div><button class="btn big" data-act="next" type="button">${next}</button>`;
  }

  function finish() {
    const r = run, n = r.kind === 'flash' ? r.ids.length : r.items.length, perfect = r.ok === n;
    if (r.kind === 'flash') {
      const rv = kpReview();
      const due = rv ? rv.dueCount() : 0;
      const msg = perfect
        ? L('Hepsi tamam — bu kartlar daha ileri bir tarihte tekrar gelecek.', 'All done — those cards are now due later.', '全部完成！这些卡片下次复习的时间更远了。')
        : L('Bilmediklerin tekrar kuyruğuna döndü; bir sonraki turda yeniden çıkacak.', 'The ones you did not know went back into the queue for the next round.', '不认识的卡片已放回复习队列，下一轮会再出现。');
      const dueLine = due > 0
        ? L(`${due} kart hâlâ bekliyor.`, `${due} cards are still due.`, `还有 ${due} 张卡待复习。`)
        : L('Şu an bekleyen kart yok.', 'Nothing is due right now.', '目前没有待复习的卡片。');
      root.innerHTML = `<div class="ai-wrap"><div class="ai-card ai-end"><p class="ai-stem">${r.ok} / ${n}</p>
        <p>${esc(msg)}</p><p class="ai-lead">${esc(dueLine)}</p>
        <div class="ai-row"><button class="btn big" data-act="again" type="button">${L('Tekrar', 'Review again', '再复习')}</button><button class="btn ghost big" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div></div></div>`;
      mountFloat();
      return;
    }
    if (r.kind === 'lesson') {
      const passed = r.ok >= Math.ceil(n * 0.6);
      if (passed) P.done = uniq([...(P.done || []), r.lesson]).slice(-400);
      save();
      const msg = passed
        ? L('Harika! Bu dersi tamamladın; inciler hesabına eklendi.', 'Great! You completed this lesson and the pearls are in your wallet.', '全对！这一课完成了，珍珠已存入钱包。')
        : L('Kelimeleri ve diyaloğu gözden geçir, sonra tekrar dene.', 'Review the vocabulary and dialogue, then try again.', '再复习一下生词和对话，然后重新练习。');
      root.innerHTML = `<div class="ai-wrap"><div class="ai-card ai-end"><p class="ai-stem">${r.ok} / ${n}</p>
        <p>${esc(msg)}</p>
        <div class="ai-row"><button class="btn big" data-act="lessonQuiz" data-lesson="${esc(r.lesson)}" type="button">${L('Tekrar dene', 'Try again', '再练一次')}</button>
        <button class="btn ghost big" data-act="lessonBack" data-lesson="${esc(r.lesson)}" type="button">${L('Derse dön', 'Back to lesson', '回到课程')}</button>
        <button class="btn ghost big" data-act="lessons" type="button">${esc(T('lessons'))}</button></div></div></div>`;
      mountFloat();
      return;
    }
    const msg = perfect
      ? L('Harika! Doğru cevaplar için inciler hesabına eklendi.', 'Perfect! Pearls for your correct answers are in your wallet.', '全对！答对的珍珠已存入钱包。')
      : L('Yanlış cevaplar yanlış defterine kaydedildi; bir sonraki turda önce onlar sorulacak.', 'Wrong answers were saved to your mistake notebook and will be reviewed first next round.', '错的题已经记进错题本，下一轮会优先复习。');
    root.innerHTML = `<div class="ai-wrap"><div class="ai-card ai-end"><p class="ai-stem">${r.ok} / ${n}</p>
      <p>${esc(msg)}</p>
      <div class="ai-row"><button class="btn big" data-act="again" type="button">${L('Tekrar oyna', 'Play again', '再来一轮')}</button><button class="btn ghost big" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div></div></div>`;
    mountFloat();
  }

  function fmtCount(n) {
    const v = Number(n);
    if (!isFinite(v)) return '';
    try {
      return v.toLocaleString(P.lang === 'en' ? 'en-US' : P.lang === 'zh' ? 'zh-CN' : 'tr-TR');
    } catch (e) { return String(v); }
  }

  /* One small line under an online reply: total tokens and the in/out split. */
  function usageText(usage) {
    if (!usage) return '';
    const input = Number(usage.input) || 0;
    const output = Number(usage.output) || 0;
    const total = Number(usage.total) || (input + output);
    if (!total) return '';
    const split = usage.input != null || usage.output != null
      ? (P.lang === 'en' ? ` · in ${fmtCount(input)} · out ${fmtCount(output)}`
        : P.lang === 'zh' ? ` · 输入 ${fmtCount(input)} · 输出 ${fmtCount(output)}`
          : ` · giriş ${fmtCount(input)} · çıkış ${fmtCount(output)}`)
      : '';
    return P.lang === 'en' ? `${fmtCount(total)} tokens${split}`
      : P.lang === 'zh' ? `${fmtCount(total)} 个 token${split}`
        : `${fmtCount(total)} token${split}`;
  }

  function appendUsage(el, usage) {
    const text = usageText(usage);
    if (!el || !text) return;
    const old = el.querySelector ? el.querySelector('.ai-usage') : null;
    if (old) old.remove();
    const small = document.createElement('small');
    small.className = 'ai-usage';
    small.textContent = text;
    el.appendChild(small);
  }

  function addMsg(who, text, usage) {
    const d = document.createElement('div');
    d.className = `ai-msg ${who}`;
    d.textContent = text;
    appendUsage(d, usage);
    const log = $('aiLog');
    if (log) { log.appendChild(d); log.scrollTop = log.scrollHeight; }
    return d;
  }

  function openChat() {
    view = 'chat';
    hskPush({ hsk: 'chat' });
    const tag = P.provider === 'offline'
      ? L('Çevrimdışı', 'Offline', '离线')
      : P.provider === 'gemini' ? 'Gemini'
        : P.provider === 'openai' ? 'API'
          : P.provider === 'anthropic' ? 'Anthropic' : 'Claude';
    const chips = P.lang === 'en'
      ? ['apple meaning', 'how to use 把', 'what is the card album?', 'how do flashcards work?', 'ask me a question', '我昨天去了商店买东西很多']
      : P.lang === 'zh'
        ? ['苹果 什么意思？', '把 怎么用？', '卡册是什么？', '闪卡怎么复习？', '给我出个问题', '我昨天去了商店买东西很多']
        : ['苹果 ne demek?', '把 nasıl kullanılır?', 'kart albümü nedir?', 'flashcard nasıl çalışır?', 'bana soru sor', '我昨天去了商店买东西很多'];
    root.innerHTML = `<div class="ai-wrap"><div class="ai-card">
      <div class="ai-row ai-head"><b>鱼老师 · HSK ${P.level}</b><span class="ai-tag">${tag}</span><button class="btn text small" data-act="menu" type="button">${L('Geri', 'Back', '返回')}</button></div>
      <div class="ai-chat" id="aiLog"></div>
      <div class="ai-row">${chips.map((t) => `<button class="ai-chip" data-say="${esc(t)}" type="button">${esc(t)}</button>`).join('')}</div>
      <div class="ai-in"><input id="aiInput" placeholder="${L('Türkçe, İngilizce veya 中文 yaz…', 'Type Turkish, English or 中文…', '输入土耳其语、英语或中文…')}" maxlength="240" autocomplete="off"><button class="btn" data-act="send" type="button">${L('Gönder', 'Send', '发送')}</button><button class="btn ghost" data-act="stopgen" type="button">${L('Durdur', 'Stop', '停止')}</button></div></div></div>`;
    addMsg('bot', P.lang === 'en'
      ? `Hello! I am Teacher Yu. Let us chat in HSK ${P.level} Chinese — I will correct your sentences. Ask me about any site feature too (album, pearls, packs, flashcards, games), or give a short command like “open my album”.`
      : P.lang === 'zh'
        ? `你好！我是鱼老师。我们用 HSK ${P.level} 级的汉语聊天吧，我会帮你改句子。也可以问我本站任何功能（卡册、珍珠、卡包、闪卡、游戏），或者说短命令“打开卡册”。`
        : `Merhaba! Ben 鱼老师. HSK ${P.level} seviyesinde sohbet edelim; cümlelerini düzelteceğim. Sitenin herhangi bir özelliğini de sorabilirsin (albüm, inciler, paketler, flashcard, oyunlar) ya da “kart albümünü aç” gibi kısa komutlar verebilirsin.`);
    chat.forEach((m) => addMsg(m.role === 'user' ? 'me' : 'bot', m.content, m.usage));
    mountFloat();
  }

  async function send(text) {
    text = (text || '').trim();
    if (!text || busy || !$('aiLog')) return;
    addMsg('me', text);
    chat.push({ role: 'user', content: text });
    const bot = addMsg('bot', '…');
    busy = true;
    ctl = new AbortController();
    const msgs = chat.slice(-7).map((m) => ({ role: m.role, content: m.content }));
    try {
      const out = await chatAI(msgs, { signal: ctl.signal, onText: ({ text: t }) => { bot.textContent = t; $('aiLog').scrollTop = 1e9; } });
      bot.textContent = out.text;
      appendUsage(bot, out.usage);
      chat.push({ role: 'assistant', content: out.text, usage: out.usage || null });
    } catch (e) {
      if (e && e.name === 'AbortError') { bot.textContent = L('Durduruldu.', 'Stopped.', '已停止。'); return; }
      const fallback = answer(text, { level: P.level, lang: P.lang });
      bot.textContent = fallback + (P.provider !== 'offline' ? L('\n\n(AI\'ya ulaşılamadı; çevrimdışı motora geçildi.)', '\n\n(AI unavailable; switched to the offline engine.)', '\n\n(AI 连不上，已切换到离线引擎。)') : '');
      chat.push({ role: 'assistant', content: bot.textContent });
    } finally { busy = false; }
  }

  // ---------- floating quick-ask widget ----------
  let floatOpen = false, miniBusy = false, miniCtl = null, aiFloatWin = null;
  const miniChat = [];
  function miniGreeting() {
    if (P.lang === 'en') return 'Hi! I am Teacher Yu, your offline assistant. Ask me about a word, grammar or a sentence — or any site feature: card album, pearls, packs, flashcards, games, fish tank, settings. You can also give short commands like “open my album”, “buy a pack”, “open games”.';
    if (P.lang === 'zh') return '你好！我是鱼老师，你的离线助手。可以问我词语、语法、句子，也可以问本站任何功能：卡册、珍珠、卡包、闪卡、游戏、鱼缸、设置。还可以说短命令：“打开卡册”“买卡包”“打开游戏”。';
    return 'Merhaba! Ben 鱼老师, çevrimdışı asistanın. Kelime, gramer veya cümle sorabilirsin; sitenin her özelliğini de sorabilirsin: kart albümü, inciler, paketler, flashcard, oyunlar, akvaryum, ayarlar. Kısa komut da verebilirsin: “kart albümünü aç”, “paket al”, “oyunları aç”.';
  }
  function syncFloat() {
    if (typeof document === 'undefined') return;
    const wrap = document.getElementById('aiFloat');
    if (!wrap) return;
    const btn = wrap.querySelector('.ai-float-btn');
    const title = document.getElementById('aiFloatTitle');
    const close = wrap.querySelector('.ai-float-x');
    const input = document.getElementById('aiFloatInput');
    const send = wrap.querySelector('[data-act="floatSend"]');
    const panel = document.getElementById('aiFloatPanel');
    const ph = P.lang === 'en' ? 'Ask anything or give a command…' : P.lang === 'zh' ? '问任何问题，或输入命令…' : 'Bir şey sor ya da komut ver…';
    if (btn) { btn.setAttribute('aria-label', L('鱼老师 hızlı soru', 'Teacher Yu quick ask', '鱼老师快捷问答')); btn.setAttribute('aria-expanded', String(!!floatOpen)); }
    if (title) title.textContent = '鱼老师 · ' + L('Hızlı soru', 'Quick ask', '快捷问答');
    if (close) close.setAttribute('aria-label', L('Kapat', 'Close', '关闭'));
    if (input) { input.placeholder = ph; input.setAttribute('aria-label', L('鱼老师 hızlı soru', 'Teacher Yu quick ask', '鱼老师快捷问答')); }
    if (send) send.textContent = L('Gönder', 'Send', '发送');
    if (panel) panel.hidden = !floatOpen;
    if (floatOpen && aiFloatWin) aiFloatWin.refresh();
  }
  function floatClick(e) {
    const t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    const act = t.getAttribute('data-act');
    if (act === 'floatToggle') {
      floatOpen = !floatOpen;
      syncFloat();
      if (floatOpen) { renderMiniLog(); const i = $('aiFloatInput'); if (i) { try { i.focus(); } catch (err) { /* ignore */ } } }
    } else if (act === 'floatClose') {
      floatOpen = false;
      syncFloat();
    } else if (act === 'floatSend') {
      const i = $('aiFloatInput'); if (i) { const v = i.value; i.value = ''; miniSend(v); }
    } else return;
    e.stopPropagation();
  }
  function floatKey(e) {
    if (e.key === 'Escape' && floatOpen) { floatOpen = false; syncFloat(); return; }
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.target && e.target.id === 'aiFloatInput') { e.preventDefault(); const i = e.target; const v = i.value; i.value = ''; miniSend(v); }
  }
  function renderMiniLog() {
    const log = $('aiFloatLog');
    if (!log) return;
    if (!miniChat.length) miniChat.push({ role: 'assistant', content: miniGreeting() });
    log.innerHTML = '';
    for (const m of miniChat) {
      const d = document.createElement('div');
      d.className = 'ai-float-msg ' + (m.role === 'user' ? 'me' : 'bot');
      d.textContent = m.content;
      appendUsage(d, m.usage);
      log.appendChild(d);
    }
    log.scrollTop = log.scrollHeight;
  }
  /* The floating assistant lives on <body>, not inside #hskView, so it is
     reachable on every screen of the site (home, games, lessons, album...). */
  function mountFloat() {
    if (typeof document === 'undefined' || !document.body) return;
    let wrap = document.getElementById('aiFloat');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'ai-float';
      wrap.id = 'aiFloat';
      const moveHint = L('Taşımak için sürükle; ok tuşlarıyla kaydır, çift tıklayınca başlangıç yerine döner',
        'Drag to move; arrow keys nudge it, double-click to reset', '拖动可移动；方向键微调，双击复位');
      wrap.innerHTML = `<button class="ai-float-btn" data-act="floatToggle" type="button" aria-label="鱼老师" aria-expanded="false" aria-controls="aiFloatPanel">🐟<span>鱼老师</span></button>
        <div class="ai-float-panel" id="aiFloatPanel" role="dialog" aria-label="鱼老师" hidden>
          <div class="ai-float-head" tabindex="0" aria-label="${moveHint}"><b id="aiFloatTitle">鱼老师 · ${L('Hızlı soru', 'Quick ask', '快捷问答')}</b><button class="ai-float-x" data-act="floatClose" type="button" aria-label="${L('Kapat', 'Close', '关闭')}">×</button></div>
          <div class="ai-float-log" id="aiFloatLog" aria-live="polite"></div>
          <div class="ai-float-in"><input id="aiFloatInput" maxlength="200" autocomplete="off" aria-label="鱼老师"><button class="btn small" data-act="floatSend" type="button">${L('Gönder', 'Send', '发送')}</button></div>
          <div class="ai-float-resize" aria-hidden="true"></div>
        </div>`;
      wrap.addEventListener('click', floatClick);
      wrap.addEventListener('keydown', floatKey);
    }
    if (wrap.parentNode !== document.body) document.body.appendChild(wrap);
    if (!aiFloatWin && window.FloatWin && typeof window.FloatWin.attach === 'function') {
      const panelEl = wrap.querySelector('#aiFloatPanel');
      if (panelEl) aiFloatWin = window.FloatWin.attach(panelEl, {
        id: 'ai', handle: '.ai-float-head', resize: '.ai-float-resize',
        minW: 250, minH: 190, margin: 8
      });
    }
    syncFloat();
    renderMiniLog();
  }
  async function miniSend(text) {
    text = (text || '').trim();
    if (!text || miniBusy) return;
    miniChat.push({ role: 'user', content: text });
    const bot = { role: 'assistant', content: '…' };
    miniChat.push(bot);
    renderMiniLog();
    miniBusy = true;
    const useAI = providerReady() && P.provider !== 'offline';
    if (useAI) miniCtl = new AbortController();
    try {
      const context = miniChat.filter((m) => m.content !== '…').slice(-6).map((m) => ({ role: m.role, content: m.content }));
      const out = await chatAI(context, { signal: miniCtl ? miniCtl.signal : undefined });
      bot.content = out.text;
      bot.usage = out.usage || null;
    } catch (e) {
      const fallback = answer(text, { level: P.level, lang: P.lang });
      bot.content = fallback + (useAI ? L('\n\n(AI\'ya ulaşılamadı; çevrimdışı motora geçildi.)', '\n\n(AI unavailable; switched to the offline engine.)', '\n\n(AI 连不上，已切换到离线引擎。)') : '');
    } finally {
      miniBusy = false;
      miniCtl = null;
      renderMiniLog();
    }
  }

  function saveKey() {
    const i = $('aiKey'); if (!i) return;
    P.geminiKey = i.value.trim(); save();
    const t = $('aiTest'); if (t) t.textContent = L('Kaydedildi.', 'Saved.', '已保存。');
  }
  function saveModel() {
    const i = $('aiModel'); if (!i) return;
    P.geminiModel = i.value.trim().replace(/^models\//i, '') || GEMINI_DEFAULT; save();
    const t = $('aiTest'); if (t) t.textContent = L('Kaydedildi.', 'Saved.', '已保存。');
  }
  function saveApi() {
    const k = $('aiApiKey'), b = $('aiApiBase'), m = $('aiApiModel');
    if (k) P.apiKey = k.value.trim();
    if (b) P.apiBase = b.value.trim().replace(/\/+$/, '');
    if (m) P.apiModel = m.value.trim();
    save();
    const t = $('aiTest'); if (t) t.textContent = L('Kaydedildi.', 'Saved.', '已保存。');
  }
  function applyPreset(key) {
    const p = API_PRESETS[key];
    if (!p) return;
    P.apiPreset = key;
    P.apiStyle = p.style;
    if (p.base) P.apiBase = p.base;
    if (p.model) P.apiModel = p.model;
    save();
    menu();
  }
  function switchProvider(provider) {
    if (provider === 'anthropic') {
      P.apiStyle = 'anthropic';
      P.apiPreset = 'anthropic';
      P.apiBase = API_PRESETS.anthropic.base;
      P.apiModel = API_PRESETS.anthropic.model;
    } else if (provider === 'openai' && P.apiStyle !== 'openai') {
      P.apiStyle = 'openai';
      P.apiPreset = 'openai';
      P.apiBase = API_PRESETS.openai.base;
      P.apiModel = API_PRESETS.openai.model;
    }
    P.provider = provider;
    save();
    menu();
  }
  function setLang(lang, opts = {}) {
    if (!LANG[lang]) return;
    P.lang = lang;
    save();
    if (opts.persist !== false) {
      // Mirror to the shared key and tell the game/classroom to switch too.
      try { localStorage.setItem('yu-lang', lang); } catch (e) { /* storage unavailable */ }
      try { window.dispatchEvent(new CustomEvent('yu-lang', { detail: lang })); } catch (e) { /* no window */ }
    }
    // Refresh the floating assistant's greeting when it has no real chat yet.
    if (miniChat.length === 1 && miniChat[0].role === 'assistant') miniChat[0].content = miniGreeting();
    // The quick-ask widget lives on <body>; keep its labels in the new language
    // even before the HSK view has ever been opened.
    mountFloat();
    // The language can change from the general settings before the HSK view has
    // ever been opened; there is nothing else rendered to refresh yet.
    if (!root) return;
    // Re-render whatever section is open so the change is visible everywhere.
    // A language switch is not a navigation step in browser history.
    noNavPush = true;
    try {
      if (view === 'lesson' && lastLesson) openLesson(lastLesson);
      else if (view === 'lessons') openLessons();
      else if (view === 'grammar') openGrammar();
      else if (view === 'bank') openBank();
      else if (view === 'hanzi') openHanzi();
      else if (view === 'hanziChar' && hanziChar) openHanziChar(hanziChar);
      else if (view === 'hzlesson') { hzDeckOpen = true; renderHanziSlide(); }
      else if (view === 'quiz' && run) { if (run.kind === 'flash') flashQuestion(); else question(); }
      else if (view === 'chat') openChat();
      else menu();
    } finally { noNavPush = false; }
  }
  // The general settings panel changes the site language and emits
  // `yu-lang`; the standalone game emits `tone-lang`. Follow both.
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    const onSharedLang = (e) => {
      const v = e && e.detail;
      if (v && v !== P.lang && LANG[v]) setLang(v, { persist: false });
    };
    window.addEventListener('yu-lang', onSharedLang);
    window.addEventListener('tone-lang', onSharedLang);
  }

  async function listModels() {
    const t = $('aiTest'), box = $('aiModels');
    if (!t || !box) return;
    if (!P.geminiKey) { t.textContent = L('Önce API Key gir.', 'Fill in the API key first.', '请先填写 API Key。'); t.className = 'ai-status no'; return; }
    t.textContent = L('Modeller getiriliyor…', 'Fetching models…', '正在获取模型…'); t.className = 'ai-status';
    box.innerHTML = '';
    try {
      const list = await geminiModels();
      if (!list.length) { t.textContent = L('Bu Key için kullanılabilir model yok.', 'This key has no usable generation models.', '这个 Key 没有可用的生成模型。'); t.className = 'ai-status no'; return; }
      t.textContent = L(`${list.length} model bulundu; geçmek için birine dokun.`, `Found ${list.length} models; tap one to switch.`, `找到 ${list.length} 个模型，点一个即可切换。`);
      t.className = 'ai-status ok';
      box.innerHTML = list.slice(0, 40).map((m) => `<button class="ai-chip" data-model="${esc(m)}" aria-pressed="${P.geminiModel === m}" type="button">${esc(m)}</button>`).join('');
    } catch (e) {
      t.textContent = L('Getirme başarısız: ', 'Fetch failed: ', '获取失败：') + (e && e.message ? e.message : L('bilinmeyen hata', 'unknown error', '未知错误'));
      t.className = 'ai-status no';
    }
  }
  async function listApiModels() {
    const t = $('aiTest'), box = $('aiModels');
    if (!t || !box) return;
    if (!P.apiBase) { t.textContent = L('Önce Base URL gir.', 'Fill in the Base URL first.', '请先填写 Base URL。'); t.className = 'ai-status no'; return; }
    if (!P.apiKey && !/localhost|127\.0\.0\.1/i.test(P.apiBase)) { t.textContent = L('Önce API Key gir.', 'Fill in the API key first.', '请先填写 API Key。'); t.className = 'ai-status no'; return; }
    t.textContent = L('Modeller getiriliyor…', 'Fetching models…', '正在获取模型…'); t.className = 'ai-status';
    box.innerHTML = '';
    try {
      const list = await apiModels();
      if (!list.length) { t.textContent = L('Bu API kullanılabilir model döndürmedi.', 'This API returned no usable models.', '这个 API 没有返回可用模型。'); t.className = 'ai-status no'; return; }
      t.textContent = L(`${list.length} model bulundu; geçmek için birine dokun.`, `Found ${list.length} models; tap one to switch.`, `找到 ${list.length} 个模型，点一个即可切换。`);
      t.className = 'ai-status ok';
      box.innerHTML = list.slice(0, 60).map((m) => `<button class="ai-chip" data-apimodel="${esc(m)}" aria-pressed="${P.apiModel === m}" type="button">${esc(m)}</button>`).join('');
    } catch (e) {
      t.textContent = L('Getirme başarısız: ', 'Fetch failed: ', '获取失败：') + (e && e.message ? e.message : L('bilinmeyen hata', 'unknown error', '未知错误'));
      t.className = 'ai-status no';
    }
  }
  async function testProvider() {
    const t = $('aiTest');
    if (!t) return;
    if (P.provider === 'gemini') {
      if (!P.geminiKey) { t.textContent = L('Önce API Key gir.', 'Fill in the API key first.', '请先填写 API Key。'); t.className = 'ai-status no'; return; }
      t.textContent = L('Test ediliyor…', 'Testing…', '测试中…'); t.className = 'ai-status';
      try {
        const out = await geminiChat([{ role: 'user', content: '只回答：OK' }], undefined);
        t.textContent = out && out.text ? L(`Bağlantı başarılı ✓（${P.geminiModel}）`, `Connection OK ✓ (${P.geminiModel})`, `连接成功 ✓（${P.geminiModel}）`) : L('Bağlantı kuruldu ama yanıt boş.', 'Connected, but the reply was empty.', '连接成功，但返回为空。');
        t.className = 'ai-status ok';
        const mi = $('aiModel'); if (mi) mi.value = P.geminiModel;
      } catch (e) {
        t.textContent = L('Bağlantı başarısız: ', 'Connection failed: ', '连接失败：') + (e && e.message ? e.message : L('bilinmeyen hata', 'unknown error', '未知错误'));
        t.className = 'ai-status no';
      }
      return;
    }
    if (P.provider === 'openai' || P.provider === 'anthropic') {
      if (!providerReady()) { t.textContent = L('Önce API Key, Base URL ve modeli doldur.', 'Fill in API key, Base URL and model first.', '请先填写 API Key、Base URL 和模型。'); t.className = 'ai-status no'; return; }
      t.textContent = L('Test ediliyor…', 'Testing…', '测试中…'); t.className = 'ai-status';
      try {
        const out = await apiChat([{ role: 'user', content: 'Reply with OK only.' }], undefined, false);
        let jsonOk = true, jsonErr = '';
        try {
          const j = await apiChat([{ role: 'user', content: 'Return only this JSON object and nothing else: {"ok":true}' }], undefined, true);
          const parsed = parseJsonLoose(j && j.text);
          jsonOk = !!(parsed && parsed.ok);
        } catch (e) {
          jsonOk = false;
          jsonErr = e && e.message ? e.message : 'JSON error';
        }
        const jsonLabel = jsonOk ? 'JSON ✓' : `JSON ✗ ${jsonErr}`;
        t.textContent = out && out.text
          ? `${L('Bağlantı başarılı', 'Connection OK', '连接成功')} ✓（${P.apiModel}）· ${jsonLabel}`
          : L('Bağlantı kuruldu ama yanıt boş.', 'Connected, but the reply was empty.', '连接成功，但返回为空。');
        t.className = 'ai-status ok';
      } catch (e) {
        t.textContent = L('Bağlantı başarısız: ', 'Connection failed: ', '连接失败：') + (e && e.message ? e.message : L('bilinmeyen hata', 'unknown error', '未知错误'));
        t.className = 'ai-status no';
      }
      return;
    }
    t.textContent = hasClaude() ? L('Claude kullanılabilir ✓', 'Claude available ✓', 'Claude 可用 ✓') : L('Bu ortamda Claude yok.', 'Claude is not available here.', '当前环境没有 Claude。');
    t.className = hasClaude() ? 'ai-status ok' : 'ai-status no';
  }

  /* Called from the album's flashcard strip as well as from the menu. */
  function openReview() {
    // Skip the intermediate menu entry: Back from the review returns to where it started.
    noNavPush = true;
    try { open(); } finally { noNavPush = false; }
    startFlash();
  }

  function open() {
    leaveAll();
    root = $('hskView');
    showView('hsk');
    menu();
    root.onclick = (e) => {
      const gcard = e.target.closest('.ai-gcard');
      if (gcard && e.target.closest('summary') && gcard.dataset.gid) { pearlGrammar(gcard.dataset.gid); return; }
      const t = e.target.closest('[data-lv],[data-glv],[data-banklv],[data-hzlv],[data-hz],[data-hzdemo],[data-lang],[data-prov],[data-go],[data-act],[data-pick],[data-say],[data-sayzh],[data-model],[data-apimodel],[data-apipreset],[data-lesson]');
      if (!t) return;
      const d = t.dataset;
      if (d.sayzh) speakZh(d.sayzh);
      else if (d.lv) { P.level = +d.lv; save(); menu(); }
      else if (d.glv) { P.level = +d.glv; save(); openGrammar(); }
      else if (d.banklv) { P.level = +d.banklv; save(); openBank(); }
      else if (d.hzlv !== undefined) { hanziLevel = +d.hzlv; openHanzi(); }
      else if (d.hz) openHanziChar(d.hz);
      else if (d.hzdemo) hzSetDemo(d.hzdemo);
      else if (d.model) { P.geminiModel = d.model; save(); menu(); }
      else if (d.apimodel) { P.apiModel = d.apimodel; save(); menu(); }
      else if (d.apipreset) applyPreset(d.apipreset);
      else if (d.lang) setLang(d.lang);
      else if (d.prov) switchProvider(d.prov);
      else if (d.go === 'chat') openChat();
      else if (d.go === 'lessons') openLessons();
      else if (d.go === 'gl') openGrammar();
      else if (d.go === 'bank') openBank();
      else if (d.go === 'hanzi') openHanzi();
      else if (d.go === 'hzlesson') openHanziLesson();
      else if (d.go) start(d.go);
      else if (d.act === 'lessons') { if (navBackTo({ v: 'hsk', hsk: 'lessons' })) return; openLessons(); }
      else if (d.act === 'lessonBack') { if (navBackTo({ v: 'hsk', hsk: 'lesson', id: d.lesson })) return; openLesson(d.lesson); }
      else if (d.act === 'lessonQuiz') lessonQuiz(d.lesson);
      else if (d.act === 'lessondone') markDone(d.lesson);
      else if (d.act === 'bankclear') { const i = $('aiBankSearch'); if (i) { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } }
      else if (d.lesson) openLesson(d.lesson);
      else if (d.pick !== undefined) pick(+d.pick);
      else if (d.say) send(d.say);
      else if (d.act === 'menu') { stop(); if (navBackTo({ v: 'hsk', hsk: 'menu' })) return; menu(); }
      else if (d.act === 'hzlesson') openHanziLesson();
      else if (d.act === 'hzlessonclose') { if (navBackTo({ v: 'hsk', hsk: 'hanzi' })) return; openHanzi(); }
      else if (d.act === 'hzslideprev') hzGo(-1);
      else if (d.act === 'hzslidenext') hzGo(1);
      else if (d.act === 'hzslidefull') hzDeckFull();
      else if (d.act === 'hzback') { if (navBackTo({ v: 'hsk', hsk: 'hanzi' })) return; openHanzi(); }
      else if (d.act === 'hzplay') hzPlay();
      else if (d.act === 'hzpause') hzPause();
      else if (d.act === 'hzprev') hzStep(-1);
      else if (d.act === 'hznext') hzStep(1);
      else if (d.act === 'hzfull') hzFull();
      else if (d.act === 'hzspeed') { hanziSpeed = hanziSpeed === 0.75 ? 1 : hanziSpeed === 1 ? 1.5 : 0.75; openHanziChar(hanziChar); }
      else if (d.act === 'next') { run.i++; if (run.i < run.items.length) question(); else finish(); }
      else if (d.act === 'flashflip') flashFlip();
      else if (d.act === 'flashknow') flashGrade(true);
      else if (d.act === 'flashdont') flashGrade(false);
      else if (d.act === 'again') start(run.kind);
      else if (d.act === 'send') { const i = $('aiInput'); const v = i.value; i.value = ''; send(v); }
      else if (d.act === 'stopgen') { if (ctl) ctl.abort(); }
      else if (d.act === 'clear') { P.wrong = []; save(); menu(); }
      else if (d.act === 'savekey') saveKey();
      else if (d.act === 'savemodel') saveModel();
      else if (d.act === 'apisave') saveApi();
      else if (d.act === 'listmodels') listModels();
      else if (d.act === 'apimodels') listApiModels();
      else if (d.act === 'test') testProvider();
      else if (d.act === 'copy') {
        const done = () => { t.textContent = L('Kopyalandı ✓', 'Copied ✓', '已复制 ✓'); };
        const fail = () => { t.textContent = L('Kopyalanamadı', 'Copy failed', '复制失败'); };
        try { navigator.clipboard.writeText(persona()).then(done, fail); } catch (err) { fail(); }
      }
    };
    root.onpointermove = flashTilt;
    root.onpointerout = flashTiltEnd;
    root.oninput = (e) => {
      if (e.target.id === 'hanziSearch') { hanziQuery = e.target.value; renderHanziGrid(); return; }
      if (e.target.id !== 'aiBankSearch') return;
      const q = e.target.value.trim().toLowerCase();
      const list = $('aiBankList');
      if (!list) return;
      let n = 0;
      list.querySelectorAll('.ai-brow').forEach((row) => {
        const show = !q || (row.dataset.key || '').includes(q);
        row.hidden = !show;
        if (show) n++;
      });
      const c = $('aiBankCount');
      if (c) c.textContent = n + ' ' + T('wordCount');
    };
    root.onkeydown = (e) => {
      if (hzDeckOpen && !e.isComposing) {
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); hzGo(1); return; }
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); hzGo(-1); return; }
        if (e.key === 'f' || e.key === 'F') { e.preventDefault(); hzDeckFull(); return; }
        if (e.key === 'Escape' && !document.fullscreenElement) {
          e.preventDefault();
          const deck = $('hzDeck');
          if (deck && deck.classList.contains('presenting')) { deck.classList.remove('presenting'); return; }
          openHanzi(); return;
        }
      }
      if (hanziChar && !e.isComposing && (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        if (e.key === ' ') hzPlay();
        else hzStep(e.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('data-act') === 'flashflip') {
        e.preventDefault(); flashFlip(); return;
      }
      if (e.key !== 'Enter' || e.isComposing) return;
      if (e.target.id === 'aiInput') { e.preventDefault(); const b = root.querySelector('[data-act="send"]'); if (b) b.click(); }
    };
  }

  /* Navigation targets used by the offline guide (`hskModule.go`). */
  function go(target) {
    if (!target) return false;
    const t = String(target);
    if (t === 'review') { openReview(); return true; }
    if (t === 'menu' || t === 'hsk') { open(); return true; }
    // Jumping straight to a section should leave Back pointing at the caller, not the menu.
    noNavPush = true;
    try { open(); } finally { noNavPush = false; }
    if (t === 'grammar') openGrammar();
    else if (t === 'bank') openBank();
    else if (t === 'hanzi') openHanzi();
    else if (t === 'lessons') openLessons();
    else if (t === 'chat') openChat();
    else return false;
    return true;
  }

  /* ---------- hidden dev tool hooks (album/kp-dev.js) ---------- */
  function devRunActive() {
    const hv = $('hskView');
    if (!hv || hv.hidden || !run || !root) return false;
    if (run.kind === 'flash') return !!root.querySelector('.kp-flip');
    return !!(root.querySelector('#aiFb') || root.querySelector('.ai-opt'));
  }

  function devInfo() {
    const hv = $('hskView');
    if (!hv || hv.hidden) return null;
    if (devRunActive()) {
      if (run.kind === 'flash') return { kind: 'flash', label: 'flash', canSkip: true, canComplete: true };
      if (run.kind === 'lesson') return { kind: 'lessonQuiz', label: 'lessonQuiz', canSkip: true, canComplete: true };
      return { kind: run.kind, label: run.kind, canSkip: true, canComplete: true };
    }
    if (view === 'lesson' && lastLesson && !isDone(lastLesson)) {
      return { kind: 'lessonPage', label: 'lessonPage', canSkip: false, canComplete: true };
    }
    return null;
  }

  function devSkip() {
    if (!devRunActive()) return false;
    const r = run;
    if (r.kind === 'flash') {
      r.i++;
      r.flipped = false;
      r.locked = false;
      flashQuestion();
      return true;
    }
    r.locked = false;
    r.i++;
    if (r.i < r.items.length) question(); else finish();
    return true;
  }

  function devComplete() {
    const info = devInfo();
    if (!info || !info.canComplete) return false;
    if (info.kind === 'lessonQuiz') {
      const id = run.lesson;
      run = null;
      markDone(id);
      return true;
    }
    if (info.kind === 'flash') {
      run.i = run.ids.length;
      run.flipped = false;
      run.locked = false;
      finish();
      return true;
    }
    if (info.kind === 'lessonPage') {
      markDone(lastLesson);
      return true;
    }
    run.i = run.items.length;
    finish();
    return true;
  }

  /* Restore a 鱼老师 section from browser history (Back/Forward). */
  function restore(st) {
    const sub = st && st.hsk;
    open();
    if (sub === 'lessons') openLessons();
    else if (sub === 'lesson' && st.id) openLesson(st.id);
    else if (sub === 'lessonQuiz' && st.id) lessonQuiz(st.id);
    else if (sub === 'grammar') openGrammar();
    else if (sub === 'bank') openBank();
    else if (sub === 'hanzi') openHanzi();
    else if (sub === 'hanziChar' && st.ch) openHanziChar(st.ch);
    else if (sub === 'hzlesson') openHanziLesson();
    else if (sub === 'flash') startFlash();
    else if (sub === 'quiz' && st.kind) start(st.kind);
    else if (sub === 'chat') openChat();
  }

  return { open, openReview, stop, answer, quiz, correctSentence, setLang, P, DATA, setNavigator, tryNavigate, mountFloat, go, devInfo, devSkip, devComplete, restore };
})();

// ---------- screens ----------
const VIEWS = { home: 'homeView', catalog: 'catalogView', lesson: 'lessonView', game: 'stageView', games: 'gamesView', mini: 'miniView', tank: 'tankView', hsk: 'hskView', album: 'albumView' };
const CHIP = {
  get catalog() { return S.lessonsTitle; },
  get lesson() { return S.lessonsTitle; },
  get games() { return S.gameTitle; },
  get mini() { return S.gameTitle; },
  get tank() { return S.myTank; },
  get hsk() { return S.hskEntry; },
  get album() { return S.albumTitle; },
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
  // Re-rendering for a language switch must not add duplicate history entries.
  nav.suppress++;
  try {
    applyI18n();
    ui.renderLegend();
    ui.renderLevels(selectedLevel, (lvl) => { selectedLevel = lvl; renderLevels(); });
    if (mode === 'home' || mode === 'title') renderHome();
    else if (mode === 'catalog') openCatalog();
    else if (mode === 'games') openGames();
    else if (mode === 'tank') openTank();
    else if (mode === 'album') { if (window.KP && KP.render) KP.render(); }
    else if (mode === 'lesson' && lesson.lesson) lesson.open(lesson.lesson);
    else if (mode === 'mini') {
      if (window.KP && KP.games && KP.games.isActive && KP.games.isActive()) KP.games.rerender();
      /* the fish mini games reload themselves */
    }
    showView(mode === 'title' ? 'game' : mode);
    if (mode === 'game' || mode === 'title') { ui.el.levelChip.dataset.level = ''; }
    if (hskModule && hskModule.mountFloat) hskModule.mountFloat();
  } finally {
    nav.suppress--;
  }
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
  const albumCount = $('homeAlbumCount');
  if (albumCount) albumCount.textContent = window.KP && KP.homeSummary ? KP.homeSummary() : S.albumEntrySub;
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
  hskModule.stop();
  if (window.KP && KP.games && KP.games.stop) KP.games.stop();
  stopTank();
  if (window.KP && KP.stop) KP.stop();
}

function goHome() {
  leaveAll();
  ui.showOverlay('titleOverlay', false);
  ui.showOverlay('settingsOverlay', false);
  renderHome();
  showView('home');
  navPush({ v: 'home' });
}

// ---------- in-app history: browser Back/Forward restores the previous screen ----------
function navSame(a, b) {
  if (!a || !b) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)].filter((k) => k !== 'yk' && k !== 'nid'));
  for (const k of keys) if (a[k] !== b[k]) return false;
  return true;
}

function navMatch(st, target) {
  if (!st) return false;
  if (typeof target === 'string') return st.v === target;
  if (typeof target === 'function') { try { return !!target(st); } catch (e) { return false; } }
  if (!target || typeof target !== 'object') return false;
  for (const k in target) if (st[k] !== target[k]) return false;
  return true;
}

/** Record a screen change in browser history (skipped during restore/language rerenders). */
function navPush(extra) {
  if (!nav.ready || nav.suppress || !extra) return;
  const st = { yk: 1 };
  for (const k in extra) if (k !== 'yk' && k !== 'nid') st[k] = extra[k];
  const cur = nav.stack[nav.i];
  if (cur && navSame(cur, st)) return;
  const rec = Object.assign({ nid: ++nav.nid }, st);
  try {
    history.pushState(rec, '');
  } catch (e) { return; }
  nav.stack.length = nav.i + 1;
  nav.stack.push(rec);
  nav.i = nav.stack.length - 1;
}

/** If the previous history entry is `target`, use the browser's Back and return true. */
function navBackTo(target) {
  if (!nav.ready || nav.i <= 0) return false;
  const prev = nav.stack[nav.i - 1];
  if (!navMatch(prev, target)) return false;
  try {
    history.back();
  } catch (e) { return false; }
  nav.i--;
  return true;
}

function backToGames() {
  if (!navBackTo('games')) openGames();
}

function navRestoreMini(st) {
  if (st.game === 'word') {
    if (window.KP && KP.games && KP.games.play) KP.games.play(st.mode, st.level);
    else openGames();
    return;
  }
  leaveAll();
  showView('mini');
  if (st.fish === 'listen') listenGame.open(st.level);
  else if (st.fish === 'odd') oddGame.open(st.level);
  else if (st.fish === 'ninja') ninjaGame.open(st.level);
  else openGames();
}

function navRestore(st) {
  if (!st || st.yk !== 1) st = { v: 'home' };
  nav.gen++; // cancels any pending mic callback from the screen we are leaving
  nav.suppress++;
  try {
    afterMic = null;
    ui.showOverlay('titleOverlay', false);
    ui.showOverlay('micOverlay', false);
    ui.showOverlay('settingsOverlay', false);
    leaveAll();
    switch (st.v) {
      case 'catalog': openCatalog(); break;
      case 'lesson': openLesson(st.id, { push: false }); break;
      case 'games': openGames(); break;
      case 'tank': openTank(); break;
      case 'album': openAlbum(); break;
      case 'fishing': openGame(); break;
      case 'play': startGame({ push: false }); break;
      case 'mini': navRestoreMini(st); break;
      case 'hsk': if (hskModule && hskModule.restore) hskModule.restore(st); else goHome(); break;
      default: goHome(); break;
    }
  } finally {
    nav.suppress--;
  }
}

function onNavPop(e) {
  if (!nav.ready) return;
  let st = e && e.state;
  if (!st || st.yk !== 1) st = { yk: 1, v: 'home' };
  let idx = -1;
  if (st.nid) for (let k = nav.stack.length - 1; k >= 0; k--) {
    if (nav.stack[k].nid === st.nid) { idx = k; break; }
  }
  if (idx < 0) for (let k = nav.stack.length - 1; k >= 0; k--) {
    if (navSame(nav.stack[k], st)) { idx = k; break; }
  }
  if (idx >= 0) nav.i = idx;
  else { nav.stack = [st]; nav.i = 0; }
  navRestore(st);
}

function initHistory() {
  try {
    if (!window.history || !history.replaceState || !history.pushState || !window.addEventListener) return;
    const baseline = { yk: 1, nid: ++nav.nid, v: 'home' };
    history.replaceState(baseline, '');
    nav.stack = [baseline];
    nav.i = 0;
    nav.ready = true;
    window.addEventListener('popstate', onNavPop);
  } catch (e) { nav.ready = false; }
}

function openCatalog() {
  leaveAll();
  ui.showOverlay('titleOverlay', false);
  renderCatalog($('catalogView'), { done: lessonsDone, onOpen: (id) => openLesson(id), onHome: goHome });
  showView('catalog');
  navPush({ v: 'catalog' });
}

function openLesson(id, opts) {
  const push = !(opts && opts.push === false);
  const def = lessonById(id);
  const go = () => {
    game.stop();
    showView('lesson');
    lesson.open(def);
    if (push) navPush({ v: 'lesson', id: id });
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
  onBack: backToGames,
  onCard: (luck, o = {}) => { const g = draw(luck, o); cardToast(g, o.label ? { label: o.label } : {}); noteFishCopy(g); return g; },
};
const listenGame = new ListenGame($('miniView'), miniOpt);
const oddGame = new OddGame($('miniView'), miniOpt);
const ninjaGame = new HanziNinja($('miniView'), { ctx: () => engine.ensureContext(), onBack: backToGames });

/* Hidden dev-tool bridge for tone fishing and the fish mini games (album/kp-dev.js). */
function activeFishGame() {
  if (!$('stageView').hidden && typeof game.devInfo === 'function') {
    const info = game.devInfo();
    if (info) return { inst: game, info };
  }
  if (!$('miniView').hidden) {
    for (const inst of [listenGame, oddGame, ninjaGame]) {
      if (inst && typeof inst.devInfo === 'function') {
        const info = inst.devInfo();
        if (info) return { inst, info };
      }
    }
  }
  return null;
}
const gameDev = {
  info() { const a = activeFishGame(); return a ? a.info : null; },
  correct() { const a = activeFishGame(); return !!(a && a.inst.devCorrect && a.inst.devCorrect()); },
  skip() { const a = activeFishGame(); return !!(a && a.inst.devSkip && a.inst.devSkip()); },
  complete() {
    const a = activeFishGame();
    if (!a || !a.inst.devComplete) return false;
    const ok = !!a.inst.devComplete();
    if (ok && a.inst === game) openGames();
    return ok;
  },
};

function openGames() {
  leaveAll();
  ui.showOverlay('titleOverlay', false);
  renderGames($('gamesView'), {
    onFishing: () => openGame(),
    onListen: (lvl) => { leaveAll(); showView('mini'); listenGame.open(lvl); navPush({ v: 'mini', fish: 'listen', level: lvl }); },
    onOdd: (lvl) => { leaveAll(); showView('mini'); oddGame.open(lvl); navPush({ v: 'mini', fish: 'odd', level: lvl }); },
    onNinja: (lvl) => { leaveAll(); showView('mini'); ninjaGame.open(lvl); navPush({ v: 'mini', fish: 'ninja', level: lvl }); },
    onTank: () => openTank(),
  });
  showView('games');
  navPush({ v: 'games' });
}

function openTank() {
  leaveAll();
  showView('tank');
  renderTank($('tankView'), { onGames: () => openGames(), onLessons: () => openCatalog() });
  navPush({ v: 'tank' });
}

function openAlbum() {
  leaveAll();
  showView('album');
  if (window.KP && KP.render) KP.render();
  navPush({ v: 'album' });
}

/** Game start screen: level choice over the live lake. */
function openGame() {
  leaveAll();
  showView('game');
  ui.setMode('busy');
  renderLevels();
  $('firstNote').hidden = !!lessonsDone.tones;
  ui.showOverlay('titleOverlay', true);
  navPush({ v: 'fishing' });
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
$('goHsk').onclick = () => hskModule.open();
$('goAlbum').onclick = () => openAlbum();
$('brandHome').onclick = () => goHome();
$('titleBack').onclick = () => backToGames();

/* Route the assistant's navigation commands to the real screens. */
hskModule.setNavigator((target) => {
  if (!target) return false;
  if (target === 'home') { goHome(); return true; }
  if (target === 'catalog') { openCatalog(); return true; }
  if (target === 'games') { openGames(); return true; }
  if (target === 'tank') { openTank(); return true; }
  if (target === 'album') { openAlbum(); return true; }
  if (target === 'pack' || target === 'food' || target === 'data') {
    openAlbum();
    if (window.KP && KP.openPanel) { KP.openPanel(target); return true; }
    return false;
  }
  if (target.indexOf('game:') === 0) {
    const gmode = target.slice(5);
    if (!(window.KP && KP.games && KP.games.play)) return false;
    openGames();
    KP.games.play(gmode);
    return true;
  }
  if (target.indexOf('lang:') === 0) {
    const v = target.slice(5);
    if (v !== 'tr' && v !== 'en' && v !== 'zh') return false;
    hskModule.setLang(v);
    return true;
  }
  if (target.indexOf('theme:') === 0) {
    const v = target.slice(6);
    if (v !== 'light' && v !== 'dark') return false;
    setTheme(v);
    return true;
  }
  return hskModule.go(target);
});

initHistory();
renderHome();
applyI18n();
showView('home');
// The HSK module keeps its own saved language; adopt the site-wide one so the
// floating assistant and the page always start in the same language.
try { hskModule.setLang(getLang(), { persist: false }); } catch (e) { /* keep module default */ }
hskModule.mountFloat();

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
  const gen = nav.gen;
  ui.micState('asking');
  ui.showOverlay('micOverlay', true);
  const result = await engine.startMic();
  if (gen !== nav.gen || afterMic !== next) {
    // The screen was left (Back/Home) or demo mode took over while the prompt was open.
    if (result === 'ok') { try { engine.stopMic(); } catch (e) { /* ignore */ } }
    return;
  }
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

function startGame(opts) {
  const push = !(opts && opts.push === false);
  ui.showOverlay('titleOverlay', false);
  withMic(() => {
    lesson.stop();
    showView('game');
    mode = 'game';
    ui.el.levelChip.dataset.level = '';
    game.startLevel(selectedLevel);
    ui.el.levelChip.dataset.level = ui.el.levelChip.textContent;
    if (push) navPush({ v: 'play' });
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

/* Read-only bridge. The album and later modules load after this file and need
   a handful of internals; nothing else leaves this IIFE. */
window.YU = {
  S, tri, getLang, store, showView, leaveAll, renderHome, openGames,
  VIEWS, CHIP, hskModule, lessonsDone, lessonProgress, lesson,
  fish: { draw, award, count, ownedCount, totalCards, SPECIES, speciesSVG },
  gameDev, navPush, navBackTo,
};

return { showView, leaveAll, openAlbum, renderHome };
})();
