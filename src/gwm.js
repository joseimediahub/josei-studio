// Watermark drawn over photos while clients view them (downloads stay clean).
// Used by the client gallery and by the watermark editor's live preview, so both look the same.
// Options: { text, img (data URL of a logo), type 'text'|'image', scale 5–60 (% of photo width), op 10–100 (% opacity), pos }
export const WM_POS = ['tl', 'tc', 'tr', 'ml', 'c', 'mr', 'll', 'bc', 'lr']; // 3 × 3 grid, plus 'tile'
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function wmHTML(o = {}) {
  const img = o.type === 'image' && /^data:image\/(png|jpeg|webp);base64,/.test(o.img || '') ? o.img : '';
  const text = String(o.text || '').slice(0, 60);
  if (!img && !text) return '';
  const pos = o.pos === 'tile' || WM_POS.includes(o.pos) ? o.pos : 'lr';
  const sc = Math.min(60, Math.max(5, +o.scale || 15)), op = Math.min(100, Math.max(10, +o.op || 55)) / 100;
  const one = img ? `<img src="${img}" alt="">` : `<b>${esc(text)}</b>`;
  const style = `--wms:${sc};--wmo:${op}`;
  return pos === 'tile'
    ? `<span class="cgwm wmx p-tile" style="${style}" aria-hidden="true">${Array(12).fill(`<i>${one}</i>`).join('')}</span>`
    : `<span class="cgwm wmx p-${pos}" style="${style}" aria-hidden="true">${one}</span>`;
}
