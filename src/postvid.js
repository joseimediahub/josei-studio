// Post a finished video (Social media → Post a video): pick it from this device or from a folder on this computer,
// check it for each platform (shape, length, size, sound, best cover frame), choose a caption, then send it to the
// Facebook Page, the TikTok inbox (as a draft) and YouTube. Instagram is shared by hand (Meta blocks the app).
import { CAPTION_KINDS, captionsFor } from './content.js';
import { postStart, postChunk } from './drive.js';
import { esc } from './ui.js';
import { ask } from './ask.js';

const VIDEO_RE = /\.(mp4|mov|m4v|webm)$/i;
const MIME = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
const st = { file: null, url: '', info: null, frames: [], cover: -1, dir: null, list: [], busy: false };

/* ---------- pure checks (tested) ---------- */
export const fmtSize = b => (b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : (b / 1e6).toFixed(b >= 1e8 ? 0 : 1) + ' MB');
export const fmtDur = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
export function shapeOf(w, h) {
  const r = w / h;
  return r < 0.65 ? ['9:16', 'tall'] : r < 0.9 ? ['4:5', 'portrait'] : r < 1.15 ? ['1:1', 'square'] : ['16:9', 'wide'];
}
/**
 * info: { dur (s), w, h, size (bytes), sound: { rms, peak } (dBFS) | null | undefined (not checked) }
 * → { fbReel, ytShort, notes: [[platform, 'ok'|'warn'|'bad', text]] }
 */
export function videoChecks({ dur, w, h, size, sound }) {
  const tall = h > w * 1.2, square = !tall && w <= h * 1.15, notes = [];
  const fbReel = tall && dur >= 3 && dur <= 90, ytShort = (tall || square) && dur <= 180;
  notes.push(['Facebook', 'ok', fbReel ? 'Goes up as a Reel.' : tall && dur > 90 ? 'Longer than 90 seconds, so it goes up as a normal Facebook video, not a Reel.' : 'Goes up as a Facebook video.']);
  notes.push(['Instagram', dur > 180 ? 'bad' : tall ? 'ok' : 'warn', dur > 180 ? 'Instagram Reels must be 3 minutes or less. Trim it first.' : tall ? 'Fits a Reel.' : 'Not vertical: it shows small on Reels. 9:16 is best.']);
  notes.push(['TikTok', dur > 600 ? 'warn' : tall ? 'ok' : 'warn', dur > 600 ? 'Over 10 minutes: TikTok may refuse it from other apps.' : tall ? 'Fits TikTok.' : 'Not vertical: it shows with black bars on TikTok.']);
  notes.push(['YouTube', 'ok', ytShort ? 'Becomes a YouTube Short.' : 'Goes up as a normal YouTube video.']);
  if (Math.min(w, h) < 720) notes.push(['Quality', 'warn', `Low resolution (${w}×${h}). Export at 1080p if you can.`]);
  if (size >= 4e9) notes.push(['Size', 'bad', 'Bigger than 4 GB: export a smaller file.']);
  else if (size > 1e9) notes.push(['Size', 'warn', `Big file (${fmtSize(size)}): posting will take a while and use a lot of data.`]);
  if (tall && dur > 60) notes.push(['Length', 'warn', 'Short reels (7 to 30 seconds) usually get the most views.']);
  if (sound === null) notes.push(['Sound', 'warn', 'No sound in this video. Add music in TikTok or Instagram, or it may get fewer views.']);
  else if (sound) {
    if (sound.rms < -32) notes.push(['Sound', 'warn', 'The sound is very quiet. Turn it up when you export.']);
    else if (sound.peak > -0.1) notes.push(['Sound', 'warn', 'The sound touches the top: it may crackle on phones.']);
    else notes.push(['Sound', 'ok', 'Sound level is good.']);
  }
  return { fbReel, ytShort, notes };
}
/** A caption kind from the file name (wedding, birthday…). */
export function kindFromName(name) {
  const n = String(name || '').toLowerCase();
  return /wed|bride|marri|engage|proposal/.test(n) ? 'wedding' : /birth|bday/.test(n) ? 'birthday' : /baby|naming|family|outdoor/.test(n) ? 'family'
    : /bts|behind/.test(n) ? 'bts' : /promo|offer|mini/.test(n) ? 'promo' : /review|testimon/.test(n) ? 'review' : /event|conf|ngo|launch|summit/.test(n) ? 'event' : /portrait|headshot/.test(n) ? 'portrait' : 'wedding';
}

/* ---------- the folder on this computer (kept between visits; the browser asks once each visit) ---------- */
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('josei-post', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function kv(key, val) {
  const db = await idb();
  return new Promise((res, rej) => { const s = db.transaction('kv', val === undefined ? 'readonly' : 'readwrite').objectStore('kv'), q = val === undefined ? s.get(key) : s.put(val, key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
}
async function listDir(dir) {
  const out = [];
  const walk = async (d, path, depth) => {
    for await (const [name, h] of d.entries()) {
      if (out.length >= 300) return;
      if (h.kind === 'file' && VIDEO_RE.test(name)) out.push({ name, path: path + name, file: await h.getFile() });
      else if (h.kind === 'directory' && depth < 1 && !name.startsWith('.')) await walk(h, path + name + '/', depth + 1);
    }
  };
  await walk(dir, '', 0);
  return out.sort((a, b) => b.file.lastModified - a.file.lastModified);
}

/* ---------- looking at the video ---------- */
function loadVideo(url) {
  return new Promise((res, rej) => {
    const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = url;
    v.onloadedmetadata = () => res(v); v.onerror = () => rej(new Error('This video cannot be opened in the browser. Export it as MP4 (H.264).'));
  });
}
const seek = (v, t) => new Promise(res => { v.onseeked = () => res(); v.currentTime = t; });
async function frames(v, n = 6) {
  const out = [], c = document.createElement('canvas'), W = 160, H = Math.round(W * v.videoHeight / v.videoWidth) || 90;
  c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < n; i++) {
    const t = v.duration * (0.08 + 0.84 * i / (n - 1)); await seek(v, t); g.drawImage(v, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; let lum = 0, edge = 0;
    for (let p = 0; p < d.length; p += 4) { const y = (d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11) / 255; lum += y; if (p % (W * 4) && p >= 4) edge += Math.abs(y - (d[p - 4] * 0.3 + d[p - 3] * 0.59 + d[p - 2] * 0.11) / 255); }
    lum /= W * H; edge /= W * H;
    out.push({ t, src: c.toDataURL('image/jpeg', 0.7), score: edge * (1 - Math.min(1, Math.abs(lum - 0.5) * 1.6)) });
  }
  return out;
}
/** Loudness of the sound track: { rms, peak } in dBFS, null if silent, undefined if it could not be checked. */
async function soundLevel(file) {
  if (file.size > 250e6) return undefined;
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return undefined;
  const ctx = new Ctx();
  try {
    const buf = await ctx.decodeAudioData(await file.arrayBuffer()), ch = buf.getChannelData(0); let sq = 0, pk = 0, n = 0;
    for (let i = 0; i < ch.length; i += 8) { const a = Math.abs(ch[i]); sq += a * a; if (a > pk) pk = a; n++; }
    const rms = 20 * Math.log10(Math.sqrt(sq / Math.max(1, n)) || 1e-9);
    return rms < -60 ? null : { rms, peak: 20 * Math.log10(pk || 1e-9) };
  } catch { return null; } // no sound track (decode fails), or a codec the browser cannot read
  finally { ctx.close(); }
}

/* ---------- the page ---------- */
/**
 * ctx: { store, admin, post (from studio-drive status: { fb, fbPosting, tt, yt, ytTitle }), log(platform, fields), toast, goProfile() }
 */
export function mount(box, ctx) {
  const P = ctx.post || {};
  if (!ctx.admin) { box.innerHTML = '<section class="card"><p class="empty">Only an admin can post to the studio accounts.</p></section>'; return; }
  const folderOK = 'showDirectoryPicker' in window;
  box.innerHTML = `<section class="card"><h2>1 · Your finished video</h2>
      <p class="hint">Edited already (CapCut, Premiere, your phone…). jOsei checks it, helps with the caption, then posts it.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><label class="btn pri">📁 Choose a video<input type="file" id="pvfile" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" hidden></label>
      ${folderOK ? '<button class="btn" id="pvdir">🗂️ Open a folder on this computer</button><button class="btn" id="pvagain" hidden></button>' : '<small class="hint">On a computer (Chrome or Edge) you can also open a whole folder.</small>'}</div>
      <div id="pvlist"></div></section>
    <div id="pvwork"></div>`;
  box.querySelector('#pvfile').onchange = e => { const f = e.target.files[0]; if (f) pick(f); };
  if (folderOK) {
    const again = box.querySelector('#pvagain');
    kv('dir').then(h => { if (h) { st.dir = h; again.hidden = false; again.textContent = `🔁 Open “${h.name}” again`; } }).catch(() => {});
    again.onclick = async () => { try { if (await st.dir.requestPermission({ mode: 'read' }) === 'granted') showDir(); } catch (e) { ctx.toast(e.message, 'error'); } };
    box.querySelector('#pvdir').onclick = async () => {
      try { st.dir = await window.showDirectoryPicker({ id: 'josei-videos', mode: 'read' }); await kv('dir', st.dir).catch(() => {}); showDir(); }
      catch (e) { if (e.name !== 'AbortError') ctx.toast(e.message, 'error'); }
    };
  }
  if (st.file) pick(st.file, true);

  async function showDir() {
    const el = box.querySelector('#pvlist'); el.innerHTML = '<p class="hint">Reading the folder…</p>';
    try { st.list = await listDir(st.dir); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
    el.innerHTML = st.list.length ? `<p class="hint" style="margin-top:10px">${st.list.length} video${st.list.length === 1 ? '' : 's'} in “${esc(st.dir.name)}”, newest first.</p><div class="list pvfiles">${st.list.map((x, i) => `<button class="li" data-pv="${i}"><span class="actv">🎬</span><div class="m"><b>${esc(x.path)}</b><small>${fmtSize(x.file.size)} · ${new Date(x.file.lastModified).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div></button>`).join('')}</div>`
      : `<p class="empty">No MP4, MOV or WebM videos in “${esc(st.dir.name)}” (or the folders inside it).</p>`;
    el.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => pick(st.list[+b.dataset.pv].file));
  }

  async function pick(file, keep) {
    const work = box.querySelector('#pvwork');
    if (!keep) { if (st.url) URL.revokeObjectURL(st.url); st.file = file; st.url = URL.createObjectURL(file); st.info = null; st.frames = []; st.cover = -1; }
    work.innerHTML = '<section class="card"><p class="hint">Checking the video…</p></section>'; work.scrollIntoView({ behavior: 'smooth', block: 'start' });
    try {
      if (!st.info) {
        const v = await loadVideo(st.url);
        st.info = { dur: v.duration, w: v.videoWidth, h: v.videoHeight, size: file.size };
        st.frames = await frames(v);
        st.cover = st.frames.reduce((b, f, i, a) => (f.score > a[b].score ? i : b), 0);
        st.info.sound = await soundLevel(file);
      }
    } catch (e) { work.innerHTML = `<section class="card"><p class="empty">${esc(e.message)}</p></section>`; return; }
    draw();
  }

  function draw() {
    const work = box.querySelector('#pvwork'), I = st.info, chk = videoChecks(I), [ratio, shape] = shapeOf(I.w, I.h), kind = kindFromName(st.file.name);
    const ico = { ok: '✅', warn: '⚠️', bad: '⛔' };
    const target = (id, on, label, note, extra = '') => `<label class="pvt${on ? '' : ' off'}"><input type="checkbox" data-to="${id}"${on ? ' checked' : ' disabled'}><span><b>${label}</b><small>${note}</small>${extra}</span></label>`;
    work.innerHTML = `<section class="card"><h2>2 · What jOsei sees</h2>
        <div class="pvtop"><video src="${st.url}" controls playsinline class="pvvid ${shape}"></video>
        <div><p><b>${esc(st.file.name)}</b><br><small class="hint">${fmtDur(I.dur)} · ${I.w}×${I.h} (${ratio}, ${shape}) · ${fmtSize(I.size)}</small></p>
        <ul class="pvchk">${chk.notes.map(([p, s, t]) => `<li class="${s}">${ico[s]} <b>${p}:</b> ${esc(t)}</li>`).join('')}</ul></div></div>
        <h3 style="margin-top:14px">Cover frame <small class="hint">(the best one is picked; tap another to change)</small></h3>
        <div class="pvframes">${st.frames.map((f, i) => `<button data-fr="${i}" class="${i === st.cover ? 'on' : ''}" title="${fmtDur(f.t)}"><img src="${f.src}" alt="Frame at ${fmtDur(f.t)}"></button>`).join('')}</div>
        <p class="hint">Facebook and TikTok pick their own cover from the video. In the TikTok and YouTube apps you can set this one: <button class="btn sm" id="pvcov">Save this cover</button></p></section>
      <section class="card"><h2>3 · Caption and sound</h2>
        <div class="row" style="gap:8px;flex-wrap:wrap"><label class="fld" style="flex:1;min-width:150px"><span>Kind of shoot</span><select id="pvkind">${Object.entries(CAPTION_KINDS).map(([k, v]) => `<option value="${k}"${k === kind ? ' selected' : ''}>${esc(v.n)}</option>`).join('')}</select></label>
        <label class="fld" style="flex:1;min-width:150px"><span>Names (optional)</span><input id="pvname" placeholder="e.g. Ama & Kofi"></label><label class="fld" style="flex:1;min-width:150px"><span>Place</span><input id="pvplace" value="Bolgatanga"></label></div>
        <div id="pvsug" class="pvsug"></div>
        <label class="fld"><span>Caption</span><textarea id="pvcap" rows="7" maxlength="2200"></textarea></label>
        <label class="fld"><span>YouTube title</span><input id="pvtitle" maxlength="100"></label>
        <p class="hint">🎵 <b>Sound:</b> the video goes up with its own sound. Trending TikTok and Instagram sounds can only be added inside those apps: TikTok drafts open there anyway, so add one before you post.</p></section>
      <section class="card"><h2>4 · Post it</h2><div class="pvts">
        ${target('fb', P.fb && P.fbPosting !== false, `Facebook Page${chk.fbReel ? ' · Reel' : ' · video'}`, !P.fb ? 'Connect Facebook first (Profile check).' : P.fbPosting === false ? 'Your Facebook token cannot post yet: add pages_manage_posts and connect again (Profile check → Facebook).' : 'Posts straight away, public, with your caption.')}
        ${target('tt', P.tt, 'TikTok · draft', P.tt ? 'Lands in your TikTok inbox. Open TikTok, tap the notification, add a sound, paste the caption, Post.' : 'Press “Allow posting” under Profile check → TikTok first.')}
        ${target('yt', P.yt, `YouTube${chk.ytShort ? ' · Short' : ''}${P.ytTitle ? ' · ' + esc(P.ytTitle) : ''}`, P.yt ? 'Until Google reviews jOsei, YouTube may keep it private: then switch it to Public in YouTube Studio.' : 'Press “Allow posting” under Profile check → YouTube first.',
          P.yt ? '<select id="pvpriv" style="margin-top:4px"><option value="public">Public</option><option value="unlisted">Unlisted</option><option value="private">Private</option></select>' : '')}
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" id="pvgo">🚀 Post now</button><button class="btn" id="pvcopy">📋 Copy caption</button>${navigator.canShare ? '<button class="btn" id="pvshare">📲 Share to Instagram…</button>' : ''}</div>
      <p class="hint">Instagram: Meta blocks apps from posting for your account, so share it from your phone. ${navigator.canShare ? '“Share to Instagram” copies the caption and opens your phone’s share menu: choose Instagram → Reels, then paste.' : 'Open jOsei on your phone and use “Share to Instagram”, or copy the caption and post in the Instagram app.'}</p>
      <div id="pvprog"></div></section>`;

    const $w = s => work.querySelector(s), cap = $w('#pvcap'), title = $w('#pvtitle');
    const suggest = () => {
      const list = captionsFor($w('#pvkind').value, { name: $w('#pvname').value.trim(), place: $w('#pvplace').value.trim() }).map(c => c.charAt(0).toUpperCase() + c.slice(1));
      $w('#pvsug').innerHTML = `<small class="hint">Tap one to use it:</small>${list.map((c, i) => `<button class="pvcapo" data-c="${i}">${esc(c)}</button>`).join('')}`;
      $w('#pvsug').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cap.value = list[+b.dataset.c]; title.value = cap.value.split('\n')[0].replace(/[<>]/g, '').slice(0, 100); });
      if (!cap.value) { cap.value = list[0]; title.value = list[0].split('\n')[0].replace(/[<>]/g, '').slice(0, 100); }
    };
    ['#pvkind', '#pvname', '#pvplace'].forEach(s => $w(s).oninput = suggest); suggest();
    work.querySelectorAll('[data-fr]').forEach(b => b.onclick = () => { st.cover = +b.dataset.fr; work.querySelectorAll('[data-fr]').forEach(x => x.classList.toggle('on', x === b)); });
    $w('#pvcov').onclick = () => saveCover();
    $w('#pvcopy').onclick = async () => { try { await navigator.clipboard.writeText(cap.value); ctx.toast('Caption copied', 'ok'); } catch { ctx.toast('Could not copy: select the caption and copy it.', 'error'); } };
    const sh = $w('#pvshare'); if (sh) sh.onclick = async () => {
      const f = new File([st.file], st.file.name, { type: st.file.type || 'video/mp4' });
      try { await navigator.clipboard.writeText(cap.value).catch(() => {}); if (!navigator.canShare({ files: [f] })) throw new Error('This device cannot share videos to apps. Post it in the Instagram app.'); await navigator.share({ files: [f], text: cap.value }); ctx.log('Instagram', { title: title.value, caption: cap.value, type: 'Reel', status: 'Planned', notes: 'Shared to Instagram from jOsei' }); }
      catch (e) { if (e.name !== 'AbortError') ctx.toast(e.message, 'error'); }
    };
    $w('#pvgo').onclick = () => postAll({ caption: cap.value.trim(), title: title.value.trim(), chk, privacy: ($w('#pvpriv') || {}).value || 'public', to: [...work.querySelectorAll('[data-to]:checked')].map(x => x.dataset.to) });
  }

  async function saveCover() {
    const v = await loadVideo(st.url), f = st.frames[st.cover]; await seek(v, f.t);
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = st.file.name.replace(/\.\w+$/, '') + '-cover.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', 0.92);
  }

  async function postAll({ caption, title, chk, privacy, to }) {
    if (st.busy) return;
    if (!to.length) { ctx.toast('Tick at least one place to post.', 'error'); return; }
    if (caption.length < 2) { ctx.toast('Please write a caption.', 'error'); return; }
    const names = { fb: 'Facebook', tt: 'TikTok', yt: 'YouTube' };
    if (!await ask(`Post “${st.file.name}” to ${to.map(t => names[t]).join(', ')} now?`)) return;
    st.busy = true; const go = box.querySelector('#pvgo'); go.disabled = true;
    const prog = box.querySelector('#pvprog'); prog.innerHTML = to.map(t => `<div class="pvp" id="pvp-${t}"><b>${names[t]}</b> <span>waiting…</span><i><u style="width:0"></u></i></div>`).join('');
    let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not available */ }
    const ext = (st.file.name.split('.').pop() || '').toLowerCase(), mime = st.file.type || MIME[ext] || 'video/mp4';
    for (const t of to) {
      const row = box.querySelector('#pvp-' + t), msg = row.querySelector('span'), bar = row.querySelector('u');
      try {
        msg.textContent = 'starting…';
        const s = await postStart(ctx.store, { to: t, size: st.file.size, mime, caption, title, reel: t === 'fb' && chk.fbReel, privacy });
        let next = s.next, done = null;
        while (next && !done) {
          const [a, z] = next; let r, tries = 0;
          for (;;) { try { r = await postChunk(ctx.store, s.up, a, st.file.slice(a, z)); break; } catch (e) { if (e.status && e.status < 500 || ++tries > 2) throw e; await new Promise(w => setTimeout(w, 2000 * tries)); } }
          bar.style.width = Math.round(z / st.file.size * 100) + '%'; msg.textContent = `sending… ${Math.round(z / st.file.size * 100)}%`;
          next = r.next; done = r.done || null;
        }
        if (!done) throw new Error('The upload did not finish. Please try again.');
        bar.style.width = '100%'; row.classList.add('ok');
        if (t === 'tt') { msg.innerHTML = 'done: it is in your TikTok inbox. Open TikTok to finish.'; ctx.log('TikTok', { title, caption, type: 'Video', status: 'Planned', notes: 'Draft sent to the TikTok inbox from jOsei' }); }
        else {
          msg.innerHTML = `posted${done.privacy === 'private' && privacy !== 'private' ? ' (private for now: switch it to Public in YouTube Studio)' : ''}. <a href="${esc(done.link)}" target="_blank" rel="noopener">Open it</a>`;
          ctx.log(names[t], t === 'yt' ? { ext: 'YouTube:' + done.id, title, caption, type: chk.ytShort ? 'Reel' : 'Video', status: 'Posted', link: done.link } : { title, caption, type: chk.fbReel ? 'Reel' : 'Video', status: 'Planned', link: done.link, notes: 'Posted from jOsei; numbers arrive with the next sync' });
        }
      } catch (e) { row.classList.add('bad'); msg.textContent = 'not posted: ' + e.message; }
    }
    try { await lock?.release(); } catch { /* fine */ }
    st.busy = false; go.disabled = false; ctx.done && ctx.done();
  }
}
