// Watermark drawn over photos while clients view them, and (when the studio turns it on) into web-size downloads.
// Used by the client gallery, the watermark editors' live previews and the download stamp, so all three look the same.
// Options: { text, img (data URL of a logo), type 'text'|'image', scale 5–60 (% of photo width), op 10–100 (% opacity), pos, font, color }
export const WM_POS = ['tl', 'tc', 'tr', 'ml', 'c', 'mr', 'll', 'bc', 'lr']; // 3 × 3 grid, plus 'tile'
export const WM_FONTS = [['sans', 'Clean', '"Helvetica Neue",Arial,sans-serif'], ['serif', 'Times Roman', '"Times New Roman",Times,serif'], ['georgia', 'Georgia', 'Georgia,"Times New Roman",serif'], ['mono', 'Typewriter', '"Courier New",Courier,monospace']];
export const WM_COLORS = [['white', 'White', '#ffffff'], ['black', 'Black', '#111111']];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Clean, safe options, or null when there is nothing to draw. */
export function wmNorm(o = {}) {
  const img = o.type === 'image' && /^data:image\/(png|jpeg|webp);base64,/.test(o.img || '') ? o.img : '';
  const text = String(o.text || '').slice(0, 60);
  if (!img && !text) return null;
  return {
    img, text,
    pos: o.pos === 'tile' || WM_POS.includes(o.pos) ? o.pos : 'lr',
    scale: Math.min(60, Math.max(5, +o.scale || 15)), op: Math.min(100, Math.max(10, +o.op || 55)) / 100,
    font: WM_FONTS.find(f => f[0] === o.font) ? o.font : 'sans', color: o.color === 'black' ? 'black' : 'white',
  };
}

export function wmHTML(o = {}) {
  const n = wmNorm(o); if (!n) return '';
  const one = n.img ? `<img src="${n.img}" alt="">` : `<b>${esc(n.text)}</b>`;
  const style = `--wms:${n.scale};--wmo:${n.op};--wmf:${WM_FONTS.find(f => f[0] === n.font)[2].replace(/"/g, "'")}`;
  const cls = `cgwm wmx p-${n.pos} f-${n.font} c-${n.color}`;
  return n.pos === 'tile'
    ? `<span class="${cls}" style="${style}" aria-hidden="true">${Array(12).fill(`<i>${one}</i>`).join('')}</span>`
    : `<span class="${cls}" style="${style}" aria-hidden="true">${one}</span>`;
}

const AT = { tl: [0, 0], tc: [1, 0], tr: [2, 0], ml: [0, 1], c: [1, 1], mr: [2, 1], ll: [0, 2], bc: [1, 2], lr: [2, 2] };

/** Draw the watermark into a downloaded photo (same size, place and opacity as on screen). Returns a JPEG. */
export async function wmStamp(blob, o = {}) {
  const n = wmNorm(o); if (!n) return blob;
  const bmp = await createImageBitmap(blob);
  const W = bmp.width, H = bmp.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(bmp, 0, 0); if (bmp.close) bmp.close();
  x.globalAlpha = n.op;
  let mw, mh, draw;
  if (n.img) {
    const im = new Image(); im.src = n.img; await im.decode();
    mw = n.pos === 'tile' ? W / 3 * n.scale * 2.2 / 100 : Math.max(40, W * 0.94 * n.scale / 100); mh = mw * im.naturalHeight / im.naturalWidth;
    // the same soft shadow as on screen, so a light logo still reads on white dresses and bright skies
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = Math.max(2, mw * 0.012); x.shadowOffsetY = Math.max(1, mw * 0.004);
    draw = (px, py) => x.drawImage(im, px, py, mw, mh);
  } else {
    const fs = W * n.scale * 0.002 + 4, sans = n.font === 'sans', t = sans ? n.text.toUpperCase() : n.text;
    x.font = `${sans ? 600 : 500} ${fs}px ${WM_FONTS.find(f => f[0] === n.font)[2]}`;
    if ('letterSpacing' in x) x.letterSpacing = (sans ? 0.15 : 0.02) * fs + 'px';
    x.textBaseline = 'top'; x.fillStyle = n.color === 'black' ? '#111' : '#fff';
    x.shadowColor = n.color === 'black' ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.65)'; x.shadowBlur = fs * 0.25; x.shadowOffsetY = fs * 0.06;
    mw = x.measureText(t).width; mh = fs;
    draw = (px, py) => x.fillText(t, px, py);
  }
  if (n.pos === 'tile') {
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
      x.save(); x.translate((k + 0.5) * W / 3, (r + 0.5) * H / 4); x.rotate(-24 * Math.PI / 180); draw(-mw / 2, -mh / 2); x.restore();
    }
  } else {
    const [cx, cy] = AT[n.pos], pad = W * 0.03;
    draw([pad, (W - mw) / 2, W - pad - mw][cx], [pad, (H - mh) / 2, H - pad - mh][cy]);
  }
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Could not add the watermark'))), 'image/jpeg', 0.92));
}
