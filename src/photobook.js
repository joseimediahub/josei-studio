// #photobook — the photobook maker (ideas from Butterfly Print's album maker and photobook.page):
// pick the book (size, pages) and the cover (photo, leather, suede…), import photos (they stay on the
// client's device until they order, kept in IndexedDB so a refresh loses nothing), Auto build lays them
// out, then the client changes layouts, drags photos into boxes, pans and zooms, adds words, flips
// through a preview, gets a check for empty boxes and blurry photos, and orders. Only the photos used are
// sent, into one Drive folder per book; the order (with the page layout) shows under Print orders.
import { esc, fmt } from './ui.js';
import { COVER_TYPES, PB_LAYOUTS, albumPrice, autoBuild, slotDpi } from './logic.js';
import { pageHTML, coverHTML, coverFace } from './pbkit.js';
import { api, visitor } from './frames.js';
import { payButton, wirePay } from './pay.js';

/* ---------- photos and the project, kept on this device ---------- */
let dbp = null;
const idb = () => (dbp ||= new Promise((res, rej) => { const r = indexedDB.open('jsbook', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
async function kv(key, val) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', val === undefined ? 'readonly' : 'readwrite'), s = tx.objectStore('kv');
    const r = val === undefined ? s.get(key) : val === null ? s.delete(key) : s.put(val, key);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const blank = () => ({ id: crypto.randomUUID(), album: '', cover: '', title: '', sub: '', help: false, qty: 1, photos: [], pages: [], cs: null, up: {} });
let P = blank(), loaded = false, data = null;
const urls = new Map(); // photo key → object URL
let cur = 0, sel = null, armed = '', saveT = 0, onlyUnused = false;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => kv('proj', JSON.parse(JSON.stringify(P))).catch(() => {}), 400); };
const src = k => urls.get(k) || '';
const album = () => (data.albums || []).find(a => a.id === P.album);
const cover = () => (data.covers || []).find(c => c.id === P.cover);
const spreads = () => 1 + P.pages.length / 2; // the cover, then two pages a spread

async function restore() {
  if (loaded) return; loaded = true;
  try {
    const saved = await kv('proj');
    if (!saved || !Array.isArray(saved.pages)) return;
    P = { ...blank(), ...saved };
    for (const ph of P.photos) { const b = await kv('ph:' + ph.k); if (b) urls.set(ph.k, URL.createObjectURL(b)); }
    P.photos = P.photos.filter(ph => urls.has(ph.k));
  } catch { /* private browsing: work without saving */ }
}

export async function photobookPage(el, id) {
  if (!data) {
    el.innerHTML = '<p class="empty">Loading the photobook maker…</p>';
    try { [data] = await Promise.all([api({ a: 'pbook' }), restore()]); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  }
  const b = data.biz || {};
  document.title = `Photobook maker · ${b.name || 'jOsei Media Hub'}`;
  el.classList.add('fpw', 'pbw'); el.parentElement.classList.add('pfbg');
  if (!document.getElementById('pffont')) { const l = document.createElement('link'); l.id = 'pffont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600&display=swap'; document.head.appendChild(l); }
  if (!(data.albums || []).length) { el.innerHTML = `${top(b)}<p class="empty">Our photobook list is on its way. Please WhatsApp us for prices.</p>`; return; }
  if (id === 'new') return specs(el, b);
  if (id === 'edit' && album()) return editor(el, b);
  return landing(el, b);
}
const wa = b => (b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '');
const top = b => `<header class="fhd"><a href="#portfolio"><img src="./letterhead.png" alt="${esc(b.name || 'jOsei Media Hub')}"></a><nav><a href="#portfolio">Portfolio</a><a href="#photobook">Photobooks</a>${data.frames ? '<a href="#frames">Frames</a>' : ''}${wa(b) ? `<a href="${wa(b)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<a class="fpill" href="#book">Book a session</a></nav></header>`;

/* ---------- landing ---------- */
function landing(el, b) {
  const A = data.albums, a = album(), used = P.pages.length && a;
  el.innerHTML = `${top(b)}<section class="pbhero"><p class="pbkick">● PHOTOBOOK MAKER</p><h1>Design your book, <em>your way.</em></h1><p>Build it on your phone, tablet or computer, then send it straight to our lab.</p></section>
    ${used ? `<a class="pbcont" href="#photobook/edit"><span class="pbcth">${coverHTML(P, a, cover(), src)}</span><span><small>Continue your book</small><b>${esc(P.title || a.name)}</b><em>${esc(a.name)} · ${P.pages.length} pages · ${P.photos.length} photos</em></span><u>Open →</u></a>` : ''}
    <div class="pbways"><a class="pbway dk" href="#photobook/new" data-help="0"><span class="pbic">✎</span><b>Design online</b><p>Lay out every page yourself. Nothing to install, and your photos stay on your device until you order.</p><u>Start designing →</u></a>
      <a class="pbway" href="#photobook/new" data-help="1"><span class="pbic">♡</span><b>We design it for you</b><p>Choose your book, add your photos and press send. Our designers lay it out and send it to you to approve.</p><u>Send us your photos →</u></a></div>
    <ol class="pbsteps"><li><b>01</b><h3>Choose & design</h3><p>Pick the size and cover, drop in photos and let Auto build lay out every page.</p></li><li><b>02</b><h3>Photos stay with you</h3><p>Everything is designed on your device. Nothing is sent until you are ready.</p></li><li><b>03</b><h3>Send to our lab</h3><p>We check it, print and bind it, and tell you when it is ready.</p></li></ol>
    <section class="fprices"><h2>Books and prices</h2><div class="pftable"><table><thead><tr><th>Book</th><th>Page size</th><th>Pages included</th><th>Price</th><th>2 more pages</th></tr></thead><tbody>${A.map(x => `<tr><td><b>${esc(x.name)}</b>${x.desc ? `<small>${esc(x.desc)}</small>` : ''}</td><td>${x.w} × ${x.h} cm</td><td>${x.pages}</td><td>${fmt(x.price)}</td><td>${x.extra ? fmt(x.extra) : '—'}</td></tr>`).join('')}</tbody></table></div>
      ${(data.covers || []).some(c => c.price > 0) ? `<p class="fnote">Covers: ${data.covers.filter(c => !c.out).map(c => `${esc(c.name)}${c.price ? ` +${fmt(c.price)}` : ''}`).join(' · ')}</p>` : ''}</section>
    ${data.note ? `<p class="fnote">🚚 ${esc(data.note)}</p>` : ''}`;
  el.querySelectorAll('[data-help]').forEach(x => x.onclick = () => { if (!P.pages.length) P.help = x.dataset.help === '1'; });
  window.scrollTo(0, 0);
}

/* ---------- choose the book and the cover ---------- */
function specs(el, b) {
  const A = data.albums, C = data.covers || [];
  if (!A.find(a => a.id === P.album)) P.album = A[0].id;
  if (C.length && !C.find(c => c.id === P.cover && !c.out)) P.cover = (C.find(c => !c.out) || {}).id || '';
  let tab = 'all';
  const types = ['all', ...Object.keys(COVER_TYPES).filter(t => C.some(c => c.type === t))];
  const draw = () => {
    const a = album(), c = cover(), pr = albumPrice(a, c, Math.max(a.pages, P.pages.length), 1);
    el.innerHTML = `${top(b)}<a class="fback" href="#photobook">← Back to photobooks</a>
      <div class="pbspec"><div><h2>Choose your book</h2>
        <div class="pbalb">${A.map(x => `<button data-a="${esc(x.id)}" aria-pressed="${x.id === P.album}"><i style="aspect-ratio:${x.w}/${x.h}"></i><b>${esc(x.name)}</b><small>${x.w} × ${x.h} cm · ${x.pages} pages</small><em>${fmt(x.price)}</em></button>`).join('')}</div>
        <label class="pbfld"><span>Title on the cover</span><input id="pbti" maxlength="60" placeholder="e.g. Ama & Kofi" value="${esc(P.title)}"></label>
        <label class="pbfld"><span>Small line under it (optional)</span><input id="pbsu" maxlength="60" placeholder="e.g. 12 December 2026" value="${esc(P.sub)}"></label>
        <label class="pbchk"><input type="checkbox" id="pbhp" ${P.help ? 'checked' : ''}> Design it for me: I will add the photos, you lay out the pages</label>
        <div class="pbtot"><span>${esc(a.name)}${c ? ` · ${esc(c.name)}` : ''}<br><small>${a.pages} pages included${a.extra ? `, ${fmt(a.extra)} for each 2 more` : ''}</small></span><b>${fmt(pr.one || 0)}</b></div>
        <a class="pbgo" href="#photobook/edit">${P.pages.length ? 'Back to my book' : 'Start designing'} →</a></div>
      ${C.length ? `<div><p class="pbkick">THE COVER COLLECTION</p><h2>A beautiful beginning.</h2>
        <div class="pbtabs">${types.map(t => `<button data-t="${t}" aria-pressed="${t === tab}">${t === 'all' ? 'All' : esc(COVER_TYPES[t])}</button>`).join('')}</div>
        <div class="pbcovs">${C.filter(x => tab === 'all' || x.type === tab).map(x => `<button data-c="${esc(x.id)}" aria-pressed="${x.id === P.cover}" ${x.out ? 'disabled' : ''}><i style="background:${x.type === 'photo' ? (P.cs && src(P.cs.k) ? `center/cover url('${src(P.cs.k)}')` : 'linear-gradient(135deg,#d9822b,#4a0154)') : coverFace(x)}">${x.type === 'photo' ? '<span>Your photo</span>' : ''}</i><b>${esc(x.name)}</b><small>${x.out ? 'Out of stock' : x.price ? '+' + fmt(x.price) : 'Included'}</small></button>`).join('')}</div></div>` : ''}</div>`;
    el.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { P.album = x.dataset.a; save(); draw(); });
    el.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { P.cover = x.dataset.c; save(); draw(); });
    el.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { tab = x.dataset.t; draw(); });
    el.querySelector('#pbti').oninput = e => { P.title = e.target.value; save(); };
    el.querySelector('#pbsu').oninput = e => { P.sub = e.target.value; save(); };
    el.querySelector('#pbhp').onchange = e => { P.help = e.target.checked; save(); };
    el.querySelector('.pbgo').onclick = () => { const a2 = album(); if (P.pages.length < a2.pages) { P.pages = P.pages.concat(Array.from({ length: a2.pages - P.pages.length }, () => ({ l: 'one', s: [null], t: '' }))); } cur = 0; sel = null; save(); };
  };
  draw();
  window.scrollTo(0, 0);
}

/* ---------- the editor ---------- */
function editor(el, b) {
  el.classList.add('pbedw');
  const a = album();
  const usedKeys = () => { const u = new Map(); const add = s => s && u.set(s.k, (u.get(s.k) || 0) + 1); P.pages.forEach(p => p.s.forEach(add)); add(P.cs); return u; };
  const slotAt = (pg, j) => (pg === 'c' ? P.cs : P.pages[pg] && P.pages[pg].s[j]);
  const setSlot = (pg, j, v) => { if (pg === 'c') P.cs = v; else P.pages[pg].s[j] = v; };
  const photoCover = () => !cover() || cover().type === 'photo';
  const pagesOn = () => (cur === 0 ? [] : [2 * cur - 2, 2 * cur - 1]);

  el.innerHTML = `<div class="pbbar"><a href="#photobook" class="pbx" aria-label="Back">←</a><div class="pbtt"><b>${esc(P.title || a.name)}</b><small id="pbinfo"></small></div>
      <button class="pbb" id="pbauto">✨ Auto build</button><button class="pbb" id="pbprev">👁 Preview</button><a class="pbb" href="#photobook/new">⚙ Book & cover</a><button class="pbb pri" id="pbord">Check & order</button></div>
    <div class="pbstage"><button class="pbnav l" id="pbl" aria-label="Previous pages">‹</button><div class="pbspread" id="pbsp"></div><button class="pbnav r" id="pbr" aria-label="Next pages">›</button></div>
    <div class="pbtools" id="pbtl"></div>
    <div class="pbstrip" id="pbst"></div>
    <div class="pbtray"><div class="pbth"><label class="pbb pri">＋ Import photos<input type="file" id="pbin" accept="image/jpeg,image/png,image/webp" multiple hidden></label><label class="pbchk"><input type="checkbox" id="pbun" ${onlyUnused ? 'checked' : ''}> Only photos not used yet</label><span id="pbtc"></span></div><div class="pbph" id="pbph"></div></div>`;

  const sp = el.querySelector('#pbsp'), tl = el.querySelector('#pbtl'), st = el.querySelector('#pbst'), ph = el.querySelector('#pbph');
  const info = () => {
    const u = usedKeys(), pr = albumPrice(a, cover(), P.pages.length, 1);
    el.querySelector('#pbinfo').textContent = `${a.name} · ${P.pages.length} pages · ${[...u.keys()].filter(k => urls.has(k)).length}/${P.photos.length} photos used${pr.ok ? ' · ' + fmt(pr.one) : ''}`;
  };
  const draw = () => {
    cur = Math.max(0, Math.min(spreads() - 1, cur));
    const pp = pagesOn();
    const W = Math.min(sp.parentElement.clientWidth - 90, 1100), H = Math.min(window.innerHeight * 0.52, 560);
    const pw = cur === 0 ? Math.min(W * 0.55, H * a.w / a.h) : Math.min(W / 2, H * a.w / a.h);
    sp.style.setProperty('--pw', Math.max(120, Math.round(pw)) + 'px');
    sp.className = 'pbspread' + (cur === 0 ? ' one' : '');
    sp.innerHTML = cur === 0 ? coverHTML(P, a, cover(), src, { edit: true, sel: sel && sel.pg === 'c' })
      : pp.map(i => pageHTML(P.pages[i], a, src, { edit: true, pg: i, sel: sel && sel.pg === i ? sel.j : -1, num: i + 1 })).join('');
    el.querySelector('#pbl').disabled = cur === 0; el.querySelector('#pbr').disabled = cur >= spreads() - 1;
    tools(); strip(); tray(); info(); wire();
  };
  const tools = () => {
    const s = sel && slotAt(sel.pg, sel.j);
    if (cur === 0) {
      tl.innerHTML = `<b>Cover</b><input id="pbct" maxlength="60" placeholder="Title" value="${esc(P.title)}"><input id="pbcs" maxlength="60" placeholder="Small line" value="${esc(P.sub)}">${photoCover() ? '<span class="pbhint">Tap the cover, then a photo below. Drag the photo to place it.</span>' : `<span class="pbhint">${esc(cover().name)} cover: your title is pressed on it in gold.</span>`}${s ? zoomUI(s) : ''}`;
      tl.querySelector('#pbct').oninput = e => { P.title = e.target.value; save(); sp.innerHTML = coverHTML(P, a, cover(), src, { edit: true, sel: sel && sel.pg === 'c' }); wire(); };
      tl.querySelector('#pbcs').oninput = e => { P.sub = e.target.value; save(); sp.innerHTML = coverHTML(P, a, cover(), src, { edit: true, sel: sel && sel.pg === 'c' }); wire(); };
    } else {
      const pg = sel && sel.pg !== 'c' ? sel.pg : pagesOn()[0];
      tl.innerHTML = `<b>Page ${pg + 1} layout</b><div class="pblay">${Object.entries(PB_LAYOUTS).map(([k, L]) => `<button data-l="${k}" title="${esc(L.name)}" aria-pressed="${P.pages[pg].l === k}"><i style="aspect-ratio:${a.w}/${a.h}">${L.s.map(r => `<u style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%"></u>`).join('')}${L.text ? '<s></s>' : ''}</i></button>`).join('')}</div>
        ${s ? zoomUI(s) : ''}<span class="pbsep"></span><button class="pbb sm" id="pbadd">＋ 2 pages here</button>${P.pages.length > a.pages ? '<button class="pbb sm" id="pbdel">Remove these 2 pages</button>' : ''}`;
      tl.querySelectorAll('[data-l]').forEach(x => x.onclick = () => {
        const old = P.pages[pg].s.filter(Boolean), L = PB_LAYOUTS[x.dataset.l];
        P.pages[pg] = { ...P.pages[pg], l: x.dataset.l, s: L.s.map((_, j) => old[j] || null) };
        sel = null; save(); draw();
      });
      tl.querySelector('#pbadd').onclick = () => { const at = 2 * cur; P.pages.splice(at, 0, { l: 'one', s: [null], t: '' }, { l: 'one', s: [null], t: '' }); cur++; sel = null; save(); draw(); };
      const del = tl.querySelector('#pbdel');
      if (del) del.onclick = () => { if (!confirm('Remove these 2 pages and take their photos off?')) return; P.pages.splice(2 * cur - 2, 2); sel = null; save(); draw(); };
    }
    const z = tl.querySelector('#pbz');
    if (z) z.oninput = () => { const s2 = slotAt(sel.pg, sel.j); s2.z = +z.value; save(); const im = sp.querySelector(`.pbs[data-pg="${sel.pg}"][data-j="${sel.j}"] img`); if (im) im.style.transform = `scale(${s2.z})`; dpiNote(); };
    const rm = tl.querySelector('#pbrm');
    if (rm) rm.onclick = () => { setSlot(sel.pg, sel.j, null); save(); draw(); };
    dpiNote();
  };
  const zoomUI = s => `<label class="pbzm">Zoom <input type="range" id="pbz" min="1" max="3" step="0.02" value="${s.z || 1}"></label><button class="pbb sm" id="pbrm">Take photo off</button><span id="pbdpi"></span>`;
  const dpiNote = () => {
    const n = tl.querySelector('#pbdpi'); if (!n || !sel) return;
    const s = slotAt(sel.pg, sel.j), photo = s && P.photos.find(x => x.k === s.k);
    const r = sel.pg === 'c' ? [0, 0, 100, 100] : PB_LAYOUTS[P.pages[sel.pg].l].s[sel.j];
    const d = slotDpi(photo, a, r, s && s.z);
    n.className = d >= 150 ? 'ok' : d >= 100 ? 'meh' : 'bad';
    n.textContent = d >= 150 ? '✓ Sharp' : d >= 100 ? 'A little soft at this size' : 'Too small, may print blurry';
  };
  const strip = () => {
    st.innerHTML = Array.from({ length: spreads() }, (_, i) => `<button data-s="${i}" aria-pressed="${i === cur}"><span class="pbsth${i ? '' : ' one'}">${i === 0 ? coverHTML(P, a, cover(), src) : [2 * i - 2, 2 * i - 1].map(p => pageHTML(P.pages[p], a, src, { pg: p })).join('')}</span><small>${i === 0 ? 'Cover' : `${2 * i - 1}–${2 * i}`}</small></button>`).join('');
    st.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { cur = +x.dataset.s; sel = null; draw(); });
    const on = st.querySelector('[aria-pressed="true"]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  const tray = () => {
    const u = usedKeys(), list = P.photos.filter(p => !onlyUnused || !u.has(p.k));
    el.querySelector('#pbtc').textContent = P.photos.length ? `${P.photos.length} photos` : '';
    ph.innerHTML = list.length ? list.map(p => `<button data-k="${p.k}" class="${armed === p.k ? 'arm' : ''}" draggable="true" title="${esc(p.name)}"><img src="${src(p.k)}" alt="" loading="lazy">${u.has(p.k) ? `<i>${u.get(p.k)}</i>` : ''}</button>`).join('')
      : `<label class="pbdrop">${P.photos.length ? 'Every photo is in the book.' : 'Tap here or drop photos to begin. Your photos stay on this device until you order.'}<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label>`;
    ph.querySelectorAll('[data-k]').forEach(x => {
      x.onclick = () => place(x.dataset.k);
      x.ondragstart = e => { e.dataTransfer.setData('text/pbk', x.dataset.k); e.dataTransfer.effectAllowed = 'copy'; };
    });
    const di = ph.querySelector('.pbdrop input'); if (di) di.onchange = e => addFiles(e.target.files);
  };
  // put a photo in the chosen box, or the first empty box on these pages
  const place = k => {
    let t = sel;
    if (!t) {
      if (cur === 0) t = photoCover() ? { pg: 'c', j: 0 } : null;
      else for (const pg of pagesOn()) { const j = P.pages[pg].s.findIndex(s => !s); if (j >= 0) { t = { pg, j }; break; } }
    }
    if (!t) { armed = armed === k ? '' : k; tray(); if (armed) hint('Now tap a box on the page (or change the layout to get more boxes).'); return; }
    setSlot(t.pg, t.j, { k, x: 50, y: 50, z: 1 }); armed = ''; sel = t; save(); draw();
  };
  const wire = () => {
    sp.querySelectorAll('.pbs').forEach(box => {
      const pg = box.dataset.pg === 'c' ? 'c' : +box.dataset.pg, j = +box.dataset.j;
      box.onclick = () => { if (armed) { setSlot(pg, j, { k: armed, x: 50, y: 50, z: 1 }); armed = ''; sel = { pg, j }; save(); draw(); return; } if (!(sel && sel.pg === pg && sel.j === j)) { sel = { pg, j }; draw(); } };
      box.ondragover = e => { if ([...e.dataTransfer.types].includes('text/pbk')) { e.preventDefault(); box.classList.add('hov'); } };
      box.ondragleave = () => box.classList.remove('hov');
      box.ondrop = e => { e.preventDefault(); const k = e.dataTransfer.getData('text/pbk'); if (k) { setSlot(pg, j, { k, x: 50, y: 50, z: 1 }); sel = { pg, j }; save(); draw(); } };
      // drag the photo inside its box to choose what shows
      const im = box.querySelector('img');
      if (!im) return;
      box.onpointerdown = e => {
        if (!(sel && sel.pg === pg && sel.j === j)) return;
        const s = slotAt(pg, j), r = box.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, ox = s.x, oy = s.y;
        box.setPointerCapture(e.pointerId); e.preventDefault();
        box.onpointermove = ev => { s.x = Math.max(0, Math.min(100, ox - (ev.clientX - sx) / r.width * 100 / s.z * 1.6)); s.y = Math.max(0, Math.min(100, oy - (ev.clientY - sy) / r.height * 100 / s.z * 1.6)); im.style.objectPosition = `${s.x}% ${s.y}%`; im.style.transformOrigin = `${s.x}% ${s.y}%`; };
        box.onpointerup = () => { box.onpointermove = null; save(); strip(); };
      };
    });
    sp.querySelectorAll('.pbt[contenteditable]').forEach(t => { t.oninput = () => { P.pages[+t.dataset.pg].t = t.textContent.slice(0, 200); save(); }; });
  };
  const hint = m => { let h = el.querySelector('.pbtoast'); if (!h) { h = document.createElement('p'); h.className = 'pbtoast'; el.appendChild(h); } h.textContent = m; clearTimeout(hint.t); hint.t = setTimeout(() => h.remove(), 3200); };

  async function addFiles(files) {
    const list = [...files].filter(f => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name));
    const skipped = files.length - list.length;
    hint(`Adding ${list.length} photo${list.length === 1 ? '' : 's'}…`);
    let saveFail = false;
    for (const f of list) {
      const url = URL.createObjectURL(f);
      const dim = await new Promise(res => { const im = new Image(); im.onload = () => res([im.naturalWidth, im.naturalHeight]); im.onerror = () => res(null); im.src = url; });
      if (!dim) { URL.revokeObjectURL(url); continue; }
      const k = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      urls.set(k, url); P.photos.push({ k, name: f.name.slice(0, 120), w: dim[0], h: dim[1], size: f.size, type: f.type || 'image/jpeg' });
      try { await kv('ph:' + k, f); } catch { saveFail = true; }
    }
    save(); draw();
    hint(`${list.length} photo${list.length === 1 ? '' : 's'} added.${skipped ? ` ${skipped} could not be used (iPhone HEIC photos: send them as JPG).` : ''}${saveFail ? ' This browser cannot keep them after a refresh, so finish in one go.' : ''}`);
  }
  el.querySelector('#pbin').onchange = e => addFiles(e.target.files);
  el.querySelector('#pbun').onchange = e => { onlyUnused = e.target.checked; tray(); };
  el.ondragover = e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); };
  el.ondrop = e => { if (e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } };
  el.querySelector('#pbl').onclick = () => { cur--; sel = null; draw(); };
  el.querySelector('#pbr').onclick = () => { cur++; sel = null; draw(); };
  el.querySelector('#pbauto').onclick = () => {
    if (!P.photos.length) return hint('Import your photos first.');
    if (P.pages.some(p => p.s.some(Boolean)) && !confirm('Auto build lays out all your photos again, in the order you added them. Your own changes to the pages will be replaced. Go on?')) return;
    const rest = P.cs ? P.photos.filter(p => p.k !== P.cs.k) : P.photos.slice(1);
    if (!P.cs && photoCover()) P.cs = { k: P.photos[0].k, x: 50, y: 50, z: 1 };
    P.pages = autoBuild(photoCover() ? rest : P.photos, a.pages);
    cur = 1; sel = null; save(); draw();
    hint(`Done: ${P.pages.length} pages. Change any page's layout below, or drag photos to swap them.`);
  };
  el.querySelector('#pbprev').onclick = () => preview(a);
  el.querySelector('#pbord').onclick = () => check(a, b, n => { cur = n; sel = null; draw(); });
  const key = e => { if (!document.body.contains(sp)) return window.removeEventListener('keydown', key); if (e.target.closest('input,textarea,[contenteditable]') || document.querySelector('.cgm')) return; if (e.key === 'ArrowLeft' && cur > 0) { cur--; sel = null; draw(); } if (e.key === 'ArrowRight' && cur < spreads() - 1) { cur++; sel = null; draw(); } };
  window.addEventListener('keydown', key);
  draw();
  window.scrollTo(0, 0);
}

/* ---------- flip-through preview ---------- */
function preview(a) {
  let i = 0;
  const m = document.createElement('div'); m.className = 'cgm pbpv';
  const draw = () => {
    const n = spreads();
    m.innerHTML = `<div class="pbpvb"><button class="pbpx" aria-label="Close">×</button><div class="pbpvs${i ? '' : ' one'}">${i === 0 ? coverHTML(P, a, cover(), src) : [2 * i - 2, 2 * i - 1].map(p => pageHTML(P.pages[p], a, src, { pg: p, num: p + 1 })).join('')}</div>
      <div class="pbpvn"><button data-d="-1" ${i ? '' : 'disabled'}>‹ Back</button><span>${i === 0 ? 'Cover' : `Pages ${2 * i - 1}–${2 * i}`} · ${i + 1} of ${n}</span><button data-d="1" ${i < n - 1 ? '' : 'disabled'}>Next ›</button></div></div>`;
    m.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { i += +x.dataset.d; draw(); });
    m.querySelector('.pbpx').onclick = close;
  };
  const key = e => { if (e.key === 'ArrowRight' && i < spreads() - 1) { i++; draw(); } if (e.key === 'ArrowLeft' && i > 0) { i--; draw(); } if (e.key === 'Escape') close(); };
  const close = () => { m.remove(); window.removeEventListener('keydown', key); };
  m.onclick = e => { if (e.target === m) close(); };
  window.addEventListener('keydown', key);
  document.body.appendChild(m); draw();
}

/* ---------- check, then order ---------- */
function check(a, b, goTo) {
  const empty = [], soft = [];
  const photo = k => P.photos.find(x => x.k === k);
  if ((!cover() || cover().type === 'photo') && !P.cs) empty.push({ at: 0, t: 'The cover has no photo' });
  P.pages.forEach((p, i) => {
    const L = PB_LAYOUTS[p.l];
    const e = p.s.filter(s => !s).length;
    if (e) empty.push({ at: Math.floor(i / 2) + 1, t: `Page ${i + 1}: ${e} empty box${e === 1 ? '' : 'es'}` });
    p.s.forEach((s, j) => { if (!s) return; const d = slotDpi(photo(s.k), a, L.s[j], s.z); if (d && d < 100) soft.push({ at: Math.floor(i / 2) + 1, t: `Page ${i + 1}: a photo may print blurry (${d} dpi)` }); });
  });
  if (P.cs) { const d = slotDpi(photo(P.cs.k), a, [0, 0, 100, 100], P.cs.z); if (d && d < 100) soft.push({ at: 0, t: `Cover photo may print blurry (${d} dpi)` }); }
  const pr = albumPrice(a, cover(), P.pages.length, P.qty);
  const help = P.help && P.photos.length;
  const block = !pr.ok || (!help && empty.length) || !P.photos.length;
  const m = document.createElement('div'); m.className = 'cgm';
  const list = (arr, cls) => arr.length ? `<ul class="pbiss ${cls}">${arr.slice(0, 12).map(x => `<li><button data-at="${x.at}">${esc(x.t)} →</button></li>`).join('')}${arr.length > 12 ? `<li>…and ${arr.length - 12} more</li>` : ''}</ul>` : '';
  m.innerHTML = `<div class="cgmb wide" role="dialog" aria-modal="true"><h2>${block ? 'Almost there' : 'Ready to order'}</h2>
    <div class="fosum"><span class="pbcth">${coverHTML(P, a, cover(), src)}</span><p><b>${esc(P.title || a.name)}</b><br>${esc(a.name)}${cover() ? ` · ${esc(cover().name)}` : ''} · ${P.pages.length} pages<br>${pr.ok ? `<b>${fmt(pr.one)}</b> a book` : esc(pr.msg)}</p></div>
    ${!P.photos.length ? '<p class="cgerr">Import your photos first.</p>' : ''}
    ${empty.length ? `<p class="cgnote">${help ? 'You asked us to design it, so we will fill these for you:' : 'Fill these boxes, or pick a layout with fewer boxes:'}</p>${list(empty, 'e')}` : ''}
    ${soft.length ? `<p class="cgnote">These photos are small for their box. Make the box smaller (another layout) or zoom out:</p>${list(soft, 's')}` : ''}
    ${block ? '<button class="cgskip" id="pbcx">Back to my book</button>' : `<form id="pbof" class="cgck">
      <label class="pbqty">Copies <input name="qty" type="number" min="1" max="20" value="${P.qty}"></label><p class="pbsum" id="pbsum"></p>
      <input name="name" placeholder="Full name" autocomplete="name" required value="${esc(localStorage.getItem('jsg-name') || '')}">
      <input name="phone" type="tel" inputmode="tel" placeholder="Phone / WhatsApp" autocomplete="tel" required>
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
  const sum = () => { P.qty = Math.max(1, Math.min(20, +fm.qty.value || 1)); const p2 = albumPrice(a, cover(), P.pages.length, P.qty); m.querySelector('#pbsum').innerHTML = `Total <b>${fmt(p2.total)}</b>`; };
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
      const inBook = new Set([...P.pages.flatMap(p => p.s), P.cs].filter(Boolean).map(s => s.k));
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
        a: 'porder', v, proj: P.id, album: a.id, cover: P.cover, title: P.title, sub: P.sub, qty: P.qty, help: P.help,
        photos: send.map(p => ({ id: P.up[p.k], n: p.name, w: p.w, h: p.h })), cs: slot(P.cs), pages: P.pages.map(p => ({ l: p.l, s: p.s.map(slot), t: p.t || '' })),
        name: who, phone: fm.phone.value.trim(), email: fm.email.value.trim(), delivery: fm.del.value, address: fm.address.value.trim(), notes: fm.notes.value.trim(),
      });
      P.ordered = r.code; save();
      m.querySelector('.cgmb').innerHTML = `<h2>Thank you! 📖</h2><p>Your book <b>${esc(r.code)}</b> is with us: ${esc(a.name)}, ${P.pages.length} pages. Total <b>${fmt(r.total)}</b>. ${P.help ? 'Our designers will tidy it up and send it to you to approve.' : 'We will check it and WhatsApp you before we print.'}</p>
        ${r.payOn && r.id ? payButton('', r.total) : ''}
        ${b.momo ? `<p class="cgnote">${r.payOn ? 'Or pay' : 'To pay now:'} MoMo <b>${esc(b.momo)}</b>${b.momoName ? ` (${esc(b.momoName)})` : ''}, reference <b>${esc(r.code)}</b>.</p>` : ''}
        ${b.whatsapp ? `<a class="cgb" target="_blank" rel="noopener" href="https://wa.me/${esc(String(b.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(`Hello, I just sent photobook ${r.code}.`)}">WhatsApp us</a>` : ''}
        <button class="cgskip" id="pbnew">Start a new book</button> <button class="cgskip" id="okx">Close</button>`;
      m.querySelector('#okx').onclick = close;
      m.querySelector('#pbnew').onclick = async () => { await clearProject(); close(); location.hash = '#photobook'; };
      if (r.payOn && r.id) wirePay(m, api, { for: 'order', id: r.id, v });
    } catch (x) { btn.disabled = false; msg.textContent = ''; err.textContent = x.message; }
  };
}

async function clearProject() {
  for (const p of P.photos) { kv('ph:' + p.k, null).catch(() => {}); const u = urls.get(p.k); if (u) URL.revokeObjectURL(u); }
  urls.clear(); P = blank(); cur = 0; sel = null;
  await kv('proj', null).catch(() => {});
}

/** Big photos are made smaller before sending (4200 px on the long side is plenty for print), to save data. */
async function shrink(p) {
  const blob = await kv('ph:' + p.k).catch(() => null) || await fetch(src(p.k)).then(r => r.blob());
  if (Math.max(p.w, p.h) <= 4200 && blob.size <= 12 * 1024 ** 2) return blob;
  const s = 4200 / Math.max(p.w, p.h), c = document.createElement('canvas');
  c.width = Math.round(p.w * Math.min(1, s)); c.height = Math.round(p.h * Math.min(1, s));
  const bm = await createImageBitmap(blob);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b2 => res(b2 || blob), 'image/jpeg', 0.92));
}
