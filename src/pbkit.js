// Drawing photobook pages and covers, shared by the client's designer (#photobook) and the team's order view.
import { esc } from './ui.js';
import { PB_FX, layoutOf, pageRects, pbSpace } from './logic.js';
import { coverPages } from './pbcover.js';

/** The book's spacing for pageRects: centimetres when set ({ sp }), else the older named spacing. */
/** The named spacings in centimetres, so photos always stretch to fill the page up to the edge space. */
export const GAP_CM = { classic: { e: 1.2, g: 0.4 }, thin: { e: 0.5, g: 0.25 }, none: { e: 0, g: 0 } };
export const bookGap = (B, album) => ({ ...pbSpace(B && B.sp ? B.sp : GAP_CM[B && B.gap] || GAP_CM.classic), w: album.w, h: album.h });

/** Background for a cover material: the colour with a leather / suede / linen grain. */
/** What each kind of cover is, in a line a client understands. */
export const COVER_INFO = {
  photo: 'One of your own photos printed right on the cover, with your title on it. It can wrap round the spine to the back.',
  leather: 'Warm, classic leather with a fine grain that wears in beautifully. Your title goes on the front.',
  suede: 'Soft, velvety suede with a quiet, premium feel. Your title goes on the front.',
  lux: 'Our richest finish: a textured cover with a soft sheen. Your title goes on the front.',
  linen: 'Woven linen fabric, natural and soft to the touch. Your title goes on the front.',
};
export function coverFace(c) {
  const col = (c && c.colour) || '#5a3a24', t = c && c.type;
  if (t === 'leather') return `radial-gradient(circle at 30% 20%,rgba(255,255,255,.14),transparent 60%),repeating-linear-gradient(37deg,rgba(0,0,0,.07) 0 1px,transparent 1px 3px),repeating-linear-gradient(-53deg,rgba(255,255,255,.05) 0 1px,transparent 1px 4px),${col}`;
  if (t === 'suede') return `radial-gradient(ellipse at 50% 0,rgba(255,255,255,.12),transparent 70%),repeating-linear-gradient(115deg,rgba(255,255,255,.04) 0 2px,rgba(0,0,0,.05) 2px 4px),${col}`;
  if (t === 'linen') return `repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px),${col}`;
  if (t === 'lux') return `linear-gradient(135deg,rgba(255,255,255,.18),transparent 40%,rgba(0,0,0,.18)),repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 1px,transparent 1px 4px),${col}`;
  return `linear-gradient(135deg,#e9e3da,#cfc6b8)`;
}

/** Page textures (drawn with CSS, nothing to download): name → pattern laid over the page colour. */
export const PB_TEX = {
  paper: 'Paper', linen: 'Linen', canvas: 'Canvas', grain: 'Grain', marble: 'Marble', kente: 'Kente lines',
  dots: 'Dots', bigdots: 'Big dots', grid: 'Grid', checks: 'Checks', stripes: 'Stripes', pinstripe: 'Pin stripes', diagonal: 'Diagonal', waves: 'Waves', plaid: 'Plaid', diamond: 'Diamonds', herring: 'Herringbone', confetti: 'Confetti',
};
const texLayer = (t, a) => {
  const d = `rgba(0,0,0,${(a * 0.16).toFixed(3)})`, l = `rgba(255,255,255,${(a * 0.22).toFixed(3)})`;
  if (t === 'paper') return `radial-gradient(circle at 20% 30%,${l},transparent 40%),radial-gradient(circle at 80% 70%,${d},transparent 45%)`;
  if (t === 'linen') return `repeating-linear-gradient(0deg,${d} 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,${l} 0 1px,transparent 1px 3px)`;
  if (t === 'canvas') return `repeating-linear-gradient(45deg,${d} 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,${d} 0 1px,transparent 1px 4px)`;
  if (t === 'grain') return `repeating-radial-gradient(circle at 30% 40%,${d} 0 1px,transparent 1px 3px)`;
  if (t === 'marble') return `linear-gradient(115deg,transparent 30%,${d} 34%,transparent 38%,transparent 62%,${d} 64%,transparent 67%),radial-gradient(ellipse at 70% 20%,${l},transparent 60%)`;
  if (t === 'dots') return `radial-gradient(${d} 1.2px,transparent 1.6px) 0 0/10px 10px`;
  if (t === 'bigdots') return `radial-gradient(${d} 3px,transparent 3.5px) 0 0/22px 22px`;
  if (t === 'grid') return `linear-gradient(${d} 1px,transparent 1px) 0 0/14px 14px,linear-gradient(90deg,${d} 1px,transparent 1px) 0 0/14px 14px`;
  if (t === 'checks') return `conic-gradient(${d} 25%,transparent 0 50%,${d} 0 75%,transparent 0) 0 0/20px 20px`;
  if (t === 'stripes') return `repeating-linear-gradient(90deg,${d} 0 8px,transparent 8px 16px)`;
  if (t === 'pinstripe') return `repeating-linear-gradient(90deg,${d} 0 1px,transparent 1px 9px)`;
  if (t === 'diagonal') return `repeating-linear-gradient(45deg,${d} 0 2px,transparent 2px 10px)`;
  if (t === 'waves') return `radial-gradient(circle at 50% 0,transparent 6px,${d} 6.5px 7.5px,transparent 8px) 0 0/16px 10px`;
  if (t === 'plaid') return `repeating-linear-gradient(0deg,${d} 0 4px,transparent 4px 12px,${l} 12px 13px,transparent 13px 24px),repeating-linear-gradient(90deg,${d} 0 4px,transparent 4px 12px,${l} 12px 13px,transparent 13px 24px)`;
  if (t === 'diamond') return `linear-gradient(45deg,${d} 25%,transparent 25% 75%,${d} 75%) 0 0/16px 16px,linear-gradient(45deg,${d} 25%,transparent 25% 75%,${d} 75%) 8px 8px/16px 16px`;
  if (t === 'herring') return `repeating-linear-gradient(45deg,${d} 0 2px,transparent 2px 8px) 0 0/16px 16px,repeating-linear-gradient(-45deg,${l} 0 2px,transparent 2px 8px) 8px 0/16px 16px`;
  if (t === 'confetti') return `radial-gradient(circle at 20% 30%,${d} 1.5px,transparent 2px) 0 0/26px 26px,radial-gradient(circle at 70% 60%,${l} 2px,transparent 2.5px) 0 0/34px 34px,radial-gradient(circle at 40% 80%,${d} 1px,transparent 1.5px) 0 0/18px 18px`;
  if (t === 'kente') return `repeating-linear-gradient(90deg,${d} 0 6px,transparent 6px 14px,${l} 14px 16px,transparent 16px 30px)`;
  return '';
};
/** The CSS background of a page: { c: colour, tx: texture, ts: strength 0–100 }. A photo background is drawn as its own layer. */
export function pageBg(bg) {
  if (!bg) return '';
  const c = /^#[0-9a-f]{3,8}$/i.test(bg.c || '') ? bg.c : '#ffffff', t = PB_TEX[bg.tx] ? texLayer(bg.tx, Math.max(0, Math.min(100, bg.ts ?? 30)) / 100) : '';
  return `background:${t ? t + ',' : ''}${c}`;
}
export const PB_FONTS = {
  Poppins: 'Poppins, sans-serif', Montserrat: 'Montserrat, sans-serif', Raleway: 'Raleway, sans-serif', 'Bebas Neue': '"Bebas Neue", sans-serif',
  'Playfair Display': '"Playfair Display", serif', Lora: 'Lora, serif', 'Cormorant Garamond': '"Cormorant Garamond", serif', Cinzel: 'Cinzel, serif',
  'Great Vibes': '"Great Vibes", cursive', 'Dancing Script': '"Dancing Script", cursive', Allura: 'Allura, cursive',
};
/** Load every photobook font once (covers and words use them). */
export function pbFonts() {
  if (typeof document === 'undefined' || document.getElementById('pbfonts')) return;
  const l = document.createElement('link'); l.id = 'pbfonts'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Montserrat:wght@400;600;800;900&family=Lora&family=Great+Vibes&family=Raleway:wght@400;600&family=Bebas+Neue&family=Cormorant+Garamond:wght@500&family=Cinzel:wght@500&family=Dancing+Script&family=Allura&display=swap';
  document.head.appendChild(l);
}
const safeCol = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#222222');

const img = (src, s) => `<img src="${esc(src)}" alt="" draggable="false" style="object-position:${s.x}% ${s.y}%;transform-origin:${s.x}% ${s.y}%;transform:scale(${s.z || 1})">`;

/**
 * One page. page: { l, s: [slot], t }, album: { w, h } (cm), src(k) → image URL for a photo key.
 * opts: { pg: page index, edit: true to show empty boxes and the words box as editable, sel: selected slot index,
 *   gap: the book's spacing (classic / thin / none), nums: Map photo key → number shown on the photo (for feedback) }.
 */
export function pageHTML(page, album, src, opts = {}) {
  const gap = page.sp ? { ...page.sp, w: album.w, h: album.h } : opts.gap;
  const L = layoutOf(page.l, page.r), R = pageRects(page.l, gap, page.r), bg = page.bg || {};
  const fx = PB_FX[page.fx] ? page.fx : '';
  const slots = R.map((r, j) => {
    const s = page.s[j], u = s && src(s.k), no = s && opts.nums && opts.nums.get(s.k);
    const box = `left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%${r[4] ? `;transform:rotate(${r[4]}deg)` : ''}`;
    return (fx && s ? `<i class="fxb" style="${box}"></i>` : '') + `<div class="pbs${s ? '' : ' em'}${opts.sel === j ? ' on' : ''}" data-pg="${opts.pg}" data-j="${j}"${opts.edit && s ? ' draggable="true"' : ''} style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%${r[4] ? `;transform:rotate(${r[4]}deg)` : ''}">${u ? img(u, s) : opts.edit ? '<span>+</span>' : ''}${no ? `<em class="pbno">${no}</em>` : ''}</div>` + (fx && s ? `<i class="fxd" style="${box}"></i>` : '');
  }).join('');
  const words = L.text ? `<div class="pbt"${opts.edit ? ` contenteditable="true" data-pg="${opts.pg}" data-ph="Type a line for this page"` : ''}>${esc(page.t || '')}</div>` : '';
  const bgPhoto = bg.k && src(bg.k) ? `<div class="pbbgp" style="background-image:url('${esc(src(bg.k))}');filter:blur(${Math.max(0, Math.min(40, +bg.bl || 0)) / 10}cqw)"></div><div class="pbbgf" style="opacity:${Math.max(0, Math.min(100, bg.fd ?? 40)) / 100}"></div>` : '';
  const band = page.band ? `<div class="pbband" style="background:${safeCol(page.band)}"></div>` : '';
  const w = page.w && page.w.t ? page.w : null;
  const free = w ? `<div class="pbwd${opts.edit ? ' ed' : ''}" data-pg="${opts.pg}" style="top:${Math.max(0, Math.min(95, +w.y || 80))}%;text-align:${['left', 'right'].includes(w.a) ? w.a : 'center'};font-family:${PB_FONTS[w.f] || PB_FONTS.Poppins};font-size:${((+w.z || 28) * 0.03528 / album.w * 100).toFixed(2)}cqw;color:${safeCol(w.c)}">${esc(w.t)}</div>` : '';
  return `<div class="pbp${page.band ? ' hasband' : ''}${PB_FX[page.fx] ? ' fx-' + page.fx : ''}" style="aspect-ratio:${album.w}/${album.h};${pageBg(page.bg)}">${bgPhoto}${band}${slots}${words}${free}${opts.num ? `<i class="pbn">${opts.num}</i>` : ''}</div>`;
}

/** The front cover: a photo cover (photo with the title on a band) or a material cover with the title pressed in gold. */
export function coverHTML(P, album, cover, src, opts = {}) {
  const t = `<div class="pbct"><b>${esc(P.title || '')}</b>${P.sub ? `<small>${esc(P.sub)}</small>` : ''}</div>`;
  if (!cover || cover.type === 'photo') {
    if (P.cd) return coverPages(P, album, src, { edit: opts.edit, sel: opts.sel === true ? 0 : opts.sel })[1];
    const s = P.cs, u = s && src(s.k);
    return `<div class="pbp pbcov ph" style="aspect-ratio:${album.w}/${album.h}"><div class="pbs${s ? '' : ' em'}${opts.sel ? ' on' : ''}" data-pg="c" data-j="0"${opts.edit && s ? ' draggable="true"' : ''} style="left:0;top:0;width:100%;height:100%">${u ? img(u, s) : opts.edit ? '<span>+ Cover photo</span>' : ''}</div>${P.title || P.sub ? t : ''}</div>`;
  }
  return `<div class="pbp pbcov mat" style="aspect-ratio:${album.w}/${album.h};background:${coverFace(cover)}">${t}</div>`;
}

/** The whole cover, back and front, as two pages (a photo cover with a design), else just the front. */
export function coverSpread(P, album, cover, src, opts = {}) {
  return !cover || cover.type === 'photo' ? coverPages(P, album, src, opts) : [coverHTML(P, album, cover, src, opts)];
}
