// Public pages (no sign-in), in the style of the Pixo portfolio George likes:
//   #portfolio      albums with cover photos, client reviews, Book and Pay buttons
//   #book           online booking with the 2026 packages and prices
//   #review/<job>   a client rates their session (stars, tags, a few words)
// They talk to one edge function, studio-public, which only ever returns what is meant to be public.
import { CAT26, SLOTS } from './catalog.js';
import { getConfig } from './store.js';
import { esc, fmt, coverBg, imgSrc } from './ui.js';
import { REVIEW_TAGS } from './model.js';
import { todayISO, addDays, num } from './logic.js';
import { galleryPage } from './gallery-public.js';

async function api(body) {
  const c = getConfig();
  if (!c) throw new Error('This page is not connected yet.');
  const r = await fetch(c.url + '/functions/v1/studio-public', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again or WhatsApp us.');
  return j;
}

const visitor = () => { let v = localStorage.getItem('jsg-v'); if (!v) { v = crypto.randomUUID(); localStorage.setItem('jsg-v', v); } return v; };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .7-5.3 4.7 1.6 7-6.3-3.8L5.7 21l1.6-7L2 9.2l7-.7z"/></svg>';
export function starsHTML(n) {
  const v = num(n);
  return `<span class="stars" role="img" aria-label="${v ? v.toFixed(1) : 0} out of 5 stars">${[1, 2, 3, 4, 5].map(i => `<i class="${v >= i ? 'on' : v >= i - 0.5 ? 'half' : ''}">${STAR}</i>`).join('')}</span>`;
}
const ini = n => String(n || '?').replace(/[^\p{L}\s&]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '★';
export const RV_THEMES = [['pixo', 'Colourful (like OurPixo)'], ['photo', 'Photo cards'], ['light', 'Light'], ['dark', 'Dark']];
const GRADS = ['linear-gradient(160deg,#b0154f,#c98a12)', 'linear-gradient(160deg,#a8323a,#6d1f7c)', 'linear-gradient(160deg,#1f7a3a,#2f9e5e)', 'linear-gradient(160deg,#106a7a,#7d2fa0)', 'linear-gradient(160deg,#5b2bb0,#a3238a)', 'linear-gradient(160deg,#a8551f,#a32638)', 'linear-gradient(160deg,#1d4e9e,#2a8fa8)', 'linear-gradient(160deg,#7a6a10,#a83a1f)'];
/** One review card. theme: pixo | photo | light | dark. The client's photo (a gallery photo) shows when there is one. */
export function reviewCard(r, i = 0, theme = 'light') {
  const tags = (Array.isArray(r.tags) ? r.tags : String(r.tags || '').split(',')).map(s => s.trim()).filter(Boolean);
  const pic = r.photo ? imgSrc(r.photo) : '';
  const av = pic && theme !== 'photo' ? `<span class="rva rvp" style="background-image:url('${esc(pic)}')"></span>` : `<span class="rva">${esc(ini(r.name))}</span>`;
  const foot = r.projects || r.since ? `<p class="rvf">${r.projects ? `<span>📷 ${r.projects} project${r.projects === 1 ? '' : 's'} with jOsei Media</span>` : ''}${r.since ? `<span>🗓 Client since ${esc(r.since)}</span>` : ''}</p>` : '';
  return `<article class="rv rv-${theme}"${theme === 'pixo' ? ` style="background:${GRADS[i % GRADS.length]}"` : ''}>${theme === 'photo' && pic ? `<div class="rvimg" style="background-image:url('${esc(pic)}')"></div>` : ''}<div class="rvb"><div class="rvh">${av}<div><b>${esc(r.name || 'Client')}</b>${starsHTML(r.rating)}</div></div>
    ${r.text ? `<p class="rvq">“${esc(r.text)}”</p>` : ''}${tags.length ? `<div class="rvt">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}${foot}</div></article>`;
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
    <section class="prev rvsec-${esc(d.theme || 'pixo')}"><h2>Real reviews. Happy clients.</h2><p class="pintro">See why clients love ${esc(b.name || 'jOsei Media Hub')} and keep coming back ✨</p>
      ${d.count ? `<div class="pscore"><b>${num(d.avg).toFixed(1)}</b>${starsHTML(d.avg)}<small>${d.count} review${d.count === 1 ? '' : 's'}</small></div>
      <div class="rvs rvs-${esc(d.theme || 'pixo')}">${d.reviews.map((r, i) => reviewCard(r, i, d.theme || 'pixo')).join('')}</div>` : '<p class="empty">Reviews are on their way.</p>'}</section>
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
  try { d = await api({ a: 'job', j: jobId, v: visitor() }); } catch (e) { el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><div class="card"><p>${esc(e.message)}</p></div>`; return; }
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
        await api({ a: 'review', j: jobId, v: visitor(), rating: st.rating, tags: [...st.tags], text: f.elements.text.value.trim(), name: f.elements.name.value.trim() });
        el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><div class="card" style="text-align:center"><h1 class="ptitle" style="font-size:24px">Thank you! 💜</h1><p>Your review means a lot to the team.</p><a class="btn" href="#portfolio">See our portfolio</a></div>`;
      } catch (er) { btn.disabled = false; document.getElementById('err').textContent = er.message; }
    };
  };
  const keep = () => { const f = document.getElementById('rf'); if (f) { st.text = f.elements.text.value; st.name = f.elements.name.value; } };
  draw();
}
