// Draws a photo inside a frame with plain HTML and CSS, so clients see what they will get
// (frame colour and width, mount, canvas wrap) and the team sees the same thing on the order.
import { sizeInches } from './logic.js';

const SOLID = { black: '#1a1a1a', white: '#f3f1ec', walnut: '#5b3a24', brown: '#5b3a24', oak: '#b8874f', natural: '#c9a274', grey: '#6d6d6d', red: '#7c1d1d', navy: '#1d2a4a' };
/** The moulding's look: a gradient so it reads as wood or metal, not a flat line. */
const LIP = { gold: '#d4b04c', silver: '#d6d6d6', black: '#151515', white: '#f3f1ec', brown: '#6b4428', walnut: '#5b3a24', oak: '#b8874f', red: '#7c1d1d' };
/** Two-tone frames are written "outer+inner", e.g. "black+gold": the inner lip next to the photo. */
export const lip = colour => { const b = String(colour || '').toLowerCase().split('+')[1]; return b ? (LIP[b] || (/^#[0-9a-f]{3,6}$/i.test(b) ? b : '')) : ''; };
export function moulding(colour) {
  const c = String(colour || 'black').toLowerCase().split('+')[0];
  if (c === 'gold') return 'linear-gradient(135deg,#8a6a1f,#e8cf7a 35%,#a8842c 55%,#f3dd8f 75%,#8a6a1f)';
  if (c === 'silver') return 'linear-gradient(135deg,#7d7d7d,#eeeeee 35%,#9c9c9c 55%,#f6f6f6 75%,#7d7d7d)';
  if (c === 'walnut' || c === 'brown' || c === 'oak' || c === 'natural') { const b = SOLID[c]; return `repeating-linear-gradient(90deg,rgba(0,0,0,.06) 0 2px,transparent 2px 7px),linear-gradient(135deg,${b},${b})`; }
  const b = /^#[0-9a-f]{3,6}$/i.test(c) ? c : SOLID[c] || SOLID.black;
  return `linear-gradient(135deg,${b},${b})`;
}
export const swatch = colour => `<i class="fksw" style="background:${moulding(colour)}${lip(colour) ? `;box-shadow:inset 0 0 0 3px ${String(colour).split('+')[0] === 'white' ? '#f3f1ec' : 'transparent'},inset 0 0 0 5px ${lip(colour)},0 0 0 1px rgba(0,0,0,.2)` : ''}"></i>`;

/** Size label → print size in inches for the chosen orientation. */
export function printSize(label, orient) {
  const s = sizeInches(label) || { w: 8, h: 10 };
  return orient === 'land' ? { w: s.h, h: s.w } : s;
}

/**
 * HTML for a framed photo.
 * f: { style, colour }, size: { w, h } inches, src: image URL (or '' for an empty frame),
 * crop: { x, y, z } (0..100 % focus point, zoom ≥ 1), width: outer width in px.
 */
export function framed(f, size, src, crop = { x: 50, y: 50, z: 1 }, width = 320, extra = '') {
  const style = f.style || 'frame', short = Math.min(size.w, size.h);
  // moulding ≈ 0.6 inch and mount ≈ 1.6 inches each side (a little bolder on small prints so it reads); per = px per inch
  const per = width / (size.w + (style === 'canvas' || style === 'mount' ? 0 : style === 'mat' ? 4.4 : style === 'float' ? 1.8 : 1.2));
  const rail = style === 'canvas' || style === 'mount' ? 0 : Math.max(5, Math.round(per * (short < 8 ? 0.8 : 0.6)));
  const mat = style === 'mat' ? Math.round(per * 1.6) : style === 'float' ? Math.round(per * 0.3) : 0;
  const z = Math.max(1, +crop.z || 1), x = Math.max(0, Math.min(100, +crop.x)), y = Math.max(0, Math.min(100, +crop.y));
  const img = src ? `<img src="${src}" alt="" draggable="false" style="object-position:${x}% ${y}%;transform-origin:${x}% ${y}%;transform:scale(${z})">` : '<span class="fkempty">Your photo here</span>';
  return `<div class="fk fk-${style}" style="--rail:${rail}px;--mat:${mat}px;--mould:${moulding(f.colour)};--lip:${lip(f.colour) || 'transparent'};width:${Math.round(width)}px">
    <div class="fkm"><div class="fkp" style="aspect-ratio:${size.w}/${size.h}">${img}${extra}</div></div></div>`;
}
