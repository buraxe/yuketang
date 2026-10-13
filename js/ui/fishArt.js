// Drawings for the collectable fish added with the card system.
// Same style as species.js: 120×80 box, facing right, soft dark outline.
// Each function gets a unique number `u` for clip-path / gradient ids.

const O = 'stroke="#2a2a2a" stroke-opacity=".5" stroke-width="1.6" stroke-linejoin="round"';
const eye = (x, y, r = 4, iris = '#1b1b1b') => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${O}/><circle cx="${x + r * 0.25}" cy="${y}" r="${r * 0.5}" fill="${iris}"/>`;

/** Lens-shaped body from x0 (tail end) to x1 (nose); h ≈ 1.33 × half height. */
const lens = (x0, x1, cy, h, k1 = 0.3, k2 = 0.25) => {
  const a = x0 + (x1 - x0) * k1, b = x1 - (x1 - x0) * k2;
  return `M${x0} ${cy} C${a} ${cy - h} ${b} ${cy - h} ${x1} ${cy} C${b} ${cy + h} ${a} ${cy + h} ${x0} ${cy}Z`;
};
const fork = (x, cy, s, c) => `<path d="M${x + 6} ${cy} L${x - s} ${cy - s * 0.9} Q${x - s * 0.45} ${cy} ${x - s} ${cy + s * 0.9}Z" fill="${c}" ${O}/>`;
const round = (x, cy, s, c) => `<path d="M${x + 6} ${cy - s * 0.3} C${x - s * 0.6} ${cy - s * 1.1} ${x - s * 1.2} ${cy - s * 0.6} ${x - s * 1.1} ${cy} C${x - s * 1.2} ${cy + s * 0.6} ${x - s * 0.6} ${cy + s * 1.1} ${x + 6} ${cy + s * 0.3}Z" fill="${c}" ${O}/>`;
const moon = (x, cy, s, c) => `<path d="M${x + 5} ${cy} L${x - s * 0.6} ${cy - s} Q${x - s * 0.15} ${cy} ${x - s * 0.6} ${cy + s}Z" fill="${c}" ${O}/>`;
const finTop = (x1, x2, y, h, c) => `<path d="M${x1} ${y + 2} Q${x1 + (x2 - x1) * 0.35} ${y - h} ${x2} ${y - h * 0.35} L${x2 + 3} ${y + 2}Z" fill="${c}" ${O}/>`;
const finBot = (x1, x2, y, h, c) => `<path d="M${x1} ${y - 2} Q${x1 + (x2 - x1) * 0.35} ${y + h} ${x2} ${y + h * 0.35} L${x2 + 3} ${y - 2}Z" fill="${c}" ${O}/>`;
const pect = (x, y, c) => `<path d="M${x} ${y} q-10 2 -14 9 q8 1 14 -5Z" fill="${c}" ${O}/>`;
const clip = (u, d, inner) => `<defs><clipPath id="k${u}"><path d="${d}"/></clipPath></defs><g clip-path="url(#k${u})">${inner}</g>`;
const body = (d, c) => `<path d="${d}" fill="${c}"/>`;
const line = (d) => `<path d="${d}" fill="none" ${O}/>`;
function scales(x0, x1, y0, y1, s, c, op = 0.5) {
  let p = '';
  for (let y = y0, row = 0; y <= y1; y += s * 0.7, row++) {
    for (let x = x0 + (row % 2) * s / 2; x <= x1; x += s) p += `M${x} ${y} q${s / 2} ${s / 2} ${s} 0 `;
  }
  return `<path d="${p}" fill="none" stroke="${c}" stroke-width="1.1" opacity="${op}"/>`;
}
const dots = (pts, r, c, op = 1) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${op}"/>`).join('');

export const DRAW2 = {
  // ---------------- 青铜 ----------------
  crucian: (u) => {
    const d = lens(30, 102, 40, 25);
    return `${fork(32, 40, 20, '#8d9878')}${finTop(50, 74, 26, 16, '#8d9878')}${finBot(56, 70, 54, 8, '#8d9878')}
      ${clip(u, d, `${body(d, '#a3ad8f')}<ellipse cx="66" cy="52" rx="38" ry="9" fill="#e2e6d2"/>${scales(34, 96, 26, 52, 8, '#6f7a58')}`)}${line(d)}
      ${pect(82, 46, '#8d9878')}${eye(90, 37)}`;
  },
  grasscarp: (u) => {
    const d = lens(18, 110, 40, 19);
    return `${fork(20, 40, 16, '#7c8350')}${finTop(54, 70, 29, 11, '#7c8350')}
      ${clip(u, d, `${body(d, '#8c9358')}<ellipse cx="64" cy="49" rx="48" ry="7" fill="#e8e2bf"/>${scales(24, 104, 30, 50, 8, '#5e6436')}`)}${line(d)}
      ${pect(86, 45, '#7c8350')}${eye(98, 37, 3.6)}`;
  },
  perch: (u) => {
    const d = lens(26, 104, 40, 24);
    return `<path d="M44 28 L48 14 L52 26 L56 11 L60 25 L64 12 L68 25 L72 15 L76 27Z" fill="#8fa0a8" ${O}/>${fork(28, 40, 18, '#8fa0a8')}${finBot(60, 74, 53, 8, '#8fa0a8')}
      ${clip(u, d, `${body(d, '#a8b6bd')}<ellipse cx="64" cy="51" rx="40" ry="8" fill="#e6ecef"/>${dots([[48, 32], [58, 30], [68, 31], [78, 33], [52, 38], [64, 37]], 1.8, '#3d4b54', 0.8)}`)}${line(d)}
      <path d="M97 43 q5 1 8 -2" fill="none" stroke="#2a2a2a" stroke-width="1.4"/>${pect(80, 45, '#8fa0a8')}${eye(90, 36)}`;
  },
  catfish: (u) => {
    const d = 'M16 44 C30 30 70 26 96 30 C108 32 114 38 112 44 C110 52 96 54 80 54 C56 56 30 56 16 44Z';
    return `${round(18, 44, 14, '#4f4b44')}<path d="M30 52 C46 60 66 60 78 54Z" fill="#4f4b44" ${O}/><path d="M56 30 L62 20 L68 29Z" fill="#4f4b44" ${O}/>
      ${clip(u, d, `${body(d, '#625e54')}<ellipse cx="70" cy="54" rx="40" ry="6" fill="#a8a291"/>`)}${line(d)}
      <path d="M108 46 C116 50 118 60 112 68 M106 48 C112 56 108 66 100 70 M110 41 C118 39 120 33 116 27" fill="none" stroke="#3e3a34" stroke-width="1.6" stroke-linecap="round"/>
      ${pect(90, 47, '#4f4b44')}${eye(100, 37, 2.8)}`;
  },
  croaker: (u) => {
    const d = lens(26, 104, 40, 23);
    return `${round(28, 40, 14, '#d9a52c')}<path d="M44 29 Q60 16 86 25 L84 29 Q62 24 46 32Z" fill="#d9a52c" ${O}/>
      ${clip(u, d, `${body(d, '#e2b43a')}<ellipse cx="64" cy="50" rx="40" ry="9" fill="#f7df8a"/>${scales(30, 98, 28, 50, 7, '#b88a1c', 0.4)}`)}${line(d)}
      <path d="M98 42 q4 1 7 -1" fill="none" stroke="#2a2a2a" stroke-width="1.4"/>${pect(82, 45, '#d9a52c')}${eye(90, 36)}`;
  },
  hairtail: (u) => {
    const d = 'M4 44 C20 40 40 36 70 34 C90 33 104 34 112 38 C114 40 112 43 106 44 C90 46 60 46 30 46 C20 46 12 46 4 44Z';
    return `${clip(u, d, `${body(d, '#d4dde5')}<path d="M10 43 C40 40 80 37 110 39" stroke="#fff" stroke-width="3" opacity=".8" fill="none"/>`)}${line(d)}
      <path d="M26 39 C56 32 88 30 104 33" fill="none" stroke="#9fb0bf" stroke-width="3" stroke-linecap="round"/>
      <path d="M108 41 l2 2 l1 -2 l2 2" fill="none" stroke="#fff" stroke-width="1.2"/>${eye(101, 38, 3.4)}`;
  },
  loach: (u) => {
    const d = 'M12 44 C26 36 40 48 58 42 C74 37 92 35 104 38 C112 41 112 47 104 49 C92 52 74 50 58 52 C40 56 26 52 12 44Z';
    return `${round(14, 44, 9, '#7a5c3a')}${clip(u, d, `${body(d, '#9a7a52')}${dots([[30, 46], [42, 46], [54, 47], [66, 44], [78, 42], [88, 43], [48, 50], [72, 48]], 2, '#5e452a', 0.7)}`)}${line(d)}
      <path d="M108 46 q6 2 8 6 M108 44 q7 -1 10 -4" fill="none" stroke="#5e452a" stroke-width="1.3" stroke-linecap="round"/>${eye(100, 41, 2.6)}`;
  },
  guppy: (u) => {
    const d = lens(58, 102, 40, 17);
    return `<defs><linearGradient id="g${u}" x1="0" x2="1"><stop offset="0" stop-color="#3a7bd5"/><stop offset=".5" stop-color="#b44fd0"/><stop offset="1" stop-color="#f2853a"/></linearGradient></defs>
      <path d="M62 40 C44 12 14 8 6 24 C4 34 4 46 6 56 C14 72 44 68 62 40Z" fill="url(#g${u})" ${O}/>
      ${dots([[20, 30], [28, 40], [18, 48], [34, 30], [36, 50], [24, 58]], 2.2, '#fff', 0.7)}
      <path d="M70 30 Q78 18 90 28Z" fill="#f2853a" ${O}/>${clip(u, d, `${body(d, '#cdd3da')}<ellipse cx="78" cy="46" rx="20" ry="6" fill="#f3f5f7"/>`)}${line(d)}${eye(93, 37, 3.4)}`;
  },
  neon: (u) => {
    const d = lens(32, 100, 40, 21);
    return `${fork(34, 40, 14, '#dfe5ea')}${finTop(56, 66, 28, 8, '#dfe5ea')}
      ${clip(u, d, `${body(d, '#d4dbe1')}<rect x="30" y="41" width="44" height="14" fill="#e2412f"/><rect x="30" y="30" width="72" height="10" fill="#36d1ff" opacity=".35"/><rect x="30" y="33" width="72" height="5" fill="#2fb8ff"/>`)}${line(d)}
      ${eye(89, 36, 4.2)}`;
  },
  sardine: (u) => {
    const d = lens(20, 106, 40, 17);
    return `${fork(22, 40, 16, '#8aa4bd')}${finTop(56, 68, 30, 8, '#8aa4bd')}
      ${clip(u, d, `${body(d, '#dbe2e8')}<path d="M18 36 C40 26 80 24 108 38 L108 20 L18 20Z" fill="#3d6e9e"/>${dots([[48, 38], [56, 38], [64, 38]], 1.8, '#2b4f75')}`)}${line(d)}
      ${eye(95, 37, 3.6)}`;
  },

  // ---------------- 白银 ----------------
  trout: (u) => {
    const d = lens(20, 106, 40, 22);
    return `${fork(22, 40, 17, '#8a9270')}${finTop(52, 66, 28, 10, '#8a9270')}<path d="M30 30 l4 -5 l3 5Z" fill="#8a9270" ${O}/>
      ${clip(u, d, `${body(d, '#9ea67e')}<ellipse cx="62" cy="50" rx="46" ry="8" fill="#f1ead6"/><rect x="18" y="37" width="90" height="6" fill="#e88a9a" opacity=".85"/>${dots([[40, 30], [50, 33], [60, 29], [70, 32], [80, 30], [46, 46], [64, 46], [30, 36]], 1.5, '#2f2f2f')}`)}${line(d)}
      ${pect(84, 45, '#8a9270')}${eye(94, 36)}`;
  },
  salmon: (u) => {
    const d = lens(18, 108, 40, 21);
    return `${fork(20, 40, 18, '#7f93a5')}${finTop(52, 66, 29, 10, '#7f93a5')}
      ${clip(u, d, `${body(d, '#c2ced7')}<path d="M16 36 C40 28 80 26 110 38 L110 18 L16 18Z" fill="#5d7488"/><rect x="16" y="39" width="92" height="7" fill="#f3b6a8" opacity=".8"/>${dots([[40, 31], [52, 30], [64, 31], [76, 32]], 1.4, '#2f3e4c')}`)}${line(d)}
      <path d="M104 42 q6 2 4 7" fill="none" stroke="#2a2a2a" stroke-width="1.6"/>${pect(84, 45, '#7f93a5')}${eye(96, 36)}`;
  },
  butterfly: (u) => {
    const d = 'M34 40 C36 14 76 8 96 34 L106 40 L96 46 C76 72 36 66 34 40Z';
    return `${round(36, 40, 10, '#f1c22f')}${clip(u, d, `${body(d, '#f6cf3a')}<path d="M40 20 l40 44 M50 16 l40 44 M60 14 l34 38" stroke="#e0a91d" stroke-width="2"/><rect x="84" y="10" width="7" height="60" fill="#2a2a2a"/>`)}${line(d)}
      <circle cx="48" cy="34" r="6" fill="#2a2a2a" stroke="#fff" stroke-width="2"/>${eye(88, 36, 3.2)}`;
  },
  parrot: (u) => {
    const d = lens(24, 104, 40, 24);
    return `${fork(26, 40, 18, '#f08ab8')}<path d="M40 28 Q64 16 88 26 L86 30 Q64 24 42 32Z" fill="#7a5cc7" ${O}/>
      ${clip(u, d, `${body(d, '#36b3a5')}${scales(28, 96, 26, 54, 9, '#f08ab8', 0.9)}`)}${line(d)}
      <path d="M99 37 q8 2 6 8 q-6 2 -10 -2Z" fill="#f4f1e8" ${O}/>${pect(82, 46, '#7a5cc7')}<circle cx="88" cy="35" r="6" fill="#f08ab8"/>${eye(88, 35, 3.6)}`;
  },
  eel: (u) => {
    const d = 'M6 50 C20 36 34 60 52 48 C66 38 84 34 102 36 C112 37 114 44 106 46 C88 48 72 48 58 56 C40 68 20 60 6 50Z';
    return `${clip(u, d, `${body(d, '#5b6b3e')}<path d="M8 52 C22 44 36 64 54 54 C70 44 86 44 106 44" stroke="#c9c48a" stroke-width="4" fill="none"/>`)}${line(d)}
      <path d="M8 49 C22 33 36 57 52 45 C66 35 80 32 92 33" fill="none" stroke="#3f4c27" stroke-width="2.4" stroke-linecap="round"/>${pect(92, 43, '#3f4c27')}${eye(102, 39, 3)}`;
  },
  boxfish: () => `
    ${round(38, 42, 12, '#f0b92a')}<rect x="34" y="20" width="64" height="44" rx="14" fill="#f4c63a" ${O}/>
    ${dots([[46, 30], [58, 28], [70, 30], [52, 40], [64, 42], [46, 52], [58, 54], [72, 52], [82, 44], [80, 26]], 2.6, '#2a2a2a')}
    <path d="M70 52 q6 8 12 4" fill="#f0b92a" ${O}/><circle cx="99" cy="46" r="3.4" fill="#e58a5a" ${O}/>${eye(86, 32, 5)}`,

  // ---------------- 黄金 ----------------
  tuna: (u) => {
    const d = lens(18, 110, 40, 25);
    let fl = '';
    for (let i = 0; i < 4; i++) fl += `<path d="M${30 + i * 6} 30 l3 -5 l2 5Z M${30 + i * 6} 50 l3 5 l2 -5Z" fill="#f2c94c"/>`;
    return `${moon(20, 40, 22, '#21426b')}${finTop(58, 72, 26, 12, '#f2c94c')}${fl}
      ${clip(u, d, `${body(d, '#d3dce6')}<path d="M16 37 C40 26 80 22 112 38 L112 14 L16 14Z" fill="#21426b"/><rect x="16" y="37" width="96" height="3" fill="#f2c94c" opacity=".7"/>`)}${line(d)}
      ${pect(86, 42, '#21426b')}${eye(98, 37)}`;
  },
  lionfish: (u) => {
    const d = lens(28, 104, 40, 21);
    let sp = '';
    for (let i = 0; i < 8; i++) sp += `<path d="M${40 + i * 6} 31 L${32 + i * 8} ${6 + Math.abs(i - 3) * 2}" stroke="${i % 2 ? '#c7392b' : '#f4e0d4'}" stroke-width="2.4" stroke-linecap="round"/>`;
    let pf = '';
    for (let i = 0; i < 7; i++) pf += `<path d="M76 48 L${44 + i * 7} ${74 - Math.abs(i - 3) * 1.5}" stroke="${i % 2 ? '#c7392b' : '#f4e0d4'}" stroke-width="2.2" stroke-linecap="round"/>`;
    return `<path d="M40 31 L32 12 L56 6 L88 18 L82 31Z" fill="#f6c6b4" opacity=".55"/>${sp}
      <path d="M76 48 L44 72 L66 76 L86 72Z" fill="#f6c6b4" opacity=".55"/>${pf}${round(30, 40, 13, '#f2d2c2')}
      ${clip(u, d, `${body(d, '#f6e6dc')}<path d="M36 20 v40 M46 20 v40 M56 20 v40 M66 20 v40 M76 20 v40 M86 20 v40" stroke="#c7392b" stroke-width="4"/>`)}${line(d)}
      <path d="M92 30 q2 -8 6 -10 M96 31 q4 -6 8 -6" fill="none" stroke="#c7392b" stroke-width="1.6"/>${eye(92, 36, 3.6)}`;
  },
  flyingfish: (u) => {
    const d = lens(22, 108, 42, 16);
    return `<path d="M78 38 C64 6 36 0 20 6 C36 16 54 28 70 42Z" fill="#9fd0f0" opacity=".9" ${O}/>
      <path d="M74 38 L30 8 M74 38 L40 6 M74 38 L52 8 M74 38 L60 14" stroke="#5aa4d6" stroke-width="1.2"/>
      <path d="M26 42 L8 30 L16 42 L2 62Z" fill="#2f6aa6" ${O}/><path d="M56 48 C48 60 36 64 28 64 C40 58 48 52 52 46Z" fill="#9fd0f0" ${O}/>
      ${clip(u, d, `${body(d, '#dfe8f0')}<path d="M20 40 C40 30 80 28 110 40 L110 20 L20 20Z" fill="#3c78b8"/>`)}${line(d)}${eye(99, 39, 3.4)}`;
  },
  grouper: (u) => {
    const d = lens(24, 108, 42, 30, 0.25, 0.2);
    return `${round(26, 42, 16, '#7c5d44')}<path d="M44 24 L48 16 L52 22 L56 14 L60 21 L64 14 L68 21 L72 15 L76 23 L80 22 L82 26Z" fill="#7c5d44" ${O}/>
      ${clip(u, d, `${body(d, '#8f6f52')}${dots([[40, 34], [50, 28], [62, 26], [74, 28], [46, 44], [58, 38], [70, 40], [82, 36], [54, 52], [68, 52], [80, 48], [92, 44], [40, 52]], 3.2, '#c9a47c', 0.85)}`)}${line(d)}
      <path d="M100 47 q6 -1 9 -5" fill="none" stroke="#2a2a2a" stroke-width="1.8"/>${pect(84, 48, '#7c5d44')}${eye(92, 35, 4)}`;
  },
  manta: () => `
    <path d="M60 40 L4 40" stroke="#36435c" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M62 40 C58 22 52 10 42 3 C62 9 84 22 96 31 L104 33 Q111 40 104 47 L96 49 C84 58 62 71 42 77 C52 70 58 58 62 40Z" fill="#36435c" ${O}/>
    <path d="M104 33 l8 -5 l-2 8Z M104 47 l8 5 l-2 -8Z" fill="#2a3448" ${O}/>
    <path d="M74 30 q10 2 16 6 M74 50 q10 -2 16 -6" fill="none" stroke="#e8eef6" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
    <circle cx="101" cy="35" r="2" fill="#fff"/><circle cx="101" cy="45" r="2" fill="#fff"/>`,

  // ---------------- 翡翠 ----------------
  sunfish: (u) => {
    const d = 'M30 40 C30 14 60 6 84 14 C100 20 108 32 108 40 C108 48 100 60 84 66 C60 74 30 66 30 40Z';
    return `<path d="M44 20 C42 10 40 4 34 0 C48 3 56 9 58 16Z M44 60 C42 70 40 76 34 80 C48 77 56 71 58 64Z" fill="#93a0ac" ${O}/>
      <path d="M32 24 q-7 4 0 8 q-7 4 0 8 q-7 4 0 8 q-7 4 0 8 L36 56 L36 24Z" fill="#93a0ac" ${O}/>
      ${clip(u, d, `${body(d, '#aab6c1')}${dots([[50, 30], [62, 24], [56, 44], [70, 52], [76, 34], [46, 50]], 3.4, '#c9d3dc', 0.8)}`)}${line(d)}
      <circle cx="106" cy="43" r="2.4" fill="#7d8894"/>${pect(86, 42, '#93a0ac')}${eye(94, 34, 4)}`;
  },
  hammerhead: (u) => {
    const d = 'M24 40 C36 26 78 24 95 32 L100 21 L106 21 L106 59 L100 59 L95 48 C78 56 36 56 24 40Z';
    return `<path d="M26 40 L6 16 L14 40 L8 54Z" fill="#7a8899" ${O}/><path d="M52 31 L60 6 L70 30Z" fill="#7a8899" ${O}/>
      ${clip(u, d, `${body(d, '#8a99a8')}<path d="M30 44 C50 54 80 54 98 46 L98 60 L30 60Z" fill="#fff"/>`)}${line(d)}
      <path d="M58 50 l-6 12 l12 -10Z" fill="#7a8899" ${O}/><path d="M82 36 v8 M86 35 v9" stroke="#5a6672" stroke-width="1.4"/>
      <circle cx="103" cy="24" r="2.4" fill="#1b1b1b"/><circle cx="103" cy="56" r="2.4" fill="#1b1b1b"/>`;
  },
  arowana: (u) => {
    const d = lens(16, 108, 40, 21);
    return `${round(18, 40, 14, '#b8963f')}<path d="M22 32 C30 22 44 22 50 30Z M22 48 C30 58 44 58 50 50Z" fill="#b8963f" ${O}/>
      ${clip(u, d, `${body(d, '#c9ae5a')}${scales(18, 102, 26, 54, 11, '#8a6a1c', 0.8)}<path d="M18 36 C50 30 80 30 108 38" stroke="#fff6cf" stroke-width="3" opacity=".7" fill="none"/>`)}${line(d)}
      <path d="M103 36 l7 -5" stroke="#2a2a2a" stroke-width="1.6"/><path d="M104 42 l8 -12 M102 43 l7 -12" stroke="#8a6a1c" stroke-width="1.2"/>${pect(86, 45, '#b8963f')}${eye(96, 36, 4, '#7a1f12')}`;
  },

  // ---------------- 钻石 ----------------
  sturgeon: (u) => {
    const d = 'M14 38 C30 28 70 26 100 32 L116 40 L100 44 C70 52 30 52 14 42Z';
    let sc = '';
    for (let x = 30; x <= 92; x += 10) sc += `<path d="M${x} ${31 - (x - 30) * 0.02} l3 -3 l3 3 l-3 3Z" fill="#cfd9e3" ${O}/>`;
    for (let x = 34; x <= 90; x += 9) sc += `<path d="M${x} 41 l2.5 -2.5 l2.5 2.5 l-2.5 2.5Z" fill="#cfd9e3" stroke="#6c7a88" stroke-width=".8"/>`;
    return `<path d="M16 38 L2 16 L8 36 L4 48Z" fill="#6b7a8a" ${O}/><path d="M64 30 L70 22 L76 29Z" fill="#6b7a8a" ${O}/>
      ${clip(u, d, `${body(d, '#7f8fa0')}<path d="M14 42 C40 50 80 50 104 43 L104 56 L14 56Z" fill="#e3e9ee"/>`)}${line(d)}${sc}
      <path d="M104 44 v6 M107 43 v6" stroke="#6b7a8a" stroke-width="1.3" stroke-linecap="round"/>${pect(84, 44, '#6b7a8a')}${eye(96, 36, 2.6)}`;
  },
  coelacanth: (u) => {
    const d = lens(24, 104, 42, 28);
    return `<path d="M26 42 L10 24 L15 40 L4 42 L15 44 L10 60Z" fill="#2a467a" ${O}/>
      <path d="M50 28 C48 18 54 12 60 14 C60 20 56 26 50 28Z M48 56 C46 66 52 72 58 70 C58 64 54 58 48 56Z" fill="#2a467a" ${O}/>
      ${clip(u, d, `${body(d, '#2f4f86')}${[[44, 34, 5, 3], [58, 30, 6, 3.4], [70, 40, 5, 3], [52, 48, 6, 3], [82, 32, 4, 2.6], [84, 48, 5, 3], [36, 44, 4, 2.4]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#dfe8f5" opacity=".75"/>`).join('')}`)}${line(d)}
      <path d="M74 52 C78 62 74 68 66 70 C64 64 66 56 74 52Z" fill="#2a467a" ${O}/>${eye(92, 37, 4.4, '#46d39a')}`;
  },
  oarfish: (u) => {
    const d = 'M4 46 C30 40 60 38 90 36 C100 35 108 37 110 41 C108 45 100 47 90 46 C60 46 30 48 4 46Z';
    return `<path d="M18 41 C48 34 78 31 98 31" fill="none" stroke="#e2412f" stroke-width="4" stroke-linecap="round"/>
      <path d="M100 33 C104 19 110 11 116 7 M98 33 C100 21 104 13 108 9 M102 34 C108 24 114 20 118 18" fill="none" stroke="#e2412f" stroke-width="2.6" stroke-linecap="round"/>
      ${clip(u, d, `${body(d, '#dde4eb')}<path d="M20 42 q4 -3 6 0 M34 41 q4 -3 6 0 M48 40 q4 -3 6 0 M62 39 q4 -3 6 0 M76 38 q4 -3 6 0" stroke="#7d8a97" stroke-width="1.4" fill="none"/>`)}${line(d)}
      <path d="M96 46 C100 58 104 68 110 76" fill="none" stroke="#e2412f" stroke-width="2" stroke-linecap="round"/>${eye(103, 40, 3)}`;
  },
};
