// Offline tests for the 汉字忍者 stroke matcher.
// Run: node tests/hanzi-match.test.mjs

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchStroke, resample, pathLength } from '../js/games/hanziMatch.js';
import { HANZI_ENTRIES } from '../js/data/hanziGameData.js';

// Deterministic jitter so failures are reproducible.
const wobble = (pts, amount = 1) => pts.map((p, i) => [
  p[0] + Math.sin(i * 1.7) * amount,
  p[1] + Math.cos(i * 2.3) * amount,
]);

const straight = (a, b, n = 16) => Array.from({ length: n }, (_, i) => {
  const t = i / (n - 1);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
});

test('resample keeps endpoints and returns the requested count', () => {
  const pts = [[0, 0], [10, 10], [20, 0], [30, 10]];
  const r = resample(pts, 12);
  assert.equal(r.length, 12);
  assert.deepEqual(r[0], [0, 0]);
  assert.deepEqual(r[r.length - 1], [30, 10]);
  assert.ok(pathLength(r) > 0);
});

test('a clean trace of every stroke of a real character passes', () => {
  const entry = HANZI_ENTRIES['妈'];
  assert.ok(entry, '妈 has stroke data');
  entry.m.forEach((expected, i) => {
    const r = matchStroke(wobble(expected, 0.8), expected);
    assert.equal(r.ok, true, `stroke ${i} should match (${JSON.stringify(r)})`);
  });
});

test('reversed strokes are rejected', () => {
  const entry = HANZI_ENTRIES['妈'];
  entry.m.forEach((expected, i) => {
    if (expected.length < 4) return; // skip dots, direction is meaningless
    const r = matchStroke([...expected].reverse(), expected);
    assert.equal(r.ok, false, `reversed stroke ${i} should fail`);
  });
});

test('a far-away stroke is a stray slash, not an attempt', () => {
  const entry = HANZI_ENTRIES['三'] || HANZI_ENTRIES['妈'];
  const expected = entry.m[0];
  const shifted = expected.map(([x, y]) => [x + 45, y]);
  const r = matchStroke(shifted, expected);
  assert.equal(r.ok, false);
  assert.equal(r.stray, true);
});

test('a single tap is too short', () => {
  const r = matchStroke([[50, 50]], [[40, 40], [60, 60]]);
  assert.equal(r.ok, false);
  assert.equal(r.tooShort, true);
});

test('a straight line cannot replace a curved stroke', () => {
  const expected = [[10, 10], [20, 34], [30, 10], [40, 34]];
  const r = matchStroke(straight(expected[0], expected[expected.length - 1]), expected);
  assert.equal(r.ok, false);
});

test('a slightly noisy but faithful trace still passes', () => {
  const expected = [[20, 80], [35, 55], [50, 40], [70, 20]];
  const user = wobble(expected.map(([x, y]) => [x + 2, y - 1]), 2.2);
  const r = matchStroke(user, expected);
  assert.equal(r.ok, true, JSON.stringify(r));
});
