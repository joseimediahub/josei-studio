// Public pages (no sign-in), in the style of the Pixo portfolio George likes:
//   #portfolio      albums with cover photos, client reviews, Book and Pay buttons
//   #book           online booking with the 2026 packages and prices
//   #review/<job>   a client rates their session (stars, tags, a few words)
// They talk to one edge function, studio-public, which only ever returns what is meant to be public.
import { CAT26, SLOTS } from './catalog.js';
import { getConfig } from './store.js';
import { esc, fmt, coverBg } from './ui.js';
import { REVIEW_TAGS } from './model.js';
import { todayISO, addDays, num } from './logic.js';

async function api(body) {
  const c = getConfig();
  if (!c) throw new Error('This page is not connected yet.');
  const r = await fetch(c.url + '/functions/v1/studio-public', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again or WhatsApp us.');
  return j;
}

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .7-5.3 4.7 1.6 7-6.3-3.8L5.7 21l1.6-7L2 9.2l7-.7z"/></svg>';
export function starsHTML(n) {
  const v = num(n);
  return `<span class="stars" role="img" aria-label="${v ? v.toFixed(1) : 0} out of 5 stars">${[1, 2, 3, 4, 5].map(i => `<i class="${v >= i ? 'on' : v >= i - 0.5 ? 'half' : ''}">${STAR}</i>`).join('')}</span>`;
}
const ini = n => String(n || '?').replace(/[^\p{L}\s&]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '★';
export function reviewCard(r) {
  const tags = (Array.isArray(r.tags) ? r.tags : String(r.tags || '').split(',')).map(s => s.trim()).filter(Boolean);
  return `<article class="rv"><div class="rvh"><span class="rva">${esc(ini(r.name))}</span><div><b>${esc(r.name || 'Client')}</b>${starsHTML(r.rating)}</div></div>
    ${r.text ? `<p class="rvq">“${esc(r.text)}”</p>` : ''}${tags.length ? `<div class="rvt">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    ${r.projects || r.since ? `<p class="rvf">${r.projects ? `${r.projects} project${r.projects === 1 ? '' : 's'} with jOsei Media` : ''}${r.projects && r.since ? ' · ' : ''}${r.since ? 'Client since ' + esc(r.since) : ''}</p>` : ''}</article>`;
}

export function publicPage(root) {
  document.documentElement.dataset.theme = 'light';
  const route = () => {
    const [p, id] = location.hash.replace('#', '').split('/');
    if (p === 'g') { root.innerHTML = '<div class="cg" id="pub"><p class="cgempty">Loading your photos…</p></div>'; return galleryPage(document.getElementById('pub'), id); }
    root.innerHTML = '<div class="pubbg"><div class="pub" id="pub"><p class="empty">Loading…</p></div></div>';
    const el = document.getElementById('pub');
    if (p === 'review') return reviewPage(el, id);
    if (p === 'portfolio') return portfolio(el);
    return booking(el);
  };
  window.addEventListener('hashchange', route);
  route();
}

/* ---------- portfolio ---------- */
async function portfolio(el) {
  let d;
  try { d = await api({ a: 'portfolio' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const b = d.biz || {};
  const wa = b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '';
  const art = i => ['linear-gradient(135deg,#4a0154,#c9a227)', 'linear-gradient(135deg,#1b2a4a,#6d1f7c)', 'linear-gradient(135deg,#b10303,#4a0154)', 'linear-gradient(135deg,#6d1f7c,#2f5fd0)'][i % 4];
  el.innerHTML = `<div class="ptop"><span class="row">${b.email ? `<a class="pico" href="mailto:${esc(b.email)}" aria-label="Email">✉</a>` : ''}${wa ? `<a class="pico" href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp">☏</a>` : ''}</span>${b.momo ? `<button class="ppay" id="pay">Pay</button>` : ''}</div>
    <img class="lhd" src="./letterhead.png" alt="${esc(b.name || 'jOsei Media')}">
    <h1 class="ptitle">${esc((b.name || 'jOsei Media Hub').toUpperCase())}</h1>
    ${b.intro ? `<p class="pintro">${esc(b.intro)}</p>` : ''}
    ${d.albums && d.albums.length ? `<div class="palb">${d.albums.map((a, i) => `<a class="gcard pa" ${a.link ? `href="${esc(a.link)}" target="_blank" rel="noopener"` : ''}><span class="gimg" style="background:${esc(coverBg(a.cover, art(i)))}"><em>›</em><span>${esc(a.title)}</span></span></a>`).join('')}</div>` : ''}
    <section class="prev"><h2>What our clients say</h2>
      ${d.count ? `<div class="pscore"><b>${num(d.avg).toFixed(1)}</b>${starsHTML(d.avg)}<small>${d.count} review${d.count === 1 ? '' : 's'}</small></div>
      <div class="rvs">${d.reviews.map(reviewCard).join('')}</div>` : '<p class="empty">Reviews are on their way.</p>'}</section>
    <section class="pcta"><h2>Ready for photos you'll love?</h2><p>${d.projects ? `${d.projects}+ projects delivered. ` : ''}Yours could be next.</p><a class="btn pri" href="#book">Book your session</a></section>
    <p class="pfoot">${esc([b.address, b.phones].filter(Boolean).join(' · '))}</p>`;
  const pay = document.getElementById('pay');
  if (pay) pay.onclick = () => { pay.outerHTML = `<div class="ppayd"><b>Pay with Mobile Money</b><span>${esc(b.momo)}</span><small>${esc(b.momoName || '')}</small><small>Use your booking number as the reference.</small></div>`; };
}

/* ---------- online booking ---------- */
function booking(el) {
  const st = { cat: null, pk: null, add: new Set() };
  const draw = () => {
    const c = st.cat, p = c && st.pk !== null ? c.pk[st.pk] : null;
    const addSum = c ? [...st.add].reduce((s, i) => s + num(c.add[i][1]), 0) : 0;
    const total = p ? num(p[1]) + addSum : 0, dep = c ? c.dep : 0.7;
    el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><h1 class="ptitle" style="font-size:26px">Book a session</h1><p class="pintro">Choose what you'd like, pick a date, and we'll confirm on WhatsApp.</p>
      <div class="card"><h2 class="mb">1. What are we shooting?</h2><div class="pkgs">${CAT26.map(k => `<button class="pkg" data-cat="${k.key}" aria-pressed="${c && c.key === k.key}"><b>${esc(k.label)}</b><small>from ${fmt(Math.min(...k.pk.map(x => num(x[1]))))}</small></button>`).join('')}</div></div>
      ${c ? `<div class="card"><h2 class="mb">2. Choose a package</h2><div class="pkgs">${c.pk.map((x, i) => `<button class="pkg" data-pk="${i}" aria-pressed="${st.pk === i}"><b>${esc(x[0].split(': ').pop())}${x[3] ? ` <em class="chip c-purple">${esc(x[3])}</em>` : ''}</b><span>${fmt(x[1])}</span><small>${esc(x[2])}</small></button>`).join('')}</div>
        ${c.add && c.add.length ? `<h2 class="mb" style="margin-top:16px">Add-ons (optional)</h2><div class="pkgs">${c.add.map((x, i) => `<button class="pkg" data-add="${i}" aria-pressed="${st.add.has(i)}"><b>${esc(x[0])}</b><span>${num(x[1]) ? '+ ' + fmt(x[1]) : 'Ask us'}</span></button>`).join('')}</div>` : ''}</div>` : ''}
      ${p ? `<div class="card"><h2 class="mb">3. Your details</h2><form class="form" id="bf">
        <label class="fld"><span>Your name <b class="req">*</b></span><input name="name" required autocomplete="name"></label>
        <label class="fld"><span>Phone / WhatsApp <b class="req">*</b></span><input name="phone" type="tel" inputmode="tel" required autocomplete="tel"></label>
        <label class="fld"><span>Email</span><input name="email" type="email" autocomplete="email"></label>
        <label class="fld"><span>Preferred date <b class="req">*</b></span><input name="date" type="date" min="${addDays(todayISO(), 1)}" required></label>
        <label class="fld"><span>Time of day</span><select name="slot">${SLOTS.map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
        <label class="fld"><span>Location</span><input name="loc" placeholder="Studio, home, venue…"></label>
        ${c.express ? `<label class="fld"><span>Need it fast?</span><select name="express"><option value="">Standard delivery</option><option value="48h">Within 48 hours (+ fee)</option><option value="24h">Within 24 hours (+ fee)</option></select></label>` : ''}
        ${(c.q || []).map((q, i) => `<label class="fld wide"><span>${esc(q[1])}</span><input name="q${i}"></label>`).join('')}
        <label class="fld wide"><span>Anything else we should know?</span><textarea name="notes" rows="3"></textarea></label>
        <div class="calc">Estimate: <b>${fmt(total)}</b>${dep > 0 && dep < 1 ? ` · ${Math.round(dep * 100)}% deposit (${fmt(total * dep)}) confirms your date` : ''}. We'll confirm the final price with you.</div>
        <button class="btn pri" style="grid-column:1/-1" id="go">Send booking request</button><p class="hint" id="err" style="grid-column:1/-1;color:var(--red)"></p></form></div>` : ''}
      <p class="pfoot"><a href="#portfolio">See our work and reviews</a></p>`;
    el.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { st.cat = CAT26.find(k => k.key === b.dataset.cat); st.pk = null; st.add.clear(); draw(); });
    el.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { st.pk = +b.dataset.pk; draw(); document.getElementById('bf') && document.getElementById('bf').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const i = +b.dataset.add; st.add.has(i) ? st.add.delete(i) : st.add.add(i); draw(); });
    const f = document.getElementById('bf');
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const v = k => (f.elements[k] ? f.elements[k].value.trim() : '');
      if (!v('name') || String(v('phone')).replace(/\D/g, '').length < 9 || !v('date')) { document.getElementById('err').textContent = 'Please add your name, a phone number and a date.'; return; }
      const btn = document.getElementById('go'); btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const r = await api({ a: 'enquiry', cat: c.key, pk: st.pk, add: [...st.add], name: v('name'), phone: v('phone'), email: v('email'), date: v('date'), slot: v('slot'), loc: v('loc'), express: v('express'), notes: v('notes'), answers: (c.q || []).map((q, i) => [q[1], v('q' + i)]) });
        el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><div class="card" style="text-align:center"><h1 class="ptitle" style="font-size:24px">Thank you, ${esc(v('name').split(' ')[0])}! 🎉</h1>
          <p>Your request <b>${esc(r.code)}</b> is in. We'll WhatsApp you shortly to confirm the date and price.</p>${r.whatsapp ? `<a class="btn wa" href="https://wa.me/${esc(String(r.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(`Hello jOsei Media, I just sent booking request ${r.code}.`)}" target="_blank" rel="noopener">Chat with us on WhatsApp</a>` : ''}</div>`;
      } catch (er) { btn.disabled = false; btn.textContent = 'Send booking request'; document.getElementById('err').textContent = er.message; }
    };
  };
  draw();
}

/* ---------- leave a review ---------- */
async function reviewPage(el, jobId) {
  let d;
  try { d = await api({ a: 'job', j: jobId }); } catch (e) { el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><div class="card"><p>${esc(e.message)}</p></div>`; return; }
  const st = { rating: 0, tags: new Set() };
  const draw = () => {
    el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><div class="card">
      <h1 class="ptitle" style="font-size:24px">How did we do${d.first ? ', ' + esc(d.first) : ''}?</h1><p class="pintro">${d.service ? `Your ${esc(d.service)}` : 'Your session'} with jOsei Media${d.done ? '. Thank you, we already have your review; sending again will update it.' : ''}</p>
      <div class="rate" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(i => `<button role="radio" aria-checked="${st.rating === i}" aria-label="${i} star${i > 1 ? 's' : ''}" data-r="${i}" class="${st.rating >= i ? 'on' : ''}">${STAR}</button>`).join('')}</div>
      <p class="sub" style="text-align:center;margin-bottom:12px">What stood out?</p><div class="rvt pick2">${REVIEW_TAGS.map(t => `<button aria-pressed="${st.tags.has(t)}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <form class="form" id="rf" style="margin-top:14px"><label class="fld wide"><span>A few words (optional)</span><textarea name="text" rows="4"></textarea></label>
      <label class="fld wide"><span>Name to show</span><input name="name" value="${esc(d.name || '')}"></label>
      <button class="btn pri" style="grid-column:1/-1" id="go">Send review</button><p class="hint" id="err" style="grid-column:1/-1;color:var(--red)"></p></form></div>`;
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { keep(); st.rating = +b.dataset.r; draw(); });
    el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { keep(); st.tags.has(b.dataset.t) ? st.tags.delete(b.dataset.t) : st.tags.add(b.dataset.t); draw(); });
    const f = document.getElementById('rf');
    if (st.text !== undefined) { f.elements.text.value = st.text; f.elements.name.value = st.name; }
    f.onsubmit = async e => {
      e.preventDefault();
      if (!st.rating) { document.getElementById('err').textContent = 'Tap the stars to give a rating.'; return; }
      const btn = document.getElementById('go'); btn.disabled = true;
      try {
        await api({ a: 'review', j: jobId, rating: st.rating, tags: [...st.tags], text: f.elements.text.value.trim(), name: f.elements.name.value.trim() });
        el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><div class="card" style="text-align:center"><h1 class="ptitle" style="font-size:24px">Thank you! 💜</h1><p>Your review means a lot to the team.</p><a class="btn" href="#portfolio">See our portfolio</a></div>`;
      } catch (er) { btn.disabled = false; document.getElementById('err').textContent = er.message; }
    };
  };
  const keep = () => { const f = document.getElementById('rf'); if (f) { st.text = f.elements.text.value; st.name = f.elements.name.value; } };
  draw();
}

/* ---------- client gallery: #g/<code> (Pixo style) ---------- */
const LH = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
const TH = (id, w) => `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`;
const DL = id => `https://drive.google.com/uc?export=download&id=${id}`;
const img = (id, w, alt = '') => `<img loading="lazy" decoding="async" alt="${esc(alt)}" src="${LH(id, w)}" onerror="this.onerror=null;this.src='${TH(id, w)}'">`;
const ICO = {
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  down: 'M12 3v12M7 10l5 5 5-5M5 21h14', share: 'M4 12v8h16v-8M12 3v13M7 8l5-5 5 5', x: 'M18 6L6 18M6 6l12 12',
  l: 'M15 18l-6-6 6-6', r: 'M9 18l6-6-6-6', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
};
const svg = (k, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
const visitor = () => { let v = localStorage.getItem('jsg-v'); if (!v) { v = crypto.randomUUID(); localStorage.setItem('jsg-v', v); } return v; };

function modal(html, wire) {
  const m = document.createElement('div');
  m.className = 'cgm'; m.innerHTML = `<div class="cgmb" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(m);
  const done = () => m.remove();
  m.onclick = e => { if (e.target === m) done(); };
  wire(m, done);
  const f = m.querySelector('input,button'); if (f) f.focus();
  return done;
}

export async function galleryPage(el, slug) {
  const key = 'jsg-' + slug, v = visitor();
  let pin = sessionStorage.getItem(key + '-pin') || '';
  let d;
  const load = async count => { d = await api({ a: 'gallery', s: slug, v, pin, count }); };
  try { await load(!sessionStorage.getItem(key + '-seen')); } catch (e) { el.innerHTML = `<div class="cgmsg"><img class="lhd" src="./letterhead.png" alt="jOsei Media"><p>${esc(e.message)}</p></div>`; return; }
  sessionStorage.setItem(key + '-seen', '1');
  document.title = `${d.title || 'Gallery'} · ${d.biz.name}`;
  const wa = d.biz.whatsapp ? `https://wa.me/${String(d.biz.whatsapp).replace(/\D/g, '')}` : '';
  const hero = (inner, cover) => `<header class="cgh"${cover ? ` style="background-image:linear-gradient(#0003,#0008),url('${LH(cover, 2400)}')"` : ''}><div class="cghi">${inner}</div><p class="cgst">${esc(d.biz.name)}</p></header>`;

  if (d.need === 'pin') {
    el.innerHTML = hero(`<h1>${esc(d.title)}</h1><form id="pf" class="cgpin"><input name="p" type="password" placeholder="Gallery password" aria-label="Gallery password" autocomplete="off"><button class="cgb">Open</button></form>${d.wrong ? '<p class="cgerr">That password is not right.</p>' : ''}`);
    document.getElementById('pf').onsubmit = e => { e.preventDefault(); sessionStorage.setItem(key + '-pin', e.target.p.value.trim()); galleryPage(el, slug); };
    return;
  }
  if (d.locked) {
    el.innerHTML = hero(`<h1>${esc(d.title)}</h1><p class="cgsub">Your photos are ready! 🎉</p><div class="cglock"><p>They open as soon as the balance of <b>${fmt(d.balance)}</b> is paid.</p>${d.biz.momo ? `<p>MoMo <b>${esc(d.biz.momo)}</b>${d.biz.momoName ? ` · ${esc(d.biz.momoName)}` : ''}</p>` : ''}${wa ? `<a class="cgb" href="${wa}?text=${encodeURIComponent(`Hello, I have paid the balance for "${d.title}". Please open my gallery.`)}" target="_blank" rel="noopener">I have paid · WhatsApp us</a>` : ''}</div>`, d.cover);
    return;
  }

  const sets = d.sets || [], all = sets.flatMap(s => s.files);
  const favs = new Set(d.mine || []);
  const st = { set: 0, only: false, name: d.name || localStorage.getItem('jsg-name') || '', dpin: sessionStorage.getItem(key + '-dpin') || '', folder: d.folder || '' };
  const shown = () => { const f = st.only ? all.filter(x => favs.has(x.id)) : (sets[st.set] || { files: [] }).files; return f; };

  el.innerHTML = hero(`<h1>${esc(d.title)}</h1>${d.date ? `<p class="cgsub">${new Date(d.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>` : ''}<button class="cgb" id="vg">View gallery</button>`, d.cover)
    + `<div class="cgbar" id="bar"><div><b>${esc(d.title)}</b><small>${esc(d.biz.name)}</small></div><span class="cgic">
        ${d.favs ? `<button id="fo" aria-pressed="false" title="My favourites" aria-label="Show my favourites">${svg('heart')}<i id="fc">${favs.size || ''}</i></button>` : ''}
        <button id="sh" title="Share" aria-label="Share">${svg('share')}</button>
        ${d.dl && all.length ? `<button id="da" title="Download all" aria-label="Download all">${svg('down')}</button>` : ''}</span></div>
      ${sets.length > 1 ? `<nav class="cgsets" id="sets">${sets.map((s, i) => `<button data-s="${i}" aria-pressed="${i === 0}">${esc(s.name)}</button>`).join('')}</nav>` : ''}
      <main class="cgg" id="grid"></main>
      ${d.dl && all.length ? `<button class="cgall" id="da2">${svg('down')}Download all</button>` : ''}
      <footer class="cgf">${esc(d.biz.name)}${wa ? ` · <a href="${wa}" target="_blank" rel="noopener">WhatsApp us</a>` : ''} · <a href="#portfolio">See more of our work</a></footer>`;

  const grid = document.getElementById('grid');
  const drawGrid = () => {
    const f = shown();
    document.querySelectorAll('#sets [data-s]').forEach(b => b.setAttribute('aria-pressed', !st.only && +b.dataset.s === st.set));
    const fo = document.getElementById('fo'); if (fo) fo.setAttribute('aria-pressed', st.only);
    grid.innerHTML = f.length ? f.map((x, i) => { const r = x.w && x.h ? x.w / x.h : 1.5; return `<figure style="flex:${r} 1 ${Math.round(r * 220)}px" data-i="${i}"><i style="padding-bottom:${(100 / r).toFixed(2)}%"></i>${img(x.id, 800, x.n)}
      <span class="cgt">${d.favs ? `<button data-h="${x.id}" class="${favs.has(x.id) ? 'on' : ''}" aria-label="Favourite">${svg('heart', favs.has(x.id))}</button>` : ''}${d.dl ? `<button data-d="${x.id}" aria-label="Download">${svg('down')}</button>` : ''}</span></figure>`; }).join('') + '<span class="cgfill"></span>'
      : `<p class="cgempty">${st.only ? 'Tap the ♥ on the photos you love. They show here, and we see them too.' : 'Photos are on their way.'}</p>`;
    grid.querySelectorAll('figure').forEach(fg => fg.onclick = e => { if (e.target.closest('button')) return; lightbox(+fg.dataset.i); });
    grid.querySelectorAll('[data-h]').forEach(b => b.onclick = () => toggleFav(b.dataset.h));
    grid.querySelectorAll('[data-d]').forEach(b => b.onclick = () => downloadOne(b.dataset.d));
  };

  /* favourites */
  let favTimer = null;
  const pushFavs = () => { clearTimeout(favTimer); favTimer = setTimeout(() => api({ a: 'fav', s: slug, v, pin, ids: [...favs], name: st.name }).catch(() => {}), 800); };
  const askName = then => modal(`<h2>Who's choosing?</h2><p>Add your name so we know whose favourites these are.</p><form id="nf"><input name="n" placeholder="Your name" autocomplete="name" value="${esc(st.name)}"><button class="cgb">Save</button></form>`, (m, done) => {
    m.querySelector('#nf').onsubmit = e => { e.preventDefault(); st.name = e.target.n.value.trim() || 'Client'; localStorage.setItem('jsg-name', st.name); done(); then(); };
  });
  const toggleFav = id => {
    const go2 = () => { favs.has(id) ? favs.delete(id) : favs.add(id); document.getElementById('fc').textContent = favs.size || ''; pushFavs(); drawGrid(); if (lb) lb.paint(); };
    if (!st.name) return askName(go2);
    go2();
  };

  /* downloads */
  const okPin = then => {
    if (!d.dpin || st.dpin) return then();
    modal(`<h2>Download PIN</h2><p>Enter the PIN we gave you to download.</p><form id="dpf"><input name="p" inputmode="numeric" placeholder="PIN" autocomplete="off"><button class="cgb">Continue</button><p class="cgerr" id="dpe"></p></form>`, (m, done) => {
      m.querySelector('#dpf').onsubmit = async e => {
        e.preventDefault(); const p = e.target.p.value.trim();
        try { const r = await api({ a: 'gdl', s: slug, v, pin, dpin: p, all: 1 }); st.dpin = p; st.folder = r.folder || st.folder; sessionStorage.setItem(key + '-dpin', p); done(); then(); }
        catch (er) { m.querySelector('#dpe').textContent = er.message; }
      };
    });
  };
  const downloadOne = id => okPin(() => { api({ a: 'gdl', s: slug, v, pin, dpin: st.dpin }).catch(() => {}); const a = document.createElement('a'); a.href = DL(id); a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); });
  const downloadAll = () => okPin(async () => {
    if (!st.folder) { try { const r = await api({ a: 'gdl', s: slug, v, pin, dpin: st.dpin, all: 1 }); st.folder = r.folder; } catch (e) { return alert(e.message); } }
    modal(`<h2>Download all ${all.length} photos</h2><p>Your photos open in Google Drive. Tap <b>Download all</b> (the ⬇ at the top right) and Google makes a zip for you.</p><p class="cgnote">On a phone, it is easiest to save the photos you love one by one, or open this on a computer for the full set.</p><a class="cgb" href="https://drive.google.com/drive/folders/${esc(st.folder)}" target="_blank" rel="noopener">Open in Google Drive</a>`, () => {});
  });

  /* lightbox */
  let lb = null;
  function lightbox(i) {
    const list = shown(); let at = i;
    const box = document.createElement('div'); box.className = 'cglb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    document.body.appendChild(box); document.body.style.overflow = 'hidden';
    const close = () => { box.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); lb = null; };
    const paint = () => {
      const x = list[at];
      box.innerHTML = `<div class="cglbt"><span>${at + 1} / ${list.length}</span><small>${esc(x.n)}</small><span class="cgic">
          ${d.favs ? `<button data-h class="${favs.has(x.id) ? 'on' : ''}" aria-label="Favourite">${svg('heart', favs.has(x.id))}</button>` : ''}
          ${d.dl ? `<button data-d aria-label="Download">${svg('down')}</button>` : ''}<button data-x aria-label="Close">${svg('x')}</button></span></div>
        <div class="cglbi"><img alt="${esc(x.n)}" src="${LH(x.id, 2400)}" onerror="this.onerror=null;this.src='${TH(x.id, 2000)}'"></div>
        ${at > 0 ? `<button class="cgnav l" data-p aria-label="Previous">${svg('l')}</button>` : ''}${at < list.length - 1 ? `<button class="cgnav r" data-n aria-label="Next">${svg('r')}</button>` : ''}`;
      box.querySelector('[data-x]').onclick = close;
      const h = box.querySelector('[data-h]'); if (h) h.onclick = () => toggleFav(x.id);
      const dd = box.querySelector('[data-d]'); if (dd) dd.onclick = () => downloadOne(x.id);
      const p = box.querySelector('[data-p]'); if (p) p.onclick = () => { at--; paint(); };
      const n = box.querySelector('[data-n]'); if (n) n.onclick = () => { at++; paint(); };
      [at - 1, at + 1].forEach(j => { if (list[j]) new Image().src = LH(list[j].id, 2400); });
    };
    const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft' && at > 0) { at--; paint(); } if (e.key === 'ArrowRight' && at < list.length - 1) { at++; paint(); } };
    document.addEventListener('keydown', key);
    let sx = null;
    box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (dx > 50 && at > 0) { at--; paint(); } else if (dx < -50 && at < list.length - 1) { at++; paint(); } });
    paint();
    lb = { paint };
  }

  /* wire */
  document.getElementById('vg').onclick = () => document.getElementById('bar').scrollIntoView({ behavior: 'smooth' });
  document.querySelectorAll('#sets [data-s]').forEach(b => b.onclick = () => { st.set = +b.dataset.s; st.only = false; drawGrid(); });
  const fo = document.getElementById('fo'); if (fo) fo.onclick = () => { st.only = !st.only; drawGrid(); };
  document.getElementById('sh').onclick = async () => {
    const u = location.href;
    if (navigator.share) { try { await navigator.share({ title: d.title, url: u }); } catch { /* closed */ } return; }
    try { await navigator.clipboard.writeText(u); alert('Link copied'); } catch { prompt('Gallery link', u); }
  };
  ['da', 'da2'].forEach(k => { const b = document.getElementById(k); if (b) b.onclick = downloadAll; });
  drawGrid();

  /* "Rate us" pop-up, like Pixo: once per gallery, after a little look around */
  if (d.ask && !localStorage.getItem(key + '-rated')) setTimeout(() => {
    if (document.querySelector('.cgm,.cglb')) return;
    let r = 0;
    modal(`<h2>Rate ${esc(d.biz.name)}</h2><p>How happy are you with your photos?</p><div class="rate" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(i => `<button role="radio" aria-checked="false" aria-label="${i} star${i > 1 ? 's' : ''}" data-r="${i}">${STAR}</button>`).join('')}</div><button class="cgskip" data-skip>Skip</button>`, (m, done) => {
      m.querySelector('[data-skip]').onclick = () => { localStorage.setItem(key + '-rated', 'skip'); done(); };
      m.querySelectorAll('[data-r]').forEach(b => b.onclick = async () => {
        r = +b.dataset.r;
        m.querySelectorAll('[data-r]').forEach(x => { x.classList.toggle('on', +x.dataset.r <= r); x.setAttribute('aria-checked', +x.dataset.r === r); });
        localStorage.setItem(key + '-rated', String(r));
        api({ a: 'grate', s: slug, v, pin, rating: r, name: st.name }).catch(() => {});
        setTimeout(() => {
          m.querySelector('.cgmb').innerHTML = `<h2>Your review means a lot 💜</h2><p>${r >= 4 ? 'Would you write a few words? It helps other families find us.' : 'Thank you. Tell us what we could do better.'}</p>
            <form id="rtf"><textarea name="t" rows="4" placeholder="Your words"></textarea><input name="n" placeholder="Your name" value="${esc(st.name)}"><button class="cgb">Send</button></form><button class="cgskip" data-skip>Not now</button>`;
          m.querySelector('[data-skip]').onclick = done;
          m.querySelector('#rtf').onsubmit = async e => { e.preventDefault(); const t = e.target.t.value.trim(); if (t) await api({ a: 'grate', s: slug, v, pin, rating: r, text: t, name: e.target.n.value.trim() }).catch(() => {}); m.querySelector('.cgmb').innerHTML = '<h2>Thank you! 💜</h2>'; setTimeout(done, 1400); };
        }, 400);
      });
    });
  }, 9000);
}
