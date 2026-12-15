// Sending the book without printing it: as a flip-book video (the pages turning, recorded with MediaRecorder: MP4
// where the browser can, else WebM) or as a PDF (one page per spread, at the book's real size). Both are made on the
// phone or computer from the same page drawings; nothing is uploaded.

const W = 1280, H = 720;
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
    await Promise.all([...page.querySelectorAll('img')].map(im => im.decode().catch(() => {})));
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
 * opts: { fast, onStep(text, 0–1), stop() → true to cancel,
 *   teaser extras: pick: [spread numbers to show], intro: { title, sub }, outro: { head, lines: [..], foot }, mark: 'PREVIEW', music: File }.
 * Returns { blob, type, ext }.
 */
export async function makeFlipVideo(B, opts = {}) {
  const step = opts.onStep || (() => {}), stopped = opts.stop || (() => false);
  const ph = Math.min(560, Math.round(1140 / 2 / B.aspect)), pw = Math.round(ph * B.aspect); // page size on the video
  const pic = async html => createImageBitmap(await paintPage(html, pw, B.aspect));
  // the states of the book: closed on the front cover, each spread open, closed on the back cover
  const states = [];
  const cov = B.spread(0);
  const front = await pic(cov[cov.length - 1]), back = cov.length > 1 ? await pic(cov[0]) : null;
  states.push([null, front]);
  const list = opts.pick && opts.pick.length ? opts.pick.filter(i => i >= 1 && i < B.n) : Array.from({ length: B.n - 1 }, (_, i) => i + 1);
  for (let j = 0; j < list.length; j++) {
    if (stopped()) return null;
    step(`Drawing spread ${j + 1} of ${list.length}…`, (j + 1) / (list.length + 1) * 0.5);
    const [l, r] = B.spread(list[j]);
    states.push([await pic(l), await pic(r)]);
  }
  if (back) states.push([back, null]);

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
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000, ...(music ? { audioBitsPerSecond: 128000 } : {}) });
  const parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(r => { rec.onstop = r; });
  const cx = W / 2, top = Math.round((H - ph) / 2) - 14;
  const bg = () => {
    const gr = g.createRadialGradient(cx, H / 2, 80, cx, H / 2, W * 0.75); gr.addColorStop(0, '#2b2530'); gr.addColorStop(1, '#0d0b10');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (B.brand) { g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '500 18px Poppins, sans-serif'; g.textAlign = 'center'; g.fillText(B.brand, cx, H - 22); }
  };
  const shadowRect = (x, w) => { g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#000'; g.fillRect(x, top, w, ph); g.restore(); };
  // a soft PREVIEW mark across each page, so the teaser cannot stand in for the book
  const markPage = x => {
    if (!opts.mark) return;
    g.save(); g.beginPath(); g.rect(x, top, pw, ph); g.clip();
    g.translate(x + pw / 2, top + ph / 2); g.rotate(-0.42);
    g.font = `600 ${Math.round(pw / 7)}px Poppins, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,.22)'; g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 2;
    g.fillText(opts.mark, 0, 0); g.strokeText(opts.mark, 0, 0); g.restore();
  };
  const flat = ([l, r]) => {
    if (l) { shadowRect(cx - pw, pw); g.drawImage(l, cx - pw, top, pw, ph); markPage(cx - pw); }
    if (r) { shadowRect(cx, pw); g.drawImage(r, cx, top, pw, ph); markPage(cx); }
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
  // title and closing cards: gold words on the dark background (plum and gold, like the studio)
  const GOLD = '#d9b26a';
  const card = (t, blocks) => {
    const a = Math.min(1, t * 4, (1 - t) * 6); // fades in, holds, fades out (the closing card passes t ≤ 0.8 so it stays)
    g.save(); g.globalAlpha = Math.max(0, a); g.textAlign = 'center';
    let total = 0; const laid = blocks.map(b => { g.font = b.font; const ls = wrap(g, b.text, W - 200); total += ls.length * b.lh + (b.gap || 0); return { ...b, ls }; });
    let y = H / 2 - total / 2;
    laid.forEach(b => { g.font = b.font; g.fillStyle = b.color; b.ls.forEach(l => { y += b.lh; g.fillText(l, cx, y - b.lh * 0.25); }); y += b.gap || 0; });
    g.restore();
  };
  const hold = opts.fast ? 1000 : 1700, turnMs = opts.fast ? 600 : 900, ends = opts.fast ? 1200 : 1800;
  const play = async (ms, paint) => { const t0 = performance.now(); for (;;) { const t = Math.min(1, (performance.now() - t0) / ms); bg(); paint(t); if (t >= 1) return; await sleep(1000 / 30); } };
  bg(); flat(states[0]);
  rec.start(500);
  if (music) { music.start(); if (actx.state === 'suspended') await actx.resume().catch(() => {}); }
  const I = opts.intro;
  if (I && (I.title || I.sub)) {
    step('Recording: the title…', 0.5);
    await play(2600, t => card(t, [{ text: I.title || '', font: '600 58px "Playfair Display", Georgia, serif', color: GOLD, lh: 70, gap: 10 }, { text: I.sub || '', font: '400 26px Poppins, sans-serif', color: 'rgba(255,255,255,.85)', lh: 36 }]));
  }
  const total = states.length;
  for (let i = 0; i < total; i++) {
    if (stopped()) { rec.stop(); await done; if (actx) actx.close().catch(() => {}); return null; }
    step(`Recording: ${i === 0 ? 'cover' : i === total - 1 && back ? 'back cover' : 'spread ' + i}…`, 0.5 + i / total * 0.45);
    await play(i === 0 || i === total - 1 ? ends : hold, () => flat(states[i]));
    if (i < total - 1) await play(turnMs, t => turn(states[i], states[i + 1], t));
  }
  const O = opts.outro;
  if (O && (O.head || (O.lines || []).length)) {
    step('Recording: the closing card…', 0.97);
    const ms = 4200;
    if (gain) gain.gain.setTargetAtTime(0, actx.currentTime + ms / 1000 - 1.6, 0.5);
    await play(ms, t => card(Math.min(t, 0.8), [{ text: O.head || '', font: '600 50px "Playfair Display", Georgia, serif', color: GOLD, lh: 62, gap: 14 }, ...(O.lines || []).filter(Boolean).map(l => ({ text: l, font: '500 28px Poppins, sans-serif', color: '#fff', lh: 40 })), ...(O.foot ? [{ text: O.foot, font: '500 22px Poppins, sans-serif', color: 'rgba(255,255,255,.7)', lh: 34, gap: 0 }] : [])]));
  } else if (gain) { gain.gain.setTargetAtTime(0, actx.currentTime, 0.25); await sleep(800); }
  rec.stop(); await done;
  stream.getTracks().forEach(t => t.stop());
  if (music) { try { music.stop(); } catch { /* already stopped */ } }
  if (actx) actx.close().catch(() => {});
  states.flat().forEach(b => b && b.close && b.close());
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
