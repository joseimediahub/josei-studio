// Instant reels (like CloudSpot's): a 9:16 video for Instagram, TikTok and WhatsApp Status, made from gallery photos
// right here on the phone or computer. Each photo drifts slowly (Ken Burns), with a title card first, the studio's
// name last and the music the photographer picks. Recorded with MediaRecorder: MP4 where the browser can, else WebM.

const W = 1080, H = 1920, FPS = 30;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pickType = () => ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
export const canMakeReel = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && pickType());

const load = url => fetch(url, { mode: 'cors' }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(() => null);

const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
// photo i drifts in one of four directions, zooming 8%
function drawPhoto(g, bm, i, t, alpha = 1) {
  const k0 = Math.max(W / bm.width, H / bm.height), zoomIn = i % 2 === 0, z = 1 + 0.08 * (zoomIn ? t : 1 - t);
  const dw = bm.width * k0 * z, dh = bm.height * k0 * z, dir = [[-1, 0], [1, 0], [0, -1], [0, 1]][i % 4];
  const sx = (W - dw) / 2 + dir[0] * (dw - W) / 2 * (t - 0.5), sy = (H - dh) / 2 + dir[1] * (dh - H) / 2 * (t - 0.5);
  g.globalAlpha = alpha; g.drawImage(bm, sx, sy, dw, dh); g.globalAlpha = 1;
}
function card(g, lines, bg, t) {
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const a = ease(Math.min(1, t * 2.5)); g.globalAlpha = a;
  lines.forEach(([txt, size, weight, y]) => { g.font = `${weight} ${size}px Poppins, system-ui, sans-serif`; wrap(g, txt, W / 2, H / 2 + y + (1 - a) * 30, W - 160, size * 1.2); });
  g.globalAlpha = 1;
}
function wrap(g, text, x, y, max, lh) {
  const words = String(text || '').split(/\s+/), rows = []; let row = '';
  for (const w of words) { const tryRow = row ? row + ' ' + w : w; if (g.measureText(tryRow).width > max && row) { rows.push(row); row = w; } else row = tryRow; }
  if (row) rows.push(row);
  rows.forEach((r, i) => g.fillText(r, x, y + (i - (rows.length - 1) / 2) * lh));
}

/**
 * urls: photo addresses. opts: { title, sub, end, endSub, secs, color, music: File|null, onProgress(0..1) }.
 * Returns { blob, type, skipped }.
 */
export async function makeReel(urls, opts = {}) {
  const type = pickType(); if (!type) throw new Error('This browser cannot make videos. Try Chrome on Android or a computer.');
  const secs = Math.max(1.2, Math.min(6, +opts.secs || 2.5)), color = opts.color || '#3b1145', prog = opts.onProgress || (() => {});
  const bms = []; let skipped = 0;
  for (let i = 0; i < urls.length; i++) { const b = await load(urls[i]); if (b) bms.push(b); else skipped++; prog(0.25 * (i + 1) / urls.length); }
  if (!bms.length) throw new Error('The photos could not be loaded. Check they are shared, then try again.');

  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const stream = c.captureStream(FPS);
  let ac = null, src = null;
  if (opts.music) {
    ac = new AudioContext();
    const buf = await ac.decodeAudioData(await opts.music.arrayBuffer()).catch(() => null);
    if (buf) {
      const dest = ac.createMediaStreamDestination(), gain = ac.createGain();
      src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); gain.connect(dest);
      dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
      src._gain = gain;
    }
  }
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
  const parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(r => rec.onstop = r);

  const intro = opts.title ? 2.2 : 0, outro = opts.end ? 2.4 : 0, fade = 0.45;
  const total = intro + bms.length * secs + outro;
  // first frame before recording starts
  if (intro) card(g, [[opts.title, 84, 700, -40], [opts.sub || '', 42, 400, 70]], color, 0); else drawPhoto(g, bms[0], 0, 0);
  rec.start(250);
  if (src) { src.start(); src._gain.gain.setValueAtTime(0, ac.currentTime); src._gain.gain.linearRampToValueAtTime(1, ac.currentTime + 1); src._gain.gain.setValueAtTime(1, ac.currentTime + Math.max(1, total - 1.5)); src._gain.gain.linearRampToValueAtTime(0, ac.currentTime + total); }
  const t0 = performance.now();
  for (;;) {
    const now = (performance.now() - t0) / 1000;
    if (now >= total) break;
    if (now < intro) card(g, [[opts.title, 84, 700, -40], [opts.sub || '', 42, 400, 70]], color, now / intro);
    else if (now < intro + bms.length * secs) {
      const p = now - intro, i = Math.min(bms.length - 1, Math.floor(p / secs)), t = (p - i * secs) / secs;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      drawPhoto(g, bms[i], i, t);
      const into = p - i * secs; // cross-fade from the previous photo (or the title card)
      if (into < fade) { if (i > 0) drawPhoto(g, bms[i - 1], i - 1, 1, 1 - into / fade); else if (intro) { g.globalAlpha = 1 - into / fade; g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
    } else {
      const q = (now - intro - bms.length * secs) / outro;
      card(g, [[opts.end, 70, 700, -30], [opts.endSub || '', 38, 400, 60]], color, q);
      if (q < fade / outro) drawPhoto(g, bms[bms.length - 1], bms.length - 1, 1, 1 - q * outro / fade);
    }
    prog(0.25 + 0.75 * now / total);
    await sleep(1000 / FPS / 2);
  }
  await sleep(200); rec.stop(); await done;
  try { src && src.stop(); ac && ac.close(); } catch {}
  stream.getTracks().forEach(t => t.stop());
  prog(1);
  return { blob: new Blob(parts, { type: type.split(';')[0] }), type: type.split(';')[0], skipped };
}
