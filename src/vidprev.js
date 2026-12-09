// Video previews made on the team's device while uploading: a still for the poster and a short,
// smaller, watermarked clip (first 30 seconds) that clients see while the balance is unpaid.
// The full video's Drive id is only handed out after payment, so the preview is all they can get.
export const isVideoFile = f => /^video\//.test(f.type) || /\.(mp4|m4v|mov|webm)$/i.test(f.name);

const wait = (el, ev, ms) => new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('This video could not be read on this device.')), ms);
  el.addEventListener(ev, () => { clearTimeout(t); res(); }, { once: true });
  el.addEventListener('error', () => { clearTimeout(t); rej(new Error('This video could not be read on this device.')); }, { once: true });
});
const recType = () => ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';

function stamp(ctx, w, h, text) {
  ctx.save();
  const fs = Math.max(14, Math.round(w / 22));
  ctx.font = `600 ${fs}px Poppins, Arial, sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
  ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 9);
  const step = ctx.measureText(text).width + fs * 2.5, row = fs * 3.2;
  for (let k = 0, y = -h; y < h; y += row, k++) for (let x = -w - (k % 2 ? step / 2 : 0); x < w; x += step) { ctx.fillText(text, x, y); ctx.strokeText(text, x, y); }
  ctx.restore();
  ctx.save();
  ctx.font = `700 ${Math.round(fs * 0.8)}px Poppins, Arial, sans-serif`;
  const label = 'PREVIEW', tw = ctx.measureText(label).width, pad = fs * 0.4;
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(pad, pad, tw + pad * 2, fs * 1.2);
  ctx.fillStyle = '#fff'; ctx.fillText(label, pad * 2, pad + fs * 0.9);
  ctx.restore();
}

/**
 * Make { poster: Blob (jpeg), preview: Blob|null, w, h, dur } from a video File.
 * The preview plays in real time while it records (about `secs` seconds); onProgress(0..1).
 */
export async function videoPreview(file, { secs = 30, wm = 'Preview', maxW = 854, onProgress } = {}) {
  const url = URL.createObjectURL(file);
  const v = document.createElement('video');
  v.src = url; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
  try {
    await wait(v, 'loadeddata', 30000);
    const w0 = v.videoWidth, h0 = v.videoHeight, dur = isFinite(v.duration) ? v.duration : 0;
    if (!w0 || !h0) throw new Error('This video could not be read on this device.');
    // poster: a frame a little way in (the first frame is often black)
    v.currentTime = Math.min(1.5, dur / 4 || 0);
    await wait(v, 'seeked', 15000);
    const pw = Math.min(1280, w0), ph = Math.round(h0 * pw / w0);
    const pc = document.createElement('canvas'); pc.width = pw; pc.height = ph;
    pc.getContext('2d').drawImage(v, 0, 0, pw, ph);
    const poster = await new Promise(r => pc.toBlob(r, 'image/jpeg', 0.85));

    let preview = null;
    const type = recType();
    if (type && HTMLCanvasElement.prototype.captureStream) {
      const cw = Math.min(maxW, w0) & ~1, ch = Math.round(h0 * cw / w0) & ~1;
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const ctx = c.getContext('2d');
      const stream = c.captureStream(30);
      // Sound: route the video's audio into the recording (not to the speakers). Skipped if the browser blocks it.
      let ac = null;
      try {
        ac = new AudioContext();
        if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 800))]);
        if (ac.state === 'running') { const dest = ac.createMediaStreamDestination(); ac.createMediaElementSource(v).connect(dest); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); }
        else { ac.close(); ac = null; }
      } catch { ac = null; }
      v.muted = !ac;
      v.currentTime = 0; await wait(v, 'seeked', 15000);
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_200_000, audioBitsPerSecond: 96_000 });
      const parts = [];
      rec.ondataavailable = e => e.data && e.data.size && parts.push(e.data);
      const stopped = new Promise(r => { rec.onstop = r; });
      const end = Math.min(secs, dur || secs);
      const draw = () => { ctx.drawImage(v, 0, 0, cw, ch); stamp(ctx, cw, ch, wm); };
      draw();
      rec.start(1000);
      try { await v.play(); } catch { v.muted = true; await v.play(); }
      // setInterval keeps drawing even when the tab is in the background (slower, but it does not freeze)
      const timer = setInterval(() => { draw(); onProgress && onProgress(Math.min(1, v.currentTime / end)); if (v.currentTime >= end || v.ended) { clearInterval(timer); v.pause(); if (rec.state !== 'inactive') rec.stop(); } }, 33);
      const guard = setTimeout(() => { clearInterval(timer); if (rec.state !== 'inactive') rec.stop(); }, (end + 30) * 1000);
      await stopped; clearTimeout(guard);
      if (ac) ac.close().catch(() => {});
      if (parts.length) preview = new Blob(parts, { type: type.split(';')[0] });
    }
    return { poster, preview, w: w0, h: h0, dur: Math.round(dur) };
  } finally {
    v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url);
  }
}
