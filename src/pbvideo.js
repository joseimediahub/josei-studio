// Sending the book without printing it: as a flip-book video (the pages turning, recorded with MediaRecorder: MP4
// where the browser can, else WebM) or as a PDF (one page per spread, at the book's real size). Both are made on the
// phone or computer from the same page drawings; nothing is uploaded.

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Pages are painted straight onto a canvas from the laid-out page (an SVG picture of HTML would lock the canvas, and
// a locked canvas cannot be recorded or saved). The page is laid out off screen at the size wanted, then each box,
// photo and letter is drawn where the browser put it, with the same fonts, crops, colours, frames and shadows.
const bitmaps = new Map();
const loadBitmap = url => {
  if (!bitmaps.has(url)) bitmaps.set(url, fetch(url, { mode: 'cors' }).then(r => r.blob()).then(b => createImageBitmap(b)).catch(() => null));
  return bitmaps.get(url);
};
const px = v => parseFloat(v) || 0;
const urlOf = bg => { const m = /url\(["']?([^"')]+)["']?\)/.exec(bg || ''); return m ? m[1] : ''; };
const shadow1 = v => { // the first shadow of a box-shadow / text-shadow list: { c, x, y, b, s }
  if (!v || v === 'none') return null;
  const m = /^(rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?(?:\s+(-?[\d.]+)px)?/i.exec(v.trim());
  return m ? { c: m[1], x: +m[2], y: +m[3], b: +(m[4] || 0), s: +(m[5] || 0) } : null;
};
const radii = (cs, w, h) => ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => { const [a, b = a] = cs[`border${k}Radius`].split(' '); const f = (v, t) => (v.endsWith('%') ? px(v) / 100 * t : px(v)); return { x: Math.min(w / 2, f(a, w)), y: Math.min(h / 2, f(b, h)) }; });
const boxPath = (g, x, y, w, h, R) => { g.beginPath(); if (R && R.some(r => r.x || r.y)) g.roundRect(x, y, w, h, R); else g.rect(x, y, w, h); };
// an image drawn like CSS: size 'cover' or 'A% B%', position 'X% Y%'
const placeImg = (bm, x, y, w, h, size = 'cover', pos = '50% 50%') => {
  let dw, dh;
  const sz = size.split(' ');
  if (size === 'cover' || size === 'auto') { const k = Math.max(w / bm.width, h / bm.height); dw = bm.width * k; dh = bm.height * k; }
  else if (size === 'contain') { const k = Math.min(w / bm.width, h / bm.height); dw = bm.width * k; dh = bm.height * k; }
  else { dw = sz[0].endsWith('%') ? px(sz[0]) / 100 * w : px(sz[0]) || w; dh = (sz[1] || 'auto') === 'auto' ? bm.height * dw / bm.width : sz[1].endsWith('%') ? px(sz[1]) / 100 * h : px(sz[1]); }
  const [p1, p2 = '50%'] = pos.split(' '), f = (v, room) => (v.endsWith('%') ? room * px(v) / 100 : px(v));
  return [x + f(p1, w - dw), y + f(p2, h - dh), dw, dh];
};

async function paintPage(html, w, aspect) {
  const h = Math.round(w / aspect);
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-30000px;top:0;width:${w}px;pointer-events:none`;
  host.innerHTML = html; document.body.appendChild(host);
  const page = host.firstElementChild;
  page.style.width = w + 'px'; page.style.boxShadow = 'none';
  page.querySelectorAll('.pbn,.pbs.em>span').forEach(x => x.remove());
  page.querySelectorAll('.pbs.on').forEach(x => x.classList.remove('on'));
  try {
    await Promise.all([...page.querySelectorAll('img')].map(im => Promise.race([im.decode().catch(() => {}), new Promise(r => { if (im.complete) setTimeout(r, 1500); else { im.onload = im.onerror = () => setTimeout(r, 50); setTimeout(r, 8000); } })]))); // decode() can wait for ever in a page that is not being drawn
    await document.fonts.ready;
    const O = page.getBoundingClientRect();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const walk = async el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
      const r = el.getBoundingClientRect();
      let x = r.left - O.left, y = r.top - O.top, bw = r.width, bh = r.height;
      g.save(); g.globalAlpha *= +cs.opacity;
      const m = cs.transform !== 'none' && el.tagName !== 'IMG' ? new DOMMatrix(cs.transform) : null, turned = m && (Math.abs(m.b) > 1e-3 || Math.abs(m.c) > 1e-3);
      if (turned) { g.translate(x + bw / 2, y + bh / 2); g.transform(m.a, m.b, m.c, m.d, 0, 0); bw = el.offsetWidth; bh = el.offsetHeight; x = -bw / 2; y = -bh / 2; }
      const R = radii(cs, bw, bh), bgc = cs.backgroundColor, clipText = /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '');
      const sh = shadow1(cs.boxShadow);
      if (sh && sh.s > 0) { g.save(); g.fillStyle = sh.c; if (sh.b) { g.shadowColor = sh.c; g.shadowBlur = sh.b; } boxPath(g, x - sh.s + sh.x, y - sh.s + sh.y, bw + 2 * sh.s, bh + 2 * sh.s, R); g.fill(); g.restore(); }
      if (cs.outlineStyle !== 'none' && px(cs.outlineWidth) > 0 && el !== page) { const o = px(cs.outlineOffset) + px(cs.outlineWidth) / 2; g.save(); g.strokeStyle = cs.outlineColor; g.lineWidth = px(cs.outlineWidth); g.strokeRect(x - o, y - o, bw + 2 * o, bh + 2 * o); g.restore(); }
      if (bgc && bgc !== 'rgba(0, 0, 0, 0)' && !clipText) {
        g.save(); if (sh && !sh.s && sh.b) { g.shadowColor = sh.c; g.shadowBlur = sh.b; g.shadowOffsetX = sh.x; g.shadowOffsetY = sh.y; }
        g.fillStyle = bgc; boxPath(g, x, y, bw, bh, R); g.fill(); g.restore();
      }
      const bu = urlOf(cs.backgroundImage), bm = bu ? await loadBitmap(bu) : null;
      if (bm && !clipText) { g.save(); boxPath(g, x, y, bw, bh, R); g.clip(); if (cs.filter !== 'none') g.filter = cs.filter; g.drawImage(bm, ...placeImg(bm, x, y, bw, bh, cs.backgroundSize, cs.backgroundPosition)); g.restore(); }
      if (el.tagName === 'IMG') {
        const im = await loadBitmap(el.currentSrc || el.src);
        const P = el.parentElement.getBoundingClientRect(), bx = P.left - O.left, by = P.top - O.top;
        if (im) {
          const [dx, dy, dw, dh] = placeImg(im, bx, by, P.width, P.height, cs.objectFit === 'contain' ? 'contain' : 'cover', cs.objectPosition);
          const z = cs.transform !== 'none' ? new DOMMatrix(cs.transform).a : 1, [ox, oy] = cs.transformOrigin.split(' ').map(px);
          g.translate(bx + ox, by + oy); g.scale(z, z); g.translate(-(bx + ox), -(by + oy));
          g.drawImage(im, dx, dy, dw, dh);
        }
        g.restore(); return;
      }
      if (turned) { g.restore(); return; } // only plain shapes are turned (the diagonal colour blocks)
      if (cs.overflow !== 'visible' || R.some(q => q.x)) { boxPath(g, x, y, bw, bh, R); g.clip(); }
      let fill = cs.color;
      if (clipText && bm) { const pc = document.createElement('canvas'); pc.width = Math.max(1, Math.round(bw)); pc.height = Math.max(1, Math.round(bh)); pc.getContext('2d').drawImage(bm, ...placeImg(bm, 0, 0, bw, bh, cs.backgroundSize, cs.backgroundPosition)); const pat = g.createPattern(pc, 'no-repeat'); pat.setTransform(new DOMMatrix().translate(x, y)); fill = pat; }
      for (const n of el.childNodes) {
        if (n.nodeType === 1) await walk(n);
        else if (n.nodeType === 3 && n.textContent.trim()) drawText(g, n, cs, fill, O);
      }
      g.restore();
    };
    await walk(page);
    return c;
  } finally { host.remove(); }
}
// each letter where the browser laid it out, so line breaks, spacing and centring match the page exactly
function drawText(g, node, cs, fill, O) {
  g.save();
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  g.fillStyle = fill; g.textBaseline = 'alphabetic';
  const ts = shadow1(cs.textShadow); if (ts) { g.shadowColor = ts.c; g.shadowBlur = ts.b; g.shadowOffsetX = ts.x; g.shadowOffsetY = ts.y; }
  const up = cs.textTransform === 'uppercase', t = node.textContent, rg = document.createRange();
  const asc = g.measureText('Hg').fontBoundingBoxAscent || px(cs.fontSize) * 0.8;
  for (let i = 0; i < t.length; i++) {
    if (/\s/.test(t[i])) continue;
    rg.setStart(node, i); rg.setEnd(node, i + 1);
    const q = rg.getClientRects()[0]; if (!q) continue;
    g.fillText(up ? t[i].toUpperCase() : t[i], q.left - O.left, q.top - O.top + asc);
  }
  g.restore();
}

const pickType = (audio = false) => [...(audio ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'] : []), 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
export const canMakeVideo = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && pickType());

/** Which spreads a teaser shows: about n of them, spread evenly through the book (always the first one). */
export const teaserPick = (total, n) => {
  if (!n || n >= total) return Array.from({ length: total }, (_, i) => i + 1);
  const out = new Set(); for (let j = 0; j < n; j++) out.add(1 + Math.round(j * (total - 1) / Math.max(1, n - 1)));
  return [...out].sort((x, y) => x - y);
};

// lines of text wrapped to a width, for the title and closing cards
const wrap = (g, text, maxW) => String(text || '').split('\n').flatMap(par => {
  const words = par.split(/\s+/).filter(Boolean), lines = []; let cur = '';
  words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
  return cur || !words.length ? [...lines, cur] : lines;
});

/**
 * Make the flip-book video.
 * B: { n, spread(i) → [html…] (i = 0 is the cover: [back, front] or [front]), aspect: page width / height, brand }
 * opts: { fast, onStep(text, 0–1), stop() → true to cancel, vertical (9:16 for WhatsApp status, TikTok, Reels),
 *   teaser extras, shown the way photobook printers film their books (ideas from Butterfly Print's TikToks):
 *   pick: [spread numbers to show], intro: { title, sub }, theme: 'dark' | 'warm',
 *   box: { colour, type: leather|suede|linen, title, sub, brand, caption } (unboxing from a keepsake box, before the book),
 *   hero: { caption, chip, spine } (the closed book: its thickness, light running over the cover, the spine beside it),
 *   covers: [{ name, html }] (the cover line-up, each with the client's names on it),
 *   flip: caption over the turning pages, closeup: caption over a slow zoom into one page (the print quality),
 *   outro: { head, lines: [..], foot }, mark: 'PREVIEW', music: File }.
 * Returns { blob, type, ext }.
 */
export async function makeFlipVideo(B, opts = {}) {
  const step = opts.onStep || (() => {}), stopped = opts.stop || (() => false);
  const V = !!opts.vertical, W = V ? 720 : 1280, H = V ? 1280 : 720;
    // page size on the video: an open spread fills the width (vertical) or most of the height (landscape)
  let pw, ph;
  if (V) { pw = Math.floor((W - 28) / 2); ph = Math.round(pw / B.aspect); if (ph > H * 0.42) { ph = Math.round(H * 0.42); pw = Math.round(ph * B.aspect); } }
  else { ph = Math.min(540, Math.round(1140 / 2 / B.aspect)); pw = Math.round(ph * B.aspect); }
  const pic = async (html, w = pw) => createImageBitmap(await paintPage(html, Math.round(w), B.aspect));
  // the states of the book: closed on the front cover, each spread open, closed on the back cover
  const states = [];
  const cov = B.spread(0);
  const front = await pic(cov[cov.length - 1]), back = cov.length > 1 ? await pic(cov[0]) : null;
  states.push([null, front]);
  const list = opts.pick && opts.pick.length ? opts.pick.filter(i => i >= 1 && i < B.n) : Array.from({ length: B.n - 1 }, (_, i) => i + 1);
  for (let j = 0; j < list.length; j++) {
    if (stopped()) return null;
    step(`Drawing spread ${j + 1} of ${list.length}…`, (j + 1) / (list.length + 3) * 0.5);
    const [l, r] = B.spread(list[j]);
    states.push([await pic(l), await pic(r)]);
  }
  if (back) states.push([back, null]);
  // the teaser's extra pictures, drawn bigger so they stay sharp: the closed book, the cover line-up, one page up close
  const heroW = V ? W * 0.74 : Math.min(H * 0.62 * B.aspect, W * 0.42), heroH = heroW / B.aspect;
  const hero = opts.hero ? await pic(cov[cov.length - 1], heroW) : null;
  const lineup = [];
  for (const c of (opts.covers || []).slice(0, 6)) { if (stopped()) return null; step(`Drawing the ${c.name} cover…`, 0.42); lineup.push({ name: c.name, bm: await pic(c.html, heroW * 0.8) }); }
  // the keepsake box (drawn, not photographed): a lid in leather, suede or linen with the names foiled inside a frame,
  // and the tray the book lies in. Made once here, then lifted and moved on every frame.
  let lid = null, tray = null;
  if (opts.box && hero) {
    const X = opts.box, bw = Math.round(heroW), bh = Math.round(heroH), col = /^#[0-9a-f]{6}$/i.test(X.colour || '') ? X.colour : '#c98f4a';
    const n = parseInt(col.slice(1), 16), dark = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 140;
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const material = (q, w, h, shade = 0) => {
      q.fillStyle = col; q.fillRect(0, 0, w, h);
      if (shade) { q.fillStyle = `rgba(0,0,0,${shade})`; q.fillRect(0, 0, w, h); }
      if (X.type === 'linen') { for (let i = 0; i < w; i += 3) { q.fillStyle = 'rgba(0,0,0,.05)'; q.fillRect(i, 0, 1, h); } for (let j = 0; j < h; j += 3) { q.fillStyle = 'rgba(255,255,255,.05)'; q.fillRect(0, j, w, 1); } }
      else if (X.type === 'suede') { for (let i = 0; i < 900; i++) { q.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; q.beginPath(); q.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 18, 3 + rnd() * 8, rnd() * 3, 0, 7); q.fill(); } }
      else { for (let i = 0; i < w * h / 60; i++) { q.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + rnd() * 0.05})`; q.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }
      const hl = q.createRadialGradient(w * 0.3, h * 0.2, 10, w * 0.3, h * 0.2, w * 0.9); hl.addColorStop(0, 'rgba(255,255,255,.14)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = hl; q.fillRect(0, 0, w, h);
    };
    const L = new OffscreenCanvas(bw, bh), q = L.getContext('2d');
    material(q, bw, bh);
    const foil = dark ? (() => { const f = q.createLinearGradient(0, bh * 0.35, 0, bh * 0.65); f.addColorStop(0, '#f3d79a'); f.addColorStop(0.5, '#c9a14f'); f.addColorStop(1, '#8f6a2a'); return f; })() : '#1f2c4d';
    const fw = bw * 0.6, fh = bh * 0.26, fx = (bw - fw) / 2, fy = bh * 0.37; // the frame around the names
    q.strokeStyle = foil; q.lineWidth = Math.max(1.5, bw * 0.004); q.beginPath(); q.roundRect(fx, fy, fw, fh, fh * 0.18); q.stroke();
    q.lineWidth = Math.max(1, bw * 0.0022); q.beginPath(); q.roundRect(fx + bw * 0.012, fy + bw * 0.012, fw - bw * 0.024, fh - bw * 0.024, fh * 0.14); q.stroke();
    [fx, fx + fw].forEach(x0 => { q.fillStyle = foil; q.beginPath(); const r = bw * 0.012; q.moveTo(x0, fy + fh / 2 - r); q.lineTo(x0 + r, fy + fh / 2); q.lineTo(x0, fy + fh / 2 + r); q.lineTo(x0 - r, fy + fh / 2); q.closePath(); q.fill(); });
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = foil;
    let fs = Math.round(bh * 0.1); const name = X.title || ''; const fitN = () => { q.font = `italic 600 ${fs}px "Playfair Display", Georgia, serif`; return q.measureText(name).width; };
    while (fs > 10 && fitN() > fw * 0.86) fs--;
    q.fillText(name, bw / 2, fy + fh * (X.sub ? 0.42 : 0.5));
    if (X.sub) { q.font = `600 ${Math.round(bh * 0.035)}px Montserrat, Poppins, sans-serif`; if ('letterSpacing' in q) q.letterSpacing = `${Math.round(bh * 0.008)}px`; q.fillText(X.sub, bw / 2, fy + fh * 0.76); if ('letterSpacing' in q) q.letterSpacing = '0px'; }
    if (X.brand) { q.font = `500 ${Math.round(bh * 0.03)}px Montserrat, Poppins, sans-serif`; q.globalAlpha = 0.8; q.fillText(X.brand, bw / 2, bh * 0.9); q.globalAlpha = 1; }
    lid = L;
    const T2 = new OffscreenCanvas(bw, bh), r2 = T2.getContext('2d');
    material(r2, bw, bh, 0.12);
    const m4 = bw * 0.04; r2.fillStyle = 'rgba(0,0,0,.35)'; r2.fillRect(m4, m4, bw - 2 * m4, bh - 2 * m4); // the recess the book lies in
    const ish = r2.createLinearGradient(0, m4, 0, m4 + bh * 0.08); ish.addColorStop(0, 'rgba(0,0,0,.35)'); ish.addColorStop(1, 'rgba(0,0,0,0)'); r2.fillStyle = ish; r2.fillRect(m4, m4, bw - 2 * m4, bh * 0.08);
    tray = T2;
  }
  let close = null;
  if (opts.closeup && list.length) {
    step('Drawing a page up close…', 0.48);
    const mid = B.spread(list[Math.floor(list.length / 2)]);
    close = await pic(mid[1] || mid[0], V ? W * 1.1 : W * 0.75);
  }

  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const stream = c.captureStream(30);
  // music: decoded here and played into the recording only (nothing is heard while it records), faded out at the end
  let actx = null, gain = null, music = null;
  if (opts.music) {
    try {
      actx = new AudioContext();
      const buf = await actx.decodeAudioData(await opts.music.arrayBuffer());
      const dest = actx.createMediaStreamDestination();
      gain = actx.createGain(); gain.gain.value = 0.9; gain.connect(dest);
      music = actx.createBufferSource(); music.buffer = buf; music.loop = true; music.connect(gain);
      dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch { if (actx) actx.close().catch(() => {}); actx = null; music = null; step('That music file could not be read: the video will be silent.', 0.5); }
  }
  const type = pickType(!!music) || pickType();
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: V ? 7_000_000 : 6_000_000, ...(music ? { audioBitsPerSecond: 128000 } : {}) });
  const parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(r => { rec.onstop = r; });

  // colours: a warm cream table (a product shoot), a soft grey mock-up wall, or a dark studio; gold words on each (the jOsei look)
  const TH = { warm: { a: '#f7eee3', b: '#d6c0a6', gold: '#9a6a2a', ink: '#3a2618', soft: 'rgba(58,38,24,.62)', brand: 'rgba(58,38,24,.55)', shade: 'rgba(80,50,20,.35)' },
    grey: { a: '#ececee', b: '#b4b4b8', gold: '#8a5a1e', ink: '#24242a', soft: 'rgba(36,36,42,.65)', brand: 'rgba(36,36,42,.5)', shade: 'rgba(0,0,0,.38)' },
    dark: { a: '#2b2530', b: '#0d0b10', gold: '#d9b26a', ink: '#fff', soft: 'rgba(255,255,255,.85)', brand: 'rgba(255,255,255,.55)', shade: 'rgba(0,0,0,.55)' } }[opts.theme] || null;
  const light = opts.theme === 'warm' || opts.theme === 'grey';
  const TT = TH || { a: '#2b2530', b: '#0d0b10', gold: '#d9b26a', ink: '#fff', soft: 'rgba(255,255,255,.85)', brand: 'rgba(255,255,255,.55)', shade: 'rgba(0,0,0,.55)' };
  const cx = W / 2, top = Math.round((H - ph) / 2) + (V ? 30 : -14);
  const bg = () => {
    const gr = g.createRadialGradient(cx, H * 0.45, 80, cx, H / 2, Math.max(W, H) * 0.75); gr.addColorStop(0, TT.a); gr.addColorStop(1, TT.b);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (opts.theme === 'warm') { const fl = g.createLinearGradient(0, H * 0.72, 0, H); fl.addColorStop(0, 'rgba(255,255,255,0)'); fl.addColorStop(1, 'rgba(120,80,40,.18)'); g.fillStyle = fl; g.fillRect(0, H * 0.72, W, H * 0.28); }
    if (B.brand) { g.fillStyle = TT.brand; g.font = `500 ${V ? 22 : 18}px Poppins, sans-serif`; g.textAlign = 'center'; g.fillText(B.brand, cx, H - (V ? 60 : 22)); }
  };
  // a caption across the top, like the printers' videos ("A4 Photobooks", "Some of our cover options")
  const caption = (text, a = 1) => {
    if (!text) return;
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.font = `600 ${V ? 38 : 30}px Poppins, sans-serif`;
    g.shadowColor = light ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.fillStyle = TT.ink;
    wrap(g, text, W - 80).forEach((l, i) => g.fillText(l, cx, (V ? 170 : 70) + i * (V ? 48 : 38)));
    g.restore();
  };
  const chip = (text, y) => { // a small label under the book: "Brown leather cover"
    if (!text) return;
    g.save(); g.font = `500 ${V ? 28 : 22}px Poppins, sans-serif`; g.textAlign = 'center';
    const w = g.measureText(text).width + 44, h = V ? 52 : 42;
    g.fillStyle = light ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.1)'; g.strokeStyle = TT.gold; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(cx - w / 2, y, w, h, h / 2); g.fill(); g.stroke();
    g.fillStyle = TT.ink; g.fillText(text, cx, y + h * 0.66); g.restore();
  };
  const shadowRect = (x, y, w, h) => { g.save(); g.shadowColor = TT.shade; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = '#000'; g.fillRect(x, y, w, h); g.restore(); };
  // the edge of the page block under the pages, so the book reads as a thick, real book
  const pagesEdge = (x, y, w, h, n = 5) => { for (let k = n; k > 0; k--) { g.fillStyle = k % 2 ? '#ece7df' : '#d9d2c6'; g.fillRect(x + k * 0.6, y + h, w - k * 1.2, k * 1.6); } };
  // a soft PREVIEW mark across each page, so the teaser cannot stand in for the book
  const markPage = (x, y, w, h) => {
    if (!opts.mark) return;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.translate(x + w / 2, y + h / 2); g.rotate(-0.42);
    g.font = `600 ${Math.round(w / 7)}px Poppins, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,.22)'; g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 2;
    g.fillText(opts.mark, 0, 0); g.strokeText(opts.mark, 0, 0); g.restore();
  };
  const flat = ([l, r]) => {
    if (l) { shadowRect(cx - pw, top, pw, ph); pagesEdge(cx - pw, top, pw, ph); g.drawImage(l, cx - pw, top, pw, ph); markPage(cx - pw, top, pw, ph); }
    if (r) { shadowRect(cx, top, pw, ph); pagesEdge(cx, top, pw, ph); g.drawImage(r, cx, top, pw, ph); markPage(cx, top, pw, ph); }
    if (l && r) { const s = g.createLinearGradient(cx - 26, 0, cx + 26, 0); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.5, 'rgba(0,0,0,.28)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(cx - 26, top, 52, ph); }
  };
  // the page turning over the spine: its front squeezes to nothing, then its back opens out on the left
  const turn = (A, Z, t) => {
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, ang = e * Math.PI, k = Math.cos(ang);
    flat([A[0], Z[1]]);
    const leaf = k > 0 ? A[1] : Z[0];
    if (!leaf) return;
    const w = Math.abs(k) * pw, x = k > 0 ? cx : cx - w, lift = Math.sin(ang) * 18;
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24 + lift; g.shadowOffsetX = k > 0 ? -8 : 8;
    g.drawImage(leaf, x, top - lift * 0.5, w, ph + lift); g.restore();
    g.fillStyle = `rgba(0,0,0,${(0.35 * Math.sin(ang)).toFixed(3)})`; g.fillRect(x, top - lift * 0.5, w, ph + lift);
  };
  // the closed book: a little turned, with its page block showing on the side and a band of light running over the cover
  const closedBook = (bm, x, y, w, h, rot, sheen) => {
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
    const d = Math.max(6, w * 0.035);
    g.save(); g.shadowColor = TT.shade; g.shadowBlur = 40; g.shadowOffsetY = 24; g.fillStyle = '#ddd5c9'; g.fillRect(-w / 2, -h / 2 + 3, w + d * 0.9, h - 6); g.restore();
    for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? '#efe9e0' : '#ddd5c9'; g.fillRect(-w / 2 + d * 0.4, -h / 2 + 3 + k * 0.4, w + d * (k / 7), h - 6); }
    g.drawImage(bm, -w / 2, -h / 2, w, h);
    const sp = g.createLinearGradient(-w / 2, 0, -w / 2 + w * 0.05, 0); sp.addColorStop(0, 'rgba(0,0,0,.25)'); sp.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sp; g.fillRect(-w / 2, -h / 2, w * 0.05, h); // the spine hinge
    if (sheen != null) { // light sliding across the cover
      g.save(); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip();
      const sx = -w / 2 - w * 0.6 + sheen * w * 2.2, sh = g.createLinearGradient(sx, -h / 2, sx + w * 0.45, h / 2);
      sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.28)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sh; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    }
    if (opts.mark) markPage(-w / 2, -h / 2, w, h);
    g.restore();
  };
  // the spine standing beside the cover, as in photobook mock-ups, with the words running down it
  let spineCol = null, spineInk = null;
  const spine = (bm, x, y, w, h, text) => {
    if (spineCol === null) { // one colour, from the bottom of the cover (white on most designed covers, as in the mock-ups)
      const t = new OffscreenCanvas(1, 1).getContext('2d'); t.drawImage(bm, 0, bm.height * 0.7, bm.width * 0.3, bm.height * 0.28, 0, 0, 1, 1);
      const [r, gg, b] = t.getImageData(0, 0, 1, 1).data; spineCol = `rgb(${r},${gg},${b})`; spineInk = (r * 299 + gg * 587 + b * 114) / 1000 < 140 ? '#f4efe6' : '#2a2a30';
    }
    g.save(); g.shadowColor = TT.shade; g.shadowBlur = 26; g.shadowOffsetX = 8; g.shadowOffsetY = 14; g.fillStyle = spineCol; g.fillRect(x, y, w, h); g.restore();
    const gl = g.createLinearGradient(x, 0, x + w, 0); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = gl; g.fillRect(x, y, w, h);
    if (!text) return;
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(Math.PI / 2); g.fillStyle = spineInk; g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = String(text).toUpperCase(); let fs = Math.max(9, Math.round(w * 0.3)); const fit = () => { g.font = `600 ${fs}px Montserrat, Poppins, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = `${Math.round(fs * 0.25)}px`; return g.measureText(words).width; };
    while (fs > 8 && fit() > h * 0.82) fs--;
    g.fillText(words, 0, 0); g.restore();
  };
  // title and closing cards: gold words on the background
  const card = (t, blocks) => {
    const a = Math.min(1, t * 4, (1 - t) * 6); // fades in, holds, fades out (the closing card passes t ≤ 0.8 so it stays)
    g.save(); g.globalAlpha = Math.max(0, a); g.textAlign = 'center';
    let total = 0; const laid = blocks.map(b => { g.font = b.font; const ls = wrap(g, b.text, W - (V ? 100 : 200)); total += ls.length * b.lh + (b.gap || 0); return { ...b, ls }; });
    let y = H / 2 - total / 2;
    laid.forEach(b => { g.font = b.font; g.fillStyle = b.color; b.ls.forEach(l => { y += b.lh; g.fillText(l, cx, y - b.lh * 0.25); }); y += b.gap || 0; });
    g.restore();
  };
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const hold = opts.fast ? 1000 : 1700, turnMs = opts.fast ? 600 : 900, ends = opts.fast ? 1200 : 1800;
  const play = async (ms, paint) => { const t0 = performance.now(); for (;;) { const t = Math.min(1, (performance.now() - t0) / ms); bg(); paint(t); if (t >= 1) return; await sleep(1000 / 30); } };
  bg(); flat(states[0]);
  rec.start(500);
  if (music) { music.start(); if (actx.state === 'suspended') await actx.resume().catch(() => {}); }
  const I = opts.intro;
  if (I && (I.title || I.sub)) {
    step('Recording: the title…', 0.5);
    await play(2600, t => card(t, [{ text: I.title || '', font: `600 ${V ? 64 : 58}px "Playfair Display", Georgia, serif`, color: TT.gold, lh: V ? 78 : 70, gap: 10 }, { text: I.sub || '', font: `400 ${V ? 30 : 26}px Poppins, sans-serif`, color: TT.soft, lh: 40 }]));
  }
  const heroY = (H - heroH) / 2 + (V ? 10 : 20), heroX = cx - heroW / 2;
  if (lid) { // unboxing: the box sits closed while the light runs over it, the lid lifts away, the book rises out of the tray
    step('Recording: the box…', 0.5);
    const bx = cx - heroW / 2, by = heroY, th = heroH * 0.035;
    const drawLid = (x, y, rot, a, sheen) => {
      g.save(); g.globalAlpha = a; g.translate(x + heroW / 2, y + heroH / 2); g.rotate(rot);
      g.save(); g.shadowColor = TT.shade; g.shadowBlur = 40; g.shadowOffsetY = 26; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-heroW / 2, -heroH / 2 + th, heroW, heroH); g.restore();
      g.drawImage(lid, -heroW / 2, -heroH / 2, heroW, heroH);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-heroW / 2, heroH / 2 - th, heroW, th); // the lid's edge
      if (sheen != null) { g.save(); g.beginPath(); g.rect(-heroW / 2, -heroH / 2, heroW, heroH); g.clip(); const sx = -heroW / 2 - heroW * 0.6 + sheen * heroW * 2.2, sh = g.createLinearGradient(sx, -heroH / 2, sx + heroW * 0.45, heroH / 2); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-heroW / 2, -heroH / 2, heroW, heroH); g.restore(); }
      g.restore();
    };
    await play(opts.fast ? 3600 : 4400, t => {
      const k1 = ease(Math.max(0, Math.min(1, (t - 0.3) / 0.38))), k2 = ease(Math.max(0, Math.min(1, (t - 0.68) / 0.32)));
      if (t > 0.28) { // the tray and the book in it
        g.save(); g.globalAlpha = 1 - k2;
        g.save(); g.shadowColor = TT.shade; g.shadowBlur = 36; g.shadowOffsetY = 22; g.drawImage(tray, bx, by, heroW, heroH); g.restore(); g.restore();
        const w = heroW * 0.9, h = heroH * 0.9;
        const sp = opts.hero && opts.hero.spine != null, shift = sp ? (Math.max(18, heroW * 0.075) + heroW * 0.1) / 2 * 0.9 : 0; // end where the next scene starts
        closedBook(hero, cx - w / 2 + shift * k2, by + (heroH - h) / 2, w, h, (sp ? -0.03 : -0.1) * k2, null);
      }
      if (k1 < 1) drawLid(bx, by - k1 * (H * 0.7), -0.12 * k1, 1 - k1 * 0.4, t < 0.3 ? t / 0.3 : null);
      caption(opts.box.caption, Math.min(1, t * 3, (1 - t) * 5));
    });
  }
  if (hero) { // the closed book, turning gently into place while the light runs over it
    step('Recording: the book…', 0.52);
    const sw = opts.hero.spine != null ? Math.max(18, heroW * 0.075) : 0, gap = sw ? heroW * 0.1 : 0; // the spine stands to the left
    await play(3600, t => {
      const e = ease(Math.min(1, t * 1.4)), sc = 0.9 + 0.1 * e, w = heroW * sc, h = heroH * sc, bx = cx - w / 2 + (sw + gap) / 2 * sc, by = heroY + (heroH - h) / 2;
      if (sw) { g.save(); g.globalAlpha = Math.min(1, t * 2.5); spine(hero, bx - (gap + sw) * sc - (1 - e) * 40, by, sw * sc, h, opts.hero.spine); g.restore(); }
      closedBook(hero, bx, by, w, h, sw ? -0.03 * (1 - e) : -0.1 + 0.07 * e, Math.max(0, (t - 0.25) / 0.75));
      caption(opts.hero.caption, Math.min(1, t * 3)); chip(opts.hero.chip, heroY + heroH + (V ? 70 : 28));
    });
  }
  if (lineup.length > 1) { // the cover line-up: each cover slides in with its name
    const cw = heroW * 0.8, ch = cw / B.aspect, cy = (H - ch) / 2;
    for (let j = 0; j < lineup.length; j++) {
      if (stopped()) break;
      step(`Recording: the ${lineup[j].name} cover…`, 0.54);
      const prev = j ? lineup[j - 1] : null, cur = lineup[j];
      await play(opts.fast ? 1100 : 1500, t => {
        const e = ease(Math.min(1, t * 2.2));
        if (prev) closedBook(prev.bm, cx - cw / 2 - e * W * 0.9, cy, cw, ch, -0.04, null);
        closedBook(cur.bm, cx - cw / 2 + (1 - e) * W * 0.9, cy, cw, ch, -0.04, e >= 1 ? (t - 0.45) / 0.55 : null);
        caption(opts.coverCaption || 'Choose your cover'); chip(cur.name, cy + ch + (V ? 70 : 26));
      });
    }
  }
  const total = states.length;
  for (let i = 0; i < total; i++) {
    if (stopped()) { rec.stop(); await done; if (actx) actx.close().catch(() => {}); return null; }
    step(`Recording: ${i === 0 ? 'cover' : i === total - 1 && back ? 'back cover' : 'spread ' + i}…`, 0.56 + i / total * 0.36);
    await play(i === 0 || i === total - 1 ? ends : hold, t => { flat(states[i]); caption(opts.flip, i === 0 ? t : 1); });
    if (i < total - 1) await play(turnMs, t => { turn(states[i], states[i + 1], t); caption(opts.flip); });
  }
  if (close) { // one page up close: a slow push in, so the print quality shows
    step('Recording: a page up close…', 0.93);
    await play(opts.fast ? 2400 : 3200, t => {
      const k = Math.max(W / close.width, H / close.height) * (1.02 + 0.22 * t), w = close.width * k, h = close.height * k;
      g.drawImage(close, cx - w / 2 - (w - W) * 0.15 * t, H / 2 - h / 2, w, h);
      if (opts.mark) markPage(0, 0, W, H);
      const vg = g.createLinearGradient(0, 0, 0, H * 0.3); vg.addColorStop(0, 'rgba(0,0,0,.45)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = vg; g.fillRect(0, 0, W, H * 0.3);
      const was = TT.ink; TT.ink = '#fff'; caption(opts.closeup, Math.min(1, t * 3)); TT.ink = was;
    });
  }
  const O = opts.outro;
  if (O && (O.head || (O.lines || []).length)) {
    step('Recording: the closing card…', 0.97);
    const ms = 4200;
    if (gain) gain.gain.setTargetAtTime(0, actx.currentTime + ms / 1000 - 1.6, 0.5);
    await play(ms, t => card(Math.min(t, 0.8), [{ text: O.head || '', font: `600 ${V ? 54 : 50}px "Playfair Display", Georgia, serif`, color: TT.gold, lh: V ? 66 : 62, gap: 14 }, ...(O.lines || []).filter(Boolean).map(l => ({ text: l, font: `500 ${V ? 30 : 28}px Poppins, sans-serif`, color: TT.ink, lh: V ? 44 : 40 })), ...(O.foot ? [{ text: O.foot, font: '500 22px Poppins, sans-serif', color: TT.soft, lh: 34, gap: 0 }] : [])]));
  } else if (gain) { gain.gain.setTargetAtTime(0, actx.currentTime, 0.25); await sleep(800); }
  rec.stop(); await done;
  stream.getTracks().forEach(t => t.stop());
  if (music) { try { music.stop(); } catch { /* already stopped */ } }
  if (actx) actx.close().catch(() => {});
  [...states.flat(), hero, close, ...lineup.map(x => x.bm)].forEach(b => b && b.close && b.close());
  const base = type.split(';')[0];
  return { blob: new Blob(parts, { type: base }), type: base, ext: base === 'video/mp4' ? 'mp4' : 'webm' };
}

/**
 * The book as a PDF: the cover (back and front side by side), then every spread, each at the book's real size.
 * B: { n, spread(i), aspect, cm: { w, h } (one page, in cm) }. opts: { onStep, stop }. Returns a Blob.
 */
export async function makeBookPDF(B, opts = {}) {
  const step = opts.onStep || (() => {}), stopped = opts.stop || (() => false);
  const pw = 1100, ph = Math.round(pw / B.aspect), shots = [];
  for (let i = 0; i < B.n; i++) {
    if (stopped()) return null;
    step(i ? `Drawing spread ${i} of ${B.n - 1}…` : 'Drawing the cover…', i / B.n);
    const pages = B.spread(i), c = document.createElement('canvas');
    c.width = pw * pages.length; c.height = ph;
    const g = c.getContext('2d');
    for (let j = 0; j < pages.length; j++) g.drawImage(await paintPage(pages[j], pw, B.aspect), j * pw, 0);
    if (pages.length === 2) { const s = g.createLinearGradient(pw - 30, 0, pw + 30, 0); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.5, 'rgba(0,0,0,.12)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(pw - 30, 0, 60, ph); }
    const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer());
    shots.push({ jpg, w: c.width, h: c.height, pages: pages.length });
  }
  step('Putting the PDF together…', 1);
  const pt = cm => +(cm * 72 / 2.54).toFixed(2), enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body, stream) => { offs[n] = len; put(`${n} 0 obj\n${body}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); };
  put('%PDF-1.4\n');
  const N = shots.length, kids = shots.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
  shots.forEach((s, i) => {
    const n = 3 + i * 3, W2 = pt(B.cm.w * s.pages), H2 = pt(B.cm.h), cmd = `q ${W2} 0 0 ${H2} 0 0 cm /Im0 Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W2} ${H2}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${cmd.length} >>`, enc.encode(cmd));
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${s.w} /Height ${s.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${s.jpg.length} >>`, s.jpg);
  });
  const xref = len, total = 3 + N * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n${Array.from({ length: total - 1 }, (_, k) => String(offs[k + 1]).padStart(10, '0') + ' 00000 n \n').join('')}`);
  put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
