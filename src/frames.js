// #frames — the frames and canvas shop (like pictureframeshub.com, with George's own price list):
// browse frame styles with "from" prices, upload a photo and see it in the frame (drag to place it,
// zoom, portrait or landscape, every size with its price), see it on a wall next to a sofa for scale,
// get a warning when the photo is too small for the size, then order. The photo goes straight
// to the studio's Google Drive and the order shows under Print orders in the app.
import { getConfig } from './store.js';
import { esc, fmt, imgSrc } from './ui.js';
import { FRAME_STYLES, sizeInches, framePrice, printDpi } from './logic.js';
import { framed, printSize, swatch } from './framekit.js';
import { payButton, wirePay } from './pay.js';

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
const st = { file: null, url: '', px: 0, py: 0, orient: 'port', size: '', crop: { x: 50, y: 50, z: 1 }, qty: 1, view: 'close' };

export async function framesPage(el, id) {
  if (!data) {
    el.innerHTML = '<p class="empty">Loading frames…</p>';
    try { data = await api({ a: 'frames' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  }
  const b = data.biz || {}, F = data.frames || [];
  document.title = `Frames & canvas · ${b.name || 'jOsei Media Hub'}`;
  el.classList.add('fpw'); el.parentElement.classList.add('pfbg');
  if (!document.getElementById('pffont')) { const l = document.createElement('link'); l.id = 'pffont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600&display=swap'; document.head.appendChild(l); }
  const wa = b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '';
  const top = `<header class="fhd"><a href="#portfolio"><img src="./letterhead.png" alt="${esc(b.name || 'jOsei Media Hub')}"></a><nav><a href="#portfolio">Portfolio</a><a href="#frames">Frames</a>${wa ? `<a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<a class="fpill" href="#book">Book a session</a></nav></header>`;
  const f = id && F.find(x => x.id === id);
  if (!f) return shop(el, F, b, top);
  return designer(el, F, f, b, top, wa);
}

function shop(el, F, b, top) {
  const sample = data.sample ? imgSrc(data.sample) : '';
  el.innerHTML = `${top}<section class="fhero"><p class="pfk">PRINTS · FRAMES · CANVAS</p><h1>Frame your memories</h1>
      <p>Choose a frame, upload your photo and see exactly how it will look before you order.</p>
      <ol class="fsteps"><li><b>1</b>Pick a frame</li><li><b>2</b>Upload your photo</li><li><b>3</b>Choose the size and order</li></ol></section>
    ${F.length ? `<div class="fgrid">${F.map(f => { const lo = Math.min(...f.sizes.map(s => s.price)), sz = f.sizes[Math.min(1, f.sizes.length - 1)];
      return `<a class="fcard" href="#frames/${esc(f.id)}"><span class="fcwall">${framed(f, printSize(sz.label, 'port'), sample, undefined, 150)}</span><span class="fcm"><small>${esc(FRAME_STYLES[f.style])} ${swatch(f.colour)}</small><b>${esc(f.name)}</b>${f.desc ? `<em>${esc(f.desc)}</em>` : ''}<span>From <strong>${fmt(lo)}</strong> · ${f.sizes.length} size${f.sizes.length === 1 ? '' : 's'}</span><u>Try it with my photo →</u></span></a>`; }).join('')}</div>`
      : '<p class="empty">Our frame list is on its way. WhatsApp us for prices.</p>'}
    ${F.length ? priceTable(F) : ''}
    ${data.note ? `<p class="fnote">🚚 ${esc(data.note)}</p>` : ''}
    <p class="pfoot">${esc([b.address, b.phones].filter(Boolean).join(' · '))}</p>`;
  window.scrollTo(0, 0);
}
/** Every frame's sizes and prices in one table (like a printed rate card). */
function priceTable(F) {
  const labels = [...new Set(F.flatMap(f => f.sizes.map(s => s.label)))].sort((a, c) => { const x = sizeInches(a), y = sizeInches(c); return x.w * x.h - y.w * y.h; });
  return `<section class="fprices"><h2>Price list</h2><div class="pftable"><table><thead><tr><th>Size</th>${F.map(f => `<th>${esc(f.name)}</th>`).join('')}</tr></thead><tbody>${labels.map(l => { const s = sizeInches(l); return `<tr><td><b>${esc(l)}</b><small>${cm(s.w)} × ${cm(s.h)} cm</small></td>${F.map(f => { const p = f.sizes.find(x => x.label === l); return `<td>${p ? fmt(p.price) : '—'}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div></section>`;
}

function designer(el, F, f, b, top, wa) {
  if (!f.sizes.some(s => s.label === st.size)) st.size = f.sizes[Math.min(1, f.sizes.length - 1)].label;
  const draw = () => {
    const size = printSize(st.size, st.orient), price = framePrice(f, st.size, st.qty);
    const dpi = st.url ? printDpi(st.px, st.py, size.w, size.h, st.crop.z) : 0;
    const sharp = !st.url ? '' : dpi >= 150 ? `<p class="fdpi ok">✓ Sharp at this size (${dpi} dpi)</p>` : dpi >= 90 ? `<p class="fdpi mid">This photo is a little small for ${esc(st.size)} (${dpi} dpi). It will look fine from a distance; a smaller size or less zoom is sharper.</p>` : `<p class="fdpi bad">This photo is too small for ${esc(st.size)} (${dpi} dpi) and may print blurry. Choose a smaller size, zoom out, or send us the original.</p>`;
    el.innerHTML = `${top}<nav class="fcrumb"><a href="#frames">← All frames</a></nav>
      <div class="fdz"><section class="fdstage" aria-label="Preview">
        <div class="seg fdview" role="group" aria-label="View"><button data-view="close" aria-pressed="${st.view === 'close'}">Close up</button><button data-view="wall" aria-pressed="${st.view === 'wall'}">On a wall</button></div>
        <div class="fdbox" id="fdbox"></div>
        ${st.url && st.view === 'close' ? '<p class="fdhint">Drag the photo to move it inside the frame.</p>' : ''}${sharp}</section>
      <aside class="fdside"><p class="pfk">${esc(FRAME_STYLES[f.style])}</p><h1>${esc(f.name)}</h1>${f.desc ? `<p class="fdesc">${esc(f.desc)}</p>` : ''}
        <h3>1. Your photo</h3><label class="btn ${st.url ? '' : 'pri'} fdup">${st.url ? 'Change photo' : '📷 Upload your picture'}<input type="file" id="fdf" accept="image/jpeg,image/png,image/webp,image/*" hidden></label>${st.file ? `<small class="fdfn">${esc(st.file.name)} · ${st.px}×${st.py}px</small>` : '<small class="fdfn">JPG or PNG. It stays on your phone until you order.</small>'}
        ${st.url ? `<label class="fdzoom">Zoom <input type="range" id="fdz" min="1" max="3" step="0.05" value="${st.crop.z}"></label>` : ''}
        <h3>2. Frame</h3><div class="fdfr">${F.map(x => `<a href="#frames/${esc(x.id)}" aria-current="${x === f}" title="${esc(x.name)}">${swatch(x.colour)}<span>${esc(x.name)}</span></a>`).join('')}</div>
        <h3>3. Orientation</h3><div class="seg" role="group" aria-label="Orientation"><button data-or="port" aria-pressed="${st.orient === 'port'}">▯ Portrait</button><button data-or="land" aria-pressed="${st.orient === 'land'}">▭ Landscape</button></div>
        <h3>4. Size</h3><div class="fdsz">${f.sizes.map(s => { const i = printSize(s.label, st.orient); return `<button data-sz="${esc(s.label)}" aria-pressed="${s.label === st.size}"><b>${esc(s.label)}</b><small>${cm(i.w)}×${cm(i.h)} cm</small><em>${fmt(s.price)}</em></button>`; }).join('')}</div>
        <div class="fdqty"><label>Quantity <input type="number" id="fdq" min="1" max="20" value="${st.qty}" inputmode="numeric"></label><p class="fdtot">Total <b>${fmt(price)}</b></p></div>
        <button class="btn pri fdgo" id="fdgo"${st.url ? '' : ' disabled'}>${st.url ? 'Order this frame' : 'Upload a photo to order'}</button>
        ${data.note ? `<p class="fnote">🚚 ${esc(data.note)}</p>` : ''}${wa ? `<p class="fnote">Questions? <a href="${wa}?text=${encodeURIComponent(`Hello, I have a question about the ${f.name} frame.`)}" target="_blank" rel="noopener">WhatsApp us</a></p>` : ''}</aside></div>`;
    paintStage();
    el.querySelectorAll('[data-view]').forEach(x => x.onclick = () => { st.view = x.dataset.view; draw(); });
    el.querySelectorAll('[data-or]').forEach(x => x.onclick = () => { st.orient = x.dataset.or; st.crop = { ...st.crop, x: 50, y: 50 }; draw(); });
    el.querySelectorAll('[data-sz]').forEach(x => x.onclick = () => { st.size = x.dataset.sz; draw(); });
    const q = el.querySelector('#fdq'); q.onchange = () => { st.qty = Math.max(1, Math.min(20, Math.round(+q.value || 1))); draw(); };
    const z = el.querySelector('#fdz'); if (z) { z.oninput = () => { st.crop.z = +z.value; paintStage(); }; z.onchange = draw; }
    el.querySelector('#fdf').onchange = e => { const file = e.target.files[0]; if (file) usePhoto(file, draw); };
    el.querySelector('#fdgo').onclick = () => orderSheet(f, b);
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
    const up = box.querySelector('.fkup input'); if (up) up.onchange = e => { const file = e.target.files[0]; if (file) usePhoto(file, draw); };
    const p = box.querySelector('.fkp'), img = p && p.querySelector('img');
    if (!img) return;
    // drag to move the photo inside the window (the focus point moves the other way)
    let sx = 0, sy = 0, cx = 0, cy = 0, on = false;
    p.style.cursor = 'grab'; p.style.touchAction = 'none';
    p.onpointerdown = e => { on = true; sx = e.clientX; sy = e.clientY; cx = st.crop.x; cy = st.crop.y; p.setPointerCapture(e.pointerId); p.style.cursor = 'grabbing'; };
    p.onpointermove = e => { if (!on) return; const r = p.getBoundingClientRect(); st.crop.x = Math.max(0, Math.min(100, cx - (e.clientX - sx) / r.width * 100 / st.crop.z * 1.6)); st.crop.y = Math.max(0, Math.min(100, cy - (e.clientY - sy) / r.height * 100 / st.crop.z * 1.6)); img.style.objectPosition = img.style.transformOrigin = `${st.crop.x}% ${st.crop.y}%`; };
    p.onpointerup = p.onpointercancel = () => { on = false; p.style.cursor = 'grab'; };
  };
  window.onresize = () => { if (document.getElementById('fdbox')) paintStage(); };
  draw();
  window.scrollTo(0, 0);
}

function usePhoto(file, then) {
  if (/heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) { alert('iPhone HEIC photos cannot be shown here. Please choose “Most Compatible” in Settings → Camera → Formats, or send a JPG.'); return; }
  if (st.url) URL.revokeObjectURL(st.url);
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { st.file = file; st.url = url; st.px = im.naturalWidth; st.py = im.naturalHeight; st.orient = im.naturalWidth > im.naturalHeight ? 'land' : 'port'; st.crop = { x: 50, y: 50, z: 1 }; then(); };
  im.onerror = () => { URL.revokeObjectURL(url); alert('That file could not be opened as a photo. Please choose a JPG or PNG.'); };
  im.src = url;
}

function orderSheet(f, b) {
  if (!st.file) return;
  const size = printSize(st.size, st.orient), total = framePrice(f, st.size, st.qty);
  const m = document.createElement('div'); m.className = 'cgm';
  m.innerHTML = `<div class="cgmb wide" role="dialog" aria-modal="true"><h2>Order your frame</h2>
    <div class="fosum">${framed(f, size, st.url, st.crop, 110)}<p><b>${esc(f.name)}</b><br>${esc(st.size)} · ${st.orient === 'land' ? 'Landscape' : 'Portrait'} · ${st.qty}×<br>Total <b>${fmt(total)}</b></p></div>
    <form id="fof" class="cgck"><input name="name" placeholder="Full name" autocomplete="name" required value="${esc(localStorage.getItem('jsg-name') || '')}">
      <input name="phone" type="tel" inputmode="tel" placeholder="Phone / WhatsApp" autocomplete="tel" required>
      <input name="email" type="email" placeholder="Email (optional)" autocomplete="email">
      <div class="cgseg"><label><input type="radio" name="del" value="pickup" checked> Pick up at the studio</label><label><input type="radio" name="del" value="delivery"> Deliver to me</label></div>
      <textarea name="address" rows="2" placeholder="Delivery address / landmark" hidden></textarea>
      <textarea name="notes" rows="2" placeholder="Anything else (a date you need it by, words to print…)"></textarea>
      <div class="cgprog" hidden><i id="fop"></i></div><p class="cgnote" id="fom"></p>
      <button class="cgb" id="fob">Send order and photo</button> <button type="button" class="cgskip" id="fox">Cancel</button><p class="cgerr" id="foe"></p></form></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.onclick = e => { if (e.target === m) close(); };
  m.querySelector('#fox').onclick = close;
  const fm = m.querySelector('#fof');
  fm.querySelectorAll('[name=del]').forEach(r => r.onchange = () => { fm.address.hidden = fm.del.value !== 'delivery'; });
  fm.onsubmit = async e => {
    e.preventDefault();
    const btn = m.querySelector('#fob'), err = m.querySelector('#foe'), msg = m.querySelector('#fom'), bar = m.querySelector('#fop');
    btn.disabled = true; err.textContent = ''; bar.parentElement.hidden = false;
    const who = fm.name.value.trim(); localStorage.setItem('jsg-name', who);
    try {
      msg.textContent = 'Sending your photo…';
      const { url } = await api({ a: 'fup', name: who, name2: st.file.name, size: st.file.size, type: st.file.type });
      const fid = await new Promise((res, rej) => {
        const x = new XMLHttpRequest(); x.open('PUT', url);
        x.upload.onprogress = ev => { if (ev.lengthComputable) bar.style.width = Math.round(ev.loaded / ev.total * 100) + '%'; };
        x.onload = () => (x.status < 300 ? res((JSON.parse(x.responseText || '{}')).id || '') : rej(new Error('Google said ' + x.status)));
        x.onerror = () => rej(new Error('The internet dropped. Please try again.'));
        x.send(st.file);
      });
      msg.textContent = 'Placing your order…';
      const v = visitor();
      const r = await api({ a: 'forder', v, frame: f.id, size: st.size, orient: st.orient, crop: st.crop, qty: st.qty, fid, fname: st.file.name, px: st.px, py: st.py, name: who, phone: fm.phone.value.trim(), email: fm.email.value.trim(), delivery: fm.del.value, address: fm.address.value.trim(), notes: fm.notes.value.trim() });
      m.querySelector('.cgmb').innerHTML = `<h2>Thank you! 🖼️</h2><p>Your order <b>${esc(r.code)}</b> is in: ${esc(f.name)}, ${esc(st.size)}. Total <b>${fmt(r.total)}</b>. We will WhatsApp you to confirm and say when it will be ready.</p>
        ${r.payOn && r.id ? payButton('', r.total) : ''}
        ${b.momo ? `<p class="cgnote">${r.payOn ? 'Or pay' : 'To pay now:'} MoMo <b>${esc(b.momo)}</b>${b.momoName ? ` (${esc(b.momoName)})` : ''}, reference <b>${esc(r.code)}</b>.</p>` : ''}
        ${b.whatsapp ? `<a class="cgb" target="_blank" rel="noopener" href="https://wa.me/${esc(String(b.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(`Hello, I just sent frame order ${r.code}.`)}">WhatsApp us</a>` : ''}<button class="cgskip" id="okx">Close</button>`;
      m.querySelector('#okx').onclick = close;
      if (r.payOn && r.id) wirePay(m, api, { for: 'order', id: r.id, v });
    } catch (x) { btn.disabled = false; msg.textContent = ''; err.textContent = x.message; }
  };
}
