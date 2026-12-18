// Drawings: the napping cat, rug colors and rug patterns. All original art.

const SVG = 'http://www.w3.org/2000/svg';
export const INK = '#4A3428';

// Rug colors, in rug order. Picked to stay apart from each other; the thick
// borders and optional patterns (R14) mean color is never the only clue.
export const RUG_COLORS = ['#F6A6B2', '#F7B267', '#F4D35E', '#9ED39A', '#6CC5B0', '#8EC5FF', '#B9A9F2', '#E9A1D9', '#D2B48C', '#AEB8C4'];
export const RUG_NAMES = ['pink', 'orange', 'yellow', 'green', 'teal', 'blue', 'lavender', 'orchid', 'tan', 'gray'];

// A napping cat face, 100x100.
export const CAT_SVG = `
  <path d="M20 46 L25 13 L47 31 Z" fill="#FFF8EE" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M80 46 L75 13 L53 31 Z" fill="#FFF8EE" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M27 36 L29 22 L39 31 Z" fill="#F7A1B0"/>
  <path d="M73 36 L71 22 L61 31 Z" fill="#F7A1B0"/>
  <ellipse cx="50" cy="58" rx="36" ry="29" fill="#FFF8EE" stroke="${INK}" stroke-width="5"/>
  <path d="M33 56 q6 6 12 0 M55 56 q6 6 12 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
  <circle cx="30" cy="67" r="5" fill="#F7A1B0" opacity="0.6"/>
  <circle cx="70" cy="67" r="5" fill="#F7A1B0" opacity="0.6"/>
  <path d="M46 63 h8 l-4 4 Z" fill="#E9798C" stroke="#E9798C" stroke-width="2" stroke-linejoin="round"/>
  <path d="M50 67 q-3 5 -8 3 M50 67 q3 5 8 3" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;

/** Put the cat symbol and the rug patterns into the page's sprite sheet. */
export function installSprites(defs) {
  let html = `<symbol id="cat" viewBox="0 0 100 100">${CAT_SVG}</symbol>`;
  const p = 'stroke="rgba(74,52,40,0.45)" stroke-width="3" fill="none"';
  const d = 'fill="rgba(74,52,40,0.4)"';
  const patterns = [
    `<circle cx="10" cy="10" r="3.5" ${d}/>`,
    `<path d="M0 20 L20 0" ${p}/>`,
    `<path d="M0 10 H20" ${p}/>`,
    `<path d="M10 0 V20" ${p}/>`,
    `<path d="M0 0 L20 20 M20 0 L0 20" ${p}/>`,
    `<circle cx="10" cy="10" r="5" ${p}/>`,
    `<path d="M0 14 L5 6 L10 14 L15 6 L20 14" ${p}/>`,
    `<rect x="0" y="0" width="10" height="10" ${d}/>`,
    `<path d="M10 4 L16 15 H4 Z" ${d}/>`,
    `<path d="M6 10 H14 M10 6 V14" ${p}/>`,
  ];
  patterns.forEach((body, i) => {
    html += `<pattern id="pat-${i}" width="20" height="20" patternUnits="userSpaceOnUse">${body}</pattern>`;
  });
  defs.innerHTML = html;
}

/** A small standalone SVG of the cat (for the logo and popups). */
export function catImage(size = 96, extra = '') {
  return `<svg xmlns="${SVG}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${CAT_SVG}${extra}</svg>`;
}

export const SLEEP_Z = `<text x="80" y="20" font-size="22" font-weight="800" fill="${INK}" font-family="ui-rounded, system-ui, sans-serif">z</text><text x="90" y="8" font-size="14" font-weight="800" fill="${INK}" font-family="ui-rounded, system-ui, sans-serif">z</text>`;
