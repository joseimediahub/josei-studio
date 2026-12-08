// Shareable review images ("Share your review"): the client's words and stars on their own
// gallery photo, in a dozen designs, as 1080×1080 pictures for Instagram, Facebook and WhatsApp Status.
const S = 1080;
const FONTS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Great+Vibes&family=Montserrat:wght@400;600&family=Bebas+Neue&display=swap';
const SERIF = "'Playfair Display', Georgia, serif", CORM = "'Cormorant Garamond', Georgia, serif", SCRIPT = "'Great Vibes', cursive", SANS = 'Montserrat, Poppins, sans-serif', BOLD = "'Bebas Neue', Impact, sans-serif";

export const RV_TEMPLATES = [
  ['noir', 'Noir & gold'], ['circle', 'Plum circle'], ['full', 'Full photo'], ['phone', 'Phone card'],
  ['polaroid', 'Polaroid'], ['arch', 'Arch'], ['band', 'Photo band'], ['kind', 'Kind words'],
  ['praise', 'Praise'], ['frame', 'Framed note'], ['quote', 'Big quote'], ['kente', 'Kente'],
];

let fontsReady = null;
function loadFonts() {
  if (!fontsReady) {
    if (!document.getElementById('rvtfonts')) { const l = document.createElement('link'); l.id = 'rvtfonts'; l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l); }
    fontsReady = Promise.all([`400 40px ${SERIF}`, `italic 400 40px ${SERIF}`, `500 40px ${CORM}`, `italic 500 40px ${CORM}`, `40px ${SCRIPT}`, `400 40px ${SANS}`, `600 40px ${SANS}`, `40px ${BOLD}`]
      .map(f => document.fonts.load(f).catch(() => {}))).then(() => document.fonts.ready);
  }
  return fontsReady;
}

/** Fetch a photo (Drive id or URL) as an ImageBitmap, or null. */
export async function loadPhoto(src) {
  if (!src) return null;
  const url = /^https?:/.test(src) ? src : `https://lh3.googleusercontent.com/d/${src}=w1600`;
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url); if (r.ok) return await createImageBitmap(await r.blob()); } catch { /* retry */ }
    await new Promise(res => setTimeout(res, 1200 * (i + 1)));
  }
  return null;
}

/* ---------- drawing helpers ---------- */
function cover(x, img, l, t, w, h, fx = 0.5, fy = 0.4) {
  if (!img) { const g = x.createLinearGradient(l, t, l + w, t + h); g.addColorStop(0, '#6d2a7a'); g.addColorStop(1, '#c9a227'); x.fillStyle = g; x.fillRect(l, t, w, h); return; }
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  x.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, l, t, w, h);
}
function clip(x, path, fn) { x.save(); x.beginPath(); path(); x.clip(); fn(); x.restore(); }
function rr(x, l, t, w, h, r) { x.roundRect ? x.roundRect(l, t, w, h, r) : x.rect(l, t, w, h); }
function lines(x, text, w) {
  const out = []; let cur = '';
  for (const word of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + word : word; if (x.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; }
  if (cur) out.push(cur); return out;
}
/** Write wrapped text, shrinking the font until it fits maxH. Returns the height used. */
function para(x, text, { l, t, w, maxH, size, min = 26, font, color, align = 'left', lh = 1.35, italic = false, weight = 0 }) {
  let s = size, ls;
  for (; s >= min; s -= 2) { x.font = `${italic ? 'italic ' : ''}${weight ? weight + ' ' : ''}${s}px ${font}`; ls = lines(x, text, w); if (ls.length * s * lh <= maxH) break; }
  if (ls.length * s * lh > maxH) { const n = Math.max(1, Math.floor(maxH / (s * lh))); ls = ls.slice(0, n); ls[n - 1] = ls[n - 1].replace(/\s*\S*$/, '') + '…'; }
  x.fillStyle = color; x.textAlign = align; x.textBaseline = 'top';
  const ax = align === 'center' ? l + w / 2 : align === 'right' ? l + w : l;
  ls.forEach((ln, i) => x.fillText(ln, ax, t + i * s * lh));
  return ls.length * s * lh;
}
function txt(x, s, l, t, font, color, align = 'left') { x.font = font; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'top'; x.fillText(s, l, t); }
function stars(x, n, cx, t, size, color, align = 'center') {
  const gap = size * 1.25, total = gap * 4 + size, start = align === 'center' ? cx - total / 2 : align === 'right' ? cx - total : cx;
  for (let i = 0; i < 5; i++) {
    const ox = start + i * gap + size / 2, oy = t + size / 2;
    x.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? size * 0.22 : size / 2, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(ox + r * Math.cos(a), oy + r * Math.sin(a)); }
    x.closePath(); x.fillStyle = i < Math.round(n) ? color : color + '40'; x.fill();
  }
}
/** The client's name, wrapped inside its column (long family names are common). */
function nm(x, text, X, t, size, color, align, w) {
  const l = align === 'center' ? X - w / 2 : align === 'right' ? X - w : X;
  return para(x, text, { l, t, w, maxH: size * 2.7, size, min: 18, font: `600 ${SANS}`.replace('600 ', ''), weight: 600, color, align, lh: 1.25 });
}
const q = r => `“${String(r.text || 'Thank you for the beautiful photos!').trim()}”`;
const who = r => String(r.name || 'A happy client').trim();
const foot = (x, r, color, align = 'center', l = S / 2, t = S - 70) => txt(x, (r.biz || 'jOsei Media Hub').toUpperCase(), l, t, `600 20px ${SANS}`, color, align);

/* ---------- the designs ---------- */
const D = {
  noir(x, img, r) {
    x.fillStyle = '#0d0b08'; x.fillRect(0, 0, S, S);
    x.strokeStyle = '#c9a227'; x.lineWidth = 3; x.strokeRect(36, 36, S - 72, S - 72);
    cover(x, img, 76, 76, 500, S - 152); x.strokeRect(76, 76, 500, S - 152);
    txt(x, 'CLIENT LOVE', 820, 150, `600 22px ${SANS}`, '#c9a227', 'center');
    const h = para(x, q(r), { l: 625, t: 230, w: 390, maxH: 460, size: 46, font: CORM, color: '#f4ead2', align: 'center', italic: true });
    stars(x, r.rating, 820, 260 + h, 40, '#d8b45a');
    nm(x, who(r), 820, 330 + h, 30, '#f4ead2', 'center', 380);
    foot(x, r, '#a3916a', 'center', 820, S - 120);
  },
  circle(x, img, r) {
    x.fillStyle = '#2a0b34'; x.fillRect(0, 0, S, S);
    x.fillStyle = '#3c1449'; x.beginPath(); x.arc(840, 380, 330, 0, 7); x.fill();
    clip(x, () => x.arc(840, 380, 290, 0, 7), () => cover(x, img, 550, 90, 580, 580));
    txt(x, 'Testimonial', 80, 110, `400 76px ${SERIF}`, '#f6eef8');
    x.fillStyle = '#f1d98a'; x.fillRect(84, 210, 90, 4);
    const h = para(x, q(r), { l: 80, t: 250, w: 440, maxH: 420, size: 40, font: SANS, color: '#e9d9ee' });
    stars(x, r.rating, 80, 290 + h, 38, '#f1d98a', 'left');
    nm(x, who(r), 80, 350 + h, 30, '#ffffff', 'left', 440);
    foot(x, r, '#c3a5c9', 'left', 80, S - 100);
  },
  full(x, img, r) {
    cover(x, img, 0, 0, S, S);
    const g = x.createLinearGradient(0, S * 0.35, 0, S); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000d'); x.fillStyle = g; x.fillRect(0, 0, S, S);
    // measure first (drawn off-screen), then draw at the bottom
    const h = para(x, q(r), { l: 110, t: -2000, w: S - 220, maxH: 300, size: 50, font: SERIF, color: '#fff', align: 'center', italic: true });
    const top = S - 260 - h;
    stars(x, r.rating, S / 2, top - 70, 44, '#f6c343');
    para(x, q(r), { l: 110, t: top, w: S - 220, maxH: 300, size: 50, font: SERIF, color: '#fff', align: 'center', italic: true });
    nm(x, '— ' + who(r), S / 2, top + h + 30, 30, '#fff', 'center', 860);
    foot(x, r, '#ffffffb0');
  },
  phone(x, img, r) {
    x.fillStyle = '#e9dfd3'; x.fillRect(0, 0, S, S);
    x.fillStyle = '#d9cbbb'; x.beginPath(); x.arc(160, 900, 260, 0, 7); x.fill();
    x.fillStyle = '#151515'; x.beginPath(); rr(x, 560, 90, 400, 820, 60); x.fill();
    clip(x, () => rr(x, 578, 108, 364, 784, 46), () => cover(x, img, 578, 108, 364, 784));
    x.fillStyle = '#151515'; x.beginPath(); rr(x, 705, 122, 110, 26, 13); x.fill();
    txt(x, 'Client', 90, 140, `400 74px ${SERIF}`, '#3b3226'); txt(x, 'Review', 90, 225, `italic 400 74px ${SERIF}`, '#3b3226');
    x.shadowColor = '#0003'; x.shadowBlur = 30; x.fillStyle = '#fff'; x.beginPath(); rr(x, 90, 380, 560, 380, 28); x.fill(); x.shadowBlur = 0;
    stars(x, r.rating, 130, 420, 36, '#e0a526', 'left');
    const h = para(x, q(r), { l: 130, t: 480, w: 480, maxH: 210, size: 34, font: SANS, color: '#3b3226' });
    nm(x, who(r), 130, 500 + h, 26, '#8c7f6c', 'left', 480);
    foot(x, r, '#8c7f6c', 'left', 90, S - 100);
  },
  polaroid(x, img, r) {
    x.fillStyle = '#f2ece3'; x.fillRect(0, 0, S, S);
    x.save(); x.translate(330, 520); x.rotate(-0.06);
    x.shadowColor = '#0004'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.fillStyle = '#fff'; x.fillRect(-250, -330, 500, 620); x.shadowBlur = 0; x.shadowOffsetY = 0;
    cover(x, img, -220, -300, 440, 480); x.restore();
    txt(x, 'REVIEW', 620, 170, `400 96px ${CORM}`, '#3a3128');
    x.fillStyle = '#b89b6c'; x.fillRect(624, 285, 120, 3);
    const h = para(x, q(r), { l: 620, t: 330, w: 380, maxH: 380, size: 40, font: CORM, color: '#4a3f33', italic: true });
    stars(x, r.rating, 620, 360 + h, 36, '#b89b6c', 'left');
    nm(x, who(r), 620, 420 + h, 26, '#4a3f33', 'left', 400);
    foot(x, r, '#9b8b74', 'left', 620, S - 110);
  },
  arch(x, img, r) {
    x.fillStyle = '#f6efe4'; x.fillRect(0, 0, S, S);
    x.fillStyle = '#ead9c0'; x.beginPath(); x.arc(980, 980, 300, 0, 7); x.fill();
    const l = 590, t = 110, w = 410, h0 = 860;
    clip(x, () => { x.moveTo(l, t + w / 2); x.arc(l + w / 2, t + w / 2, w / 2, Math.PI, 0); x.lineTo(l + w, t + h0); x.lineTo(l, t + h0); x.closePath(); }, () => cover(x, img, l, t, w, h0));
    txt(x, 'Kind', 80, 150, `400 80px ${SERIF}`, '#5b4631'); txt(x, 'feedback', 80, 240, `56px ${SCRIPT}`, '#a0784f');
    const h = para(x, q(r), { l: 80, t: 360, w: 450, maxH: 400, size: 40, font: CORM, color: '#4a3a2a', italic: true });
    stars(x, r.rating, 80, 390 + h, 36, '#a0784f', 'left');
    nm(x, who(r), 80, 450 + h, 26, '#5b4631', 'left', 460);
    foot(x, r, '#a08d74', 'left', 80, S - 100);
  },
  band(x, img, r) {
    x.fillStyle = '#f7f2ea'; x.fillRect(0, 0, S, S);
    cover(x, img, 0, 0, S, 560);
    stars(x, r.rating, S / 2, 610, 40, '#c9a227');
    const h = para(x, q(r), { l: 130, t: 680, w: S - 260, maxH: 220, size: 40, font: CORM, color: '#3b3226', align: 'center', italic: true });
    nm(x, who(r), S / 2, 700 + h, 26, '#7a6a55', 'center', 820);
    foot(x, r, '#a39580', 'center', S / 2, S - 60);
  },
  kind(x, img, r) {
    x.fillStyle = '#f6e6e4'; x.fillRect(0, 0, S, S);
    cover(x, img, 560, 0, 520, S);
    txt(x, 'Kind Words', 70, 150, `92px ${SCRIPT}`, '#8c3f4a');
    const h = para(x, q(r), { l: 80, t: 320, w: 420, maxH: 400, size: 40, font: CORM, color: '#4a2c2f', italic: true });
    stars(x, r.rating, 80, 350 + h, 36, '#b0646f', 'left');
    nm(x, who(r), 80, 410 + h, 26, '#4a2c2f', 'left', 440);
    foot(x, r, '#9b7a7c', 'left', 80, S - 100);
  },
  praise(x, img, r) {
    x.fillStyle = '#26272b'; x.fillRect(0, 0, S, S);
    cover(x, img, 600, 80, 400, S - 160);
    txt(x, 'Praise.', 80, 120, `400 104px ${SERIF}`, '#f3f1ec');
    const h = para(x, q(r), { l: 80, t: 300, w: 460, maxH: 420, size: 38, font: SANS, color: '#cfcbc3' });
    stars(x, r.rating, 80, 340 + h, 36, '#f3f1ec', 'left');
    nm(x, who(r), 80, 400 + h, 26, '#f3f1ec', 'left', 480);
    foot(x, r, '#8d8a84', 'left', 80, S - 110);
  },
  frame(x, img, r) {
    cover(x, img, 0, 0, S, S); x.fillStyle = '#0003'; x.fillRect(0, 0, S, S);
    x.fillStyle = '#f7f1e6'; x.fillRect(200, 200, 680, 680); x.strokeStyle = '#c9b48a'; x.lineWidth = 2; x.strokeRect(222, 222, 636, 636);
    txt(x, 'With gratitude', S / 2, 270, `64px ${SCRIPT}`, '#6d5a3d', 'center');
    const h = para(x, q(r), { l: 270, t: 380, w: 540, maxH: 300, size: 38, font: CORM, color: '#3b3226', align: 'center', italic: true });
    stars(x, r.rating, S / 2, 410 + h, 34, '#b89b6c');
    nm(x, who(r), S / 2, 465 + h, 24, '#6d5a3d', 'center', 540);
    foot(x, r, '#9b8b74', 'center', S / 2, 820);
  },
  quote(x, img, r) {
    x.fillStyle = '#fbfaf7'; x.fillRect(0, 0, S, S);
    clip(x, () => rr(x, 80, 80, 360, 460, 24), () => cover(x, img, 80, 80, 360, 460));
    txt(x, '“', 520, 20, `400 300px ${SERIF}`, '#c9a227');
    stars(x, r.rating, 520, 300, 40, '#c9a227', 'left');
    const h = para(x, q(r).replace(/^“|”$/g, ''), { l: 80, t: 600, w: S - 160, maxH: 300, size: 46, font: SERIF, color: '#1d1a22' });
    nm(x, '— ' + who(r), 80, 620 + h, 28, '#6d6577', 'left', 900);
    foot(x, r, '#a7a0b0', 'right', S - 80, S - 80);
  },
  kente(x, img, r) {
    x.fillStyle = '#fff6e3'; x.fillRect(0, 0, S, S);
    const cols = ['#b3261e', '#f2b705', '#1e7b3a', '#1a1a1a'];
    for (let i = 0; i < 27; i++) { x.fillStyle = cols[i % 4]; x.fillRect(i * 40, 0, 40, 34); x.fillRect(i * 40, S - 34, 40, 34); }
    clip(x, () => rr(x, 80, 100, S - 160, 470, 18), () => cover(x, img, 80, 100, S - 160, 470));
    txt(x, 'MEDAASE!', S / 2, 600, `64px ${BOLD}`, '#7a1f12', 'center');
    const h = para(x, q(r), { l: 120, t: 680, w: S - 240, maxH: 190, size: 36, font: SANS, color: '#3a1a0e', align: 'center' });
    stars(x, r.rating, S / 2, 700 + h, 32, '#e0a526');
    nm(x, who(r), S / 2, 750 + h, 24, '#7a1f12', 'center', 840);
  },
};

/** Draw one design onto a new 1080×1080 canvas. */
export async function drawReview(id, img, r) {
  await loadFonts();
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  (D[id] || D.full)(x, img, { ...r, rating: Math.max(1, Math.min(5, +r.rating || 5)) });
  return c;
}
