// Google Drive from the browser: connect once (admin), then upload photos straight into George's Drive.
// Each gallery is a folder inside "jOsei Studio Galleries", shared as "anyone with the link can view",
// so clients' phones load the photos directly from Google.
const API = 'https://www.googleapis.com/drive/v3';
const UP = 'https://www.googleapis.com/upload/drive/v3';

/** Photo addresses (work for files shared "anyone with the link"). */
export const thumb = (id, w = 800) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
export const full = id => `https://lh3.googleusercontent.com/d/${id}=w2400`;
export const download = id => `https://drive.google.com/uc?export=download&id=${id}`;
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
/** Put a booking on George's Google Calendar (or take it off when cancelled). */
export const calSync = (store, b) => fn(store, { action: 'cal', b });
export const paySave = (store, secret) => fn(store, { action: 'paystack', secret });
export const payOff = store => fn(store, { action: 'off-paystack' });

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

/** Upload one file (resumable, so big photos work). onProgress(0..1). Returns {id, n, w, h}. */
export async function uploadFile(store, folderId, file, onProgress) {
  const start = await call(store, `${UP}/files?uploadType=resumable&fields=id,name,imageMediaMetadata(width,height)`, {
    method: 'POST', headers: { 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': file.type || 'image/jpeg', 'x-upload-content-length': String(file.size) },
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
  const im = meta.imageMediaMetadata || {};
  return { id: meta.id, n: meta.name || file.name, w: im.width || 0, h: im.height || 0 };
}

/** Upload many files, 3 at a time. onEach(done, total, result|error, file). Returns results in name order. */
export async function uploadMany(store, folderId, files, onEach, onBytes) {
  const list = [...files].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name));
  const out = [], prog = new Map();
  let i = 0, done = 0;
  const total = list.length, bytes = list.reduce((s, f) => s + f.size, 0) || 1;
  const report = () => onBytes && onBytes([...prog.entries()].reduce((s, [f, p]) => s + f.size * p, 0) / bytes);
  async function worker() {
    while (i < list.length) {
      const f = list[i++];
      let res = null, err = null;
      for (let attempt = 0; attempt < 3 && !res; attempt++) {
        try { res = await uploadFile(store, folderId, f, p => { prog.set(f, p); report(); }); } catch (e) { err = e; await new Promise(r => setTimeout(r, 1500 * (attempt + 1))); }
      }
      prog.set(f, 1); report(); done++;
      if (res) out.push(res);
      onEach && onEach(done, total, res || err, f);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return out.sort((a, b) => a.n.localeCompare(b.n, undefined, { numeric: true }));
}
