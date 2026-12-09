// 我的鱼缸: the fish cards this browser has collected, and how many of each.
// Kept in localStorage (a per-viewer convenience); everything still works
// when storage is unavailable.
//
// Cards come from:
//   lessons       finishing a lesson gives its own fish (only obtainable there)
//   声调钓鱼      every fish caught draws a card; a combo raises the odds
//   听声捞鱼/找不同 every right answer draws a card; a perfect game draws a bonus card

import { SPECIES, RARITY, RARITY_ORDER } from './ui/species.js';
import { LESSON_FISH } from './lesson/catalog.js';

const KEY = 'yu-cards';
const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* unavailable */ } };

const cards = Object.assign({}, read(KEY, {})); // id → { n, first }
// Fish earned with the earlier one-of-each version count as one card each
for (const id of Object.keys(read('yu-fish', {}))) if (!cards[id]) cards[id] = { n: 1, first: Date.now() };
write(KEY, cards);

const POOL = SPECIES.filter((s) => !s.lesson);

/** Fish for lessons finished before the collection existed. */
export function syncLessons(done) {
  let changed = false;
  for (const [lesson, fish] of Object.entries(LESSON_FISH)) {
    if (done[lesson] && !cards[fish]) { cards[fish] = { n: 1, first: Date.now() }; changed = true; }
  }
  if (changed) write(KEY, cards);
}

/** Add one card of a fish. Returns { id, isNew, n }. */
export function award(id) {
  if (!id) return null;
  const c = cards[id] || { n: 0, first: Date.now() };
  c.n += 1;
  cards[id] = c;
  write(KEY, cards);
  return { id, isNew: c.n === 1, n: c.n };
}

/** Chance of each rarity; `luck` (≥1) multiplies the three rarest. */
export function odds(luck = 1, { bonus = false } = {}) {
  const w = {};
  for (const r of RARITY_ORDER) {
    w[r] = RARITY[r].weight * (RARITY[r].rank >= 3 ? luck : 1);
    if (bonus && RARITY[r].rank < 3) w[r] = 0; // bonus card: 黄金 or better
  }
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  for (const r of RARITY_ORDER) w[r] /= sum;
  return w;
}

/** Draw a random card from the game pool and add it. */
export function draw(luck = 1, opts = {}) {
  const p = odds(luck, opts);
  let x = Math.random(), rar = RARITY_ORDER[0];
  for (const r of RARITY_ORDER) { if (x < p[r]) { rar = r; break; } x -= p[r]; }
  const pool = POOL.filter((s) => s.rarity === rar);
  const s = pool[Math.floor(Math.random() * pool.length)];
  return award(s.id);
}

export const count = (id) => (cards[id] ? cards[id].n : 0);
export const has = (id) => count(id) > 0;
export const ownedCount = () => SPECIES.filter((s) => has(s.id)).length;
export const totalCards = () => Object.values(cards).reduce((a, c) => a + c.n, 0);
