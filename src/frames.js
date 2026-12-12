// #frames — the frames and canvas shop, laid out and working like pictureframeshub.com (with George's own
// price list): home tiles, a frames grid with "From" prices, the full price list, one page per frame
// (orientation shown with the frame itself, size pills, upload → crop window → framed preview with
// "Adjust picture", an "On a wall" view, a sharpness check), a cart, a checkout with pick-up points and
// delivery areas, Paystack MoMo, an SMS with a tracking code, and a Track your order page.
// Photos go straight to the studio's Google Drive; orders show under Print orders in the app.
import { getConfig } from './store.js';
import { esc, fmt, imgSrc } from './ui.js';
import { FRAME_STYLES, sizeInches, framePrice, printDpi, cropFromBox, boxFromCrop, ORDER_PROGRESS } from './logic.js';
import { framed, printSize, swatch } from './framekit.js';
import { payButton, wirePay } from './pay.js';
import { tell } from './ask.js';

export async function api(body) {
  const c = getConfig();
  if (!c) throw new Error('This page is not connected yet.');
  const r = await fetch(c.url + '/functions/v1/studio-public', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again or WhatsApp us.');
  return j;
}
export const visitor = () => { let v = localStorage.getItem('jsg-v'); if (!v) { v = crypto.randomUUID(); localStorage.setItem('jsg-v', v); } return v; };
const cm = n => Math.round(n * 2.54);
const SOFA = '<svg class="fwsofa" viewBox="0 0 200 70" aria-hidden="true"><path d="M8 30q0-10 10-10h164q10 0 10 10v8H8z" fill="#8d7b6a"/><rect x="2" y="34" width="196" height="26" rx="8" fill="#a08c79"/><rect x="18" y="38" width="80" height="14" rx="5" fill="#b49f8b"/><rect x="102" y="38" width="80" height="14" rx="5" fill="#b49f8b"/><rect x="12" y="60" width="6" height="10" fill="#5b4a3b"/><rect x="182" y="60" width="6" height="10" fill="#5b4a3b"/></svg>';

let data = null;
// what the client is working on, kept while they switch frames
const st = { file: null, url: '', px: 0, py: 0, orient: 'port', size: '', crop: { x: 50, y: 50, z: 1 }, qty: 1, view: 'close', cropped: false };
// the cart lives on this device: [{ key, frame, name, style, colour, size, orient, crop, qty, unit, fid, fname, px, py, thumb }]
const cart = { get: () => { try { return JSON.parse(localStorage.getItem('jsf-cart') || '[]'); } catch { return []; } }, set: v => localStorage.setItem('jsf-cart', JSON.stringify(v)) };
const cartTotal = () => cart.get().reduce((n, i) => n + i.unit * i.qty, 0);

// Pages: #frames (home), #frames/all and #frames/s-<style> (the grid), #frames/prices, #frames/<id> (one frame),
// #frames/cart (checkout), #frames/done (thank you), #frames/track[/<code>].
export async function framesPage(el, id) {
  if (!data) {
    el.innerHTML = '<p class="empty">Loading frames…</p>';
    try { data = await api({ a: 'frames' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  }
  const b = data.biz || {}, F = data.frames || [];
  const [, , sub] = location.hash.replace('#', '').split('/');
  document.title = `Frames & canvas · ${b.name || 'jOsei Media Hub'}`;
  el.classList.add('fpw'); el.parentElement.classList.add('pfbg', 'phbg');
  const wa = b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '';
  const f = id && F.find(x => x.id === id);
  const tab = f || (id || '').startsWith('s-') || id === 'all' ? 'all' : id === 'prices' ? 'prices' : id === 'track' ? 'track' : id ? '' : 'home';
  const page = f ? designer(F, f, b, wa) : id === 'prices' ? prices(F) : id === 'all' || (id || '').startsWith('s-') ? list(F, id)
    : id === 'cart' ? checkout(b) : id === 'done' ? done(b, wa) : id === 'track' ? track(sub) : home(F, b);
  el.innerHTML = `${chrome(b, wa, tab)}<main class="phm" id="phm">${page.html}</main>${footer(b, wa)}`;
  page.wire && page.wire(el.querySelector('#phm'));
  el.querySelector('#phcart').onclick = e => { e.preventDefault(); drawer(); };
  window.scrollTo(0, 0);
}

const phone1 = b => String(b.phones || '').split(/[\/,]/)[0].trim();
function chrome(b, wa, tab) {
  const ph = phone1(b), n = cart.get().length;
  return `<div class="phtop"><span>Welcome to ${esc(b.name || 'jOsei Media Hub')} frames. Print, frame and hang your memories.</span><span>${wa ? `<a href="${wa}" target="_blank" rel="noopener">☏ WhatsApp ${esc(ph)}</a>` : ''}${b.email ? `<a href="mailto:${esc(b.email)}">✉ ${esc(b.email)}</a>` : ''}</span></div>
    <header class="phhd"><a class="phcall" href="${ph ? `tel:${esc(ph.replace(/\s/g, ''))}` : '#frames'}"><span class="phci">✆</span><span><small>Call us now:</small><b>${esc(ph)}</b></span></a>
      <a class="phlogo" href="#frames"><img src="./letterhead.png" alt="${esc(b.name || 'jOsei Media Hub')}"></a>
      <a class="phbk" id="phcart" href="#frames/cart"><span><small>Shopping cart:</small><b id="phct">GHS ${cartTotal().toFixed(2)}</b></span><span class="phbag">🛍${n ? `<i>${n}</i>` : ''}</span></a></header>
    <nav class="phnav"><div><a href="#frames" class="${tab === 'home' ? 'on' : ''}">Home</a><a href="#frames/prices" class="${tab === 'prices' ? 'on' : ''}">Full Price List</a><a href="#frames/all" class="${tab === 'all' ? 'on' : ''}">Frames</a>${Object.keys(FRAME_STYLES).filter(s => s !== 'frame' && (data.frames || []).some(f => f.style === s)).map(s => `<a href="#frames/s-${s}">${esc(FRAME_STYLES[s])}</a>`).join('')}${data.pbooks ? '<a href="#photobook">Photobooks</a>' : ''}<a href="#shirts">T-shirts</a><a href="#book">Book a session</a></div><a class="phtrack${tab === 'track' ? ' on' : ''}" href="#frames/track">🚚 Track your order</a></nav>`;
}
function footer(b, wa) {
  const soc = [['instagram', 'IG'], ['facebook', 'f'], ['tiktok', '♪']].filter(([k]) => /^https:\/\//.test(b[k] || ''));
  return `<footer class="phft"><div class="phw"><div><img src="./letterhead.png" alt="${esc(b.name || '')}"></div>
    <div><h4>Contact us</h4>${b.phones ? `<p>✆ PHONE: ${esc(b.phones)}</p>` : ''}${b.email ? `<p>✉ EMAIL: <a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>` : ''}${b.address ? `<p>⌂ ${esc(b.address)}</p>` : ''}</div>
    <div><h4>Working hours</h4><p>${esc(b.hours || 'Monday – Saturday')}</p>${data.note ? `<p>${esc(data.note)}</p>` : ''}</div>
    <div><h4>Quick links</h4><a href="#frames/all">Picture frames</a><a href="#frames/prices">Full price list</a>${data.pbooks ? '<a href="#photobook">Photobooks</a>' : ''}<a href="#shirts">T-shirts</a><a href="#portfolio">Our portfolio</a><a href="#frames/track">Track your order</a></div></div>
    <div class="phw phfl"><span>MoMo · Card · Cash</span><span>© ${new Date().getFullYear()} ${esc(b.name || 'jOsei Media Hub')}</span><span class="phsoc">${soc.map(([k, t]) => `<a href="${esc(b[k])}" target="_blank" rel="noopener" aria-label="${k}">${t}</a>`).join('')}${wa ? `<a href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp">☏</a>` : ''}</span></div></footer>`;
}
const lo = f => Math.min(...f.sizes.map(s => s.price)), hi = f => Math.max(...f.sizes.map(s => s.price));
const sample = () => (data.sample ? imgSrc(data.sample) : '');
const banner = (k, h, p) => `<section class="phban"><small>${esc(k)}</small><h1>${esc(h)}</h1><p>${esc(p)}</p></section>`;
/** "8x12 A4" → { main: '8x12"', a: 'A4' } for the size pills. */
const sizeTag = l => { const a = (String(l).match(/\bA\d\b/i) || [''])[0].toUpperCase(), m = String(l).match(/\d+(?:\.\d+)?\s*[x×]\s*\d+(?:\.\d+)?/i); return { main: m ? m[0].replace(/\s/g, '') + '"' : String(l).replace(/\bA\d\b/i, '').trim(), a }; };
const toast = m => { const t = document.createElement('p'); t.className = 'phtoast'; t.innerHTML = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); };
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });

/* ---------- home: a big photo tile for each kind of frame ---------- */
function home(F, b) {
  if (!F.length) return { html: `<div class="phw"><p class="empty">Our frame list is on its way. WhatsApp us for prices.</p></div>` };
  const styles = Object.keys(FRAME_STYLES).filter(s => F.some(f => f.style === s));
  const BG = { frame: 'linear-gradient(160deg,#36013d,#1d0021)', mat: 'linear-gradient(160deg,#f6efd9,#e6d6a8)', float: 'linear-gradient(160deg,#c9a227,#8a6a12)', canvas: 'repeating-linear-gradient(90deg,#f4eef6 0 26px,#e6dcea 26px 30px)', mount: 'linear-gradient(160deg,#c9a227,#7a5c10)' };
  const tile = (s, i) => {
    const fs = F.filter(f => f.style === s), f = fs[0], sz = f.sizes[Math.min(1, f.sizes.length - 1)];
    return `<a class="phtile${i === 0 ? ' big' : ''}" href="#frames/s-${s}" style="background:${BG[s]}"><span class="pht"><b>${esc(s === 'frame' ? 'Picture frames' : FRAME_STYLES[s])}</b><small>${fs.length} ${s === 'canvas' ? 'product' : 'frame'}${fs.length === 1 ? '' : 's'} · from ${fmt(Math.min(...fs.map(lo)))}</small></span><span class="phti">${framed(f, printSize(sz.label, i === 0 ? 'port' : 'land'), sample(), undefined, i === 0 ? 230 : 170)}</span></a>`;
  };
  const tiles = styles.map(tile);
  tiles.push(`<a class="phtile" href="#frames/prices" style="background:linear-gradient(160deg,#16041b,#0d0210)"><span class="pht"><b>Full price list</b><small>Every frame and size at one glance</small></span><span class="phti phlist">${F.slice(0, 3).map(f => `<i>${esc(f.name)} <u>${fmt(lo(f))}</u></i>`).join('')}</span></a>`);
  return { html: `<div class="phw"><section class="phtiles n${Math.min(tiles.length, 5)}">${tiles.join('')}</section>
    <section class="phsup"><div><span>24/7</span><p><b>Customer support</b>WhatsApp or call us any time.</p></div><div><span>🔒</span><p><b>Pay your way</b>MoMo, cash or bank transfer.</p></div><div><span>👁</span><p><b>See it before you pay</b>Upload your photo and preview it in the frame.</p></div></section>
    <section class="phbest"><div class="phcol">${F.slice(0, 4).map((f, i) => `<span class="c${i}">${framed(f, { w: 8, h: 10 }, '', undefined, [190, 150, 130, 120][i])}</span>`).join('')}<b class="phblob">${F.length}+<br><small>frames to choose from</small></b></div>
      <div><p class="phk">THE BEST</p><h2>Framing experience</h2><p>Is there a special occasion coming, or are you not sure what to get for a loved one? Or is it time to dress up your home with those beautiful moments caught on camera? You are in the right place.</p>
      <p>It is simple: browse our frames, choose your favourite and upload your picture. You see exactly how it will look before you order.</p>
      <a class="phcta" href="#frames/all"><span>What are you waiting for?<em>Let's give it a try</em></span><u>START FRAMING →</u></a></div></section></div>` };
}

function list(F, id) {
  const s = (id || '').startsWith('s-') ? id.slice(2) : '', L = s ? F.filter(f => f.style === s) : F;
  return { html: `${banner('', s ? (s === 'frame' ? 'Picture frames' : FRAME_STYLES[s]) : 'Picture frames', 'Pick one to start framing!')}
    <div class="phw">${L.length ? `<div class="phgrid">${L.map(f => { const sz = f.sizes[Math.min(1, f.sizes.length - 1)]; return `<a href="#frames/${esc(f.id)}"><span class="phgi">${framed(f, printSize(sz.label, 'port'), sample(), undefined, 130)}</span><b>${esc(f.name)}</b><small>From <u>${lo(f).toFixed(2)} GHS</u></small></a>`; }).join('')}</div>` : '<p class="empty">Nothing here yet.</p>'}</div>` };
}
function prices(F) {
  const groups = Object.keys(FRAME_STYLES).filter(s => F.some(f => f.style === s));
  return { html: `${banner('OUR', 'Price list', 'Explore your options at one glance')}<div class="phw">${groups.map(s => `<section class="phpl"><h2>${esc(s === 'frame' ? 'Frame' : FRAME_STYLES[s])} prices</h2><div>${F.filter(f => f.style === s).map(f => `<a href="#frames/${esc(f.id)}"><h3>${esc(f.name)}</h3><ul>${f.sizes.map(z => { const t = sizeTag(z.label); return `<li>${esc(t.main)}${t.a ? ` <i>${t.a}</i>` : ''} – <b>${z.price.toFixed(2)} GHS</b></li>`; }).join('')}</ul></a>`).join('')}</div></section>`).join('')}
    ${data.note ? `<p class="fnote">🚚 ${esc(data.note)}</p>` : ''}</div>` };
}

/* ---------- one frame: preview on the left, choices on the right, then the description and size guide ---------- */
function designer(F, f, b, wa) {
  if (!f.sizes.some(s => s.label === st.size)) st.size = f.sizes[Math.min(1, f.sizes.length - 1)].label;
  let el;
  const draw = () => {
    const size = printSize(st.size, st.orient), unit = framePrice(f, st.size, 1), price = framePrice(f, st.size, st.qty);
    const dpi = st.url ? printDpi(st.px, st.py, size.w, size.h, st.crop.z) : 0;
    const sharp = !st.url ? '' : dpi >= 150 ? `<p class="fdpi ok">✓ Sharp at this size (${dpi} dpi)</p>` : dpi >= 90 ? `<p class="fdpi mid">This photo is a little small for ${esc(st.size)} (${dpi} dpi). It will look fine from a distance; a smaller size or a bigger crop is sharper.</p>` : `<p class="fdpi bad">This photo is too small for ${esc(st.size)} (${dpi} dpi) and may print blurry. Choose a smaller size, crop less, or send us the original.</p>`;
    const orThumb = o => framed(f, printSize(st.size, o), st.url || sample(), st.url ? st.crop : undefined, o === 'port' ? 44 : 62);
    el.innerHTML = `<div class="phw"><nav class="phcrumb"><a href="#frames">Home</a> / <a href="#frames/all">Frames</a> / <span>${esc(f.name)}</span></nav>
      <div class="phd"><section class="fdstage" aria-label="Preview">
        <div class="seg fdview" role="group" aria-label="View"><button data-view="close" aria-pressed="${st.view === 'close'}">Close up</button><button data-view="wall" aria-pressed="${st.view === 'wall'}">On a wall</button></div>
        <div class="fdbox" id="fdbox"></div>
        ${st.url ? '<button class="phadj" id="fdadj">✂ ADJUST PICTURE</button>' : ''}${sharp}</section>
      <aside class="phside"><h1>${esc(f.name)}</h1><p class="phfrom">From GHS: <b>${lo(f).toFixed(2)}${hi(f) > lo(f) ? ` – ${hi(f).toFixed(2)}` : ''}</b></p>
        <h3>▣ Choose your picture orientation:</h3><div class="phor">${['port', 'land'].map(o => `<button data-or="${o}" aria-pressed="${st.orient === o}" title="${o === 'port' ? 'Portrait' : 'Landscape'}">${orThumb(o)}</button>`).join('')}</div>
        <h3>⬚ Available sizes:</h3><div class="phsz">${f.sizes.map(s => { const t = sizeTag(s.label); return `<button data-sz="${esc(s.label)}" aria-pressed="${s.label === st.size}" title="${fmt(s.price)}">${esc(t.main)}${t.a ? `<i>${t.a}</i>` : ''}</button>`; }).join('')}</div>
        ${st.url ? `<div class="phupd"><span class="phupt" style="background-image:url('${st.url}')"></span><span>${esc(st.file.name)}<small>${st.px} × ${st.py} px</small></span><button id="fdrm" aria-label="Remove picture">×</button></div>` : '<label class="phup">🖼 Upload your picture<input type="file" id="fdf" accept="image/jpeg,image/png,image/webp,image/*" hidden></label><small class="fdfn">JPG or PNG. Nothing is sent until you add it to your cart.</small>'}
        <p class="phprice">GHS ${unit.toLocaleString('en-GH')}</p>
        <div class="phbuy"><input type="number" id="fdq" min="1" max="20" value="${st.qty}" inputmode="numeric" aria-label="Quantity"><button class="phadd" id="fdgo"${st.url ? '' : ' disabled'}>🛒 ${st.url ? `Add to cart · ${fmt(price)}` : 'Add to cart'}</button></div>
        <p class="phmsg" id="fdmsg"></p>
        <h3>Other frames:</h3><div class="fdfr">${F.map(x => `<a href="#frames/${esc(x.id)}" aria-current="${x === f}" title="${esc(x.name)}">${swatch(x.colour)}<span>${esc(x.name)}</span></a>`).join('')}</div></aside></div>
      <section class="phdesc"><h2><span>Description</span></h2><div><div><h3>About this frame</h3><p>${esc(f.name)}${f.desc ? `<br>${esc(f.desc)}` : ''}</p><p>${esc(FRAME_STYLES[f.style])}${f.colour ? `, ${esc(f.colour)}` : ''}.</p>
        ${data.note ? `<h3>Delivery</h3><p>🚚 ${esc(data.note)}</p>` : ''}${wa ? `<h3>Questions?</h3><p><a href="${wa}?text=${encodeURIComponent(`Hello, I have a question about the ${f.name} frame.`)}" target="_blank" rel="noopener">WhatsApp us</a> and we will help you choose.</p>` : ''}</div>
        <div><h3>Sizes & units guide</h3><dl class="phguide">${f.sizes.map(s => { const t = sizeTag(s.label), i = sizeInches(s.label) || { w: 0, h: 0 }; return `<dt>${esc(t.main)}</dt><dd>${t.a ? `<b>${t.a}</b>` : ''}Inches: ${i.w} x ${i.h}<br>Centimetres: ${(i.w * 2.54).toFixed(2)} x ${(i.h * 2.54).toFixed(2)}<br>Millimetres: ${(i.w * 25.4).toFixed(1)} x ${(i.h * 25.4).toFixed(1)}</dd>`; }).join('')}</dl></div></div></section></div>`;
    paintStage();
    el.querySelectorAll('[data-view]').forEach(x => x.onclick = () => { st.view = x.dataset.view; draw(); });
    el.querySelectorAll('[data-or]').forEach(x => x.onclick = () => { if (st.orient === x.dataset.or) return; st.orient = x.dataset.or; st.crop = { x: 50, y: 50, z: 1 }; draw(); if (st.url) cropWindow(f, draw); });
    el.querySelectorAll('[data-sz]').forEach(x => x.onclick = () => { st.size = x.dataset.sz; draw(); });
    const q = el.querySelector('#fdq'); q.onchange = () => { st.qty = Math.max(1, Math.min(20, Math.round(+q.value || 1))); draw(); };
    const fi = el.querySelector('#fdf'); if (fi) fi.onchange = e => { const file = e.target.files[0]; if (file) usePhoto(file, () => { draw(); cropWindow(f, draw); }); };
    const rm = el.querySelector('#fdrm'); if (rm) rm.onclick = () => { URL.revokeObjectURL(st.url); Object.assign(st, { file: null, url: '', px: 0, py: 0, crop: { x: 50, y: 50, z: 1 } }); draw(); };
    const adj = el.querySelector('#fdadj'); if (adj) adj.onclick = () => cropWindow(f, draw);
    el.querySelector('#fdgo').onclick = () => addToCart(f, el.querySelector('#fdgo'), el.querySelector('#fdmsg'), draw);
  };
  const paintStage = () => {
    const box = el.querySelector('#fdbox'); if (!box) return;
    const size = printSize(st.size, st.orient), W = box.clientWidth || 360;
    if (st.view === 'wall') {
      // a 3 m wide wall; the sofa is 2 m, so the frame shows at its real size next to it
      const scale = W / 300, extra = f.style === 'mat' ? 4.4 : f.style === 'float' ? 1.8 : f.style === 'canvas' || f.style === 'mount' ? 0 : 1.2;
      box.innerHTML = `<div class="fwall"><div class="fwpic">${framed(f, size, st.url, st.crop, Math.max(24, (size.w + extra) * 2.54 * scale))}</div>${SOFA.replace('class="fwsofa"', `class="fwsofa" style="width:${Math.round(200 * scale)}px"`)}<small class="fwlab">${esc(st.size)} · ${cm(size.w)} × ${cm(size.h)} cm print, shown next to a 2 m sofa</small></div>`;
      return;
    }
    const maxH = Math.min(window.innerHeight * 0.62, 560), wFit = Math.min(W - 24, maxH * (size.w / size.h));
    box.innerHTML = `<div class="fdclose">${framed(f, size, st.url, st.crop, wFit, st.url ? '' : '<label class="fkup">📷 Tap to upload your picture<input type="file" accept="image/jpeg,image/png,image/webp,image/*" hidden></label>')}</div>`;
    const up = box.querySelector('.fkup input'); if (up) up.onchange = e => { const file = e.target.files[0]; if (file) usePhoto(file, () => { draw(); cropWindow(f, draw); }); };
    const p = box.querySelector('.fkp');
    if (p && st.url) { p.style.cursor = 'pointer'; p.onclick = () => cropWindow(f, draw); }
  };
  window.onresize = () => { if (document.getElementById('fdbox')) paintStage(); };
  return { html: '', wire: m => { el = m; draw(); } };
}

/* ---------- crop window: a box the shape of the print, dragged and resized over the photo ---------- */
function cropWindow(f, then) {
  const size = printSize(st.size, st.orient), wa = size.w / size.h, ia = st.px / st.py;
  let bx = boxFromCrop(st.crop, ia, wa);
  const m = document.createElement('div'); m.className = 'cgm phcm';
  m.innerHTML = `<div class="cgmb phcrop" role="dialog" aria-modal="true" aria-label="Crop picture"><span class="phcri">⤢</span><h2>CROP PICTURE</h2><p>Crop your picture to fit the ${esc(st.size)} ${st.orient === 'land' ? 'landscape' : 'portrait'} frame. Drag the box; pull its corner to make it bigger or smaller.</p>
    <div class="phcw"><img src="${st.url}" alt="" draggable="false"><div class="phcb" tabindex="0"><i></i></div></div>
    <div class="phcbt"><button class="cgskip" id="crx">Cancel</button><button class="cgb" id="cro">Crop & preview</button></div></div>`;
  document.body.appendChild(m);
  const wrap = m.querySelector('.phcw'), cb = m.querySelector('.phcb'), img = m.querySelector('img');
  const place = () => { const W = img.clientWidth, H = img.clientHeight; bx.h = bx.w * ia / wa; if (bx.h > 1) { bx.h = 1; bx.w = wa / ia; } bx.x = Math.max(0, Math.min(1 - bx.w, bx.x)); bx.y = Math.max(0, Math.min(1 - bx.h, bx.y)); Object.assign(cb.style, { left: bx.x * W + 'px', top: bx.y * H + 'px', width: bx.w * W + 'px', height: bx.h * H + 'px' }); };
  const ready = () => { const maxW = Math.min(window.innerWidth * 0.86, 640), maxH = window.innerHeight * 0.56; const s = Math.min(maxW / st.px, maxH / st.py); img.style.width = Math.round(st.px * s) + 'px'; img.style.height = Math.round(st.py * s) + 'px'; place(); };
  if (img.complete) ready(); else img.onload = ready;
  let drag = null;
  cb.onpointerdown = e => { e.preventDefault(); cb.setPointerCapture(e.pointerId); drag = { sx: e.clientX, sy: e.clientY, b: { ...bx }, resize: e.target.tagName === 'I' }; };
  cb.onpointermove = e => {
    if (!drag) return;
    const W = img.clientWidth, H = img.clientHeight, dx = (e.clientX - drag.sx) / W, dy = (e.clientY - drag.sy) / H;
    if (drag.resize) bx.w = Math.max(0.08, Math.min(1, drag.b.w + Math.max(dx, dy * wa / ia)));
    else { bx.x = drag.b.x + dx; bx.y = drag.b.y + dy; }
    place();
  };
  cb.onpointerup = cb.onpointercancel = () => { drag = null; };
  cb.onkeydown = e => { const k = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key]; if (k) { e.preventDefault(); bx.x += k[0]; bx.y += k[1]; place(); } };
  const close = () => m.remove();
  m.querySelector('#crx').onclick = close;
  m.querySelector('#cro').onclick = () => { const c = cropFromBox(bx, ia, wa); st.crop = { x: c.x, y: c.y, z: c.z }; close(); then(); };
}

/* ---------- cart ---------- */
async function addToCart(f, btn, msg, redraw) {
  if (!st.file) return;
  btn.disabled = true; msg.textContent = '';
  try {
    btn.textContent = 'Processing…';
    const { url } = await api({ a: 'fup', name2: st.file.name, size: st.file.size, type: st.file.type || 'image/jpeg' });
    const fid = await new Promise((res, rej) => {
      const x = new XMLHttpRequest(); x.open('PUT', url);
      x.upload.onprogress = ev => { if (ev.lengthComputable) btn.textContent = `Uploading ${Math.round(ev.loaded / ev.total * 100)}%`; };
      x.onload = () => (x.status < 300 ? res((JSON.parse(x.responseText || '{}')).id || '') : rej(new Error('Google said ' + x.status)));
      x.onerror = () => rej(new Error('The internet dropped. Please try again.'));
      x.send(st.file);
    });
    const items = cart.get();
    items.push({ key: Date.now().toString(36), frame: f.id, name: f.name, style: f.style, colour: f.colour, size: st.size, orient: st.orient, crop: st.crop, qty: st.qty, unit: framePrice(f, st.size, 1), fid, fname: st.file.name, px: st.px, py: st.py, thumb: await thumbOf(st.url) });
    cart.set(items);
    URL.revokeObjectURL(st.url); Object.assign(st, { file: null, url: '', px: 0, py: 0, crop: { x: 50, y: 50, z: 1 }, qty: 1 });
    redraw(); refreshBadge(); drawer(true);
  } catch (e) { btn.disabled = false; btn.textContent = '🛒 Add to cart'; msg.textContent = e.message; }
}
/** A small copy of the photo for the cart (kept on this device). */
function thumbOf(url) {
  return new Promise(res => { const im = new Image(); im.onload = () => { const s = 260 / Math.max(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.7)); }; im.onerror = () => res(''); im.src = url; });
}
function refreshBadge() {
  const t = document.getElementById('phct'); if (t) t.textContent = `GHS ${cartTotal().toFixed(2)}`;
  const bag = document.querySelector('.phbag'); if (bag) { const n = cart.get().length; bag.innerHTML = `🛍${n ? `<i>${n}</i>` : ''}`; }
}
const miniFrame = (i, w) => framed({ style: i.style, colour: i.colour }, printSize(i.size, i.orient), i.thumb, i.crop, w);
function drawer(added) {
  document.querySelector('.phdr')?.remove();
  const d = document.createElement('div'); d.className = 'phdr';
  const draw = () => {
    const items = cart.get();
    d.innerHTML = `<aside class="phdrb" role="dialog" aria-label="Shopping cart"><header><b>Shopping cart</b><button class="phdx" aria-label="Close">×</button></header>
      ${added ? '<p class="phok">✓ Frame added to cart successfully</p>' : ''}
      ${items.length ? `<div class="phdl">${items.map(i => `<div class="phdi"><span>${miniFrame(i, 56)}</span><p><b>${esc(i.name)}</b><small>Size: ${esc(i.size)} · ${i.orient === 'land' ? 'Landscape' : 'Portrait'}<br>Quantity: ${i.qty}</small><em>GHS ${(i.unit * i.qty).toFixed(2)}</em></p><button data-rm="${esc(i.key)}" aria-label="Remove">×</button></div>`).join('')}</div>
        <p class="phdst"><span>Subtotal:</span><b>GHS ${cartTotal().toFixed(2)}</b></p><a class="phgo" href="#frames/cart">GO TO CHECKOUT</a><button class="phcont">Continue shopping</button>`
        : '<p class="empty">Your cart is empty.</p><a class="phgo" href="#frames/all">SEE OUR FRAMES</a>'}</aside>`;
    d.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { cart.set(cart.get().filter(i => i.key !== x.dataset.rm)); added = false; draw(); refreshBadge(); });
    d.querySelector('.phdx').onclick = close; const c = d.querySelector('.phcont'); if (c) c.onclick = close;
    d.querySelectorAll('.phgo').forEach(a => a.addEventListener('click', close));
  };
  const close = () => d.remove();
  d.onclick = e => { if (e.target === d) close(); };
  document.body.appendChild(d); draw();
}

/* ---------- checkout: cart totals, pick-up or delivery, personal info, place order ---------- */
function checkout(b) {
  const L = data.locs || [], items = cart.get();
  if (!items.length) return { html: `${banner('', 'Your cart', 'Nothing here yet')}<div class="phw"><p class="empty">Your cart is empty. <a href="#frames/all">Choose a frame</a> to start framing.</p></div>` };
  const opt = k => L.filter(l => l.kind === k).map(l => `<option value="${esc(l.id)}">${esc(l.name)}${l.fee ? ` (+GHS ${l.fee.toFixed(2)})` : ''}</option>`).join('');
  const html = `<div class="phw"><nav class="phsteps"><b>CART</b> › <span>CHECKOUT</span> › <span>ORDER COMPLETE</span></nav>
    <div class="phco"><section><h2>Your frames</h2><div class="phcl">${items.map(i => `<div class="phdi"><span>${miniFrame(i, 70)}</span><p><b>${esc(i.name)}</b><small>Size: ${esc(i.size)} · ${i.orient === 'land' ? 'Landscape' : 'Portrait'} · ${esc(i.fname)}</small></p><label>Qty <input type="number" min="1" max="20" value="${i.qty}" data-q="${esc(i.key)}"></label><em>GHS ${(i.unit * i.qty).toFixed(2)}</em><button data-rm="${esc(i.key)}" aria-label="Remove">×</button></div>`).join('')}</div>
      <a href="#frames/all" class="phmore">+ Add another frame</a></section>
    <form class="phtot" id="phof"><h2>🛍 Cart totals</h2><p class="phrow"><span>Subtotal</span><b id="cosub"></b></p>
      ${L.length ? `<label class="phlab">🚚 Deliver to / pick up at?<select name="loc" required><option value="">Choose…</option>${opt('pickup') ? `<optgroup label="PICK-UP LOCATIONS">${opt('pickup')}</optgroup>` : ''}${opt('delivery') ? `<optgroup label="DELIVERY LOCATIONS">${opt('delivery')}</optgroup>` : ''}</select></label><p class="phrow"><span>Delivery</span><b id="cofee">GHS 0.00</b></p>` : '<p class="phrow"><span>Pick up</span><b>At the studio</b></p>'}
      <h3>👤 Personal info</h3><input name="name" placeholder="Full name *" autocomplete="name" required value="${esc(localStorage.getItem('jsg-name') || '')}">
      <input name="phone" type="tel" inputmode="tel" placeholder="Phone number *" autocomplete="tel" required><small class="phsm">Order tracking SMS will be sent here</small>
      <input name="address" placeholder="Address / landmark" autocomplete="street-address"><input name="email" type="email" placeholder="Your email" autocomplete="email">
      <textarea name="notes" rows="3" placeholder="Other relevant information"></textarea>
      <p class="phrow tot"><span>🏷 Total</span><b id="cotot"></b></p><p class="cgerr" id="coe"></p><button class="phplace" id="cob">PLACE ORDER</button></form></div></div>`;
  return {
    html, wire: el => {
      const fm = el.querySelector('#phof');
      const sum = () => { const l = L.find(x => x.id === (fm.loc && fm.loc.value)), fee = l ? l.fee : 0; el.querySelector('#cosub').textContent = `GHS ${cartTotal().toFixed(2)}`; const fe = el.querySelector('#cofee'); if (fe) fe.textContent = `GHS ${fee.toFixed(2)}`; el.querySelector('#cotot').textContent = `GHS ${(cartTotal() + fee).toFixed(2)}`; };
      sum(); if (fm.loc) fm.loc.onchange = sum;
      el.querySelectorAll('[data-q]').forEach(x => x.onchange = () => { cart.set(cart.get().map(i => (i.key === x.dataset.q ? { ...i, qty: Math.max(1, Math.min(20, Math.round(+x.value || 1))) } : i))); framesPage(document.getElementById('pub'), 'cart'); });
      el.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { cart.set(cart.get().filter(i => i.key !== x.dataset.rm)); framesPage(document.getElementById('pub'), 'cart'); });
      fm.onsubmit = async e => {
        e.preventDefault();
        const btn = el.querySelector('#cob'), err = el.querySelector('#coe'); btn.disabled = true; btn.textContent = 'Placing your order…'; err.textContent = '';
        const who = fm.name.value.trim(); localStorage.setItem('jsg-name', who);
        try {
          const v = visitor();
          const r = await api({ a: 'forder', v, items: cart.get().map(i => ({ frame: i.frame, size: i.size, orient: i.orient, crop: i.crop, qty: i.qty, fid: i.fid, fname: i.fname, px: i.px, py: i.py })), loc: fm.loc ? fm.loc.value : '', name: who, phone: fm.phone.value.trim(), email: fm.email.value.trim(), address: fm.address.value.trim(), notes: fm.notes.value.trim(), link: location.origin + location.pathname });
          sessionStorage.setItem('jsf-done', JSON.stringify({ ...r, v }));
          cart.set([]); location.hash = '#frames/done';
        } catch (x) { btn.disabled = false; btn.textContent = 'PLACE ORDER'; err.textContent = x.message; }
      };
    },
  };
}

/* ---------- thank you ---------- */
function done(b, wa) {
  let r = null; try { r = JSON.parse(sessionStorage.getItem('jsf-done') || 'null'); } catch { /* none */ }
  if (!r) return { html: `<div class="phw"><p class="empty">No new order here. <a href="#frames/track">Track an order</a></p></div>` };
  return {
    html: `<div class="phw"><nav class="phsteps"><span>CART</span> › <span>CHECKOUT</span> › <b>ORDER COMPLETE</b></nav>
      <section class="phty"><span class="phtyi">✓</span><div><h2>THANK YOU!</h2><p class="phsm">Your order has been received.</p>
        ${r.ready ? `<p>Your frames should be ready anytime between <b>${esc(day(r.ready.from))}</b> and <b>${esc(day(r.ready.to))}</b>. ${r.delivery ? 'Our delivery team will call you before they come.' : 'We will call you when they are ready to pick up.'}</p>` : ''}
        <p>▣ ORDER CODE: <b class="phcode">${esc(r.track)}</b><br>Total: <b>GHS ${(+r.total).toFixed(2)}</b>. We sent the code to your phone. Track the progress of your order with the button below.</p>
        ${r.payOn && r.id ? payButton('', r.total) : ''}
        ${b.momo ? `<p class="phsm">${r.payOn ? 'Or pay' : 'To pay now:'} MoMo <b>${esc(b.momo)}</b>${b.momoName ? ` (${esc(b.momoName)})` : ''}, reference <b>${esc(r.track)}</b>.</p>` : ''}
        <a class="phplace" href="#frames/track/${esc(r.track)}">TRACK YOUR ORDER</a>${wa ? ` <a class="phmore" href="${wa}?text=${encodeURIComponent(`Hello, I just placed frame order ${r.track}.`)}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}</div></section></div>`,
    wire: el => { if (r.payOn && r.id) wirePay(el, api, { for: 'order', id: r.id, v: r.v }); },
  };
}

/* ---------- track your order ---------- */
function track(code) {
  return {
    html: `<div class="phw"><section class="phtr"><h1>🚚 TRACK YOUR ORDER</h1><form id="trf"><label>👤 ORDER CODE<input name="code" required placeholder="e.g. EBS8ZS2W" value="${esc(code || '')}" autocapitalize="characters"></label><button class="phplace">TRACK ORDER</button></form><div id="trr"></div></section></div>`,
    wire: el => {
      const fm = el.querySelector('#trf'), out = el.querySelector('#trr');
      const go = async () => {
        out.innerHTML = '<p class="phsm">Checking…</p>';
        try {
          const r = await api({ a: 'ftrack', code: fm.code.value.trim() });
          const pc = ORDER_PROGRESS[r.status] ?? 20;
          out.innerHTML = `<div class="phstat${r.status === 'Cancelled' ? ' x' : ''}"><span>${r.status === 'Delivered' ? '✓' : r.status === 'Ready' ? '📦' : '🛠'}</span><b>STATUS: ${esc(String(r.status).toUpperCase())}</b><i><u style="width:${pc}%"></u></i><small>${pc}%</small></div>
            <p class="phsm">${r.first ? `Hello ${esc(r.first)}. ` : ''}Order placed ${esc(day(r.date))}${r.ready && r.status !== 'Delivered' ? `, ready between ${esc(day(r.ready.from))} and ${esc(day(r.ready.to))}` : ''}${r.loc ? `. ${r.delivery ? 'Delivery to' : 'Pick up at'} ${esc(r.loc)}` : ''}.</p>
            <ul class="phtl">${(r.items || []).map(i => `<li>${esc(i.name)} · ${esc(i.size)} · ${i.qty}×</li>`).join('')}</ul>
            ${r.owe > 0 ? `<p class="phsm"><b>Still to pay: GH₵ ${esc(String(r.owe))}</b></p>${r.payOn ? payButton('', r.owe) : ''}` : ''}`;
          if (r.payOn && r.owe > 0) wirePay(out, api, { for: 'order', id: r.id, t: r.code });
        } catch (e) { out.innerHTML = `<p class="cgerr">${esc(e.message)}</p>`; }
      };
      fm.onsubmit = e => { e.preventDefault(); go(); };
      if (code) go();
    },
  };
}

function usePhoto(file, then) {
  if (/heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) { tell('iPhone HEIC photos cannot be shown here. Please choose “Most Compatible” in Settings → Camera → Formats, or send a JPG.'); return; }
  if (st.url) URL.revokeObjectURL(st.url);
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { st.file = file; st.url = url; st.px = im.naturalWidth; st.py = im.naturalHeight; st.orient = im.naturalWidth > im.naturalHeight ? 'land' : 'port'; st.crop = { x: 50, y: 50, z: 1 }; then(); };
  im.onerror = () => { URL.revokeObjectURL(url); tell('That file could not be opened as a photo. Please choose a JPG or PNG.'); };
  im.src = url;
}
