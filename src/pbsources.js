// "New album": where the photos for a new book come from.
// This device (a folder, or photos one by one, or a folder dropped on the window),
// the client's own jOsei gallery, a shared Google Drive folder, or any pasted link.
// Photos from the web are fetched into the browser and handed over as ordinary files,
// so the rest of the maker treats them exactly like photos from the device.
import { esc } from './ui.js';
import { api, visitor as galVisitor } from './frames.js';

const IMG = /\.(jpe?g|png|webp)$/i;
const LH = id => `https://lh3.googleusercontent.com/d/${id}=s3600`; // big enough to print, not the full original


/** What a pasted line is: our gallery, a Drive folder, a Drive file, Google Photos, or a plain web address. */
export function linkKind(s) {
  s = String(s || '').trim();
  if (!s) return null;
  let m = s.match(/#g\/([\w-]{3,80})/) || s.match(/^([\w-]{3,40})$/); // the gallery link, or just its code
  if (m) return { k: 'gal', slug: m[1] };
  m = s.match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]{10,80})/);
  if (m) { const rk = (s.match(/resourcekey=([\w-]+)/) || [])[1] || ''; return { k: 'folder', id: m[1], rk }; }
  m = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,80})/) || s.match(/docs\.google\.com\/uc\?(?:export=\w+&)?id=([\w-]{10,80})/);
  if (m) return { k: 'file', id: m[1] };
  if (/photos\.app\.goo\.gl|photos\.google\.com/.test(s)) return { k: 'gphotos' };
  if (/^https?:\/\//.test(s)) return { k: 'url', url: s };
  return null;
}

/** Fetch photos (a list of { n, url }) a few at a time, as Files. Missing ones are counted, not fatal. */
async function fetchAll(items, onStep, signal) {
  const out = new Array(items.length); let i = 0, done = 0, bad = 0;
  const one = async () => {
    while (i < items.length) {
      const at = i++, it = items[at];
      try {
        const r = await fetch(it.url, { signal, referrerPolicy: 'no-referrer' });
        if (!r.ok) throw 0;
        const b = await r.blob();
        if (!/^image\/(jpeg|png|webp)$/.test(b.type)) throw 0;
        const ext = b.type === 'image/png' ? '.png' : b.type === 'image/webp' ? '.webp' : '.jpg';
        const name = (IMG.test(it.n || '') ? it.n : (it.n || 'photo-' + (at + 1)).replace(/\.\w{2,5}$/, '') + ext).slice(0, 120);
        // the order the photos came in is kept as their time, for photos whose camera time was lost on the way
        out[at] = new File([b], name, { type: b.type, lastModified: (it.t || Date.now() - (items.length - at) * 1000) });
      } catch (e) { if (signal && signal.aborted) return; bad++; }
      onStep(++done, items.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, items.length) }, one));
  return { files: out.filter(Boolean), bad };
}

/** Every photo inside a folder dropped on the window (folders inside it too). */
async function droppedFiles(dt) {
  const files = [], walk = async en => {
    if (!en) return;
    if (en.isFile) { const f = await new Promise(r => en.file(r, () => r(null))); if (f && IMG.test(f.name)) files.push(f); return; }
    if (en.isDirectory) {
      const rd = en.createReader(); let batch;
      do { batch = await new Promise(r => rd.readEntries(r, () => r([]))); for (const x of batch) await walk(x); } while (batch.length && files.length < 3000);
    }
  };
  const items = [...(dt.items || [])].map(x => x.webkitGetAsEntry && x.webkitGetAsEntry());
  if (items.some(Boolean)) { for (const en of items) await walk(en); return { files, title: (items.find(e => e && e.isDirectory) || {}).name || '' }; }
  return { files: [...(dt.files || [])].filter(f => IMG.test(f.name)), title: '' };
}

/**
 * Open the New album window. onFiles(files, title) is called with the chosen photos.
 * start: 'gal' | 'drive' | 'link' opens straight on that source.
 */
export function newAlbumDialog(onFiles, start = '') {
  document.querySelectorAll('.pbnew').forEach(x => x.remove());
  const m = document.createElement('div');
  m.className = 'pbnew';
  m.innerHTML = `<div class="pbnewb" role="dialog" aria-modal="true" aria-labelledby="pbnh">
    <button class="pbnx" aria-label="Close">×</button>
    <h2 id="pbnh">New album</h2><i class="pbnul"></i>
    <div class="pbnmain">
      <label class="pbndrop" id="pbndrop"><span class="pbnic">▤</span><b>Choose the folder with your photos</b><small>The photos you want in this album. You can also drop the folder here.</small><input type="file" id="pbndir" webkitdirectory multiple hidden></label>
      <p class="pbnor"><span>or get your photos from</span></p>
      <div class="pbnsrc">
        <label><i>▦</i><b>This device</b><small>Pick photos one by one</small><input type="file" id="pbnfls" accept="image/jpeg,image/png,image/webp" multiple hidden></label>
        <button data-s="gal"><i>◎</i><b>My online gallery</b><small>The gallery we sent you</small></button>
        <button data-s="drive"><i>△</i><b>Google Drive</b><small>A shared folder</small></button>
        <button data-s="link"><i>⛓</i><b>Paste a link</b><small>Gallery, Drive or photo links</small></button>
      </div>
    </div>
    <div class="pbnpan" id="pbnpan" hidden></div>
  </div>`;
  document.body.appendChild(m);
  let ctl = null;
  const close = () => { if (ctl) ctl.abort(); m.remove(); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  m.onclick = e => { if (e.target === m) close(); };
  m.querySelector('.pbnx').onclick = close;
  const give = (files, title) => { const l = [...files].filter(f => /^image\/(jpeg|png|webp)$/.test(f.type) || IMG.test(f.name)); if (!l.length) return false; close(); onFiles(l, title || ''); return true; };
  m.querySelector('#pbndir').onchange = e => { const f = e.target.files; if (!give(f, ((f[0] && f[0].webkitRelativePath) || '').split('/')[0])) alert('No JPG or PNG photos in that folder. (iPhone HEIC photos: send them as JPG.)'); };
  m.querySelector('#pbnfls').onchange = e => { if (!give(e.target.files, '')) alert('No JPG or PNG photos chosen.'); };
  const drop = m.querySelector('#pbndrop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); };
  drop.ondragleave = () => drop.classList.remove('on');
  drop.ondrop = async e => { e.preventDefault(); drop.classList.remove('on'); const d = await droppedFiles(e.dataTransfer); if (!give(d.files, d.title)) alert('No JPG or PNG photos in what you dropped.'); };

  const main = m.querySelector('.pbnmain'), pan = m.querySelector('#pbnpan');
  const back = () => { if (ctl) ctl.abort(); pan.hidden = true; main.hidden = false; };
  const say = (t, bad) => { const p = pan.querySelector('.pbnmsg'); if (p) { p.textContent = t; p.classList.toggle('bad', !!bad); } };
  const HELP = {
    gal: ['From your online gallery', 'Paste the link to the gallery we sent you. Its photos come straight into your new book.', 'https://…/#g/…'],
    drive: ['From Google Drive', 'In Google Drive, open the folder’s menu → <b>Share</b>, set <b>General access</b> to <b>Anyone with the link</b>, press <b>Copy link</b> and paste it here.', 'https://drive.google.com/drive/folders/…'],
    link: ['Paste a link', 'Your gallery link, a shared Google Drive folder, or links to photos (one on each line).', 'Paste the link here'],
  };
  const panel = s => {
    const [h, p, ph] = HELP[s];
    main.hidden = true; pan.hidden = false;
    pan.innerHTML = `<button class="pbnbk">← Other ways</button><h3>${h}</h3><p class="pbnhelp">${p}</p>
      ${s === 'link' ? `<textarea id="pbnin" rows="4" placeholder="${ph}"></textarea>` : `<input id="pbnin" placeholder="${ph}" autocomplete="off">`}
      <div id="pbnextra"></div><p class="pbnmsg" aria-live="polite"></p>
      <div class="pbnbar" hidden><i></i></div>
      <div class="pbnact"><button class="pbb gold" id="pbngo">Find the photos</button></div>`;
    pan.querySelector('.pbnbk').onclick = back;
    const inp = pan.querySelector('#pbnin'); inp.focus();
    let found = null; // { title, items, mine? }
    const go = pan.querySelector('#pbngo');
    const reset = () => { found = null; go.textContent = 'Find the photos'; pan.querySelector('#pbnextra').innerHTML = ''; say(''); };
    inp.oninput = () => { if (found || pan.querySelector('#pbnpin')) reset(); };
    const showFound = () => {
      const x = pan.querySelector('#pbnextra');
      x.innerHTML = `<div class="pbnfound"><b>${found.items.length} photo${found.items.length === 1 ? '' : 's'}</b>${found.title ? ` in “${esc(found.title)}”` : ''}${found.mine && found.mine.length ? `<label><input type="radio" name="pbnw" value="all" checked> All of them</label><label><input type="radio" name="pbnw" value="mine"> Only my ${found.mine.length} favourite${found.mine.length === 1 ? '' : 's'}</label>` : ''}</div>`;
      go.textContent = 'Use these photos';
    };
    const find = async () => {
      const lines = inp.value.split(/\s*\n\s*|\s+(?=https?:)/).map(x => x.trim()).filter(Boolean);
      if (!lines.length) return say('Please paste a link first.', true);
      const kinds = lines.map(linkKind);
      if (kinds.some(x => x && x.k === 'gphotos')) return say('Google Photos does not let other websites open its albums. Put the photos in a Google Drive folder and share that, or download them and choose the folder.', true);
      if (kinds.some(x => !x)) return say('That does not look like a link. Please copy the whole link and paste it again.', true);
      const g = kinds.find(x => x.k === 'gal'), f = kinds.find(x => x.k === 'folder');
      if (g) {
        const pin = (pan.querySelector('#pbnpin') || {}).value || '';
        say('Opening your gallery…');
        const d = await api({ a: 'gallery', s: g.slug, v: galVisitor(), pin, count: false });
        if (d.need === 'pin') {
          if (!pan.querySelector('#pbnpin')) pan.querySelector('#pbnextra').innerHTML = `<label class="pbnpinl">This gallery has a PIN<input id="pbnpin" inputmode="numeric" placeholder="Type the PIN"></label>`;
          pan.querySelector('#pbnpin').focus();
          return say(d.wrong ? 'That PIN is not right. Please try again.' : 'Type the gallery PIN, then press Find the photos.', !!d.wrong);
        }
        if (d.need === 'reg') return say('Please open your gallery once and sign in with your name. Then come back and paste the link again.', true);
        if (d.dlDue) return say('This gallery has a balance to pay first. Once it is paid, its photos can go into a book.', true);
        const items = (d.sets || []).flatMap(st => st.files).map(x => ({ id: x.id, n: x.n, url: LH(x.id) }));
        if (!items.length) return say('That gallery has no photos yet.', true);
        found = { title: d.title || '', items, mine: (d.mine || []).filter(id => items.some(x => x.id === id)) };
        return showFound(), say('');
      }
      if (f) {
        say('Opening the folder…');
        const d = await api({ a: 'pbdrive', folder: f.id, rk: f.rk });
        if (!(d.files || []).length) return say('There are no JPG or PNG photos in that folder.', true);
        found = { title: d.name || '', items: d.files.map((x, i) => ({ id: x.id, n: x.n, url: LH(x.id), t: x.t || 0 })) };
        return showFound(), say(d.more ? `Only the first ${d.files.length} photos can come in at once.` : '');
      }
      const items = kinds.map((x, i) => ({ n: '', url: x.k === 'file' ? LH(x.id) : x.url }));
      found = { title: '', items };
      return showFound(), say('');
    };
    const load = async () => {
      const w = (pan.querySelector('[name=pbnw]:checked') || {}).value;
      const items = w === 'mine' ? found.items.filter(x => found.mine.includes(x.id)) : found.items;
      const bar = pan.querySelector('.pbnbar'); bar.hidden = false;
      go.disabled = true; inp.disabled = true;
      ctl = new AbortController();
      say(`Bringing in ${items.length} photos…`);
      const r = await fetchAll(items, (n, t) => { bar.firstChild.style.width = Math.round(n / t * 100) + '%'; say(`Bringing in photos: ${n} of ${t}`); }, ctl.signal);
      if (ctl.signal.aborted) return;
      go.disabled = false; inp.disabled = false; bar.hidden = true;
      if (!r.files.length) return say(found.items.length === 1 || !found.title ? 'Those photos could not be opened. If they are on Google Drive, share them with “Anyone with the link”. Other websites may not let their photos be taken: download them and choose the folder instead.' : 'The photos could not be brought in. Please check your internet and try again.', true);
      if (r.bad) alert(`${r.bad} photo${r.bad === 1 ? '' : 's'} could not be brought in. The other ${r.files.length} are ready.`);
      give(r.files, found.title);
    };
    go.onclick = async () => {
      go.disabled = true;
      try { if (found) { go.disabled = false; return await load(); } await find(); }
      catch (e) { say(e.message || 'Something went wrong. Please try again.', true); }
      finally { if (!ctl || !pan.querySelector('.pbnbar') || pan.querySelector('.pbnbar').hidden) go.disabled = false; }
    };
    inp.onkeydown = e => { if (e.key === 'Enter' && s !== 'link') { e.preventDefault(); go.click(); } };
    pan.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'pbnpin') { e.preventDefault(); go.click(); } };
  };
  m.querySelectorAll('[data-s]').forEach(x => x.onclick = () => panel(x.dataset.s));
  if (HELP[start]) panel(start);
  return close;
}
