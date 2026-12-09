// Stroke matching for 汉字忍者.
//
// The learner draws one stroke with a mouse, finger or pen. We compare that
// freehand polyline with the expected stroke centre line (hanzi-writer
// `medians`, already scaled to the 0-100 glyph box). The match is deliberately
// forgiving: a handwriting game should reward the right movement, not pixel
// accuracy, and fingers on a phone are imprecise.
//
// All coordinates are in the character's 0-100 box.

export const MATCH_POINTS = 12;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Remove accidental duplicate points (pointer streams repeat coordinates). */
function clean(points) {
  const out = [];
  for (const p of points) {
    if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.01) out.push([p[0], p[1]]);
  }
  return out;
}

/** Resample a polyline to exactly n points, evenly by arc length. */
export function resample(points, n = MATCH_POINTS) {
  const pts = clean(points);
  if (pts.length === 0) return [];
  if (pts.length === 1) return [pts[0]];
  if (n < 2) return [pts[0]];
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i], pts[i - 1]);
    seg.push(d);
    total += d;
  }
  if (total <= 1e-6) return [pts[0]];
  const out = [pts[0]];
  const step = total / (n - 1);
  let si = 0;
  let acc = 0;
  for (let k = 1; k < n - 1; k++) {
    const target = step * k;
    while (si < seg.length - 1 && acc + seg[si] < target) { acc += seg[si]; si++; }
    const t = clamp01((target - acc) / (seg[si] || 1));
    const a = pts[si];
    const b = pts[si + 1] || a;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function pathLength(points) {
  const pts = clean(points);
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i], pts[i - 1]);
  return len;
}

/** Distance from a point to a segment. */
function pointSeg(p, a, b) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const wx = p[0] - a[0];
  const wy = p[1] - a[1];
  const vv = vx * vx + vy * vy;
  let t = vv > 1e-9 ? (wx * vx + wy * vy) / vv : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(p[0] - (a[0] + vx * t), p[1] - (a[1] + vy * t));
}

function pointToPolyline(p, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const d = pointSeg(p, line[i - 1], line[i]);
    if (d < best) best = d;
  }
  return best;
}

/** Rough Hausdorff distance: worst point of a against the polyline b. */
function oneWay(a, b) {
  let worst = 0;
  for (const p of a) {
    const d = pointToPolyline(p, b);
    if (d > worst) worst = d;
  }
  return worst;
}

/** Unit vector from the first to the last point, or null for a closed shape. */
function chordDir(points) {
  const a = points[0];
  const b = points[points.length - 1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  return [dx / len, dy / len];
}

/**
 * Compare one freehand stroke with the expected centre line.
 *
 * @param {number[][]} user   drawn polyline, 0-100 glyph box
 * @param {number[][]} expected expected centre line, 0-100 glyph box
 * @param {{ scale?: number }} [opts] scale > 1 is more forgiving
 * @returns {{ok:boolean, tooShort:boolean, stray:boolean, start?:number, end?:number, mean?:number, dir?:number, lenRatio?:number}}
 */
export function matchStroke(user, expected, opts = {}) {
  const scale = Number.isFinite(opts.scale) && opts.scale > 0 ? opts.scale : 1;
  const u = resample(user, MATCH_POINTS);
  const e = resample(expected, MATCH_POINTS);
  if (u.length < 2 || e.length < 2) return { ok: false, tooShort: true, stray: false };

  const ulen = pathLength(u);
  const elen = pathLength(e);
  if (ulen < 4) return { ok: false, tooShort: true, stray: false };
  if (elen < 1e-6) return { ok: false, tooShort: false, stray: false };

  const dstStart = dist(u[0], e[0]);
  const dstEnd = dist(u[u.length - 1], e[e.length - 1]);

  // A long stroke that starts far from the expected start is most likely a
  // decorative slash, not an attempt.
  const stray = dstStart > 34 * scale && ulen > 8;
  if (stray) return { ok: false, tooShort: false, stray: true, start: dstStart };

  let mean = 0;
  for (let i = 0; i < Math.min(u.length, e.length); i++) mean += dist(u[i], e[i]);
  mean /= Math.min(u.length, e.length);

  // Worst deviation in either direction. This catches a shortcut (a straight
  // line across a hook) that would slip through an average-only test.
  const haus = Math.max(oneWay(u, e), oneWay(e, u));

  // Short strokes (dots, ticks) need their own, looser tolerances.
  const short = elen < 12;
  const startTol = (short ? 25 : 18) * scale;
  const endTol = (short ? 27 : 20) * scale;
  const meanTol = (short ? 15 : 11) * scale;
  const hausTol = (short ? 22 : 14.5) * scale;

  let dir = 1;
  const du = chordDir(u);
  const de = chordDir(e);
  if (du && de && dist(e[0], e[e.length - 1]) >= 8) {
    dir = du[0] * de[0] + du[1] * de[1];
  }

  const lenRatio = ulen / elen;
  const minLen = short ? 0.3 : 0.6;
  const maxLen = short ? 3.0 : 1.9;
  const ok = dstStart <= startTol
    && dstEnd <= endTol
    && mean <= meanTol
    && haus <= hausTol
    && dir >= -0.15
    && lenRatio >= minLen
    && lenRatio <= maxLen;

  return { ok, tooShort: false, stray: false, start: dstStart, end: dstEnd, mean, haus, dir, lenRatio };
}
