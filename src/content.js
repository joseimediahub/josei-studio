// Content studio: make social media content from the studio's own photos and videos, on this device.
//  • Reel / video editor: video clips (trimmed), photos (with slow motion), words on each clip, a look,
//    transitions, music, intro and end cards, logo. Exported as MP4 (or WebM) in 9:16, 4:5, 1:1 or 16:9.
//  • Posts & stories: a photo with headline and words in the studio's styles, as a PNG; and carousels.
//  • Captions: ready captions and hashtags per kind of shoot, plus a weekly posting plan.
// Nothing is uploaded: files picked from the device stay on the device.
import { loadPhoto } from './rvtemplates.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Great+Vibes&family=Montserrat:wght@400;600;800&family=Bebas+Neue&display=swap';
const SERIF = "'Playfair Display', Georgia, serif", SCRIPT = "'Great Vibes', cursive", SANS = 'Montserrat, Poppins, sans-serif', BOLD = "'Bebas Neue', Impact, sans-serif";
let fontsReady = null;
const loadFonts = () => fontsReady || (fontsReady = (() => {
  if (!document.getElementById('ctfonts')) { const l = document.createElement('link'); l.id = 'ctfonts'; l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l); }
  return Promise.all([`700 40px ${SERIF}`, `italic 400 40px ${SERIF}`, `40px ${SCRIPT}`, `600 40px ${SANS}`, `800 40px ${SANS}`, `40px ${BOLD}`].map(f => document.fonts.load(f).catch(() => {}))).then(() => document.fonts.ready);
})());

export const FORMATS = { '9:16': [1080, 1920, 'Reel / TikTok / Status'], '4:5': [1080, 1350, 'Instagram post'], '1:1': [1080, 1080, 'Square'], '16:9': [1920, 1080, 'YouTube / Facebook'] };
// Looks: the studio's styles. c = card colour, a = accent, f = headline font, tf = text on clips
export const LOOKS = {
  lens: { n: 'jOsei signature (dark purple)', c: '#14061a', a: '#c9a24a', f: `700 VARpx ${SERIF}`, cap: 'serif', lens: true },
  plum: { n: 'Plum & gold', c: '#3b1145', a: '#d9b45a', f: `700 VARpx ${SERIF}`, cap: 'serif' },
  noir: { n: 'Noir', c: '#0d0d0f', a: '#e8d3a0', f: `700 VARpx ${SERIF}`, cap: 'serif' },
  kente: { n: 'Kente', c: '#1d3b1f', a: '#f2b705', f: `VARpx ${BOLD}`, cap: 'bold', kente: true },
  clean: { n: 'Clean white', c: '#ffffff', a: '#3b1145', f: `800 VARpx ${SANS}`, cap: 'sans', dark: true },
  bold: { n: 'Bold', c: '#d4508c', a: '#ffffff', f: `VARpx ${BOLD}`, cap: 'bold' },
  love: { n: 'Wedding script', c: '#f6efe7', a: '#8a5a44', f: `VARpx ${SCRIPT}`, cap: 'script', dark: true },
};
export const GRADES = { none: ['Natural', 'none'], warm: ['Warm', 'sepia(.18) saturate(1.15) brightness(1.03)'], vivid: ['Vivid', 'saturate(1.35) contrast(1.08)'], film: ['Film', 'sepia(.25) contrast(.92) brightness(1.05) saturate(.9)'], bw: ['Black & white', 'grayscale(1) contrast(1.12)'], cool: ['Cool', 'hue-rotate(-8deg) saturate(1.05) brightness(1.02)'] };

// "Set the mood" (like CloudSpot): pace, look, colour and transitions in one tap. The music is the photographer's own file.
export const MOODS = {
  romantic: { n: '💕 Romantic', secs: 3.2, look: 'love', grade: 'warm', trans: 'fade', motion: 'in' },
  cinematic: { n: '🎬 Cinematic', secs: 3, look: 'lens', grade: 'film', trans: 'fade', motion: 'left' },
  upbeat: { n: '⚡ Upbeat', secs: 1.4, look: 'bold', grade: 'vivid', trans: 'cut', motion: 'in' },
  culture: { n: '🇬🇭 Culture & colour', secs: 2.2, look: 'kente', grade: 'vivid', trans: 'fade', motion: 'right' },
  calm: { n: '🌿 Calm', secs: 3.6, look: 'clean', grade: 'none', trans: 'fade', motion: 'out' },
  classic: { n: '🖤 Classic', secs: 2.8, look: 'noir', grade: 'bw', trans: 'fade', motion: 'in' },
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pickType = () => ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
export const canRecord = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && pickType());

/* ---------- drawing helpers ---------- */
function cover(g, src, sw, sh, W, H, z = 1, px = 0, py = 0) {
  const k = Math.max(W / sw, H / sh) * z, dw = sw * k, dh = sh * k;
  g.drawImage(src, (W - dw) / 2 + px * (dw - W) / 2, (H - dh) / 2 + py * (dh - H) / 2, dw, dh);
}
function wrapLines(g, text, max) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    let row = '';
    for (const w of para.split(/\s+/).filter(Boolean)) { const t = row ? row + ' ' + w : w; if (g.measureText(t).width > max && row) { out.push(row); row = w; } else row = t; }
    out.push(row);
  }
  return out;
}
function kenteBand(g, x, y, w, h) {
  const cols = ['#f2b705', '#1d6b2f', '#c0392b', '#111', '#f2b705', '#1d6b2f'];
  const n = Math.ceil(w / (h * 0.9));
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(x + i * h * 0.9, y, h * 0.9, h); g.fillStyle = '#0006'; g.fillRect(x + i * h * 0.9 + h * 0.35, y, h * 0.2, h); }
}
/** Words on a clip, in the look's style. pos: 'bottom' | 'center' | 'top'. a = 0..1 fade. */
function caption(g, W, H, text, look, pos = 'bottom', a = 1) {
  if (!text) return;
  const L = LOOKS[look] || LOOKS.plum, size = Math.round(W * (L.cap === 'bold' ? 0.085 : L.cap === 'script' ? 0.085 : 0.06));
  g.save(); g.globalAlpha = a;
  g.font = L.f.replace('VAR', size); g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = wrapLines(g, L.cap === 'bold' ? String(text).toUpperCase() : text, W * 0.84), lh = size * 1.18, bh = lines.length * lh + size * 0.9;
  const cy = pos === 'top' ? H * 0.14 + bh / 2 : pos === 'center' ? H / 2 : H * 0.84 - bh / 2;
  if (L.cap === 'sans' || L.cap === 'bold') { g.fillStyle = L.cap === 'bold' ? L.c + 'dd' : '#ffffffe6'; const bw = Math.min(W * 0.92, Math.max(...lines.map(l => g.measureText(l).width)) + size * 1.2); g.beginPath(); g.roundRect(W / 2 - bw / 2, cy - bh / 2, bw, bh, size * 0.35); g.fill(); }
  else { const grd = g.createLinearGradient(0, cy - bh, 0, cy + bh); grd.addColorStop(0, '#0000'); grd.addColorStop(0.5, '#0008'); grd.addColorStop(1, '#0000'); g.fillStyle = grd; g.fillRect(0, cy - bh, W, bh * 2); }
  g.fillStyle = L.cap === 'sans' ? '#1b1520' : L.cap === 'bold' ? '#fff' : '#fff';
  if (L.cap !== 'sans' && L.cap !== 'bold') { g.shadowColor = '#000a'; g.shadowBlur = size * 0.25; }
  lines.forEach((l, i) => g.fillText(l, W / 2, cy + (i - (lines.length - 1) / 2) * lh));
  g.restore();
}
/** Title / end card. */
function card(g, W, H, look, title, sub, logo, a = 1) {
  const L = LOOKS[look] || LOOKS.plum;
  g.save(); g.fillStyle = L.c; g.fillRect(0, 0, W, H);
  if (L.lens) { const r = g.createRadialGradient(W * 0.7, H * 0.4, 0, W * 0.7, H * 0.4, Math.max(W, H) * 0.7); r.addColorStop(0, '#7b2aa8'); r.addColorStop(0.45, '#3a0f4f'); r.addColorStop(1, '#0b0410'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
  g.globalAlpha = a;
  if (L.lens) { g.strokeStyle = L.a; g.lineWidth = W * 0.003; g.beginPath(); g.moveTo(W * 0.2, H / 2 + W * 0.2); g.lineTo(W * 0.8, H / 2 + W * 0.2); g.stroke(); }
  else if (L.kente) { kenteBand(g, 0, 0, W, W * 0.05); kenteBand(g, 0, H - W * 0.05, W, W * 0.05); }
  else { g.strokeStyle = L.a; g.lineWidth = W * 0.004; g.strokeRect(W * 0.06, W * 0.06, W - W * 0.12, H - W * 0.12); }
  let y = H / 2;
  if (logo) { const s = W * 0.2; g.drawImage(logo, W / 2 - s / 2, H / 2 - s - W * 0.12, s, s); y = H / 2 + W * 0.02; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = L.dark ? '#1b1520' : '#fff';
  const size = Math.round(W * 0.085); g.font = L.f.replace('VAR', size);
  const lines = wrapLines(g, title, W * 0.8); lines.forEach((l, i) => g.fillText(l, W / 2, y + i * size * 1.15));
  if (sub) { g.fillStyle = L.a; g.font = `600 ${Math.round(W * 0.038)}px ${SANS}`; g.fillText(sub, W / 2, y + lines.length * size * 1.15 + W * 0.03); }
  g.restore();
}
function logoMark(g, W, H, logo) { if (!logo) return; const s = W * 0.11; g.save(); g.globalAlpha = 0.85; g.drawImage(logo, W - s - W * 0.04, W * 0.04, s, s); g.restore(); }

/** Colour looks drawn as layers (canvas filters can crash some browsers while recording). */
function tone(g, W, H, key) {
  if (!key || key === 'none') return;
  const lay = (op, col, a) => { g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); };
  if (key === 'bw') { lay('saturation', '#808080', 1); lay('soft-light', '#000', 0.12); }
  else if (key === 'warm') lay('soft-light', '#ff9a3c', 0.28);
  else if (key === 'film') { lay('saturation', '#808080', 0.25); lay('soft-light', '#c89a5a', 0.35); lay('lighten', '#1b1410', 0.6); }
  else if (key === 'vivid') { lay('saturation', '#ff0000', 0.18); lay('soft-light', '#000', 0.12); }
  else if (key === 'cool') lay('soft-light', '#3a7bd5', 0.25);
}
/* ---------- the reel engine ---------- */
/**
 * Plays (and optionally records) a timeline on a canvas.
 * proj: { fmt, look, grade, trans: 'cut'|'fade', clips: [{ kind: 'video'|'photo', src (object URL), bm (ImageBitmap for photos), in, out, dur, text, pos, motion, mute }],
 *         intro: { on, title, sub }, outro: { on, title, sub }, logo: bool, music: File|null, musicVol, origVol }
 * Returns { blob, type } when record is true.
 */
export async function playProject(view, proj, { record = false, onTime = () => {}, stop = { now: false } } = {}) {
  await loadFonts();
  const [W, H] = FORMATS[proj.fmt] || FORMATS['9:16'];
  const canvas = view; canvas.width = W; canvas.height = H;
  const tick = () => sleep(33);
  const g = canvas.getContext('2d'), look = proj.look || 'plum', fade = proj.trans === 'cut' ? 0 : 0.35;
  let logo = null; try { logo = await createImageBitmap(await (await fetch('./logo-192.png')).blob()); } catch { /* no logo */ }
  const ac = new AudioContext(), dest = ac.createMediaStreamDestination(), out = record ? dest : ac.destination;
  // Keep the sound track always running (silence included): a track with gaps crashes some browsers while recording.
  const hum = ac.createConstantSource(); hum.offset.value = 0; hum.connect(dest); hum.start();
  let music = null;
  if (proj.music) {
    const buf = await ac.decodeAudioData(await proj.music.arrayBuffer()).catch(() => null);
    if (buf) { music = ac.createBufferSource(); music.buffer = buf; music.loop = true; const mg = ac.createGain(); mg.gain.value = proj.musicVol ?? 0.8; music.connect(mg); mg.connect(out); if (record) mg.connect(ac.destination); music._g = mg; }
  }
  let rec = null, parts = [], type = '';
  if (record) {
    type = pickType(); if (!type) throw new Error('This browser cannot make videos. Try Chrome.');
    const stream = canvas.captureStream(30); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: W * H > 2e6 ? 10_000_000 : 8_000_000 }); rec.ondataavailable = e => e.data.size && parts.push(e.data);
  }
  const segs = [];
  if (proj.intro && proj.intro.on) segs.push({ card: 'intro', dur: 2.2 });
  proj.clips.forEach(c => segs.push({ c, dur: c.kind === 'video' ? Math.max(0.3, (c.out ?? c.len) - (c.in || 0)) : Math.max(0.5, +c.dur || 2.5) }));
  if (proj.outro && proj.outro.on) segs.push({ card: 'outro', dur: 2.6 });
  const total = segs.reduce((s, x) => s + x.dur, 0);
  const frame = (fn) => { fn(); tone(g, W, H, proj.grade); };
  if (rec) rec.start(250);
  if (music) music.start();
  let done = 0;
  for (const s of segs) {
    if (stop.now) break;
    const t0 = performance.now(), dip = (t) => fade ? Math.min(1, t / fade, (s.dur - t) / fade) : 1;
    if (s.card) {
      const C = s.card === 'intro' ? proj.intro : proj.outro;
      while (!stop.now) { const t = (performance.now() - t0) / 1000; if (t >= s.dur) break; card(g, W, H, look, C.title || '', C.sub || '', logo, Math.min(1, t * 2.5)); g.fillStyle = `rgba(0,0,0,${1 - dip(t)})`; g.fillRect(0, 0, W, H); onTime(done + t, total); await tick(); }
    } else if (s.c.kind === 'card') {
      const c = s.c;
      while (!stop.now) { const t = (performance.now() - t0) / 1000; if (t >= s.dur) break; card(g, W, H, look, c.text || '', c.sub || '', c.nologo ? null : logo, Math.min(1, t * 2.5)); g.fillStyle = `rgba(0,0,0,${1 - dip(t)})`; g.fillRect(0, 0, W, H); onTime(done + t, total); await tick(); }
    } else if (s.c.kind === 'ba') {
      // before / after: the "after" photo wipes across the "before" one
      const c = s.c, L = LOOKS[look] || LOOKS.plum;
      while (!stop.now) {
        const t = (performance.now() - t0) / 1000; if (t >= s.dur) break;
        const p = Math.min(1, Math.max(0, (t / s.dur - 0.2) / 0.55)), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, x = W * e;
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        cover(g, c.bm, c.bm.width, c.bm.height, W, H);
        if (c.bm2) { g.save(); g.beginPath(); g.rect(0, 0, x, H); g.clip(); cover(g, c.bm2, c.bm2.width, c.bm2.height, W, H); tone(g, W, H, proj.grade); g.restore(); }
        g.fillStyle = L.a; g.fillRect(x - W * 0.004, 0, W * 0.008, H);
        const tag = (txt, tx, al) => { g.save(); g.font = `800 ${Math.round(W * 0.04)}px ${SANS}`; g.textAlign = al; g.textBaseline = 'top'; g.fillStyle = '#000a'; const w = g.measureText(txt).width + W * 0.04; g.fillRect(al === 'left' ? tx - W * 0.02 : tx - w + W * 0.02, H * 0.06, w, W * 0.065); g.fillStyle = '#fff'; g.fillText(txt, tx, H * 0.06 + W * 0.012); g.restore(); };
        if (x < W * 0.9) tag((c.l1 || 'BEFORE').toUpperCase(), W * 0.95, 'right'); if (x > W * 0.1) tag((c.l2 || 'AFTER').toUpperCase(), W * 0.05, 'left');
        caption(g, W, H, c.text, look, c.pos, Math.min(1, t * 3)); if (proj.logo) logoMark(g, W, H, logo);
        g.fillStyle = `rgba(0,0,0,${1 - dip(t)})`; g.fillRect(0, 0, W, H); onTime(done + t, total); await tick();
      }
    } else if (s.c.kind === 'photo') {
      const c = s.c, mo = c.motion || 'in';
      while (!stop.now) {
        const t = (performance.now() - t0) / 1000; if (t >= s.dur) break; const p = t / s.dur;
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        const z = mo === 'in' ? 1 + 0.1 * p : mo === 'out' ? 1.1 - 0.1 * p : 1.08, px = mo === 'left' ? 0.8 - 1.6 * p : mo === 'right' ? -0.8 + 1.6 * p : 0;
        frame(() => cover(g, c.bm, c.bm.width, c.bm.height, W, H, z, px, 0));
        caption(g, W, H, c.text, look, c.pos, Math.min(1, t * 3)); if (proj.logo) logoMark(g, W, H, logo);
        g.fillStyle = `rgba(0,0,0,${1 - dip(t)})`; g.fillRect(0, 0, W, H); onTime(done + t, total); await tick();
      }
    } else {
      const c = s.c, v = c.el;
      if (!v._src) { v._src = ac.createMediaElementSource(v); v._g = ac.createGain(); v._src.connect(v._g); v._g.connect(out); if (record) v._g.connect(ac.destination); }
      v._g.gain.value = c.mute ? 0 : (proj.origVol ?? 1);
      v.currentTime = c.in || 0; await new Promise(r => { v.onseeked = r; setTimeout(r, 1500); });
      await v.play().catch(() => {});
      const end = (c.out ?? v.duration);
      while (!stop.now) {
        const t = v.currentTime - (c.in || 0); if (v.currentTime >= end - 0.03 || v.ended || t >= s.dur) break;
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        frame(() => cover(g, v, v.videoWidth || W, v.videoHeight || H, W, H));
        caption(g, W, H, c.text, look, c.pos, Math.min(1, t * 3)); if (proj.logo) logoMark(g, W, H, logo);
        g.fillStyle = `rgba(0,0,0,${1 - dip(t)})`; g.fillRect(0, 0, W, H); onTime(done + t, total); await tick();
      }
      v.pause();
    }
    done += s.dur;
  }
  if (music) { try { music._g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.4); } catch {} await sleep(400); music.stop(); }
  let res = null;
  if (rec) { await sleep(150); await new Promise(r => { rec.onstop = r; rec.stop(); }); res = { blob: new Blob(parts, { type: type.split(';')[0] }), type: type.split(';')[0] }; }
  ac.close().catch(() => {});
  onTime(total, total);
  return res;
}

/** A still first frame for the preview (title card, or the first photo). */
export async function stillFrame(canvas, proj) {
  await loadFonts();
  const [W, H] = FORMATS[proj.fmt] || FORMATS['9:16']; canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'); let logo = null; try { logo = await createImageBitmap(await (await fetch('./logo-192.png')).blob()); } catch { /* none */ }
  const c = proj.clips.find(x => x.kind === 'photo' && x.bm);
  if (proj.intro && proj.intro.on) card(g, W, H, proj.look, proj.intro.title || '', proj.intro.sub || '', logo);
  else if (c) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); cover(g, c.bm, c.bm.width, c.bm.height, W, H); tone(g, W, H, proj.grade); caption(g, W, H, c.text, proj.look, c.pos); if (proj.logo) logoMark(g, W, H, logo); }
  else { g.fillStyle = '#111'; g.fillRect(0, 0, W, H); }
}
/* ---------- posts, stories and carousels ---------- */
export const POSTS = [
  ['open', 'Bookings open', 'BOOKINGS OPEN', 'Weddings · Portraits · Events'], ['mini', 'Mini sessions', 'Christmas mini sessions', '20 minutes · 5 edited photos · GH₵ 300'],
  ['deliver', 'Just delivered', 'Just delivered', 'Their gallery is ready 💜'], ['bts', 'Behind the scenes', 'Behind the scenes', ''],
  ['offer', 'Special offer', '20% OFF', 'Book before the end of the month'], ['quote', 'Tagline', 'Your Precious Memories: Our Priority', 'jOsei Media Hub'],
  ['gift', 'Gift vouchers', 'Give a photo session', 'Gift vouchers from GH₵ 200'], ['team', 'Meet the team', 'Meet the team', ''],
];
export const POST_STYLES = [['band', 'Photo with colour band'], ['full', 'Full photo, words on top'], ['frame', 'Framed (border)'], ['split', 'Split: photo and colour'], ['poster', 'Poster (big words)']];
/** Draw a post. o: { fmt, look, style, head, sub, foot, bm (photo or null) } */
export async function drawPost(canvas, o) {
  await loadFonts();
  const [W, H] = FORMATS[o.fmt] || FORMATS['4:5']; canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'), L = LOOKS[o.look] || LOOKS.plum, ink = L.dark ? '#1b1520' : '#fff';
  let logo = null; try { logo = await createImageBitmap(await (await fetch('./logo-192.png')).blob()); } catch { /* none */ }
  const photoAt = (x, y, w, h) => { if (!o.bm) { g.fillStyle = '#d9cde0'; g.fillRect(x, y, w, h); return; } g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); cover(g, o.bm, o.bm.width, o.bm.height, w, h); tone(g, w, h, o.grade); g.restore(); };
  const words = (x, y, w, align = 'center', col = ink, big = 0.09) => {
    g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = col;
    const hs = Math.round(W * big); g.font = L.f.replace('VAR', hs);
    const hl = wrapLines(g, o.head, w); hl.forEach((l, i) => g.fillText(l, x, y + i * hs * 1.1));
    let yy = y + hl.length * hs * 1.1;
    if (o.sub) { g.font = `600 ${Math.round(W * 0.036)}px ${SANS}`; g.fillStyle = L.a === col ? col : (L.dark ? L.a : L.a); wrapLines(g, o.sub, w).forEach((l, i) => g.fillText(l, x, yy + W * 0.02 + i * W * 0.048)); yy += W * 0.07; }
    return yy;
  };
  const foot = (col) => { g.font = `600 ${Math.round(W * 0.026)}px ${SANS}`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(o.foot || '', W / 2, H - W * 0.045); if (logo) g.drawImage(logo, W * 0.045, H - W * 0.045 - W * 0.07, W * 0.08, W * 0.08); };
  g.fillStyle = L.c; g.fillRect(0, 0, W, H);
  if (o.style === 'full' || o.style === 'poster') {
    photoAt(0, 0, W, H);
    const grd = g.createLinearGradient(0, H * 0.35, 0, H); grd.addColorStop(0, '#0000'); grd.addColorStop(1, o.style === 'poster' ? '#000d' : '#000b'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    if (o.style === 'poster') { g.fillStyle = L.c + 'cc'; g.fillRect(0, H * 0.58, W, H * 0.42); if (L.kente) kenteBand(g, 0, H * 0.58, W, W * 0.03); }
    words(W / 2, o.style === 'poster' ? H * 0.68 : H * 0.72, W * 0.84, 'center', '#fff', o.style === 'poster' ? 0.12 : 0.085); foot('#fff');
  } else if (o.style === 'frame') {
    const m = W * 0.07; photoAt(m, m, W - 2 * m, H * 0.66 - m);
    g.strokeStyle = L.a; g.lineWidth = W * 0.004; g.strokeRect(m * 0.5, m * 0.5, W - m, H - m);
    words(W / 2, H * 0.66 + W * 0.11, W * 0.82); foot(ink);
  } else if (o.style === 'split') {
    photoAt(0, 0, W, H * 0.6); if (L.kente) kenteBand(g, 0, H * 0.6, W, W * 0.035);
    words(W / 2, H * 0.6 + W * 0.13, W * 0.84); foot(ink);
  } else { // band
    photoAt(0, 0, W, H);
    const bh = H * 0.3; g.fillStyle = L.c + 'ee'; g.fillRect(0, H - bh, W, bh); if (L.kente) kenteBand(g, 0, H - bh, W, W * 0.025);
    words(W / 2, H - bh + W * 0.12, W * 0.84); foot(ink);
  }
  return canvas;
}

/* ---------- captions ---------- */
export const CAPTION_KINDS = {
  wedding: { n: 'Wedding', tags: '#BolgaWeddings #GhanaWeddings #NorthernGhanaWeddings #UpperEastRegion #WeddingPhotographyGhana #GhanaianBride #TraditionalWedding #Bolgatanga #jOseiMediaHub',
    t: ['{name}, what a day! 💍 Every smile, every dance, every tear of joy, kept forever. Thank you for trusting us with your story.', 'Love in {place} 💜 {name}, your wedding was pure joy from start to finish. Here is a little taste of the day.', 'Two families, one beautiful day. Congratulations {name}! 🎉 Full gallery delivered.'] },
  birthday: { n: 'Birthday', tags: '#BirthdayShoot #BirthdayPhotoshoot #GhanaPhotographer #BolgaPhotographer #Bolgatanga #CelebrateLife #jOseiMediaHub',
    t: ['Another year, another level ✨ Happy birthday {name}! Here are a few favourites from the shoot.', '{name} came to slay and did exactly that 🎂📸', 'Birthday energy! 🎉 Thank you {name} for celebrating with us. Book your birthday shoot: link in bio.'] },
  family: { n: 'Family / baby', tags: '#FamilyPhotography #FamilyPortraits #NewbornGhana #NamingCeremony #Outdooring #BolgaPhotographer #NorthernGhana #jOseiMediaHub',
    t: ['Family is everything 💜 Thank you {name} for letting us capture these moments.', 'Tiny hands, big love 👶 Welcome to the world, little one! Congratulations {name}.', 'Some moments are too precious to forget. A beautiful session with the {name} family.'] },
  portrait: { n: 'Portrait / professional', tags: '#PortraitPhotography #Headshots #ProfessionalPhotos #GhanaCreatives #BolgaPhotographer #PersonalBranding #jOseiMediaHub',
    t: ['Confidence looks good on you, {name} 🔥', 'A great profile photo opens doors. Fresh headshots for {name}: book yours, link in bio.', 'Clean, sharp, professional. Studio session with {name} 📸'] },
  event: { n: 'Event / corporate', tags: '#EventPhotography #CorporateEvents #NGOGhana #ConferencePhotography #UpperEast #Bolgatanga #DocumentaryPhotography #jOseiMediaHub',
    t: ['Highlights from {name} in {place}. Proud to document the work that moves our communities forward.', 'Behind every good event is a team that cares. Thank you {name} for having us 📸🎥', 'From the stage to the crowd: the full story of {name}, delivered.'] },
  promo: { n: 'Offer / mini sessions', tags: '#MiniSessions #PhotoshootGhana #BolgaPhotographer #BookNow #Bolgatanga #GhanaPhotography #jOseiMediaHub',
    t: ['📢 Mini sessions are open! 20 minutes, beautiful photos, special price. Few slots only, book now: link in bio.', 'Looking for a gift that lasts? 🎁 Give a photo session. Gift vouchers available now.', 'Bookings are open for {month} 📅 Weddings, portraits, families, events. Send us a message to book your date.'] },
  bts: { n: 'Behind the scenes', tags: '#BehindTheScenes #BTS #PhotographerLife #CreativeProcess #GhanaCreatives #Bolgatanga #jOseiMediaHub',
    t: ['What you don’t see 👀 A little behind the scenes from {place}.', 'The work before the magic ✨ BTS from our latest shoot.', 'Lights, laughs and a lot of walking 😅 Behind the scenes with the team.'] },
  review: { n: 'Client review', tags: '#ClientLove #HappyClients #Testimonial #BolgaPhotographer #GhanaPhotography #jOseiMediaHub',
    t: ['Words like these keep us going 💜 Thank you {name}!', 'Client love ❤️ “{quote}” — {name}', 'Nothing makes us happier than happy clients. Thank you {name} for the kind words!'] },
};
export const PLAN = [['Monday', 'Behind the scenes', 'A short clip or photo of the team at work.'], ['Tuesday', 'Tip', 'How to prepare for a shoot: what to wear, best time of day.'], ['Wednesday', 'Reel', 'A 15–30 second reel from a recent shoot, with music.'], ['Thursday', 'Client story', 'A review image or a quote from a happy client.'], ['Friday', 'Just delivered', 'A carousel of favourites from a delivered gallery (ask the client first).'], ['Saturday', 'Live / Stories', 'Stories from the day’s shoot.'], ['Sunday', 'Offer or booking reminder', 'Mini sessions, gift vouchers or open dates.']];
export function captionsFor(kind, v) {
  const K = CAPTION_KINDS[kind] || CAPTION_KINDS.wedding, month = new Date().toLocaleDateString('en-GB', { month: 'long' });
  return K.t.map(s => s.replace(/\{name\}/g, v.name || 'our clients').replace(/\{place\}/g, v.place || 'Bolgatanga').replace(/\{quote\}/g, v.quote || 'Amazing work!').replace(/\{month\}/g, month)).map(s => `${s}${v.extra ? '\n\n' + v.extra : ''}\n\n${v.cta || 'Book your session: link in bio or WhatsApp us.'}\n.\n${K.tags}${v.handle ? ' @' + v.handle.replace(/^@/, '') : ''}`);
}
export { loadPhoto };
