// Dev harness: exercise the offline brain outside the browser.
const fs = require('fs');
const path = require('path');

global.window = {};
global.localStorage = { getItem: () => null, setItem: () => {} };
global.document = { getElementById: () => null, createElement: () => ({ classList: { add() {} } }) };
global.$ = () => null;
global.showView = () => {};
global.leaveAll = () => {};
global.miniOpt = { onCard: () => ({}) };

const here = __dirname;
const dataJs = fs.readFileSync(path.join(here, '..', 'data', 'yu-data.js'), 'utf8');
const strokesJs = fs.readFileSync(path.join(here, '..', 'js', 'data', 'strokes-hsk.js'), 'utf8');
const modJs = fs.readFileSync(path.join(here, 'hsk-module.js'), 'utf8');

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


console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
