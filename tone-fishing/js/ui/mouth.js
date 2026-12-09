// Small front-view faces showing the mouth shape of each single final.
// Used where the slides have no picture (i, u, ü) and as answer icons.

const SKIN = '#f6d3b6', CHEEK = '#f3a99a', INK = '#3a2a24', LIP = '#c9534a', DARK = '#7a2630', TEETH = '#ffffff';

const MOUTHS = {
  // wide open, tall
  a: `<ellipse cx="50" cy="69" rx="13" ry="12" fill="${DARK}" stroke="${LIP}" stroke-width="3"/>
      <ellipse cx="50" cy="75" rx="7" ry="4" fill="#e07a7a"/>
      <rect x="40" y="58" width="20" height="4" rx="2" fill="${TEETH}"/>`,
  // rounded, medium
  o: `<ellipse cx="50" cy="69" rx="8" ry="9" fill="${DARK}" stroke="${LIP}" stroke-width="4"/>`,
  // flat, slightly open, smiling corners
  e: `<path d="M36 66 Q50 76 64 66 Q50 71 36 66 Z" fill="${DARK}" stroke="${LIP}" stroke-width="3" stroke-linejoin="round"/>`,
  // teeth together, lips spread
  i: `<path d="M34 66 Q50 74 66 66" fill="none" stroke="${LIP}" stroke-width="3" stroke-linecap="round"/>
      <rect x="38" y="65" width="24" height="5" rx="2.5" fill="${TEETH}" stroke="${LIP}" stroke-width="1.5"/>`,
  // lips pushed forward, small opening
  u: `<ellipse cx="50" cy="69" rx="7" ry="6" fill="${LIP}"/>
      <ellipse cx="50" cy="69" rx="3" ry="2.6" fill="${DARK}"/>
      <path d="M43 63 Q50 60 57 63" fill="none" stroke="${LIP}" stroke-width="1.6"/>`,
  // whistle: very small round opening, tight lips
  ü: `<ellipse cx="50" cy="69" rx="5.5" ry="5.5" fill="${LIP}"/>
      <circle cx="50" cy="69" r="1.8" fill="${DARK}"/>
      <path d="M58 64 q6 -4 10 -2 M60 69 q6 0 9 2" fill="none" stroke="#7ab7d6" stroke-width="2" stroke-linecap="round"/>`,
};

export function mouthSVG(final, size = 72) {
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="mouth-face" aria-hidden="true">
    <circle cx="50" cy="52" r="40" fill="${SKIN}"/>
    <circle cx="30" cy="60" r="6" fill="${CHEEK}" opacity=".55"/>
    <circle cx="70" cy="60" r="6" fill="${CHEEK}" opacity=".55"/>
    <circle cx="36" cy="44" r="4" fill="${INK}"/>
    <circle cx="64" cy="44" r="4" fill="${INK}"/>
    <path d="M18 34 Q24 12 50 12 Q76 12 82 34 Q70 22 50 22 Q30 22 18 34 Z" fill="#4a3428"/>
    ${MOUTHS[final] || ''}
  </svg>`;
}

/** Compound final: the two mouth shapes it glides through, with an arrow between. */
export function glideHTML(glide, size = 72) {
  const [a, b] = glide;
  return `<span class="mouth-glide">${mouthSVG(a, size)}<i aria-hidden="true">→</i>${mouthSVG(b, size)}</span>`;
}
