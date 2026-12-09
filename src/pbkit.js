// Drawing photobook pages and covers, shared by the client's designer (#photobook) and the team's order view.
import { esc } from './ui.js';
import { PB_LAYOUTS, pageRects, pbSpace } from './logic.js';

/** The book's spacing for pageRects: centimetres when set ({ sp }), else the older named spacing. */
export const bookGap = (B, album) => (B && B.sp ? { ...pbSpace(B.sp), w: album.w, h: album.h } : B && B.gap);

/** Background for a cover material: the colour with a leather / suede / linen grain. */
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
};
const texLayer = (t, a) => {
  const d = `rgba(0,0,0,${(a * 0.16).toFixed(3)})`, l = `rgba(255,255,255,${(a * 0.22).toFixed(3)})`;
  if (t === 'paper') return `radial-gradient(circle at 20% 30%,${l},transparent 40%),radial-gradient(circle at 80% 70%,${d},transparent 45%)`;
  if (t === 'linen') return `repeating-linear-gradient(0deg,${d} 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,${l} 0 1px,transparent 1px 3px)`;
  if (t === 'canvas') return `repeating-linear-gradient(45deg,${d} 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,${d} 0 1px,transparent 1px 4px)`;
  if (t === 'grain') return `repeating-radial-gradient(circle at 30% 40%,${d} 0 1px,transparent 1px 3px)`;
  if (t === 'marble') return `linear-gradient(115deg,transparent 30%,${d} 34%,transparent 38%,transparent 62%,${d} 64%,transparent 67%),radial-gradient(ellipse at 70% 20%,${l},transparent 60%)`;
  if (t === 'kente') return `repeating-linear-gradient(90deg,${d} 0 6px,transparent 6px 14px,${l} 14px 16px,transparent 16px 30px)`;
  return '';
};
/** The CSS background of a page: { c: colour, tx: texture, ts: strength 0–100 }. A photo background is drawn as its own layer. */
export function pageBg(bg) {
  if (!bg) return '';
  const c = /^#[0-9a-f]{3,8}$/i.test(bg.c || '') ? bg.c : '#ffffff', t = PB_TEX[bg.tx] ? texLayer(bg.tx, Math.max(0, Math.min(100, bg.ts ?? 30)) / 100) : '';
  return `background:${t ? t + ',' : ''}${c}`;
}
export const PB_FONTS = { Poppins: 'Poppins, sans-serif', 'Playfair Display': '"Playfair Display", serif', Lora: 'Lora, serif', 'Great Vibes': '"Great Vibes", cursive', Montserrat: 'Montserrat, sans-serif' };
const safeCol = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#222222');

const img = (src, s) => `<img src="${esc(src)}" alt="" draggable="false" style="object-position:${s.x}% ${s.y}%;transform-origin:${s.x}% ${s.y}%;transform:scale(${s.z || 1})">`;

/**
 * One page. page: { l, s: [slot], t }, album: { w, h } (cm), src(k) → image URL for a photo key.
 * opts: { pg: page index, edit: true to show empty boxes and the words box as editable, sel: selected slot index,
 *   gap: the book's spacing (classic / thin / none), nums: Map photo key → number shown on the photo (for feedback) }.
 */
export function pageHTML(page, album, src, opts = {}) {
  const gap = page.sp ? { ...page.sp, w: album.w, h: album.h } : opts.gap;
  const L = PB_LAYOUTS[page.l] || PB_LAYOUTS.one, R = pageRects(page.l, gap), bg = page.bg || {};
  const slots = R.map((r, j) => {
    const s = page.s[j], u = s && src(s.k), no = s && opts.nums && opts.nums.get(s.k);
    return `<div class="pbs${s ? '' : ' em'}${opts.sel === j ? ' on' : ''}" data-pg="${opts.pg}" data-j="${j}"${opts.edit && s ? ' draggable="true"' : ''} style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%">${u ? img(u, s) : opts.edit ? '<span>+</span>' : ''}${no ? `<em class="pbno">${no}</em>` : ''}</div>`;
  }).join('');
  const words = L.text ? `<div class="pbt"${opts.edit ? ` contenteditable="true" data-pg="${opts.pg}" data-ph="Type a line for this page"` : ''}>${esc(page.t || '')}</div>` : '';
  const bgPhoto = bg.k && src(bg.k) ? `<div class="pbbgp" style="background-image:url('${esc(src(bg.k))}');filter:blur(${Math.max(0, Math.min(40, +bg.bl || 0)) / 10}cqw)"></div><div class="pbbgf" style="opacity:${Math.max(0, Math.min(100, bg.fd ?? 40)) / 100}"></div>` : '';
  const band = page.band ? `<div class="pbband" style="background:${safeCol(page.band)}"></div>` : '';
  const w = page.w && page.w.t ? page.w : null;
  const free = w ? `<div class="pbw${opts.edit ? ' ed' : ''}" data-pg="${opts.pg}" style="top:${Math.max(0, Math.min(95, +w.y || 80))}%;text-align:${['left', 'right'].includes(w.a) ? w.a : 'center'};font-family:${PB_FONTS[w.f] || PB_FONTS.Poppins};font-size:${((+w.z || 28) * 0.03528 / album.w * 100).toFixed(2)}cqw;color:${safeCol(w.c)}">${esc(w.t)}</div>` : '';
  return `<div class="pbp${page.band ? ' hasband' : ''}" style="aspect-ratio:${album.w}/${album.h};${pageBg(page.bg)}">${bgPhoto}${band}${slots}${words}${free}${opts.num ? `<i class="pbn">${opts.num}</i>` : ''}</div>`;
}

/** The front cover: a photo cover (photo with the title on a band) or a material cover with the title pressed in gold. */
export function coverHTML(P, album, cover, src, opts = {}) {
  const t = `<div class="pbct"><b>${esc(P.title || '')}</b>${P.sub ? `<small>${esc(P.sub)}</small>` : ''}</div>`;
  if (!cover || cover.type === 'photo') {
    const s = P.cs, u = s && src(s.k);
    return `<div class="pbp pbcov ph" style="aspect-ratio:${album.w}/${album.h}"><div class="pbs${s ? '' : ' em'}${opts.sel ? ' on' : ''}" data-pg="c" data-j="0"${opts.edit && s ? ' draggable="true"' : ''} style="left:0;top:0;width:100%;height:100%">${u ? img(u, s) : opts.edit ? '<span>+ Cover photo</span>' : ''}</div>${P.title || P.sub ? t : ''}</div>`;
  }
  return `<div class="pbp pbcov mat" style="aspect-ratio:${album.w}/${album.h};background:${coverFace(cover)}">${t}</div>`;
}
