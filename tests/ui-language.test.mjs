// Checks that no English (or Turkish) words reach the player.
// Scans visible text in index.html and every string in data/strings.js.
// Latin letters are allowed only inside pinyin syllables.
// Run: node tests/ui-language.test.mjs

import fs from 'node:fs';
import { S } from '../js/data/strings.js';
import { VOCABULARY } from '../js/data/vocabulary.js';
import * as LD from '../js/lesson/lessonData.js';
import { LESSONS, GROUPS } from '../js/lesson/catalog.js';
import { FINALS, FINALS_COMPARE, SIX_FINALS_SONG } from '../js/lesson/finalsData.js';
import { pronunciationHint } from '../js/lesson/hints.js';
import { SPEAKER_NAME } from '../js/audio/clips.js';
import { markPinyin } from '../js/data/pinyin.js';
import * as ID from '../js/lesson/initialsData.js';
import { SPECIES, RARITY } from '../js/ui/species.js';
import { LISTEN_LEVELS } from '../js/games/listenGame.js';
import { ODD_LEVELS } from '../js/games/oddGame.js';
import { COMPOUND_LEAD } from '../js/lesson/finalsData.js';

// Allowed Latin: pinyin syllables used anywhere in the content, with and without tone marks
const pin = new Set(['ma', 'mā', 'má', 'mǎ', 'mà']);
for (const v of VOCABULARY) for (const x of v.syllables) pin.add(x.pinyin);
for (const t of Object.values(LD.LESSON_TONES)) for (const w of t.words) pin.add(w.pinyin);
for (const f of Object.values(FINALS)) for (const base of [f.letter, f.syl]) { pin.add(base); for (let k = 1; k <= 4; k++) pin.add(markPinyin(base, k)); }
for (const f of Object.values(ID.INITIALS)) for (const base of [f.letter, f.syl]) { pin.add(base); for (let k = 1; k <= 4; k++) pin.add(markPinyin(base, k)); }
for (const x of ['ju', 'qu', 'xu']) pin.add(x);
for (const sp of SPECIES) for (const x of sp.py.split(' ')) pin.add(x);
const pinyin = pin;
const problems = [];

function check(where, text) {
  for (const word of text.match(/[A-Za-z\u00C0-\u024F]+/g) || []) {
    if (!pinyin.has(word)) problems.push(`${where}: "${word}"`);
  }
}

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const body = html.slice(html.indexOf('<!--BODY-START-->'), html.indexOf('<!--BODY-END-->'));
const visible = body.replace(/<[^>]*>/g, ' ');
check('index.html', visible);
// aria-labels are read aloud by screen readers, so they count as player-facing
for (const m of body.matchAll(/aria-label="([^"]*)"/g)) check('aria-label', m[1]);

for (const [k, v] of Object.entries(S)) check(`strings.${k}`, typeof v === 'function' ? v('') : v);

// Lesson content and every hint the classifier can produce
const SKIP = ['pinyin', 'syl', 'id', 'kind', 'group', 'final', 'finals', 'letter', 'color', 'img', 'type', 'compare', 'shown', 'air', 'letters', 'glide', 'groups', 'tones', 'pairs', 'py', 'rarity', 'habitat', 'lesson'];
function walkSafe(where, v) {
  if (typeof v === 'string') check(where, v);
  else if (typeof v === 'function') check(where, String(v(1, 2)));
  else if (Array.isArray(v)) v.forEach((x, i) => walkSafe(`${where}[${i}]`, x));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.includes(k)) walkSafe(`${where}.${k}`, x);
}
for (const [n, o] of Object.entries(LD)) walkSafe(n, o);
walkSafe('LESSONS', LESSONS.map((l) => ({ ...l, steps: l.steps.map((st) => ({ label: st.label })) })));
walkSafe('GROUPS', GROUPS);
walkSafe('FINALS', FINALS);
walkSafe('FINALS_COMPARE', FINALS_COMPARE);
walkSafe('SIX_FINALS_SONG', SIX_FINALS_SONG);
walkSafe('SPEAKER_NAME', SPEAKER_NAME);
for (const [n, o] of Object.entries(ID)) walkSafe(n, o);
walkSafe('SPECIES', SPECIES);
walkSafe('RARITY', RARITY);
walkSafe('LISTEN_LEVELS', LISTEN_LEVELS);
walkSafe('ODD_LEVELS', ODD_LEVELS);
walkSafe('COMPOUND_LEAD', COMPOUND_LEAD);
const fake = (top, f) => ({ status: 'wrong', contour: {}, result: { top, tone: top, features: f } });
const shapes = [
  { net: -4, range: 5, fallDepth: 4, riseAfter: 0, lowFrac: 0.1 },
  { net: 4, range: 5, fallDepth: 0, riseAfter: 5, lowFrac: 0.3 },
  { net: 0, range: 1, fallDepth: 0.5, riseAfter: 0.5, lowFrac: 0.8 },
  { net: 1, range: 6, fallDepth: 4, riseAfter: 5, lowFrac: 0.3 },
];
for (const target of [1, 2, 3, 4]) for (const top of [1, 2, 3, 4]) for (const f of shapes) walkSafe('hint', pronunciationHint(fake(top, f), target));
walkSafe('hint', pronunciationHint({ status: 'unclear', contour: null }, 1));

if (problems.length) {
  console.log('Non-Chinese player-facing text found:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log('ok: all player-facing text is Chinese (pinyin allowed)');
