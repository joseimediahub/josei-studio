// A finger/mouse signature box and a QR scanner for gear labels.
// Signatures are kept as small PNG pictures (data: links) on the record they sign.

/** Turn a <canvas> into a signature pad. Returns { empty(), png(), clear() }. */
export function signPad(cv) {
  const r = window.devicePixelRatio || 1, w = cv.clientWidth || 300, h = cv.clientHeight || 110;
  cv.width = w * r; cv.height = h * r;
  const g = cv.getContext('2d'); g.scale(r, r); g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1b1520';
  let down = false, drawn = false, last = null;
  const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { down = true; last = at(e); cv.setPointerCapture(e.pointerId); g.beginPath(); g.arc(last[0], last[1], 1, 0, 7); g.fill(); drawn = true; });
  cv.addEventListener('pointermove', e => { if (!down) return; const p = at(e); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; drawn = true; });
  const up = () => { down = false; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return {
    empty: () => !drawn,
    clear: () => { g.clearRect(0, 0, w, h); drawn = false; },
    // a small copy, so a record with two signatures stays light
    png: () => { if (!drawn) return ''; const s = document.createElement('canvas'); s.width = 300; s.height = Math.round(300 * h / w); const sg = s.getContext('2d'); sg.fillStyle = '#fff'; sg.fillRect(0, 0, s.width, s.height); sg.drawImage(cv, 0, 0, s.width, s.height); return s.toDataURL('image/png'); },
  };
}

/** Can this browser read QR codes from the camera? (Chrome on Android, Edge, some others.) */
export const canScan = () => 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

/**
 * Read QR codes from the back camera into `video`, calling onCode(text) for each new code.
 * Returns stop(). Throws if the camera can't be opened.
 */
export async function startScan(video, onCode) {
  const det = new window.BarcodeDetector({ formats: ['qr_code'] });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  video.srcObject = stream; video.setAttribute('playsinline', ''); video.muted = true; await video.play();
  let on = true, lastCode = '', lastAt = 0;
  const tick = async () => {
    if (!on) return;
    try {
      const got = await det.detect(video);
      for (const c of got) { const t = c.rawValue; if (t && (t !== lastCode || Date.now() - lastAt > 2500)) { lastCode = t; lastAt = Date.now(); onCode(t); } }
    } catch { /* frame not ready */ }
    setTimeout(tick, 250);
  };
  tick();
  return () => { on = false; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; };
}

/** The record id inside a scanned label link (…#eq/<id> or …#card/<id>), or the text itself. */
export const scannedId = t => { const m = /#(?:eq|card)\/([\w-]+)/.exec(String(t)); return m ? m[1] : String(t).trim(); };
