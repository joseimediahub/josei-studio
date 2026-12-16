// The client's gallery page: #g/<code>. Pixo and Pixieset style, with George's own wishes:
//  - cover designs, fonts, colours and grid styles chosen per gallery
//  - visitor registration (name, phone, email) before viewing, kept as leads
//  - favourites with notes and an optional selection limit, slideshow, watermark
//  - downloads that save straight to the phone's Photos (iPhone/Android) or to a PC folder as a zip
//  - anyone with the link can leave their own review
//  - print and frame orders with each buyer's own details
// Photos are served by Google (Drive files shared "anyone with the link").
import { Zip, ZipPassThrough } from 'fflate';
import { getConfig } from './store.js';
import { esc, fmt } from './ui.js';
import { REVIEW_TAGS } from './model.js';
import { FONT_CSS, mosaicCls } from './gthemes.js';
import { wmHTML, wmStamp } from './gwm.js';
import { payButton, wirePay, startPay } from './pay.js';
import { bookPrice } from './logic.js';
import { askText } from './ask.js';

async function api(body) {
  const c = getConfig();
  if (!c) throw new Error('This page is not connected yet.');
  const r = await fetch(c.url + '/functions/v1/studio-public', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again or WhatsApp us.');
  return j;
}

/* ---------- photo addresses (all allow the page to fetch the file) ----------
   In galleries whose downloads are not open to everyone, the server sends a code (p_…) instead of each photo's Drive id.
   Those photos are shown at screen size through the studio's server; the real ids come only for photos the visitor may download. */
const coded = id => /^p_[\w-]{40,}$/.test(String(id));
const viaStudio = (id, w) => { const c = getConfig(); return c ? `${c.url}/functions/v1/studio-public?gi=${id}&w=${Math.min(+w || 1600, 1600)}` : ''; };
const LHD = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
const LH = (id, w) => (coded(id) ? viaStudio(id, w) : LHD(id, w));
const TH = (id, w) => (coded(id) ? viaStudio(id, w) : `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`);
const ORIG = id => `https://lh3.googleusercontent.com/d/${id}=d`; // the exact original file, and the page may fetch it
const DLNAV = id => `https://drive.google.com/uc?export=download&id=${id}`; // last resort: a normal browser download
const VPLAY = id => `https://drive.google.com/file/d/${id}/preview`; // Drive's own streaming player
const VDL = id => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`; // big files, no virus-scan stop page
const vLen = s => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');
// Grid photos: the browser picks a sharp enough size for the tile (phones load the small one).
const gimg = (id, alt = '') => `<img loading="lazy" decoding="async" draggable="false" alt="${esc(alt)}" src="${LH(id, 1000)}" srcset="${LH(id, 600)} 600w, ${LH(id, 1000)} 1000w, ${LH(id, 1600)} 1600w" sizes="(max-width:600px) 50vw, (max-width:1100px) 40vw, 30vw" onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${TH(id, 1000)}'">`;
const img = (id, w, alt = '') => `<img loading="lazy" decoding="async" draggable="false" alt="${esc(alt)}" src="${LH(id, w)}" onerror="this.onerror=null;this.src='${TH(id, w)}'">`;

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .7-5.3 4.7 1.6 7-6.3-3.8L5.7 21l1.6-7L2 9.2l7-.7z"/></svg>';
const ICO = {
  msg: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  down: 'M12 3v12M7 10l5 5 5-5M5 21h14', share: 'M4 12v8h16v-8M12 3v13M7 8l5-5 5 5', x: 'M18 6L6 18M6 6l12 12',
  l: 'M15 18l-6-6 6-6', r: 'M9 18l6-6-6-6', play: 'M7 4l13 8-13 8z', pause: 'M7 4h4v16H7zM14 4h4v16h-4z',
  cart: 'M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6M10 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2M18 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
  check: 'M5 12.5l4.5 4.5L19 7.5', note: 'M4 4h16v12H8l-4 4zM8 9h8M8 12h5', star: 'M12 2l3 6.5 7 .7-5.3 4.7 1.6 7-6.3-3.8L5.7 21l1.6-7L2 9.2l7-.7z',
};
const svg = (k, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
const visitor = () => { let v = localStorage.getItem('jsg-v'); if (!v) { v = crypto.randomUUID(); localStorage.setItem('jsg-v', v); } return v; };
const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
const FONTS = FONT_CSS;


/* ---------- the client makes a reel of their own photos to post (like CloudSpot's instant reels): friends see the studio's work ---------- */
function clientReel(d, pool, favs) {
  const fav = pool.filter(x => favs.has(x.id)), pick = n => { const s = fav.length >= 3 ? fav : pool, step = Math.max(1, s.length / n); return [...Array(Math.min(n, s.length))].map((_, i) => s[Math.floor(i * step)]); };
  const moods = [['romantic', '💕 Romantic'], ['cinematic', '🎬 Cinematic'], ['upbeat', '⚡ Upbeat'], ['culture', '🇬🇭 Colourful']];
  let mood = 'cinematic', music = null;
  modal(`<h2>Make a reel of your photos</h2><p class="cgnote">A short video for Instagram, TikTok, Facebook or WhatsApp Status, made on your phone. Nothing is uploaded.</p>
    <p><b>Photos:</b> ${fav.length >= 3 ? `your ${Math.min(fav.length, 15)} favourite${fav.length === 1 ? '' : 's'}` : `${Math.min(pool.length, 12)} photos from the gallery (tap ♥ on photos first to choose your own)`}</p>
    <div class="cgmoods">${moods.map(([k, l]) => `<button data-md="${k}" aria-pressed="${k === mood}">${l}</button>`).join('')}</div>
    <label class="cgnote" style="display:block;margin:10px 0">Your own music (optional): <input type="file" id="rlmu" accept="audio/*"></label>
    <div id="rlout"></div><div class="cgrow"><button class="cgskip" id="rlx">Close</button><button class="cgb" id="rlgo">Make my reel</button></div>`, (m, done) => {
    m.querySelectorAll('[data-md]').forEach(b => b.onclick = () => { mood = b.dataset.md; m.querySelectorAll('[data-md]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    m.querySelector('#rlmu').onchange = e => { music = e.target.files[0] || null; };
    m.querySelector('#rlx').onclick = done;
    m.querySelector('#rlgo').onclick = async () => {
      const go = m.querySelector('#rlgo'), out = m.querySelector('#rlout'); go.disabled = true;
      try {
        const L = await import('./content.js');
        if (!L.canRecord()) throw new Error('This browser cannot make videos. Try Chrome.');
        const list = pick(fav.length >= 3 ? 15 : 12), M2 = L.MOODS[mood], clips = [];
        for (let i = 0; i < list.length; i++) { out.innerHTML = `<p class="cgnote">Getting your photos… ${i + 1} of ${list.length}</p>`; const bm = await L.loadPhoto(LH(list[i].id, 1600)); if (bm) clips.push({ kind: 'photo', bm, dur: M2.secs, motion: i % 2 ? 'out' : M2.motion }); }
        if (clips.length < 2) throw new Error('The photos could not be loaded. Check your connection and try again.');
        out.innerHTML = '<p class="cgnote">Making your reel… keep this screen open.</p><div class="cgprog"><i id="rlpg"></i></div>';
        const biz = d.biz || {}, cv = document.createElement('canvas');
        const r = await L.playProject(cv, { fmt: '9:16', look: M2.look, grade: M2.grade, trans: M2.trans, logo: false, music, musicVol: 0.9, clips,
          intro: { on: true, title: d.title || 'Our photos', sub: d.date ? new Date(d.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '' },
          outro: { on: true, title: `📸 ${biz.name || 'jOsei Media Hub'}`, sub: biz.whatsapp ? `Book: WhatsApp ${biz.whatsapp}` : 'Your Precious Memories: Our Priority' } },
          { record: true, onTime: (a, b) => { const p = document.getElementById('rlpg'); if (p) p.style.width = Math.min(100, a / b * 100) + '%'; } });
        const ext = r.type.includes('mp4') ? 'mp4' : 'webm', name = `${(d.title || 'my-photos').replace(/[^\w ]+/g, '').trim() || 'reel'} reel.${ext}`, file = new File([r.blob], name, { type: r.type }), url = URL.createObjectURL(r.blob);
        const canShare = navigator.canShare && navigator.canShare({ files: [file] });
        out.innerHTML = `<video src="${url}" controls playsinline style="width:100%;max-height:50vh;border-radius:10px;background:#000"></video>
          <p class="cgnote">When you post it, tag <b>${esc(biz.name || 'us')}</b> so your friends know who took your photos 💜</p>
          <div class="cgrow">${canShare ? '<button class="cgb" id="rlsh">Post / share</button>' : ''}<a class="cgb" href="${url}" download="${esc(name)}">Save video</a></div>`;
        const sh = out.querySelector('#rlsh'); if (sh) sh.onclick = () => navigator.share({ files: [file], text: `Our photos by ${biz.name || ''} 📸` }).catch(() => {});
        go.hidden = true;
      } catch (er) { out.innerHTML = `<p class="cgnote" style="color:#c0392b">${esc(er.message)}</p>`; go.disabled = false; }
    };
  });
}
function modal(html, wire, cls = '') {
  const m = document.createElement('div');
  m.className = 'cgm'; m.innerHTML = `<div class="cgmb ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(m);
  const done = () => m.remove();
  m.onclick = e => { if (e.target === m) done(); };
  wire(m, done);
  const f = m.querySelector('input,textarea,button'); if (f) f.focus({ preventScroll: true });
  return done;
}
const toast = t => { const x = document.createElement('div'); x.className = 'cgtoast'; x.textContent = t; document.body.appendChild(x); setTimeout(() => x.remove(), 2600); };

export async function galleryPage(el, slug) {
  const key = 'jsg-' + slug, v = visitor();
  const pin = sessionStorage.getItem(key + '-pin') || '';
  let d;
  // The team's "Preview" link carries ?pv=<gallery id> so a draft opens for them (and their look doesn't count as a view).
  const pv = (new URLSearchParams(location.search).get('pv') || '').slice(0, 40);
  try { d = await api({ a: 'gallery', s: slug, v, pin, pv, count: !pv && !sessionStorage.getItem(key + '-seen'), name: localStorage.getItem('jsg-name') || '', dev: isPhone() ? 'Phone' : 'Computer' }); }
  catch (e) { el.innerHTML = `<div class="cgmsg"><img class="lhd" src="./letterhead.png" alt="jOsei Media"><p>${esc(e.message)}</p></div>`; return; }
  sessionStorage.setItem(key + '-seen', '1');
  document.title = `${d.title || 'Gallery'} · ${d.biz.name}`;
  const font = d.font in FONTS ? d.font : 'sans';
  if (FONTS[font] && !document.getElementById('cgfont')) { const l = document.createElement('link'); l.id = 'cgfont'; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${FONTS[font]}&display=swap`; document.head.appendChild(l); }
  el.className = `cg t-${d.theme || 'light'} f-${font} c-${d.cstyle || 'center'} g-${d.grid || 'justified'}`;
  const wa = d.biz.whatsapp ? `https://wa.me/${String(d.biz.whatsapp).replace(/\D/g, '')}` : '';
  const dateText = d.date ? new Date(d.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const hero = (inner, cover) => `<header class="cgh"${cover ? ` style="--cov:url('${LH(cover, 2400)}');--fp:${{ top: 'center 20%', bottom: 'center 80%', left: '25% center', right: '75% center' }[d.focus] || 'center'}"` : ''}><div class="cgph"></div><div class="cghi">${inner}</div><p class="cgst">${esc(d.biz.name)}</p></header>`;
  const titleBlock = btn => `<h1>${esc(d.title)}</h1>${dateText ? `<p class="cgsub">${dateText}</p>` : ''}${btn || ''}`;

  /* ---------- gates: draft, password, balance, registration ---------- */
  if (d.need === 'draft') {
    el.innerHTML = hero(`<h1>${esc(d.title)}</h1><p class="cgsub">Your photos are being prepared. ✨</p><p class="cgnote">This gallery isn't published yet. Please check back soon${wa ? `, or <a href="${wa}" target="_blank" rel="noopener">message us on WhatsApp</a>` : ''}.</p>`, d.cover);
    return;
  }
  if (pv) document.body.insertAdjacentHTML('afterbegin', '<div class="cgpvbar">Preview · only your team sees this link</div>');
  if (d.need === 'pin') {
    el.innerHTML = hero(`<h1>${esc(d.title)}</h1><form id="pf" class="cgpin"><input name="p" type="password" placeholder="Gallery password" aria-label="Gallery password" autocomplete="off"><button class="cgb">Open</button></form>${d.wrong ? '<p class="cgerr">That password is not right.</p>' : ''}`);
    document.getElementById('pf').onsubmit = e => { e.preventDefault(); sessionStorage.setItem(key + '-pin', e.target.p.value.trim()); galleryPage(el, slug); };
    return;
  }
  if (d.locked) {
    el.innerHTML = hero(`<h1>${esc(d.title)}</h1><p class="cgsub">Your photos are ready! 🎉</p><div class="cglock"><p>They open as soon as the balance of <b>${fmt(d.balance)}</b> is paid.</p>${d.payid ? payButton('', d.balance) + '<p class="cgnote">Or pay by MoMo:</p>' : ''}${d.biz.momo ? `<p>MoMo <b>${esc(d.biz.momo)}</b>${d.biz.momoName ? ` · ${esc(d.biz.momoName)}` : ''}</p>` : ''}${wa ? `<a class="cgb" href="${wa}?text=${encodeURIComponent(`Hello, I have paid the balance for "${d.title}". Please open my gallery.`)}" target="_blank" rel="noopener">I have paid · WhatsApp us</a>` : ''}</div>`, d.cover);
    if (d.payid) wirePay(el, api, { for: 'booking', id: d.payid, part: 'balance' });
    return;
  }
  if (d.need === 'reg') {
    el.innerHTML = hero(`${titleBlock()}<form id="rgf" class="cgreg"><p>Welcome! Please tell us who you are to view the photos.</p>
      <input name="name" placeholder="Full name" autocomplete="name" required>
      ${d.otp ? `<div class="cgotp"><input name="phone" type="tel" inputmode="tel" placeholder="Phone number" autocomplete="tel" required><button type="button" class="cgb" id="otps">Send code</button></div>
      <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code from the SMS" hidden>` : '<input name="phone" type="tel" inputmode="tel" placeholder="Phone / WhatsApp" autocomplete="tel" required>'}
      ${d.reg === 'email' ? '<input name="email" type="email" placeholder="Email" autocomplete="email" required>' : '<input name="email" type="email" placeholder="Email (optional)" autocomplete="email">'}
      ${d.question ? `<input name="answer" placeholder="${esc(d.question)}">` : ''}
      <label class="cgchk"><input type="checkbox" name="consent" checked> Keep me updated about offers from ${esc(d.biz.name)}</label>
      <button class="cgb">View gallery</button><p class="cgerr" id="rge"></p></form>`, d.cover);
    const os = document.getElementById('otps');
    if (os) os.onclick = async () => {
      const f = document.getElementById('rgf'), er = document.getElementById('rge');
      if (f.phone.value.replace(/\D/g, '').length < 9) { er.textContent = 'Please type your phone number first.'; return; }
      os.disabled = true; er.textContent = '';
      try { await api({ a: 'gotp', s: slug, v, pin, phone: f.phone.value.trim() }); f.code.hidden = false; f.code.required = true; f.code.focus(); os.textContent = 'Send again'; er.textContent = 'We sent a code by SMS. Type it above.'; setTimeout(() => { os.disabled = false; }, 30000); }
      catch (x) { er.textContent = x.message; os.disabled = false; }
    };
    document.getElementById('rgf').onsubmit = async e => {
      e.preventDefault(); const f = e.target, b = f.querySelector('button:not([type=button])');
      if (d.otp && f.code.hidden) { document.getElementById('rge').textContent = 'Tap “Send code” to get an SMS code first.'; return; }
      b.disabled = true;
      try {
        await api({ a: 'greg', s: slug, v, pin, name: f.name.value.trim(), phone: f.phone.value.trim(), code: d.otp ? f.code.value.trim() : '', email: f.email.value.trim(), answer: f.answer ? f.answer.value.trim() : '', consent: f.consent.checked });
        localStorage.setItem('jsg-name', f.name.value.trim());
        galleryPage(el, slug);
      } catch (er) { b.disabled = false; document.getElementById('rge').textContent = er.message; }
    };
    return;
  }

  /* ---------- the gallery ---------- */
  const sets = d.sets || [], all = sets.flatMap(s => s.files), videos = d.videos || [], books = d.books || [];
  const byId = new Map(all.map(f => [f.id, f]));
  const favs = new Set(d.mine || []), notes = { ...(d.notes || {}) };
  const cart = JSON.parse(localStorage.getItem(key + '-cart') || '[]').filter(c => byId.has(c.id));
  const st = { set: 0, only: false, name: (d.me && d.me.name) || d.name || localStorage.getItem('jsg-name') || '', dpin: sessionStorage.getItem(key + '-dpin') || '' };
  let faceIds = null; // photos matched by the guest's selfie
  const bought = new Set(d.bought || []), sale = d.dprice > 0 && d.payOn;
  const canDl = id => d.dl || bought.has(id);
  const picked = new Set(); // photos the client ticked to download
  const pins = { ...(d.pins || {}) }; // spots the client pointed at: { photoId: [{ x, y, t }] }
  const setFiles = () => (st.set === -1 && faceIds ? all.filter(x => faceIds.has(x.id)) : (sets[st.set] || { files: [] }).files);
  const shown = () => (st.not ? setFiles().filter(x => !favs.has(x.id)) : st.only ? all.filter(x => favs.has(x.id)) : st.set === -1 && faceIds ? all.filter(x => faceIds.has(x.id)) : (sets[st.set] || { files: [] }).files);
  const limit = +d.flimit || 0;
  const wmO = d.wm ? { text: d.wm, img: d.wmImg, type: d.wmType, scale: d.wmScale, op: d.wmOp, pos: d.wmPos, font: d.wmFont, color: d.wmColor } : null;
  const wmark = wmO ? wmHTML(wmO) : '';
  // Selection galleries: PREVIEW and the file name across the whole photo, and no saving with a long press or right click
  const proofMark = n => (d.proof ? `<span class="cgproof" aria-hidden="true"><b>${`<i>PREVIEW<small>${esc(n)}</small></i>`.repeat(16)}</b></span>` : '');
  if (d.proof) { el.classList.add('cg-proof'); el.addEventListener('contextmenu', e => { if (e.target.closest('figure,.cglbw,img')) e.preventDefault(); }); }
  // Web-size downloads carry the watermark too when the studio turned that on (originals and high resolution stay clean).
  const stampSz = sz => !!(wmO && d.wmDl) && sz !== 'orig' && +sz < 3000;

  el.innerHTML = hero(titleBlock('<button class="cgb" id="vg">View gallery</button>'), d.cover)
    + `<div class="cgbar" id="bar"><div><b>${esc(d.title)}</b><small>${esc(d.biz.name)}</small></div><span class="cgic">
        ${d.favs ? `<button id="fo" aria-pressed="false" title="My favourites" aria-label="Show my favourites">${svg('heart')}<i id="fc">${favs.size || ''}</i></button>` : ''}
        ${d.shop ? `<button id="ct" title="Prints and frames" aria-label="Basket">${svg('cart')}<i id="cc">${cart.length || ''}</i></button>` : ''}
        ${d.slideshow !== false && all.length ? `<button id="ss" title="Slideshow" aria-label="Slideshow">${svg('play')}</button>` : ''}
        ${d.dl && all.length >= 3 && d.creel !== false ? `<button id="rl" title="Make a reel" aria-label="Make a reel of my photos">🎬</button>` : ''}
        ${d.music ? `<button id="mu" title="Music" aria-label="Music on or off" aria-pressed="false">♪</button>` : ''}
        <button id="rv" title="Leave a review" aria-label="Leave a review">${svg('star')}</button>
        <button id="ask" title="Ask us something" aria-label="Send a message to ${esc(d.biz.name)}">${svg('msg')}</button>
        ${d.social !== false ? `<button id="sh" title="Share" aria-label="Share">${svg('share')}</button>` : ''}
        ${d.dl && d.favs ? `<button id="dfv" class="cgfvb" hidden title="Download my favourites" aria-label="Download my favourites">${svg('down')}${svg('heart', true)}<i id="dfvc"></i></button>` : ''}
        ${d.dl && all.length ? `<button id="da" title="Download all" aria-label="Download all">${svg('down')}</button>` : ''}</span></div>
      ${(limit && d.favs) || d.sel ? `<div class="cglimit${d.sel ? ' cgsel' : ''}" id="lim"></div>` : ''}
      ${d.favs ? '<nav class="cgfilt" id="cgfilt" aria-label="Show"></nav>' : ''}
      ${d.dlDue ? `<div class="cgdue"><p>🔒 Downloads open as soon as the balance of <b>${fmt(d.dlDue.balance)}</b> is paid. You can look through all your photos and choose favourites now.</p>${d.dlDue.payid ? payButton('', d.dlDue.balance) : ''}${d.biz.momo ? `<p class="cgnote">Or MoMo <b>${esc(d.biz.momo)}</b>${d.biz.momoName ? ` · ${esc(d.biz.momoName)}` : ''}, then WhatsApp us the reference.</p>` : ''}</div>` : ''}
      ${sale ? `<p class="cgsale">Full-quality downloads: <b>${fmt(d.dprice)}</b> a photo${d.dall ? ` · all photos <b>${fmt(d.dall)}</b>` : ''} · <button class="cglk" id="buyall">Buy photos</button></p>` : ''}
      ${videos.length ? `<section class="cgvids" aria-label="Videos"><h2>Video${videos.length === 1 ? '' : 's'}</h2><div>${videos.map((x, i) => `<button class="cgvid" data-v="${i}" aria-label="Play ${esc(x.n)}">${x.po ? img(x.po, 800, x.n) : '<span class="cgvph"></span>'}<span class="cgvpl">${svg('play', true)}</span><small>${esc(x.n.replace(/\.[^.]+$/, ''))}${x.dur ? ` · ${vLen(x.dur)}` : ''}${x.id ? '' : x.pv ? ' · 30-second preview' : ' · 🔒'}</small></button>`).join('')}</div></section>` : ''}
      ${books.length && all.length ? `<button class="cgfind" id="bk">📖 Make a photobook with ${d.favs ? `my ${d.sel ? 'chosen' : 'favourite'} photos` : 'these photos'}</button>` : ''}
      ${d.faces && all.length ? `<button class="cgfind" id="fm">🤳 Find my photos with a selfie</button>` : ''}
      ${sets.length > 1 || d.faces ? `<nav class="cgsets" id="sets">${sets.map((s, i) => `<button data-s="${i}" aria-pressed="${i === 0}">${esc(s.name)}</button>`).join('')}<button data-s="-1" id="fmset" hidden>🤳 My photos</button></nav>` : ''}
      <p class="cgsetd" id="setd" hidden></p>
      <main class="cgg" id="grid"></main>
      ${d.dl && all.length ? `<button class="cgall" id="da2">${svg('down')}${isPhone() ? 'Save all to phone' : 'Download all'}</button>` : ''}
      <footer class="cgf">${esc(d.biz.name)}${wa ? ` · <a href="${wa}" target="_blank" rel="noopener">WhatsApp us</a>` : ''} · <a href="#portfolio">See more of our work</a> · <a href="#" id="ask2">Ask us something</a> · <a href="#" id="rv2">Leave a review</a></footer>`;

  const grid = document.getElementById('grid');
  if (d.dlDue && d.dlDue.payid) wirePay(el, api, { for: 'booking', id: d.dlDue.payid, part: 'balance' });
  const sel = d.sel; let selSent = sel ? sel.sent : '', guideShown = false;
  const dueText = sel && sel.due ? new Date(sel.due + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
  const paintLimit = () => {
    const l = document.getElementById('lim'); if (!l) return;
    if (!sel) { l.innerHTML = `Choose up to <b>${limit}</b> favourites · <b>${favs.size}</b> chosen${favs.size >= limit ? ' · that is the limit' : ''}`; return; }
    if (selSent) { l.innerHTML = `<span class="cgselok">✓ Your selection of <b>${favs.size}</b> photos was sent on ${new Date(selSent).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}. ${wa ? `<a href="${wa}" target="_blank" rel="noopener">WhatsApp us</a> if you need to change it.` : ''}</span>`; return; }
    const over = sel.max && favs.size > sel.max ? favs.size - sel.max : 0;
    l.innerHTML = `<span><b>Choose your photos for ${esc(sel.for || 'your album')}</b>${sel.max ? ` · ${sel.max} included` : ''}${sel.min ? ` · at least ${sel.min}` : ''}${dueText ? ` · by ${dueText}` : ''}</span>
      <span><b>${favs.size}</b>${sel.max ? ` of ${sel.max}` : ''} chosen${over ? ` · ${over} extra × ${fmt(sel.extra)} = <b>${fmt(over * sel.extra)}</b>` : ''}</span>
      <button class="cglk" id="selhow">How to choose</button><button class="cgb" id="selgo"${favs.size ? '' : ' disabled'}>Send my selection</button>`;
    document.getElementById('selhow').onclick = selGuide;
    document.getElementById('selgo').onclick = () => askName(() => modal(`<h2>Send your selection?</h2><p>You chose <b>${favs.size}</b> photo${favs.size === 1 ? '' : 's'}${over ? `, ${over} more than the ${sel.max} included (extra ${fmt(over * sel.extra)})` : ''}. After sending, the list is locked so we can start work.</p><button class="cgb" id="selok">Yes, send it</button> <button class="cgskip" id="selno">Not yet</button>`, (m, done) => {
      m.querySelector('#selno').onclick = done;
      m.querySelector('#selok').onclick = async e => {
        e.target.disabled = true; clearTimeout(favTimer);
        try { await api({ a: 'fav', s: slug, v, pin, ids: [...favs], notes, pins, name: st.name }); const r = await api({ a: 'gsel', s: slug, v, pin, name: st.name }); selSent = r.sent; done(); paintLimit(); drawGrid(); toast('Selection sent. Thank you!'); }
        catch (er) { e.target.disabled = false; toast(er.message); }
      };
    }));
  };
  /* Selection galleries: a short how-to, shown once on the first visit and from "How to choose" */
  function selGuide() {
    const rules = [sel.max ? `<b>${sel.max}</b> photos are included${sel.extra ? `; each extra photo is <b>${fmt(sel.extra)}</b>` : `; you can choose up to ${sel.max}`}` : '', sel.min ? `Choose at least <b>${sel.min}</b>` : '', dueText ? `Please send it by <b>${dueText}</b>` : ''].filter(Boolean);
    const steps = [
      [svg('heart', true), 'Tap the <b>♥</b> on each photo you want. Tap a photo to see it big and use the arrows to go through them.'],
      d.comments ? [svg('note'), 'Want something changed on a photo (e.g. “remove the person behind”)? Open it and tap the <b>note</b> icon, or 📍 to point at the spot.'] : null,
      [svg('check'), 'Tap <b>Chosen</b> to check your list. Tap the ♥ again to take a photo out.'],
      ['✓', 'When you are happy, tap <b>Send my selection</b>. The list then locks so we can start work.'],
    ].filter(Boolean);
    modal(`<h2>How to choose your photos</h2><p>These photos are for <b>${esc(sel.for || 'your album')}</b>.${rules.length ? ' ' + rules.join(' · ') + '.' : ''}</p>
      <ol class="cgguide">${steps.map(([i, t]) => `<li><span>${i}</span><p>${t}</p></li>`).join('')}</ol>
      <p class="cgnote">Your choices save as you go, so you can close the page and come back later.${wa ? ` Questions? <a href="${wa}" target="_blank" rel="noopener">WhatsApp us</a>.` : ''}</p>
      <button class="cgb" id="selgot">Start choosing</button>`, (m, done) => { m.querySelector('#selgot').onclick = done; });
  }
  const drawGrid = () => {
    const f = shown();
    document.querySelectorAll('#sets [data-s]').forEach(b => b.setAttribute('aria-pressed', !st.only && +b.dataset.s === st.set));
    const fo = document.getElementById('fo'); if (fo) fo.setAttribute('aria-pressed', st.only);
    const sd = document.getElementById('setd'), sdt = !st.only && st.set >= 0 && sets[st.set] ? sets[st.set].desc || '' : '';
    if (sd) { sd.textContent = sdt; sd.hidden = !sdt; }
    grid.innerHTML = f.length ? f.map((x, i) => { const r = x.w && x.h ? x.w / x.h : 1.5; return `<figure style="--r:${r.toFixed(3)}" data-i="${i}" class="${d.grid === 'mosaic' ? mosaicCls(x.id, r) : ''}${picked.has(x.id) ? ' cgpicked' : ''}"><i></i>${canDl(x.id) ? `<button class="cgpk" data-pk="${x.id}" aria-pressed="${picked.has(x.id)}" aria-label="Select this photo">${svg('check')}</button>` : ''}${gimg(x.id, x.n)}${wmark}${proofMark(x.n)}
      <span class="cgt">${d.favs ? `<button data-h="${x.id}" class="${favs.has(x.id) ? 'on' : ''}" aria-label="Favourite">${svg('heart', favs.has(x.id))}</button>` : ''}${d.shop ? `<button data-o="${x.id}" aria-label="Order a print">${svg('cart')}</button>` : ''}${canDl(x.id) ? `<button data-d="${x.id}" aria-label="Download">${svg('down')}</button>` : sale ? `<button data-buy="${x.id}" class="cgbuyb" aria-label="Buy this photo">GH₵</button>` : ''}</span>${(pins[x.id] || []).length ? `<em class="cgpinc" title="${(pins[x.id] || []).length} marked spot(s)">📍${pins[x.id].length}</em>` : ''}${notes[x.id] && favs.has(x.id) ? `<em class="cgnoted" title="${esc(notes[x.id])}">${svg('note')}</em>` : ''}</figure>`; }).join('') + '<span class="cgfill"></span>'
      : !all.length && videos.length ? '' : `<p class="cgempty">${st.set === -1 ? 'We could not find you in these photos. Try another selfie in good light, facing the camera.' : st.only ? 'Tap the ♥ on the photos you love. They show here, and we see them too.' : 'Photos are on their way.'}</p>`;
    grid.querySelectorAll('figure').forEach(fg => fg.onclick = e => { if (e.target.closest('button')) return; const pk = fg.querySelector('[data-pk]'); if (picked.size && pk) return togglePick(pk.dataset.pk); lightbox(+fg.dataset.i); });
    grid.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => togglePick(b.dataset.pk));
    grid.querySelectorAll('[data-h]').forEach(b => b.onclick = () => toggleFav(b.dataset.h));
    grid.querySelectorAll('[data-d]').forEach(b => b.onclick = () => downloadOne(b.dataset.d));
    grid.querySelectorAll('[data-o]').forEach(b => b.onclick = () => orderSheet(b.dataset.o));
    grid.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buySheet(b.dataset.buy));
    paintLimit(); paintFilter(); paintPick(); paintFavDl();
    if (sel && !selSent && !guideShown) { guideShown = true; let seen = ''; try { seen = localStorage.getItem('jos-selg-' + slug) || ''; localStorage.setItem('jos-selg-' + slug, '1'); } catch { /* private mode */ } if (!seen) setTimeout(selGuide, 400); }
  };
  /* top bar: download my favourites (shows once something is hearted) */
  const paintFavDl = () => { const b = document.getElementById('dfv'); if (!b) return; const n = all.filter(x => favs.has(x.id) && canDl(x.id)).length; b.hidden = !n; document.getElementById('dfvc').textContent = n || ''; b.title = b.ariaLabel = `${isPhone() ? 'Save' : 'Download'} my ${n} favourite${n === 1 ? '' : 's'}`; };
  /* tick photos, then download just those (phones: straight to the photo gallery, no zip) */
  const togglePick = id => { if (picked.has(id)) picked.delete(id); else picked.add(id); drawGrid(); };
  const paintPick = () => {
    let b = document.getElementById('cgpkbar');
    if (!picked.size) { if (b) b.remove(); const a = document.getElementById('da2'); if (a) a.hidden = false; return; }
    if (!b) { b = document.createElement('div'); b.id = 'cgpkbar'; b.className = 'cgpkbar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Selected photos'); document.body.appendChild(b); }
    const a = document.getElementById('da2'); if (a) a.hidden = true;
    const vis = shown().filter(x => canDl(x.id));
    b.innerHTML = `<b>${picked.size} selected</b>${vis.some(x => !picked.has(x.id)) ? `<button class="cglk" id="pkall">Select all ${vis.length}</button>` : ''}<button class="cgb" id="pkdl">${svg('down')}${isPhone() ? 'Save to phone' : 'Download'}</button><button class="cglk" id="pkclr">Clear</button>`;
    b.querySelector('#pkdl').onclick = () => { const list = all.filter(x => picked.has(x.id)); downloadMany(list, `${list.length} selected`); };
    b.querySelector('#pkclr').onclick = () => { picked.clear(); drawGrid(); };
    const pa = b.querySelector('#pkall'); if (pa) pa.onclick = () => { vis.forEach(x => picked.add(x.id)); drawGrid(); };
  };
  /* Pixieset-style filter while choosing: all · chosen · not chosen yet */
  const paintFilter = () => {
    const f = document.getElementById('cgfilt'); if (!f) return;
    const cur = st.not ? 'not' : st.only ? 'fav' : 'all';
    f.innerHTML = [['all', 'All photos'], ['fav', `${d.sel ? 'Chosen' : 'Favourites'} (${favs.size})`], ['not', `Not ${d.sel ? 'chosen' : 'hearted'} yet`]].map(([k, l]) => `<button data-f="${k}" aria-pressed="${k === cur}">${l}</button>`).join('');
    f.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { st.only = b.dataset.f === 'fav'; st.not = b.dataset.f === 'not'; drawGrid(); });
  };
  /* ---------- buying digital photos (Paystack) ---------- */
  const price = n => d.dall > 0 ? Math.min(d.dall, n * d.dprice) : n * d.dprice;
  const buySheet = id => {
    const favLeft = [...favs].filter(x => !bought.has(x)), allLeft = all.map(x => x.id).filter(x => !bought.has(x));
    const opts = [[id ? [id] : [], 'This photo'], [favLeft, `My ${d.sel ? 'chosen' : 'favourite'} photos`], [allLeft, 'Every photo in the gallery']].filter(([l], i) => l.length && (i === 0 || l.length > 1));
    modal(`<h2>Download in full quality</h2><p>Pay once by MoMo or card, then download straight away.</p>
      <div class="cgopts">${opts.map(([l, t], i) => `<label class="cgopt"><input type="radio" name="bo" value="${i}"${i === 0 ? ' checked' : ''}> ${t} · ${l.length} photo${l.length === 1 ? '' : 's'} · <b>${fmt(price(l.length))}</b></label>`).join('')}</div>
      <input id="bem" type="email" placeholder="Email for your receipt (optional)" autocomplete="email"><button class="cgb" id="bgo">Pay now</button><p class="cgerr" id="ber"></p>`, (m) => {
      m.querySelector('#bgo').onclick = async () => {
        const pick = opts[+m.querySelector('input[name=bo]:checked').value][0], b2 = m.querySelector('#bgo');
        b2.disabled = true; b2.textContent = 'Opening Paystack…';
        try { await startPay(api, { for: 'photos', s: slug, v, ids: pick }, m.querySelector('#bem').value.trim()); }
        catch (er) { b2.disabled = false; b2.textContent = 'Pay now'; m.querySelector('#ber').textContent = er.message; }
      };
    });
  };
  if (d.wm) document.addEventListener('contextmenu', e => { if (e.target.closest('.cgg,.cglb')) e.preventDefault(); });

  /* ---------- who is this? (asked once, for favourites, reviews, orders) ---------- */
  const askName = then => {
    if (st.name) return then();
    modal(`<h2>Who's choosing?</h2><p>Add your name so we know whose favourites these are.</p><form id="nf"><input name="n" placeholder="Your name" autocomplete="name"><button class="cgb">Save</button></form>`, (m, done) => {
      m.querySelector('#nf').onsubmit = e => { e.preventDefault(); st.name = e.target.n.value.trim() || 'Guest'; localStorage.setItem('jsg-name', st.name); done(); then(); };
    });
  };

  /* ---------- favourites and notes ---------- */
  let favTimer = null;
  const pushFavs = () => { clearTimeout(favTimer); favTimer = setTimeout(() => api({ a: 'fav', s: slug, v, pin, ids: [...favs], notes, pins, name: st.name }).catch(() => toast('Could not save. Check the internet.')), 700); };
  const toggleFav = id => askName(() => {
    if (selSent) return toast('Your selection is already sent. WhatsApp us to change it.');
    if (!favs.has(id) && limit && favs.size >= limit) return toast(`You can choose up to ${limit}. Remove one first.`);
    favs.has(id) ? favs.delete(id) : favs.add(id);
    const fc = document.getElementById('fc'); if (fc) fc.textContent = favs.size || '';
    pushFavs(); drawGrid(); if (lb) lb.paint();
  });
  const noteSheet = id => askName(() => modal(`<h2>A note for us</h2><p>Editing wishes for ${esc(byId.get(id).n)} (e.g. “brighter”, “remove the person behind”).</p><form id="ntf"><textarea name="t" rows="4">${esc(notes[id] || '')}</textarea><button class="cgb">Save note</button></form>`, (m, done) => {
    m.querySelector('#ntf').onsubmit = e => { e.preventDefault(); const t = e.target.t.value.trim(); if (t) { notes[id] = t; favs.add(id); } else delete notes[id]; pushFavs(); done(); drawGrid(); if (lb) lb.paint(); toast(t ? 'Note saved' : 'Note removed'); };
  }));

  /* ---------- downloads: straight to Photos on phones, files or a zip on computers ---------- */
  // Real Drive ids for the photos this visitor may download (asked for once, again after buying more).
  const realIds = new Map(), rid = id => realIds.get(id) || id;
  const ensureOrig = async () => {
    if (!all.some(x => coded(x.id)) || realIds.size >= (d.dl ? all.length : bought.size)) return;
    const r = await api({ a: 'gorig', s: slug, v, pin, dpin: st.dpin });
    Object.entries(r.map || {}).forEach(([t, i]) => realIds.set(t, i));
  };
  const sizeUrl = (id, size) => (size === 'orig' ? ORIG(rid(id)) : LHD(rid(id), +size || 2048));
  const sizes = d.sizes && d.sizes.length ? d.sizes : ['orig'];
  const sizeName = s => (s === 'orig' ? 'Original (full quality)' : s >= 3000 ? `High resolution (${s}px)` : `Web size (${s}px)${stampSz(s) ? ' · with our watermark' : ''}`);
  let size = sizes[0];
  const blobs = new Map();
  const fetchFile = async (id, sz = size) => {
    const k = id + '@' + sz;
    if (!blobs.has(k)) blobs.set(k, (async () => {
      // Google slows down very busy visitors (429): wait a little and try again.
      for (let i = 0; i < 4; i++) {
        const r = await fetch(sizeUrl(id, sz)).catch(() => null);
        if (r && r.ok) { const b = await r.blob(); return stampSz(sz) ? wmStamp(b, wmO) : b; }
        await new Promise(res => setTimeout(res, 1500 * 2 ** i));
      }
      throw new Error('Google is busy. Please try again in a minute.');
    })());
    try { return await blobs.get(k); } catch (e) { blobs.delete(k); throw e; }
  };
  const fileName = (f, sz) => { const base = f.n.replace(/\.[^.]+$/, ''); const ext = (f.n.match(/\.[^.]+$/) || ['.jpg'])[0]; return sz === 'orig' ? f.n : base + ext.replace(/heic$/i, 'jpg'); };
  const asFile = (f, blob, sz) => new File([blob], fileName(f, sz), { type: blob.type && blob.type !== 'application/octet-stream' ? blob.type : 'image/jpeg' });
  const canShareFiles = () => { try { return isPhone() && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch { return false; } };
  const saveBlob = (blob, name) => { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); };
  const logDl = n => api({ a: 'gdl', s: slug, v, pin, dpin: st.dpin, n }).catch(() => {});
  const okPin = then => {
    if (!d.dl || !d.dpin || st.dpin) return then();
    modal(`<h2>Download PIN</h2><p>Enter the PIN we gave you to download.</p><form id="dpf"><input name="p" inputmode="numeric" placeholder="PIN" autocomplete="off"><button class="cgb">Continue</button><p class="cgerr" id="dpe"></p></form>`, (m, done) => {
      m.querySelector('#dpf').onsubmit = async e => {
        e.preventDefault(); const p = e.target.p.value.trim();
        try { await api({ a: 'gdl', s: slug, v, pin, dpin: p, n: 0 }); st.dpin = p; sessionStorage.setItem(key + '-dpin', p); done(); then(); }
        catch (er) { m.querySelector('#dpe').textContent = er.message; }
      };
    });
  };
  const pickSize = then => ensureOrig().then(() => pickSize2(then), e => toast(e.message));
  const pickSize2 = then => {
    if (!d.dl) return then('orig'); // bought photos: the original
    if (sizes.length < 2) return then(sizes[0]);
    modal(`<h2>Choose a size</h2><div class="cgopts">${sizes.map(s => `<button class="cgb" data-z="${s}">${sizeName(s)}</button>`).join('')}</div>`, (m, done) => {
      m.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { size = b.dataset.z; done(); then(size); });
    });
  };
  const downloadOne = id => okPin(() => pickSize(async sz => {
    const f = byId.get(id);
    if (canShareFiles()) {
      // Phones: the share sheet has "Save Image" (iPhone) / "Save to gallery" (Android).
      const k = id + '@' + sz;
      if (blobs.has(k)) {
        try { const blob = await blobs.get(k); await navigator.share({ files: [asFile(f, blob, sz)] }); logDl(1); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const done = modal(`<h2>Saving to your phone</h2><p id="pp">Getting the photo…</p><button class="cgb" id="sv" disabled>Save to Photos</button>`, (m, close) => {
        fetchFile(id, sz).then(blob => {
          m.querySelector('#pp').textContent = 'Ready. Tap below, then choose “Save Image” (iPhone) or “Save to gallery” (Android).';
          const b = m.querySelector('#sv'); b.disabled = false;
          b.onclick = async () => { try { await navigator.share({ files: [asFile(f, blob, sz)] }); logDl(1); close(); } catch (e) { if (e.name !== 'AbortError') { saveBlob(blob, fileName(f, sz)); close(); } } };
        }).catch(e => { m.querySelector('#pp').textContent = e.message; });
      });
      return done;
    }
    try { toast('Downloading…'); const blob = await fetchFile(id, sz); saveBlob(blob, fileName(f, sz)); logDl(1); }
    catch { location.href = DLNAV(rid(id)); logDl(1); }
  }));

  const downloadMany = (list, label) => okPin(() => pickSize(sz => (list.length === 1 ? downloadOne(list[0].id) : canShareFiles() ? phoneBatches(list, sz, label) : isPhone() ? oneByOne(list, sz) : zipAll(list, sz, label))));
  /* phones that cannot share files: save each photo on its own (Android puts them in the gallery) */
  async function oneByOne(list, sz) {
    let box = null;
    const close = modal(`<h2>Saving ${list.length} photos</h2><p>Each photo saves on its own and shows in your phone's gallery. Keep this page open.</p><div class="cgprog"><i id="pg"></i></div><p id="pm" class="cgnote"></p>`, m => { box = m; });
    let ok = 0;
    for (let i = 0; i < list.length && box.isConnected; i++) {
      const f = list[i], pm = document.getElementById('pm'), pg = document.getElementById('pg');
      if (pm) pm.textContent = `${i + 1} of ${list.length}: ${f.n}`;
      try { saveBlob(asFile(f, await fetchFile(f.id, sz), sz), fileName(f, sz)); ok++; [...blobs.keys()].filter(k => k.startsWith(f.id)).forEach(k => blobs.delete(k)); } catch { /* skip */ }
      if (pg) pg.style.width = Math.round((i + 1) / list.length * 100) + '%';
      await new Promise(r => setTimeout(r, 700)); // phones block too many downloads at once
    }
    if (ok) logDl(ok);
    close();
    toast(ok === list.length ? `${ok} photos saved 🎉` : `${ok} of ${list.length} photos saved`);
  }
  function phoneBatches(list, sz, label) {
    const N = 10, groups = [];
    for (let i = 0; i < list.length; i += N) groups.push(list.slice(i, i + N));
    let g = 0;
    modal(`<h2>Save ${list.length} photos to your phone</h2><p>Photos are saved ${N} at a time. Tap the button, then choose “Save ${N} Images” (iPhone) or “Save to gallery” (Android).</p>
      <div class="cgprog"><i id="pg"></i></div><p id="pm" class="cgnote"></p><button class="cgb" id="sv" disabled>Getting photos…</button>`, (m, close) => {
      const btn = m.querySelector('#sv'), msg = m.querySelector('#pm'), bar = m.querySelector('#pg');
      const prep = async () => {
        if (g >= groups.length) { msg.textContent = `All ${list.length} photos done. 🎉`; btn.textContent = 'Close'; btn.disabled = false; btn.onclick = close; return; }
        btn.disabled = true; btn.textContent = 'Getting photos…';
        const grp = groups[g];
        let ready = 0;
        try {
          const files = new Array(grp.length); let next = 0;
          const worker = async () => { while (next < grp.length) { const j = next++; const b = await fetchFile(grp[j].id, sz); files[j] = asFile(grp[j], b, sz); ready++; msg.textContent = `Group ${g + 1} of ${groups.length}: ${ready}/${grp.length} ready`; } };
          await Promise.all([worker(), worker(), worker()]);
          btn.disabled = false; btn.textContent = `Save photos ${g * N + 1}–${g * N + grp.length}`;
          btn.onclick = async () => {
            try { await navigator.share({ files }); logDl(files.length); grp.forEach(f => [...blobs.keys()].filter(k => k.startsWith(f.id)).forEach(k => blobs.delete(k))); g++; bar.style.width = Math.round(g / groups.length * 100) + '%'; prep(); }
            catch (e) { if (e.name !== 'AbortError') msg.textContent = 'Your phone said no. Try a smaller group or use a computer.'; }
          };
        } catch (e) { msg.textContent = e.message; btn.disabled = false; btn.textContent = 'Try again'; btn.onclick = prep; }
      };
      prep();
    });
  }
  async function zipAll(list, sz, label) {
    const base = (d.title || 'Gallery').replace(/[^\w\- ]+/g, '').trim() || 'Gallery';
    const PART = 1.5e9; // keep each zip under ~1.5 GB so any computer can open it
    let writer = null;
    if (window.showSaveFilePicker) { try { const h = await window.showSaveFilePicker({ suggestedName: `${base}${label ? ' - ' + label : ''}.zip`, types: [{ description: 'Zip', accept: { 'application/zip': ['.zip'] } }] }); writer = await h.createWritable(); } catch (e) { if (e.name === 'AbortError') return; } }
    let cancelled = false;
    const close = modal(`<h2>Downloading ${list.length} photos</h2><p>${writer ? 'Saving straight to the file you chose.' : 'Your zip downloads when it is ready.'} Keep this page open.</p><div class="cgprog"><i id="pg"></i></div><p id="pm" class="cgnote">Starting…</p><button class="cgskip" id="cx">Cancel</button>`, (m, done) => { m.querySelector('#cx').onclick = () => { cancelled = true; done(); }; });
    const bar = () => document.getElementById('pg'), msg = t => { const x = document.getElementById('pm'); if (x) x.textContent = t; };
    let part = 1, chunks = [], bytes = 0, zip = null, finished = null, split = false;
    const startZip = () => {
      chunks = []; bytes = 0;
      finished = new Promise(res => {
        zip = new Zip((err, chunk, final) => { if (err) return; if (writer) writer.write(chunk); else chunks.push(chunk); if (final) res(); });
      });
    };
    const endZip = async () => { zip.end(); await finished; if (!writer) saveBlob(new Blob(chunks, { type: 'application/zip' }), `${base}${label ? ' - ' + label : ''}${split ? ' (part ' + part + ')' : ''}.zip`); };
    startZip();
    const names = new Set();
    for (let i = 0; i < list.length && !cancelled; i++) {
      const f = list[i];
      msg(`${i + 1} of ${list.length}: ${f.n}`);
      let blob;
      try { blob = await fetchFile(f.id, sz); } catch { msg(`Skipped ${f.n} (could not get it)`); continue; }
      [...blobs.keys()].filter(k => k.startsWith(f.id)).forEach(k => blobs.delete(k));
      if (!writer && bytes + blob.size > PART && bytes > 0) { split = true; await endZip(); part++; startZip(); }
      let nm = fileName(f, sz); while (names.has(nm)) nm = nm.replace(/(\.[^.]+)$/, '_1$1'); names.add(nm);
      const entry = new ZipPassThrough(nm); zip.add(entry);
      entry.push(new Uint8Array(await blob.arrayBuffer()), true);
      bytes += blob.size;
      const b = bar(); if (b) b.style.width = Math.round((i + 1) / list.length * 100) + '%';
    }
    if (cancelled) { try { zip.terminate(); if (writer) await writer.abort(); } catch { /* gone */ } return; }
    await endZip();
    if (writer) await writer.close();
    logDl(list.length); close(); toast('Download finished 🎉');
  }

  /* ---------- prints and frames ---------- */
  const saveCart = () => { localStorage.setItem(key + '-cart', JSON.stringify(cart)); const cc = document.getElementById('cc'); if (cc) cc.textContent = cart.length || ''; };
  const pname = id => (d.products.find(p => p.id === id) || {}).name || '';
  const pprice = id => (d.products.find(p => p.id === id) || {}).price || 0;
  function orderSheet(id) {
    const f = byId.get(id);
    modal(`<h2>Order a print or frame</h2><div class="cgothumb">${img(id, 400, f.n)}<small>${esc(f.n)}</small></div>
      <form id="of"><div class="cgprods">${d.products.map((p, i) => `<label><input type="radio" name="p" value="${esc(p.id)}"${i ? '' : ' checked'}><span><b>${esc(p.name)}</b>${p.desc ? `<small>${esc(p.desc)}</small>` : ''}</span><em>${fmt(p.price)}</em></label>`).join('')}</div>
      <button type="button" class="cgskip" id="rmv">🛋️ See it on your wall</button><div class="cgroom" id="room" hidden><div class="cgwall"><i class="cgart" id="art"></i><svg class="cgsofa" viewBox="0 0 200 60" aria-hidden="true"><path d="M8 22a8 8 0 0 1 16 0v4h152v-4a8 8 0 0 1 16 0v30H8z" fill="#7d6b5d"/><rect x="24" y="8" width="152" height="22" rx="6" fill="#8e7b6c"/><rect x="14" y="52" width="6" height="8" fill="#4a3d33"/><rect x="180" y="52" width="6" height="8" fill="#4a3d33"/></svg></div><small id="rmn"></small></div>
      <label class="cgqty">Quantity <input name="q" type="number" min="1" max="100" value="1" inputmode="numeric"></label><button class="cgb">Add to basket</button></form>`, (m, done) => {
      // Room view (like CloudSpot's wall preview): the print drawn to scale above a 2 m sofa, from the size in the product name.
      const room = () => {
        const p = d.products.find(x => x.id === m.querySelector('#of').p.value) || {}, nm = String(p.name || '');
        const A = { a4: [21, 29.7], a3: [29.7, 42], a2: [42, 59.4], a1: [59.4, 84.1], a0: [84.1, 118.9] };
        let s = null; const k = /\b(a[0-4])\b/i.exec(nm), x = /(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(cm|in|inch|inches|")?/i.exec(nm);
        if (k) s = A[k[1].toLowerCase()]; else if (x) { const u = /cm/i.test(x[3] || '') || (!x[3] && +x[1] > 30) ? 1 : 2.54; s = [+x[1] * u, +x[2] * u]; }
        const r = f.w && f.h ? f.w / f.h : 1.5; if (!s) s = [30, 45];
        let [w, h] = [Math.min(...s), Math.max(...s)]; if (r > 1) [w, h] = [h, w];
        const art = m.querySelector('#art'), wall = m.querySelector('.cgwall'), cm = wall.clientWidth / 300;
        art.style.cssText = `width:${w * cm}px;height:${h * cm}px;background-image:url('${m.querySelector('.cgothumb img').src}')`;
        art.classList.toggle('fr', /frame|canvas/i.test(nm));
        m.querySelector('#rmn').textContent = `${Math.round(w)} × ${Math.round(h)} cm above a 2-metre sofa${k || x ? '' : ' (size not in the product name, so this is a guess)'}`;
      };
      m.querySelector('#rmv').onclick = () => { const r = m.querySelector('#room'); r.hidden = !r.hidden; if (!r.hidden) room(); };
      m.querySelectorAll('[name=p]').forEach(i => i.addEventListener('change', () => { if (!m.querySelector('#room').hidden) room(); }));
      m.querySelector('#of').onsubmit = e => { e.preventDefault(); const p = e.target.p.value, q = Math.max(1, Math.min(100, +e.target.q.value || 1)); const had = cart.find(c => c.id === id && c.p === p); if (had) had.qty += q; else cart.push({ id, p, qty: q }); saveCart(); done(); toast('Added to your basket'); };
    }, 'wide');
  }
  function basket() {
    if (!cart.length) return toast('Your basket is empty. Tap the 🛒 on a photo to order a print or frame.');
    const total = () => cart.reduce((t, c) => t + pprice(c.p) * c.qty, 0);
    const me = d.me || {};
    let cp = null; // { code, off, msg, base }
    const off = () => (cp && cp.base === total() ? cp.off : 0);
    modal(`<h2>Your prints and frames</h2><div id="bl"></div>
      <form id="ckf" class="cgck"><h3>Your details</h3><p class="cgnote">So we can confirm your order, price and delivery with you.</p>
        <input name="name" placeholder="Full name" autocomplete="name" required value="${esc(me.name || st.name || '')}">
        <input name="phone" type="tel" inputmode="tel" placeholder="Phone / WhatsApp" autocomplete="tel" required value="${esc(me.phone || '')}">
        <input name="email" type="email" placeholder="Email (optional)" autocomplete="email" value="${esc(me.email || '')}">
        <div class="cgseg"><label><input type="radio" name="del" value="pickup" checked> Pick up at the studio</label><label><input type="radio" name="del" value="delivery"> Deliver to me</label></div>
        <textarea name="address" rows="2" placeholder="Delivery address / landmark" hidden></textarea>
        <textarea name="notes" rows="2" placeholder="Anything else (frame colour, deadline…)"></textarea>
        <div class="cgseg" style="flex-wrap:nowrap"><input name="coupon" placeholder="Discount code (optional)" autocomplete="off" autocapitalize="characters" style="flex:1"><button type="button" class="cgskip" id="cpb">Apply</button></div><p class="cgnote" id="cpm"></p>
        <button class="cgb" id="ckb">Send order</button><p class="cgerr" id="cke"></p></form>`, (m, done) => {
      const draw = () => {
        m.querySelector('#bl').innerHTML = cart.length ? `<div class="cgcart">${cart.map((c, i) => `<div>${img(c.id, 200)}<span><b>${esc(pname(c.p))}</b><small>${esc((byId.get(c.id) || {}).n || '')}</small></span><input type="number" min="1" max="100" value="${c.qty}" data-q="${i}" aria-label="Quantity"><em>${fmt(pprice(c.p) * c.qty)}</em><button data-x="${i}" aria-label="Remove">${svg('x')}</button></div>`).join('')}</div><p class="cgtot">${off() ? `Subtotal ${fmt(total())} · ${esc(cp.code)} −${fmt(off())} · ` : ''}Total <b>${fmt(total() - off())}</b></p>` : '<p>Your basket is empty.</p>';
        if (cp && cp.base !== total()) { cp = null; const mm = m.querySelector('#cpm'); if (mm) mm.textContent = 'Your basket changed. Apply the code again.'; }
        m.querySelectorAll('[data-q]').forEach(i => i.onchange = () => { cart[+i.dataset.q].qty = Math.max(1, Math.min(100, +i.value || 1)); saveCart(); draw(); });
        m.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { cart.splice(+b.dataset.x, 1); saveCart(); if (!cart.length) done(); else draw(); });
      };
      draw();
      const f = m.querySelector('#ckf');
      m.querySelector('#cpb').onclick = async () => {
        const code = f.coupon.value.trim(), msg = m.querySelector('#cpm'); if (!code) return;
        try {
          const r = await api({ a: 'coupon', code, where: 'prints', amount: total() });
          if (!r.ok) { cp = null; msg.textContent = r.msg; draw(); return; }
          cp = { code: code.toUpperCase(), off: r.off, msg: r.msg, base: total() }; msg.textContent = `${r.msg} applied.`; draw();
        } catch (er) { msg.textContent = er.message; }
      };
      f.querySelectorAll('[name=del]').forEach(r => r.onchange = () => { f.address.hidden = f.del.value !== 'delivery'; });
      f.onsubmit = async e => {
        e.preventDefault(); const b = m.querySelector('#ckb'); b.disabled = true;
        try {
          const r = await api({ a: 'gorder', s: slug, v, pin, items: cart, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), delivery: f.del.value, address: f.address.value.trim(), notes: f.notes.value.trim(), coupon: cp ? cp.code : '' });
          cart.length = 0; saveCart();
          m.querySelector('.cgmb').innerHTML = `<h2>Thank you! 🎉</h2><p>Your order <b>${esc(r.code)}</b> is in. Total <b>${fmt(r.total)}</b>. We will WhatsApp you to confirm the price and when it will be ready.</p>
            ${r.payOn && r.id ? payButton('', r.total) : ''}
            ${r.momo ? `<p class="cgnote">${r.payOn ? 'Or pay' : 'To pay now:'} MoMo <b>${esc(r.momo)}</b>${r.momoName ? ` (${esc(r.momoName)})` : ''}, reference <b>${esc(r.code)}</b>.</p>` : ''}
            ${r.whatsapp ? `<a class="cgb" target="_blank" rel="noopener" href="https://wa.me/${esc(String(r.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(`Hello, I just sent print order ${r.code} from the gallery "${d.title}".`)}">WhatsApp us</a>` : ''}<button class="cgskip" id="okx">Close</button>`;
          m.querySelector('#okx').onclick = done;
          if (r.payOn && r.id) wirePay(m, api, { for: 'order', id: r.id, v });
        } catch (er) { b.disabled = false; m.querySelector('#cke').textContent = er.message; }
      };
    }, 'wide');
  }

  /* ---------- videos: Drive's player; only a watermarked preview until the balance is paid ---------- */
  function videoSheet(i) {
    const x = videos[i]; if (!x) return;
    const full = !!x.id, src = full ? x.id : x.pv;
    const dueTxt = d.dlDue ? `The full video opens as soon as the balance of <b>${fmt(d.dlDue.balance)}</b> is paid.` : '';
    modal(`<h2>${esc(x.n.replace(/\.[^.]+$/, ''))}</h2>
      ${src ? `<div class="cgvplay">${x.po ? `<span class="cgvpo" style="background-image:url('${LH(x.po, 1280)}')"></span>` : ''}<iframe src="${VPLAY(src)}" allow="autoplay; fullscreen" allowfullscreen title="${esc(x.n)}"></iframe>${full ? '' : `<span class="cgvwm" aria-hidden="true">${Array(6).fill(`<i>PREVIEW · ${esc(d.biz.name)}</i>`).join('')}</span>`}</div>`
        : `<div class="cgvplay cglockv">${x.po ? img(x.po, 1280, x.n) : ''}<p>🔒</p></div>`}
      ${full ? `<p class="cgnote">If it says the video is still processing, please try again in a few minutes.</p>` : `<p>${src ? 'This is a short preview. ' : ''}${dueTxt}</p>${d.dlDue && d.dlDue.payid ? payButton('', d.dlDue.balance) : ''}`}
      ${full && d.dl ? `<button class="cgb" id="vdl">${svg('down')} Download video</button>` : ''}<button class="cgskip" id="vx">Close</button>`, (m, done) => {
      m.querySelector('#vx').onclick = done;
      if (!full && d.dlDue && d.dlDue.payid) wirePay(m, api, { for: 'booking', id: d.dlDue.payid, part: 'balance' });
      const b = m.querySelector('#vdl');
      if (b) b.onclick = () => okPin(() => { const a = document.createElement('a'); a.href = VDL(x.id); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); logDl(1); toast('Your download is starting…'); });
    }, 'wide');
  }

  /* ---------- photobook requests: pick a book, use the favourites, choose the cover ---------- */
  function bookSheet() {
    const chosen = d.favs ? all.filter(x => favs.has(x.id)) : all;
    if (!chosen.length) return toast(`Tap the ♥ on the photos you want in your book first, then come back here.`);
    const me = d.me || {};
    let book = books[0], cover = chosen[0].id;
    modal(`<h2>Make a photobook</h2><p>Your ${chosen.length} ${d.favs ? (d.sel ? 'chosen' : 'favourite') : ''} photo${chosen.length === 1 ? '' : 's'} go into the book. ${d.favs ? 'Change them with the ♥ on each photo.' : ''}</p>
      <form id="bkf" class="cgck"><div class="cgprods">${books.map((b, i) => `<label><input type="radio" name="b" value="${esc(b.id)}"${i ? '' : ' checked'}><span><b>${esc(b.name)}</b><small>${[b.desc, b.inc ? `${b.inc} photos included${b.extra ? `, then ${fmt(b.extra)} each` : ''}` : ''].filter(Boolean).map(esc).join(' · ')}</small></span><em>${fmt(b.price)}</em></label>`).join('')}</div>
        <p class="cgtot" id="bkp"></p>
        <h3>Cover photo</h3><p class="cgnote">Tap the photo you want on the cover.</p>
        <div class="cgbkc">${chosen.map(x => `<button type="button" data-cv="${x.id}" aria-pressed="${x.id === cover}" aria-label="Use ${esc(x.n)} as the cover">${img(x.id, 200, x.n)}</button>`).join('')}</div>
        <input name="text" maxlength="120" placeholder="Words on the cover (optional), e.g. Ama & Kofi · 2026">
        <h3>Your details</h3>
        <input name="name" placeholder="Full name" autocomplete="name" required value="${esc(me.name || st.name || '')}">
        <input name="phone" type="tel" inputmode="tel" placeholder="Phone / WhatsApp" autocomplete="tel" required value="${esc(me.phone || '')}">
        <input name="email" type="email" placeholder="Email (optional)" autocomplete="email" value="${esc(me.email || '')}">
        <div class="cgseg"><label><input type="radio" name="del" value="pickup" checked> Pick up at the studio</label><label><input type="radio" name="del" value="delivery"> Deliver to me</label></div>
        <textarea name="address" rows="2" placeholder="Delivery address / landmark" hidden></textarea>
        <textarea name="notes" rows="2" placeholder="Anything else (photo order, colours, deadline…)"></textarea>
        <button class="cgb" id="bks">Send photobook request</button><p class="cgerr" id="bke"></p></form>`, (m, done) => {
      const f = m.querySelector('#bkf');
      const paint = () => {
        const pr = bookPrice(book, chosen.length);
        m.querySelector('#bkp').innerHTML = pr.ok ? `${chosen.length} photos${pr.over ? ` (${pr.over} extra)` : ''} · Total <b>${fmt(pr.total)}</b>` : `<span class="cgerr">${esc(pr.msg)}</span>`;
        m.querySelector('#bks').disabled = !pr.ok;
      };
      paint();
      f.querySelectorAll('[name=b]').forEach(r => r.onchange = () => { book = books.find(b => b.id === r.value); paint(); });
      m.querySelectorAll('[data-cv]').forEach(b => b.onclick = () => { cover = b.dataset.cv; m.querySelectorAll('[data-cv]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
      f.querySelectorAll('[name=del]').forEach(r => r.onchange = () => { f.address.hidden = f.del.value !== 'delivery'; });
      f.onsubmit = async e => {
        e.preventDefault(); const b = m.querySelector('#bks'); b.disabled = true;
        try {
          const r = await api({ a: 'gbook', s: slug, v, pin, book: book.id, ids: chosen.map(x => x.id), cover, text: f.text.value.trim(), name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), delivery: f.del.value, address: f.address.value.trim(), notes: f.notes.value.trim() });
          m.querySelector('.cgmb').innerHTML = `<h2>Thank you! 📖</h2><p>Your photobook request <b>${esc(r.code)}</b> is in: ${esc(book.name)} with ${chosen.length} photos. Total <b>${fmt(r.total)}</b>. We will WhatsApp you to go through the design and when it will be ready.</p>
            ${r.payOn && r.id ? payButton('', r.total) : ''}
            ${r.momo ? `<p class="cgnote">${r.payOn ? 'Or pay' : 'To pay now:'} MoMo <b>${esc(r.momo)}</b>${r.momoName ? ` (${esc(r.momoName)})` : ''}, reference <b>${esc(r.code)}</b>.</p>` : ''}
            ${r.whatsapp ? `<a class="cgb" target="_blank" rel="noopener" href="https://wa.me/${esc(String(r.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(`Hello, I just sent photobook request ${r.code} from the gallery "${d.title}".`)}">WhatsApp us</a>` : ''}<button class="cgskip" id="okx">Close</button>`;
          m.querySelector('#okx').onclick = done;
          if (r.payOn && r.id) wirePay(m, api, { for: 'order', id: r.id, v });
        } catch (er) { b.disabled = false; m.querySelector('#bke').textContent = er.message; }
      };
    }, 'wide');
  }

  /* ---------- reviews: anyone with the link may leave their own ---------- */
  function reviewSheet(start = 0) {
    let r = start, sent = Promise.resolve();
    const tags = new Set();
    modal(`<h2>Rate ${esc(d.biz.name)}</h2><p>How happy are you with the photos?</p><div class="rate" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(i => `<button role="radio" aria-checked="${i === r}" class="${i <= r ? 'on' : ''}" aria-label="${i} star${i > 1 ? 's' : ''}" data-r="${i}">${STAR}</button>`).join('')}</div>
      <div id="more" ${r ? '' : 'hidden'}><div class="rvt pick2">${REVIEW_TAGS.map(t => `<button type="button" aria-pressed="false" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <form id="rtf"><textarea name="t" rows="3" placeholder="A few words (optional)"></textarea><input name="n" placeholder="Your name" value="${esc(st.name)}"><button class="cgb">Send review</button><p class="cgerr" id="rte"></p></form></div>
      <button class="cgskip" data-skip>${r ? 'Close' : 'Skip'}</button>`, (m, done) => {
      m.querySelector('[data-skip]').onclick = () => { localStorage.setItem(key + '-rated', localStorage.getItem(key + '-rated') || 'skip'); done(); };
      m.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
        r = +b.dataset.r;
        m.querySelectorAll('[data-r]').forEach(x => { x.classList.toggle('on', +x.dataset.r <= r); x.setAttribute('aria-checked', +x.dataset.r === r); });
        m.querySelector('#more').hidden = false;
        localStorage.setItem(key + '-rated', String(r));
        sent = sent.then(() => api({ a: 'grate', s: slug, v, pin, rating: r, name: st.name })).catch(() => {});
      });
      m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; tags.has(t) ? tags.delete(t) : tags.add(t); b.setAttribute('aria-pressed', tags.has(t)); });
      m.querySelector('#rtf').onsubmit = async e => {
        e.preventDefault(); if (!r) return;
        const name = e.target.n.value.trim(); if (name) { st.name = name; localStorage.setItem('jsg-name', name); }
        try { await sent; await api({ a: 'grate', s: slug, v, pin, rating: r, text: e.target.t.value.trim(), tags: [...tags], name }); m.querySelector('.cgmb').innerHTML = '<h2>Thank you! 💜</h2><p>Your review means a lot to the team.</p>'; setTimeout(done, 1600); }
        catch (er) { m.querySelector('#rte').textContent = er.message; }
      };
    });
  }

  /* ---------- photo opens (sent in small batches, for the studio's analytics) ---------- */
  let seenQ = [];
  const flushSeen = () => { if (!seenQ.length) return; const ids = seenQ; seenQ = []; api({ a: 'gview', s: slug, v, pin, ids }).catch(() => {}); };
  setInterval(flushSeen, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushSeen(); });

  /* ---------- lightbox and slideshow ---------- */
  let lb = null;
  function lightbox(i, play = false) {
    const list = shown(); let at = i, timer = null, cmp = null, pinMode = false;
    const box = document.createElement('div'); box.className = 'cglb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    document.body.appendChild(box); document.body.style.overflow = 'hidden';
    const stop = () => { clearInterval(timer); timer = null; };
    const close = () => { stop(); box.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); lb = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    const go = n => { at = (n + list.length) % list.length; paint(); };
    const paint = () => {
      const x = list[at];
      if (seenQ[seenQ.length - 1] !== x.id) seenQ.push(x.id);
      const one = (y, tag = '') => `<div class="cglbw" data-id="${y.id}">${tag}<img alt="${esc(y.n)}" draggable="false" src="${LH(y.id, cmp ? 1600 : 2400)}" onerror="this.onerror=null;this.src='${TH(y.id, 1600)}'">${wmark}${proofMark(y.n)}${(pins[y.id] || []).map((p, k) => `<i class="cgpin" style="left:${p.x}%;top:${p.y}%" title="${esc(p.t)}">${k + 1}</i>`).join('')}</div>`;
      const cy = cmp && byId.get(cmp) && cmp !== x.id ? byId.get(cmp) : null;
      box.innerHTML = `<div class="cglbt"><span>${at + 1} / ${list.length}${d.favs ? ` · ♥ ${favs.size}${d.sel && d.sel.max ? ` of ${d.sel.max}` : ''}` : ''}</span><small>${esc(x.n)}</small><span class="cgic">
          ${d.favs ? `<button data-h class="${favs.has(x.id) ? 'on' : ''}" aria-label="Favourite">${svg('heart', favs.has(x.id))}</button>` : ''}
          ${d.favs && d.comments ? `<button data-nt class="${notes[x.id] ? 'on' : ''}" aria-label="Add a note">${svg('note')}</button>` : ''}
          ${d.shop ? `<button data-o aria-label="Order a print">${svg('cart')}</button>` : ''}
          ${canDl(x.id) ? `<button data-d aria-label="Download">${svg('down')}</button>` : sale ? '<button data-buy class="cgbuyb" aria-label="Buy this photo">GH₵</button>' : ''}
          ${d.favs && d.comments && !selSent ? `<button data-pin class="${pinMode ? 'on' : ''}" aria-label="Point to a spot" title="Point to a spot on the photo">📍</button>` : ''}
          ${list.length > 1 ? `<button data-cmp class="${cmp ? 'on' : ''}" aria-label="Compare two photos" title="Compare side by side">⧉</button>` : ''}
          <button data-pl aria-label="${timer ? 'Pause' : 'Slideshow'}">${svg(timer ? 'pause' : 'play')}</button><button data-ask aria-label="Ask us about this photo" title="Ask us about this photo">${svg('msg')}</button><button data-x aria-label="Close">${svg('x')}</button></span></div>
        <div class="cglbi${cy ? ' cmp' : ''}${pinMode ? ' pinning' : ''}">${cy ? one(cy, `<b class="cgcmpt">${esc(cy.n)}${favs.has(cy.id) ? ' ♥' : ''}${selSent || !d.favs ? '' : ` <button data-h2="${cy.id}">${favs.has(cy.id) ? 'Unchoose' : 'Choose this one'}</button>`}</b>`) + one(x, `<b class="cgcmpt">${esc(x.n)}${favs.has(x.id) ? ' ♥' : ''}</b>`) : one(x)}</div>
        ${pinMode ? '<p class="cglbn">Tap the spot on the photo you want to tell us about.</p>' : cmp && !cy ? '<p class="cglbn">Now go to the other photo with the arrows to see them side by side.</p>' : ''}
        ${notes[x.id] ? `<p class="cglbn">📝 ${esc(notes[x.id])}</p>` : ''}
        ${(pins[x.id] || []).length ? `<p class="cglbn">${pins[x.id].map((p, k) => `<b>${k + 1}</b> ${esc(p.t)}`).join(' · ')} <button class="cglk" data-unpin>Clear spots</button></p>` : ''}
        <button class="cgnav l" data-p aria-label="Previous">${svg('l')}</button><button class="cgnav r" data-n aria-label="Next">${svg('r')}</button>`;
      box.querySelector('[data-x]').onclick = close;
      box.querySelector('[data-ask]').onclick = () => window.__cgAsk && window.__cgAsk(x.n);
      const q = s => box.querySelector(s);
      if (q('[data-h]')) q('[data-h]').onclick = () => toggleFav(x.id);
      if (q('[data-nt]')) q('[data-nt]').onclick = () => noteSheet(x.id);
      if (q('[data-o]')) q('[data-o]').onclick = () => orderSheet(x.id);
      if (q('[data-d]')) q('[data-d]').onclick = () => downloadOne(x.id);
      if (q('[data-buy]')) q('[data-buy]').onclick = () => buySheet(x.id);
      if (q('[data-cmp]')) q('[data-cmp]').onclick = () => { cmp = cmp ? null : x.id; paint(); };
      if (q('[data-h2]')) q('[data-h2]').onclick = e => { e.stopPropagation(); toggleFav(q('[data-h2]').dataset.h2); };
      if (q('[data-pin]')) q('[data-pin]').onclick = () => { pinMode = !pinMode; paint(); };
      if (q('[data-unpin]')) q('[data-unpin]').onclick = () => { delete pins[x.id]; pushFavs(); paint(); drawGrid(); };
      if (pinMode) box.querySelectorAll('.cglbw img').forEach(im => im.onclick = e => {
        const r = im.getBoundingClientRect(), id = im.parentElement.dataset.id;
        const px = Math.round((e.clientX - r.left) / r.width * 1000) / 10, py = Math.round((e.clientY - r.top) / r.height * 1000) / 10;
        askName(() => modal(`<h2>What should we change here?</h2><form id="pnf"><input name="t" placeholder="e.g. remove this sign, fix the hair" maxlength="200" required><button class="cgb">Save</button></form>`, (m, done) => {
          m.querySelector('#pnf').onsubmit = ev => { ev.preventDefault(); const t = ev.target.t.value.trim(); if (!t) return; pins[id] = [...(pins[id] || []), { x: px, y: py, t }].slice(0, 20); if (d.favs && !favs.has(id) && !selSent && !(limit && favs.size >= limit)) favs.add(id); pushFavs(); pinMode = false; done(); paint(); drawGrid(); toast('Spot saved'); };
        }));
      });
      q('[data-pl]').onclick = () => { if (timer) stop(); else start(); paint(); };
      q('[data-p]').onclick = () => go(at - 1);
      q('[data-n]').onclick = () => go(at + 1);
      [at - 1, at + 1].forEach(j => { const y = list[(j + list.length) % list.length]; if (y) new Image().src = LH(y.id, 2400); });
      if (d.dl && canShareFiles() && sizes.length === 1) fetchFile(x.id, sizes[0]).catch(() => {}); // ready for "Save to Photos"
    };
    const start = () => { stop(); timer = setInterval(() => go(at + 1), 4000); if (box.requestFullscreen && !document.fullscreenElement) box.requestFullscreen().catch(() => {}); };
    // Desktop shortcuts: arrows move, P / F / Enter choose the photo, space plays the slideshow.
    const onKey = e => { if (document.querySelector('.cgm')) return; if (d.favs && ['p', 'P', 'f', 'F', 'Enter'].includes(e.key)) { e.preventDefault(); toggleFav(list[at].id); return; } if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') go(at - 1); if (e.key === 'ArrowRight') go(at + 1); if (e.key === ' ') { e.preventDefault(); timer ? stop() : start(); paint(); } };
    document.addEventListener('keydown', onKey);
    let sx = null;
    box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (dx > 50) go(at - 1); else if (dx < -50) go(at + 1); });
    if (play) start();
    paint();
    lb = { paint };
  }

  /* ---------- wire up ---------- */
  const $ = id => document.getElementById(id);
  // Background music: browsers only allow sound after a tap, so it starts with "View gallery" (or the ♪ button).
  let audio = null;
  const music = on => {
    if (!d.music) return;
    if (!audio) { audio = new Audio(d.music); audio.loop = true; audio.volume = 0.35; }
    if (on) audio.play().catch(() => {}); else audio.pause();
    const b = $('mu'); if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.style.opacity = on ? 1 : 0.55; }
    sessionStorage.setItem('jsg-mu', on ? '1' : '0');
  };
  if ($('mu')) { $('mu').style.opacity = 0.55; $('mu').onclick = () => music(!(audio && !audio.paused)); }
  $('vg').onclick = () => { $('bar').scrollIntoView({ behavior: 'smooth' }); if (sessionStorage.getItem('jsg-mu') !== '0') music(true); };
  document.querySelectorAll('#sets [data-s]').forEach(b => b.onclick = () => { st.set = +b.dataset.s; st.only = false; drawGrid(); });
  if ($('fm')) $('fm').onclick = () => modal(`<h2>Find my photos</h2><p>Take a selfie and we show the photos you are in.</p>
      <p class="cgsmall">Your selfie stays on this phone. Only a face shape (numbers, not a picture) is compared with the gallery, and it is not kept.</p>
      <label class="cgb">📷 Take a selfie<input type="file" accept="image/*" capture="user" hidden id="fsf"></label>
      <label class="cgb cgb2">Choose a photo of me<input type="file" accept="image/*" hidden id="fsf2"></label><p class="cgerr" id="fse"></p>`, (m, done) => {
    const go = async file => {
      if (!file) return;
      const er = m.querySelector('#fse'); m.querySelectorAll('label').forEach(l => l.classList.add('dis'));
      er.textContent = 'Getting ready… the first time takes a few seconds.';
      try {
        const { selfieFace } = await import('./faces.js');
        er.textContent = 'Looking for your face…';
        const fp = await selfieFace(file);
        if (!fp) throw new Error('We could not see a face. Please try again in good light, facing the camera.');
        const r = await api({ a: 'gface', s: slug, v, pin, d: fp });
        faceIds = new Set(r.ids || []); st.set = -1; st.only = false;
        const t = $('fmset'); if (t) { t.hidden = false; t.textContent = `🤳 My photos (${faceIds.size})`; }
        done(); drawGrid(); grid.scrollIntoView({ behavior: 'smooth' });
        toast(faceIds.size ? `We found you in ${faceIds.size} photo${faceIds.size === 1 ? '' : 's'}` : 'No photos found. Try another selfie.');
        if (faceIds.size && d.dl) { const b = document.createElement('button'); b.className = 'cgb cgfavdl'; b.textContent = `${isPhone() ? 'Save' : 'Download'} my ${faceIds.size} photos`; b.onclick = () => downloadMany(all.filter(x => faceIds.has(x.id)), 'My photos'); grid.prepend(b); }
      } catch (x) { er.textContent = x.message; m.querySelectorAll('label').forEach(l => l.classList.remove('dis')); }
    };
    m.querySelector('#fsf').onchange = e => go(e.target.files[0]);
    m.querySelector('#fsf2').onchange = e => go(e.target.files[0]);
  });
  if ($('buyall')) $('buyall').onclick = () => buySheet(null);
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => videoSheet(+b.dataset.v));
  if ($('bk')) $('bk').onclick = () => askName(bookSheet);
  if ($('rl')) $('rl').onclick = () => clientReel(d, all.filter(x => canDl(x.id) && !x.v), favs);
  if ($('dfv')) $('dfv').onclick = () => { const list = all.filter(x => favs.has(x.id) && canDl(x.id)); if (list.length) downloadMany(list, 'Favourites'); };
  if ($('fo')) $('fo').onclick = () => { st.only = !st.only; st.not = false; drawGrid(); if (st.only && favs.size && d.dl) { /* offer to download favourites */ const b = document.createElement('button'); b.className = 'cgb cgfavdl'; b.textContent = `Download my ${favs.size} favourites`; b.onclick = () => downloadMany(all.filter(x => favs.has(x.id)), 'Favourites'); grid.prepend(b); } };
  if ($('ct')) $('ct').onclick = basket;
  if ($('ss')) $('ss').onclick = () => lightbox(0, true);
  /* Ask the studio (like CloudSpot's "Alert photographer"): goes to the team's follow-ups and an SMS to the studio. */
  const askSheet = (photo = '') => modal(`<h2>Ask us something</h2><p>A photo missing, an edit you'd like, a question? We'll get back to you.</p>
    <form id="askf">${photo ? `<p class="cgsmall">About photo <b>${esc(photo)}</b></p>` : ''}<select name="k" aria-label="What is it about?"><option value="question">A question or a message</option><option value="edits"${photo ? ' selected' : ''}>I'd like an edit</option><option value="feedback">Feedback</option></select><textarea name="m" rows="4" maxlength="600" required placeholder="Your message"></textarea>
    <input name="n" placeholder="Your name" autocomplete="name" value="${esc((d.me || {}).name || st.name || '')}"><input name="p" type="tel" placeholder="Phone or WhatsApp (so we can reply)" autocomplete="tel" value="${esc((d.me || {}).phone || '')}">
    <button class="cgb">Send</button></form>`, (m, done) => {
    m.querySelector('#askf').onsubmit = async e => {
      e.preventDefault(); const f = e.target, b = f.querySelector('button'); b.disabled = true;
      try { await api({ a: 'gask', s: slug, v, pin, msg: f.m.value.trim(), name: f.n.value.trim(), phone: f.p.value.trim(), photo, kind: f.k.value }); done(); toast('Sent. We will get back to you soon.'); }
      catch (er) { b.disabled = false; toast(er.message); }
    };
  });
  window.__cgAsk = askSheet;
  [$('ask'), $('ask2')].forEach(b => b && (b.onclick = e => { e.preventDefault(); askSheet(); }));
  [$('rv'), $('rv2')].forEach(b => b && (b.onclick = e => { e.preventDefault(); reviewSheet(+localStorage.getItem(key + '-rated') || 0); }));
  if ($('sh')) $('sh').onclick = async () => {
    const u = location.href.split('?')[0];
    const logShare = how => api({ a: 'gshare', s: slug, v, pin, how }).catch(() => {});
    if (navigator.share) { try { await navigator.share({ title: d.title, url: u }); logShare('share'); } catch { /* closed */ } return; }
    try { await navigator.clipboard.writeText(u); toast('Link copied'); logShare('copy'); } catch { askText('Gallery link', u); logShare('copy'); }
  };
  [$('da'), $('da2')].forEach(b => b && (b.onclick = () => downloadMany(all, '')));
  drawGrid();

  // "Rate us" pop-up, like Pixo: once per person, after a little look around
  if (d.ask && !localStorage.getItem(key + '-rated')) setTimeout(() => { if (!document.querySelector('.cgm,.cglb')) reviewSheet(0); }, 9000);
}
