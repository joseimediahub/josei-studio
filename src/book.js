// Public pages (no sign-in), in the style of the Pixo portfolio George likes:
//   #portfolio      albums with cover photos, client reviews, Book and Pay buttons
//   #book           online booking with the 2026 packages and prices
//   #review/<job>   a client rates their session (stars, tags, a few words)
//   #sign/<id>      a client reads and e-signs their contract (typed name + drawn signature)
//   #q/<id>         a client fills in a questionnaire for their job
// They talk to one edge function, studio-public, which only ever returns what is meant to be public.
import { CAT26, SLOTS } from './catalog.js';
import { getConfig } from './store.js';
import { esc, fmt, coverBg, imgSrc } from './ui.js';
import { REVIEW_TAGS } from './model.js';
import { todayISO, addDays, num } from './logic.js';
import { galleryPage } from './gallery-public.js';
import { contractHTML, printDoc } from './docs.js';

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
    if (p === 'sign') return signPage(el, id);
    if (p === 'q') return questPage(el, id);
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
  const st = { cat: null, pk: null, add: new Set(), cp: null };
  const draw = () => {
    const c = st.cat, p = c && st.pk !== null ? c.pk[st.pk] : null;
    const addSum = c ? [...st.add].reduce((s, i) => s + num(c.add[i][1]), 0) : 0;
    const sub = p ? num(p[1]) + addSum : 0, off = st.cp && st.cp.base === sub ? st.cp.off : 0, total = sub - off, dep = c ? c.dep : 0.7;
    if (st.cp && st.cp.base !== sub) st.cp = null;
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
        <div class="fld wide"><span>Discount code</span><div class="row" style="flex-wrap:nowrap"><input name="coupon" autocomplete="off" autocapitalize="characters" value="${esc(st.cp ? st.cp.code : '')}" placeholder="If you have one" style="flex:1"><button type="button" class="btn" id="cpb">${st.cp ? 'Remove' : 'Apply'}</button></div><small class="hint" id="cpm">${st.cp ? esc(st.cp.msg) + ': −' + fmt(off) : ''}</small></div>
        <div class="calc">Estimate: ${off ? `<s>${fmt(sub)}</s> ` : ''}<b>${fmt(total)}</b>${dep > 0 && dep < 1 ? ` · ${Math.round(dep * 100)}% deposit (${fmt(total * dep)}) confirms your date` : ''}. We'll confirm the final price with you.</div>
        <button class="btn pri" style="grid-column:1/-1" id="go">Send booking request</button><p class="hint" id="err" style="grid-column:1/-1;color:var(--red)"></p></form></div>` : ''}
      <p class="pfoot"><a href="#portfolio">See our work and reviews</a></p>`;
    el.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { st.cat = CAT26.find(k => k.key === b.dataset.cat); st.pk = null; st.add.clear(); draw(); });
    el.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { st.pk = +b.dataset.pk; draw(); document.getElementById('bf') && document.getElementById('bf').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const i = +b.dataset.add; st.add.has(i) ? st.add.delete(i) : st.add.add(i); draw(); });
    const f = document.getElementById('bf');
    // keep what was typed when the page redraws for a discount code
    const keepForm = () => { const o = {}; if (f) [...f.elements].forEach(x => { if (x.name) o[x.name] = x.value; }); return o; };
    if (f && st.form) { Object.entries(st.form).forEach(([k, v]) => { if (f.elements[k] && k !== 'coupon') f.elements[k].value = v; }); st.form = null; }
    const cpb = document.getElementById('cpb');
    if (cpb) cpb.onclick = async () => {
      if (st.cp) { st.form = keepForm(); st.cp = null; return draw(); }
      const code = f.elements.coupon.value.trim(); if (!code) return;
      cpb.disabled = true;
      try {
        const r = await api({ a: 'coupon', code, where: 'booking', amount: sub });
        if (!r.ok) { document.getElementById('cpm').textContent = r.msg; cpb.disabled = false; return; }
        st.form = keepForm(); st.cp = { code: code.toUpperCase(), off: r.off, msg: r.msg, base: sub }; draw();
      } catch (er) { document.getElementById('cpm').textContent = er.message; cpb.disabled = false; }
    };
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const v = k => (f.elements[k] ? f.elements[k].value.trim() : '');
      if (!v('name') || String(v('phone')).replace(/\D/g, '').length < 9 || !v('date')) { document.getElementById('err').textContent = 'Please add your name, a phone number and a date.'; return; }
      const btn = document.getElementById('go'); btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const r = await api({ a: 'enquiry', cat: c.key, pk: st.pk, add: [...st.add], name: v('name'), phone: v('phone'), email: v('email'), date: v('date'), slot: v('slot'), loc: v('loc'), express: v('express'), notes: v('notes'), coupon: st.cp ? st.cp.code : '', answers: (c.q || []).map((q, i) => [q[1], v('q' + i)]) });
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

const head = '<img class="lhd" src="./letterhead.png" alt="jOsei Media">';
const fail = (el, e) => { el.innerHTML = `${head}<div class="card"><p>${esc(e.message)}</p></div>`; };
const paras = t => String(t || '').split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const whenSigned = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ---------- contract: read and e-sign ---------- */
async function signPage(el, id) {
  let d;
  try { d = await api({ a: 'contract', c: id }); } catch (e) { return fail(el, e); }
  const signedBlock = s => `<div class="sigdone"><img src="${esc(s.sig)}" alt="Signature of ${esc(s.name)}"><b>${esc(s.name)}</b><small>Signed electronically on ${esc(whenSigned(s.at))}</small></div>`;
  const draw = () => {
    el.innerHTML = `${head}<div class="card ctdoc"><h1 class="ptitle" style="font-size:22px">${esc(d.title || 'Agreement')}</h1><p class="sub" style="text-align:center">${esc(d.studio.name)} · ${esc(d.code || '')}${d.client ? ' · for ' + esc(d.client) : ''}</p>
      <div class="ctbody">${paras(d.body)}</div>
      ${d.studio.signName ? `<div class="sigrow"><div><small>For ${esc(d.studio.name)}</small><b>${esc(d.studio.signName)}</b><small>${esc(d.studio.signTitle || '')}</small></div></div>` : ''}
      ${d.signed ? `<h2 class="mb" style="margin-top:18px">Signed by the client</h2>${signedBlock(d.signed)}<p class="hint" style="margin-top:12px">Thank you! You can print this page or save it as a PDF for your records.</p><button class="btn" id="cprint">Print / save PDF</button>`
      : `<form class="form" id="sf" style="margin-top:18px"><h2 class="wide" style="grid-column:1/-1">Sign here</h2>
        <label class="fld wide"><span>Your full name <b class="req">*</b></span><input name="name" autocomplete="name" required></label>
        <div class="fld wide"><span>Draw your signature with your finger or mouse <b class="req">*</b></span><canvas id="pad" class="sigpad" aria-label="Signature box"></canvas><button type="button" class="lk" id="clr" style="align-self:flex-start;width:auto">Clear signature</button></div>
        <label class="fld wide" style="flex-direction:row;gap:10px;align-items:flex-start"><input type="checkbox" name="agree" style="width:auto;margin-top:3px"><span style="font-weight:500">I have read this agreement and I agree to it. I understand that my typed name and drawn signature are my electronic signature.</span></label>
        <button class="btn pri" style="grid-column:1/-1" id="go">Sign the contract</button><p class="hint" id="err" style="grid-column:1/-1;color:var(--red)"></p></form>`}</div>`;
    if (d.signed) { document.getElementById('cprint').onclick = () => printDoc(contractHTML({ code: d.code, title: d.title, body: d.body, cname: d.client, status: 'Signed', signed: d.signed }, d.studio), `${d.code} ${d.client || ''}`.trim()); return; }
    const pad = sigPad(document.getElementById('pad'));
    document.getElementById('clr').onclick = pad.clear;
    const f = document.getElementById('sf');
    f.onsubmit = async e => {
      e.preventDefault();
      const err = document.getElementById('err');
      if (f.elements.name.value.trim().length < 3) return (err.textContent = 'Please type your full name.');
      if (!pad.used()) return (err.textContent = 'Please draw your signature in the box.');
      if (!f.elements.agree.checked) return (err.textContent = 'Please tick that you agree.');
      const btn = document.getElementById('go'); btn.disabled = true; btn.textContent = 'Signing…';
      try { d = await api({ a: 'sign', c: id, name: f.elements.name.value.trim(), sig: pad.png(), agree: true }); draw(); window.scrollTo(0, document.body.scrollHeight); }
      catch (er) { btn.disabled = false; btn.textContent = 'Sign the contract'; err.textContent = er.message; }
    };
  };
  draw();
}
/** A drawing box for a signature (touch, pen or mouse). */
function sigPad(cv) {
  const r = cv.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k);
  const g = cv.getContext('2d'); g.scale(k, k); g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1b2a4a';
  let down = false, n = 0, last = null;
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { down = true; last = pt(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!down) return; const p = pt(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; n++; e.preventDefault(); });
  const up = () => { down = false; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return { used: () => n > 8, png: () => cv.toDataURL('image/png'), clear: () => { g.clearRect(0, 0, cv.width, cv.height); n = 0; } };
}

/* ---------- questionnaire ---------- */
async function questPage(el, id) {
  let d;
  try { d = await api({ a: 'quest', q: id }); } catch (e) { return fail(el, e); }
  const A = d.answers || {};
  const input = (f, i) => {
    const v = A[i] || '', req = f.req ? ' required' : '', opts = String(f.opts || '').split(',').map(x => x.trim()).filter(Boolean);
    if (f.type === 'long') return `<textarea name="a${i}" rows="4"${req}>${esc(v)}</textarea>`;
    if (f.type === 'date') return `<input type="date" name="a${i}" value="${esc(v)}"${req}>`;
    if (f.type === 'phone') return `<input type="tel" inputmode="tel" name="a${i}" value="${esc(v)}"${req}>`;
    if (f.type === 'email') return `<input type="email" name="a${i}" value="${esc(v)}"${req}>`;
    if (f.type === 'yesno') return `<select name="a${i}"${req}><option value=""></option>${['Yes', 'No'].map(o => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
    if (f.type === 'choice') return `<select name="a${i}"${req}><option value=""></option>${opts.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    if (f.type === 'multi') { const have = v.split(',').map(x => x.trim()); return `<div class="qmulti">${opts.map(o => `<label><input type="checkbox" name="a${i}" value="${esc(o)}"${have.includes(o) ? ' checked' : ''}> ${esc(o)}</label>`).join('')}</div>`; }
    return `<input name="a${i}" value="${esc(v)}"${req}>`;
  };
  el.innerHTML = `${head}<div class="card"><h1 class="ptitle" style="font-size:22px">${esc(d.title || 'Questionnaire')}</h1>
    <p class="pintro">${d.first ? `Hello ${esc(d.first)}! ` : ''}${esc(d.intro || '')}${d.done ? ' We already have your answers; you can change them and send again.' : ''}</p>
    <form class="form" id="qf">${d.fields.map((f, i) => `<label class="fld wide"><span>${esc(f.q)}${f.req ? ' <b class="req">*</b>' : ''}</span>${input(f, i)}</label>`).join('')}
    <button class="btn pri" style="grid-column:1/-1" id="go">Send my answers</button><p class="hint" id="err" style="grid-column:1/-1;color:var(--red)"></p></form></div>`;
  const f = document.getElementById('qf');
  f.onsubmit = async e => {
    e.preventDefault();
    const answers = {};
    d.fields.forEach((q, i) => { answers[i] = q.type === 'multi' ? [...f.querySelectorAll(`[name=a${i}]:checked`)].map(x => x.value) : (f.elements['a' + i] ? f.elements['a' + i].value.trim() : ''); });
    const btn = document.getElementById('go'); btn.disabled = true;
    try {
      await api({ a: 'qsave', q: id, answers });
      el.innerHTML = `${head}<div class="card" style="text-align:center"><h1 class="ptitle" style="font-size:24px">Thank you! 💜</h1><p>We have your answers. ${esc(d.studio.name)} will be in touch if we have any questions.</p></div>`;
    } catch (er) { btn.disabled = false; document.getElementById('err').textContent = er.message; }
  };
}
