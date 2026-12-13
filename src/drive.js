import { getConfig } from './store.js';
import { takenISO } from './gsort.js';
// Google Drive from the browser: connect once (admin), then upload photos straight into George's Drive.
// Each gallery is a folder inside "jOsei Studio Galleries", shared as "anyone with the link can view",
// so clients' phones load the photos directly from Google.
const API = 'https://www.googleapis.com/drive/v3';
const UP = 'https://www.googleapis.com/upload/drive/v3';

/** Photo addresses (work for files shared "anyone with the link"). */
export const thumb = (id, w = 800) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
export const full = id => `https://lh3.googleusercontent.com/d/${id}=w2400`;
export const download = id => `https://drive.google.com/uc?export=download&id=${id}`;
/** Drive's own player (streams any size, adapts to the connection). Works for files shared "anyone with the link". */
export const videoPlayer = id => `https://drive.google.com/file/d/${id}/preview`;
/** Download a big video without Drive's "can't scan for viruses" stop page. */
export const videoDownload = id => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
export const folderUrl = id => `https://drive.google.com/drive/folders/${id}`;

let gis = null;
export function loadGIS() {
  if (gis) return gis;
  gis = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(window.google); s.onerror = () => { gis = null; rej(new Error('Could not reach Google. Check the internet and try again.')); };
    document.head.appendChild(s);
  });
  return gis;
}

/** Ask the studio-drive function. */
export const promoSend = (store, body) => fn(store, { action: 'promo', ...body });
async function fn(store, body) {
  const { data, error } = await store.sb.functions.invoke('studio-drive', { body });
  if (error) { let m = error.message; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch { /* keep */ } throw new Error(m); }
  return data;
}
export const driveStatus = store => fn(store, { action: 'status' });
export const driveConfig = (store, clientId, secret) => fn(store, { action: 'config', clientId, secret });
export const driveDisconnect = store => fn(store, { action: 'disconnect' });
export const smsSave = (store, key, sender, test) => fn(store, { action: 'sms', key, sender, test });
export const smsOff = store => fn(store, { action: 'off-sms' });
export const socialFn = (store, action, body = {}) => fn(store, { action, ...body });
/** Put a booking on George's Google Calendar (or take it off when cancelled). */
export const calSync = (store, b) => fn(store, { action: 'cal', b });
export const paySave = (store, secret) => fn(store, { action: 'paystack', secret });
export const payOff = store => fn(store, { action: 'off-paystack' });

/* ---------- posting a finished video (Social media → Post a video) ---------- */
export const postStart = (store, body) => fn(store, { action: 'post', ...body });
/** One piece of the video, sent as raw bytes; the server passes it on to Facebook, TikTok or YouTube. */
export async function postChunk(store, up, start, blob) {
  const { url, anonKey } = getConfig(), { data: { session } } = await store.sb.auth.getSession();
  const r = await fetch(`${url}/functions/v1/studio-drive?action=chunk&up=${encodeURIComponent(up)}&start=${start}`, {
    method: 'POST', headers: { apikey: anonKey, authorization: 'Bearer ' + (session ? session.access_token : ''), 'content-type': 'application/octet-stream' }, body: blob });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || `The upload stopped (${r.status}).`), { status: r.status });
  return j;
}
/** Admin: Google's pop-up asking to upload to YouTube; the server keeps that access apart from Drive's. */
export async function ytPostConnect(store, clientId) {
  const google = await loadGIS();
  const code = await new Promise((res, rej) => {
    google.accounts.oauth2.initCodeClient({
      client_id: clientId, scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly', ux_mode: 'popup',
      callback: r => (r.error ? rej(new Error(r.error_description || r.error)) : res(r.code)),
      error_callback: e => rej(new Error(e && e.type === 'popup_closed' ? 'The Google window was closed.' : (e && e.message) || 'Google sign-in failed')),
    }).requestCode();
  });
  return fn(store, { action: 'ytconnect', code });
}

/** Admin: open Google's consent pop-up and hand the code to the server, which keeps long-term access. */
export async function driveConnect(store, clientId) {
  const google = await loadGIS();
  const code = await new Promise((res, rej) => {
    const c = google.accounts.oauth2.initCodeClient({
      client_id: clientId, scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/calendar.events', ux_mode: 'popup',
      callback: r => (r.error ? rej(new Error(r.error_description || r.error)) : res(r.code)),
      error_callback: e => rej(new Error(e && e.type === 'popup_closed' ? 'The Google window was closed.' : (e && e.message) || 'Google sign-in failed')),
    });
    c.requestCode();
  });
  return fn(store, { action: 'connect', code });
}

/* ---------- token for uploads ---------- */
let tok = null;
async function token(store) {
  if (tok && Date.now() < tok.expires - 60_000) return tok;
  tok = await fn(store, { action: 'token' });
  return tok;
}
async function call(store, url, opts = {}, retry = true) {
  const t = await token(store);
  const r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), authorization: 'Bearer ' + t.token } });
  if (r.status === 401 && retry) { tok = null; return call(store, url, opts, false); }
  if (!r.ok) { let m = r.statusText; try { const j = await r.json(); m = (j.error && j.error.message) || m; } catch { /* keep */ } throw new Error('Google Drive: ' + m); }
  return r;
}

/** Make the folder for a gallery (shared view-only by link). Returns its id. */
/** A photo's bytes through the Drive API (used when Google's image server is busy). */
export async function driveBlob(store, id) {
  const r = await call(store, `https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
  if (!r.ok) throw new Error('Drive said ' + r.status);
  return r.blob();
}

export async function makeFolder(store, name) {
  const t = await token(store);
  const r = await call(store, `${API}/files?fields=id`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [t.root] }) });
  const { id } = await r.json();
  await call(store, `${API}/files/${id}/permissions?sendNotificationEmail=false`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });
  return id;
}
export async function renameFolder(store, id, name) {
  await call(store, `${API}/files/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) });
}
/** Move a photo to Drive's bin (recoverable for 30 days). */
export async function trashFile(store, id) {
  await call(store, `${API}/files/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
}

/** Upload one file (resumable, so big photos work). onProgress(0..1). Returns {id, n, w, h, u (uploaded), t (taken, photos only)}. */
export async function uploadFile(store, folderId, file, onProgress) {
  const start = await call(store, `${UP}/files?uploadType=resumable&fields=id,name,createdTime,imageMediaMetadata(width,height,time),videoMediaMetadata(width,height)`, {
    method: 'POST', headers: { 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': file.type || ({ mov: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm' })[(file.name.split('.').pop() || '').toLowerCase()] || 'image/jpeg', 'x-upload-content-length': String(file.size) },
    body: JSON.stringify({ name: file.name, parents: [folderId] }),
  });
  const loc = start.headers.get('location');
  if (!loc) throw new Error('Google Drive did not accept the upload.');
  // Send the file in pieces. If the connection drops, ask Google how much arrived and carry on from there
  // instead of starting again (slow or unstable networks), waiting for the internet to come back.
  const CH = 8 * 1024 * 1024, size = file.size;
  const put = (from, to) => new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('PUT', loc);
    if (to > from) x.setRequestHeader('content-range', `bytes ${from}-${to - 1}/${size}`); else x.setRequestHeader('content-range', `bytes */${size}`);
    x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(Math.min(1, (from + e.loaded) / (size || 1)));
    x.onload = () => res(x);
    x.onerror = () => rej(new Error('Upload stopped. Check the internet.'));
    x.send(to > from ? file.slice(from, to) : null);
  });
  const sent = x => { const r = x.getResponseHeader('range'); return r ? +r.split('-')[1] + 1 : 0; };
  const online = () => (navigator.onLine ? Promise.resolve() : new Promise(r => window.addEventListener('online', r, { once: true })));
  let at = 0, meta = null, fails = 0;
  while (!meta) {
    try {
      const to = Math.min(size, at + CH), x = await put(at, to);
      if (x.status >= 200 && x.status < 300) { meta = JSON.parse(x.responseText); break; }
      // 308 = piece stored; Range says how much Google has (if the browser can't read it, the whole piece arrived)
      if (x.status === 308) { const got = sent(x); at = got > at ? got : to; fails = 0; onProgress && onProgress(at / (size || 1)); continue; }
      if (x.status === 404 || x.status === 410) throw new Error('Google ended this upload. Please add the photo again.');
      throw new Error('Upload failed (' + x.status + ')');
    } catch (e) {
      if (/ended this upload|Upload failed \(4/.test(e.message) || ++fails > 8) throw e;
      await online(); await new Promise(r => setTimeout(r, Math.min(20000, 1500 * 2 ** (fails - 1))));
      try { const q = await put(0, 0); if (q.status >= 200 && q.status < 300) { meta = JSON.parse(q.responseText); break; } if (q.status === 308) at = sent(q); } catch { /* still offline: try again */ }
    }
  }
  const im = meta.imageMediaMetadata || meta.videoMediaMetadata || {};
  const out = { id: meta.id, n: meta.name || file.name, w: im.width || 0, h: im.height || 0, u: meta.createdTime || new Date().toISOString() };
  const t = takenISO((meta.imageMediaMetadata || {}).time); if (t) out.t = t;
  return out;
}

/** Upload and taken dates of every file in a gallery folder, for photos saved before the app kept them. Map id → { u, t }. */
export async function folderDates(store, folderId) {
  const out = new Map(); let page = '';
  do {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const r = await call(store, `${API}/files?q=${q}&pageSize=1000&fields=nextPageToken,files(id,createdTime,imageMediaMetadata(time))${page ? '&pageToken=' + page : ''}`);
    const j = await r.json();
    for (const x of j.files || []) out.set(x.id, { u: x.createdTime || '', t: takenISO((x.imageMediaMetadata || {}).time) });
    page = j.nextPageToken || '';
  } while (page);
  return out;
}

/**
 * Upload a video: first a poster still and a 30-second watermarked preview are made on this device,
 * then the video and both extras go to Drive. Returns {id, n, w, h, v: 1, dur, po, pv}.
 * If this device cannot read the video (e.g. some iPhone .mov files on Windows), it still uploads, without a preview.
 */
export async function uploadVideo(store, folderId, file, onProgress, opts = {}) {
  const base = file.name.replace(/\.[^.]+$/, '');
  let made = null;
  try { const { videoPreview } = await import('./vidprev.js'); made = await videoPreview(file, { wm: opts.wm || 'Preview', onProgress: p => onProgress && onProgress(p * 0.25) }); } catch (e) { console.warn('No preview for', file.name, e); }
  const res = await uploadFile(store, folderId, file, p => onProgress && onProgress(0.25 + p * 0.7));
  const out = { ...res, v: 1, w: res.w || (made && made.w) || 0, h: res.h || (made && made.h) || 0, dur: made ? made.dur : 0, po: '', pv: '' };
  if (made && made.poster) try { out.po = (await uploadFile(store, folderId, new File([made.poster], base + ' (poster).jpg', { type: 'image/jpeg' }))).id; } catch { /* poster is optional */ }
  if (made && made.preview) try { out.pv = (await uploadFile(store, folderId, new File([made.preview], base + ' (preview).' + (/mp4/.test(made.preview.type) ? 'mp4' : 'webm'), { type: made.preview.type }))).id; } catch { /* preview is optional */ }
  onProgress && onProgress(1);
  return out;
}
const isVid = f => /^video\//.test(f.type) || /\.(mp4|m4v|mov|webm)$/i.test(f.name);

/** Upload many files (photos and videos), 3 at a time. onEach(done, total, result|error, file). Returns results in name order. */
export async function uploadMany(store, folderId, files, onEach, onBytes, opts = {}) {
  const list = [...files].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name) || isVid(f));
  const out = [], prog = new Map();
  let i = 0, done = 0;
  const total = list.length, bytes = list.reduce((s, f) => s + f.size, 0) || 1;
  const report = () => onBytes && onBytes([...prog.entries()].reduce((s, [f, p]) => s + f.size * p, 0) / bytes);
  async function worker() {
    while (i < list.length) {
      const f = list[i++];
      let res = null, err = null;
      for (let attempt = 0; attempt < 3 && !res; attempt++) {
        try { const on = p => { prog.set(f, p); report(); opts.onFile && opts.onFile(f, p); }; res = isVid(f) ? await uploadVideo(store, folderId, f, on, opts) : await uploadFile(store, folderId, f, on); } catch (e) { err = e; await new Promise(r => setTimeout(r, 1500 * (attempt + 1))); }
      }
      prog.set(f, 1); report(); done++;
      if (res) out.push(res);
      onEach && onEach(done, total, res || err, f);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return out.sort((a, b) => a.n.localeCompare(b.n, undefined, { numeric: true }));
}

/** Google Drive space: { used, limit } in bytes (limit 0 = unlimited). */
export async function driveQuota(store) {
  const r = await call(store, 'https://www.googleapis.com/drive/v3/about?fields=storageQuota');
  const q = (await r.json()).storageQuota || {};
  return { used: +q.usage || 0, limit: +q.limit || 0 };
}
