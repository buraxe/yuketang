// Dev harness: exercise the offline brain outside the browser.
const fs = require('fs');
const path = require('path');

// The offline brain lives inside js/19-app.js as the `hskModule` IIFE. Extract it
// the same way the browser does (tested against the real file, not a copy).
const here = __dirname;
const dataJs = fs.readFileSync(path.join(here, '..', 'data', 'yu-data.js'), 'utf8');
const strokesJs = fs.readFileSync(path.join(here, '..', 'js', 'data', 'strokes-hsk.js'), 'utf8');
const appJs = fs.readFileSync(path.join(here, '..', 'js', '19-app.js'), 'utf8');
const modStart = appJs.indexOf('const hskModule = (() => {');
const retIdx = appJs.indexOf('return { open, openReview, stop, answer, quiz, correctSentence, setLang, P, DATA, setNavigator', modStart);
const endMark = '\n})();';
const modEnd = appJs.indexOf(endMark, retIdx);
if (modStart < 0 || retIdx < 0 || modEnd < 0) throw new Error('hskModule not found in js/19-app.js');
const modJs = appJs.slice(modStart, modEnd + endMark.length);

global.window = {};
global.localStorage = { getItem: () => null, setItem: () => {} };
global.document = { getElementById: () => null, createElement: () => ({ classList: { add() {} } }) };
global.$ = () => null;
global.showView = () => {};
global.leaveAll = () => {};
global.miniOpt = { onCard: () => ({}) };
// Album / profile bridges supplied by the outer app scripts.
global.kpProfile = () => (global.window.KP && global.window.KP.profile) || null;
global.kpReview = () => (global.window.KP && global.window.KP.review) || null;
global.pearlLesson = () => 0;
global.pearlGrammar = () => {};
global.pearlWord = () => {};
global.pearlDaily = () => {};
global.noteFishCopy = () => {};

let hsk;
eval(dataJs + '\n' + strokesJs + '\n' + modJs + '\n;global.__hsk = hskModule;');
hsk = global.__hsk;

let fails = 0;
function check(name, cond, extra) {
  if (!cond) { fails++; console.log('FAIL', name, extra === undefined ? '' : extra); }
  else console.log('ok  ', name);
}

const cases = [
  ['苹果 ne demek', ['苹果', 'elma']],  ['把 nasıl kullanılır', ['把']],
  ['elma Çince nasıl denir', ['苹果']],
  ['pingguo', ['苹果']],
  ['我昨天去了商店买东西很多', ['Düzeltme', '买了很多东西']],
  ['他比我很高。', ['Düzeltme', '他比我高']],
  ['我是学生。', ['doğru']],
  ['bana soru sor', ['词语练习']],
  ['merhaba', ['Merhaba']],
  ['ölçü sözcüğü 书', ['本']],
  ['把 örnek', ['把']],
  ['xyzzy qwerty', ['bulamadım']],
];

for (const [q, needles] of cases) {
  const out = hsk.answer(q, { level: 2, lang: 'tr' });
  check('answer ' + q, needles.every((n) => out.includes(n)), out.slice(0, 160));
}

// precision: a direct Chinese word should not pull in question-word glosses
const apple = hsk.answer('苹果 ne demek', { level: 1, lang: 'tr' });
check('meaning precision', apple.includes('苹果') && !apple.includes('多少') && !apple.includes('什么'), apple);

// English + Chinese modes
check('answer en', hsk.answer('apple meaning', { level: 1, lang: 'en' }).includes('apple') || hsk.answer('apple', { level: 1, lang: 'en' }).length > 0);
check('answer zh', hsk.answer('苹果', { level: 1, lang: 'zh' }).includes('苹果'));

// stroke data: every character used by the HSK 1-3 vocabulary must have it
const strokeChars = new Set(window.STROKE_CHARS.map((x) => x.char));
const vocabChars = new Set();
for (const e of window.YU_DATA.v) for (const c of String(e.s)) if (/[\u4e00-\u9fff]/.test(c)) vocabChars.add(c);
const missingStrokes = [...vocabChars].filter((c) => !strokeChars.has(c));
check('stroke data covers all HSK vocabulary characters', missingStrokes.length === 0, missingStrokes.join(''));
check('stroke data unique characters', strokeChars.size === window.STROKE_CHARS.length, `${strokeChars.size}/${window.STROKE_CHARS.length}`);
check('every stroke entry has geometry', window.STROKE_CHARS.every((x) => Array.isArray(x.strokes) && x.strokes.length > 0 && x.strokes.every((s) => /^[MLQCZ]/.test(s.path))));
check('course demo 永 has stroke data', strokeChars.has('永'));

// quiz integrity
for (const kind of ['vocab', 'grammar']) {
  for (const lv of [1, 2, 3]) {
    for (let rep = 0; rep < 12; rep++) {
      const items = hsk.quiz(kind, lv, 5);
      check(`quiz ${kind} ${lv} #${rep} count`, items.length === 5, items.length);
      for (const it of items) {
        const okStem = it.stem.includes('____');
        const uniq = new Set(it.opts).size === it.opts.length;
        const has = it.opts.includes(it.correct);
        const four = it.opts.length === 4;
        if (!(okStem && uniq && has && four)) {
          check(`quiz item ${kind} ${lv}`, false, JSON.stringify(it));
          break;
        }
      }
    }
  }
}

// all vocab usable for meaning quizzes
const bad = [];
for (const e of hsk.DATA.v) {
  if (!e.tr) bad.push(e.s);
}
check('all vocab have tr', bad.length === 0, bad.slice(0, 10).join(','));

// Clean English glosses: no surname/abbreviation/variant/archaic senses from the
// upstream dictionary, and key homograph readings match the HSK use.
const dirtyGloss = hsk.DATA.v.filter((e) => /(\bsurname\b|abbr\. for|variant of|old variant|archaic|classical|literary|bound form|erhua|Taiwan pr\.|also written|also pr\.)/i.test(e.m || ''));
check('English glosses are clean', dirtyGloss.length === 0, dirtyGloss.slice(0, 8).map((e) => e.s + ': ' + e.m).join(' | '));
const keyReadings = {
  '新': 'xīn', '能': 'néng', '的': 'de', '见': 'jiàn', '雨': 'yǔ', '远': 'yuǎn', '高中': 'gāo zhōng',
  '只': 'zhǐ', '和': 'hé', '吧': 'ba', '边': 'biān', '东西': 'dōng xi', '给': 'gěi', '好': 'hǎo',
  '好吃': 'hǎo chī', '告诉': 'gào su', '累': 'lèi', '胖': 'pàng', '骑': 'qí', '刷': 'shuā', '脏': 'zāng',
  '哪': 'nǎ', '地方': 'dì fang', '卡': 'kǎ', '干': 'gān',
};
const badReadings = Object.keys(keyReadings).filter((s) => {
  const e = hsk.DATA.v.find((x) => x.s === s);
  return !e || e.p !== keyReadings[s];
});
check('key HSK pinyin readings', badReadings.length === 0, badReadings.join(','));
const xin = hsk.DATA.v.find((e) => e.s === '新');
const neng = hsk.DATA.v.find((e) => e.s === '能');
check('新 means new, not Xinjiang', xin && xin.m === 'new; newly' && xin.tr === 'yeni', xin && JSON.stringify(xin));
check('能 means can, not surname Neng', neng && !/surname/i.test(neng.m) && /can/.test(neng.m), neng && JSON.stringify(neng));

// curriculum integrity
const lessons = hsk.DATA.lessons || [];
const vocab = new Set(hsk.DATA.v.map((e) => e.s));
const gram = new Set(hsk.DATA.g.map((g) => g.id));
const seenLessons = new Set();
const seenWords = new Set();
const lessonProblems = [];
for (const l of lessons) {
  if (!l.id || seenLessons.has(l.id)) lessonProblems.push('bad/dup id ' + l.id);
  seenLessons.add(l.id);
  if (![1, 2, 3].includes(l.l)) lessonProblems.push('bad level ' + l.id);
  if (!l.words.length) lessonProblems.push('no words ' + l.id);
  for (const w of l.words) {
    if (!vocab.has(w)) lessonProblems.push('unknown word ' + l.id + ':' + w);
    seenWords.add(w);
  }
  for (const g of l.g) if (!gram.has(g)) lessonProblems.push('unknown grammar ' + l.id + ':' + g);
  for (const d of l.dialog || []) {
    if (!d.zh || !d.py || !d.tr) lessonProblems.push('dialog missing fields ' + l.id);
  }
  if (!l.auto && !(l.dialog || []).length) lessonProblems.push('curated lesson without dialog ' + l.id);
}
check('lessons present', lessons.length >= 40, lessons.length);
check('lessons unique and valid', lessonProblems.length === 0, lessonProblems.slice(0, 6).join(' | '));
const missingWords = [...vocab].filter((w) => !seenWords.has(w));
check('all vocab covered by lessons', missingWords.length === 0, missingWords.slice(0, 10).join(','));

// English content coverage in lessons
const noEn = lessons.filter((l) => !l.en || !l.goalEn).map((l) => l.id);
check('lessons have English title/goal', noEn.length === 0, noEn.slice(0, 8).join(','));
const dialogNoEn = [];
for (const l of lessons) for (const d of l.dialog || []) if (!d.en) dialogNoEn.push(l.id);
check('dialog lines have English', dialogNoEn.length === 0, dialogNoEn.slice(0, 8).join(','));


// ---------- offline site guide (features Q&A + navigation commands) ----------
// Every major feature must be answerable offline in all three UI languages,
// and plain questions must NEVER fire a navigation command.
const featureQuestions = [
  ['tr', 'kart albümü nedir?', ['978', 'HSK 1–3', 'çerçeve']],
  ['tr', 'flashcard nasıl çalışır?', ['3B', 'ustalık', 'yıldız']],
  ['tr', 'kart paketi nedir?', ['100 inci', '5 kelime kartı', 'Gümüş']],
  ['tr', 'nadirlik oranları nedir?', ['Bronz', 'Elmas', '%45', '%4']],
  ['tr', 'inci nasıl kazanılır?', ['İnci', '20', '30']],
  ['tr', 'günlük hedef nedir?', ['30 doğru', '+30']],
  ['tr', 'balık yemi nedir?', ['60 inci', '+8']],
  ['tr', 'kelime oyunları neler?', ['8 mod', 'Günlük görev', 'Hafıza']],
  ['tr', 'balık oyunları nedir?', ['Ton balığı', 'balık kartı', 'Akvaryumum']],
  ['tr', 'hanzi nasıl öğrenilir?', ['Hanzi Öğretimi', 'vuruş']],
  ['tr', 'gramer nedir?', ['77', 'gramer']],
  ['tr', 'pinyin dersleri nedir?', ['53', 'ders']],
  ['tr', 'veri yedeği nasıl alınır?', ['yedek', 'JSON']],
  ['tr', 'tema nasıl değişir?', ['Ayarlar', 'tema']],
  ['tr', 'hsk 4 var mı?', ['HSK 1–3', 'HSK 4–6']],
  ['tr', 'sen kimsin?', ['çevrimdışı', '鱼老师']],
  ['en', 'what is the card album?', ['978', 'plain paper', 'rarity frame']],
  ['en', 'how do flashcards work?', ['flip', 'mastery']],
  ['en', 'how do I earn pearls?', ['Pearls', 'card pack', '30']],
  ['en', 'what are word mini games?', ['8 modes', 'Daily challenge']],
  ['en', 'how many words', ['978', 'HSK 1–3']],
  ['zh', '卡册是什么？', ['978', 'HSK 1–3', '边框']],
  ['zh', '闪卡怎么复习？', ['闪卡', '3B'.replace('3B', '3D')]],
  ['zh', '珍珠怎么获得？', ['珍珠', '30']],
  ['zh', '词语小游戏有哪些？', ['8 种', '每日挑战']],
];
const navSeen = [];
hsk.setNavigator((t) => { navSeen.push(t); return true; });
for (const [lang, q, needles] of featureQuestions) {
  navSeen.length = 0;
  const out = hsk.answer(q, { level: 2, lang });
  check(`feature ${lang} ${q}`, needles.every((n) => out.includes(n)) && navSeen.length === 0, `nav=${navSeen.join(',')} :: ${out.slice(0, 140)}`);
}

// Navigation commands must hit the right target and answer in the user's language.
const navCases = [
  ['tr', 'kart albümünü aç', 'album'],
  ['tr', 'paket al', 'pack'],
  ['tr', 'balık yemi panelini aç', 'food'],
  ['tr', 'verilerimi yedekle', 'data'],
  ['tr', 'kartları tekrar et', 'review'],
  ['tr', 'oyunları aç', 'games'],
  ['tr', 'survival oyna', 'game:survival'],
  ['tr', 'hafıza oyununu başlat', 'game:memory'],
  ['tr', 'akvaryumumu aç', 'tank'],
  ['tr', 'gramer kursunu aç', 'grammar'],
  ['tr', 'sözlük aç', 'bank'],
  ['tr', 'hanzi öğretimini aç', 'hanzi'],
  ['tr', 'pinyin dersleri aç', 'catalog'],
  ['tr', '鱼老师 aç', 'hsk'],
  ['tr', 'ana sayfaya git', 'home'],
  ['tr', 'dili ingilizceye çevir', 'lang:en'],
  ['tr', 'türkçe çevir', 'lang:tr'],
  ['tr', 'koyu temaya geç', 'theme:dark'],
  ['en', 'open my album', 'album'],
  ['en', 'buy a pack', 'pack'],
  ['en', 'switch to chinese', 'lang:zh'],
  ['en', 'light mode', 'theme:light'],
  ['zh', '打开卡册', 'album'],
  ['zh', '打开游戏', 'games'],
  ['zh', '切换到英语', 'lang:en'],
  ['zh', '切换到土耳其语', 'lang:tr'],
];
for (const [lang, q, want] of navCases) {
  navSeen.length = 0;
  const out = hsk.answer(q, { level: 2, lang });
  const ok = typeof out === 'string' && out.length > 0 && navSeen[0] === want;
  check(`nav ${lang} ${q} → ${want}`, ok, `got=${navSeen.join(',')} :: ${String(out).slice(0, 100)}`);
}

// Commands without a navigator (e.g. before boot) must fall back to info, not crash.
hsk.setNavigator(null);
const noNav = hsk.answer('paket al', { level: 1, lang: 'tr' });
check('no navigator falls back', typeof noNav === 'string' && noNav.length > 0, String(noNav).slice(0, 80));
check('module exports', ['open', 'openReview', 'stop', 'answer', 'quiz', 'correctSentence', 'setLang', 'setNavigator', 'tryNavigate', 'mountFloat', 'go'].every((k) => k in hsk));

// Greeting and online persona mention site features.
check('greeting mentions features', /albüm|paket/.test(hsk.answer('merhaba', { level: 1, lang: 'tr' })));
check('english greeting mentions features', /album|pack/.test(hsk.answer('hello', { level: 1, lang: 'en' })));

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
