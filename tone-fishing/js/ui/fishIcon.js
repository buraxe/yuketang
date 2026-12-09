// A small koi used as the site's mark (鱼课堂) and for lesson progress.

export function fishSVG({ size = 28, color = '#e2582f', filled = true, cls = '' } = {}) {
  const fill = filled ? color : 'none';
  const stroke = filled ? 'none' : color;
  return `<svg class="fish-icon ${cls}" viewBox="0 0 48 28" width="${size}" height="${Math.round(size * 28 / 48)}" aria-hidden="true">
    <path d="M10 14 L1 5 Q4 14 1 23 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="26" cy="14" rx="17" ry="10" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
    <path d="M20 5 Q26 -1 32 5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
    <circle cx="35" cy="11.5" r="2.2" fill="${filled ? '#fff' : color}"/>
    ${filled ? '<circle cx="35.6" cy="11.5" r="1.1" fill="#1b1b1b"/>' : ''}
  </svg>`;
}

/** Row of fish: one per lesson, filled when the lesson is finished. */
export function fishRow(done, all, size = 22) {
  let s = '';
  for (let i = 0; i < all; i++) s += fishSVG({ size, filled: i < done, color: i < done ? '#e2582f' : '#9db3ae' });
  return `<span class="fish-row" aria-hidden="true">${s}</span>`;
}
