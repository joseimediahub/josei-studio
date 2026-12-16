// The studio's public website: one header and footer around every public page, and
//   (home)                    the opening photos, the kinds of shoot, reviews, prices, the shop and contact
//   #services/<tab>[/rates]   one kind of shoot (weddings, funerals, studio & kids…): the photos, the packages and
//                             prices (George's saved rates), and what those clients said
//   #testimonials[/<tab>]     every review, by kind of shoot
//   #shop                     frames, photobooks, T-shirts, gift vouchers and mini sessions
//   #account                  a client's own account: sign in with Google or a code sent to their phone, then their
//                             bookings, photos, payments and documents (their client page, #me/<token>, kept on their device)
// Nothing here shows or links to the studio's own system: the team signs in at …/#staff, which no public page mentions.
import { esc, fmt } from './ui.js';
import { SITE_TABS, siteTab } from './logic.js';
import { CARDS } from './ratecards.js';
import { api, reviewCard, starsHTML, pfImg, pfPhotos, siteData, liveCats, shown, fromOf, pfMotion, pfWire, pfLightbox, pfFont, portalPage, ini } from './book.js';

/* ---------- the client's account on this device ---------- */
const AK = 'jos-acct';
export function acct() {
  try { const a = JSON.parse(localStorage.getItem(AK) || 'null'); return a && /^[a-z0-9]{20,40}$/i.test(a.tok || '') ? a : null; } catch { return null; }
}
export function setAcct(a) {
  try { if (a) localStorage.setItem(AK, JSON.stringify({ tok: a.tok, name: a.name || '', full: a.full || '', phone: a.phone || '', email: a.email || '' })); else localStorage.removeItem(AK); } catch { /* private browsing */ }
  const c = document.getElementById('siteac'); if (c) c.innerHTML = acctChip();
  document.querySelectorAll('[data-acl]').forEach(x => { x.textContent = acct() ? 'My account' : 'Sign in'; });
}
const PERSON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
const acctChip = () => { const a = acct(); return a ? `<i>${esc(ini(a.full || a.name))}</i><span>${esc(a.name || 'My account')}</span>` : `${PERSON}<span>Sign in</span>`; };

/* ---------- header, menu and footer ---------- */
/** The public pages that sit inside the website (the rest, like a client's gallery or a payment page, stand alone). */
export const SITE_PAGES = new Set(['', 'services', 'testimonials', 'shop', 'account', 'portfolio', 'prices', 'book', 'frames', 'photobook', 'shirts', 'gift', 'mini', 'buy', 'me', 'privacy']);
/** Pages that open with a big photo under a see-through header. */
export const heroPage = (p, id) => p === '' || (p === 'portfolio' && !id) || (p === 'services' && !!id);
const NAV = [['services', 'Our work'], ['prices', 'Rates'], ['testimonials', 'Reviews'], ['shop', 'Shop']];
export function siteTop(p) {
  return `<div class="pfmenu site" id="pfmenu" hidden role="dialog" aria-modal="true" aria-label="Menu"><div class="pfmenuin">
      <a href="#">Home</a>${NAV.map(([h, t]) => `<a href="#${h}">${t}</a>`).join('')}<a href="#account" data-acl>${acct() ? 'My account' : 'Sign in'}</a><button data-to="site-contact">Contact</button><a class="gold" href="#book">Book a session</a></div>
      <nav class="sitemt" aria-label="Kinds of shoot">${SITE_TABS.map(t => `<a href="#services/${t.id}">${t.emoji} ${esc(t.name)}</a>`).join('')}</nav>
      <p class="pfmenuc" id="sitemc"></p></div>
    <header class="pfhdr site" id="pfhdr"><a class="pfhl" href="#" aria-label="Home"><img src="./letterhead.png" alt=""></a>
      <nav class="pfhn" aria-label="Website">${NAV.map(([h, t]) => `<a href="#${h}"${h === p ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<button data-to="site-contact">Contact</button></nav>
      <a class="siteac" href="#account" id="siteac" aria-label="Your account">${acctChip()}</a><a class="pfhb" href="#book">Book<span> a session</span></a><button class="pfmenub" id="pfmenub" aria-expanded="false"><i></i><i></i><span>Menu</span></button></header>`;
}
const SOC = { instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01', facebook: 'M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8z', tiktok: 'M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.5 2.5 4.5 5 4.5', youtube: 'M3 8.5C3 6 4.5 5 7 5h10c2.5 0 4 1 4 3.5v7c0 2.5-1.5 3.5-4 3.5H7c-2.5 0-4-1-4-3.5zM10 9v6l5-3z', whatsapp: 'M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 1c-1-.5-2.5-2-3-3l1-1-1-2z' };
export const waOf = b => b && b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '').replace(/^0/, '233')}` : '';
function socialHTML(b) {
  const s = [['instagram', b.instagram], ['facebook', b.facebook], ['tiktok', b.tiktok], ['youtube', b.youtube], ['whatsapp', waOf(b)]].filter(([, u]) => u && /^https:\/\//.test(u));
  return s.length ? `<div class="pfsoc">${s.map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SOC[k]}"/></svg></a>`).join('')}</div>` : '';
}
function siteFoot(d) {
  const b = d.biz || {}, wa = waOf(b);
  return `<div class="pffc"><img src="./letterhead.png" alt="${esc(b.name || 'jOsei Media Hub')}">${b.intro ? `<p>${esc(String(b.intro).split(/(?<=[.!?])\s/)[0])}</p>` : ''}${socialHTML(b)}</div>
    <div class="pffc"><h4>Our work</h4>${SITE_TABS.map(t => `<a href="#services/${t.id}">${esc(t.name)}</a>`).join('')}<a href="#portfolio">Documentary portfolio</a></div>
    <div class="pffc"><h4>Book & shop</h4><a href="#book">Book a session</a><a href="#prices">Rates</a><a href="#testimonials">Reviews</a>${d.frames ? '<a href="#frames">Frames & canvas</a>' : ''}${d.pbooks ? '<a href="#photobook">Photobooks</a>' : ''}<a href="#shirts">T-shirts</a><a href="#gift">Gift vouchers</a><a href="#account" data-acl>${acct() ? 'My account' : 'Sign in'}</a></div>
    <div class="pffc" id="site-contact"><h4>Visit & contact</h4>${b.address ? `<p>${esc(b.address)}</p>` : ''}${b.phones ? `<p>${esc(b.phones)}</p>` : ''}${b.email ? `<p><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>` : ''}${b.hours ? `<p>${esc(b.hours)}</p>` : ''}${wa ? `<p><a href="${wa}" target="_blank" rel="noopener">WhatsApp us</a></p>` : ''}</div>
    <p class="pffl">© ${new Date().getFullYear()} ${esc(b.name || 'jOsei Media Hub')} · Photography & film · <a href="./privacy.html">Privacy</a></p>`;
}
let hdrScroll = null;
/** Wire the header and menu of a freshly drawn website page, then fill in the footer. */
export function wireSite(root, p, id) {
  const hdr = root.querySelector('#pfhdr'), mb = root.querySelector('#pfmenub'), mn = root.querySelector('#pfmenu');
  if (!hdr) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const menu = open => { mn.hidden = !open; mb.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('noscroll', open); mb.classList.toggle('x', open); mb.lastChild.textContent = open ? 'Close' : 'Menu'; if (open) mn.querySelector('a,button').focus(); };
  mb.onclick = () => menu(mn.hidden);
  mn.onclick = e => { if (e.target === mn) menu(false); };
  mn.querySelectorAll('a,button').forEach(x => x.addEventListener('click', () => menu(false)));
  root.querySelectorAll('#pfhdr [data-to], #pfmenu [data-to]').forEach(x => x.addEventListener('click', () => { const t = document.getElementById(x.dataset.to); if (t) t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }));
  if (!wireSite.keys) { wireSite.keys = true; document.addEventListener('keydown', e => { const m = document.getElementById('pfmenu'); if (e.key === 'Escape' && m && !m.hidden) document.getElementById('pfmenub').click(); }); }
  // the header sits on the photo at the top of pages that open with one, and turns cream once the page scrolls past it
  if (hdrScroll) window.removeEventListener('scroll', hdrScroll);
  hdrScroll = () => { const h = document.querySelector('#pfhero, .swhero'); hdr.classList.toggle('solid', !h || window.scrollY > h.offsetHeight * 0.8 - hdr.offsetHeight); };
  window.addEventListener('scroll', hdrScroll, { passive: true });
  hdr.classList.add('solid'); // until the page has drawn (then hdrCheck puts it on the photo, if there is one)
  siteData().then(d => {
    const f = root.querySelector('#sitefoot'); if (f) f.innerHTML = siteFoot(d);
    const c = root.querySelector('#sitemc'); if (c) c.textContent = [d.biz && d.biz.phones, d.biz && d.biz.email].filter(Boolean).join(' · ');
  }).catch(() => {});
}
/** After a page has drawn: put the header right for what is now at the top. */
export const hdrCheck = () => { if (hdrScroll) hdrScroll(); };

/* ---------- the kinds of shoot ---------- */
const art = i => ['linear-gradient(135deg,#36013d,#c9a227)', 'linear-gradient(135deg,#1b2a4a,#420a4d)', 'linear-gradient(135deg,#b10303,#36013d)', 'linear-gradient(135deg,#420a4d,#2f5fd0)'][i % 4];
const head = (k, t, sub, h = 'h2') => `<header class="pfh"><p class="pfk">${esc(k)}</p><${h}>${esc(t)}</${h}>${sub ? `<p class="pfsub">${esc(sub)}</p>` : ''}</header>`; // h1 on a page's own title
const words = t => esc(t).split(' ').map((w, i) => `<span class="pfw1"><span style="--i:${i}">${w}</span></span>`).join(' ');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** Each tab with its albums, photos, live packages and reviews. Tabs with nothing to show are left out. */
export function tabsOf(d, cats) {
  return SITE_TABS.map(t => {
    const albums = (d.albums || []).filter(a => ('tab' in a ? a.tab : siteTab(a.title)) === t.id);
    const photos = albums.flatMap(a => pfPhotos(a.photos));
    const pf = t.id === 'documentary' ? (d.sections || []).filter(s => ['work', 'film'].includes(s.type)) : [];
    const kc = cats.filter(k => t.cats.includes(k.key) && shown(k).length);
    const cover = (albums.find(a => a.cover) || {}).cover || (photos[0] || {}).src || (pf.map(s => pfPhotos(s.photos)[0]).find(Boolean) || {}).src || '';
    const blurb = albums.map(a => String(a.desc || '').split('\n').map(l => l.trim()).filter(l => l && !/^welcome to\b/i.test(l)).join(' ')).find(Boolean) || '';
    return { t, albums, photos, pf, kc, cover, blurb, from: kc.length ? Math.min(...kc.map(fromOf)) : 0, reviews: (d.reviews || []).filter(r => r.tab === t.id) };
  }).filter(x => x.photos.length || x.kc.length || x.pf.length);
}
const tabCards = T => `<div class="swgrid">${T.map((x, i) => `<a class="swcard" href="#services/${x.t.id}" style="background:${x.cover ? `center/cover no-repeat url('${esc(pfImg(x.cover, 1))}'),` : ''}${art(i)}">
  <span class="swcm"><b>${x.t.emoji} ${esc(x.t.name)}</b><small>${[x.photos.length ? plural(x.photos.length, 'photo') : '', x.reviews.length ? plural(x.reviews.length, 'review') : ''].filter(Boolean).join(' · ')}</small><em>${x.from ? 'From ' + fmt(x.from) : 'Ask us for a quote'}</em></span></a>`).join('')}</div>`;
const tabBar = (T, id, base = 'services') => `<nav class="swtabs" aria-label="Kinds of shoot">${T.map(x => `<a href="#${base}/${x.t.id}"${x.t.id === id ? ' aria-current="page"' : ''}>${x.t.emoji} ${esc(x.t.name)}</a>`).join('')}</nav>`;
const reviewsBlock = (d, list, title, sub) => `<section class="prev rvsec-${esc(d.theme || 'pixo')}" id="sw-reviews"><h2>${esc(title)}</h2>${sub ? `<p class="pintro">${esc(sub)}</p>` : ''}
  ${d.count ? `<div class="pscore"><b>${(+d.avg || 0).toFixed(1)}</b>${starsHTML(d.avg)}<small>${plural(d.count, 'review')}</small></div>` : ''}
  <div class="rvs rvs-${esc(d.theme || 'pixo')}">${list.map((r, i) => reviewCard(r, i, d.theme || 'pixo')).join('')}</div>
  <p class="pfcen"><a class="pfcta swlight" href="#testimonials">Read all the reviews</a></p></section>`;
const contactEnd = (d, cover) => { const b = d.biz || {}, wa = waOf(b); return `<section class="pfend" id="pf-contact"${cover ? ` style="--bg:url('${esc(pfImg(cover))}')"` : ''}><div><p class="pfk">LET'S TALK</p><h2>Let's tell your story</h2><p>${d.projects ? `${d.projects}+ projects delivered. ` : ''}${esc(String(b.intro || '').split(/(?<=[.!?])\s/)[0])}${b.reply ? ` We reply within ${esc(b.reply)}.` : ''}</p>
  <div class="row" style="justify-content:center"><a class="pfcta" href="#book">Book your session</a>${wa ? `<a class="pfcta o" href="${wa}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}${b.email ? `<a class="pfcta o" href="mailto:${esc(b.email)}">Email</a>` : ''}</div></div></section>`; };
async function loadAll(el) {
  try { const [d, cats] = await Promise.all([siteData(), liveCats()]); return { d, cats }; } catch (e) { el.innerHTML = `<p class="empty" style="padding:30vh 16px">${esc(e.message)}</p>`; return null; }
}
const shopItems = d => [
  d.frames && ['#frames', '🖼️', 'Frames & canvas', 'Pick a frame, upload your photo and see it on the wall before you order.'],
  d.pbooks && ['#photobook', '📖', 'Photobooks', 'Lay out your own photobook page by page, and we print it.'],
  ['#shirts', '👕', 'T-shirts', 'Our own designs, printed for you.'],
  ['#gift', '🎁', 'Gift vouchers', 'Give someone a voucher for a shoot.'],
  ['#mini', '⏱️', 'Mini sessions', 'Short sessions on set dates.'],
].filter(Boolean);
const shopGrid = d => `<div class="swshop">${shopItems(d).map(([h, e, t, p]) => `<a href="${h}"><span>${e}</span><b>${t}</b><small>${p}</small><em>→</em></a>`).join('')}</div>`;

/* ---------- home ---------- */
export async function homePage(el) {
  el.innerHTML = '<p class="empty" style="padding:40vh 0">Loading…</p>';
  const all = await loadAll(el); if (!all) return;
  const { d, cats } = all, b = d.biz || {}, S = d.sections || [], intro = S.find(s => s.type === 'intro'), T = tabsOf(d, cats);
  el.classList.add('pfw'); el.parentElement.classList.add('pfbg'); pfFont();
  document.title = `${b.name || 'jOsei Media Hub'} · Photography & film`;
  const first = intro && pfPhotos(intro.photos)[0];
  const slides = [...(first ? [{ src: first.src, cap: first.cap }] : []), ...T.filter(x => x.cover).map(x => ({ src: x.cover, k: x.t.emoji, t: x.t.name, href: '#services/' + x.t.id }))].slice(0, 9);
  const stats = intro ? String(intro.facts || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(': '); return i < 0 ? ['', l] : [l.slice(0, i), l.slice(i + 2)]; }) : [];
  const logos = (S.find(s => s.type === 'logos') || {}).photos;
  const kicker = String((intro && intro.label) || '').replace(/\s*portfolio\s*$/i, '') || 'Photography and film';
  const top = [...(d.reviews || [])].sort((x, y) => (+!!y.text - +!!x.text) || (+y.rating - +x.rating)).slice(0, 6);
  el.innerHTML = `<section class="pfhero" id="pfhero">
      <div class="pfslides">${slides.map((x, i) => `<div class="pfslide${i ? '' : ' on'}" data-i="${i}" style="background-image:url('${esc(pfImg(x.src))}')"></div>`).join('')}</div><div class="pfshade"></div>
      <div class="pfhm"><p class="pfk pfin" style="--d:.1s">${esc(kicker)}</p><h1>${words(b.name || 'jOsei Media Hub')}</h1>${b.intro ? `<p class="pfin" style="--d:.9s">${esc(b.intro)}</p>` : ''}
      <div class="row pfin" style="--d:1.1s"><a class="pfcta" href="#book">Book a session</a><button class="pfcta o" data-to="home-work">See our work</button></div></div>
      ${slides.length > 1 ? `<div class="pftabs pfin" style="--d:1.3s" role="tablist">${slides.map((x, i) => `<button role="tab" data-slide="${i}" aria-selected="${!i}"><span>${esc(x.t || 'Featured')}</span><i></i></button>`).join('')}</div>` : ''}
      <p class="pfslab" aria-live="polite"></p><span class="pfscroll" aria-hidden="true">Scroll</span></section>
    <div class="pfbody">
      <section class="pfsec" id="home-work">${head('OUR WORK', 'What would you like us to capture?', 'Choose a kind of shoot to see the photos, the packages and prices, and what clients say.')}${tabCards(T)}</section>
      ${stats.length ? `<section class="pfsec"><div class="pfstats swstats">${stats.map(([k, v], i) => `<div style="--i:${i}"><b data-count="${esc(k)}">${esc(k)}</b><small>${esc(v)}</small></div>`).join('')}</div></section>` : ''}
      ${logos ? `<div class="pfmarq" aria-label="Clients"><div>${[0, 1].map(n => `<span${n ? ' aria-hidden="true"' : ''}>${pfPhotos(logos).filter(p => p.src).map(p => `<img src="${esc(pfImg(p.src, 1))}" alt="${n ? '' : esc(p.cap.split(' — ')[0])}" loading="lazy">`).join('')}</span>`).join('')}</div></div>` : ''}
      ${top.length ? reviewsBlock(d, top, 'Real reviews. Happy clients.', `See why clients love ${b.name || 'jOsei Media Hub'} and keep coming back ✨`) : ''}
      <section class="pfsec" id="home-rates">${head('PACKAGES & PRICES', 'Find the package that fits', 'Our current prices for each kind of shoot. Every package lists what is included.')}
        <ol class="pfses">${T.filter(x => x.kc.length).map((x, i) => `<li><a href="#services/${x.t.id}/rates"><span class="pfsn">${String(i + 1).padStart(2, '0')}</span><span class="pfst"><b>${x.t.emoji} ${esc(x.t.name)}</b><small>${esc(x.kc.map(k => k.title.replace(/^[^\p{L}\d]+/u, '')).join(' · '))}</small></span><span class="pfsp"><small>${plural(x.kc.reduce((n, k) => n + shown(k).length, 0), 'package')} from</small><b>${fmt(x.from)}</b></span><em aria-hidden="true">→</em></a></li>`).join('')}</ol>
        <p class="pfcen"><a class="pfcta" href="#book">Book a session</a> <a class="pfcta o" href="#prices">All our price lists</a></p></section>
      <section class="pfsec" id="home-shop">${head('SHOP', 'Keep your memories close', 'Prints, frames, photobooks and more, made from your photos.')}${shopGrid(d)}</section>
      ${contactEnd(d, first && first.src)}
    </div>`;
  pfWire(el, b);
  pfMotion(el, slides);
}

/* ---------- one kind of shoot: #services/<tab>[/rates|/reviews] ---------- */
export async function servicePage(el, id, sub) {
  el.innerHTML = '<p class="empty" style="padding:30vh 0">Loading…</p>';
  const all = await loadAll(el); if (!all) return;
  const { d, cats } = all, b = d.biz || {}, T = tabsOf(d, cats), x = T.find(y => y.t.id === id);
  el.classList.add('pfw'); el.parentElement.classList.add('pfbg'); pfFont();
  if (!x) {
    document.title = `Our work · ${b.name || 'jOsei Media Hub'}`;
    el.innerHTML = `<div class="pfbody swflat"><section class="pfsec">${head('OUR WORK', 'What would you like us to capture?', 'Choose a kind of shoot to see the photos, the packages and prices, and what clients say.', 'h1')}${tabCards(T)}</section>${contactEnd(d, T[0] && T[0].cover)}</div>`;
    pfWire(el, b); pfMotion(el, []); window.scrollTo(0, 0); return;
  }
  const { t } = x;
  document.title = `${t.name} · ${b.name || 'jOsei Media Hub'}`;
  let shownN = 24;
  const ph = x.photos, grid = () => ph.slice(0, shownN).map((p, n) => `<figure><button data-lb="${n}" aria-label="Open photo ${n + 1}"><img src="${esc(pfImg(p.src, 1))}" alt="${esc(p.cap)}" loading="lazy"></button>${p.cap ? `<figcaption>${esc(p.cap)}</figcaption>` : ''}</figure>`).join('');
  const sectors = x.pf.filter(s => s.type === 'work'), films = x.pf.filter(s => s.type === 'film');
  const more = x.reviews.length < 3 ? (d.reviews || []).filter(r => r.tab !== t.id).slice(0, 6 - x.reviews.length) : [];
  el.innerHTML = `<section class="swhero" style="--bg:url('${esc(pfImg(x.cover))}')"><div class="swhm"><p class="pfk">OUR WORK</p><h1>${t.emoji} ${esc(t.name)}</h1>${x.blurb ? `<p>${esc(x.blurb.length > 320 ? x.blurb.slice(0, 317).replace(/\s+\S*$/, '') + '…' : x.blurb)}</p>` : ''}
      <div class="row"><a class="pfcta" href="#book${x.kc[0] ? '/' + esc(x.kc[0].key) : ''}">${x.kc.length ? 'Book now' : 'Ask for a quote'}</a>${x.kc.length ? '<button class="pfcta o" data-to="sw-rates">See the prices</button>' : ''}<button class="pfcta o" data-interest="${esc(t.name)}|Service page">I'm interested</button></div></div></section>
    ${tabBar(T, t.id)}
    <div class="pfbody swflat">
      ${ph.length || sectors.length ? `<section class="pfsec" id="sw-work">${head('THE WORK', `${t.name} we have captured`, ph.length ? `${plural(ph.length, 'photo')}${x.albums.length > 1 ? ` from ${x.albums.length} albums` : ''}. Tap one to see it big.` : '')}
        ${ph.length ? `<div class="pfphotos" id="swph">${grid()}</div>${ph.length > shownN ? '<p class="pfcen"><button class="pfcta o" id="swmore">Show more photos</button></p>' : ''}` : ''}
        ${x.albums.length > 1 ? `<div class="swalb">${x.albums.map(a => `<a href="#portfolio/al-${esc(a.id)}">${a.cover ? `<img src="${esc(pfImg(a.cover, 1))}" alt="" loading="lazy">` : ''}<b>${esc(a.title)}</b><small>${plural(pfPhotos(a.photos).length, 'photo')}</small></a>`).join('')}</div>` : ''}
        ${sectors.length ? `<h3 class="swcat">Stories by sector</h3><div class="pfgrid">${sectors.map((s, i) => { const c = pfPhotos(s.photos)[0]; return `<a class="pfcard" href="#portfolio/${esc(s.id)}"><span class="pfci" style="background:${c ? `center/cover no-repeat url('${esc(pfImg(c.src, 1))}'),` : ''}${art(i)}"></span><span class="pfcm"><small>${esc(s.label || '')}</small><b>${esc(s.title)}</b></span></a>`; }).join('')}</div>` : ''}
        ${films.length ? `<h3 class="swcat">Films</h3><div class="swfilms">${films.slice(0, 8).map(s => `<div><small>${esc(s.label || '')}</small><b>${esc(s.title)}</b>${s.link ? `<button class="btn sm pri" data-watch="${esc(s.link)}">▶ Watch</button>` : '<span class="pfreq">Link on request</span>'}</div>`).join('')}</div>` : ''}
        ${x.pf.length ? '<p class="pfcen"><a class="pfcta o" href="#portfolio">See the full documentary portfolio</a></p>' : ''}</section>` : ''}
      <section class="pfsec" id="sw-rates">${head('PACKAGES & PRICES', `${t.name}: packages and prices`, x.kc.length ? 'Our current prices. Tap a package to book it, and we confirm everything with you on WhatsApp.' : '')}
        ${x.kc.map(k => `<h3 class="swcat">${esc(k.title)}</h3><div class="swpk">${k.pk.map((p, i) => p[4] ? '' : `<a class="swp" href="#book/${esc(k.key)}/${i}"><b>${esc(String(p[0]).split(': ').pop())}${p[3] ? ` <em>${esc(p[3])}</em>` : ''}</b><span>${fmt(p[1])}</span>${p[2] ? `<small>${esc(p[2])}</small>` : ''}<i>Book this →</i></a>`).join('')}</div>`).join('')}
        ${x.kc.length ? '' : `<p class="swquote">Every ${esc(t.one)} project is different, so we price each one with you. Tell us about yours and we'll send you a quote.</p><p><a class="pfcta" href="#book">Ask for a quote</a></p>`}
        ${t.cards.filter(c => CARDS[c]).length ? `<p class="swcards">${t.cards.filter(c => CARDS[c]).map(c => `<a class="pfcta o" href="#prices/${c}">${CARDS[c].emoji} Full ${esc(CARDS[c].short)} price list</a>`).join('')}</p>` : ''}</section>
      ${x.reviews.length ? reviewsBlock(d, x.reviews.slice(0, 9), `What our ${t.one} clients say`, '') : ''}
      ${more.length ? reviewsBlock(d, more, x.reviews.length ? 'More from our clients' : 'What our clients say', '') : ''}
      ${contactEnd(d, x.cover)}
    </div>`;
  pfWire(el, b); pfMotion(el, []);
  const wireLb = () => el.querySelectorAll('[data-lb]').forEach(btn => btn.onclick = () => pfLightbox(ph, +btn.dataset.lb));
  wireLb();
  const mb = el.querySelector('#swmore');
  if (mb) mb.onclick = () => { shownN += 24; el.querySelector('#swph').innerHTML = grid(); wireLb(); if (shownN >= ph.length) mb.remove(); };
  const to = sub === 'rates' ? 'sw-rates' : sub === 'reviews' ? 'sw-reviews' : '';
  const go = to && el.querySelector('#' + to);
  if (go) setTimeout(() => go.scrollIntoView({ block: 'start' }), 60); else window.scrollTo(0, 0);
}

/* ---------- all reviews: #testimonials[/<tab>] ---------- */
export async function reviewsPage(el, id) {
  el.innerHTML = '<p class="empty" style="padding:30vh 0">Loading…</p>';
  const all = await loadAll(el); if (!all) return;
  const { d, cats } = all, b = d.biz || {}, R = d.reviews || [], T = tabsOf(d, cats).filter(x => x.reviews.length);
  el.classList.add('pfw'); el.parentElement.classList.add('pfbg'); pfFont();
  const x = T.find(y => y.t.id === id), list = x ? x.reviews : R;
  document.title = `Reviews · ${b.name || 'jOsei Media Hub'}`;
  el.innerHTML = `<div class="pfbody swflat"><section class="prev rvsec-${esc(d.theme || 'pixo')} swrev"><h2>${x ? `What our ${esc(x.t.one)} clients say` : 'Real reviews. Happy clients.'}</h2><p class="pintro">See why clients love ${esc(b.name || 'jOsei Media Hub')} and keep coming back ✨</p>
      ${d.count ? `<div class="pscore"><b>${(+d.avg || 0).toFixed(1)}</b>${starsHTML(d.avg)}<small>${plural(d.count, 'review')}</small></div>` : ''}
      ${T.length ? `<nav class="swchips" aria-label="Reviews by kind of shoot"><a href="#testimonials"${x ? '' : ' aria-current="page"'}>All</a>${T.map(y => `<a href="#testimonials/${y.t.id}"${y === x ? ' aria-current="page"' : ''}>${y.t.emoji} ${esc(y.t.name)} <small>${y.reviews.length}</small></a>`).join('')}</nav>` : ''}
      ${list.length ? `<div class="rvs rvs-${esc(d.theme || 'pixo')}">${list.map((r, i) => reviewCard(r, i, d.theme || 'pixo')).join('')}</div>` : '<p class="empty">Reviews are on their way.</p>'}</section>
    ${contactEnd(d, '')}</div>`;
  pfWire(el, b); window.scrollTo(0, 0);
}

/* ---------- the shop: #shop ---------- */
export async function shopPage(el) {
  el.innerHTML = '<p class="empty" style="padding:30vh 0">Loading…</p>';
  const all = await loadAll(el); if (!all) return;
  const { d } = all, b = d.biz || {};
  el.classList.add('pfw'); el.parentElement.classList.add('pfbg'); pfFont();
  document.title = `Shop · ${b.name || 'jOsei Media Hub'}`;
  el.innerHTML = `<div class="pfbody swflat"><section class="pfsec">${head('SHOP', 'Keep your memories close', 'Prints, frames, photobooks and more, made from your photos.', 'h1')}${shopGrid(d)}</section>${contactEnd(d, '')}</div>`;
  pfWire(el, b); window.scrollTo(0, 0);
}

/* ---------- client accounts: #account ---------- */
let gisP = null;
const gis = () => (window.google && window.google.accounts && window.google.accounts.id) ? Promise.resolve() : gisP || (gisP = new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = ok; s.onerror = () => { gisP = null; no(new Error('Google sign-in could not load. Please use your phone number.')); };
  document.head.appendChild(s);
}));
export async function accountPage(el, msg = '') {
  window.scrollTo(0, 0);
  const a = acct();
  if (a) {
    document.title = 'My account';
    return portalPage(el, a.tok, {
      account: true,
      seen: p => setAcct({ ...a, name: p.name, full: p.full, phone: (p.me && p.me.phone) || a.phone, email: (p.me && p.me.email) || a.email }),
      gone: e => { if (e.status === 404) { setAcct(null); accountPage(el, 'Please sign in again.'); return true; } return false; },
      signout: () => { setAcct(null); try { window.google.accounts.id.disableAutoSelect(); } catch { /* Google not loaded */ } accountPage(el, 'You are signed out on this device.'); },
    });
  }
  document.title = 'Sign in · Your account';
  el.innerHTML = '<p class="empty">Loading…</p>';
  let d = null; try { d = await siteData(); } catch { /* shown below */ }
  const b = (d && d.biz) || {}, S = d && d.signin;
  el.innerHTML = `<div class="me acct"><img class="lkl" src="./logo-192.png" alt=""><p class="mek">${esc(b.name || 'jOsei Media Hub')}</p><h1>Your account</h1>
    <p class="sub">Sign in, or create your account in a few seconds, to see your bookings, photos, payments and receipts in one place and to book faster.</p>
    ${msg ? `<p class="acmsg" role="status">${esc(msg)}</p>` : ''}
    ${!S ? `<p class="acmsg">Client accounts are being switched on. Please check back soon${waOf(b) ? `, or <a href="${waOf(b)}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}.</p>` : `
    ${S.google ? '<div class="acg" id="acg" aria-live="polite"></div>' : ''}
    ${S.google && S.phone ? '<p class="acor"><span>or with your phone number</span></p>' : ''}
    ${S.phone ? `<form class="form acf" id="acf" novalidate>
      <label class="fld"><span>Your name</span><input name="name" autocomplete="name" required></label>
      <label class="fld"><span>Phone number</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="024 123 4567" required></label>
      <label class="fld" id="accl" hidden><span>The 6-digit code we texted you</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*"></label>
      <button class="btn pri" id="acgo">Text me a code</button><button type="button" class="aclk" id="acre" hidden>Use a different number</button>
      <p class="hint" id="acerr" role="alert"></p></form>` : ''}
    ${!S.google && !S.phone ? `<p class="acmsg">Sign-in is not available right now. Please WhatsApp us.</p>` : ''}`}
    <p class="acfine">New here? Signing in adds you to our client list so we can look after your bookings. We only use your details for your sessions with us. <a href="./privacy.html" target="_blank" rel="noopener">Privacy</a></p></div>`;
  if (!S) return;
  const done = r => { setAcct(r); accountPage(el); };
  const box = el.querySelector('#acg');
  if (box) gis().then(() => {
    window.google.accounts.id.initialize({ client_id: S.google, ux_mode: 'popup', auto_select: false, itp_support: true, callback: async r => {
      box.classList.add('busy');
      try { done(await api({ a: 'ain', via: 'google', cred: r.credential })); } catch (e) { box.classList.remove('busy'); const er = el.querySelector('#acerr'); if (er) er.textContent = e.message; else alertIn(box, e.message); }
    } });
    window.google.accounts.id.renderButton(box, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', logo_alignment: 'left', width: Math.min(320, box.clientWidth || 320) });
  }).catch(e => { box.textContent = e.message; });
  const f = el.querySelector('#acf'); if (!f) return;
  const err = el.querySelector('#acerr'), go = el.querySelector('#acgo'), codeL = el.querySelector('#accl'), re = el.querySelector('#acre');
  let sent = false;
  re.onclick = () => { sent = false; codeL.hidden = true; re.hidden = true; f.elements.phone.disabled = false; f.elements.name.disabled = false; go.textContent = 'Text me a code'; err.textContent = ''; f.elements.phone.focus(); };
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    const name = f.elements.name.value.trim(), phone = f.elements.phone.value.trim(), code = f.elements.code.value.replace(/\D/g, '');
    if (name.length < 2) { err.textContent = 'Please add your name.'; f.elements.name.focus(); return; }
    if (phone.replace(/\D/g, '').length < 9) { err.textContent = 'Please type your full phone number.'; f.elements.phone.focus(); return; }
    if (sent && code.length !== 6) { err.textContent = 'Please type the 6-digit code from the SMS.'; f.elements.code.focus(); return; }
    go.disabled = true; const was = go.textContent; go.textContent = sent ? 'Signing in…' : 'Sending…';
    try {
      if (!sent) {
        await api({ a: 'acode', name, phone });
        sent = true; codeL.hidden = false; re.hidden = false; f.elements.phone.disabled = true; f.elements.name.disabled = true;
        go.textContent = 'Sign in'; err.textContent = `We texted a code to ${phone}. It works for 10 minutes.`; f.elements.code.focus();
      } else done(await api({ a: 'ain', via: 'phone', name, phone, code }));
    } catch (er) { err.textContent = er.message; go.textContent = was; }
    go.disabled = false;
  };
}
function alertIn(box, m) { const p = document.createElement('p'); p.className = 'hint'; p.style.color = 'var(--red)'; p.textContent = m; box.after(p); }
