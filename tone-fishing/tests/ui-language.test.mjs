// Trilingual UI check: Turkish, English and Chinese must all be complete.
// Chinese stays the source language for lesson content and pinyin; the two
// translation dictionaries must cover every key and must not fall back to
// Chinese for regular UI text.
// Run: node tests/ui-language.test.mjs

import fs from 'node:fs';
import { S, STRINGS } from '../js/data/strings.js';
import { GROUPS, LESSONS } from '../js/lesson/catalog.js';
import { FINALS } from '../js/lesson/finalsData.js';
import { INITIALS, INITIAL_GROUPS } from '../js/lesson/initialsData.js';
import { SPECIES, RARITY } from '../js/ui/species.js';
import { LISTEN_LEVELS } from '../js/games/listenGame.js';
import { ODD_LEVELS } from '../js/games/oddGame.js';
import { NINJA_LEVELS, HanziNinja } from '../js/games/hanziNinja.js';
import { getLang, setLang } from '../js/data/i18n.js';
import { LESSON_TONES, COMPARE_23, DAILY_PRACTICE, THREE_STEPS } from '../js/lesson/lessonData.js';

const problems = [];
const CJK = /[\u3400-\u9fff]/;
const hasCjk = (v) => typeof v === 'string' && CJK.test(v);

// ---------- 1. every string key exists in all three languages ----------
for (const lang of ['tr', 'en', 'zh']) {
  if (!STRINGS[lang]) problems.push(`missing dictionary: ${lang}`);
}
const zhKeys = Object.keys(STRINGS.zh || {});
for (const key of zhKeys) {
  for (const lang of ['tr', 'en']) {
    const v = STRINGS[lang] && STRINGS[lang][key];
    if (v == null) problems.push(`strings.${lang}.${key} is missing`);
    else if (typeof v === 'function' && typeof STRINGS.zh[key] !== 'function') problems.push(`strings.${lang}.${key} should be a string`);
    else if (typeof v !== typeof STRINGS.zh[key]) problems.push(`strings.${lang}.${key} has the wrong type`);
  }
}

// ---------- 2. tr/en UI strings are not left in Chinese ----------
// Proper names that legitimately keep Chinese (brand seal and the app name).
const ALLOW_CJK = new Set(['brand']);
for (const lang of ['tr', 'en']) {
  for (const key of zhKeys) {
    if (ALLOW_CJK.has(key)) continue;
    const v = STRINGS[lang][key];
    if (typeof v === 'string' && hasCjk(v)) problems.push(`strings.${lang}.${key} still has Chinese: ${v}`);
  }
}

// ---------- 3. data records carry tr/en translations ----------
function needI18n(where, obj, keys) {
  const i = obj && obj.i18n;
  for (const lang of ['tr', 'en']) {
    if (!i || !i[lang]) { problems.push(`${where}: missing i18n.${lang}`); continue; }
    for (const k of keys) if (i[lang][k] == null) problems.push(`${where}: missing i18n.${lang}.${k}`);
  }
}
for (const [id, g] of Object.entries(GROUPS)) needI18n(`GROUPS.${g.id || id}`, g, ['name', 'desc']);
for (const l of LESSONS) needI18n(`LESSONS.${l.id}`, l, ['title', 'desc']);
for (const [k, f] of Object.entries(FINALS)) needI18n(`FINALS.${k}`, f, ['rhyme', 'mouth', 'picture', 'action']);
for (const [k, g] of Object.entries(INITIAL_GROUPS)) needI18n(`INITIAL_GROUPS.${k}`, g, ['place', 'tip']);
for (const [k, i] of Object.entries(INITIALS)) needI18n(`INITIALS.${k}`, i, ['rhyme', 'mouth', 'picture']);
for (const k of [1, 2, 3, 4]) needI18n(`LESSON_TONES.${k}`, LESSON_TONES[k], ['style', 'rhyme', 'gesture', 'picture', 'tip']);
needI18n('COMPARE_23', COMPARE_23, ['title', 'key', 'task']);
needI18n('DAILY_PRACTICE', DAILY_PRACTICE, ['title', 'homework', 'motto']);
THREE_STEPS.forEach((s, i) => needI18n(`THREE_STEPS[${i}]`, s, ['name', 'text']));

// ---------- 4. generated labels follow the language switch ----------
const names = [
  LISTEN_LEVELS.easy.name, LISTEN_LEVELS.all.name,
  ODD_LEVELS.same.name, RARITY.gold.name,
  LESSON_TONES[3].style, FINALS.a.letter,
];
for (const n of names) if (!n) problems.push('empty localized label');

// ---------- 5. index.html markup only uses keys that exist ----------
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const m of html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)) {
  if (!(m[1] in STRINGS.zh)) problems.push(`index.html: unknown i18n key "${m[1]}"`);
}

// ---------- 6. the proxy resolves to the active language ----------
for (const key of ['title', 'start', 'language', 'theme']) {
  if (typeof S[key] !== 'string' || !S[key]) problems.push(`S.${key} did not resolve`);
}

// ---------- 7. 汉字忍者 labels exist in all three languages ----------
const restore = getLang();
for (const lang of ['tr', 'en', 'zh']) {
  setLang(lang, { persist: false });
  for (const [id, L] of Object.entries(NINJA_LEVELS)) {
    const name = L.name;
    if (!name) problems.push(`${lang}: ninja level ${id} has no name`);
    if (lang !== 'zh' && hasCjk(name.split('·')[0])) problems.push(`${lang}: ninja level ${id} name is Chinese`);
  }
  for (const [id, L] of Object.entries(NINJA_LEVELS)) {
    const tip = HanziNinja.prototype.hintText.call({ level: L });
    if (!tip) problems.push(`${lang}: ninja ${id} has no hint text`);
    if (lang !== 'zh' && CJK.test(tip)) problems.push(`${lang}: ninja ${id} hint is Chinese`);
    if (lang === 'zh' && !CJK.test(tip)) problems.push(`zh: ninja ${id} hint lost Chinese`);
  }
}
setLang(restore, { persist: false, force: true });

if (problems.length) {
  console.log('Trilingual UI problems:\n  ' + [...new Set(problems)].join('\n  '));
  process.exit(1);
}
console.log('ok: tr/en/zh strings and lesson data are complete');
