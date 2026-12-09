// Structure checks for 汉字忍者 that do not need a browser.
// Run: node tests/hanzi-ninja.test.mjs

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NINJA_LEVELS, NINJA_LIVES, timeLimitFor, HanziNinja } from '../js/games/hanziNinja.js';
import { HANZI_LEVELS } from '../js/data/hanziGameData.js';
import { setLang } from '../js/data/i18n.js';

test('three levels, easier to harder, one hint mode each', () => {
  assert.deepEqual(Object.keys(NINJA_LEVELS), ['easy', 'normal', 'hard']);
  assert.deepEqual(Object.values(NINJA_LEVELS).map((L) => L.hint), ['full', 'start', 'none']);
  assert.deepEqual(Object.values(NINJA_LEVELS).map((L) => L.pool), [1, 2, 3]);
  assert.equal(NINJA_LIVES, 3);
});

test('every level points at a real character pool', () => {
  for (const L of Object.values(NINJA_LEVELS)) {
    const pool = HANZI_LEVELS[L.pool];
    assert.ok(Array.isArray(pool) && pool.length > 50, `pool ${L.pool} is too small`);
  }
  assert.ok(HANZI_LEVELS[1].length < HANZI_LEVELS[3].length, 'pools grow with the level');
});

test('more strokes get more time, harder levels get less', () => {
  assert.ok(timeLimitFor(8, 'easy') > timeLimitFor(3, 'easy'));
  assert.ok(timeLimitFor(6, 'easy') > timeLimitFor(6, 'normal'));
  assert.ok(timeLimitFor(6, 'normal') > timeLimitFor(6, 'hard'));
  assert.ok(timeLimitFor(1, 'hard') >= 6, 'even a single stroke gets a fair minute');
});

test('level names and the class exist for the hub and main.js', () => {
  for (const id of Object.keys(NINJA_LEVELS)) assert.ok(typeof NINJA_LEVELS[id].name === 'string');
  assert.equal(typeof HanziNinja, 'function');
  assert.equal(typeof HanziNinja.prototype.open, 'function');
  assert.equal(typeof HanziNinja.prototype.stop, 'function');
});

test('labels are written in the selected language', () => {
  const prev = (setLang('tr'), NINJA_LEVELS.easy.name);
  setLang('en');
  const en = NINJA_LEVELS.easy.name;
  setLang('zh');
  const zh = NINJA_LEVELS.easy.name;
  setLang('tr');
  const tr = NINJA_LEVELS.easy.name;
  assert.match(tr, /Kolay/);
  assert.match(en, /Easy/);
  assert.match(zh, /简单/);
  assert.ok(prev);
});
