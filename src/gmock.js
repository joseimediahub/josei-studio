// Small "what the client will see" previews of a gallery look, like the theme pickers in Pixieset and OurPixo:
// a cover in the chosen style, the title in the chosen lettering, then a few photos in the chosen grid.
import { FONT_FACE, FONT_CAPS, FONT_CSS } from './gthemes.js';

// Page colours for each colour code: [background, text, accent]. Same values as .cg.t-* in styles.css.
export const TCOL = {
  light: ['#ffffff', '#1d1a22', '#1d1a22'], dark: ['#121014', '#f3eff6', '#f3eff6'], cream: ['#f7f1e6', '#3b3226', '#3b3226'], rose: ['#fbf0ef', '#4a2c2f', '#8c3f4a'],
  olive: ['#f1f2ea', '#2f3424', '#556040'], sea: ['#eef4f6', '#1f3540', '#2f6478'], gold: ['#0f0d0a', '#efe3c2', '#d8b45a'], plum: ['#2a0730', '#f6eef8', '#f1d98a'],
  kente: ['#fff6e3', '#3a1a0e', '#b3261e'], blush: ['#fbf3f1', '#4d2e33', '#b0646f'], sage: ['#eef2ea', '#2c3a28', '#5c7752'], night: ['#0f1a2e', '#e6ecf5', '#7fb0ff'],
  mono: ['#000000', '#ffffff', '#ffffff'], film: ['#efe6d6', '#3f3324', '#7a5a35'], warm: ['#fbf8f7', '#1e1e1e', '#1e1e1e'], ivory: ['#fffefa', '#1e1e1e', '#b89b72'], charcoal: ['#1e1e1e', '#f2f2f2', '#f2f2f2'],
};

// Stand-in photos when the studio has none to show yet (random, but the same every time).
const RATIOS = [1.5, 0.67, 1.5, 0.8, 1.33, 0.67, 1.5, 0.75];
export const randomPhotos = (n = 8, seed = 'josei') => Array.from({ length: n }, (_, i) => {
  const r = RATIOS[i % RATIOS.length], w = 480, h = Math.round(w / r);
  return { src: `https://picsum.photos/seed/${seed}${i + 1}/${w}/${h}`, r };
});

let fontsLoaded = false;
export function loadThemeFonts() {
  if (fontsLoaded || document.getElementById('gthfonts')) return; fontsLoaded = true;
  const l = document.createElement('link'); l.id = 'gthfonts'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=' + Object.values(FONT_CSS).filter(Boolean).join('&family=') + '&display=swap';
  document.head.appendChild(l);
}

const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * A preview of a whole look.
 * look: { cstyle, font, theme, grid }; photos: [{ src, r }] (the first is the cover); title: shown on the cover.
 */
export function themeMock(look, photos, title = 'Your gallery', date = '12 December 2026') {
  const cs = look.cstyle || 'center', f = look.font || 'sans', grid = look.grid || 'justified';
  const [bg, fg, ac] = TCOL[look.theme] || TCOL.light;
  const cover = photos[0], rest = photos.slice(1, 8);
  const caps = FONT_CAPS.includes(f) ? ' caps' : '';
  const tw = f === 'airy' ? 300 : ['syne', 'raleway'].includes(f) ? 700 : f === 'futura' ? 500 : 400;
  const sub = f === 'futura' ? "'Roboto Slab',serif" : 'inherit';
  const pics = rest.map(p => `<i style="--r:${p.r}"><img loading="lazy" alt="" src="${e(p.src)}"></i>`).join('');
  return `<div class="gmk c-${e(cs)} g-${e(grid)}" style="--bg:${bg};--fg:${fg};--ac:${ac};--tf:${FONT_FACE[f] || 'inherit'};--tw:${tw};--sf:${sub}">
    <div class="gmkc">${cs === 'minimal' || !cover ? '' : `<div class="gmkp" style="background-image:url('${e(cover.src)}')"></div>`}
      <div class="gmkt"><b class="${caps.trim()}">${e(title)}</b><small>${e(date)}</small><em>View gallery</em></div></div>
    <div class="gmkb"><span></span><span></span><span></span></div>
    <div class="gmkg">${pics}</div></div>`;
}
