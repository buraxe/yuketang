// Sanity checks for the generated 汉字忍者 data.
// Run: node tests/hanzi-data.test.mjs

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HANZI_ENTRIES, HANZI_LEVELS } from '../js/data/hanziGameData.js';

test('level pools are cumulative and non-empty', () => {
  assert.equal(HANZI_LEVELS[1].length, 248);
  assert.equal(HANZI_LEVELS[2].length, 371);
  assert.equal(HANZI_LEVELS[3].length, 653);
  const p1 = new Set(HANZI_LEVELS[1]);
  const p2 = new Set(HANZI_LEVELS[2]);
  const p3 = new Set(HANZI_LEVELS[3]);
  for (const ch of p1) assert.ok(p2.has(ch) && p3.has(ch), `${ch} lost in a higher pool`);
  for (const ch of p2) assert.ok(p3.has(ch), `${ch} lost in pool 3`);
});

test('every pooled character has usable medians', () => {
  for (const lv of [1, 2, 3]) {
    for (const ch of HANZI_LEVELS[lv]) {
      const e = HANZI_ENTRIES[ch];
      assert.ok(e, `${ch} missing from HANZI_ENTRIES (level ${lv})`);
      assert.ok(Array.isArray(e.m) && e.m.length >= 1, `${ch} has no medians`);
      for (const stroke of e.m) {
        assert.ok(stroke.length >= 2, `${ch} stroke has fewer than 2 points`);
        for (const [x, y] of stroke) {
          assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${ch} point out of range: ${x},${y}`);
        }
      }
    }
  }
});

test('HSK 1 characters carry outlines that match their stroke count', () => {
  for (const ch of HANZI_LEVELS[1]) {
    const e = HANZI_ENTRIES[ch];
    assert.ok(Array.isArray(e.p), `${ch} has no outline paths`);
    assert.equal(e.p.length, e.m.length, `${ch} outline/median count differs`);
    for (const d of e.p) assert.match(d, /^M /);
  }
});

test('higher-level entries stay lean (no outline copies)', () => {
  let withOutlines = 0;
  for (const ch of Object.keys(HANZI_ENTRIES)) if (HANZI_ENTRIES[ch].p) withOutlines++;
  assert.equal(withOutlines, HANZI_LEVELS[1].length);
});
