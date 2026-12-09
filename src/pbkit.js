// Drawing photobook pages and covers, shared by the client's designer (#photobook) and the team's order view.
import { esc } from './ui.js';
import { PB_LAYOUTS } from './logic.js';

/** Background for a cover material: the colour with a leather / suede / linen grain. */
export function coverFace(c) {
  const col = (c && c.colour) || '#5a3a24', t = c && c.type;
  if (t === 'leather') return `radial-gradient(circle at 30% 20%,rgba(255,255,255,.14),transparent 60%),repeating-linear-gradient(37deg,rgba(0,0,0,.07) 0 1px,transparent 1px 3px),repeating-linear-gradient(-53deg,rgba(255,255,255,.05) 0 1px,transparent 1px 4px),${col}`;
  if (t === 'suede') return `radial-gradient(ellipse at 50% 0,rgba(255,255,255,.12),transparent 70%),repeating-linear-gradient(115deg,rgba(255,255,255,.04) 0 2px,rgba(0,0,0,.05) 2px 4px),${col}`;
  if (t === 'linen') return `repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px),${col}`;
  if (t === 'lux') return `linear-gradient(135deg,rgba(255,255,255,.18),transparent 40%,rgba(0,0,0,.18)),repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 1px,transparent 1px 4px),${col}`;
  return `linear-gradient(135deg,#e9e3da,#cfc6b8)`;
}

const img = (src, s) => `<img src="${esc(src)}" alt="" draggable="false" style="object-position:${s.x}% ${s.y}%;transform-origin:${s.x}% ${s.y}%;transform:scale(${s.z || 1})">`;

/**
 * One page. page: { l, s: [slot], t }, album: { w, h } (cm), src(k) → image URL for a photo key.
 * opts: { pg: page index, edit: true to show empty boxes and the words box as editable, sel: selected slot index }.
 */
export function pageHTML(page, album, src, opts = {}) {
  const L = PB_LAYOUTS[page.l] || PB_LAYOUTS.one;
  const slots = L.s.map((r, j) => {
    const s = page.s[j], u = s && src(s.k);
    return `<div class="pbs${s ? '' : ' em'}${opts.sel === j ? ' on' : ''}" data-pg="${opts.pg}" data-j="${j}" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%">${u ? img(u, s) : opts.edit ? '<span>+</span>' : ''}</div>`;
  }).join('');
  const words = L.text ? `<div class="pbt"${opts.edit ? ` contenteditable="true" data-pg="${opts.pg}" data-ph="Type a line for this page"` : ''}>${esc(page.t || '')}</div>` : '';
  return `<div class="pbp" style="aspect-ratio:${album.w}/${album.h}">${slots}${words}${opts.num ? `<i class="pbn">${opts.num}</i>` : ''}</div>`;
}

/** The front cover: a photo cover (photo with the title on a band) or a material cover with the title pressed in gold. */
export function coverHTML(P, album, cover, src, opts = {}) {
  const t = `<div class="pbct"><b>${esc(P.title || '')}</b>${P.sub ? `<small>${esc(P.sub)}</small>` : ''}</div>`;
  if (!cover || cover.type === 'photo') {
    const s = P.cs, u = s && src(s.k);
    return `<div class="pbp pbcov ph" style="aspect-ratio:${album.w}/${album.h}"><div class="pbs${s ? '' : ' em'}${opts.sel ? ' on' : ''}" data-pg="c" data-j="0" style="left:0;top:0;width:100%;height:100%">${u ? img(u, s) : opts.edit ? '<span>+ Cover photo</span>' : ''}</div>${P.title || P.sub ? t : ''}</div>`;
  }
  return `<div class="pbp pbcov mat" style="aspect-ratio:${album.w}/${album.h};background:${coverFace(cover)}">${t}</div>`;
}
