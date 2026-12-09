// Build js/data/hanziGameData.js for the 汉字忍者 game.
//
//   node tools/build-hanzi-data.mjs [path/to/hanzi-writer-data/package]
//
// Source geometry: hanzi-writer-data 2.0.1 (Arphic Public License), unpacked
// locally. The default package path is %TEMP%/opencode/hwd/package.
//
// Output per character (0-100 SVG viewBox, y-down, same transform as
// hsk tcg/tools/build_strokes_data.py so the outline and the medians line up):
//   m = [[x,y], ...]   stroke centre lines (resampled to 12 points)
//   p = ["M ...", ...] filled outline paths (only for HSK 1 characters)
//   l = lowest HSK level the character appears at
//
// HANZI_LEVELS are cumulative pools: level 2 = HSK 1+2, level 3 = HSK 1+2+3.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'js', 'data', 'hanziGameData.js');
const DEFAULT_PKG = path.join(process.env.TEMP || '', 'opencode', 'hwd', 'package');
const WORDS = 'C:/Users/burax/Desktop/complete-hsk-vocabulary-main/wordlists/inclusive/newest';
const SIZE = 100;
const PAD = 8;
const POINTS = 12;

const pkg = process.argv[2] || DEFAULT_PKG;
if (!fs.existsSync(pkg)) {
  console.error('ERROR: hanzi-writer-data package not found:', pkg);
  console.error('Download it with: npm pack hanzi-writer-data@2.0.1 then tar -xzf ...');
  process.exit(1);
}

const CMD_RE = /([MLQCZmlqcz])([^MLQCZmlqcz]*)/g;
const NUM_RE = /-?\d+\.?\d*/g;

function pathPoints(d) {
  const pts = [];
  for (const m of d.matchAll(CMD_RE)) {
    if (m[1].toUpperCase() === 'Z') continue;
    const nums = (m[2].match(NUM_RE) || []).map(Number);
    for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  }
  return pts;
}

function resample(points, n) {
  if (points.length <= n) return points.map((p) => [p[0], p[1]]);
  const seg = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    seg.push(d);
    total += d;
  }
  if (total <= 1e-6) return points.map((p) => [p[0], p[1]]);
  const step = total / (n - 1);
  const out = [[points[0][0], points[0][1]]];
  let si = 0;
  let acc = 0;
  for (let k = 1; k < n - 1; k++) {
    const target = step * k;
    while (si < seg.length - 1 && acc + seg[si] < target) { acc += seg[si]; si++; }
    const t = Math.min(1, Math.max(0, (target - acc) / (seg[si] || 1)));
    const a = points[si];
    const b = points[si + 1] || a;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  const last = points[points.length - 1];
  out.push([last[0], last[1]]);
  return out;
}

function readWordChars(file) {
  const arr = JSON.parse(fs.readFileSync(path.join(WORDS, file), 'utf8'));
  const set = new Set();
  for (const w of arr) for (const c of (w.s || '')) set.add(c);
  return set;
}

const levels = {
  1: readWordChars('1.min.json'),
  2: readWordChars('2.min.json'),
  3: readWordChars('3.min.json'),
};

const entries = {};
const pools = { 1: [], 2: [], 3: [] };
let failed = 0;

for (const ch of levels[3]) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(pkg, ch + '.json'), 'utf8'));
  } catch (e) {
    failed++;
    continue;
  }
  const strokes = data.strokes || [];
  const medians = data.medians || [];
  if (!strokes.length || strokes.length !== medians.length) { failed++; continue; }

  // Same bounding box as build_strokes_data.py: outlines + medians.
  const all = [];
  const strokePts = strokes.map(pathPoints);
  for (const pts of strokePts) all.push(...pts);
  for (const m of medians) all.push(...m);
  if (!all.length) { failed++; continue; }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of all) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const w = Math.max(1e-6, maxX - minX);
  const h = Math.max(1e-6, maxY - minY);
  const scale = (SIZE - 2 * PAD) / Math.max(w, h);
  const ox = PAD + ((SIZE - 2 * PAD) - w * scale) / 2;
  const oy = PAD + ((SIZE - 2 * PAD) - h * scale) / 2;
  const fx = (x) => ox + (x - minX) * scale;
  const fy = (y) => oy + (maxY - y) * scale;
  const round = (v) => Math.round(v * 10) / 10;

  // Medians: 12 points, 1 decimal.
  const m = medians.map((med) => resample(med.map((p) => [fx(p[0]), fy(p[1])]), POINTS)
    .map(([x, y]) => [round(x), round(y)]));

  const entry = { l: 0, m };
  // Outlines only for HSK 1: that is the only level that shows the faint glyph.
  if (levels[1].has(ch)) {
    entry.p = strokes.map((d) => {
      const parts = [];
      for (const match of d.matchAll(CMD_RE)) {
        const cmd = match[1].toUpperCase();
        if (cmd === 'Z') { parts.push('Z'); continue; }
        const nums = (match[2].match(NUM_RE) || []).map(Number);
        const chunks = [];
        for (let i = 0; i + 1 < nums.length; i += 2) chunks.push(round(fx(nums[i])) + ' ' + round(fy(nums[i + 1])));
        parts.push(cmd + ' ' + chunks.join(' '));
      }
      return parts.join(' ');
    });
    entry.l = 1;
  } else if (levels[2].has(ch)) {
    entry.l = 2;
  } else {
    entry.l = 3;
  }
  entries[ch] = entry;
  for (const lv of [1, 2, 3]) if (levels[lv].has(ch)) pools[lv].push(ch);
}

const payload =
  '// AUTO-GENERATED by tools/build-hanzi-data.mjs - do not edit by hand.\n' +
  '// Stroke geometry from hanzi-writer-data (Arphic Public License).\n' +
  '// m = centre lines (0-100, y-down); p = filled outline paths, HSK 1 only.\n' +
  '// HANZI_LEVELS is cumulative: 2 = HSK 1+2, 3 = HSK 1+2+3.\n' +
  'export const HANZI_ENTRIES = ' + JSON.stringify(entries) + ';\n' +
  'export const HANZI_LEVELS = ' + JSON.stringify(pools) + ';\n';

fs.writeFileSync(OUT, payload);
const kb = (fs.statSync(OUT).size / 1024).toFixed(0);
console.log('wrote', OUT, kb + ' KB');
console.log('pool sizes:', Object.fromEntries(Object.entries(pools).map(([k, v]) => [k, v.length])));
if (failed) console.log('skipped', failed, 'characters without usable stroke data');
