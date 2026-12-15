// #photobook — the photobook maker (ideas from Butterfly Print's album maker, photobook.page and Layzbooks):
// pick the book (size, pages) and the cover (photo, leather, suede…), import photos (they stay on the
// client's device until they order, kept in IndexedDB so a refresh loses nothing). On import each photo
// gets a small thumbnail and a screen-size copy, so a 60-page book with hundreds of photos stays quick;
// the full photo is only read when it is sent to the lab. Auto build lays the book out like a designer
// (story order, tall photos in tall boxes, near copies left out, the sharpest shot as the feature),
// Shuffle tries other layouts for a spread, photos can be swapped and recropped, the spacing changed,
// the book flipped through like a real one with numbered photos, then checked and ordered. After the
// order the client gets a tracking code and a link to share the book, pin notes on spreads and approve it.
import { esc, fmt } from './ui.js';
import { COVER_TYPES, leadTime, PB_LAYOUTS, PB_GAPS, PB_FX, genLayouts, randomLayout, cleanRects, layoutOf, pbSpace, albumPrice, autoBuild, slotDpi, pageRects, layoutFit, fillPage, spreadOptions, storyOrder, markDups } from './logic.js';
import { makeFlipVideo, makeBookPDF, canMakeVideo, teaserPick } from './pbvideo.js';
import { COVER_DESIGNS, COVER_COLOURS, coverPages } from './pbcover.js';
import { pageHTML, coverHTML, coverSpread, coverFace, COVER_INFO, pageBg, bookGap, GAP_CM, PB_TEX, PB_FONTS, pbFonts } from './pbkit.js';
import { api, visitor } from './frames.js';
import { newAlbumDialog, studioSignedIn } from './pbsources.js';
import { payButton, wirePay } from './pay.js';
import { ask, askText, tell } from './ask.js';

/* ---------- photos and the project, kept on this device ---------- */
let dbp = null;
// a store that will not open (locked by another window, private mode) must not hold the page: give up after 4 s and work without saving
const idb = () => (dbp ||= new Promise((res, rej) => { const r = indexedDB.open('jsbook', 1); const t = setTimeout(() => rej(new Error('storage is busy')), 4000); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { clearTimeout(t); res(r.result); }; r.onerror = () => { clearTimeout(t); rej(r.error); }; }));
async function kv(key, val) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', val === undefined ? 'readonly' : 'readwrite'), s = tx.objectStore('kv');
    const r = val === undefined ? s.get(key) : val === null ? s.delete(key) : s.put(val, key);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const blank = () => ({ id: crypto.randomUUID(), album: '', cover: '', title: '', sub: '', help: false, qty: 1, gap: 'classic', photos: [], pages: [], cs: null, up: {} });
let P = blank(), loaded = false, data = null;
const views = new Map(), thumbs = new Map(); // photo key → object URL of the screen-size copy / the small thumbnail
let cur = 0, sel = null, armed = '', saveT = 0, onlyUnused = false, shuf = null;
/* Every book on this device: its pages in 'bk:<id>', and a list of all of them in 'books' for the shelf.
   Photos are shared ('ph:', 'th:', 'vw:' by photo key), so a duplicated book costs nothing. */
let BOOKS = [];
const entryOf = B => ({ id: B.id, title: B.title || '', album: B.album || '', spreads: (B.pages || []).length / 2, photos: (B.photos || []).length, st: B.ordered ? 'ordered' : 'design', code: B.track || B.ordered || '', at: Date.now(), del: 0 });
const saveIndex = () => kv('books', BOOKS).catch(() => {});
const flush = async () => {
  clearTimeout(saveT);
  if (!P.pages.length && !P.photos.length) return; // an untouched new book is not put on the shelf
  await kv('bk:' + P.id, JSON.parse(JSON.stringify(P))).catch(() => {});
  const i = BOOKS.findIndex(b => b.id === P.id), e = { ...entryOf(P), del: i >= 0 ? BOOKS[i].del : 0 };
  if (i >= 0) BOOKS[i] = e; else BOOKS.unshift(e);
  await saveIndex(); kv('cur', P.id).catch(() => {});
};
const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 400); };
const src = k => views.get(k) || thumbs.get(k) || ''; // pages and the preview
const tsrc = k => thumbs.get(k) || views.get(k) || ''; // the tray and the page strip
const album = () => (data.albums || []).find(a => a.id === P.album);
const cover = () => (data.covers || []).find(c => c.id === P.cover);
const bookCase = () => (data.cases || []).find(c => c.id === P.bcase) || null;
const speed = () => (data.speeds || []).find(c => c.id === P.speed) || null;
const extras = () => ({ case: bookCase(), speed: speed() }); // a case and a faster turnaround, priced with the book
/** "+GH₵ 250" or "double the price" or "+ the book price again": what a faster turnaround costs, in words. */
const speedCost = s => (s.mult ? (s.mult === 2 ? 'double the book price' : `${s.mult} × the book price`) : s.add ? '+' + fmt(s.add) : 'no extra cost');
const daysText = d => { const L = leadTime(d); return L ? L.words : ''; };
const spreads = () => 1 + P.pages.length / 2; // the cover, then two pages a spread
const photoOf = k => P.photos.find(x => x.k === k);

/** One decode per photo makes everything the maker needs: a 1600 px copy for the pages, a 360 px thumbnail,
 *  a tiny fingerprint to spot near copies, and a sharpness score to pick the best of a burst. */
/** The photo's size from its header (JPEG or PNG), turned if the camera says so, without decoding it. */
async function headSize(blob) {
  try {
    const u = new Uint8Array(await blob.slice(0, 262144).arrayBuffer()), v = new DataView(u.buffer);
    if (u[0] === 0x89 && u[1] === 0x50) return { w: v.getUint32(16), h: v.getUint32(20) };
    if (u[0] !== 0xff || u[1] !== 0xd8) return null;
    let o = 2, rot = 1, w = 0, h = 0;
    while (o + 9 < u.length) {
      if (u[o] !== 0xff) { o++; continue; }
      const m = u[o + 1], len = v.getUint16(o + 2);
      if (m === 0xe1 && u[o + 4] === 0x45 && u[o + 5] === 0x78) { // Exif: find the Orientation tag (0x0112)
        const t = o + 10, le = u[t] === 0x49, g16 = x => v.getUint16(x, le), ifd = t + v.getUint32(t + 4, le);
        for (let i = 0, n = g16(ifd); i < n && ifd + 2 + i * 12 + 10 < u.length; i++) { const e = ifd + 2 + i * 12; if (g16(e) === 0x0112) rot = g16(e + 8); }
      }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = v.getUint16(o + 5); w = v.getUint16(o + 7); break; }
      o += 2 + len;
    }
    if (!w || !h) return null;
    return rot >= 5 && rot <= 8 ? { w: h, h: w } : { w, h };
  } catch { return null; }
}
async function derive(blob) {
  // Decode straight to screen size (the browser shrinks while decoding), then work only with small bitmaps:
  // about 60 ms a photo, where drawing the full 12-megapixel photo onto a canvas takes 150+ ms.
  const hs = await headSize(blob);
  let view = null, W = 0, H = 0;
  const fit = (w, h, max) => { const s = Math.min(1, max / Math.max(w, h)); return { resizeWidth: Math.max(1, Math.round(w * s)), resizeHeight: Math.max(1, Math.round(h * s)) }; };
  if (hs) { W = hs.w; H = hs.h; try { view = await createImageBitmap(blob, { ...fit(W, H, 1600), resizeQuality: 'low' }); } catch { view = null; } }
  if (!view) { const full = await createImageBitmap(blob); W = full.width; H = full.height; view = await createImageBitmap(full, { ...fit(W, H, 1600), resizeQuality: 'medium' }); full.close && full.close(); }
  const th = await createImageBitmap(view, { ...fit(view.width, view.height, 360), resizeQuality: 'medium' });
  const canvas = (w, h) => (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
  const jpeg = (bm, q) => { const c = canvas(bm.width, bm.height); c.getContext('2d').drawImage(bm, 0, 0); return c.convertToBlob ? c.convertToBlob({ type: 'image/jpeg', quality: q }) : new Promise(res => c.toBlob(res, 'image/jpeg', q)); };
  const [vb, tb] = await Promise.all([jpeg(view, 0.85), jpeg(th, 0.8)]);
  // fingerprint: 9×8 grey, each pixel brighter than the next or not (a "difference hash")
  const hc = canvas(9, 8), hx = hc.getContext('2d', { willReadFrequently: true }); hx.drawImage(th, 0, 0, 9, 8);
  const d = hx.getImageData(0, 0, 9, 8).data, g = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  let bits = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += g(y * 9 + x) > g(y * 9 + x + 1) ? '1' : '0';
  const hash = bits.match(/.{4}/g).map(b2 => parseInt(b2, 2).toString(16)).join('');
  // sharpness: how much the edges change (the spread of a Laplacian) on a 128 px grey copy
  const S = 128, qc = canvas(S, S), qx = qc.getContext('2d', { willReadFrequently: true }); qx.drawImage(th, 0, 0, S, S);
  const px = qx.getImageData(0, 0, S, S).data, G = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) G[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
  let sum = 0, sq = 0, n = 0;
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x, l = 4 * G[i] - G[i - 1] - G[i + 1] - G[i - S] - G[i + S]; sum += l; sq += l * l; n++; }
  view.close && view.close(); th.close && th.close();
  return { w: W, h: H, view: vb, th: tb, hash, q: Math.round(sq / n - (sum / n) ** 2) };
}
/** When the photo was taken, from the camera's date in the file (cheap: only the start of the file is read). */
async function takenAt(f) {
  try {
    const t = new TextDecoder('latin1').decode(await f.slice(0, 131072).arrayBuffer());
    const m = t.match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
    if (m && +m[1] > 1990) return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  } catch { /* no date in the file */ }
  return f.lastModified || 0;
}

/** The screen copies and thumbnails of a book's photos, made once if the book is older than thumbnails. */
async function loadPhotos(B, into = { th: thumbs, vw: views }) {
  for (const ph of B.photos) {
    if (into.vw.has(ph.k)) continue;
    let th = await kv('th:' + ph.k), vw = await kv('vw:' + ph.k);
    if (!th || !vw) {
      const b = await kv('ph:' + ph.k); if (!b) continue;
      try { const d = await derive(b); th = d.th; vw = d.view; Object.assign(ph, { hash: d.hash, q: d.q }); kv('th:' + ph.k, th).catch(() => {}); kv('vw:' + ph.k, vw).catch(() => {}); } catch { continue; }
    }
    into.th.set(ph.k, URL.createObjectURL(th)); into.vw.set(ph.k, URL.createObjectURL(vw));
  }
}
async function restore() {
  if (loaded) return; loaded = true;
  try {
    BOOKS = (await kv('books')) || [];
    if (!Array.isArray(BOOKS)) BOOKS = [];
    const old = await kv('proj'); // a book saved before the shelf held several: move it onto the shelf
    if (old && Array.isArray(old.pages)) {
      if (!old.id) old.id = crypto.randomUUID();
      await kv('bk:' + old.id, old);
      if (!BOOKS.some(b => b.id === old.id)) BOOKS.unshift(entryOf(old));
      await saveIndex(); await kv('cur', old.id); await kv('proj', null);
    }
    const id = await kv('cur'), e = BOOKS.find(b => b.id === id && !b.del);
    const saved = e && (await kv('bk:' + id));
    if (!saved || !Array.isArray(saved.pages)) return;
    if (data) return; // the page gave up waiting and went on: don't replace what is open now
    P = { ...blank(), ...saved };
    await loadPhotos(P);
    P.photos = P.photos.filter(ph => views.has(ph.k));
  } catch { /* private browsing: work without saving */ }
}
/** Open a book from the shelf. */
async function openBook(id) {
  await flush();
  const B = await kv('bk:' + id).catch(() => null);
  if (!B) return tell('This book is no longer on this device.');
  for (const u of [...views.values(), ...thumbs.values()]) URL.revokeObjectURL(u);
  views.clear(); thumbs.clear();
  P = { ...blank(), ...B }; cur = 0; sel = null; shuf = null; hist.list = []; hist.at = -1;
  await loadPhotos(P); P.photos = P.photos.filter(ph => views.has(ph.k));
  kv('cur', id).catch(() => {});
}
/** Put the open book away and start a new, empty one (the old one stays on the shelf). */
async function newBook() {
  await flush();
  for (const u of [...views.values(), ...thumbs.values()]) URL.revokeObjectURL(u);
  views.clear(); thumbs.clear();
  P = blank(); cur = 0; sel = null; shuf = null; hist.list = []; hist.at = -1;
}
/** Take a book off the device for good, with its photos unless another book uses them. */
async function purgeBook(id) {
  const B = id === P.id ? P : await kv('bk:' + id).catch(() => null);
  BOOKS = BOOKS.filter(b => b.id !== id); await saveIndex();
  await kv('bk:' + id, null).catch(() => {});
  if (B && B.photos) {
    const used = new Set();
    for (const o of BOOKS) { const ob = o.id === P.id ? P : await kv('bk:' + o.id).catch(() => null); (ob && ob.photos || []).forEach(p => used.add(p.k)); }
    for (const p of B.photos) if (!used.has(p.k)) for (const pre of ['ph:', 'th:', 'vw:']) kv(pre + p.k, null).catch(() => {});
  }
  if (id === P.id) { P = blank(); views.clear(); thumbs.clear(); kv('cur', null).catch(() => {}); }
}

export async function photobookPage(el, id) {
  if (!data) {
    el.innerHTML = '<p class="empty">Loading the photobook maker…</p>';
    // never sit on "Loading" for ever: the list has 20 s, and a saved book on this device 10 s (after that we go on without it)
    const late = setTimeout(() => { const p = el.querySelector('.empty'); if (p && !data) p.innerHTML = 'Still loading… a slow connection? <button class="pbb sm" onclick="location.reload()">Try again</button>'; }, 8000);
    const limit = (pr, ms, msg) => Promise.race([pr, new Promise((res, rej) => setTimeout(() => (msg ? rej(new Error(msg)) : res()), ms))]);
    try { [data] = await Promise.all([limit(api({ a: 'pbook' }), 20000, 'The photobook list did not load. Check your internet and try again.'), limit(restore(), 10000)]); }
    catch (e) { clearTimeout(late); el.innerHTML = `<p class="empty">${esc(e.message)} <button class="pbb sm" onclick="location.reload()">Try again</button></p>`; return; }
    clearTimeout(late);
  }
  const b = data.biz || {};
  document.title = `Photobook maker · ${b.name || 'jOsei Media Hub'}`;
  el.classList.add('fpw', 'pbw'); el.parentElement.classList.add('pfbg');
  pbFonts();
  if (!document.getElementById('pffont')) { const l = document.createElement('link'); l.id = 'pffont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600&display=swap'; document.head.appendChild(l); }
  // whatever goes wrong while drawing (say a book saved on this device by an older version), never leave "Loading" on screen
  try {
    if (id === 'proof') return await proofPage(el, b, location.hash.split('/')[2] || '');
    if (!(data.albums || []).length) { el.innerHTML = `${top(b)}<p class="empty">Our photobook list is on its way. Please WhatsApp us for prices.</p>`; return; }
    if (id === 'teaser') { // from a gallery in the studio app: its photos go into a new book marked as a client teaser
      const gid = decodeURIComponent(location.hash.split('/')[2] || '');
      history.replaceState(null, '', '#photobook');
      await landing(el, b);
      if (gid) { teaseNext = true; newAlbum('studio:' + gid); }
      return;
    }
    if (id === 'new') return await specs(el, b);
    if (id === 'edit' && album()) return await editor(el, b);
    return await landing(el, b);
  } catch (e) {
    console.error(e);
    el.innerHTML = `${top(b)}<div class="pbfail"><p class="empty">Sorry, the photobook maker could not open${id === 'proof' ? ' this book' : ' the book saved on this device'}.<br><small>${esc(e.message || String(e))}</small></p>
      <p class="row"><button class="pbb" onclick="location.reload()">Try again</button>${id === 'proof' ? '' : '<button class="pbb gold" id="pbfresh">Start a new book</button>'}</p></div>`;
    const f = el.querySelector('#pbfresh');
    if (f) f.onclick = async () => { if (!await ask('Clear the book saved on this device and start a new one?')) return; await kv('proj', null).catch(() => {}); await clearProject().catch(() => {}); await kv('cur', null).catch(() => {}); location.hash = '#photobook'; location.reload(); };
  }
}
const wa = b => (b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '');
const top = b => `<header class="fhd"><a href="#portfolio"><img src="./letterhead.png" alt="${esc(b.name || 'jOsei Media Hub')}"></a><nav><a href="#portfolio">Portfolio</a><a href="#photobook">Photobooks</a>${data.frames ? '<a href="#frames">Frames</a>' : ''}<a href="#shirts">T-shirts</a><a href="#frames/track">Track order</a>${wa(b) ? `<a href="${wa(b)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<a class="fpill" href="#book">Book a session</a></nav></header>`;

/* ---------- landing ---------- */
const closeCr = e => { const m = document.getElementById('pbcrm'); if (m && !e.target.closest('.pbcr')) m.hidden = true; };
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
/** A small book standing up, for choosing a size: the cover photo if there is one, else the cover colour. */
const bookPic = (x, img) => `<span class="pbbook3" style="aspect-ratio:${x.w}/${x.h};${img ? `background:center/cover url('${img}')` : ''}"><s></s></span>`;
const shapeOf = x => (Math.abs(x.w - x.h) / Math.max(x.w, x.h) < 0.06 ? 'Square' : x.w > x.h ? 'Landscape' : 'Portrait');
let shelfFilter = 'all', shelfQuery = '';
const shelfURLs = new Map(); // photo key → thumbnail URL, for the covers on the shelf
const ST = { design: ['Designing', '#d4a72c'], ordered: ['Ordered', '#3fb950'] };
function landing(el, b) {
  const A = data.albums;
  if (P.pages.length || P.photos.length) flush(); // the open book is on the shelf with its latest pages
  el.innerHTML = `${top(b)}<section class="pbcase"><div class="pbcase-top"><h2>${greet()}</h2>
      <div class="pbcase-tools"><label class="pbsrch"><span>⌕</span><input id="pbq" placeholder="Search your books" value="${esc(shelfQuery)}"></label><select id="pbfl" aria-label="Show"></select>
      <div class="pbcr"><button class="pbb gold" id="pbcr" aria-haspopup="true">＋ CREATE</button><div class="pbcrm" id="pbcrm" hidden>
        <button data-new=""><i>＋</i><span><b>New album</b><small>From a folder on this device</small></span></button>
        ${studioSignedIn() ? '<button data-new="studio"><i>★</i><span><b>From my studio galleries</b><small>Pick an album from Gallery</small></span></button>' : '<button data-new="gal"><i>◎</i><span><b>From my online gallery</b><small>The gallery we sent you</small></span></button>'}
        <button data-new="drive"><i>△</i><span><b>From Google Drive</b><small>Or paste any link</small></span></button>
        <a href="#photobook/new" data-help="1"><i>♡</i><span><b>Order an album design</b><small>Send the shoot. We design it.</small></span></a>
        ${data.frames ? '<a href="#frames"><i>▢</i><span><b>Order frames</b><small>Print a photo in a frame</small></span></a>' : ''}</div></div></div></div>
    <div class="pbcase-box"><div class="pbcubs" id="pbcubs"></div></div><div class="pbcase-floor"></div></section>
    <section class="pbhero sm"><p class="pbkick">● PHOTOBOOK MAKER</p><h1>Photos in. <em>Book out, in seconds.</em></h1><p>Drop in your photos and every page is laid out for you. Make it yours, flip through it like a real book, then send it straight to our lab. Every book you make waits on your shelf.</p></section>
    <section class="pbfeat">
      <div><i>✨</i><b>Auto build</b><p>Story order, tall photos in tall frames, wide in wide. Near copies left out, the sharpest shot kept.</p></div>
      <div><i>🔀</i><b>Shuffle</b><p>Don't like a spread? One tap tries another layout, until every page feels right.</p></div>
      <div><i>✂</i><b>Fully yours</b><p>Swap photos, drag to crop, zoom, add words, pick borders or edge to edge.</p></div>
      <div><i>📖</i><b>Flip & approve</b><p>Flip through it like a real book. Share a link so family can see it, pin notes and approve.</p></div>
      <div><i>🚚</i><b>Track it</b><p>An order code by SMS. Follow it from printing to ready.</p></div>
    </section>
    ${catalogue(b)}`;
  const startNew = async (help, albumId) => { if (P.pages.length || P.photos.length) await newBook(); P.help = help; if (albumId) P.album = albumId; location.hash = '#photobook/new'; };
  el.querySelectorAll('[data-help]').forEach(x => x.onclick = e => { e.preventDefault(); startNew(x.dataset.help === '1'); });
  el.querySelectorAll('.pbsizes [data-a]').forEach(x => x.onclick = e => { e.preventDefault(); startNew(false, x.dataset.a); });
  const menu = el.querySelector('#pbcrm');
  el.querySelector('#pbcr').onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; };
  document.addEventListener('click', closeCr); // the same function each time, so it is only added once
  el.querySelectorAll('[data-new]').forEach(x => x.onclick = () => { menu.hidden = true; newAlbum(x.dataset.new); });
  el.querySelectorAll('[data-jump]').forEach(x => x.onclick = e => { e.preventDefault(); const t = el.querySelector('#pbc-' + x.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  el.querySelector('#pbq').oninput = e => { shelfQuery = e.target.value; shelf(el); };
  el.querySelector('#pbfl').onchange = e => { shelfFilter = e.target.value; shelf(el); };
  shelf(el);
  window.scrollTo(0, 0);
}
/* ---------- the catalogue under the shelf: everything a client needs to know, in numbered sections ---------- */
function catalogue(b) {
  const A = data.albums, C = (data.covers || []).filter(c => !c.out), K = data.cases || [], S = data.speeds || [];
  const days = leadTime(data.days || '5-7'), first = A[0];
  const faq = [...(data.faq || []),
    ...(first ? [{ q: 'How many photos fit into a photobook?', a: `Each page can hold one to twelve photos. Auto build usually puts two to four on a page, so a ${first.pages}-page book takes about ${first.pages * 2} to ${first.pages * 3} photos. You can add pages${first.extra ? ` (${fmt(first.extra)} for every 2 more)` : ''}.` }] : []),
    { q: 'How do I send my photos?', a: 'Make your book right here. Choose the folder with your photos on your phone or computer, the online gallery we sent you, or a Google Drive folder shared with “Anyone with the link”. JPG or PNG. Your photos stay on your device until you order.' },
    { q: 'What if my photos are mixed up?', a: 'Auto build puts them in the order they were taken (from the camera’s time) and leaves out near copies, keeping the sharpest. You can move, swap or remove any photo afterwards.' },
    { q: 'How long until my book is ready?', a: `About ${days ? days.words : '5 to 7 working days'} from when you send it${S.length ? `. Need it sooner? Choose ${S.map(x => x.name).join(' or ')} when you choose your book` : ''}. We send you a code by SMS to follow it.` },
    { q: 'Do you help with the layout?', a: 'Yes. Choose “We design it for you” and just send the photos, or tick “Please check my design” when you order and we tidy it up before printing.' },
    { q: 'Can I see it before it is printed?', a: 'Yes. You flip through every page like a real book before you order, and you can send the link to family so they can look too.' },
  ].filter((x, i, l) => l.findIndex(y => y.q.toLowerCase() === x.q.toLowerCase()) === i);
  const terms = [...(data.terms || []),
    'Every page is shown to you before you send the order: what you see is what we print.',
    'Photos that are too small for their box are flagged, so nothing prints blurry by surprise.',
    'Send your photos as JPG or PNG. iPhone HEIC photos: share them as JPG first.',
    ...(data.payOn ? ['Pay with MoMo or card once your order is sent.'] : []),
  ];
  const secs = [['types', 'Ways to make it'], ['sizes', 'Sizes & prices'], ...(C.length ? [['covers', 'Covers']] : []), ...(K.length ? [['cases', 'Cases']] : []), ['turn', 'Turnaround'], ['before', 'Before you order'], ['faq', 'FAQs'], ['contact', 'Contact']];
  const n = k => String(secs.findIndex(x => x[0] === k) + 1).padStart(2, '0');
  const head = (k, kick, h, p) => `<p class="pbcn">${n(k)}</p><p class="pbkick">${kick}</p><h2>${h}</h2>${p ? `<p class="pbcp">${p}</p>` : ''}`;
  const groups = ['Landscape', 'Square', 'Portrait'].filter(g => A.some(x => shapeOf(x) === g));
  const phones = String(b.phones || '').split(/[,/]+/).map(x => x.trim()).filter(Boolean);
  return `<section class="pbcat"><div class="pbcathd"><p class="pbkick">PHOTOBOOK CATALOGUE</p><h2>Photobooks made to last a lifetime.</h2><p>Every size, cover, case and turnaround, with prices. Then make your book yourself, or let us design it for you.</p></div>
    <nav class="pbcnav">${secs.map(([k, t]) => `<a href="#pbc-${k}" data-jump="${k}"><i>${n(k)}</i>${t}</a>`).join('')}</nav>
    <section class="pbcs" id="pbc-types">${head('types', 'BOOK TYPES', 'Two ways to make your book.', '')}
      <div class="pbways"><a class="pbway dk" href="#photobook/new" data-help="0"><span class="pbic">✨</span><b>Design it yourself</b><p>Auto build lays out every page in seconds. Shuffle any spread, swap and crop photos. Nothing to install.</p><u>Start designing →</u></a>
      <a class="pbway" href="#photobook/new" data-help="1"><span class="pbic">♡</span><b>We design it for you</b><p>Choose your book, add your photos and press send. Our designers lay it out and send you a link to check and approve.</p><u>Send us your photos →</u></a></div></section>
    <section class="pbcs" id="pbc-sizes">${head('sizes', 'SIZES & PRICES', 'Choose your size.', `${first ? `Every book comes with ${first.pages} pages included. ` : ''}Extra pages can be added while you design it.`)}
      ${groups.map(g => `<p class="pbcg">${g}</p><div class="pbsizes">${A.filter(x => shapeOf(x) === g).map(x => `<a href="#photobook/new" data-a="${esc(x.id)}"><span class="pbsz" style="aspect-ratio:${x.w}/${x.h}"><i></i></span><b>${esc(x.name)}</b><small>${x.w} × ${x.h} cm · ${x.pages} pages</small><em>${fmt(x.price)}</em>${x.extra ? `<small>+${fmt(x.extra)} for 2 more pages</small>` : ''}</a>`).join('')}</div>`).join('')}</section>
    ${C.length ? `<section class="pbcs" id="pbc-covers">${head('covers', 'COVER OPTIONS', 'Covers & materials.', `${C.some(c => c.price) ? 'Prices show where a cover costs more.' : 'Any cover you choose comes with your book at no extra cost.'} Your names, a date or a message go on the front.`)}
      <div class="pbcvt">${Object.keys(COVER_TYPES).filter(t => C.some(c => c.type === t)).map(t => `<div><b>${esc(COVER_TYPES[t])}</b><p>${esc(COVER_INFO[t] || '')}</p><span>${C.filter(c => c.type === t).map(c => `<i title="${esc(c.name)}"><u style="background:${t === 'photo' ? 'linear-gradient(135deg,#c9a227,#36013d)' : coverFace(c)}"></u>${esc(c.name)}${c.price ? ` <em>+${fmt(c.price)}</em>` : ''}</i>`).join('')}</span></div>`).join('')}</div></section>` : ''}
    ${K.length ? `<section class="pbcs" id="pbc-cases">${head('cases', 'BOOK CASES', 'Protect & present.', 'Optional cases to keep your book safe. Add one when you choose your book.')}
      <div class="pbcards">${K.map(k => `<div><b>${esc(k.name)}</b><p>${esc(k.desc || '')}</p><em>${fmt(k.price)}</em></div>`).join('')}</div></section>` : ''}
    <section class="pbcs" id="pbc-turn">${head('turn', 'TURNAROUND', S.length ? 'Standard & express.' : 'How long it takes.', 'Working days are Monday to Saturday, counted from when you send your book.')}
      <div class="pbcards"><div><i>01</i><b>Standard</b><p>Ready in about ${esc(days ? days.words : '5 to 7 working days')}.</p><em>Included</em></div>${S.map((x, i) => `<div><i>${String(i + 2).padStart(2, '0')}</i><b>⚡ ${esc(x.name)}</b><p>${esc(x.desc || 'Ready in about ' + (leadTime(x.days) || { words: x.days }).words)}.</p><em>${x.mult ? (x.mult === 2 ? 'Double the book price' : `${x.mult} × the book price`) : x.add ? `${fmt(x.add)} extra` : 'No extra cost'}</em></div>`).join('')}</div></section>
    <section class="pbcs" id="pbc-before">${head('before', 'BEFORE YOU ORDER', 'Good to know.', '')}<ol class="pblist">${terms.map(t => `<li>${esc(t)}</li>`).join('')}</ol></section>
    <section class="pbcs" id="pbc-faq">${head('faq', 'COMMON QUESTIONS', 'FAQs.', 'Quick answers to what people ask us most.')}<div class="pbfaq">${faq.map(x => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join('')}</div></section>
    <section class="pbcs" id="pbc-contact">${head('contact', 'TALK TO US', 'Get in touch.', 'Questions big or small, we are one message away.')}
      <div class="pbcards">${phones.length ? `<div><b>Phone</b><p>${phones.map(p => `<a href="tel:${esc(p.replace(/\s/g, ''))}">${esc(p)}</a>`).join('<br>')}</p></div>` : ''}${wa(b) ? `<div><b>WhatsApp</b><p><a href="${wa(b)}" target="_blank" rel="noopener">Chat with us</a></p></div>` : ''}${data.email ? `<div><b>Email</b><p><a href="mailto:${esc(data.email)}">${esc(data.email)}</a></p></div>` : ''}${b.address ? `<div><b>Location</b><p>${esc(b.address)}</p></div>` : ''}${data.hours ? `<div><b>Hours</b><p>${esc(data.hours)}</p></div>` : ''}</div>
      ${data.note ? `<p class="fnote">🚚 ${esc(data.note)}</p>` : ''}</section></section>`;
}
/** New album: choose the photos (this device, the online gallery, Google Drive or a link), then choose the book. */
const newAlbum = start => newAlbumDialog(async (list, title) => {
  if (P.pages.length || P.photos.length) await newBook(); // the book that was open stays on the shelf
  pending = list; P.help = false; P.teaser = teaseNext; teaseNext = false;
  P.title = P.title || String(title || '').replace(/[_-]+/g, ' ').trim().slice(0, 60);
  location.hash = '#photobook/new';
}, start);
/** The bookcase: every book made on this device, standing in its cubby with its cover facing out. */
async function shelf(el) {
  const box = el.querySelector('#pbcubs'); if (!box) return;
  const live = BOOKS.filter(x => !x.del), cnt = { all: live.length, design: live.filter(x => x.st !== 'ordered').length, ordered: live.filter(x => x.st === 'ordered').length, del: BOOKS.filter(x => x.del).length };
  const fl = el.querySelector('#pbfl');
  fl.innerHTML = [['all', 'All books'], ['design', 'Designing'], ['ordered', 'Ordered'], ['del', 'Recently deleted']].map(([k, t]) => `<option value="${k}" ${shelfFilter === k ? 'selected' : ''}>${t} (${cnt[k]})</option>`).join('');
  const q = shelfQuery.trim().toLowerCase();
  const list = BOOKS.filter(x => (shelfFilter === 'del' ? x.del : !x.del) && (shelfFilter === 'all' || shelfFilter === 'del' || (shelfFilter === 'ordered') === (x.st === 'ordered')))
    .filter(x => !q || (x.title || '').toLowerCase().includes(q) || (x.code || '').toLowerCase().includes(q))
    .sort((x, y) => (y.at || 0) - (x.at || 0));
  const cells = Math.max(10, Math.ceil((list.length + 1) / 5) * 5);
  const alb = id => data.albums.find(x => x.id === id) || data.albums[0];
  box.innerHTML = Array.from({ length: cells }, (_, i) => {
    const x = list[i];
    if (!x) return `<div class="pbcub2${i === list.length && shelfFilter !== 'del' ? ' add' : ''}"><i class="lamp"></i>${i === list.length && shelfFilter !== 'del' ? `<a href="#photobook/new" class="pbaddbk" data-help="0"><span>＋</span>New book</a>` : ''}</div>`;
    const A = alb(x.album), st = ST[x.st] || ST.design;
    return `<div class="pbcub2"><i class="lamp on"></i><button class="pbbk2" data-id="${esc(x.id)}" title="Open ${esc(x.title || A.name)}" style="aspect-ratio:${A.w}/${A.h};--t:${Math.round(Math.min(22, 7 + (x.spreads || 0) * 0.4))}px"><i class="bkbk"></i><i class="bkpg"></i><i class="bktop"></i><span class="pbbk2c" id="cv-${esc(x.id)}"><span class="pbbk2t">${esc(x.title || A.name)}</span></span><s></s></button>
      <button class="pbbk2m" data-m="${esc(x.id)}" title="More" aria-label="More">⋮</button>
      <p class="pbbk2n"><i style="background:${x.del ? '#888' : st[1]}" title="${x.del ? 'Deleted' : st[0]}"></i>${esc(x.title || 'Untitled book')}<small>${esc(A.w + '×' + A.h)} · ${x.spreads || 0} spread${x.spreads === 1 ? '' : 's'}${x.code ? ' · ' + esc(x.code) : ''}</small></p></div>`;
  }).join('');
  if (!list.length && shelfFilter === 'all' && !q) box.insertAdjacentHTML('beforeend', '<p class="pbshelf-empty">Your bookshelf is empty. Press ＋ CREATE and choose your photos: your first book will stand here.</p>');
  if (!list.length && q) box.insertAdjacentHTML('beforeend', `<p class="pbshelf-empty">No book called “${esc(shelfQuery)}”.</p>`);
  box.querySelectorAll('[data-help]').forEach(x => x.onclick = e => { e.preventDefault(); newAlbum(''); });
  const open = async id => { const x = BOOKS.find(y => y.id === id); if (x && x.del) return bookMenu(id, null); if (id !== P.id) await openBook(id); location.hash = '#photobook/edit'; };
  box.querySelectorAll('.pbbk2').forEach(x => {
    x.onclick = () => open(x.dataset.id);
    x.oncontextmenu = e => { e.preventDefault(); bookMenu(x.dataset.id, e); };
  });
  box.querySelectorAll('[data-m]').forEach(x => x.onclick = e => { e.stopPropagation(); bookMenu(x.dataset.m, e); });
  // the covers, drawn like the real thing, as their photos load
  for (const x of list) {
    try {
      const B = x.id === P.id ? P : await kv('bk:' + x.id);
      if (!B) continue;
      const keys = [B.cs && B.cs.k, ...(B.cx || []).map(c => c && c.k), ...(B.pages || []).flatMap(p => p.s.filter(Boolean).map(s2 => s2.k)).slice(0, 6)].filter(Boolean);
      for (const k of keys) if (!shelfURLs.has(k) && !thumbs.has(k)) { const t = await kv('th:' + k).catch(() => null); if (t) shelfURLs.set(k, URL.createObjectURL(t)); }
      const src2 = k => thumbs.get(k) || shelfURLs.get(k) || '';
      const A = alb(B.album), C = (data.covers || []).find(c => c.id === B.cover), at = document.getElementById('cv-' + x.id);
      if (at) at.innerHTML = coverHTML({ ...blank(), ...B }, A, C, src2);
    } catch { /* a cover that will not draw keeps its plain title */ }
  }
}
/** The book's menu: open, rename, duplicate, delete (or, in Recently deleted, put back / delete for good). */
function bookMenu(id, e) {
  document.querySelectorAll('.pbbkmenu').forEach(x => x.remove());
  const x = BOOKS.find(y => y.id === id); if (!x) return;
  const m = document.createElement('div'); m.className = 'pbbkmenu';
  m.innerHTML = x.del ? `<button data-a="back">↺ Put back on the shelf</button><hr><button data-a="gone" class="red">🗑 Delete for good</button>`
    : `<button data-a="open">📖 Open</button>${x.code ? `<a href="#frames/track/${esc(x.code)}">🚚 Track the order</a>` : ''}<hr><button data-a="ren">✎ Rename…</button><button data-a="dup">⧉ Duplicate</button><hr><button data-a="del" class="red">🗑 Delete</button>`;
  document.body.appendChild(m);
  const r = e && e.clientX ? { x: e.clientX, y: e.clientY } : (() => { const b = document.querySelector(`[data-id="${CSS.escape(id)}"]`)?.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 }; })();
  m.style.left = Math.min(r.x, innerWidth - 220) + 'px'; m.style.top = Math.min(r.y, innerHeight - m.offsetHeight - 10) + 'px';
  const shut = () => { m.remove(); document.removeEventListener('pointerdown', away, true); };
  const away = ev => { if (!m.contains(ev.target)) shut(); };
  setTimeout(() => document.addEventListener('pointerdown', away, true));
  const redraw = () => { const el = document.getElementById('pub'); if (el) shelf(el); };
  m.querySelectorAll('[data-a]').forEach(b2 => b2.onclick = async () => {
    shut();
    const a2 = b2.dataset.a;
    if (a2 === 'open') { if (id !== P.id) await openBook(id); location.hash = '#photobook/edit'; return; }
    if (a2 === 'ren') {
      const t = await askText('The name of this book:', x.title || ''); if (t === null) return;
      const B = id === P.id ? P : await kv('bk:' + id); if (!B) return;
      B.title = t.trim().slice(0, 60); x.title = B.title;
      if (id === P.id) await flush(); else { await kv('bk:' + id, B); await saveIndex(); }
    }
    if (a2 === 'dup') {
      if (id === P.id) await flush();
      const B = await kv('bk:' + id); if (!B) return;
      const C = { ...JSON.parse(JSON.stringify(B)), id: crypto.randomUUID(), title: `${B.title || 'Book'} (copy)`.slice(0, 60), ordered: '', track: '', up: {} };
      await kv('bk:' + C.id, C); BOOKS.unshift(entryOf(C)); await saveIndex();
    }
    if (a2 === 'del') { x.del = Date.now(); await saveIndex(); if (id === P.id) await newBook(); }
    if (a2 === 'back') { x.del = 0; await saveIndex(); }
    if (a2 === 'gone') { if (!await ask(`Delete "${x.title || 'this book'}" for good? Its pages and the photos only it uses are taken off this device. This cannot be undone.`)) return; await purgeBook(id); }
    redraw();
  });
}

/* ---------- choose the book and the cover ---------- */
let pendU = null;
const pendURLs = (reset = false) => { if (reset || !pending) { (pendU || []).forEach(u => URL.revokeObjectURL(u)); pendU = null; if (reset || !pending) return []; } return (pendU ||= pending.slice(0, 9).map(f => URL.createObjectURL(f))); };
function specs(el, b) {
  const A = data.albums, C = data.covers || [];
  if (!A.find(a => a.id === P.album)) P.album = A[0].id;
  if (C.length && !C.find(c => c.id === P.cover && !c.out)) P.cover = (C.find(c => !c.out) || {}).id || '';
  let tab = 'all';
  const types = ['all', ...Object.keys(COVER_TYPES).filter(t => C.some(c => c.type === t))];
  /** "What you're getting": the book as it will look, standing in 3D, and everything that comes with it. */
  const youGet = (a, c, pr) => {
    const ph = !c || c.type === 'photo', img = (P.cs && tsrc(P.cs.k)) || pendURLs()[0] || '';
    const tt = `<div class="pbct"><b>${esc(P.title || '')}</b>${P.sub ? `<small>${esc(P.sub)}</small>` : ''}</div>`;
    const face = ph ? `<div class="pbp pbcov ph" style="aspect-ratio:${a.w}/${a.h};background:${img ? `center/cover url('${img}')` : 'linear-gradient(135deg,#c9a227,#36013d)'}">${P.title || P.sub ? tt : ''}</div>` : coverHTML(P, a, c, tsrc);
    const spreads = Math.round(a.pages / 2), tk = Math.round(Math.min(22, 7 + spreads * 0.4));
    const kind = c ? COVER_TYPES[c.type] || '' : 'Photo cover';
    return `<div class="pbget"><div class="pbget3"><span class="pbbk2" style="aspect-ratio:${a.w}/${a.h};--t:${tk}px"><i class="bkbk"></i><i class="bkpg"></i><i class="bktop"></i><span class="pbbk2c">${face}</span><s></s></span></div>
      <div><p class="pbkick">WHAT YOU'RE GETTING</p><ul>
        <li><b>${esc(a.name)}</b> photobook, ${a.w} × ${a.h} cm (${shapeOf(a).toLowerCase()})</li>
        <li><b>${a.pages} pages</b> included (${spreads} spreads)${a.extra ? `, then ${fmt(a.extra)} for every 2 more` : ''}</li>
        <li><b>${esc(c ? c.name : 'Photo cover')}</b>${kind && c && !c.name.toLowerCase().includes(kind.toLowerCase().split(' ')[0]) ? ` (${esc(kind.toLowerCase())})` : ''}: ${esc(COVER_INFO[c ? c.type : 'photo'] || '')}${c && c.price ? ` +${fmt(c.price)}` : ''}</li>
        <li>${P.title ? `<b>“${esc(P.title)}”</b> on the cover` : 'Your names or a date on the cover: type them below'}</li>
        ${bookCase() ? `<li><b>${esc(bookCase().name)}</b>${bookCase().desc ? `: ${esc(bookCase().desc)}` : ''} +${fmt(bookCase().price)}</li>` : ''}
        <li>${speed() ? `<b>⚡ ${esc(speed().name)}</b>: ready in about ${esc(daysText(speed().days))} (${esc(speedCost(speed()))})` : `Ready in about ${esc(daysText(data.days || '5-7'))}`}</li>
        <li>You see and flip through every page before you order</li>
        ${data.note ? `<li>${esc(data.note)}</li>` : ''}
      </ul><p class="pbgetp">${fmt(pr.one || 0)}<small> for this book</small></p></div></div>`;
  };
  const draw = () => {
    const a = album(), c = cover(), pr = albumPrice(a, c, Math.max(a.pages, P.pages.length), 1, extras());
    el.innerHTML = `${top(b)}<a class="fback" href="#photobook">← Back to photobooks</a>
      <div class="pbspec"><div>${pending ? `<div class="pbmos"><span>${pendURLs().map(u => `<img src="${u}" alt="">`).join('')}</span><p><b>${pending.length} photo${pending.length === 1 ? '' : 's'}</b><small>They are read when you start designing.</small><label class="pbb sm">Change folder<input type="file" id="pbdir2" webkitdirectory multiple hidden></label></p></div>` : ''}<h2>${pending ? 'New album' : 'Choose your book'}</h2>
        <p class="pbrh">Album size</p>
        ${['Square', 'Landscape', 'Portrait'].filter(g => A.some(x => shapeOf(x) === g)).map(g => `<div class="pbszg"><small>${g}</small><div class="pbalb">${A.filter(x => shapeOf(x) === g).map(x => `<button data-a="${esc(x.id)}" aria-pressed="${x.id === P.album}">${bookPic(x, pendURLs()[0] || (P.cs && tsrc(P.cs.k)))}<b>${esc(x.name)}</b><small>${x.w} × ${x.h} cm · ${x.pages} pages</small><em>${fmt(x.price)}</em></button>`).join('')}</div></div>`).join('')}
        <label class="pbfld"><span>Title on the cover</span><input id="pbti" maxlength="60" placeholder="e.g. Ama & Kofi" value="${esc(P.title)}"></label>
        <label class="pbfld"><span>Small line under it (optional)</span><input id="pbsu" maxlength="60" placeholder="e.g. 12 December 2026" value="${esc(P.sub)}"></label>
        <div class="pbfld"><span>Spacing between photos</span><div class="pbgaps">${Object.entries(PB_GAPS).map(([k, n]) => `<button data-g="${k}" aria-pressed="${(P.gap || 'classic') === k}"><i class="g-${k}"><u></u><u></u><u></u><u></u></i>${esc(n)}</button>`).join('')}</div></div>
        <label class="pbchk"><input type="checkbox" id="pbhp" ${P.help ? 'checked' : ''}> Design it for me: I will add the photos, you lay out the pages</label>
        ${(data.cases || []).length ? `<div class="pbfld"><span>Book case</span><div class="pbopts">${[{ id: '', name: 'No case', desc: 'The book on its own' }, ...data.cases].map(x => `<button data-bc="${esc(x.id)}" aria-pressed="${(bookCase() ? P.bcase : '') === x.id}"><b>${esc(x.name)}</b><small>${esc(x.desc || '')}</small><em>${x.id ? '+' + fmt(x.price) : 'Included'}</em></button>`).join('')}</div></div>` : ''}
        ${(data.speeds || []).length ? `<div class="pbfld"><span>How fast do you need it?</span><div class="pbopts">${[{ id: '', name: 'Standard', days: data.days || '5-7', desc: '' }, ...data.speeds].map(x => `<button data-sp="${esc(x.id)}" aria-pressed="${(speed() ? P.speed : '') === x.id}"><b>${x.id ? '⚡ ' : ''}${esc(x.name)}</b><small>${esc(x.desc || ('Ready in about ' + daysText(x.days)))}</small><em>${x.id ? esc(speedCost(x)) : 'Included'}</em></button>`).join('')}</div><small class="pbhint">Working days are Monday to Saturday, counted from when you send your book.</small></div>` : ''}
        <div class="pbtot"><span>${esc(a.name)}${c ? ` · ${esc(c.name)}` : ''}${bookCase() ? ` · ${esc(bookCase().name)}` : ''}${speed() ? ` · ${esc(speed().name)}` : ''}<br><small>${a.pages} pages included${a.extra ? `, ${fmt(a.extra)} for each 2 more` : ''}</small></span><b>${fmt(pr.one || 0)}</b></div>
        <a class="pbgo" href="#photobook/edit">${P.pages.length ? 'Back to my book' : 'Start designing'} →</a></div>
      <div>${youGet(a, c, pr)}${C.length ? `<p class="pbkick">THE COVER COLLECTION</p><h2>A beautiful beginning.</h2>
        <div class="pbtabs">${types.map(t => `<button data-t="${t}" aria-pressed="${t === tab}">${t === 'all' ? 'All' : esc(COVER_TYPES[t])}</button>`).join('')}</div>
        ${tab !== 'all' && COVER_INFO[tab] ? `<p class="pbcvd">${esc(COVER_INFO[tab])}</p>` : ''}
        <div class="pbcovs">${C.filter(x => tab === 'all' || x.type === tab).map(x => `<button data-c="${esc(x.id)}" aria-pressed="${x.id === P.cover}" ${x.out ? 'disabled' : ''}><i style="background:${x.type === 'photo' ? ((P.cs && tsrc(P.cs.k)) || pendURLs()[0] ? `center/cover url('${(P.cs && tsrc(P.cs.k)) || pendURLs()[0]}')` : 'linear-gradient(135deg,#c9a227,#36013d)') : coverFace(x)}">${x.type === 'photo' ? '<span>Your photo</span>' : ''}</i><b>${esc(x.name)}</b><small>${x.out ? 'Out of stock' : x.price ? '+' + fmt(x.price) : 'Included'}</small></button>`).join('')}</div>` : ''}</div></div>`;
    el.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { P.album = x.dataset.a; save(); draw(); });
    el.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { P.cover = x.dataset.c; save(); draw(); });
    el.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { tab = x.dataset.t; draw(); });
    el.querySelectorAll('[data-bc]').forEach(x => x.onclick = () => { P.bcase = x.dataset.bc; save(); draw(); });
    el.querySelectorAll('[data-sp]').forEach(x => x.onclick = () => { P.speed = x.dataset.sp; save(); draw(); });
    el.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { P.gap = x.dataset.g; P.sp = { ...GAP_CM[P.gap] }; P.pages.forEach(p => delete p.sp); save(); draw(); });
    const regets = () => { const g = el.querySelector('.pbget'); if (g) g.outerHTML = youGet(album(), cover(), albumPrice(album(), cover(), Math.max(album().pages, P.pages.length), 1, extras())); };
    el.querySelector('#pbti').oninput = e => { P.title = e.target.value; save(); regets(); };
    el.querySelector('#pbsu').oninput = e => { P.sub = e.target.value; save(); regets(); };
    el.querySelector('#pbhp').onchange = e => { P.help = e.target.checked; save(); };
    const d2 = el.querySelector('#pbdir2'); if (d2) d2.onchange = e => { const l = [...e.target.files].filter(f => /\.(jpe?g|png|webp)$/i.test(f.name)); if (l.length) { pendURLs(true); pending = l; draw(); } };
    el.querySelector('.pbgo').onclick = () => { const a2 = album(); if (P.pages.length < a2.pages) { P.pages = P.pages.concat(Array.from({ length: a2.pages - P.pages.length }, () => ({ l: 'one', s: [null], t: '' }))); } cur = 0; sel = null; save(); };
  };
  draw();
  window.scrollTo(0, 0);
}

/* ---------- the editor (laid out like a pro album designer: photos left, the spread in the middle, tools right) ---------- */
const SWATCH = ['#ffffff', '#f3ece1', '#efe3e3', '#1b1b1d', '#5a3d24', '#36013d', '#c9a227'];
const momentsOf = list => { // photos cut into moments wherever 20 minutes pass with no photo
  const out = []; let g = null;
  storyOrder(list).forEach(p => { if (!g || !p.t || !g.to || p.t - g.to > 20 * 60000) { g = { from: p.t, to: p.t, ph: [] }; out.push(g); } g.ph.push(p); if (p.t) g.to = p.t; });
  return out;
};
const clock = t => (t ? new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
let teaseNext = false; // the next new album is a teaser for a client (opened from a gallery in the studio app)
let pending = null; // photos chosen from Create → New album, read once the editor opens
let coverTab = 'design', panel = 'layout', bgTab = 'plain', bgWhich = 'both', stripMode = 'spreads', leftTab = 'photos', filt = 'all', sortBy = 'old', query = '', everySp = true;
const hist = { list: [], at: -1 };
const moreLays = {}; // photo count → layouts made up this visit
/** Layouts you drew or saved, kept on this device for every book: [{ id, name, r }]. */
const myLays = v => { try { if (v) localStorage.setItem('pb-mylay', JSON.stringify(v.slice(-200))); const L = JSON.parse(localStorage.getItem('pb-mylay') || '[]'); return Array.isArray(L) ? L.map(x => ({ ...x, r: cleanRects(x.r) })).filter(x => x.r.length) : []; } catch { return []; } };

function editor(el, b) {
  el.classList.add('pbedw');
  const a = album();
  const usedKeys = () => { const u = new Map(); const add = s => s && u.set(s.k, (u.get(s.k) || 0) + 1); P.pages.forEach(p => p.s.forEach(add)); add(P.cs); (P.cx || []).forEach(add); return u; };
  const slotAt = (pg, j) => (pg === 'c' ? (j ? (P.cx || [])[j - 1] || null : P.cs) : P.pages[pg] && P.pages[pg].s[j]);
  const setSlot = (pg, j, v) => { if (pg === 'c') { if (j) { P.cx = [...(P.cx || []), null, null].slice(0, 2); P.cx[j - 1] = v; } else P.cs = v; } else P.pages[pg].s[j] = v; };
  const photoCover = () => !cover() || cover().type === 'photo';
  const pagesOn = () => (cur === 0 ? [] : [2 * cur - 2, 2 * cur - 1]);
  const gap = () => bookGap(P, a);
  let tgt = null; // the page picked by tapping its background
  const pgOf = () => (sel && sel.pg !== 'c' ? sel.pg : tgt !== null && pagesOn().includes(tgt) ? tgt : pagesOn()[0]); // the page the right-hand tools work on

  // undo / redo: a snapshot of the pages after each change, with a name for the History list
  const snap = () => JSON.stringify({ pages: P.pages, cs: P.cs, cx: P.cx || null, cd: P.cd || '', cc: P.cc || '', title: P.title, sub: P.sub, sp: P.sp || null, gap: P.gap });
  const commit = label => {
    const s = snap(); if (hist.list[hist.at] && hist.list[hist.at].s === s) return;
    hist.list = hist.list.slice(0, hist.at + 1); hist.list.push({ label, s, t: Date.now() });
    if (hist.list.length > 80) hist.list.shift(); hist.at = hist.list.length - 1;
  };
  const goHist = i => {
    if (i < 0 || i >= hist.list.length) return;
    const d = JSON.parse(hist.list[i].s); hist.at = i;
    P.pages = d.pages; P.cs = d.cs; P.cx = d.cx || undefined; P.cd = d.cd || undefined; P.cc = d.cc || undefined; P.title = d.title ?? P.title; P.sub = d.sub ?? P.sub; P.sp = d.sp || undefined; P.gap = d.gap;
    sel = null; shuf = null; save(); draw(true);
  };
  const done = (label, full = false) => { save(); commit(label); draw(full); };
  if (photoCover() && !P.cd) P.cd = 'full'; // a photo cover wraps round the back too
  if (!hist.list.length) commit('Opened the book');

  el.innerHTML = `<div class="pbx2">
    <header class="pbbar"><a href="#photobook" class="pbx" aria-label="Back to the shelf">←</a><nav class="pbmenu" id="pbmenu"></nav><div class="pbtt"><b>${esc(P.title || a.name)}</b><small id="pbinfo"></small></div>
      <div class="pbur"><button class="pbic2" id="pbun1" title="Undo (Ctrl+Z)">↶</button><button class="pbic2" id="pbre1" title="Redo (Ctrl+Y)">↷</button></div>
      <button class="pbb" id="pbprev" title="Flip through the book">👁 Flip through</button>${canMakeVideo() ? '<button class="pbb" id="pbvid" title="Make a flip-book video: a teaser for WhatsApp status, TikTok or the client">🎬 Video</button>' : ''}
      <button class="pbb" id="pbauto">✨ Auto build</button><a class="pbb" href="#photobook/new">⚙ Book & cover</a><button class="pbb gold" id="pbord">Check & order</button><button class="pbb pbmt" id="pbmt">Tools</button></header>
    <aside class="pbL"><div class="pbtabs2"><button data-lt="photos">Photos</button><button data-lt="hist">History</button><label class="pbadd2" title="Add photos">＋<input type="file" id="pbin" accept="image/jpeg,image/png,image/webp" multiple hidden></label></div>
      <div id="pblb"></div></aside>
    <main class="pbC"><div class="pbguide"><span class="g1">Page edge: cut off past it</span><span class="g2">Keep faces and words inside</span><span class="g3">Fold</span></div>
      <div class="pbstage"><button class="pbnav l" id="pbl" aria-label="Previous spread">«</button><div class="pbspread" id="pbsp"></div><button class="pbnav r" id="pbr" aria-label="Next spread">»</button></div>
      <div class="pbsel" id="pbsel"></div>
      <div class="pbft" id="pbft"></div>
      <div class="pbsb"><div class="pbtabs2 sm"><button data-sm="story">≡ Story</button><button data-sm="spreads">▦ Spreads</button></div><span class="pbsep"></span><button class="pbb sm dk" id="pball">▦ All spreads</button><button class="pbb sm dk" id="pbadd">＋ Add spread</button></div>
      <div class="pbstrip" id="pbst"></div></main>
    <aside class="pbR"><div class="pbtabs2"><button data-pt="layout">Layout</button><button data-pt="bg">Background</button><button data-pt="text">Text</button></div><div id="pbrb"></div></aside></div>`;

  const $ = s => el.querySelector(s);
  const sp = $('#pbsp'), st = $('#pbst'), rb = $('#pbrb'), lb = $('#pblb'), ft = $('#pbft'), sb = $('#pbsel');
  const info = () => {
    const u = usedKeys(), pr = albumPrice(a, cover(), P.pages.length, 1, extras());
    $('#pbinfo').textContent = `${a.name} · ${P.pages.length / 2} spreads · ${[...u.keys()].filter(k => views.has(k) || thumbs.has(k)).length}/${P.photos.length} photos used${pr.ok ? ' · ' + fmt(pr.one) : ''}`;
    $('#pbun1').disabled = hist.at <= 0; $('#pbre1').disabled = hist.at >= hist.list.length - 1;
  };
  const draw = (full = false) => {
    cur = Math.max(0, Math.min(spreads() - 1, cur));
    if (shuf && shuf.cur !== cur) shuf = null;
    const st0 = sp.parentElement, W = st0.clientWidth - 110, H = st0.clientHeight - 40;
    const one = cur === 0 && !photoCover(), ratio = a.w / a.h, pw = one ? Math.min(W * 0.5, H * ratio) : Math.min(W / 2, H * ratio);
    sp.style.setProperty('--pw', Math.max(120, Math.round(pw)) + 'px');
    sp.className = 'pbspread' + (one ? ' one' : cur === 0 ? ' cvsp' : '');
    sp.innerHTML = cur === 0 ? (one ? coverHTML(P, a, cover(), src, { edit: true, sel: sel && sel.pg === 'c' }) : coverPages(P, a, src, { edit: true, sel: sel && sel.pg === 'c' ? sel.j : -1 }).join('') + '<i class="pbfold"></i><span class="cvlab l">Back cover</span><span class="cvlab r">Front cover</span>')
      : pagesOn().map(i => pageHTML(P.pages[i], a, src, { edit: true, pg: i, sel: sel && sel.pg === i ? sel.j : -1, num: i + 1, gap: gap() })).join('') + '<i class="pbfold"></i>';
    $('#pbl').disabled = cur === 0; $('#pbr').disabled = cur >= spreads() - 1;
    el.querySelectorAll('[data-pt]').forEach(x => x.setAttribute('aria-pressed', x.dataset.pt === panel));
    el.querySelectorAll('[data-lt]').forEach(x => x.setAttribute('aria-pressed', x.dataset.lt === leftTab));
    el.querySelectorAll('[data-sm]').forEach(x => x.setAttribute('aria-pressed', x.dataset.sm === stripMode));
    floatBar(); selBar(); right(); strip(full); left(); info(); wire();
  };

  /* ----- the bar under the spread: change each page's layout, Shuffle, Swap ----- */
  const fitsOf = pg => { const n = P.pages[pg].s.filter(Boolean).length || 1; return Object.keys(PB_LAYOUTS).filter(k => PB_LAYOUTS[k].n === n); };
  const mini = (l, cls = '', r) => `<i class="pbmini ${cls}" style="aspect-ratio:${a.w}/${a.h}">${pageRects(l, gap(), r).map(b => `<u style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%${b[4] ? `;transform:rotate(${b[4]}deg)` : ''}"></u>`).join('')}</i>`;
  const floatBar = () => {
    if (cur === 0 && photoCover()) {
      const ids = Object.keys(COVER_DESIGNS), d0 = COVER_DESIGNS[P.cd] ? P.cd : 'full';
      ft.innerHTML = `<span class="pbfl">Cover design</span><button data-cd="-1" title="Previous design">‹</button><b class="cvnm">${esc(COVER_DESIGNS[d0])}</b><button data-cd="1" title="Next design">›</button><button class="pbfb gold" id="pbcshuf" title="Try a design at random">🔀 Shuffle</button>`;
      ft.querySelectorAll('[data-cd]').forEach(x => x.onclick = () => { const i = ids.indexOf(d0); setDesign(ids[(i + +x.dataset.cd + ids.length) % ids.length]); });
      $('#pbcshuf').onclick = () => { const o = ids.filter(k => k !== d0); setDesign(o[Math.floor(Math.random() * o.length)]); };
      return; }
    if (cur === 0) { ft.innerHTML = `<span class="pbfl">Cover</span><input id="pbct" maxlength="60" placeholder="Title" value="${esc(P.title)}"><input id="pbcs" maxlength="60" placeholder="Small line" value="${esc(P.sub)}">`;
      const redraw = () => { save(); sp.innerHTML = coverHTML(P, a, cover(), src, { edit: true, sel: sel && sel.pg === 'c' }); wire(); };
      $('#pbct').oninput = e => { P.title = e.target.value; redraw(); }; $('#pbcs').oninput = e => { P.sub = e.target.value; redraw(); };
      return; }
    const [p1, p2] = pagesOn();
    ft.innerHTML = `<span class="pbfl">Left page</span><button data-cy="${p1}" data-d="-1" title="Previous layout">‹</button>${mini(P.pages[p1].l, '', P.pages[p1].r)}<button data-cy="${p1}" data-d="1" title="Next layout">›</button>
      <button class="pbfb gold" id="pbshuf" title="Try another layout for both pages (↑ ↓ keys)">🔀 Shuffle</button><button class="pbfb" id="pbswp" title="Swap the left and right pages">⇄ Swap</button>
      <button data-cy="${p2}" data-d="-1" title="Previous layout">‹</button>${mini(P.pages[p2].l, '', P.pages[p2].r)}<button data-cy="${p2}" data-d="1" title="Next layout">›</button><span class="pbfl">Right page</span>
      <span class="pbshl" id="pbshl">${shuf ? `${shuf.i + 1} / ${shuf.opts.length}` : ''}</span>`;
    ft.querySelectorAll('[data-cy]').forEach(x => x.onclick = () => {
      const pg = +x.dataset.cy, f = fitsOf(pg), i = f.indexOf(P.pages[pg].l), nx = f[(i + +x.dataset.d + f.length) % f.length];
      setLayout(pg, nx);
    });
    $('#pbshuf').onclick = () => shuffle(1);
    $('#pbswp').onclick = () => { const t = P.pages[p1]; P.pages[p1] = P.pages[p2]; P.pages[p2] = t; sel = null; shuf = null; done('Swapped the pages'); };
  };
  const setDesign = id => { P.cd = id; sel = null; done(`Cover: ${COVER_DESIGNS[id]}`); };
  const setLayout = (pg, l, r) => {
    const old = P.pages[pg].s.filter(Boolean), L = layoutOf(l, r), phs = old.map(o => photoOf(o.k)).filter(Boolean);
    const base = { ...P.pages[pg] }; delete base.r;
    P.pages[pg] = phs.length === L.n && phs.length === old.length ? { ...base, ...fillPage(l, phs, a, P.pages[pg].t, r), bg: P.pages[pg].bg, band: P.pages[pg].band, w: P.pages[pg].w, sp: P.pages[pg].sp, fx: P.pages[pg].fx } : { ...base, l, ...(l === 'u' ? { r: L.s } : {}), s: L.s.map((_, j) => old[j] || null) };
    sel = null; shuf = null; done(`Page ${pg + 1}: ${L.name}`);
  };

  /* ----- design your own layout: drag boxes, size them by the corner, tilt them; snaps to the page and the other boxes ----- */
  const layoutMaker = pg => {
    let R = pageRects(P.pages[pg].l, gap(), P.pages[pg].r).map(b => [b[0], b[1], b[2], b[3], b[4] || 0]), on = 0;
    const m = document.createElement('div'); m.className = 'cgm pblm';
    m.innerHTML = `<div class="cgmb pblmb" role="dialog" aria-modal="true"><h2>✎ Design your own layout</h2><p class="cgnote">Drag a box to move it, drag its corner to size it. Boxes snap to the page edges and to each other.</p>
      <div class="pblmp" style="aspect-ratio:${a.w}/${a.h};width:min(100%,calc(52vh * ${(a.w / a.h).toFixed(3)}))"></div>
      <div class="pblmt"><button class="pbb sm" id="lmadd">＋ Add a box</button><button class="pbb sm" id="lmdel">Delete box</button><label class="pbzm">Tilt <input type="range" id="lmrot" min="-20" max="20" step="1"></label><button class="pbb sm" id="lmfill" title="Stretch the boxes to the page edges">Fill the page</button><button class="pbb sm" id="lmrand">✨ Surprise me</button></div>
      <label class="pbfld"><span>Name (to save it)</span><input id="lmname" maxlength="40" placeholder="My layout ${myLays().length + 1}"></label>
      <button class="cgb gold" id="lmsave">Save to My layouts and use it</button> <button class="cgskip" id="lmuse">Just use it here</button> <button class="cgskip" id="lmx">Cancel</button></div>`;
    document.body.appendChild(m);
    const pv = m.querySelector('.pblmp'), rot = m.querySelector('#lmrot'), r2 = v => Math.round(v * 2) / 2;
    const paint = () => {
      pv.innerHTML = R.map((b, i) => `<div class="lmb${i === on ? ' on' : ''}" data-i="${i}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%;transform:rotate(${b[4]}deg)"><b>${i + 1}</b><i class="lmh" data-i="${i}"></i></div>`).join('');
      rot.value = R[on] ? R[on][4] : 0; rot.disabled = !R[on];
      m.querySelector('#lmsave').disabled = m.querySelector('#lmuse').disabled = !R.length;
    };
    const snap = (v, i, k) => { // an edge near the page edge or another box's edge sticks to it
      const T = [0, 100, 50]; R.forEach((b, j) => { if (j !== i) T.push(b[k], b[k] + b[k + 2]); });
      for (const t of T) if (Math.abs(v - t) < 1.5) return t;
      return r2(v);
    };
    pv.onpointerdown = e => {
      const box = e.target.closest('.lmb'); if (!box) return;
      const i = +box.dataset.i, size = e.target.classList.contains('lmh'), P0 = pv.getBoundingClientRect(), b0 = R[i].slice(), x0 = e.clientX, y0 = e.clientY;
      on = i; paint(); e.preventDefault(); pv.setPointerCapture(e.pointerId);
      pv.onpointermove = ev => {
        const dx = (ev.clientX - x0) / P0.width * 100, dy = (ev.clientY - y0) / P0.height * 100, b = R[i];
        if (size) { b[2] = Math.max(5, snap(b0[0] + b0[2] + dx, i, 0) - b0[0]); b[3] = Math.max(5, snap(b0[1] + b0[3] + dy, i, 1) - b0[1]); }
        else {
          let x = snap(b0[0] + dx, i, 0), y = snap(b0[1] + dy, i, 1);
          const xr = snap(b0[0] + dx + b0[2], i, 0) - b0[2], yb = snap(b0[1] + dy + b0[3], i, 1) - b0[3]; // or its far edge sticks
          if (x === r2(b0[0] + dx) && xr !== r2(b0[0] + dx + b0[2]) - b0[2]) x = xr;
          if (y === r2(b0[1] + dy) && yb !== r2(b0[1] + dy + b0[3]) - b0[3]) y = yb;
          b[0] = Math.max(-5, Math.min(105 - b[2], x)); b[1] = Math.max(-5, Math.min(105 - b[3], y));
        }
        const el2 = pv.querySelector(`.lmb[data-i="${i}"]`); Object.assign(el2.style, { left: b[0] + '%', top: b[1] + '%', width: b[2] + '%', height: b[3] + '%' });
      };
      pv.onpointerup = () => { pv.onpointermove = pv.onpointerup = null; };
    };
    rot.oninput = () => { if (R[on]) { R[on][4] = +rot.value; paint(); } };
    m.querySelector('#lmadd').onclick = () => { if (R.length >= 12) return; R.push([35, 35, 30, 30, 0]); on = R.length - 1; paint(); };
    m.querySelector('#lmdel').onclick = () => { R.splice(on, 1); on = Math.max(0, on - 1); paint(); };
    m.querySelector('#lmfill').onclick = () => { // the boxes stretched so the photos reach the page edges (no white edge)
      if (!R.length) return;
      const x0 = Math.min(...R.map(b => b[0])), y0 = Math.min(...R.map(b => b[1])), x1 = Math.max(...R.map(b => b[0] + b[2])), y1 = Math.max(...R.map(b => b[1] + b[3]));
      R = R.map(b => [r2((b[0] - x0) / (x1 - x0) * 100), r2((b[1] - y0) / (y1 - y0) * 100), r2(b[2] / (x1 - x0) * 100), r2(b[3] / (y1 - y0) * 100), b[4]]); paint();
    };
    m.querySelector('#lmrand').onclick = () => { R = randomLayout(Math.max(1, R.length)).map(b => [b[0], b[1], b[2], b[3], b[4] || 0]); on = 0; paint(); };
    const close = () => m.remove();
    m.querySelector('#lmx').onclick = close;
    m.onclick = e => { if (e.target === m) close(); };
    const use = () => { const r = cleanRects(R); close(); setLayout(pg, 'u', r); return r; };
    m.querySelector('#lmuse').onclick = use;
    m.querySelector('#lmsave').onclick = () => { const name = m.querySelector('#lmname').value.trim() || `My layout ${myLays().length + 1}`; const r = use(); myLays([...myLays(), { id: Date.now(), name: name.slice(0, 40), r }]); right(); hint(`Saved "${name}" under My layouts.`); };
    paint();
  };

  /* ----- the chosen photo: zoom, swap, crop, star ----- */
  let swapFrom = null;
  const selBar = () => {
    const s = sel && slotAt(sel.pg, sel.j);
    if (!s) { sb.innerHTML = ''; sb.hidden = true; return; }
    const p = photoOf(s.k) || {};
    sb.hidden = false;
    sb.innerHTML = `<label class="pbzm">Zoom <input type="range" id="pbz" min="1" max="3" step="0.02" value="${s.z || 1}"></label><button class="pbb sm dk" id="pbsw">⇄ Swap photo</button><button class="pbb sm dk" id="pbrs">Reset crop</button><button class="pbb sm dk" id="pbst2">${p.star ? '★ Starred' : '☆ Star'}</button><button class="pbb sm dk" id="pbrm">Take off</button><span id="pbdpi"></span>`;
    const z = $('#pbz');
    z.oninput = () => { s.z = +z.value; const im = sp.querySelector(`.pbs[data-pg="${sel.pg}"][data-j="${sel.j}"] img`); if (im) im.style.transform = `scale(${s.z})`; dpiNote(); };
    z.onchange = () => done('Zoomed a photo');
    $('#pbrm').onclick = () => { setSlot(sel.pg, sel.j, null); done('Took a photo off'); };
    $('#pbrs').onclick = () => { Object.assign(s, { x: 50, y: 50, z: 1 }); done('Reset a crop'); };
    $('#pbst2').onclick = () => { p.star = !p.star; save(); selBar(); left(); };
    $('#pbsw').onclick = () => { swapFrom = { ...sel }; hint('Now tap the photo to swap with (on any page).'); $('#pbsw').classList.add('on'); };
    dpiNote();
  };
  const rectOf = (pg, j) => (pg === 'c' ? [0, 0, 100, 100] : pageRects(P.pages[pg].l, P.pages[pg].sp ? { ...P.pages[pg].sp, w: a.w, h: a.h } : gap(), P.pages[pg].r)[j]);
  const dpiNote = () => {
    const n = $('#pbdpi'); if (!n || !sel) return;
    const s = slotAt(sel.pg, sel.j), d = slotDpi(s && photoOf(s.k), a, rectOf(sel.pg, sel.j), s && s.z);
    n.className = d >= 150 ? 'ok' : d >= 100 ? 'meh' : 'bad';
    n.textContent = d >= 150 ? '✓ Sharp' : d >= 100 ? 'A little soft at this size' : 'Too small, may print blurry';
  };
  const shuffle = (dir = 1) => {
    if (cur === 0) return;
    const [p1, p2] = pagesOn();
    if (!shuf) {
      const phs = [...P.pages[p1].s, ...P.pages[p2].s].filter(Boolean).map(s => photoOf(s.k)).filter(Boolean);
      if (!phs.length) return hint('Put some photos on these pages first.');
      const opts = spreadOptions(phs, a, 10);
      if (opts.length < 2) return hint('These photos only fit one way. Add or take off a photo for more layouts.');
      shuf = { cur, opts, i: -1 };
    }
    shuf.i = (shuf.i + dir + shuf.opts.length) % shuf.opts.length;
    const o = shuf.opts[shuf.i], keep = pg => ({ t: P.pages[pg].t, bg: P.pages[pg].bg, band: P.pages[pg].band, w: P.pages[pg].w, sp: P.pages[pg].sp, fx: P.pages[pg].fx });
    P.pages[p1] = { ...o.pages[0], ...keep(p1) }; P.pages[p2] = { ...o.pages[1], ...keep(p2) };
    sel = null; save(); commit(`Shuffled spread ${cur}`); draw();
    hint(`Layout ${shuf.i + 1} of ${shuf.opts.length}: ${o.name}`);
  };

  /* ----- right, on the cover: Design (25 wrap-around looks, a colour) and Names (title and date) ----- */
  const coverPanel = () => {
    el.querySelectorAll('[data-pt]').forEach(x => { x.hidden = true; });
    const d0 = COVER_DESIGNS[P.cd] ? P.cd : 'full', cc = /^#[0-9a-f]{6}$/i.test(P.cc || '') ? P.cc : COVER_COLOURS[0];
    const tabs = `<div class="pbtabs2 cvtabs"><button data-ct="design" aria-pressed="${coverTab === 'design'}">Design</button><button data-ct="names" aria-pressed="${coverTab === 'names'}">Names</button></div>`;
    if (coverTab === 'names') {
      rb.innerHTML = `${tabs}<label class="pbfld"><span>Names</span><input id="cvt" maxlength="60" value="${esc(P.title)}" placeholder="e.g. Ama & Kofi"></label>
        <label class="pbfld"><span>Date</span><input id="cvs" maxlength="60" value="${esc(P.sub)}" placeholder="e.g. 28 November 2026"></label>
        <button class="pbb sm dk" id="cvtoday">Use today's date</button>
        <p class="pbmute">They change everywhere the cover writes them, front and back. Your fonts and moves stay.</p>`;
      const redraw = () => { save(); sp.innerHTML = coverPages(P, a, src, { edit: true, sel: sel && sel.pg === 'c' ? sel.j : -1 }).join('') + '<i class="pbfold"></i><span class="cvlab l">Back cover</span><span class="cvlab r">Front cover</span>'; wire(); $('.pbtt b').textContent = P.title || a.name; };
      $('#cvt').oninput = e => { P.title = e.target.value; redraw(); }; $('#cvs').oninput = e => { P.sub = e.target.value; redraw(); };
      $('#cvt').onchange = () => { commit('Changed the names'); strip(); }; $('#cvs').onchange = () => { commit('Changed the date'); strip(); };
      $('#cvtoday').onclick = () => { P.sub = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); done('Changed the date'); };
    } else {
      rb.innerHTML = `${tabs}<p class="pbrh">Colour</p><div class="pbsws cvcol">${COVER_COLOURS.map(c => `<button class="pbsw" data-cc="${c}" style="background:${c}" aria-pressed="${c === cc}" title="${c}"></button>`).join('')}<label class="pbsw pick" title="Any colour"><input type="color" id="cvcc" value="${cc}"></label></div>
        <div class="cvgrid">${Object.entries(COVER_DESIGNS).map(([id, nm]) => `<button data-cv="${id}" aria-pressed="${id === d0}" title="${esc(nm)}"><span class="cvmini">${coverPages({ ...P, cd: id }, a, tsrc).join('')}</span><small>${esc(nm)}</small></button>`).join('')}</div>`;
      rb.querySelectorAll('[data-cv]').forEach(x => x.onclick = () => setDesign(x.dataset.cv));
      rb.querySelectorAll('[data-cc]').forEach(x => x.onclick = () => { P.cc = x.dataset.cc; done('Cover colour'); });
      $('#cvcc').onchange = e => { P.cc = e.target.value; done('Cover colour'); };
    }
    rb.querySelectorAll('[data-ct]').forEach(x => x.onclick = () => { coverTab = x.dataset.ct; right(); });
  };

  /* ----- right: Layout / Background / Text ----- */
  const right = () => {
    el.querySelectorAll('[data-pt]').forEach(x => { x.hidden = false; });
    if (cur === 0 && photoCover()) return coverPanel();
    if (cur === 0) { rb.innerHTML = `<p class="pbrh">The cover</p><p class="pbmute">${photoCover() ? 'Tap the cover, then a photo on the left. Drag the photo to choose what shows.' : `${esc(cover().name)} cover: your title is pressed on it in gold.`}</p><a class="pbb sm dk" href="#photobook/new">Change the cover</a>`; return; }
    const pg = pgOf(), page = P.pages[pg];
    if (panel === 'layout') {
      const n = page.s.filter(Boolean).length, S = pbSpace(P.sp || GAP_CM[P.gap] || GAP_CM.classic), own = page.sp ? pbSpace(page.sp) : null, V = own || S;
      const full = V.e === 0 && V.g === 0;
      const N = n || 1, sig = r => cleanRects(r).map(b => b.map(v => Math.round(v)).join(',')).join('|'), here = page.l === 'u' ? sig(page.r) : '';
      // every choice in one list, the buttons hold its place: the named layouts, the grids the generator works out, the ones made up for you, and yours
      const lopts = [
        ...Object.keys(PB_LAYOUTS).filter(k => PB_LAYOUTS[k].n === N && !PB_LAYOUTS[k].text).map(k => ({ sec: 'a', l: k, name: PB_LAYOUTS[k].name })),
        ...genLayouts(N, 24).map((r, i) => ({ sec: 'g', l: 'u', r, name: `Grid ${i + 1}` })),
        ...(moreLays[N] || []).map((r, i) => ({ sec: 'm', l: 'u', r, name: `Made for you ${i + 1}` })),
        ...myLays().filter(x => x.r.length === N).map(x => ({ sec: 'y', l: 'u', r: x.r, name: x.name, id: x.id })),
        ...Object.keys(PB_LAYOUTS).filter(k => PB_LAYOUTS[k].n !== N && !PB_LAYOUTS[k].text).sort((x, y) => PB_LAYOUTS[x].n - PB_LAYOUTS[y].n).map(k => ({ sec: 'o', l: k, name: `${PB_LAYOUTS[k].name} (${PB_LAYOUTS[k].n})` })),
      ];
      const btns = sec => lopts.map((o, i) => (o.sec === sec ? `<button data-lo="${i}" title="${esc(o.name)}" aria-pressed="${o.l === 'u' ? sig(o.r) === here : page.l === o.l}" class="${sec === 'o' ? '' : 'fit'}">${mini(o.l, '', o.r)}${o.id ? `<s data-del="${o.id}" title="Delete this layout">×</s>` : ''}</button>` : '')).join('');
      const fx = PB_FX[page.fx] ? page.fx : '';
      rb.innerHTML = `<p class="pbrh">Page ${pg + 1} <small>(tap the other page to change it)</small></p>
        <label class="pbtog"><span>Full bleed</span><input type="checkbox" id="pbfb" ${full ? 'checked' : ''}><i></i></label>
        <div class="pbsl"><span>Space round the edge</span><input type="range" id="pbse" min="0" max="4" step="0.1" value="${V.e}"><b>${V.e} cm</b></div>
        <div class="pbsl"><span>Space between photos</span><input type="range" id="pbsg" min="0" max="3" step="0.1" value="${V.g}"><b>${V.g} cm</b></div>
        <label class="pbtog"><span>Same spacing on every spread</span><input type="checkbox" id="pbev" ${everySp && !page.sp ? 'checked' : ''}><i></i></label>
        <p class="pbrh">Layouts for ${N} photo${N === 1 ? '' : 's'}</p><div class="pblay2">${btns('a')}</div>
        <p class="pbrh">More grids <small>(worked out for ${N})</small></p><div class="pblay2">${btns('g')}</div>
        <p class="pbrh">Made for you</p>${btns('m') ? `<div class="pblay2">${btns('m')}</div>` : '<p class="pbmute">Tap ✨ Make more layouts for new ones, made up for these photos.</p>'}
        <div class="pbrow2"><button class="pbb sm dk" id="pbmore">✨ Make more layouts</button><button class="pbb sm dk" id="pbmine">✎ Design my own</button></div>
        <p class="pbrh">My layouts</p>${lopts.some(o => o.sec === 'y') ? `<div class="pblay2">${btns('y')}</div>` : `<p class="pbmute">None for ${N} photo${N === 1 ? '' : 's'} yet. Design one, or save this page's layout.</p>`}
        <button class="pbb sm dk" id="pbkeep">★ Save this page's layout</button>
        <p class="pbrh">Photo style <small>(this spread)</small></p><div class="pbfxs">${[['', 'None'], ...Object.entries(PB_FX)].map(([k, t]) => `<button data-fx="${k}" aria-pressed="${fx === k}"><span class="pbp fx-${k || 'none'}" style="aspect-ratio:1"><i class="fxb" style="left:22%;top:18%;width:56%;height:56%"></i><span class="pbs" style="left:22%;top:18%;width:56%;height:56%;background:#9aa3ad"></span><i class="fxd" style="left:22%;top:18%;width:56%;height:56%"></i></span><small>${t}</small></button>`).join('')}</div>
        <button class="pbb sm dk" id="pbfxall">Use this photo style on every page</button>
        <details class="pbother"><summary>Layouts for other photo counts</summary><div class="pblay2">${btns('o')}</div></details>`;
      rb.querySelectorAll('[data-lo]').forEach(x => x.onclick = async e => {
        const o = lopts[+x.dataset.lo], del = e.target.closest('[data-del]');
        if (del) { e.stopPropagation(); if (await ask(`Delete the layout "${o.name}"?`)) { myLays(myLays().filter(y => String(y.id) !== del.dataset.del)); right(); } return; }
        setLayout(pg, o.l, o.r);
      });
      $('#pbmore').onclick = () => { moreLays[N] = [...Array.from({ length: 6 }, () => randomLayout(N)), ...(moreLays[N] || [])].slice(0, 30); right(); hint('6 new layouts under "Made for you". Tap one to use it, or Make more again.'); };
      $('#pbmine').onclick = () => layoutMaker(pg);
      $('#pbkeep').onclick = async () => { const r = cleanRects(pageRects(page.l, gap(), page.r)); const name = await askText('A name for this layout:', `My layout ${myLays().length + 1}`); if (name === null) return; myLays([...myLays(), { id: Date.now(), name: name.trim().slice(0, 40) || 'My layout', r }]); right(); hint('Saved under My layouts.'); };
      rb.querySelectorAll('[data-fx]').forEach(x => x.onclick = () => { pagesOn().forEach(i => { if (x.dataset.fx) P.pages[i].fx = x.dataset.fx; else delete P.pages[i].fx; }); done(`Photo style: ${PB_FX[x.dataset.fx] || 'none'}`); });
      $('#pbfxall').onclick = () => { P.pages.forEach(p => { if (fx) p.fx = fx; else delete p.fx; }); done('Photo style on every page', true); };
      const setSp = (v, label) => {
        if ($('#pbev').checked) { P.sp = v; P.pages.forEach(p => delete p.sp); } else pagesOn().forEach(i => { P.pages[i].sp = v; });
        save(); draw(); clearTimeout(setSp.t); setSp.t = setTimeout(() => commit(label), 500);
      };
      $('#pbse').oninput = e => setSp({ e: +e.target.value, g: V.g }, 'Changed the edge space');
      $('#pbsg').oninput = e => setSp({ e: V.e, g: +e.target.value }, 'Changed the space between photos');
      $('#pbfb').onchange = e => setSp(e.target.checked ? { e: 0, g: 0 } : { e: 1.4, g: 0.4 }, e.target.checked ? 'Full bleed' : 'Borders back');
      $('#pbev').onchange = e => { everySp = e.target.checked; if (everySp) { P.pages.forEach(p => delete p.sp); P.sp = V; done('Same spacing everywhere', true); } };
    } else if (panel === 'bg') {
      const B0 = page.bg || {}, cols = SWATCH.map(c => `<button class="pbsw" data-c="${c}" style="background:${c}" aria-pressed="${(B0.c || '#ffffff') === c}"></button>`).join('') + `<label class="pbsw pick" title="Any colour"><input type="color" id="pbcp" value="${/^#[0-9a-f]{6}$/i.test(B0.c || '') ? B0.c : '#ffffff'}"></label>`;
      const onSpread = [...new Set(pagesOn().flatMap(i => P.pages[i].s.filter(Boolean).map(s => s.k)))];
      rb.innerHTML = `<div class="pbtabs2 sm">${[['plain', '✎ Plain'], ['tex', '▦ Texture & pattern'], ['photo', '▣ Photo']].map(([k, t]) => `<button data-bt="${k}" aria-pressed="${bgTab === k}">${t}</button>`).join('')}</div>
        <p class="pbrh">Pages</p><div class="pbseg">${[['both', 'Both pages'], ['l', 'Left page'], ['r', 'Right page']].map(([k, t]) => `<button data-bw="${k}" aria-pressed="${bgWhich === k}">${t}</button>`).join('')}</div>
        ${bgTab === 'tex' ? `<p class="pbrh">Textures</p><div class="pbtex">${Object.entries(PB_TEX).map(([k, t]) => `<button data-tx="${k}" title="${t}" aria-pressed="${B0.tx === k}" style="${pageBg({ c: B0.c || '#ffffff', tx: k, ts: 70 })}"></button>`).join('')}</div>` : ''}
        ${bgTab === 'photo' ? `<p class="pbrh">Which photo</p><div class="pbbgs">${onSpread.length ? onSpread.map(k => `<button data-bk="${k}" aria-pressed="${B0.k === k}"><img src="${tsrc(k)}" alt=""></button>`).join('') : '<p class="pbmute">Put photos on this spread first.</p>'}</div>
          <div class="pbsl"><span>Blur</span><input type="range" id="pbbl" min="0" max="40" value="${B0.bl ?? 20}"><b>${Math.round((B0.bl ?? 20) / 40 * 100)}%</b></div>
          <div class="pbsl"><span>Fade</span><input type="range" id="pbfd" min="0" max="100" value="${B0.fd ?? 60}"><b>${B0.fd ?? 60}%</b></div>${B0.k ? '<button class="pbb sm dk" id="pbbx">Take the photo off</button>' : ''}` : ''}
        <p class="pbrh">Colour</p><div class="pbsws">${cols}</div>
        ${bgTab === 'tex' ? `<div class="pbsl"><span>Strength</span><input type="range" id="pbts" min="0" max="100" value="${B0.ts ?? 30}"><b>${B0.ts ?? 30}%</b></div>` : ''}
        <p class="pbrh">Colour band</p><div class="pbseg">${[['', 'None'], ['l', 'Left page'], ['r', 'Right page']].map(([k, t]) => `<button data-bd="${k}" aria-pressed="${(k === '' && !P.pages[pagesOn()[0]].band && !P.pages[pagesOn()[1]].band) || (k === 'l' && P.pages[pagesOn()[0]].band) || (k === 'r' && P.pages[pagesOn()[1]].band) ? 'true' : 'false'}">${t}</button>`).join('')}</div>
        <label class="pbtog"><span>Same background on every spread</span><input type="checkbox" id="pbbev"><i></i></label><p class="pbmute">Off: each spread keeps its own.</p>`;
      const targets = () => { const [l, r] = pagesOn(); return bgWhich === 'l' ? [l] : bgWhich === 'r' ? [r] : [l, r]; };
      const setBg = (ch, label, live = false) => {
        const all = $('#pbbev').checked ? P.pages.map((_, i) => i) : targets();
        all.forEach(i => { P.pages[i].bg = { ...(P.pages[i].bg || {}), ...ch }; });
        save(); if (live) { sp.innerHTML = pagesOn().map(i => pageHTML(P.pages[i], a, src, { edit: true, pg: i, sel: sel && sel.pg === i ? sel.j : -1, num: i + 1, gap: gap() })).join('') + '<i class="pbfold"></i>'; wire(); clearTimeout(setBg.t); setBg.t = setTimeout(() => { commit(label); strip(); }, 500); return; }
        done(label, all.length > 2);
      };
      rb.querySelectorAll('[data-bt]').forEach(x => x.onclick = () => { bgTab = x.dataset.bt; right(); });
      rb.querySelectorAll('[data-bw]').forEach(x => x.onclick = () => { bgWhich = x.dataset.bw; right(); });
      rb.querySelectorAll('[data-c]').forEach(x => x.onclick = () => setBg({ c: x.dataset.c, ...(bgTab === 'plain' ? { tx: '' } : {}) }, 'Background colour'));
      $('#pbcp').oninput = e => setBg({ c: e.target.value }, 'Background colour', true);
      rb.querySelectorAll('[data-tx]').forEach(x => x.onclick = () => setBg({ tx: x.dataset.tx, ts: B0.ts ?? 30 }, 'Background texture'));
      const ts = $('#pbts'); if (ts) ts.oninput = e => { e.target.nextElementSibling.textContent = e.target.value + '%'; setBg({ ts: +e.target.value }, 'Texture strength', true); };
      rb.querySelectorAll('[data-bk]').forEach(x => x.onclick = () => setBg({ k: x.dataset.bk, bl: B0.bl ?? 20, fd: B0.fd ?? 60 }, 'Photo background'));
      const bl = $('#pbbl'); if (bl) bl.oninput = e => { e.target.nextElementSibling.textContent = Math.round(e.target.value / 40 * 100) + '%'; setBg({ bl: +e.target.value }, 'Background blur', true); };
      const fd = $('#pbfd'); if (fd) fd.oninput = e => { e.target.nextElementSibling.textContent = e.target.value + '%'; setBg({ fd: +e.target.value }, 'Background fade', true); };
      const bx = $('#pbbx'); if (bx) bx.onclick = () => setBg({ k: '' }, 'Took the photo background off');
      rb.querySelectorAll('[data-bd]').forEach(x => x.onclick = () => {
        const [l, r] = pagesOn(), c = (P.pages[l].bg && P.pages[l].bg.c && P.pages[l].bg.c !== '#ffffff') ? P.pages[l].bg.c : '#36013d';
        P.pages[l].band = x.dataset.bd === 'l' ? c : ''; P.pages[r].band = x.dataset.bd === 'r' ? c : '';
        done('Colour band');
      });
    } else {
      const W0 = page.w || { t: '', f: 'Poppins', z: 28, a: 'center', c: '#1b1b1d', y: 82 };
      rb.innerHTML = `<p class="pbrh">Words on page ${pg + 1}</p><textarea id="pbwt" rows="3" maxlength="200" placeholder="Type your words">${esc(W0.t || '')}</textarea>
        <div class="pbrow"><span>Font</span><select id="pbwf">${Object.keys(PB_FONTS).map(f => `<option ${W0.f === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
        <div class="pbsl"><span>Size</span><input type="range" id="pbwz" min="10" max="96" value="${W0.z || 28}"><b>${W0.z || 28} pt</b></div>
        <div class="pbrow"><span>Line up</span><div class="pbseg">${['left', 'center', 'right'].map(k => `<button data-wa="${k}" aria-pressed="${(W0.a || 'center') === k}">${k === 'center' ? 'Centre' : k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>
        <div class="pbsl"><span>Up / down</span><input type="range" id="pbwy" min="0" max="95" value="${W0.y ?? 82}"><b></b></div>
        <p class="pbrh">Colour</p><div class="pbsws">${['#1b1b1d', '#ffffff', '#f3ece1', '#5a3d24', '#36013d', '#c9a227'].map(c => `<button class="pbsw" data-wc="${c}" style="background:${c}" aria-pressed="${W0.c === c}"></button>`).join('')}<label class="pbsw pick"><input type="color" id="pbwcp" value="${/^#[0-9a-f]{6}$/i.test(W0.c || '') ? W0.c : '#1b1b1d'}"></label></div>
        ${page.w && page.w.t ? '<button class="pbb sm dk" id="pbwx">Discard this text</button>' : ''}`;
      const setW = (ch, label) => { P.pages[pg].w = { ...W0, ...(P.pages[pg].w || {}), ...ch }; save(); const host = sp.querySelectorAll('.pbp')[pagesOn().indexOf(pg)]; if (host) host.outerHTML = pageHTML(P.pages[pg], a, src, { edit: true, pg, sel: sel && sel.pg === pg ? sel.j : -1, num: pg + 1, gap: gap() }); wire(); clearTimeout(setW.t); setW.t = setTimeout(() => { commit(label); strip(); }, 600); };
      $('#pbwt').oninput = e => setW({ t: e.target.value.slice(0, 200) }, 'Typed words');
      $('#pbwf').onchange = e => setW({ f: e.target.value }, 'Changed the font');
      $('#pbwz').oninput = e => { e.target.nextElementSibling.textContent = e.target.value + ' pt'; setW({ z: +e.target.value }, 'Changed the text size'); };
      $('#pbwy').oninput = e => setW({ y: +e.target.value }, 'Moved the words');
      rb.querySelectorAll('[data-wa]').forEach(x => x.onclick = () => { setW({ a: x.dataset.wa }, 'Lined up the words'); right(); });
      rb.querySelectorAll('[data-wc]').forEach(x => x.onclick = () => { setW({ c: x.dataset.wc }, 'Text colour'); right(); });
      $('#pbwcp').oninput = e => setW({ c: e.target.value }, 'Text colour');
      const wx = $('#pbwx'); if (wx) wx.onclick = () => { delete P.pages[pg].w; done('Discarded the text'); };
    }
  };

  /* ----- left: photos (search, filters, sort, star) and history ----- */
  const left = () => {
    if (leftTab === 'hist') {
      lb.innerHTML = `<ol class="pbhist">${hist.list.map((h, i) => `<li><button data-h="${i}" aria-pressed="${i === hist.at}" class="${i > hist.at ? 'fut' : ''}"><b>${esc(h.label)}</b><small>${new Date(h.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></button></li>`).reverse().join('')}</ol>`;
      lb.querySelectorAll('[data-h]').forEach(x => x.onclick = () => goHist(+x.dataset.h));
      return;
    }
    const u = usedKeys(), q = query.toLowerCase();
    let list = P.photos.filter(p => (filt === 'all' || (filt === 'unused' && !u.has(p.k)) || (filt === 'star' && p.star)) && (!q || p.name.toLowerCase().includes(q)));
    list = sortBy === 'new' ? storyOrder(list).reverse() : sortBy === 'name' ? list.slice().sort((x, y) => x.name.localeCompare(y.name, undefined, { numeric: true })) : sortBy === 'added' ? list : storyOrder(list);
    const nU = P.photos.filter(p => !u.has(p.k)).length, nS = P.photos.filter(p => p.star).length;
    if (!lb.querySelector('#pbq')) {
      lb.innerHTML = `<input id="pbq" class="pbq" placeholder="Search file names" value="${esc(query)}"><div class="pbseg sm" id="pbfl"></div>
        <select id="pbso" class="pbso"><option value="old">All photos · Oldest first</option><option value="new">Newest first</option><option value="name">By file name</option><option value="added">The order I added them</option></select>
        <div class="pbph" id="pbph"></div>`;
      $('#pbq').oninput = e => { query = e.target.value; left(); };
      $('#pbso').onchange = e => { sortBy = e.target.value; left(); };
    }
    $('#pbso').value = sortBy;
    $('#pbfl').innerHTML = [['all', `All ${P.photos.length}`], ['unused', `Not used ${nU}`], ['star', `★ Starred ${nS}`]].map(([k, t]) => `<button data-f="${k}" aria-pressed="${filt === k}">${t}</button>`).join('');
    $('#pbfl').querySelectorAll('[data-f]').forEach(x => x.onclick = () => { filt = x.dataset.f; left(); });
    const ph = $('#pbph');
    ph.innerHTML = list.length ? list.map(p => trayBtn(p, u)).join('')
      : `<label class="pbdrop">${P.photos.length ? 'No photos here.' : 'Tap here or drop a folder of photos to begin. Your photos stay on this device until you order.'}<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label>`;
    ph.onclick = e => { const st2 = e.target.closest('[data-star]'); if (st2) { const p = photoOf(st2.dataset.star); p.star = !p.star; save(); left(); return; } const x = e.target.closest('[data-k]'); if (x) place(x.dataset.k); };
    ph.ondblclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const i = P.pages.findIndex(p => p.s.some(s => s && s.k === x.dataset.k)); if (i >= 0) { cur = Math.floor(i / 2) + 1; sel = { pg: i, j: P.pages[i].s.findIndex(s => s && s.k === x.dataset.k) }; draw(); } };
    ph.ondragstart = e => { const x = e.target.closest('[data-k]'); if (x) { e.dataTransfer.setData('text/pbk', x.dataset.k); e.dataTransfer.effectAllowed = 'copy'; } };
    const di = ph.querySelector('.pbdrop input'); if (di) di.onchange = e => addFiles(e.target.files);
  };
  const trayBtn = (p, u = new Map()) => `<button data-k="${p.k}" class="${armed === p.k ? 'arm' : ''}${p.dup ? ' dup' : ''}${u.has(p.k) ? ' used' : ''}" draggable="true" title="${esc(p.name)}${p.dup ? ' (a near copy of another photo)' : ''}${u.has(p.k) ? ' · in the book (double-click to find it)' : ''}"><img src="${tsrc(p.k)}" alt="" loading="lazy" decoding="async">${u.has(p.k) ? '<i>✓</i>' : ''}<s data-star="${p.k}" class="${p.star ? 'on' : ''}">★</s>${p.w < p.h ? '' : ''}</button>`;
  const place = k => {
    let t = sel;
    if (!t) {
      if (cur === 0) { const bx = photoCover() && (sp.querySelector('.pbs.cvp.em, .pbs.cvp.au') || sp.querySelector('.pbs[data-pg="c"]')); t = bx ? { pg: 'c', j: +bx.dataset.j } : null; }
      else for (const pg of pagesOn()) { const j = P.pages[pg].s.findIndex(s => !s); if (j >= 0) { t = { pg, j }; break; } }
    }
    if (!t) { armed = armed === k ? '' : k; left(); if (armed) hint('Now tap a box on the page (or pick a layout with more boxes).'); return; }
    setSlot(t.pg, t.j, { k, x: 50, y: 50, z: 1 }); armed = ''; sel = t; shuf = null; done('Placed a photo');
  };
  const swap = (from, to) => {
    const A1 = slotAt(from.pg, from.j), B1 = slotAt(to.pg, to.j);
    setSlot(to.pg, to.j, A1 ? { k: A1.k, x: 50, y: 50, z: 1 } : null); setSlot(from.pg, from.j, B1 ? { k: B1.k, x: 50, y: 50, z: 1 } : null);
    sel = to; shuf = null; done('Swapped two photos', from.pg !== to.pg);
  };

  /* ----- the strip: spreads, or the story (photos in the moments they were taken) ----- */
  const stripItem = i => `<button data-s="${i}" aria-pressed="${i === cur}" draggable="${i > 0}"><span class="pbsth${i || photoCover() ? '' : ' one'}">${i === 0 ? coverSpread(P, a, cover(), tsrc).join('') : [2 * i - 2, 2 * i - 1].map(p => pageHTML(P.pages[p], a, tsrc, { pg: p, gap: gap() })).join('')}</span><small>${i === 0 ? 'Cover' : i}</small></button>`;
  const strip = full => {
    if (stripMode === 'story') {
      const onHere = new Set(pagesOn().flatMap(i => P.pages[i].s.filter(Boolean).map(s => s.k)));
      st.className = 'pbstrip story';
      st.innerHTML = momentsOf(P.photos).map(g => `<div class="pbmo${g.ph.some(p => onHere.has(p.k)) ? ' on' : ''}">${g.from ? `<small>▯ ${clock(g.from)}${g.to !== g.from ? '–' + clock(g.to) : ''}</small>` : ''}<span>${g.ph.map(p => `<img data-sk="${p.k}" src="${tsrc(p.k)}" alt="" loading="lazy" class="${onHere.has(p.k) ? 'on' : ''}">`).join('')}</span></div>`).join('') || '<p class="pbmute">Import photos to see the story of the day.</p>';
      st.onclick = e => { const x = e.target.closest('[data-sk]'); if (!x) return; const i = P.pages.findIndex(p => p.s.some(s => s && s.k === x.dataset.sk)); if (i >= 0) { cur = Math.floor(i / 2) + 1; sel = null; draw(); } else place(x.dataset.sk); };
      const on = st.querySelector('.pbmo.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
      return;
    }
    st.className = 'pbstrip';
    if (full || st.children.length !== spreads() || !st.querySelector('[data-s]')) {
      st.innerHTML = Array.from({ length: spreads() }, (_, i) => stripItem(i)).join('');
    } else {
      const old = st.children[cur]; if (old) old.outerHTML = stripItem(cur);
      [...st.children].forEach((x, i) => x.setAttribute('aria-pressed', i === cur));
    }
    st.onclick = e => { const x = e.target.closest('[data-s]'); if (x) { cur = +x.dataset.s; sel = null; draw(); } };
    // drag a spread along the strip to move it
    st.ondragstart = e => { const x = e.target.closest('[data-s]'); if (x) e.dataTransfer.setData('text/pbsp', x.dataset.s); };
    st.ondragover = e => { if ([...e.dataTransfer.types].includes('text/pbsp')) e.preventDefault(); };
    st.ondrop = e => { const x = e.target.closest('[data-s]'), f = +e.dataTransfer.getData('text/pbsp'); if (!x || !f) return; e.preventDefault(); moveSpread(f, Math.max(1, +x.dataset.s)); };
    const on = st.children[cur]; if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  const moveSpread = (from, to) => {
    if (from === to) return;
    const two = P.pages.splice(2 * from - 2, 2); P.pages.splice(2 * to - 2, 0, ...two); cur = to; sel = null; done(`Moved spread ${from} to ${to}`, true);
  };
  const overview = () => {
    const m = document.createElement('div'); m.className = 'cgm pbovw';
    const paint = () => { m.innerHTML = `<div class="pbovb"><header><b>All spreads</b><small>Tap one to open it. Drag to change the order.</small><button class="pbb sm dk" id="ovx">Close ✕</button></header><div class="pbovg">${Array.from({ length: spreads() }, (_, i) => stripItem(i)).join('')}</div></div>`;
      m.querySelector('#ovx').onclick = () => m.remove();
      const g = m.querySelector('.pbovg');
      g.onclick = e => { const x = e.target.closest('[data-s]'); if (x) { cur = +x.dataset.s; sel = null; m.remove(); draw(); } };
      g.ondragstart = e => { const x = e.target.closest('[data-s]'); if (x) e.dataTransfer.setData('text/pbsp', x.dataset.s); };
      g.ondragover = e => e.preventDefault();
      g.ondrop = e => { const x = e.target.closest('[data-s]'), f = +e.dataTransfer.getData('text/pbsp'); if (x && f) { e.preventDefault(); moveSpread(f, Math.max(1, +x.dataset.s)); paint(); } }; };
    paint(); document.body.appendChild(m); m.onclick = e => { if (e.target === m) m.remove(); };
  };

  const wire = () => {
    sp.querySelectorAll('.pbs').forEach(box => {
      const pg = box.dataset.pg === 'c' ? 'c' : +box.dataset.pg, j = +box.dataset.j, isSel = sel && sel.pg === pg && sel.j === j;
      if (isSel) box.draggable = false;
      box.onclick = e => {
        e.stopPropagation();
        if (swapFrom) { const f = swapFrom; swapFrom = null; if (!(f.pg === pg && f.j === j)) return swap(f, { pg, j }); }
        if (armed) { setSlot(pg, j, { k: armed, x: 50, y: 50, z: 1 }); armed = ''; sel = { pg, j }; done('Placed a photo'); return; }
        if (!isSel) { sel = { pg, j }; draw(); }
      };
      box.ondragstart = e => { e.dataTransfer.setData('text/pbslot', JSON.stringify({ pg, j })); e.dataTransfer.effectAllowed = 'move'; };
      box.ondragover = e => { const t = [...e.dataTransfer.types]; if (t.includes('text/pbk') || t.includes('text/pbslot')) { e.preventDefault(); box.classList.add('hov'); } };
      box.ondragleave = () => box.classList.remove('hov');
      box.ondrop = e => {
        e.preventDefault(); e.stopPropagation(); box.classList.remove('hov');
        const from = e.dataTransfer.getData('text/pbslot');
        if (from) { const f = JSON.parse(from); if (!(f.pg === pg && f.j === j)) swap(f, { pg, j }); return; }
        const k = e.dataTransfer.getData('text/pbk'); if (k) { setSlot(pg, j, { k, x: 50, y: 50, z: 1 }); sel = { pg, j }; shuf = null; done('Placed a photo'); }
      };
      const im = box.querySelector('img');
      if (!im) return;
      box.onpointerdown = e => {
        if (!isSel) return;
        const s = slotAt(pg, j), r = box.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, ox = s.x, oy = s.y;
        box.setPointerCapture(e.pointerId); e.preventDefault();
        box.onpointermove = ev => { s.x = Math.max(0, Math.min(100, ox - (ev.clientX - sx) / r.width * 100 / s.z * 1.6)); s.y = Math.max(0, Math.min(100, oy - (ev.clientY - sy) / r.height * 100 / s.z * 1.6)); im.style.objectPosition = `${s.x}% ${s.y}%`; im.style.transformOrigin = `${s.x}% ${s.y}%`; };
        box.onpointerup = () => { box.onpointermove = null; if (s.x !== ox || s.y !== oy) { save(); commit('Moved a crop'); strip(); } };
      };
    });
    // tap a page's background to work on that page in the right-hand panel
    sp.querySelectorAll('.pbp').forEach((p, i) => { p.onclick = () => { if (cur === 0) return; const pg = pagesOn()[i]; if (pgOf() !== pg || sel) { sel = null; tgt = pg; draw(); } }; });
    sp.querySelectorAll('.pbt[contenteditable]').forEach(t => { t.oninput = () => { P.pages[+t.dataset.pg].t = t.textContent.slice(0, 200); save(); }; t.onblur = () => commit('Typed a caption'); });
    sp.querySelectorAll('.pbwd.ed').forEach(t => { t.onclick = e => { e.stopPropagation(); panel = 'text'; tgt = +t.dataset.pg; sel = null; draw(); }; });
  };
  const hint = m => { let h = el.querySelector('.pbtoast'); if (!h) { h = document.createElement('p'); h.className = 'pbtoast'; el.appendChild(h); } h.textContent = m; clearTimeout(hint.t); hint.t = setTimeout(() => h.remove(), 3600); };

  /* ----- import: a full-screen "reading photos" screen, four photos at a time ----- */
  async function addFiles(files) {
    const list = [...files].filter(f => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name));
    const skipped = files.length - list.length;
    if (!list.length) return hint(skipped ? 'Those files are not JPG or PNG photos (iPhone HEIC photos: send them as JPG).' : 'No photos chosen.');
    const t0 = performance.now(), ov = document.createElement('div');
    ov.className = 'pbread';
    ov.innerHTML = `<div class="pbrd"><div class="pbgrid">${'<i></i>'.repeat(48)}</div><p class="pbkick">▢ READING PHOTOS</p><h2>${esc(P.title || a.name)}</h2><p class="pbmute">${esc(b.name || 'jOsei Media Hub')} photobook</p>
      <p class="pbcnt"><b id="rdn">0</b> / ${list.length} photos</p><div class="pbrbar"><i id="rdb"></i></div><p class="pbmute" id="rdm">Finding your photos…</p><button class="pbb sm dk" id="rdx">Cancel</button></div>`;
    document.body.appendChild(ov);
    let stop = false; ov.querySelector('#rdx').onclick = () => { stop = true; };
    const cells = ov.querySelectorAll('.pbgrid i');
    let n = 0, saveFail = false, bad = 0;
    const one = async f => {
      try {
        const [d, t] = await Promise.all([derive(f), takenAt(f)]);
        const k = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        thumbs.set(k, URL.createObjectURL(d.th)); views.set(k, URL.createObjectURL(d.view));
        try { await Promise.all([kv('ph:' + k, f), kv('th:' + k, d.th), kv('vw:' + k, d.view)]); } catch { saveFail = true; }
        return { k, name: f.name.slice(0, 120), w: d.w, h: d.h, size: f.size, type: f.type || 'image/jpeg', t, hash: d.hash, q: d.q };
      } catch { bad++; return null; } finally {
        n++; ov.querySelector('#rdn').textContent = n; ov.querySelector('#rdb').style.width = Math.round(n / list.length * 100) + '%';
        ov.querySelector('#rdm').textContent = `Analysing your photos: ${n} of ${list.length}`;
        const lit = Math.round(n / list.length * cells.length); for (let i = 0; i < lit; i++) cells[i].className = 'on';
      }
    };
    let added = 0;
    for (let i = 0; i < list.length && !stop; i += 4) { const got = (await Promise.all(list.slice(i, i + 4).map(one))).filter(Boolean); P.photos.push(...got); added += got.length; }
    ov.querySelector('#rdm').textContent = 'Looking for near copies…';
    markDups(P.photos);
    ov.remove(); save(); draw(true);
    const dups = P.photos.filter(p => p.dup).length, secs = ((performance.now() - t0) / 1000).toFixed(1);
    hint(`${added} photo${added === 1 ? '' : 's'} added in ${secs} s.${stop ? ' Stopped.' : ''}${dups ? ` ${dups} near cop${dups === 1 ? 'y' : 'ies'} found: Auto build leaves them out.` : ''}${skipped + bad ? ` ${skipped + bad} could not be used (iPhone HEIC photos: send them as JPG).` : ''}${saveFail ? ' This browser cannot keep them after a refresh, so finish in one go.' : ''}`);
    if (added && !P.pages.some(p => p.s.some(Boolean))) $('#pbauto').click();
  }

  /* ----- Auto build: spreads, photos per spread, story order ----- */
  const autoDialog = () => {
    if (!P.photos.length) return hint('Add your photos first: the ＋ at the top left.');
    if (document.querySelector('.cgm.pbad')) return; // already open
    const m = document.createElement('div'); m.className = 'cgm pbad';
    const hasTime = P.photos.filter(p => p.t).length > P.photos.length / 2, dups = P.photos.filter(p => p.dup).length;
    let spr = Math.max(a.pages / 2, P.pages.length / 2), per = 0;
    m.innerHTML = `<div class="cgmb pbnew" role="dialog" aria-modal="true"><h2>✨ Auto build</h2><p class="cgnote">Every spread laid out for you in a second: tall photos in tall boxes, wide in wide, the sharpest shot of each spread as its big photo.</p>
      <div class="pbstp2"><div><span>Photos</span><b id="abp"></b></div><div><span>Spreads</span><div class="pbstep"><button data-sd="-1">−</button><b id="abs"></b><button data-sd="1">＋</button></div><small id="abpg"></small></div></div>
      <p class="pbrh">Photos per spread</p><div class="pbseg"><button data-pe="0">Automatic</button><button data-pe="c">Custom</button></div><span id="abpe"></span><small class="pbmute" id="abhint"></small>
      <p class="pbrh">Margins</p><div class="pbseg" id="abmg">${[['classic', 'With margins'], ['thin', 'Thin'], ['none', 'No margins']].map(([k, t]) => `<button data-mg="${k}" aria-pressed="${(P.sp ? (pbSpace(P.sp).e === 0 ? 'none' : pbSpace(P.sp).e < 0.9 ? 'thin' : 'classic') : P.gap || 'classic') === k}">${t}</button>`).join('')}</div><small class="pbmute">No margins: the photos fill every page right to the edge.</small>
      <div class="pbopt"><label><input type="radio" name="ord" value="t" ${hasTime ? 'checked' : ''}> <b>Story order</b><small>By the time each photo was taken</small></label><label><input type="radio" name="ord" value="a" ${hasTime ? '' : 'checked'}> <b>The order I added them</b><small>Keep my own order</small></label>
      ${dups ? `<label class="pbchk"><input type="checkbox" name="dup" checked> Leave out ${dups} near cop${dups === 1 ? 'y' : 'ies'} (a burst of the same moment)</label>` : ''}</div>
      ${P.pages.some(p => p.s.some(Boolean)) ? '<p class="cgerr">Your own changes to the pages will be replaced (Undo brings them back).</p>' : ''}
      <button class="cgb gold" id="abgo">Build my book</button> <button class="cgskip" id="abx">Cancel</button></div>`;
    document.body.appendChild(m);
    const use = () => (m.querySelector('[name=dup]') && m.querySelector('[name=dup]').checked ? P.photos.filter(p => !p.dup).length : P.photos.length) - (photoCover() ? 1 : 0);
    const paint = () => {
      const max = Math.max(a.pages / 2, 100);
      spr = Math.max(a.pages / 2, Math.min(max, spr));
      m.querySelector('#abp').textContent = use(); m.querySelector('#abs').textContent = spr; m.querySelector('#abpg').textContent = `${spr * 2} pages${spr * 2 > a.pages ? ` · +${fmt((spr * 2 - a.pages) / 2 * (a.extra || 0))}` : ''}`;
      m.querySelectorAll('[data-pe]').forEach(x => x.setAttribute('aria-pressed', (x.dataset.pe === 'c') === !!per));
      m.querySelector('#abpe').innerHTML = per ? `<div class="pbstep"><button data-pd="-1">−</button><b>${per}</b><button data-pd="1">＋</button></div>` : '';
      const each = use() / spr, room = spr * 12;
      m.querySelector('#abhint').textContent = use() > room ? `Too many photos for ${spr} spreads: ${use() - room} will be left out. Add spreads.` : `About ${Math.max(1, Math.round(each))} on each spread.${each < 1 ? ' Some spreads will be empty.' : ''}`;
      m.querySelectorAll('[data-pd]').forEach(x => x.onclick = () => { per = Math.max(1, Math.min(12, per + +x.dataset.pd)); spr = Math.ceil(use() / per); paint(); });
    };
    m.querySelectorAll('[data-sd]').forEach(x => x.onclick = () => { spr += +x.dataset.sd; per = 0; paint(); });
    m.querySelectorAll('[data-pe]').forEach(x => x.onclick = () => { per = x.dataset.pe === 'c' ? Math.max(1, Math.round(use() / spr)) || 4 : 0; if (per) spr = Math.ceil(use() / per); paint(); });
    m.querySelectorAll('[data-mg]').forEach(x => x.onclick = () => m.querySelectorAll('[data-mg]').forEach(y => y.setAttribute('aria-pressed', y === x)));
    const dupBox = m.querySelector('[name=dup]'); if (dupBox) dupBox.onchange = paint;
    paint();
    const close = () => m.remove();
    m.onclick = e => { if (e.target === m) close(); };
    m.querySelector('#abx').onclick = close;
    m.querySelector('#abgo').onclick = () => {
      const t0 = performance.now(), byTime = (m.querySelector('[name=ord]:checked') || { value: hasTime ? 't' : 'a' }).value === 't';
      let list = byTime ? storyOrder(P.photos) : P.photos.slice();
      if (dupBox && !dupBox.checked) list = list.map(p => ({ ...p, dup: false }));
      if (photoCover() && !P.cs) { const best = list.filter(p => !p.dup && p.w >= p.h * 0.6).reduce((x, y) => ((y.q || 0) > (x.q || 0) ? y : x), list[0]); P.cs = { k: best.k, x: 50, y: 40, z: 1 }; }
      const rest = photoCover() && P.cs ? list.filter(p => p.k !== P.cs.k) : list;
      const mg = (m.querySelector('[data-mg][aria-pressed="true"]') || {}).dataset?.mg || 'classic';
      P.gap = mg; P.sp = { ...GAP_CM[mg] }; everySp = true; // one spacing for the whole book: photos stretch to fill each page
      const keep = P.pages.map(p => ({ bg: p.bg, band: p.band, w: p.w }));
      P.pages = autoBuild(rest, spr * 2, a).map((p, i) => ({ ...p, ...(keep[i] || {}) }));
      cur = 1; sel = null; shuf = null; close(); save(); commit('Auto build'); draw(true);
      const n = P.pages.flatMap(p => p.s).filter(Boolean).length, blank = P.pages.filter(p => !p.s.some(Boolean)).length;
      hint(`Done in ${((performance.now() - t0) / 1000).toFixed(2)} s: ${spr} spreads, ${n + (P.cs ? 1 : 0)} photos.${blank ? ` ${blank} pages at the end are empty.` : ''} Tap 🔀 Shuffle to try other layouts.`);
      if (P.teaser) { setTimeout(() => preview(a), 500); return; } // teaser: straight to the flip-through, where 📤 Send the book → Flip-book video makes it
      if (!localStorage.getItem('pbtour')) setTimeout(() => tour(el), 400);
    };
  };

  $('#pbin').onchange = e => addFiles(e.target.files);
  el.ondragover = e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); };
  el.ondrop = e => { if (e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } };
  $('#pbl').onclick = () => { cur--; sel = null; tgt = null; draw(); };
  $('#pbr').onclick = () => { cur++; sel = null; tgt = null; draw(); };
  $('#pbauto').onclick = autoDialog;
  $('#pbun1').onclick = () => goHist(hist.at - 1);
  $('#pbre1').onclick = () => goHist(hist.at + 1);
  $('#pball').onclick = overview;
  $('#pbmt').onclick = () => { const x = el.querySelector('.pbx2'); x.classList.toggle('tools'); $('#pbmt').textContent = x.classList.contains('tools') ? 'Photos' : 'Tools'; draw(); };
  $('#pbadd').onclick = () => { const at = Math.max(0, 2 * cur); P.pages.splice(at, 0, { l: 'one', s: [null], t: '' }, { l: 'one', s: [null], t: '' }); cur = at / 2 + 1; sel = null; done('Added a spread', true); };
  el.querySelectorAll('[data-pt]').forEach(x => x.onclick = () => { panel = x.dataset.pt; draw(); });
  el.querySelectorAll('[data-lt]').forEach(x => x.onclick = () => { leftTab = x.dataset.lt; lb.innerHTML = ''; draw(); });
  el.querySelectorAll('[data-sm]').forEach(x => x.onclick = () => { stripMode = x.dataset.sm; draw(true); });
  $('#pbprev').onclick = () => preview(a);
  if ($('#pbvid')) $('#pbvid').onclick = () => { if (!P.pages.some(p => p.s.some(Boolean))) return hint('Lay out the pages first: press ✨ Auto build.'); videoNow(a); };
  $('#pbord').onclick = () => check(a, b, n => { cur = n; sel = null; draw(); });
  const key = e => {
    if (!document.body.contains(sp)) return window.removeEventListener('keydown', key);
    if (e.target.closest('input,textarea,select,[contenteditable]') || document.querySelector('.cgm,.pbread')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return goHist(hist.at + (e.shiftKey ? 1 : -1)); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); return goHist(hist.at + 1); }
    if (e.key === 'ArrowLeft' && cur > 0) { cur--; sel = null; tgt = null; draw(); }
    if (e.key === 'ArrowRight' && cur < spreads() - 1) { cur++; sel = null; tgt = null; draw(); }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && cur > 0) { e.preventDefault(); shuffle(e.key === 'ArrowDown' ? 1 : -1); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel && slotAt(sel.pg, sel.j)) { setSlot(sel.pg, sel.j, null); done('Took a photo off'); }
    if (e.key === 'Escape') { sel = null; swapFrom = null; armed = ''; draw(); }
  };
  window.addEventListener('keydown', key);
  const ro = new ResizeObserver(() => { if (!document.body.contains(sp)) return ro.disconnect(); clearTimeout(ro.t); ro.t = setTimeout(() => draw(), 120); });
  ro.observe(sp.parentElement);
  draw(true);
  window.scrollTo(0, 0);
  if (pending) { const l = pending; pending = null; pendURLs(true); setTimeout(async () => { await addFiles(l); if (P.teaser && !P.pages.some(p => p.s.some(Boolean))) autoDialog(); }, 60); }

  /* ----- the menu bar: File, Edit, View, Album, Spread, Help ----- */
  const view = { l: true, r: true, st: true };
  const applyView = () => { const x = el.querySelector('.pbx2'); x.classList.toggle('nol', !view.l); x.classList.toggle('nor', !view.r); x.classList.toggle('nost', !view.st); draw(); };
  const onSpread = () => cur > 0;
  const shortcuts = () => {
    const m = document.createElement('div'); m.className = 'cgm';
    m.innerHTML = `<div class="cgmb pbkeys" role="dialog" aria-modal="true"><h2>Keyboard shortcuts</h2><dl>${[['← →', 'Previous / next spread'], ['↑ ↓', 'Shuffle the spread'], ['Ctrl + Z', 'Undo'], ['Ctrl + Y', 'Redo'], ['Delete', 'Take the chosen photo off'], ['Esc', 'Let go of the chosen photo'], ['Double-click a photo on the left', 'Find it in the book']].map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl><button class="cgb gold">Close</button></div>`;
    document.body.appendChild(m); m.onclick = e => { if (e.target === m || e.target.closest('button')) m.remove(); };
  };
  const MENU = [
    ['File', [['Add photos', () => $('#pbin').click(), 'Ctrl+O'], ['New album', () => { location.hash = '#photobook'; }], ['Flip through the book', () => preview(a)], ['🎬 Make a video', () => videoNow(a)], ['-'], ['Check & order', () => $('#pbord').click()], ['Close album', () => { location.hash = '#photobook'; }]]],
    ['Edit', [['Undo', () => goHist(hist.at - 1), 'Ctrl+Z', () => hist.at > 0], ['Redo', () => goHist(hist.at + 1), 'Ctrl+Y', () => hist.at < hist.list.length - 1], ['-'], ['Take the photo off', () => { setSlot(sel.pg, sel.j, null); done('Took a photo off'); }, 'Del', () => sel && slotAt(sel.pg, sel.j)], ['Swap the two pages', () => $('#pbswp').click(), '', onSpread]]],
    ['View', [[() => (view.l ? '✓ ' : '') + 'Photos panel', () => { view.l = !view.l; applyView(); }], [() => (view.r ? '✓ ' : '') + 'Tools panel', () => { view.r = !view.r; applyView(); }], [() => (view.st ? '✓ ' : '') + 'Spreads strip', () => { view.st = !view.st; applyView(); }], ['History', () => { leftTab = 'hist'; view.l = true; applyView(); }], ['-'], ['All spreads', overview], ['Preview', () => preview(a)], ['Full screen', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}), 'F11']]],
    ['Album', [['Size, cover and spacing', () => { location.hash = '#photobook/new'; }], ['Cover design', () => { cur = 0; sel = null; coverTab = 'design'; draw(); }], ['Names and date', () => { cur = 0; sel = null; coverTab = 'names'; draw(); }], ['-'], ['Auto build', autoDialog], ['Same spacing on every spread', () => { cur = Math.max(1, cur); panel = 'layout'; draw(); }]]],
    ['Spread', [['Add a spread after this', () => $('#pbadd').click()], ['Duplicate this spread', () => { const at = 2 * cur; P.pages.splice(at, 0, ...JSON.parse(JSON.stringify(P.pages.slice(at - 2, at)))); cur++; sel = null; done('Duplicated a spread', true); }, '', onSpread],
      ['Move left', () => moveSpread(cur, cur - 1), '', () => cur > 1], ['Move right', () => moveSpread(cur, cur + 1), '', () => cur > 0 && cur < spreads() - 1], ['-'], ['Shuffle', () => shuffle(1), '↓', onSpread], ['Empty this spread', () => { pagesOn().forEach(pg => { P.pages[pg].s = P.pages[pg].s.map(() => null); }); shuf = null; done('Emptied a spread'); }, '', onSpread],
      ['Delete this spread', () => { if (P.pages.length - 2 < a.pages) return hint(`A ${a.name} book has at least ${a.pages} pages. Empty the spread instead, or move it to the end.`); P.pages.splice(2 * cur - 2, 2); sel = null; done('Deleted a spread', true); }, '', onSpread]]],
    ['Help', [['Take the tour', () => tour(el)], ['Keyboard shortcuts', shortcuts, 'Ctrl+/'], ...(wa(b) ? [['Contact us on WhatsApp', () => window.open(wa(b), '_blank', 'noopener')]] : [])]],
  ];
  const mb = $('#pbmenu');
  mb.innerHTML = MENU.map(([t], i) => `<button data-mi="${i}" aria-haspopup="true">${t}</button>`).join('') + '<div class="pbmdd" hidden></div>';
  const dd = mb.querySelector('.pbmdd');
  let openI = -1;
  const shut = () => { dd.hidden = true; openI = -1; mb.querySelectorAll('[data-mi]').forEach(x => x.classList.remove('on')); };
  const openMenu = i => {
    openI = i; const bt = mb.querySelector(`[data-mi="${i}"]`);
    mb.querySelectorAll('[data-mi]').forEach(x => x.classList.toggle('on', x === bt));
    dd.innerHTML = MENU[i][1].map(([t, , k, ok], j) => (t === '-' ? '<hr>' : `<button data-mj="${j}" ${ok && !ok() ? 'disabled' : ''}><span>${typeof t === 'function' ? t() : t}</span>${k ? `<kbd>${k}</kbd>` : ''}</button>`)).join('');
    dd.style.left = bt.offsetLeft + 'px'; dd.hidden = false;
  };
  mb.onclick = e => {
    e.stopPropagation();
    const top2 = e.target.closest('[data-mi]'); if (top2) return openI === +top2.dataset.mi ? shut() : openMenu(+top2.dataset.mi);
    const it = e.target.closest('[data-mj]'); if (it && !it.disabled) { const f = MENU[openI][1][+it.dataset.mj][1]; shut(); f(); }
  };
  mb.onmouseover = e => { const t = e.target.closest('[data-mi]'); if (t && openI >= 0 && openI !== +t.dataset.mi) openMenu(+t.dataset.mi); };
  el.addEventListener('click', () => { if (openI >= 0) shut(); });
  window.addEventListener('keydown', function k2(e) {
    if (!document.body.contains(mb)) return window.removeEventListener('keydown', k2);
    if ((e.ctrlKey || e.metaKey) && e.key === '/') { e.preventDefault(); shortcuts(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o' && !document.querySelector('.cgm')) { e.preventDefault(); $('#pbin').click(); }
    if (e.key === 'Escape' && openI >= 0) shut();
  });
  if (!P.photos.length) setTimeout(() => hint('Start with ＋ at the top left: choose all the photos from the shoot.'), 300);
}

/* ---------- a short tour of the editor, shown once ---------- */
function tour(el) {
  const stops = [
    ['.pbL', 'Your photos', 'Every photo from the shoot. ✓ means it is in the book. Drag one onto a page, star the best, search by file name.'],
    ['#pbsp', 'The spread', 'Tap a photo to choose it, then drag inside it to crop. Drag it onto another photo to swap them.'],
    ['#pbft', 'Shuffle and swap', '🔀 Shuffle tries other layouts for these two pages (or press ↑ ↓). ‹ › changes one page at a time.'],
    ['.pbR', 'Layout, background, text', 'Spacing in centimetres, full bleed, colours, textures, a blurred photo behind the page, and your own words.'],
    ['#pbst', 'Every spread', 'Jump to a spread, drag one to move it, or switch to Story to see the photos in the moments they were taken.'],
  ];
  const m = document.createElement('div'); m.className = 'pbtour';
  m.innerHTML = `<div class="pbtc pbtc0"><p class="pbkick">YOUR BOOK</p><h2>Your album <em>is ready.</em></h2><p class="pbmute">Here's the editor in 5 quick stops, each shown on this book.</p><button class="pbb gold" id="tgo">Start the tour →</button> <button class="cgskip" id="tno">Not now</button></div>`;
  document.body.appendChild(m);
  const end = () => { localStorage.setItem('pbtour', '1'); m.remove(); document.querySelectorAll('.pbspot').forEach(x => x.classList.remove('pbspot')); };
  m.querySelector('#tno').onclick = end;
  let i = 0;
  const show = () => {
    document.querySelectorAll('.pbspot').forEach(x => x.classList.remove('pbspot'));
    const [sel2, h, t] = stops[i], tg = el.querySelector(sel2);
    if (!tg) { i++; return i < stops.length ? show() : end(); }
    tg.classList.add('pbspot');
    const r = tg.getBoundingClientRect(), w = 300, left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), below = r.top + r.height / 2 < innerHeight / 2;
    m.innerHTML = `<div class="pbtc" style="width:${w}px;left:${left}px;${below ? `top:${Math.min(innerHeight - 220, r.bottom + 12)}px` : `bottom:${Math.min(innerHeight - 220, innerHeight - r.top + 12)}px`}"><p class="pbkick">${i + 1} of ${stops.length}</p><h3>${h}</h3><p class="pbmute">${t}</p><div class="pbtn"><span>${stops.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>${i ? '<button class="cgskip" id="tbk">Back</button>' : ''}<button class="pbb gold" id="tnx">${i === stops.length - 1 ? 'Got it' : 'Next →'}</button></div><button class="pbtx" id="tsk">Skip</button></div>`;
    m.querySelector('#tnx').onclick = () => { i++; if (i < stops.length) show(); else end(); };
    const bk = m.querySelector('#tbk'); if (bk) bk.onclick = () => { i--; show(); };
    m.querySelector('#tsk').onclick = end;
  };
  m.querySelector('#tgo').onclick = show;
}

/* ---------- flip through like a real book (the designer's preview and the shared proof page) ---------- */
/**
 * host: element to draw in. B: { n: number of spreads, spread(i, nums) → [html of each page] (one page for the cover),
 *   label(i), notes?: (i) → count, onSpread?: (i) }. Swipe, arrow keys and the buttons turn the pages.
 */
function bookViewer(host, B) {
  let i = 0, nums = null, busy = false;
  host.innerHTML = `<div class="pbbook"><div class="pbpvs" id="bvs"></div></div>
    <div class="pbpvn"><button data-d="-1">‹</button><span id="bvl"></span><button data-d="1">›</button></div>
    <div class="pbpvt"><button class="pbb sm" id="bvn" title="Show a number on every photo, to tell us changes like “swap photo 14 on spread 6”"># Photo numbers</button>${B.aspect ? '<button class="pbb sm gold" id="bvv" title="Send the book as a link, a PDF or a flip-book video">📤 Send the book</button>' : ''}</div>`;
  const box = host.querySelector('#bvs'), lab = host.querySelector('#bvl');
  const paint = () => {
    const pages = B.spread(i, nums);
    box.className = 'pbpvs' + (pages.length === 1 ? ' one' : '');
    box.innerHTML = pages.join('');
    lab.innerHTML = `${esc(B.label(i))} · ${i + 1} of ${B.n}${B.notes && B.notes(i) ? ` · <b>📌 ${B.notes(i)}</b>` : ''}`;
    host.querySelector('[data-d="-1"]').disabled = i === 0; host.querySelector('[data-d="1"]').disabled = i >= B.n - 1;
    B.onSpread && B.onSpread(i);
  };
  // the turning page: the old page on its front, the new one on its back, folding over the spine
  const go = d => {
    const j = i + d; if (busy || j < 0 || j >= B.n) return;
    const oldPages = B.spread(i, nums), newPages = B.spread(j, nums);
    if (oldPages.length < 2 || newPages.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) { i = j; box.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 260 }); return paint(); }
    busy = true; i = j;
    const front = d > 0 ? oldPages[1] : oldPages[0], back = d > 0 ? newPages[0] : newPages[1];
    // what shows under the turning page: the new spread, with the page still to land kept hidden; the old page stays on the other side until covered
    box.innerHTML = d > 0 ? oldPages[0] + newPages[1] : newPages[0] + oldPages[1];
    const leaf = document.createElement('div'); leaf.className = 'pbleaf ' + (d > 0 ? 'r' : 'l');
    leaf.innerHTML = `<div class="pbf">${front}</div><div class="pbk">${back}</div>`;
    box.appendChild(leaf);
    const a = leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${d > 0 ? -180 : 180}deg)` }], { duration: 650, easing: 'cubic-bezier(.45,.05,.3,1)' });
    a.onfinish = () => { busy = false; paint(); };
  };
  host.querySelectorAll('[data-d]').forEach(x => x.onclick = () => go(+x.dataset.d));
  const vb = host.querySelector('#bvv'); if (vb) vb.onclick = () => sendDialog(B);
  host.querySelector('#bvn').onclick = e => { nums = nums ? null : true; e.target.classList.toggle('on', !!nums); paint(); };
  let sx = null;
  box.onpointerdown = e => { sx = e.clientX; };
  box.onpointerup = e => { if (sx !== null && Math.abs(e.clientX - sx) > 40) go(e.clientX < sx ? 1 : -1); sx = null; };
  paint();
  return { go, at: () => i, paint };
}
/** Three ways to send the book: its link (to flip through online), a PDF, or a flip-book video. */
function sendDialog(B) {
  const m = document.createElement('div'); m.className = 'cgm pbvid';
  const vid = canMakeVideo();
  m.innerHTML = `<div class="cgmb" role="dialog" aria-modal="true"><h2>📤 Send the book</h2><p class="cgnote">Choose how to send it. The PDF and the video are made here on this device.</p>
    <div class="pbsend">
      <button data-w="link" ${B.link ? '' : 'disabled'}><i>🔗</i><b>Link</b><small>${B.link ? 'They flip through it online, pin notes and approve' : 'Your private link comes when you send the book to us'}</small></button>
      <button data-w="pdf"><i>📄</i><b>PDF</b><small>Every spread at the book's real size, to view or print</small></button>
      <button data-w="video" ${vid ? '' : 'disabled'}><i>🎬</i><b>Flip-book video</b><small>${vid ? 'The pages turning, for WhatsApp, Instagram or TikTok' : 'This browser cannot record video: try Chrome'}</small></button>
    </div><button class="cgskip" id="sx">Close</button></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.onclick = e => { if (e.target === m) close(); };
  m.querySelector('#sx').onclick = close;
  m.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { close(); ({ link: linkDialog, pdf: pdfDialog, video: videoDialog })[x.dataset.w](B); });
}
const fileName = (B, ext) => `${(B.title || 'photobook').replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-') || 'photobook'}.${ext}`;
/** After a file is made: share it (a phone's share sheet reaches WhatsApp) or save it. */
function fileReady(m, file, url, extra = '') {
  const share = navigator.canShare && navigator.canShare({ files: [file] });
  m.querySelector('#vout').innerHTML = `${extra}<div class="pbvbt">${share ? '<button class="cgb gold" id="vsh">Send (WhatsApp…)</button>' : ''}<a class="cgb${share ? '' : ' gold'}" href="${url}" download="${esc(file.name)}">⬇ Save ${file.type === 'application/pdf' ? 'the PDF' : 'the video'}</a></div>${share ? '' : '<p class="pbmute">Save it, then attach it in WhatsApp (on a computer: WhatsApp Desktop or web.whatsapp.com, the 📎 button).</p>'}`;
  const sh = m.querySelector('#vsh'); if (sh) sh.onclick = () => navigator.share({ files: [file], title: file.name }).catch(() => {});
}
function linkDialog(B) {
  const m = document.createElement('div'); m.className = 'cgm pbvid';
  const text = `${B.title || 'Our photobook'}: flip through it here ${B.link}`;
  m.innerHTML = `<div class="cgmb" role="dialog" aria-modal="true"><h2>🔗 Send the link</h2><p class="cgnote">Anyone with the link can flip through the book${B.link.includes('proof') ? ', pin notes and approve it' : ''}.</p>
    <input class="pblnk" readonly value="${esc(B.link)}"><div class="pbvbt"><a class="cgb gold" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">WhatsApp</a><button class="cgb" id="lc">Copy the link</button>${navigator.share ? '<button class="cgb" id="ls">Share…</button>' : ''}</div><p class="pbmute" id="lm"></p><button class="cgskip" id="lx">Close</button></div>`;
  document.body.appendChild(m);
  m.querySelector('#lx').onclick = () => m.remove();
  m.querySelector('#lc').onclick = () => navigator.clipboard.writeText(B.link).then(() => { m.querySelector('#lm').textContent = 'Copied.'; }, () => { m.querySelector('.pblnk').select(); });
  const ls = m.querySelector('#ls'); if (ls) ls.onclick = () => navigator.share({ title: B.title, text, url: B.link }).catch(() => {});
}
function pdfDialog(B) {
  const m = document.createElement('div'); m.className = 'cgm pbvid';
  let stop = false, url = '';
  m.innerHTML = `<div class="cgmb" role="dialog" aria-modal="true"><h2>📄 The book as a PDF</h2><p class="cgnote">The cover and every spread, one page each, at the book's real size (${B.cm.w * 2} × ${B.cm.h} cm a spread).</p>
    <div class="cgprog"><i id="vbar"></i></div><p class="cgnote" id="vmsg">Starting…</p><div id="vout"></div><button class="cgskip" id="vx">Cancel</button></div>`;
  document.body.appendChild(m);
  m.querySelector('#vx').onclick = () => { stop = true; if (url) URL.revokeObjectURL(url); m.remove(); };
  (async () => {
    try {
      const pdf = await makeBookPDF(B, { stop: () => stop, onStep: (t, f) => { m.querySelector('#vmsg').textContent = t; m.querySelector('#vbar').style.width = Math.round(f * 100) + '%'; } });
      if (!pdf) return;
      url = URL.createObjectURL(pdf);
      m.querySelector('.cgprog').hidden = true; m.querySelector('#vx').textContent = 'Close';
      m.querySelector('#vmsg').textContent = `Ready: ${B.n} pages, ${(pdf.size / 1048576).toFixed(1)} MB.`;
      fileReady(m, new File([pdf], fileName(B, 'pdf'), { type: 'application/pdf' }), url, `<p><a href="${url}" target="_blank" rel="noopener">Open it to look through</a></p>`);
    } catch (e) { m.querySelector('.cgprog').hidden = true; m.querySelector('#vx').textContent = 'Close'; m.querySelector('#vmsg').textContent = 'The PDF could not be made here. Please try Chrome. (' + (e.message || e) + ')'; }
  })();
}
/** The flip book as a video: choose the speed, watch it being made, then share it (WhatsApp on a phone) or save it.
 *  For the studio there is also a teaser: a few spreads only, an opening title, a soft PREVIEW mark, music, and a
 *  closing card with the book's price and the studio's numbers, to send a client so they want the printed book. */
function videoDialog(B) {
  const m = document.createElement('div'); m.className = 'cgm pbvid';
  let stop = false, url = '', music = null;
  const T = B.teaser || null, spr = B.n - 1;
  const closing = T ? [`Love what you see?`, `Order your ${T.book} photobook${T.price ? ` from ${fmt(T.price)}` : ''}`, T.days ? `Ready in ${T.days}` : '', T.phones ? `Call / WhatsApp: ${T.phones}` : ''].filter(Boolean).join('\n') : '';
  m.innerHTML = `<div class="cgmb" role="dialog" aria-modal="true"><h2>🎬 Flip book video</h2>
    <p class="cgnote">A video of the pages turning, from the front cover to the back. Send it on WhatsApp or post it. It is made here on your ${/Mobi/.test(navigator.userAgent) ? 'phone' : 'computer'}: keep this page open while it records.</p>
    ${T ? `<label class="pbtz"><input type="checkbox" id="vtz"${T.on ? ' checked' : ''}> <b>Teaser for the client</b> <small>a few spreads, a title, a PREVIEW mark and a closing card that asks them to order the book</small></label>
    <div id="vtzo" class="pbtzo">
      <label>Spreads to show <select id="vtn">${[4, 6, 8, 10].filter(n => n < spr).map(n => `<option value="${n}"${n === 6 ? ' selected' : ''}>${n} of ${spr}</option>`).join('')}<option value="0"${spr <= 6 ? ' selected' : ''}>All ${spr}</option></select></label>
      <label>Opening title <input id="vtt" value="${esc(T.title || '')}" placeholder="e.g. Ama & Kofi"></label>
      <label>Under the title <input id="vts" value="${esc(T.sub || 'Your story, in a book')}"></label>
      <label>Look <select id="vtl"><option value="grey">Mock-up wall (soft grey, the spine beside the cover)</option><option value="warm">Warm table (cream, like a product shoot)</option><option value="dark">Dark studio</option></select></label>
      <label class="pbtz"><input type="checkbox" id="vbx" checked> <b>Open it from a keepsake box</b> <small>the lid lifts off and the book rises out, with the names on the lid</small></label>
      <div id="vbxo" class="pbtzo2"><label>Box <select id="vbm"><option value="leather">Leather</option><option value="suede">Suede</option><option value="linen">Linen</option></select></label>
        <label>Colour <span class="pbsw">${[['#c98f4a', 'Tan'], ['#6b3f22', 'Brown'], ['#1d1d1f', 'Black'], ['#1f2c4d', 'Navy'], ['#6b1420', 'Wine'], ['#e9e1d3', 'Ivory']].map(([c, n], i) => `<button type="button" data-bc="${c}" title="${n}" aria-pressed="${i === 0}" style="background:${c}"></button>`).join('')}</span></label>
        <label>Words on the lid <input id="vbt" value="${esc(T.title || '')}" placeholder="e.g. Samuel & Susan"></label><label>Under the names <input id="vbs" value="${esc(T.sub || '')}" placeholder="e.g. 05.05.2026"></label></div>
      <label>Words on the spine <input id="vsn" value="${esc(T.spine)}" placeholder="e.g. WEDDING PHOTOBOOK"><small>Leave empty to hide the spine.</small></label>
      <label>Caption over the closed book <input id="vc1" value="${esc(`${T.book} photobook`)}"></label>
      ${T.covers.length > 1 ? `<label class="pbtz"><input type="checkbox" id="vco" checked> Show the cover options (${T.covers.length}), each with their names on it</label>` : ''}
      <label>Caption over the pages <input id="vc2" value="POV: your day, in a timeless album"></label>
      <label>Caption over the close-up <input id="vc3" value="See the detail in every print"><small>A slow zoom into one page. Leave empty to skip it.</small></label>
      <label>Closing card <textarea id="vtc" rows="3">${esc(closing)}</textarea><small>The first line is big and gold; the rest goes under it.</small></label>
      <label class="pbtz"><input type="checkbox" id="vtm" checked> PREVIEW mark on the pages</label>
    </div>` : ''}
    <label class="pbmus">🎵 Music (optional) <input type="file" id="vmu" accept="audio/*"><small id="vmn">An MP3 or M4A you have the right to use. It fades out at the end.</small></label>
    <div class="pbseg" id="vfm"><button data-v="1" aria-pressed="true">📱 Vertical (WhatsApp status, TikTok, Reels)</button><button data-v="0" aria-pressed="false">🖥 Landscape</button></div>
    <div class="pbseg" id="vsp"><button data-f="0" aria-pressed="true">Normal speed</button><button data-f="1" aria-pressed="false">Quick</button></div>
    <p class="pbmute" id="vlen"></p>
    <div class="cgprog" hidden><i id="vbar"></i></div><p class="cgnote" id="vmsg"></p><div id="vout"></div>
    <button class="cgb gold" id="vgo">Make the video</button> <button class="cgskip" id="vx">Close</button></div>`;
  document.body.appendChild(m);
  const $v = q => m.querySelector(q);
  let fast = false;
  const teasing = () => !!(T && $v('#vtz').checked);
  const shown = () => (teasing() ? teaserPick(spr, +$v('#vtn').value).length : spr);
  const len = () => {
    const extra = teasing() ? 2.6 + 3.4 + ($v('#vbx').checked ? (fast ? 3.6 : 4.4) : 0) + ($v('#vco') && $v('#vco').checked ? T.covers.slice(0, 6).length * (fast ? 1.1 : 1.5) : 0) + ($v('#vc3').value.trim() ? 3 : 0) + ($v('#vtc').value.trim() ? 4.2 : 0) : 0;
    const s = (shown() + 2) * (fast ? 1.6 : 2.6) + 1 + extra;
    $v('#vlen').textContent = `About ${s < 60 ? Math.round(s) + ' seconds' : Math.floor(s / 60) + ' min ' + Math.round(s % 60) + ' s'} long, and it takes about that long to make.`;
  };
  let vertical = true;
  m.querySelectorAll('[data-v]').forEach(x => x.onclick = () => { vertical = x.dataset.v === '1'; m.querySelectorAll('[data-v]').forEach(y => y.setAttribute('aria-pressed', y === x)); });
  m.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { fast = x.dataset.f === '1'; m.querySelectorAll('[data-f]').forEach(y => y.setAttribute('aria-pressed', y === x)); len(); });
  let boxCol = '#c98f4a';
  if (T) { m.querySelectorAll('[data-bc]').forEach(x => x.onclick = () => { boxCol = x.dataset.bc; m.querySelectorAll('[data-bc]').forEach(y => y.setAttribute('aria-pressed', y === x)); }); $v('#vbx').onchange = () => { $v('#vbxo').hidden = !$v('#vbx').checked; len(); }; }
  if (T) { const sync = () => { $v('#vtzo').hidden = !teasing(); len(); }; $v('#vtz').onchange = sync; $v('#vtn').onchange = len; $v('#vtc').oninput = len; $v('#vc3').oninput = len; if ($v('#vco')) $v('#vco').onchange = len; sync(); }
  $v('#vmu').onchange = e => { music = e.target.files[0] || null; $v('#vmn').textContent = music ? `${music.name} · it fades out at the end` : 'An MP3 or M4A you have the right to use.'; };
  len();
  const close = () => { stop = true; if (url) URL.revokeObjectURL(url); m.remove(); };
  $v('#vx').onclick = close;
  $v('#vgo').onclick = async () => {
    const go = $v('#vgo'), bar = $v('#vbar'), msg = $v('#vmsg');
    const opts = { fast, music, vertical, stop: () => stop, onStep: (t, f) => { msg.textContent = t; bar.style.width = Math.round(f * 100) + '%'; } };
    if (teasing()) {
      const [head, ...lines] = $v('#vtc').value.split('\n').map(x => x.trim()).filter(Boolean);
      Object.assign(opts, { pick: teaserPick(spr, +$v('#vtn').value), intro: { title: $v('#vtt').value.trim(), sub: $v('#vts').value.trim() }, outro: head ? { head, lines } : null, mark: $v('#vtm').checked ? 'PREVIEW' : '',
        theme: $v('#vtl').value, box: $v('#vbx').checked ? { colour: boxCol, type: $v('#vbm').value, title: $v('#vbt').value.trim(), sub: $v('#vbs').value.trim(), brand: B.brand, caption: 'Unboxing your album' } : null,
        hero: { caption: $v('#vc1').value.trim(), chip: T.cover ? `${T.cover} cover` : '', spine: $v('#vsn').value.trim() || null }, flip: $v('#vc2').value.trim(), closeup: $v('#vc3').value.trim(),
        covers: $v('#vco') && $v('#vco').checked ? T.covers.map(c => ({ name: c.name, html: c.html() })) : [] });
    }
    go.disabled = true; $v('#vsp').hidden = true; if (T) { $v('#vtz').disabled = true; $v('#vtzo').hidden = true; } $v('.pbmus').hidden = true; bar.parentElement.hidden = false; $v('#vx').textContent = 'Cancel';
    try {
      const r = await makeFlipVideo(B, opts);
      if (!r) return;
      url = URL.createObjectURL(r.blob);
      const file = new File([r.blob], fileName(B, r.ext).replace('.' + r.ext, (opts.pick ? '-teaser.' : '-flipbook.') + r.ext), { type: r.type });
      bar.parentElement.hidden = true; go.hidden = true; $v('#vx').textContent = 'Close';
      msg.textContent = `Ready: ${(r.blob.size / 1048576).toFixed(1)} MB.${r.blob.size > 16 * 1048576 ? ' That is over WhatsApp’s 16 MB video limit: choose fewer spreads or Quick, or send it as a document.' : ''}${r.ext === 'webm' ? ' (WebM: plays on Android and computers. For iPhones, make it in Chrome or Safari on a phone for MP4.)' : ''}`;
      fileReady(m, file, url, `<video src="${url}" controls playsinline class="pbvv"></video>`);
    } catch (e) {
      bar.parentElement.hidden = true; go.disabled = false; go.textContent = 'Try again'; $v('#vx').textContent = 'Close';
      msg.textContent = 'This browser could not make the video. Please try Chrome. (' + (e.message || e) + ')';
    }
  };
}
/** Number every photo in the order it appears in the book (the cover photo is 0), for feedback by number. */
const numbering = (pages, cs) => { const m = new Map(); if (cs) m.set(cs.k, 0); let n = 0; pages.forEach(p => p.s.forEach(s => { if (s && !m.has(s.k)) m.set(s.k, ++n); })); return m; };

/** The open book for the viewer and the video/PDF makers: its spreads, size, and (for the studio) the teaser defaults. */
function bookData(a, nums = null) {
  return {
    n: spreads(), aspect: a.w / a.h, cm: { w: a.w, h: a.h }, title: P.title || a.name, brand: (data.biz && data.biz.name) || 'jOsei Media Hub',
    teaser: studioSignedIn() || P.teaser ? { on: true, title: P.title || '', sub: P.sub || '', book: a.name, spine: /wed|marri|bride|nikah/i.test(P.title + ' ' + (P.album || '')) ? 'Wedding photobook' : 'Photobook', size: `${a.w} × ${a.h} cm`, price: a.price, phones: (data.biz && data.biz.phones) || '', days: (leadTime(data.days || '5-7') || {}).words || '',
      cover: cover() ? cover().name : '', covers: (data.covers || []).filter(c => !c.out).map(c => ({ name: c.name, html: () => { const f = coverSpread(P, a, c, src); return f[f.length - 1]; } })) } : null,
    spread: (i, on) => (i === 0 ? coverSpread(P, a, cover(), src) : [2 * i - 2, 2 * i - 1].map(p => pageHTML(P.pages[p], a, src, { pg: p, num: p + 1, gap: bookGap(P, a), nums: on ? nums : null }))),
    label: i => (i === 0 ? 'Cover' : `Spread ${i} · pages ${2 * i - 1}–${2 * i}`),
  };
}
/** Straight to the video window (the 🎬 Video button), without opening the flip-through first. */
const videoNow = a => videoDialog(bookData(a));

function preview(a) {
  const m = document.createElement('div'); m.className = 'cgm pbpv';
  m.innerHTML = '<div class="pbpvb"><button class="pbpx" aria-label="Close">×</button><div id="pbvh"></div><p class="pbpvh">Swipe or use ← → to turn the pages.</p></div>';
  document.body.appendChild(m);
  const nums = numbering(P.pages, P.cs);
  const v = bookViewer(m.querySelector('#pbvh'), bookData(a, nums));
  const key = e => { if (e.key === 'ArrowRight') v.go(1); if (e.key === 'ArrowLeft') v.go(-1); if (e.key === 'Escape') close(); };
  const close = () => { m.remove(); window.removeEventListener('keydown', key); };
  m.querySelector('.pbpx').onclick = close;
  m.onclick = e => { if (e.target === m) close(); };
  window.addEventListener('keydown', key);
}

/* ---------- the shared link: #photobook/proof/<tracking code> — flip through, pin notes, approve ---------- */
async function proofPage(el, b, code) {
  el.innerHTML = `${top(b)}<p class="empty">Opening the book…</p>`;
  let d;
  try { d = await api({ a: 'pproof', code }); } catch (e) { el.innerHTML = `${top(b)}<div class="pbproof"><h1>Photobook</h1><p class="empty">${esc(e.message)}</p></div>`; return; }
  const ph = k => (d.photos[k] ? `https://lh3.googleusercontent.com/d/${d.photos[k]}=w1400` : '');
  const Pp = { title: d.title, sub: d.sub, cs: d.cs ? { ...d.cs, k: d.cs.i } : null, cd: d.cd, cc: d.cc, cx: (d.cx || []).map(x => x && { ...x, k: x.i }), pages: (d.pages || []).map(p => ({ s: (p.s || []).map(s => s && { ...s, k: s.i }) })) };
  const pages = d.pages.map(p => ({ ...p, s: p.s.map(s => (s ? { ...s, k: s.i } : null)), bg: p.bg ? { ...p.bg, k: p.bg.i } : undefined }));
  const nums = numbering(pages, Pp.cs), n = 1 + pages.length / 2;
  const notesOn = i => (d.notes || []).filter(x => x.s === i);
  const draw = () => {
    el.innerHTML = `${top(b)}<section class="pbproof"><p class="pbkick">PHOTOBOOK ${esc(d.code || '')}</p><h1>${esc(d.title || d.album.name)}</h1><p class="sub">${esc(d.album.name)}${d.cover ? ` · ${esc(d.cover.name)}` : ''} · ${pages.length} pages${d.first ? ` · made by ${esc(d.first)}` : ''}</p>
      ${d.ok ? `<p class="pbok">✓ Approved${d.ok.name ? ` by ${esc(d.ok.name)}` : ''} on ${esc(new Date(d.ok.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}. We print it next.</p>` : ''}
      <div id="pfv"></div>
      <div class="pbnotes"><h3>📌 Notes on this spread</h3><ul id="pfnl"></ul>
        ${d.ok ? '' : `<form id="pfnf"><textarea name="t" rows="2" maxlength="500" required placeholder="e.g. swap photo 14 for a smiling one; make photo 3 bigger"></textarea><input name="by" maxlength="60" placeholder="Your name" value="${esc(localStorage.getItem('jsg-name') || '')}"><button class="pbb pri">Pin note</button><p class="cgerr" id="pfne"></p></form>`}</div>
      ${d.ok ? '' : `<div class="pbappr"><p>Happy with every page? Approve it and we will print it.</p><button class="pbgo" id="pfok">✓ Approve my book</button></div>`}
      <p class="fnote">Turn on <b># Photo numbers</b> to tell us changes by number, like “swap photo 14 on spread 6”.${wa(b) ? ` Or <a href="${wa(b)}?text=${encodeURIComponent(`About photobook ${d.code}: `)}" target="_blank" rel="noopener">WhatsApp us</a>.` : ''}</p></section>`;
    const listNotes = i => { el.querySelector('#pfnl').innerHTML = notesOn(i).map(x => `<li><b>${esc(x.by || 'Note')}</b> ${esc(x.t)}<small>${esc(new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</small></li>`).join('') || '<li class="none">No notes here yet.</li>'; };
    const v = bookViewer(el.querySelector('#pfv'), {
      n, aspect: d.album.w / d.album.h, cm: { w: d.album.w, h: d.album.h }, link: location.href, title: d.title || d.album.name, brand: b.name || 'jOsei Media Hub',
      spread: (i, on) => (i === 0 ? coverSpread(Pp, d.album, d.cover, ph) : [2 * i - 2, 2 * i - 1].map(p => pageHTML(pages[p], d.album, ph, { pg: p, num: p + 1, gap: bookGap(d, d.album), nums: on ? nums : null }))),
      label: i => (i === 0 ? 'Cover' : `Spread ${i} · pages ${2 * i - 1}–${2 * i}`),
      notes: i => notesOn(i).length, onSpread: listNotes,
    });
    const key = e => { if (!document.body.contains(el.querySelector('#pfv'))) return window.removeEventListener('keydown', key); if (e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight') v.go(1); if (e.key === 'ArrowLeft') v.go(-1); };
    window.addEventListener('keydown', key);
    const f = el.querySelector('#pfnf');
    if (f) f.onsubmit = async e => {
      e.preventDefault(); const btn = f.querySelector('button'); btn.disabled = true;
      try { localStorage.setItem('jsg-name', f.by.value.trim()); const r = await api({ a: 'pnote', code, s: v.at(), t: f.t.value.trim(), by: f.by.value.trim() }); d.notes = r.notes; f.t.value = ''; listNotes(v.at()); v.paint(); }
      catch (x) { el.querySelector('#pfne').textContent = x.message; }
      btn.disabled = false;
    };
    const ok = el.querySelector('#pfok');
    if (ok) ok.onclick = async () => {
      const who = (localStorage.getItem('jsg-name') || '').trim() || await askText('Your name, please') || '';
      if (!await ask('Approve this book for printing? After this we print it exactly as it is.')) return;
      try { const r = await api({ a: 'papprove', code, by: who }); d.ok = r.ok; draw(); } catch (x) { tell(x.message); }
    };
  };
  draw();
  window.scrollTo(0, 0);
}

/* ---------- check, then order ---------- */
const photoCover0 = () => !cover() || cover().type === 'photo';
function check(a, b, goTo) {
  const empty = [], soft = [], blank = new Set();
  if ((!cover() || cover().type === 'photo') && !P.cs) empty.push({ at: 0, t: 'The cover has no photo' });
  P.pages.forEach((p, i) => {
    const R = pageRects(p.l, p.sp ? { ...p.sp, w: a.w, h: a.h } : bookGap(P, a), p.r);
    const e = p.s.filter(s => !s).length;
    if (e === p.s.length && !(p.w && p.w.t) && !(p.t || '').trim()) { blank.add(Math.floor(i / 2) + 1); return; } // a page left empty on purpose prints plain
    if (e) empty.push({ at: Math.floor(i / 2) + 1, t: `Page ${i + 1}: ${e} empty box${e === 1 ? '' : 'es'}` });
    p.s.forEach((s, j) => { if (!s) return; const d = slotDpi(photoOf(s.k), a, R[j], s.z); if (d && d < 100) soft.push({ at: Math.floor(i / 2) + 1, t: `Page ${i + 1}: a photo may print blurry (${d} dpi)` }); });
  });
  if (P.cs) { const d = slotDpi(photoOf(P.cs.k), a, [0, 0, 100, 100], P.cs.z); if (d && d < 100) soft.push({ at: 0, t: `Cover photo may print blurry (${d} dpi)` }); }
  const plain = [...blank].filter(n => P.pages[2 * n - 2].s.every(x => !x) && P.pages[2 * n - 1].s.every(x => !x)).map(n => ({ at: n, t: `Spread ${n}: nothing on it yet` }));
  const half = [...blank].filter(n => !plain.some(x => x.at === n)).map(n => ({ at: n, t: `Spread ${n}: one page is plain` }));
  const pr = albumPrice(a, cover(), P.pages.length, P.qty, extras());
  const help = P.help && P.photos.length;
  const block = !pr.ok || (!help && empty.length) || !P.photos.length;
  const m = document.createElement('div'); m.className = 'cgm';
  const list = (arr, cls) => arr.length ? `<ul class="pbiss ${cls}">${arr.slice(0, 12).map(x => `<li><button data-at="${x.at}">${esc(x.t)} →</button></li>`).join('')}${arr.length > 12 ? `<li>…and ${arr.length - 12} more</li>` : ''}</ul>` : '';
  m.innerHTML = `<div class="cgmb wide" role="dialog" aria-modal="true"><h2>${block ? 'Almost there' : 'Ready to order'}</h2>
    <div class="fosum"><span class="pbcth${photoCover0() ? ' two' : ''}">${coverSpread(P, a, cover(), tsrc).join('')}</span><p><b>${esc(P.title || a.name)}</b><br>${esc(a.name)}${cover() ? ` · ${esc(cover().name)}` : ''} · ${P.pages.length} pages${bookCase() ? ` · ${esc(bookCase().name)}` : ''}${speed() ? `<br>⚡ ${esc(speed().name)}: ready in about ${esc(daysText(speed().days))}` : ''}<br>${pr.ok ? `<b>${fmt(pr.one)}</b> a book${pr.fast || pr.box ? ` <small>(book ${fmt(pr.book)}${pr.fast ? `, faster ${fmt(pr.fast)}` : ''}${pr.box ? `, case ${fmt(pr.box)}` : ''})</small>` : ''}` : esc(pr.msg)}</p></div>
    ${!P.photos.length ? '<p class="cgerr">Import your photos first.</p>' : ''}
    ${empty.length ? `<p class="cgnote">${help ? 'You asked us to design it, so we will fill these for you:' : 'Fill these boxes, or pick a layout with fewer boxes:'}</p>${list(empty, 'e')}` : ''}
    ${plain.length || half.length ? `<p class="cgnote">Before you order, look at these. Plain pages print as they are (the page colour only):</p>${list([...plain, ...half], 'w')}` : ''}
    ${soft.length ? `<p class="cgnote">These photos are small for their box. Make the box smaller (another layout) or zoom out:</p>${list(soft, 's')}` : ''}
    ${block ? '<button class="cgskip" id="pbcx">Back to my book</button>' : `<form id="pbof" class="cgck">
      <label class="pbqty">Copies <input name="qty" type="number" min="1" max="20" value="${P.qty}"></label><p class="pbsum" id="pbsum"></p>
      <input name="name" placeholder="Full name" autocomplete="name" required value="${esc(localStorage.getItem('jsg-name') || '')}">
      <input name="phone" type="tel" inputmode="tel" placeholder="Phone / WhatsApp (we SMS your order code here)" autocomplete="tel" required>
      <input name="email" type="email" placeholder="Email (optional)" autocomplete="email">
      <div class="cgseg"><label><input type="radio" name="del" value="pickup" checked> Pick up at the studio</label><label><input type="radio" name="del" value="delivery"> Deliver to me</label></div>
      <textarea name="address" rows="2" placeholder="Delivery address / landmark" hidden></textarea>
      <label class="pbchk"><input type="checkbox" name="help" ${P.help ? 'checked' : ''}> Please check my design and tidy it up before printing</label>
      <textarea name="notes" rows="2" placeholder="Anything else (a date you need it by…)"></textarea>
      <div class="cgprog" hidden><i id="pbop"></i></div><p class="cgnote" id="pbom"></p>
      <button class="cgb" id="pbob">Send my book</button> <button type="button" class="cgskip" id="pbcx">Not yet</button><p class="cgerr" id="pboe"></p></form>`}</div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.onclick = e => { if (e.target === m) close(); };
  m.querySelector('#pbcx').onclick = close;
  m.querySelectorAll('[data-at]').forEach(x => x.onclick = () => { close(); goTo(+x.dataset.at); });
  const fm = m.querySelector('#pbof');
  if (!fm) return;
  const sum = () => { P.qty = Math.max(1, Math.min(20, +fm.qty.value || 1)); const p2 = albumPrice(a, cover(), P.pages.length, P.qty, extras()); m.querySelector('#pbsum').innerHTML = `Total <b>${fmt(p2.total)}</b>`; };
  fm.qty.oninput = sum; sum();
  fm.querySelectorAll('[name=del]').forEach(r => r.onchange = () => { fm.address.hidden = fm.del.value !== 'delivery'; });
  fm.onsubmit = async e => {
    e.preventDefault();
    const btn = m.querySelector('#pbob'), err = m.querySelector('#pboe'), msg = m.querySelector('#pbom'), bar = m.querySelector('#pbop');
    btn.disabled = true; err.textContent = ''; bar.parentElement.hidden = false;
    const who = fm.name.value.trim(); localStorage.setItem('jsg-name', who);
    P.help = fm.help.checked; save();
    try {
      // the photos in the book (all of them if we are designing it), each sent once even if the order is retried
      const inBook = new Set([...P.pages.flatMap(p => p.s), P.cs, ...(P.cx || []), ...P.pages.map(p => p.bg && p.bg.k ? { k: p.bg.k } : null)].filter(Boolean).map(s => s.k));
      const send = P.photos.filter(p => inBook.has(p.k) || P.help);
      let done = send.filter(p => P.up[p.k]).length;
      const todo = send.filter(p => !P.up[p.k]);
      const tick = () => { msg.textContent = `Sending photo ${Math.min(done + 1, send.length)} of ${send.length}… keep this page open.`; bar.style.width = Math.round(done / send.length * 100) + '%'; };
      tick();
      const one = async p => {
        const blob = await shrink(p);
        const { url } = await api({ a: 'pbup', proj: P.id, name: who, name2: p.name, size: blob.size, type: blob.type || 'image/jpeg' });
        P.up[p.k] = await new Promise((res, rej) => {
          const x = new XMLHttpRequest(); x.open('PUT', url);
          x.onload = () => (x.status < 300 ? res((JSON.parse(x.responseText || '{}')).id || '') : rej(new Error('Google said ' + x.status)));
          x.onerror = () => rej(new Error('The internet dropped. Press Send again: the photos already sent are kept.'));
          x.send(blob);
        });
        done++; save(); tick();
      };
      for (let i = 0; i < todo.length; i += 3) await Promise.all(todo.slice(i, i + 3).map(one));
      msg.textContent = 'Placing your order…';
      const idx = new Map(send.map((p, i) => [p.k, i]));
      const slot = s => (s && idx.has(s.k) ? { i: idx.get(s.k), x: Math.round(s.x), y: Math.round(s.y), z: +(+s.z || 1).toFixed(2) } : null);
      const v = visitor();
      const r = await api({
        a: 'porder', v, proj: P.id, album: a.id, cover: P.cover, bcase: bookCase() ? P.bcase : '', speed: speed() ? P.speed : '', title: P.title, sub: P.sub, qty: P.qty, help: P.help, gap: P.gap,
        photos: send.map(p => ({ id: P.up[p.k], n: p.name, w: p.w, h: p.h })), cs: slot(P.cs), cd: P.cd || '', cc: P.cc || '', cx: (P.cx || []).map(slot), pages: P.pages.map(p => ({ l: p.l, ...(p.l === 'u' ? { r: cleanRects(p.r) } : {}), ...(PB_FX[p.fx] ? { fx: p.fx } : {}), s: p.s.map(slot), t: p.t || '', ...(p.sp ? { sp: pbSpace(p.sp) } : {}), ...(p.bg ? { bg: { ...p.bg, k: undefined, i: p.bg.k && idx.has(p.bg.k) ? idx.get(p.bg.k) : undefined } } : {}), ...(p.band ? { band: p.band } : {}), ...(p.w && p.w.t ? { w: p.w } : {}) })), sp: P.sp ? pbSpace(P.sp) : null,
        name: who, phone: fm.phone.value.trim(), email: fm.email.value.trim(), delivery: fm.del.value, address: fm.address.value.trim(), notes: fm.notes.value.trim(),
        link: location.origin + location.pathname,
      });
      P.ordered = r.code; P.track = r.track || ''; save();
      const proof = r.track ? `${location.origin}${location.pathname}#photobook/proof/${r.track}` : '';
      const day = x => new Date(x + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
      m.querySelector('.cgmb').innerHTML = `<h2>Thank you! 📖</h2><p>Your book is with us: ${esc(a.name)}, ${P.pages.length} pages. Total <b>${fmt(r.total)}</b>. ${P.help ? 'Our designers will tidy it up and send you the link below to approve.' : 'We will check it and WhatsApp you before we print.'}</p>
        ${r.track ? `<p class="pbcode">▣ ORDER CODE <b>${esc(r.track)}</b><small>We sent it to your phone.${r.ready ? ` Ready between ${esc(day(r.ready.from))} and ${esc(day(r.ready.to))}.` : ''}</small></p>
          <div class="pbshare"><a class="cgb" href="#photobook/proof/${esc(r.track)}">📖 Open my book link</a><a class="cgskip" href="#frames/track/${esc(r.track)}">🚚 Track my order</a>
          <a class="cgskip" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`See our photobook "${P.title || a.name}": ${proof}`)}">Share with family</a></div>` : `<p>Order <b>${esc(r.code)}</b>.</p>`}
        ${r.payOn && r.id ? payButton('', r.total) : ''}
        ${b.momo ? `<p class="cgnote">${r.payOn ? 'Or pay' : 'To pay now:'} MoMo <b>${esc(b.momo)}</b>${b.momoName ? ` (${esc(b.momoName)})` : ''}, reference <b>${esc(r.track || r.code)}</b>.</p>` : ''}
        ${b.whatsapp ? `<a class="cgskip" target="_blank" rel="noopener" href="https://wa.me/${esc(String(b.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(`Hello, I just sent photobook ${r.track || r.code}.`)}">WhatsApp us</a>` : ''}
        <button class="cgskip" id="pbnew">Start a new book</button> <button class="cgskip" id="okx">Close</button>`;
      m.querySelector('#okx').onclick = close;
      m.querySelectorAll('.pbshare a[href^="#"]').forEach(x => x.addEventListener('click', close));
      m.querySelector('#pbnew').onclick = async () => { await newBook(); close(); location.hash = '#photobook/new'; };
      if (r.payOn && r.id) wirePay(m, api, { for: 'order', id: r.id, v });
    } catch (x) { btn.disabled = false; msg.textContent = ''; err.textContent = x.message; }
  };
}

async function clearProject() {
  clearTimeout(saveT);
  await purgeBook(P.id);
  P = blank(); cur = 0; sel = null; shuf = null;
}

/** Big photos are made smaller before sending (4200 px on the long side is plenty for print), to save data. */
async function shrink(p) {
  const blob = await kv('ph:' + p.k).catch(() => null);
  if (!blob) throw new Error(`The photo ${p.name} is no longer on this device. Take it off the book or import it again.`);
  if (Math.max(p.w, p.h) <= 4200 && blob.size <= 12 * 1024 ** 2) return blob;
  const s = 4200 / Math.max(p.w, p.h), c = document.createElement('canvas');
  c.width = Math.round(p.w * Math.min(1, s)); c.height = Math.round(p.h * Math.min(1, s));
  const bm = await createImageBitmap(blob);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b2 => res(b2 || blob), 'image/jpeg', 0.92));
}
