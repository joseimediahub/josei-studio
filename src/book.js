// Public pages (no sign-in), in the style of the Pixo portfolio George likes:
//   #portfolio      albums with cover photos, client reviews, Book and Pay buttons
//   #book           online booking with the 2026 packages and prices
//   #review/<job>   a client rates their session (stars, tags, a few words)
//   #sign/<id>      a client reads and e-signs their contract (typed name + drawn signature)
//   #q/<id>         a client fills in a questionnaire for their job
// They talk to one edge function, studio-public, which only ever returns what is meant to be public.
import { liveCat, SLOTS } from './catalog.js';
import { getConfig } from './store.js';
import { esc, safeUrl, fmt, coverBg, imgSrc } from './ui.js';
import { REVIEW_TAGS } from './model.js';
import { todayISO, addDays, num, SHIRT_DEFAULTS } from './logic.js';
import { galleryPage } from './gallery-public.js';
import { contractHTML, printDoc } from './docs.js';
import { payButton, wirePay, payReturn, startPay } from './pay.js';
import { framesPage } from './frames.js';
import { shirtsPage, teeSVG } from './shirts.js';
import { photobookPage } from './photobook.js';
import { pricesPage } from './pricespage.js';
import { LINK_DEFAULTS, linkHref } from './links.js';
import { ask, tell } from './ask.js';
import { webHit, webBanner, webVid, privacyPage, interestSheet } from './wtrack.js';
import { SITE_PAGES, heroPage, siteTop, wireSite, hdrCheck, homePage, servicePage, reviewsPage, shopPage, accountPage, acct } from './site.js';

export async function api(body) {
  const c = getConfig();
  if (!c) throw new Error('This page is not connected yet.');
  const r = await fetch(c.url + '/functions/v1/studio-public', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Please try again or WhatsApp us.'), { status: r.status });
  return j;
}

const visitor = () => { let v = localStorage.getItem('jsg-v'); if (!v) { v = crypto.randomUUID(); localStorage.setItem('jsg-v', v); } return v; };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .7-5.3 4.7 1.6 7-6.3-3.8L5.7 21l1.6-7L2 9.2l7-.7z"/></svg>';
export function starsHTML(n) {
  const v = num(n);
  return `<span class="stars" role="img" aria-label="${v ? v.toFixed(1) : 0} out of 5 stars">${[1, 2, 3, 4, 5].map(i => `<i class="${v >= i ? 'on' : v >= i - 0.5 ? 'half' : ''}">${STAR}</i>`).join('')}</span>`;
}
export const ini = n => String(n || '?').replace(/[^\p{L}\s&]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '★';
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

/** The website's own addresses (everything else belongs to the studio's system, or is the team's #staff sign-in). */
export const PUBLIC_RE = /^#(book|prices|review|portfolio|services|testimonials|shop|account|frames|photobook|shirts|links|me|gift|giftcard|mini|ref|kitty|form|buy|g|sign|q|quote|v|pay|up|kit|privacy)\b/;
export function publicPage(root) {
  document.documentElement.dataset.theme = 'light';
  // Website visits and the privacy notice (Settings → Website visitors and leads)
  const webCfg = api({ a: 'webcfg' }).catch(() => ({}));
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-interest]'); if (!b) return; e.preventDefault(); const [what, src] = b.dataset.interest.split('|'); interestSheet(api, what, src); });
  const route = () => {
    const [p, id, sub] = location.hash.replace('#', '').split('/');
    webCfg.then(c => { if (c.track === false) return; webHit(api, location.hash); if (SITE_PAGES.has(p)) webBanner(c.banner !== false); });
    if (p && !PUBLIC_RE.test('#' + p)) {
      // not a website page: start afresh, so #staff opens the team sign-in, a signed-in team gets the system, and visitors the home page
      if (!/[?&]reference=/.test(location.search)) { location.reload(); return; }
      history.replaceState(null, '', location.pathname + location.search); return route();
    }
    document.querySelectorAll('.pflb').forEach(x => x.remove()); document.body.classList.remove('noscroll');
    if (p === 'g') { root.innerHTML = '<div class="cg" id="pub"><p class="cgempty">Loading your photos…</p></div>'; return galleryPage(document.getElementById('pub'), id); }
    const site = SITE_PAGES.has(p);
    root.innerHTML = `${site ? siteTop(p) : ''}<div class="pubbg${site ? ' sitepg' + (heroPage(p, id) ? ' hashero' : '') : ''}${p === 'account' ? ' mebg' : ''}${p === 'links' ? ' lkbg' : p === 'me' ? ' mebg' : p === 'gift' || p === 'giftcard' ? ' gfbg' : p === 'mini' ? ' mebg' : p === 'kitty' || p === 'buy' ? ' gfbg' : p === 'form' ? ' mebg' : ''}${p === 'portfolio' || p === 'frames' || p === 'photobook' || p === 'shirts' ? ' pfbg' : ''}${p === 'prices' ? ' prbg' : ''}"><div class="pub" id="pub"><p class="empty">Loading…</p></div></div>${site ? '<footer class="pffoot" id="sitefoot"></footer>' : ''}`;
    if (site) wireSite(root, p, id);
    const el = document.getElementById('pub');
    const out = show(p, id, sub, el);
    if (site) Promise.resolve(out).then(hdrCheck, hdrCheck);
    return out;
  };
  const show = (p, id, sub, el) => {
    if (p === 'links') return linksPage(el, id);
    if (p === 'privacy') return webCfg.then(c => privacyPage(el, c));
    if (p === 'ref') { try { sessionStorage.setItem('jsref', String(id || '').slice(0, 20)); } catch {} location.replace('#book'); return; }
    if (p === 'me') return portalPage(el, id);
    if (p === 'kitty') return kittyPage(el, id);
    if (p === 'form') return formPage(el, id);
    if (p === 'gift') return giftPage(el);
    if (p === 'buy') return buyPage(el, id);
    if (p === 'mini') return id ? miniPage(el, id) : minisPage(el);
    if (p === 'giftcard') return giftCard(el, id);
    if (p === 'review') return reviewPage(el, id);
    if (p === 'sign') return signPage(el, id);
    if (p === 'q') return questPage(el, id);
    if (p === 'quote') return quotePage(el, id);
    if (p === 'v') return filmPage(el, id);
    if (p === 'pay') return payPage(el, id);
    if (p === 'up') return uploadPage(el, id);
    if (p === 'kit') return kitPage(el, id);
    if (p === 'portfolio') return portfolio(el, id);
    if (p === 'prices') return pricesPage(el, id);
    if (p === 'frames') return framesPage(el, id);
    if (p === 'photobook') return photobookPage(el, id);
    if (p === 'shirts') return shirtsPage(el, id, sub);
    if (p === 'services') return servicePage(el, id, sub);
    if (p === 'testimonials') return reviewsPage(el, id);
    if (p === 'shop') return shopPage(el);
    if (p === 'account') return accountPage(el);
    if (!p && !/[?&]reference=/.test(location.search)) return homePage(el);
    return booking(el, id, sub);
  };
  window.addEventListener('hashchange', route);
  payReturn(api);
  route();
}

/* ---------- portfolio ----------
   #portfolio        the whole portfolio: cover, about, work by sector, clients, films, projects, team, approach, reviews
   #portfolio/<id>   one section (a sector or a client case study) with all its photos and captions
   The sections are 'pf' records George edits in the app (Gallery → Portfolio). */
let pfData = null, liveP = null, pfP = null;
/** The website's content (business details, albums, portfolio sections, reviews), fetched once per visit. */
export const siteData = () => pfData ? Promise.resolve(pfData) : pfP || (pfP = api({ a: 'portfolio' }).then(d => (pfData = d), e => { pfP = null; throw e; }));
export function pfFont() { if (!document.getElementById('pffont')) { const l = document.createElement('link'); l.id = 'pffont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600&display=swap'; document.head.appendChild(l); } }
/** The booking-page packages with George's saved prices (Settings → Rates). Without the server, the printed ones: the server prices the booking anyway. */
export const liveCats = () => liveP || (liveP = api({ a: 'rates' }).then(r => liveCat(r.rates || []), () => { liveP = null; return liveCat([]); }));
export const shown = k => k.pk.filter(x => !x[4]), fromOf = k => Math.min(...shown(k).map(x => num(x[1])));
const pfLines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
export const pfPhotos = s => pfLines(s).map(l => { const i = l.indexOf('|'); return i < 0 ? { src: l, cap: '' } : { src: l.slice(0, i).trim(), cap: l.slice(i + 1).trim() }; });
const pfFacts = s => pfLines(s).map(l => { const i = l.indexOf(': '); return i < 0 ? ['', l] : [l.slice(0, i), l.slice(i + 2)]; });
const pfParas = s => String(s || '').split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
/** Small pictures use the 720px copies kept beside the portfolio photos in Storage; Drive links go through imgSrc. */
export function pfImg(src, small) {
  const s = String(src || '').trim();
  const st = s.match(/\/storage\/v1\/object\/public\/portfolio\/(canvas|albums)\/(t\/)?[^/]+$/);
  if (st) return small ? (st[2] ? s : s.replace(`/${st[1]}/`, `/${st[1]}/t/`)) : s.replace(`/${st[1]}/t/`, `/${st[1]}/`);
  const u = imgSrc(s);
  return u && !small ? u.replace(/=w600$/, '=w1800').replace(/sz=w1200$/, 'sz=w1800') : u;
}
const driveId = u => (String(u || '').match(/drive\.google\.com\/file\/d\/([\w-]{20,})/) || [])[1];
const PF_GROUP = { work: 'work', client: 'clients', logos: 'clients', cards: 'clients', film: 'films', table: 'projects', person: 'team' };
const PF_NAV = { work: 'Work', clients: 'Clients', films: 'Films', projects: 'Projects', team: 'Team', approach: 'Approach' };

async function portfolio(el, id) {
  try { await siteData(); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const cats = await liveCats();
  const d = pfData, b = d.biz || {}, S = d.sections || [];
  el.classList.add('pfw'); el.parentElement.classList.add('pfbg');
  pfFont();
  const wa = b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '';
  if (id) { const s = S.find(x => x.id === id); if (s) return pfDetail(el, d, s); }
  // Albums with their own photos open as a page here (#portfolio/al-<id>), like a section.
  const AL = (d.albums || []).filter(a => a.photos).map(a => ({ id: 'al-' + a.id, type: 'album', label: 'ALBUM', title: a.title, intro: a.desc, photos: a.photos }));
  if (id) { const s = AL.find(x => x.id === id); if (s) return pfDetail(el, { ...d, sections: AL }, s); }
  const art = i => ['linear-gradient(135deg,#36013d,#c9a227)', 'linear-gradient(135deg,#1b2a4a,#420a4d)', 'linear-gradient(135deg,#b10303,#36013d)', 'linear-gradient(135deg,#420a4d,#2f5fd0)'][i % 4];
  const intro = S.find(s => s.type === 'intro');
  // Sections come in George's order; neighbours of one kind become one block (all the films together, and so on).
  const blocks = [];
  for (const s of S) {
    if (s.type === 'intro') continue;
    const g = PF_GROUP[s.type] || (s.type === 'approach' ? 'approach' : 'text');
    const last = blocks[blocks.length - 1];
    if (g === 'text' && last) { last.extra.push(s); continue; }
    if (last && last.g === g) last.items.push(s); else blocks.push({ g, items: [s], extra: [] });
  }
  const textBlock = s => `<div class="pftext"><p class="pfk">${esc(s.label || '')}</p>${s.title ? `<h3>${esc(s.title)}</h3>` : ''}${pfParas(s.intro)}</div>`;
  const head = (k, t, sub) => `<header class="pfh"><p class="pfk">${esc(k)}</p><h2>${esc(t)}</h2>${sub ? `<p class="pfsub">${esc(sub)}</p>` : ''}</header>`;
  const card = (s, i) => { const c = pfPhotos(s.photos)[0]; return `<a class="pfcard" href="#portfolio/${esc(s.id)}"><span class="pfci" style="background:${c ? `center/cover no-repeat url('${esc(pfImg(c.src, 1))}'),` : ''}${art(i)}"></span><span class="pfcm"><small>${esc(s.label || '')}</small><b>${esc(s.title)}</b>${s.sub ? `<em>${esc(s.sub)}</em>` : ''}</span></a>`; };
  const render = {
    work: bl => head('THE WORK', 'Photography by sector', 'Tap a sector to see the photos and the stories behind them') + `<div class="pfgrid">${bl.items.map(card).join('')}</div>`,
    clients: bl => {
      const logos = bl.items.find(s => s.type === 'logos'), cases = bl.items.filter(s => s.type === 'client'), cards = bl.items.filter(s => s.type === 'cards');
      return head('CLIENTS', (logos && logos.title) || 'Clients and partners', logos && logos.intro)
        + (logos ? `<div class="pflogos">${pfPhotos(logos.photos).map(p => { const [n, t] = p.cap.split(' — '); return `<div class="pflogo">${p.src ? `<img src="${esc(pfImg(p.src, 1))}" alt="" loading="lazy">` : `<span class="pfln">${esc(ini(n))}</span>`}<b>${esc(n)}</b>${t ? `<small>${esc(t)}</small>` : ''}</div>`; }).join('')}</div>` : '')
        + (cases.length ? `<div class="pfgrid pfcases">${cases.map((s, i) => { const c = pfPhotos(s.photos)[0]; return `<a class="pfcard pfcase" href="#portfolio/${esc(s.id)}"><span class="pfci" style="background:${c ? `center/cover no-repeat url('${esc(pfImg(c.src, 1))}'),` : ''}${art(i)}">${s.logo ? `<img class="pfcl" src="${esc(pfImg(s.logo, 1))}" alt="">` : ''}</span><span class="pfcm"><small>${esc(s.label || '')}</small><b>${esc(s.title)}</b>${s.sub ? `<em>${esc(s.sub)}</em>` : ''}</span></a>`; }).join('')}</div>` : '')
        + cards.map(s => `<h3 class="pfh3">${esc(s.title)}</h3><div class="pfmini">${pfLines(s.items).map(l => { const [t, k, x] = l.split(' | '); return `<div><small>${esc(k || '')}</small><b>${esc(t)}</b>${x ? `<p>${esc(x)}</p>` : ''}</div>`; }).join('')}</div>`).join('');
    },
    films: bl => head('FILM', 'Documentaries, reels and event films', 'Watch the work, or ask for a link to anything marked “on request”') + `<div class="pffilms">${bl.items.map((s, i) => {
      const still = pfPhotos(s.photos)[0];
      return `<article class="pffilm"><span class="pfci" style="background:${still ? `center/cover no-repeat url('${esc(pfImg(still.src, 1))}'),` : ''}${art(i)}">${s.link ? `<button class="pfplay" data-watch="${esc(s.link)}" aria-label="Watch ${esc(s.title)}">▶</button>` : ''}</span>
        <div class="pfcm"><small>${esc(s.label || '')}</small><b>${esc(s.title)}</b>${s.intro ? `<p>${esc(s.intro)}</p>` : ''}${s.facts ? `<p class="pftag">${esc(s.facts)}</p>` : ''}
        ${s.link ? `<button class="btn sm pri" data-watch="${esc(s.link)}">▶ Watch</button>` : `<span class="pfreq">Link on request</span>`}</div></article>`; }).join('')}</div>`,
    projects: bl => bl.items.map(s => head(s.label || 'PROJECTS', s.title, s.sub) + `<div class="pftable"><table><thead><tr><th>Client</th><th>Assignment</th><th>Focus</th><th>Year</th><th>Where</th></tr></thead><tbody>${pfLines(s.items).map(l => `<tr>${l.split(' | ').map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join(''),
    team: bl => { const [lead, ...rest] = bl.items; return head('TEAM', 'The people behind the camera')
      + `<div class="pflead"><div><p class="pfk">${esc(lead.label || '')}</p><h3>${esc(lead.title)}</h3>${lead.sub ? `<p class="pfsub">${esc(lead.sub)}</p>` : ''}${pfParas(lead.intro)}</div>${lead.facts ? `<dl class="pffacts">${pfFacts(lead.facts).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</div>`
      + `<div class="pfteam">${rest.map(p => `<div><span class="pfln">${esc(ini(p.title))}</span><b>${esc(p.title)}</b><small>${esc(p.label || '')}</small>${p.intro ? `<p>${esc(p.intro)}</p>` : ''}</div>`).join('')}</div>`; },
    approach: bl => bl.items.map(s => { const cols = []; for (const l of pfLines(s.items)) { if (l.startsWith('## ')) cols.push({ h: l.slice(3), li: [] }); else (cols[cols.length - 1] || (cols[0] = { h: '', li: [] })).li.push(l); }
      return head(s.label || 'APPROACH', s.title) + `<div class="pfcols">${cols.map(c => `<div><h3>${esc(c.h)}</h3><ul>${c.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>${s.intro ? `<div class="pftext">${pfParas(s.intro)}</div>` : ''}`; }).join(''),
    text: bl => bl.items.map(textBlock).join(''),
  };
  const cover = intro && pfPhotos(intro.photos)[0];
  const stats = intro ? pfFacts(intro.facts) : [];
  const navs = [...new Set(blocks.map(x => x.g))].filter(g => PF_NAV[g]);
  // The opening slideshow: the cover, then the first photo of each sector, each named after its sector.
  const slides = intro ? [{ src: cover && cover.src, k: intro.label || '', t: b.name || 'jOsei Media Hub', cap: cover && cover.cap }]
    .concat(S.filter(s => s.type === 'work' && s.photos).map(s => ({ src: pfPhotos(s.photos)[0].src, k: s.label || '', t: s.title, id: s.id, cap: pfPhotos(s.photos)[0].cap }))).filter(x => x.src).slice(0, 9) : [];
  const logos = (S.find(s => s.type === 'logos') || {}).photos;
  const words = t => esc(t).split(' ').map((w, i) => `<span class="pfw1"><span style="--i:${i}">${w}</span></span>`).join(' ');
  const hasGal = (d.albums || []).length > 0;
  const menu = [...(hasGal ? [['pf-galleries', 'Galleries']] : []), ...navs.map(g => [`pf-${g}`, PF_NAV[g]]), ['pf-rates', 'Rates'], ...(d.frames ? [['#frames', 'Frames']] : []), ...(d.pbooks ? [['#photobook', 'Photobooks']] : []), ['#shirts', 'T‑shirts'], ['pf-reviews', 'Reviews'], ['pf-contact', 'Contact']];
  const link = ([to, t]) => (to[0] === '#' ? `<a href="${to}">${t}</a>` : `<button data-to="${to}">${t}</button>`);
  const sessions = cats.map((k, i) => ({ i, key: k.key, name: k.title.replace(/^[^\p{L}\d]+/u, ''), n: shown(k).length, from: fromOf(k), what: (shown(k).find(x => x[3]) || shown(k)[Math.min(1, shown(k).length - 1)] || [])[2] || '' }));
  const sample = (d.albums || []).find(a => a.cover);
  el.innerHTML = `${intro ? `<section class="pfhero" id="pfhero">
      <div class="pfslides">${slides.map((x, i) => `<div class="pfslide${i ? '' : ' on'}" data-i="${i}" style="background-image:url('${esc(pfImg(x.src))}')"></div>`).join('')}</div><div class="pfshade"></div>
      <div class="pfhm"><p class="pfk pfin" style="--d:.1s">${esc(intro.label || '')}</p><h1>${words(intro.title)}</h1>${intro.sub ? `<p class="pfin" style="--d:.9s">${esc(intro.sub)}</p>` : ''}
      <div class="row pfin" style="--d:1.1s"><a class="pfcta" href="#book">Book a session</a><button class="pfcta o" data-to="${hasGal ? 'pf-galleries' : 'pf-work'}">Explore our work</button>${d.pdf ? `<a class="btn" href="${esc(d.pdf)}" target="_blank" rel="noopener">Download PDF</a>` : ''}</div></div>
      ${slides.length > 1 ? `<div class="pftabs pfin" style="--d:1.3s" role="tablist">${slides.map((x, i) => `<button role="tab" data-slide="${i}" aria-selected="${!i}"><span>${esc(i ? x.t : 'Featured')}</span><i></i></button>`).join('')}</div>` : ''}
      <p class="pfslab" aria-live="polite"></p><span class="pfscroll" aria-hidden="true">Scroll</span></section>
      `
    : `<img class="lhd" src="./letterhead.png" alt="${esc(b.name || 'jOsei Media')}"><h1 class="ptitle">${esc((b.name || 'jOsei Media Hub').toUpperCase())}</h1>${b.intro ? `<p class="pintro">${esc(b.intro)}</p>` : ''}`}
    <div class="pfbody">
    ${intro ? `<nav class="pfsubnav" aria-label="On this page">${menu.map(link).join('')}</nav>` : ''}
    ${intro && (intro.intro || stats.length) ? `<section class="pfsec pfabout"><div>${intro.about ? `<p class="pfk pfrv">ABOUT</p><h2 class="pfrv">${esc(intro.about)}</h2>` : ''}<div class="pfrv">${pfParas(intro.intro)}</div></div>${stats.length ? `<div class="pfstats">${stats.map(([k, v], i) => `<div class="pfrv" style="--i:${i}"><b data-count="${esc(k)}">${esc(k)}</b><small>${esc(v)}</small></div>`).join('')}</div>` : ''}</section>` : ''}
    ${logos ? `<div class="pfmarq" aria-label="Clients"><div>${[0, 1].map(n => `<span${n ? ' aria-hidden="true"' : ''}>${pfPhotos(logos).filter(p => p.src).map(p => `<img src="${esc(pfImg(p.src, 1))}" alt="${n ? '' : esc(p.cap.split(' — ')[0])}" loading="lazy">`).join('')}</span>`).join('')}</div></div>` : ''}
    ${hasGal ? `<section class="pfsec" id="pf-galleries">${head('GALLERIES', 'Moments we have captured', 'Weddings, portraits, kids and studio sessions. Tap one to look through it.')}<div class="pfgal">${d.albums.map((a, i) => { const n = pfLines(a.photos).length; return `<a class="pfga" ${a.photos ? `href="#portfolio/al-${esc(a.id)}"` : safeUrl(a.link) ? `href="${esc(safeUrl(a.link))}" target="_blank" rel="noopener"` : ''}><span class="pfgi" style="background:${esc(coverBg(pfImg(a.cover, 1) || a.cover, art(i)))}"></span><b>${esc(a.title)}</b>${n ? `<small>${n} photograph${n === 1 ? '' : 's'}</small>` : a.desc ? `<small>${esc(a.desc.split('\n')[0].slice(0, 60))}</small>` : ''}</a>`; }).join('')}</div></section>` : ''}
    ${blocks.map(bl => `<section class="pfsec" id="pf-${bl.g}">${render[bl.g](bl)}${bl.extra.map(textBlock).join('')}</section>`).join('')}
    <section class="pfsec" id="pf-rates">${head('SESSIONS & RATES', 'Book the session that fits you', 'Every package, with what is included and the price, is on the booking page.')}
      <ol class="pfses">${sessions.map(x => `<li><a href="#book/${esc(x.key)}"><span class="pfsn">${String(x.i + 1).padStart(2, '0')}</span><span class="pfst"><b>${esc(x.name)}</b><small>${esc(x.what)}</small></span><span class="pfsp"><small>${x.n} package${x.n === 1 ? '' : 's'} from</small><b>${fmt(x.from)}</b></span><em aria-hidden="true">→</em></a></li>`).join('')}</ol>
      <p class="pfcen"><a class="pfcta" href="#book">See every package and book</a> <a class="pfcta" href="#prices">All our price lists</a></p></section>
    ${d.frames ? `<section class="pfsec pfframes"><div class="pffr-t"><p class="pfk">PRINTS · FRAMES · CANVAS</p><h2>Frame your memories</h2><p>Choose a frame, upload your photo and see exactly how it will look on your wall before you order. Ready-to-hang canvas, mounted prints and classic frames.</p><a class="pfcta" href="#frames">See frames and prices</a></div>
      <a class="pffr-i" href="#frames" aria-label="See frames">${['#1a1a1a', 'gold', '#f3f1ec'].map((c, i) => `<span class="pffr-f f${i}" style="--c:${c === 'gold' ? 'linear-gradient(135deg,#8a6a1f,#e8cf7a 35%,#a8842c 55%,#f3dd8f 75%,#8a6a1f)' : c}"><i style="background:${sample ? `center/cover url('${esc(pfImg(sample.cover, 1))}')` : art(i)}"></i></span>`).join('')}</a></section>` : ''}
    ${d.pbooks ? `<section class="pfsec pfframes pfpb"><a class="pfpb-i" href="#photobook" aria-label="Design a photobook"><span class="pfpb-b">${[0, 1].map(i => `<i style="background:${(d.albums || [])[i + 1] && d.albums[i + 1].cover ? `center/cover url('${esc(pfImg(d.albums[i + 1].cover, 1))}')` : art(i + 2)}"></i>`).join('')}</span></a><div class="pffr-t"><p class="pfk">PHOTOBOOKS</p><h2>Design your book, your way</h2><p>Pick the size and cover, drop in your photos and let Auto build lay out the pages. Change anything you like, flip through it, then send it to our lab. Or send us the photos and we design it for you.</p><a class="pfcta" href="#photobook">Design a photobook</a></div></section>` : ''}
    ${1 ? `<section class="pfsec pfframes pfsh"><a class="pfsh-i" href="#shirts" aria-label="See the T-shirts">${1 ? ((d.shirtPics || []).length ? d.shirtPics : SHIRT_DEFAULTS.designs.map(x => x.pic)).slice(0, 3).map(u => `<i style="background:center/cover url('${esc(pfImg(u, 1))}')"></i>`).join('') : `<i class="pfsh-t">${teeSVG('#4a2f1f')}</i><i class="pfsh-t">${teeSVG('#ffffff')}</i>`}</a><div class="pffr-t"><p class="pfk">T-SHIRTS</p><h2>Your name, your logo, on a shirt</h2><p>Shop our ready-made designs, or make your own: choose the colour, add your text or artwork on the front and back, pick your sizes and we print them for you.</p><a class="pfcta" href="#shirts">Shop T-shirts</a> <a class="pfcta ghost" href="#shirts/design">Personalise yours</a></div></section>` : ''}
    <section id="pf-reviews" class="prev rvsec-${esc(d.theme || 'pixo')}"><h2>Real reviews. Happy clients.</h2><p class="pintro">See why clients love ${esc(b.name || 'jOsei Media Hub')} and keep coming back ✨</p>
      ${d.count ? `<div class="pscore"><b>${num(d.avg).toFixed(1)}</b>${starsHTML(d.avg)}<small>${d.count} review${d.count === 1 ? '' : 's'}</small></div>
      <div class="rvs rvs-${esc(d.theme || 'pixo')}">${d.reviews.map((r, i) => reviewCard(r, i, d.theme || 'pixo')).join('')}</div>` : '<p class="empty">Reviews are on their way.</p>'}</section>
    <section class="pfend" id="pf-contact"${cover ? ` style="--bg:url('${esc(pfImg(cover.src))}')"` : ''}><div><p class="pfk">LET'S TALK</p><h2>Let's tell your story</h2><p>${d.projects ? `${d.projects}+ projects delivered. ` : ''}Weddings, portraits, families, events and film for NGOs and businesses.${b.reply ? ` We reply within ${esc(b.reply)}.` : ''}</p>
      <div class="row" style="justify-content:center"><a class="pfcta" href="#book">Book your session</a>${wa ? `<a class="pfcta o" href="${wa}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}${b.email ? `<a class="pfcta o" href="mailto:${esc(b.email)}">Email</a>` : ''}${b.momo ? `<button class="pfcta o" id="pay">Pay</button>` : ''}</div></div></section>
    </div>`;
  pfWire(el, b);
  pfMotion(el, slides);
  window.scrollTo(0, pfData.back || 0); pfData.back = 0;
}

function pfDetail(el, d, s) {
  const S = d.sections, same = S.filter(x => x.type === s.type), i = same.indexOf(s), prev = same[i - 1], next = same[i + 1];
  const ph = pfPhotos(s.photos);
  el.innerHTML = `<div class="pfdbar"><a class="btn sm" href="#portfolio" id="pfback">← Portfolio</a><img src="./letterhead.png" alt=""></div>
    <header class="pfh pfdh pfdin">${s.logo ? `<img class="pfdl" src="${esc(pfImg(s.logo, 1))}" alt="">` : ''}<p class="pfk">${esc(s.label || '')}</p><h1>${esc(s.title)}</h1>${s.sub ? `<p class="pfsub">${esc(s.sub)}</p>` : ''}</header>
    <div class="pfdbody"><div class="pftext">${pfParas(s.intro)}${s.items ? `${s.type === 'client' ? '<p class="pfk">SAMPLE JOBS</p>' : ''}<ul>${pfLines(s.items).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>
    ${s.facts ? `<dl class="pffacts">${pfFacts(s.facts).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</div>
    <div class="pfphotos">${ph.map((p, n) => `<figure><button data-lb="${n}" aria-label="Open photo ${n + 1}"><img src="${esc(pfImg(p.src, 1))}" alt="${esc(p.cap)}" loading="lazy"></button>${p.cap ? `<figcaption>${esc(p.cap)}</figcaption>` : ''}</figure>`).join('')}</div>
    <nav class="pfpn">${prev ? `<a href="#portfolio/${esc(prev.id)}">← ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#portfolio/${esc(next.id)}">${esc(next.title)} →</a>` : ''}</nav>
    <section class="pcta"><h2>Want work like this?</h2><div class="row" style="justify-content:center"><a class="btn pri" href="#book">Book us</a><a class="btn" href="#portfolio">See the whole portfolio</a></div></section>`;
  window.scrollTo(0, 0);
  pfMotion(el, []);
  el.querySelectorAll('[data-lb]').forEach(btn => btn.onclick = () => pfLightbox(ph, +btn.dataset.lb));
}

export function pfLightbox(ph, at) {
  const box = document.createElement('div'); box.className = 'pflb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  const show = () => { const p = ph[at]; box.innerHTML = `<button class="pflx" aria-label="Close">✕</button>${ph.length > 1 ? `<button class="pfla l" aria-label="Previous">‹</button><button class="pfla r" aria-label="Next">›</button>` : ''}<figure><img src="${esc(pfImg(p.src))}" alt="${esc(p.cap)}"><figcaption>${esc(p.cap)}<small>${at + 1} / ${ph.length}</small></figcaption></figure>`;
    box.querySelector('.pflx').onclick = shut; const l = box.querySelector('.l'), r = box.querySelector('.r'); if (l) { l.onclick = () => go(-1); r.onclick = () => go(1); } };
  const go = n => { at = (at + n + ph.length) % ph.length; show(); };
  const key = e => { if (e.key === 'Escape') shut(); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
  function shut() { box.remove(); document.removeEventListener('keydown', key); document.body.classList.remove('noscroll'); }
  box.onclick = e => { if (e.target === box) shut(); };
  document.addEventListener('keydown', key); document.body.classList.add('noscroll'); document.body.appendChild(box); show(); box.querySelector('.pflx').focus();
}

/** The moving parts of the portfolio's opening: the slideshow, the menu, scroll reveals and the counting numbers.
    Anyone who asks their phone for less motion gets the still page. */
let pfTimer = 0, pfScroll = null;
export function pfMotion(el, slides) {
  clearInterval(pfTimer); if (pfScroll) window.removeEventListener('scroll', pfScroll);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = el.querySelector('#pfhero');
  if (hero) {
    const sl = [...hero.querySelectorAll('.pfslide')], tabs = [...hero.querySelectorAll('[data-slide]')], lab = hero.querySelector('.pfslab');
    let at = 0;
    const show = (n, user) => {
      at = (n + sl.length) % sl.length;
      sl.forEach((x, i) => x.classList.toggle('on', i === at));
      tabs.forEach((x, i) => { x.setAttribute('aria-selected', i === at); x.classList.remove('run'); if (i === at && !calm) { void x.offsetWidth; x.classList.add('run'); } });
      const x = slides[at] || {};
      lab.innerHTML = x.href || (at && x.id) ? `<a href="${esc(x.href || '#portfolio/' + x.id)}"><small>${esc(x.k || '')}</small>${esc(x.t)} <em>→</em></a>` : (x.cap ? `<span>${esc(x.cap)}</span>` : '');
      lab.classList.remove('in'); void lab.offsetWidth; lab.classList.add('in');
      if (user) { clearInterval(pfTimer); start(); }
    };
    const start = () => { if (!calm && sl.length > 1) pfTimer = setInterval(() => { if (!document.hidden && document.body.contains(hero)) show(at + 1); else if (!document.body.contains(hero)) clearInterval(pfTimer); }, 5600); };
    tabs.forEach(t => t.onclick = () => show(+t.dataset.slide, 1));
    // swipe on phones
    let sx = null; hero.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1), 1); }, { passive: true });
    show(0); start();
    requestAnimationFrame(() => hero.classList.add('go'));
    // as the page scrolls, the hero sinks and fades while the next page slides up over it
    let ticking = false;
    pfScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; const p = Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight)); if (!calm) hero.style.setProperty('--p', p.toFixed(3)); }); };
    window.addEventListener('scroll', pfScroll, { passive: true }); pfScroll();
  }
  // things fade up as they come into view; numbers count up once
  const count = b => { const raw = b.dataset.count, m = raw.match(/^(\d+)(.*)$/); if (!m || calm) return; const end = +m[1], from = end > 1000 ? end - 25 : 0, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1400), v = Math.round(from + (end - from) * (1 - Math.pow(1 - k, 3))); b.textContent = v + m[2]; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  el.querySelectorAll('.pfsec .pfh, .pfcard, .pffilm, .pflogo, .pfmini>div, .pfteam>div, .pfcols>div, .pflead, .pftable, .pfphotos figure').forEach((x, i) => { x.classList.add('pfrv'); if (!x.style.getPropertyValue('--i')) x.style.setProperty('--i', i % 4); });
  if (calm || !('IntersectionObserver' in window)) { el.querySelectorAll('.pfrv').forEach(x => x.classList.add('seen')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; e.target.classList.add('seen'); e.target.querySelectorAll('[data-count]').forEach(count); io.unobserve(e.target); }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  el.querySelectorAll('.pfrv').forEach(x => io.observe(x));
}

export function pfWire(el, b) {
  el.querySelectorAll('[data-to]').forEach(x => x.onclick = () => { const t = document.getElementById(x.dataset.to); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  el.querySelectorAll('a.pfcard').forEach(a => a.addEventListener('click', () => { pfData.back = window.scrollY; }));
  el.querySelectorAll('[data-watch]').forEach(x => x.onclick = () => {
    const u = x.dataset.watch, id = driveId(u);
    if (!id) { if (safeUrl(u)) window.open(safeUrl(u), '_blank', 'noopener'); return; }
    const box = document.createElement('div'); box.className = 'pflb';
    box.innerHTML = `<button class="pflx" aria-label="Close">✕</button><div class="pfvid"><iframe src="https://drive.google.com/file/d/${esc(id)}/preview" allow="autoplay; fullscreen" allowfullscreen title="Film"></iframe><a href="${esc(u)}" target="_blank" rel="noopener">Open in Google Drive</a></div>`;
    const shut = () => { box.remove(); document.body.classList.remove('noscroll'); };
    box.onclick = e => { if (e.target === box) shut(); }; box.querySelector('.pflx').onclick = shut;
    document.body.classList.add('noscroll'); document.body.appendChild(box);
  });
  const pay = document.getElementById('pay');
  if (pay) pay.onclick = () => { pay.outerHTML = `<div class="ppayd"><b>Pay with Mobile Money</b><span>${esc(b.momo)}</span><small>${esc(b.momoName || '')}</small><small>Use your booking number as the reference.</small></div>`; };
}

/* ---------- online booking ---------- */
async function booking(el, pre, preP) {
  el.innerHTML = '<p class="empty">Loading the packages…</p>';
  const cats = await liveCats();
  // #book/<category> (from the portfolio's rate list) opens with that category chosen
  const st = { cat: cats.find(k => k.key === pre) || null, pk: null, add: new Set(), cp: null };
  if (st.cat && /^\d+$/.test(preP || '') && st.cat.pk[+preP] && !st.cat.pk[+preP][4]) st.pk = +preP;
  const draw = () => {
    const c = st.cat, p = c && st.pk !== null ? c.pk[st.pk] : null;
    const addSum = c ? [...st.add].reduce((s, i) => s + num(c.add[i][1]), 0) : 0;
    const sub = p ? num(p[1]) + addSum : 0, off = st.cp && st.cp.base === sub ? st.cp.off : 0, total = sub - off, dep = c ? c.dep : 0.7;
    if (st.cp && st.cp.base !== sub) st.cp = null;
    const stepNo = !c ? 1 : !p ? 2 : !st.date || !st.time ? 3 : 4;
    el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><h1 class="ptitle" style="font-size:26px">Book a session</h1><p class="pintro">Choose what you'd like, pick a date and time, and we'll confirm on WhatsApp.</p>
      <ol class="bksteps" aria-label="Booking steps">${['Category', 'Package', 'Date & time', 'Your details'].map((t, i) => `<li class="${i + 1 < stepNo ? 'done' : i + 1 === stepNo ? 'on' : ''}"${i + 1 === stepNo ? ' aria-current="step"' : ''}><i>${i + 1}</i>${t}</li>`).join('')}</ol>
      <div class="card"><h2 class="mb">1. What are we shooting?</h2><div class="pkgs">${cats.map(k => `<button class="pkg" data-cat="${k.key}" aria-pressed="${c && c.key === k.key}"><b>${esc(k.label)}</b><small>from ${fmt(fromOf(k))}</small></button>`).join('')}</div></div>
      ${c ? `<div class="card"><h2 class="mb">2. Choose a package</h2><div class="pkgs">${c.pk.map((x, i) => x[4] ? '' : `<button class="pkg" data-pk="${i}" aria-pressed="${st.pk === i}"><b>${esc(x[0].split(': ').pop())}${x[3] ? ` <em class="chip c-purple">${esc(x[3])}</em>` : ''}</b><span>${fmt(x[1])}</span><small>${esc(x[2])}</small></button>`).join('')}</div>
        ${c.add && c.add.some(x => !x[2]) ? `<h2 class="mb" style="margin-top:16px">Add-ons (optional)</h2><div class="pkgs">${c.add.map((x, i) => x[2] ? '' : `<button class="pkg" data-add="${i}" aria-pressed="${st.add.has(i)}"><b>${esc(x[0])}</b><span>${num(x[1]) ? '+ ' + fmt(x[1]) : 'Ask us'}</span></button>`).join('')}</div>` : ''}</div>` : ''}
      ${p ? `<div class="card" id="bdt"><h2 class="mb">3. Choose a date and time</h2><label class="fld"><span>Shoot date <b class="req">*</b></span><input id="bdate" type="date" min="${addDays(todayISO(), 1)}" value="${esc(st.date || '')}"><small class="hint" id="busy"></small></label>
        ${st.date ? `<p class="hint" style="margin:12px 0 8px">Available start times on ${esc(new Date(st.date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>${offFor(st.date) !== null ? `<p class="bkoff">🚫 We are closed on that day${offFor(st.date) ? ` (${esc(offFor(st.date))})` : ''}. Please choose another date.</p>` : `<div class="bkslots">${slotsFor(st.date).map(s => `<button type="button" data-time="${s.t}" aria-pressed="${st.time === s.t}"${s.free ? '' : ' disabled title="Already booked"'}>${esc(s.label)}</button>`).join('') || '<p class="hint">Loading times…</p>'}</div><p class="hint" style="margin-top:8px">Times greyed out are already booked. Need a different time? Say so in the notes.</p>`}` : ''}</div>` : ''}
      ${p && st.date && st.time && offFor(st.date) === null ? `<div class="card"><h2 class="mb">4. Your details</h2>${acct() ? `<p class="hint bkme">Signed in as <b>${esc(acct().full || acct().name)}</b>. This booking will show in <a href="#account">your account</a>.</p>` : '<p class="hint bkme">Have an account? <a href="#account">Sign in</a> to fill this in and follow your booking.</p>'}<form class="form" id="bf">
        <label class="fld"><span>Your name <b class="req">*</b></span><input name="name" required autocomplete="name"></label>
        <label class="fld"><span>Phone / WhatsApp <b class="req">*</b></span><input name="phone" type="tel" inputmode="tel" required autocomplete="tel"></label>
        <label class="fld"><span>Email</span><input name="email" type="email" autocomplete="email"></label>
        <label class="fld"><span>How should we reach you?</span><select name="pref"><option>WhatsApp</option><option>Call</option><option>SMS</option><option>Email</option></select></label>
        <div class="bksum">📅 <b>${esc(new Date(st.date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</b> at <b>${esc(timeLbl(st.time))}</b><button type="button" class="bkch" id="chdt">Change</button></div>
        <label class="fld"><span>Location</span><input name="loc" placeholder="Studio, home, venue…"></label>
        ${c.express ? `<label class="fld"><span>Need it fast?</span><select name="express"><option value="">Standard delivery</option><option value="48h">Within 48 hours (+ fee)</option><option value="24h">Within 24 hours (+ fee)</option></select></label>` : ''}
        ${(c.q || []).map((q, i) => `<label class="fld wide"><span>${esc(q[1])}</span><input name="q${i}"></label>`).join('')}
        <label class="fld wide"><span>Anything else we should know?</span><textarea name="notes" rows="3"></textarea></label>
        <div class="fld wide"><span>Discount code</span><div class="row" style="flex-wrap:nowrap"><input name="coupon" autocomplete="off" autocapitalize="characters" value="${esc(st.cp ? st.cp.code : '')}" placeholder="If you have one" style="flex:1"><button type="button" class="btn" id="cpb">${st.cp ? 'Remove' : 'Apply'}</button></div><small class="hint" id="cpm">${st.cp ? esc(st.cp.msg) + ': −' + fmt(off) : ''}</small></div>
        <div class="calc">Estimate: ${off ? `<s>${fmt(sub)}</s> ` : ''}<b>${fmt(total)}</b>${dep > 0 && dep < 1 ? ` · ${Math.round(dep * 100)}% deposit (${fmt(total * dep)}) confirms your date` : ''}. We'll confirm the final price with you.</div>
        <label class="fld wide" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="offers" style="width:auto"> Send me offers now and then (you can stop them any time)</label>
        <p class="hint wide">We keep the details you type here so we can help you finish your booking. <a href="#privacy">Privacy</a></p>
        <button class="btn pri" style="grid-column:1/-1" id="go">Send booking request</button><p class="hint" id="err" style="grid-column:1/-1;color:var(--red)"></p></form></div>` : ''}
      <p class="pfoot"><a href="#services">See our work</a> · <a href="#testimonials">Reviews</a></p>`;
    el.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { st.cat = cats.find(k => k.key === b.dataset.cat); st.pk = null; st.add.clear(); draw(); });
    el.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { st.pk = +b.dataset.pk; webHit(api, '#book/' + st.cat.key, { pk: String(st.cat.pk[st.pk][0]).slice(0, 80) }); draw(); const t = document.getElementById(st.time ? 'bf' : 'bdt'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const i = +b.dataset.add; st.add.has(i) ? st.add.delete(i) : st.add.add(i); draw(); });
    const f = document.getElementById('bf');
    // keep what was typed when the page redraws for a discount code
    const keepForm = () => { const o = {}; if (f) [...f.elements].forEach(x => { if (x.name) o[x.name] = x.value; }); return o; };
    if (f && st.form) { Object.entries(st.form).forEach(([k, v]) => { if (f.elements[k] && k !== 'coupon') f.elements[k].value = v; }); st.form = null; }
    const me = acct();
    if (f && me && !st.filled) { st.filled = true; [['name', me.full || me.name], ['phone', me.phone], ['email', me.email]].forEach(([k, v]) => { if (f.elements[k] && !f.elements[k].value && v) f.elements[k].value = v; }); }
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
    // Date and time: fully booked days and taken start times come from the studio's calendar.
    const bd = document.getElementById('bdate');
    if (bd) {
      const show = () => { const b = document.getElementById('busy'); if (b) b.textContent = st.date && (busyDays || []).includes(st.date) ? '⚠ We are already fully booked that day. Please choose another date, or send it anyway and we will check.' : ''; };
      bd.onchange = () => { st.form = keepForm(); st.date = bd.value; st.time = ''; draw(); document.getElementById('bdt').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      if (!busyDays) api({ a: 'busy' }).then(r => { busyDays = r.days || []; busyInfo = r; if (st.date) draw(); else show(); }).catch(() => { busyDays = []; busyInfo = {}; if (st.date) draw(); });
      else show();
    }
    el.querySelectorAll('[data-time]').forEach(b => b.onclick = () => { st.form = keepForm(); st.time = b.dataset.time; draw(); const ff = document.getElementById('bf'); if (ff) ff.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const chdt = document.getElementById('chdt'); if (chdt) chdt.onclick = () => { st.form = keepForm(); st.time = ''; draw(); document.getElementById('bdt').scrollIntoView({ behavior: 'smooth' }); };
    // Once the name and phone are in, the studio has a lead even if the booking is never sent.
    if (f && !st.started) f.addEventListener('change', () => {
      const v = k => (f.elements[k] ? f.elements[k].value.trim() : '');
      if (st.started || v('name').length < 2 || String(v('phone')).replace(/\D/g, '').length < 9) return;
      st.started = true;
      api({ a: 'bstart', name: v('name'), phone: v('phone'), email: v('email'), pref: v('pref'), what: `${c.service || c.label}: ${String(p[0]).split(': ').pop()}`, date: st.date, loc: v('loc'), vid: webVid() }).catch(() => { st.started = false; });
    });
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const v = k => (f.elements[k] ? f.elements[k].value.trim() : '');
      if (!v('name') || String(v('phone')).replace(/\D/g, '').length < 9 || !st.date || !st.time) { document.getElementById('err').textContent = 'Please add your name, a phone number, a date and a time.'; return; }
      const btn = document.getElementById('go'); btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const r = await api({ a: 'enquiry', acct: (acct() || {}).tok || '', ref: (() => { try { return sessionStorage.getItem('jsref') || ''; } catch { return ''; } })(), cat: c.key, pk: st.pk, add: [...st.add], name: v('name'), phone: v('phone'), email: v('email'), pref: v('pref'), offers: !!(f.elements.offers && f.elements.offers.checked), vid: webVid(), date: st.date, time: st.time, slot: timeLbl(st.time), loc: v('loc'), express: v('express'), notes: v('notes'), coupon: st.cp ? st.cp.code : '', answers: (c.q || []).map((q, i) => [q[1], v('q' + i)]) });
        el.innerHTML = `<img class="lhd" src="./letterhead.png" alt="jOsei Media"><div class="card" style="text-align:center"><h1 class="ptitle" style="font-size:24px">Thank you, ${esc(v('name').split(' ')[0])}! 🎉</h1>
          <p>Your request <b>${esc(r.code)}</b> is in. We'll WhatsApp you shortly to confirm the date and price.</p>${r.whatsapp ? `<a class="btn wa" href="https://wa.me/${esc(String(r.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(`Hello jOsei Media, I just sent booking request ${r.code}.`)}" target="_blank" rel="noopener">Chat with us on WhatsApp</a>` : ''}${acct() ? '<p style="margin-top:12px"><a class="btn" href="#account">See it in your account</a></p>' : ''}</div>`;
      } catch (er) { btn.disabled = false; btn.textContent = 'Send booking request'; document.getElementById('err').textContent = er.message; }
    };
  };
  draw();
}

/* ---------- leave a review ---------- */
/* ---------- client portal: #me/<token> (bookings, money, documents and galleries for one client) ---------- */
export async function portalPage(el, tok, opt = {}) {
  let d; try { d = await api({ a: 'portal', t: tok || '' }); } catch (e) { if (opt.gone && opt.gone(e)) return; el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  if (opt.seen) opt.seen(d);
  const here = location.origin + location.pathname, nice = s => s ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const tm = s => { const m = /^(\d\d):(\d\d)/.exec(s || ''); if (!m) return ''; const h = +m[1]; return ` · ${h % 12 || 12}${m[2] === '00' ? '' : ':' + m[2]}${h < 12 ? 'am' : 'pm'}`; };
  const todo = [
    ...d.bookings.filter(b => b.quote).map(b => [`Accept your quote for ${b.what || b.code}`, `#quote/${b.id}`, '📝']),
    ...d.docs.filter(x => !x.done).map(x => [x.kind === 'contract' ? `Sign: ${x.title}` : `Answer: ${x.title}`, `#${x.kind === 'contract' ? 'sign' : 'q'}/${x.id}`, x.kind === 'contract' ? '✍️' : '📋']),
    ...d.bookings.filter(b => b.balance > 0 && d.payOn && !b.quote).map(b => [`Pay ${fmt(b.balance)} for ${b.what || b.code}`, `#pay/${b.id}`, '💳']),
    ...d.bookings.filter(b => b.review).map(b => [`Tell us how we did (${b.what || b.code})`, `#review/${b.review}`, '⭐']),
  ];
  const t = new Date().toISOString().slice(0, 10), up = d.bookings.filter(b => b.date >= t && b.status !== 'Cancelled'), past = d.bookings.filter(b => !(b.date >= t) || b.status === 'Cancelled');
  const bk = b => `<div class="mecard"><div><b>${esc(b.what || 'Session')}</b><small>${esc(b.code)} · ${esc(b.status)}${b.job && b.job !== b.status ? ' · ' + esc(b.job) : ''}</small>${b.date ? `<p>📅 ${esc(nice(b.date))}${esc(tm(b.time))}${b.loc ? `<br>📍 ${esc(b.loc)}` : ''}</p>` : ''}</div>
    ${b.total ? `<div class="memoney"><span>Total <b>${fmt(b.total)}</b></span><span>Paid <b>${fmt(b.paid)}</b></span>${b.balance > 0 ? `<span class="due">Balance <b>${fmt(b.balance)}</b></span>${d.payOn ? `<a class="mebtn" href="#pay/${b.id}">Pay now</a>` : ''}` : '<span class="ok">Fully paid ✓</span>'}</div>` : ''}</div>`;
  document.title = `${d.biz.name} · ${d.full}`;
  el.innerHTML = `<div class="me"><img class="lkl" src="./logo-192.png" alt=""><p class="mek">${esc(d.biz.name)}</p><h1>Hello ${esc(d.name)} 👋</h1><p class="sub">Everything for your sessions with us, in one place.${opt.account ? '' : ' Keep this link private.'}</p>
    ${!d.bookings.length && !d.galleries.length && !d.docs.length ? `<section class="meempty"><h2>Welcome!</h2><p>Your bookings, photos, payments and receipts will show here once you book a session with us.</p><div class="row" style="justify-content:center"><a class="mebtn" href="#book">Book a session</a><a class="mebtn o" href="#services">See our work</a></div></section>` : ''}
    ${todo.length ? `<section><h2>To do</h2><div class="metodo">${todo.map(([l, h, i]) => `<a href="${h}"><span>${i}</span>${esc(l)}<em>›</em></a>`).join('')}</div></section>` : ''}
    ${d.galleries.length ? `<section><h2>Your photos</h2><div class="megal">${d.galleries.map(g => `<a href="#g/${esc(g.slug)}">${g.cover ? `<img loading="lazy" alt="" src="https://lh3.googleusercontent.com/d/${esc(g.cover)}=w600">` : '<i></i>'}<b>${esc(g.title)}</b>${g.expire ? `<small>Open until ${esc(nice(g.expire))}</small>` : ''}</a>`).join('')}</div></section>` : ''}
    ${up.length ? `<section><h2>Coming up</h2>${up.map(bk).join('')}</section>` : ''}
    ${past.length ? `<section><h2>${up.length ? 'Earlier' : 'Your sessions'}</h2>${past.map(bk).join('')}</section>` : ''}
    ${d.docs.length ? `<section><h2>Documents</h2><div class="metodo">${d.docs.map(x => `<a href="#${x.kind === 'contract' ? 'sign' : 'q'}/${x.id}"><span>${x.kind === 'contract' ? '📄' : '📋'}</span>${esc(x.title)}<em>${x.done ? (x.kind === 'contract' ? 'Signed ✓' : 'Answered ✓') : 'Open ›'}</em></a>`).join('')}</div></section>` : ''}
    <section class="mepts"><h2>Your loyalty points</h2><p><b>${d.loyalty.total}</b> points${d.loyalty.worth ? ` · worth ${fmt(d.loyalty.worth)} off your next session` : ''}</p><small>You get 1 point for every ${fmt(d.loyalty.per)} you pay, and ${d.loyalty.refPts} points for each friend who books with your link. 100 points = ${fmt(d.loyalty.val)} off. ${d.loyalty.friends ? `Friends who booked: ${d.loyalty.friends}.` : ''}</small>
      ${d.ref ? `<div class="meref"><input readonly value="${esc(here + '#ref/' + d.ref)}" aria-label="Your referral link"><a class="mebtn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`I had my photos done by ${d.biz.name} and loved them! Book here: ${here}#ref/${d.ref}`)}">Share on WhatsApp</a></div>` : ''}</section>
    <p class="mef"><a href="#book">${d.bookings.length ? 'Book another session' : 'Book a session'}</a>${d.biz.whatsapp ? ` · <a href="https://wa.me/${esc(String(d.biz.whatsapp).replace(/\D/g, '').replace(/^0/, '233'))}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}</p>
    ${opt.account ? '<p class="mef"><button class="aclk" id="acout">Sign out on this device</button></p>' : ''}</div>`;
  const so = document.getElementById('acout'); if (so && opt.signout) so.onclick = opt.signout;
}
/* ---------- gift vouchers: #gift (buy one) and #giftcard/<id> (the card to send) ---------- */
async function giftPage(el) {
  let d; try { d = await api({ a: 'giftinfo' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  if (!d.on) { el.innerHTML = '<p class="empty">Gift vouchers are not on sale right now. Please WhatsApp us.</p>'; return; }
  document.title = 'Gift a photo session · ' + d.biz.name;
  el.innerHTML = `<div class="gf"><p class="mek">${esc(d.biz.name)}</p><h1>🎁 Give a photo session</h1><p class="sub">A gift voucher for a birthday, a wedding, a new baby or a thank-you. They choose the shoot; you choose the amount.${d.note ? '<br>' + esc(d.note) : ''}</p>
    <form id="gff" class="gfform"><div class="gfam">${d.amounts.map((a, i) => `<label><input type="radio" name="amt" value="${a}"${i === 1 || d.amounts.length === 1 ? ' checked' : ''}><span>${fmt(a)}</span></label>`).join('')}${d.free ? `<label><input type="radio" name="amt" value="other"><span>Other</span></label>` : ''}</div>
      ${d.free ? `<input name="other" type="number" min="${d.min}" step="10" placeholder="Amount (from ${fmt(d.min)})" hidden inputmode="numeric">` : ''}
      <h3>Who is it for?</h3><input name="to" required maxlength="60" placeholder="Their name"><textarea name="msg" rows="3" maxlength="300" placeholder="Your message on the card (optional)"></textarea>
      <h3>From you</h3><input name="from" required maxlength="60" placeholder="Your name" autocomplete="name"><input name="phone" required type="tel" placeholder="Your phone / WhatsApp" autocomplete="tel"><input name="email" type="email" placeholder="Email for the receipt${d.payOn ? '' : ' (optional)'}" autocomplete="email">
      <button class="btn pri" id="gfb">${d.payOn ? 'Pay and get the voucher' : 'Request the voucher'}</button><p class="hint" id="gfe" style="color:var(--red)"></p>
      <p class="hint">The voucher is valid for ${d.months} months. They use the code when they book${d.payOn ? '' : '. We will WhatsApp you to collect payment by MoMo'}.</p></form></div>`;
  const f = el.querySelector('#gff'), amt = () => f.amt.value === 'other' ? +f.other.value || 0 : +f.amt.value;
  f.onchange = () => { if (f.other) f.other.hidden = f.amt.value !== 'other'; el.querySelector('#gfb').textContent = `${d.payOn ? 'Pay' : 'Request'} ${amt() ? fmt(amt()) : ''} ${d.payOn ? 'and get the voucher' : 'voucher'}`; };
  f.onchange();
  f.onsubmit = async e => {
    e.preventDefault(); const b = el.querySelector('#gfb'), er = el.querySelector('#gfe'); b.disabled = true; er.textContent = '';
    try {
      const r = await api({ a: 'giftnew', amount: amt(), to: f.to.value.trim(), msg: f.msg.value.trim(), from: f.from.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim() });
      if (d.payOn) { history.replaceState(null, '', '#giftcard/' + r.id); await startPay(api, { for: 'gift', id: r.id }, f.email.value.trim()); }
      else location.hash = '#giftcard/' + r.id;
    } catch (x) { b.disabled = false; er.textContent = x.message; }
  };
}
async function giftCard(el, id) {
  let d; try { d = await api({ a: 'giftcard', id }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const here = location.origin + location.pathname, link = here + '#giftcard/' + id, paid = d.status !== 'Unpaid';
  const nice = s => s ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const wa = `https://wa.me/?text=${encodeURIComponent(`${d.to}, you have a gift from ${d.from}: a ${fmt(d.amount)} photo session voucher at ${d.biz.name}! 🎁\n\n${link}`)}`;
  el.innerHTML = `<div class="gf"><div class="gfcard"><p class="mek">${esc(d.biz.name)}</p><b class="gfamt">${fmt(d.amount)}</b><h1>A photo session for ${esc(d.to)}</h1>${d.msg ? `<p class="gfmsg">“${esc(d.msg)}”</p>` : ''}<p>With love from <b>${esc(d.from)}</b></p>
    ${paid ? `<div class="gfcode"><small>Your code</small><b>${esc(d.code)}</b></div><p class="hint">Book any session and type this code in “Discount code”.${d.expires ? ` Valid until ${esc(nice(d.expires))}.` : ''}${d.status === 'Used' ? ' <b>Already used.</b>' : ''}</p><a class="btn pri" href="#book">Book a session</a>`
      : `<p class="gfwait">⏳ Waiting for payment. ${d.biz.whatsapp ? 'We will WhatsApp you to collect it by MoMo.' : ''} Your code appears here once it is paid.</p>`}</div>
    ${paid ? `<div class="row" style="justify-content:center;gap:8px;margin-top:14px"><a class="btn wa" href="${wa}" target="_blank" rel="noopener">Send it on WhatsApp</a><button class="btn" id="gfp">Print</button></div>` : ''}</div>`;
  const pr = el.querySelector('#gfp'); if (pr) pr.onclick = () => window.print();
}
/* ---------- mini sessions: #mini (all open) and #mini/<id> (pick a short slot) ---------- */
const miniDay = s => s ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
async function minisPage(el) {
  let d; try { d = await api({ a: 'minis' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  document.title = 'Mini sessions · ' + d.biz.name;
  el.innerHTML = `<div class="me"><p class="mek">${esc(d.biz.name)}</p><h1>Mini sessions</h1><p class="sub">Short themed sessions at a special price. Pick one and choose your time.</p>
    ${d.minis.length ? `<div class="megal" style="margin-top:16px">${d.minis.map(m => `<a href="#mini/${m.id}">${m.cover ? `<img loading="lazy" alt="" src="https://lh3.googleusercontent.com/d/${esc(m.cover)}=w600">` : '<i></i>'}<b>${esc(m.title)}</b><small>${esc(miniDay(m.date))} · ${fmt(m.price)} · ${m.len} min</small></a>`).join('')}</div>` : '<p class="empty">No mini sessions open right now. Check back soon!</p>'}</div>`;
}
async function miniPage(el, id) {
  let d; try { d = await api({ a: 'mini', id }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  document.title = d.title + ' · ' + d.biz.name;
  let pick = '';
  const draw = () => {
    const left = d.slots.filter(s => s.free).length;
    el.innerHTML = `<div class="me">${d.cover ? `<img class="mnhero" alt="" src="https://lh3.googleusercontent.com/d/${esc(d.cover)}=w1200">` : ''}<p class="mek">${esc(d.biz.name)} · Mini session</p><h1>${esc(d.title)}</h1>
      <p class="sub">📅 ${esc(miniDay(d.date))}${d.loc ? ` · 📍 ${esc(d.loc)}` : ''}<br><b>${fmt(d.price)}</b> · ${d.len} minutes${d.incl ? ` · ${esc(d.incl)}` : ''}</p>${d.desc ? `<p class="mndesc">${esc(d.desc)}</p>` : ''}
      <section><h2>Choose your time <small class="hint">${left} of ${d.slots.length} left</small></h2><div class="bkslots">${d.slots.map(s => `<button type="button" data-t="${s.t}" aria-pressed="${pick === s.t}"${s.free ? '' : ' disabled title="Taken"'}>${esc(timeLbl(s.t))}</button>`).join('')}</div></section>
      ${pick ? `<section><h2>Your details</h2><form class="gfform" id="mnf"><input name="name" required placeholder="Your name" autocomplete="name"><input name="phone" required type="tel" placeholder="Phone / WhatsApp" autocomplete="tel"><input name="email" type="email" placeholder="Email (optional)" autocomplete="email"><textarea name="notes" rows="2" placeholder="Who is in the photo? Anything we should know? (optional)"></textarea>
        <button class="btn pri" id="mnb">Book ${esc(timeLbl(pick))}${d.payOn && d.price ? ` and pay ${fmt(d.dep || d.price)}` : ''}</button><p class="hint" id="mne" style="color:var(--red)"></p></form></section>` : ''}</div>`;
    el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { pick = b.dataset.t; draw(); el.querySelector('#mnf').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    const f = el.querySelector('#mnf'); if (!f) return;
    f.onsubmit = async e => {
      e.preventDefault(); const b = el.querySelector('#mnb'), er = el.querySelector('#mne'); b.disabled = true; er.textContent = '';
      try {
        const r = await api({ a: 'minibook', id, time: pick, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), notes: f.notes.value.trim() });
        if (r.pay) { location.hash = '#pay/' + r.id; return; }
        el.innerHTML = `<div class="me"><h1>✓ You are booked!</h1><p class="sub">${esc(d.title)}<br>${esc(miniDay(d.date))} at ${esc(timeLbl(pick))}${d.loc ? `<br>📍 ${esc(d.loc)}` : ''}<br>Reference ${esc(r.code)}</p><p class="mef">${d.biz.whatsapp ? `<a href="${waLink(String(d.biz.whatsapp).replace(/^0/, '233'), `Hello, I booked ${d.title} at ${timeLbl(pick)} (${r.code}).`)}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}</p></div>`;
      } catch (x) { b.disabled = false; er.textContent = x.message; if (/took that time/.test(x.message)) { try { const n = await api({ a: 'mini', id }); d.slots = n.slots; pick = ''; setTimeout(draw, 1500); } catch {} } }
    };
  };
  draw();
}
/* ---------- payment links: #buy (all open links) and #buy/<id> (pay for one) ---------- */
async function buyPage(el, id) {
  let d; try { d = await api({ a: 'plink', id: id || '' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const wa = t => d.biz.whatsapp ? waLink(String(d.biz.whatsapp).replace(/^0/, '233'), t) : '';
  const price = L => L.ptype === 'free' ? (L.max ? `${fmt(L.min)} – ${fmt(L.max)}` : `From ${fmt(L.min)}`) : fmt(L.amount);
  if (!id) {
    document.title = 'Pay online · ' + d.biz.name;
    el.innerHTML = `<div class="gf"><p class="mek">${esc(d.biz.name)}</p><h1>Pay online</h1><p class="sub">Choose what you are paying for. MoMo or card.</p>
      ${d.links.length ? `<div class="bylist">${d.links.map(L => `<a class="byli" href="#buy/${esc(L.id)}">${L.cover ? `<span class="bycv" style="background-image:url('${esc(imgSrc(L.cover))}')"></span>` : '<span class="bycv">💳</span>'}<span><b>${esc(L.title)}</b><small>${price(L)}${L.left != null ? ` · ${L.left} left` : ''}</small></span></a>`).join('')}</div>` : '<p class="empty">Nothing to pay for here right now.</p>'}</div>`;
    return;
  }
  const L = d.link; document.title = L.title + ' · ' + d.biz.name;
  const sugg = L.ptype === 'free' ? (L.sugg.length ? L.sugg : []).filter(a => a >= L.min && (!L.max || a <= L.max)) : [];
  const most = L.qty ? Math.min(L.maxQty, L.left ?? L.maxQty) : 1;
  el.innerHTML = `<div class="gf"><div class="gfcard">${L.cover ? `<div class="bycover" style="background-image:url('${esc(imgSrc(L.cover))}')"></div>` : ''}<p class="mek">${esc(d.biz.name)}</p><h1>${esc(L.title)}</h1><p class="bypr">${price(L)}${L.left != null ? ` <small>· ${L.left} left</small>` : ''}</p>${L.about ? `<p class="gfmsg" style="white-space:pre-line">${esc(L.about)}</p>` : ''}</div>
    ${d.payOn ? `<form class="gfform" id="byf">${L.ptype === 'free' ? `<h3>Amount</h3>${sugg.length ? `<div class="gfam">${sugg.map((a, i) => `<label><input type="radio" name="amt" value="${a}"${i === 0 ? ' checked' : ''}><span>${fmt(a)}</span></label>`).join('')}<label><input type="radio" name="amt" value="other"><span>Other</span></label></div>` : ''}<input name="other" type="number" min="${L.min}"${L.max ? ` max="${L.max}"` : ''} step="any" inputmode="decimal" placeholder="Amount (GH₵, from ${L.min})"${sugg.length ? ' hidden' : ' required'}>`
      : most > 1 ? `<label class="byq"><span>How many?</span><input name="qty" type="number" min="1" max="${most}" value="1" inputmode="numeric"></label>` : ''}
      <h3>Your details</h3><input name="name" required maxlength="60" placeholder="Your name" autocomplete="name"><input name="phone" required type="tel" placeholder="Your phone / WhatsApp" autocomplete="tel"><input name="email" type="email" placeholder="Email for your receipt" autocomplete="email">
      ${L.ask ? `<input name="note" maxlength="300" placeholder="${esc(L.ask)}">` : '<input name="note" maxlength="300" placeholder="Note for us (optional)">'}
      <button class="btn pri" id="byb"></button><p class="hint" id="bye" style="color:var(--red)"></p><p class="hint">Paid safely with Paystack: MoMo or card.</p></form>`
      : `<p class="hint" style="margin-top:14px">To pay, ${wa(`Hello, I want to pay for: ${L.title} (${location.href})`) ? `<a href="${wa(`Hello, I want to pay for: ${L.title} (${location.href})`)}" target="_blank" rel="noopener">WhatsApp us</a>` : 'contact us'} and we will send our MoMo details.</p>`}
    <p class="hint" style="text-align:center;margin-top:12px"><a href="#buy">See everything you can pay for</a></p></div>`;
  const f = el.querySelector('#byf'); if (!f) return;
  const amt = () => L.ptype === 'free' ? (f.amt && f.amt.value !== 'other' ? +f.amt.value : +f.other.value || 0) : L.amount * Math.max(1, Math.min(most, Math.round(+(f.qty ? f.qty.value : 1) || 1)));
  const lab = () => { el.querySelector('#byb').textContent = amt() ? `${L.btn || 'Pay'} ${fmt(amt())} · MoMo or card` : `${L.btn || 'Pay'} · MoMo or card`; };
  f.oninput = f.onchange = () => { if (f.amt) { f.other.hidden = f.amt.value !== 'other'; f.other.required = !f.other.hidden; } lab(); };
  lab();
  f.onsubmit = async e => { e.preventDefault(); const b = el.querySelector('#byb'), er = el.querySelector('#bye'); b.disabled = true; er.textContent = '';
    try { await startPay(api, { for: 'plink', id, amount: amt(), qty: f.qty ? +f.qty.value : 1, name: f.name.value.trim(), phone: f.phone.value.trim(), note: f.note.value.trim() }, f.email.value.trim()); } catch (x) { b.disabled = false; er.textContent = x.message; } };
}
/* ---------- group kitty: #kitty/<booking id> (friends and family chip in) ---------- */
async function kittyPage(el, id) {
  let d; try { d = await api({ a: 'kitty', id }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  document.title = d.title + ' · ' + d.biz.name;
  const pc = d.total ? Math.min(100, Math.round(d.paid / d.total * 100)) : 0, done = d.left <= 0;
  const sugg = [50, 100, 200, 500].filter(a => a < d.left);
  el.innerHTML = `<div class="gf"><div class="gfcard"><p class="mek">${esc(d.biz.name)} · Group kitty</p><h1>🎁 ${esc(d.title)}</h1>${d.note ? `<p class="gfmsg">${esc(d.note)}</p>` : ''}
    <div class="ktbar"><i style="width:${pc}%"></i></div><p><b>${fmt(d.paid)}</b> collected of ${fmt(d.total)}${done ? ' · <b>Complete! Thank you 💜</b>' : ` · ${fmt(d.left)} to go`}</p>
    ${d.gifts.length ? `<div class="ktlist">${d.gifts.map(g => `<div><b>${esc(g.name)}</b>${g.msg ? `<span>“${esc(g.msg)}”</span>` : ''}</div>`).join('')}</div>` : '<p class="hint">Be the first to chip in!</p>'}</div>
    ${done ? '' : d.payOn ? `<form class="gfform" id="ktf"><h3>Chip in</h3><div class="gfam">${sugg.map((a, i) => `<label><input type="radio" name="amt" value="${a}"${i === 1 || sugg.length === 1 ? ' checked' : ''}><span>${fmt(a)}</span></label>`).join('')}<label><input type="radio" name="amt" value="${d.left}"${sugg.length ? '' : ' checked'}><span>All ${fmt(d.left)}</span></label><label><input type="radio" name="amt" value="other"><span>Other</span></label></div>
      <input name="other" type="number" min="5" max="${d.left}" placeholder="Amount (GH₵)" hidden inputmode="numeric"><input name="name" required maxlength="60" placeholder="Your name (shown on this page)"><input name="msg" maxlength="200" placeholder="A message (optional)"><input name="email" type="email" placeholder="Email for your receipt"><button class="btn pri" id="ktb">Chip in with MoMo or card</button><p class="hint" id="kte" style="color:var(--red)"></p><p class="hint">Amounts are not shown to others.</p></form>`
      : `<p class="hint" style="margin-top:14px">To chip in, ${d.biz.whatsapp ? `<a href="${waLink(String(d.biz.whatsapp).replace(/^0/, '233'), 'Hello, I want to chip in to the group kitty: ' + location.href)}" target="_blank" rel="noopener">WhatsApp us</a>` : 'contact us'}.</p>`}</div>`;
  const f = el.querySelector('#ktf'); if (!f) return;
  const amt = () => f.amt.value === 'other' ? +f.other.value || 0 : +f.amt.value;
  f.onchange = () => { f.other.hidden = f.amt.value !== 'other'; };
  f.onsubmit = async e => { e.preventDefault(); const b = el.querySelector('#ktb'), er = el.querySelector('#kte'); b.disabled = true; er.textContent = '';
    try { await startPay(api, { for: 'kitty', id, amount: amt(), name: f.name.value.trim(), msg: f.msg.value.trim() }, f.email.value.trim()); } catch (x) { b.disabled = false; er.textContent = x.message; } };
}
/* ---------- contact forms: #form/<id> ---------- */
async function formPage(el, id) {
  let d; try { d = await api({ a: 'lform', id }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  document.title = d.title + ' · ' + d.biz.name;
  const q = (x, i) => {
    const nm = `q${i}`, rq = x.r ? ' required' : '', lab = `<span>${esc(x.l)}${x.r ? ' <b class="req">*</b>' : ''}</span>`;
    if (x.t === 'area') return `<label class="fld wide">${lab}<textarea name="${nm}" rows="3"${rq}></textarea></label>`;
    if (x.t === 'date') return `<label class="fld">${lab}<input name="${nm}" type="date"${rq}></label>`;
    if (x.t === 'choice') return `<label class="fld">${lab}<select name="${nm}"${rq}><option value=""></option>${x.o.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label class="fld">${lab}<input name="${nm}"${rq}></label>`;
  };
  el.innerHTML = `<div class="me"><p class="mek">${esc(d.biz.name)}</p><h1>${esc(d.title)}</h1>${d.intro ? `<p class="sub" style="white-space:pre-line">${esc(d.intro)}</p>` : ''}
    <form class="form lfform" id="lff"><label class="fld"><span>Your name <b class="req">*</b></span><input name="name" required autocomplete="name"></label>
      <label class="fld"><span>Phone / WhatsApp <b class="req">*</b></span><input name="phone" required type="tel" autocomplete="tel"></label>
      <label class="fld"><span>Email</span><input name="email" type="email" autocomplete="email"></label>
      ${d.qs.map(q).join('')}
      <label class="chk wide"><input type="checkbox" name="optin"> Send me offers and mini-session dates (you can stop any time)</label>
      <button class="btn pri wide" id="lfb">Send</button><p class="hint wide" id="lfe" style="color:var(--red)"></p></form></div>`;
  const f = el.querySelector('#lff');
  f.onsubmit = async e => {
    e.preventDefault(); const b = el.querySelector('#lfb'), er = el.querySelector('#lfe'); b.disabled = true; er.textContent = '';
    try {
      await api({ a: 'lsend', id, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), optin: f.optin.checked, vid: webVid(), ans: d.qs.map((_, i) => f[`q${i}`].value.trim()) });
      el.innerHTML = `<div class="me"><h1>✓ Thank you!</h1><p class="sub" style="white-space:pre-line">${esc(d.thanks || 'We have your message and will get back to you soon.')}</p>${d.biz.whatsapp ? `<p class="mef"><a href="${waLink(String(d.biz.whatsapp).replace(/^0/, '233'), `Hello, I just filled in "${d.title}".`)}" target="_blank" rel="noopener">WhatsApp us</a></p>` : ''}</div>`;
    } catch (x) { b.disabled = false; er.textContent = x.message; }
  };
}
/* ---------- link in bio: #links/<source> ---------- */
async function linksPage(el, src) {
  let d; try { d = await api({ a: 'links', src: src || '' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const here = location.origin + location.pathname, ph = id => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w900`;
  const items = (d.items.length ? d.items : LINK_DEFAULTS).map(x => ({ ...x, href: linkHref(x, d.biz, here) })).filter(x => x.href);
  document.title = d.biz.name;
  el.innerHTML = `<div class="lk">
    ${d.cover ? `<div class="lkc" style="background-image:url('${esc(ph(d.cover))}')"></div>` : ''}
    <img class="lkl" src="./logo-192.png" alt="">
    <h1>${esc(d.biz.name)}</h1>${d.tag ? `<p class="lkt">${esc(d.tag)}</p>` : ''}
    ${d.count ? `<a class="lkr" href="${here}#portfolio">★ ${d.avg.toFixed(1)} · ${d.count} review${d.count === 1 ? '' : 's'}</a>` : ''}
    ${d.about ? `<p class="lka">${esc(d.about)}</p>` : ''}
    <nav class="lkb">${items.map(x => `<a href="${esc(x.href)}" data-lk="${esc(x.id)}"${/^https?:/.test(x.href) && !x.href.startsWith(here) ? ' target="_blank" rel="noopener"' : ''}><span>${esc(x.ic || '🔗')}</span>${esc(x.t)}</a>`).join('')}</nav>
    ${d.photos.length > 1 ? `<div class="lkp">${d.photos.slice(0, 6).map(id => `<a href="${here}#portfolio"><img loading="lazy" alt="" src="${esc(ph(id).replace('=w900', '=w400'))}"></a>`).join('')}</div>` : ''}
    ${d.biz.address ? `<p class="lkf">${esc(d.biz.address)}</p>` : ''}</div>`;
  el.querySelectorAll('[data-lk]').forEach(a => a.addEventListener('click', () => { try { api({ a: 'lhit', id: a.dataset.lk }); } catch { /* counting is best effort */ } }));
}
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
let busyDays = null, busyInfo = null;
const timeLbl = t => { const [h, m] = String(t).split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
/** Days off: null when open, else the note ('' when none). */
function offFor(date) {
  if (!busyInfo || !date) return null;
  const o = (busyInfo.off || []).find(x => date >= x.from && date <= x.to); if (o) return o.note || '';
  return (busyInfo.dow || []).includes(new Date(date + 'T12:00').getDay()) ? '' : null;
}
/** Start times for a day: every slot between the studio's hours, marked taken when it overlaps a booked shoot. */
function slotsFor(date) {
  if (!busyInfo) return [];
  const H = busyInfo.hours || { from: 8, to: 17, step: 60 }, taken = (busyInfo.taken || {})[date] || [], out = [];
  const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
  for (let m = H.from * 60; m <= H.to * 60; m += H.step) {
    const t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    out.push({ t, label: timeLbl(t), free: !taken.some(([s, e]) => m >= mins(s) && m < mins(e)) });
  }
  return out;
}
const longDay = d => /^\d{4}-\d\d-\d\d$/.test(d || '') ? new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const waLink = (n, text) => n ? `https://wa.me/${String(n).replace(/\D/g, '')}${text ? '?text=' + encodeURIComponent(text) : ''}` : '';

/* ---------- #quote/<booking id>: the client reads the quotation and accepts it (Lenslyst-style) ---------- */
async function quotePage(el, id) {
  let d;
  try { d = await api({ a: 'quote', b: id }); } catch (e) { return fail(el, e); }
  document.title = `Quotation ${d.no} · ${d.studio.name}`;
  const draw = () => {
    const ask = waLink(d.studio.whatsapp, `Hello ${d.studio.name}, about quotation ${d.no}: I'd like to change `);
    el.innerHTML = `${head}<div class="card qt">
      <p class="qtk">Quotation <b>${esc(d.no)}</b>${d.date ? ` · ${esc(longDay(d.date))}` : ''}</p>
      <h1 class="ptitle" style="font-size:24px;text-align:left">${d.first ? `Hello ${esc(d.first)},` : 'Your quotation'}</h1>
      <p class="sub">${esc(d.title || '')}${d.when ? ` · ${esc(d.when)}` : ''}</p>
      <table class="qtt"><tbody>${d.items.map(x => `<tr><td><b>${esc(x.t)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ''}</td><td class="n">${x.a < 0 ? '−' : ''}${fmt(Math.abs(x.a))}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td>Total</td><td class="n">${fmt(d.total)}</td></tr>${d.dep ? `<tr class="qtdep"><td>Deposit to book the date</td><td class="n">${fmt(d.dep)}</td></tr>` : ''}</tfoot></table>
      ${d.incl.length ? `<h2 class="qth">What's included</h2><ul class="qti">${d.incl.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${d.sched.length ? `<h2 class="qth">Payment plan</h2><ul class="qti">${d.sched.map(x => `<li>${esc(x.label)}: <b>${fmt(x.amount)}</b>${x.due ? ` by ${esc(longDay(x.due))}` : ''}</li>`).join('')}</ul>` : ''}
      ${d.terms ? `<p class="hint" style="margin-top:12px">${esc(d.terms).replace(/\n/g, '<br>')}</p>` : ''}
      ${d.accepted ? `<div class="qtok">✓ Accepted by <b>${esc(d.accepted.name)}</b> on ${esc(whenSigned(d.accepted.at))}.</div>
          ${d.dep && d.payOn ? payButton('', d.dep) : ''}
          ${d.dep && d.studio.momo ? `<p class="qtpay">${d.payOn ? 'Or send' : 'To book your date, send'} the deposit of <b>${fmt(d.dep)}</b> by MoMo to <b>${esc(d.studio.momo)}</b>${d.studio.momoName ? ` (${esc(d.studio.momoName)})` : ''} and use <b>${esc(d.no)}</b> as the reference.</p>` : ''}
          ${d.studio.whatsapp ? `<a class="btn wa" href="${waLink(d.studio.whatsapp, `Hello ${d.studio.name}, I accepted quotation ${d.no}.`)}" target="_blank" rel="noopener">Tell us on WhatsApp</a>` : ''}`
        : d.expired ? `<div class="qtok qtold">This quote ended on ${esc(longDay(d.valid))}. Please ask us for an updated one.</div>${ask ? `<a class="btn wa" href="${ask}" target="_blank" rel="noopener">Ask on WhatsApp</a>` : ''}`
        : `<form class="qtf" id="qf">${d.valid ? `<p class="hint">This quote is open until ${esc(longDay(d.valid))}.</p>` : ''}
          <label class="fld"><span>Type your full name to accept</span><input name="name" autocomplete="name" required></label>
          <div class="row"><button class="btn pri" id="go">Accept quote</button>${ask ? `<a class="btn" href="${ask}" target="_blank" rel="noopener">Ask for changes</a>` : ''}</div><p class="hint" id="err" style="color:var(--red)"></p></form>`}
      </div>`;
    if (d.accepted && d.payOn) wirePay(el, api, { for: 'booking', id, part: 'deposit' });
    const f = document.getElementById('qf');
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const btn = document.getElementById('go'), err = document.getElementById('err');
      if (f.elements.name.value.trim().length < 3) return (err.textContent = 'Please type your full name.');
      btn.disabled = true; btn.textContent = 'Accepting…';
      try { d = await api({ a: 'qaccept', b: id, name: f.elements.name.value.trim() }); draw(); }
      catch (er) { btn.disabled = false; btn.textContent = 'Accept quote'; err.textContent = er.message; }
    };
  };
  draw();
}

/* ---------- a password gate shared by the upload and brand kit pages ---------- */
function pinGate(el, d, retry) {
  el.innerHTML = `${head}<div class="card qt"><h1 class="ptitle" style="font-size:22px">${esc(d.title || '')}</h1><form class="qtf" id="pg"><label class="fld"><span>Password</span><input name="p" type="password" autocomplete="off" required></label><button class="btn pri">Open</button>${d.wrong ? '<p class="hint" style="color:var(--red)">That password is not right.</p>' : ''}</form></div>`;
  document.getElementById('pg').onsubmit = e => { e.preventDefault(); retry(e.target.p.value.trim()); };
}
const lines = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return p; });

/* ---------- #up/<id>: clients send files straight into the studio's Drive (Playbook-style drop link) ---------- */
async function uploadPage(el, id, pin = sessionStorage.getItem('jsu-' + id) || '') {
  let d;
  try { d = await api({ a: 'drop', id, pin }); } catch (e) { return fail(el, e); }
  if (d.need === 'pin') return pinGate(el, d, p => { sessionStorage.setItem('jsu-' + id, p); uploadPage(el, id, p); });
  document.title = `Send files · ${d.studio.name}`;
  el.innerHTML = `${head}<div class="card qt">
    <p class="qtk">${esc(d.studio.name)} · Send us your files</p>
    <h1 class="ptitle" style="font-size:24px;text-align:left">${esc(d.title)}</h1>
    ${d.note ? `<p>${esc(d.note).replace(/\n/g, '<br>')}</p>` : ''}
    <form class="qtf" id="uf"><label class="fld"><span>Your name</span><input name="name" autocomplete="name" value="${esc(localStorage.getItem('jsg-name') || '')}" required></label>
      <label class="updrop" id="upd"><input type="file" multiple id="upf" hidden><b>Tap to choose files</b><small>or drop them here · photos, videos, documents · up to 5 GB each</small></label></form>
    <div id="upl" class="upl"></div><p class="hint" id="upm"></p></div>`;
  const f = document.getElementById('uf'), list = document.getElementById('upl'), msg = document.getElementById('upm');
  const kb = n => n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
  const send = async files => {
    const who = f.elements.name.value.trim();
    if (who.length < 2) { msg.textContent = 'Please type your name first.'; f.elements.name.focus(); return; }
    localStorage.setItem('jsg-name', who); msg.textContent = '';
    let ok = 0;
    for (const file of files) {
      const row = document.createElement('div'); row.className = 'upr';
      row.innerHTML = `<span>${esc(file.name)} <small>${kb(file.size)}</small></span><i><b></b></i><em>Waiting…</em>`;
      list.prepend(row);
      const bar = row.querySelector('b'), st = row.querySelector('em');
      try {
        const { url } = await api({ a: 'upinit', id, pin, name: who, name2: file.name, size: file.size, type: file.type });
        st.textContent = 'Sending…';
        const fid = await new Promise((res, rej) => {
          const x = new XMLHttpRequest(); x.open('PUT', url);
          x.upload.onprogress = e => { if (e.lengthComputable) bar.style.width = Math.round(e.loaded / e.total * 100) + '%'; };
          x.onload = () => x.status < 300 ? res((JSON.parse(x.responseText || '{}')).id || '') : rej(new Error('Google said ' + x.status));
          x.onerror = () => rej(new Error('The internet dropped. Please try again.'));
          x.send(file);
        });
        await api({ a: 'updone', id, pin, name: who, name2: file.name, size: file.size, fid });
        bar.style.width = '100%'; st.textContent = '✓ Sent'; row.classList.add('ok'); ok++;
      } catch (e) { st.textContent = e.message; row.classList.add('bad'); }
    }
    msg.textContent = ok ? `${ok} file${ok === 1 ? '' : 's'} sent. Thank you! You can add more.` : '';
  };
  document.getElementById('upf').onchange = e => { send([...e.target.files]); e.target.value = ''; };
  const dz = document.getElementById('upd');
  dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); };
  dz.ondragleave = () => dz.classList.remove('on');
  dz.ondrop = e => { e.preventDefault(); dz.classList.remove('on'); send([...e.dataTransfer.files]); };
}

/* ---------- #kit/<id>: a client's brand kit (logos, colours, fonts, approved photos, documents) ---------- */
async function kitPage(el, id, pin = sessionStorage.getItem('jsk-' + id) || '') {
  let d;
  try { d = await api({ a: 'kit', id, pin }); } catch (e) { return fail(el, e); }
  if (d.need === 'pin') return pinGate(el, d, p => { sessionStorage.setItem('jsk-' + id, p); kitPage(el, id, p); });
  document.title = `${d.title} brand kit`;
  const dl = u => { const m = String(u).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/); return m ? `https://drive.google.com/uc?export=download&id=${m[1]}` : u; };
  const logos = lines(d.logos), cols = lines(d.colours), fonts = lines(d.fonts), photos = lines(d.photos), docs = lines(d.docs);
  el.innerHTML = `${head}<div class="card kit">
    <p class="qtk">Brand kit · prepared by ${esc(d.studio.name)}</p>
    <h1 class="ptitle" style="font-size:28px;text-align:left">${esc(d.title)}</h1>
    ${d.intro ? `<p>${esc(d.intro).replace(/\n/g, '<br>')}</p>` : ''}
    ${logos.length ? `<h2 class="qth">Logos</h2><div class="kitg">${logos.map(([n, u]) => `<figure><div class="kitl" style="background-image:url('${esc(imgSrc(u || n))}')"></div><figcaption>${esc(u ? n : 'Logo')}<a href="${esc(dl(u || n))}" target="_blank" rel="noopener">Download</a></figcaption></figure>`).join('')}</div>` : ''}
    ${cols.length ? `<h2 class="qth">Colours</h2><div class="kitc">${cols.map(([n, hex, ...o]) => { const h = /^#?[0-9a-f]{3,8}$/i.test(hex || '') ? (hex[0] === '#' ? hex : '#' + hex) : '#ccc'; return `<button data-copy="${esc(h)}" title="Copy ${esc(h)}"><i style="background:${esc(h)}"></i><b>${esc(n)}</b><small>${esc([h.toUpperCase(), ...o].join(' · '))}</small></button>`; }).join('')}</div><p class="hint">Tap a colour to copy its code.</p>` : ''}
    ${fonts.length ? `<h2 class="qth">Fonts</h2><ul class="qti">${fonts.map(([n, u]) => `<li><b>${esc(n)}</b>${u ? ` · <a href="${esc(u)}" target="_blank" rel="noopener">get it</a>` : ''}</li>`).join('')}</ul>` : ''}
    ${photos.length ? `<h2 class="qth">Approved photos</h2><div class="kitp">${photos.map(([u, cap]) => `<figure><a href="${esc(dl(u))}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(imgSrc(u))}" alt="${esc(cap || '')}"></a>${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
    ${docs.length ? `<h2 class="qth">Documents</h2><div class="list">${docs.map(([n, u]) => `<a class="btn" style="margin:0 8px 8px 0" href="${esc(u || n)}" target="_blank" rel="noopener">📄 ${esc(u ? n : 'Document')}</a>`).join('')}</div>` : ''}
    ${d.rules ? `<h2 class="qth">How to use the brand</h2><p>${esc(d.rules).replace(/\n/g, '<br>')}</p>` : ''}
  </div>`;
  el.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => { const s = b.querySelector('small'), t = s.textContent; s.textContent = 'Copied!'; setTimeout(() => { s.textContent = t; }, 1200); }));
}

/* ---------- #pay/<booking id>: pay the deposit or balance online (OurPixo / Pixsilos-style) ---------- */
async function payPage(el, id) {
  let d;
  try { d = await api({ a: 'paypage', id }); } catch (e) { return fail(el, e); }
  document.title = `Pay ${d.studio.name}`;
  const part = d.dep > 0 ? 'deposit' : 'balance', due = d.dep > 0 ? d.dep : d.balance;
  el.innerHTML = `${head}<div class="card qt">
    <p class="qtk">${esc(d.studio.name)} · ${esc(d.code)}</p>
    <h1 class="ptitle" style="font-size:24px;text-align:left">${d.first ? `Hello ${esc(d.first)},` : 'Your payment'}</h1>
    <p class="sub">${esc([d.service, d.pkg, d.date && longDay(d.date)].filter(Boolean).join(' · '))}</p>
    <table class="qtt"><tbody><tr><td>Total</td><td class="n">${fmt(d.total)}</td></tr><tr><td>Paid so far</td><td class="n">${fmt(d.paid)}</td></tr></tbody>
      <tfoot><tr><td>${d.balance > 0 ? (d.dep > 0 ? 'Deposit to pay now' : 'Balance to pay') : 'Balance'}</td><td class="n">${fmt(d.balance > 0 ? due : 0)}</td></tr></tfoot></table>
    ${d.balance <= 0 ? '<div class="qtok">✓ Everything is paid. Thank you!</div>'
      : `${d.on && part === 'balance' && d.tips !== false ? `<div class="tipbox"><p>Happy with our work? Add a tip for the team (optional)</p><div class="gfam">${[0, 5, 10, 15].map(p => `<label><input type="radio" name="tip" value="${Math.round(due * p / 100)}"${p ? '' : ' checked'}><span>${p ? `${p}% · ${fmt(Math.round(due * p / 100))}` : 'No tip'}</span></label>`).join('')}</div></div>` : ''}${d.on ? payButton('', due, !d.email) : ''}${d.on && d.dep > 0 && d.balance > d.dep ? `<form class="payf" data-pay2><button class="btn payb">Or pay the full balance: ${fmt(d.balance)}</button><p class="hint payerr" style="color:var(--red)"></p></form>` : ''}
        ${d.studio.momo ? `<p class="qtpay">${d.on ? 'Or send' : 'Send'} it by MoMo to <b>${esc(d.studio.momo)}</b>${d.studio.momoName ? ` (${esc(d.studio.momoName)})` : ''} with <b>${esc(d.code)}</b> as the reference.</p>` : ''}
        ${d.studio.whatsapp ? `<a class="btn wa" href="${waLink(d.studio.whatsapp, `Hello ${d.studio.name}, about my payment for ${d.code}.`)}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}`}
  </div>`;
  const tipOf = () => +((el.querySelector('[name=tip]:checked') || {}).value || 0);
  wirePay(el, api, () => ({ for: 'booking', id, part, tip: tipOf() }));
  el.querySelectorAll('[name=tip]').forEach(r => r.onchange = () => { const b = el.querySelector('[data-pay] .payb'); if (b) b.textContent = `Pay ${fmt(due + tipOf())} now · MoMo or card`; });
  const f2 = el.querySelector('[data-pay2]');
  if (f2) f2.onsubmit = async e => { e.preventDefault(); const b = f2.querySelector('button'); b.disabled = true; try { await startPay(api, { for: 'booking', id, part: 'balance' }, (el.querySelector('[data-pay] input[name=email]') || {}).value || ''); } catch (x) { b.disabled = false; f2.querySelector('.payerr').textContent = x.message; } };
}

/* ---------- #v/<id>: film review with notes at exact times, versions and approval ---------- */
const mmss = t => t === null || t === undefined ? '' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const parseT = v => { const m = String(v || '').trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$|^(\d+)$/); if (!m) return null; return m[4] ? +m[4] : (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]); };
function player(link) {
  const yt = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  if (yt) return { kind: 'yt', html: `<iframe id="vp" src="https://www.youtube.com/embed/${yt[1]}?enablejsapi=1&rel=0&playsinline=1&origin=${encodeURIComponent(location.origin)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="Film"></iframe>` };
  const dr = link.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
  if (dr) return { kind: 'drive', id: dr[1], html: `<iframe id="vp" src="https://drive.google.com/file/d/${dr[1]}/preview" allow="autoplay; fullscreen" allowfullscreen title="Film"></iframe>` };
  return { kind: 'file', html: `<video id="vp" src="${esc(link)}" controls playsinline preload="metadata"></video>` };
}
async function filmPage(el, id) {
  let d;
  try { d = await api({ a: 'vr', r: id }); } catch (e) { return fail(el, e); }
  document.title = `${d.title} · ${d.studio.name}`;
  let cut = Math.max(0, d.cuts.length - 1), ytTime = null, review = false;
  const myName = () => localStorage.getItem('jsg-name') || '';
  // YouTube tells the page the current time once we ask it to (no extra script needed).
  window.onmessage = e => {
    if (!/youtube\.com$/.test(new URL(e.origin).hostname)) return;
    try { const m = JSON.parse(e.data); if (m.info && typeof m.info.currentTime === 'number') ytTime = m.info.currentTime; } catch { /* not ours */ }
  };
  const draw = () => {
    if (!d.cuts.length) { el.innerHTML = `${head}<div class="card"><h1 class="ptitle">${esc(d.title)}</h1><p class="sub" style="text-align:center">The film is not ready yet. We'll send you a message when it is.</p></div>`; return; }
    if (d.ok && d.style !== 'review' && !review) { // approved: the link becomes a delivery page
      const ac = d.cuts[d.ok.cut] || d.cuts[d.cuts.length - 1], ap = player(ac.link);
      const dl = !d.dl ? '' : ap.kind === 'drive' ? `https://drive.google.com/uc?export=download&id=${ap.id}` : ap.kind === 'file' ? ac.link : '';
      document.body.classList.add('vdbody', 'vd-' + d.style);
      el.innerHTML = `<div class="vdel vd-${d.style}">
        <p class="vdk">${esc(d.studio.name)} presents</p>
        <div class="vrp vdp">${ap.html}</div>
        <h1 class="vdt">${esc(d.title)}</h1>
        ${d.msg ? `<p class="vdm">${esc(d.msg).replace(/\n/g, '<br>')}</p>` : ''}
        <div class="vda">${dl ? `<a class="btn pri" href="${esc(dl)}" target="_blank" rel="noopener">Download the film</a>` : ''}${d.studio.whatsapp ? `<a class="btn" href="https://wa.me/${esc(String(d.studio.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">Message us</a>` : ''}<button class="btn" id="vdshare">Share</button></div>
        <p class="vdf">Approved by ${esc(d.ok.name)} · ${esc(whenSigned(d.ok.at))} · <button class="cglk" id="vdrev">See the review notes</button></p></div>`;
      document.getElementById('vdrev').onclick = () => { review = true; document.body.classList.remove('vdbody', 'vd-' + d.style); draw(); };
      document.getElementById('vdshare').onclick = () => { const u = location.href; if (navigator.share) navigator.share({ title: d.title, url: u }).catch(() => {}); else navigator.clipboard.writeText(u).then(() => tell('Link copied')); };
      return;
    }
    const c = d.cuts[cut], p = player(c.link), latest = cut === d.cuts.length - 1;
    const notes = d.notes.filter(n => n.cut === cut).sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9) || a.at.localeCompare(b.at));
    const canNow = p.kind !== 'drive';
    el.innerHTML = `${head}<div class="card vr">
      <p class="qtk">${esc(d.studio.name)} · Film review${d.code ? ' · ' + esc(d.code) : ''}</p>
      <h1 class="ptitle" style="font-size:24px;text-align:left">${esc(d.title)}</h1>
      ${d.cuts.length > 1 ? `<div class="vrtabs" role="tablist">${d.cuts.map((x, i) => `<button role="tab" aria-selected="${i === cut}" data-cut="${i}">${esc(x.name)}${i === d.cuts.length - 1 ? ' <em>newest</em>' : ''}</button>`).join('')}</div>` : ''}
      <div class="vrp">${p.html}</div>
      ${d.ok ? `<div class="qtok">✓ Approved by <b>${esc(d.ok.name)}</b> on ${esc(whenSigned(d.ok.at))}${d.cuts[d.ok.cut] ? ` (${esc(d.cuts[d.ok.cut].name)})` : ''}.</div>` : ''}
      ${d.dl && latest && p.kind === 'drive' ? `<a class="btn" href="https://drive.google.com/uc?export=download&id=${esc(p.id)}" target="_blank" rel="noopener">Download this film</a>` : d.dl && latest && p.kind === 'file' ? `<a class="btn" href="${esc(c.link)}" download>Download this film</a>` : ''}
      <h2 class="qth">Notes on ${esc(c.name)} <small>${notes.length || ''}</small></h2>
      ${notes.length ? `<ul class="vrn">${notes.map(n => `<li class="${n.done ? 'done' : ''}">${n.t !== null ? `<button class="vrt" data-t="${n.t}"${canNow ? '' : ' disabled'}>${mmss(n.t)}</button>` : '<span class="vrt">General</span>'}<div><p>${esc(n.text)}</p><small>${esc(n.name)}${n.done ? ' · fixed ✓' : ''}</small></div></li>`).join('')}</ul>` : '<p class="hint">No notes yet. Pause where you want a change and write it below.</p>'}
      <form class="qtf" id="nf">
        <div class="vrrow"><label class="fld" style="width:120px"><span>At (min:sec)</span><input name="t" inputmode="numeric" placeholder="1:25"></label>${canNow ? '<button type="button" class="btn sm" id="now">Use the time now</button>' : '<p class="hint" style="align-self:end">Pause the film and type the time you see.</p>'}</div>
        <label class="fld"><span>Your note</span><textarea name="text" rows="3" placeholder="e.g. Please use the other photo of the headmistress here" required></textarea></label>
        <label class="fld"><span>Your name</span><input name="name" autocomplete="name" value="${esc(myName())}" required></label>
        <div class="row"><button class="btn pri" id="add">Add note</button>${latest && !d.ok ? '<button type="button" class="btn ok" id="appr">Approve this cut</button>' : ''}</div><p class="hint" id="err" style="color:var(--red)"></p></form>
      </div>`;
    el.querySelectorAll('[data-cut]').forEach(b => b.onclick = () => { cut = +b.dataset.cut; ytTime = null; draw(); });
    const vp = document.getElementById('vp');
    if (p.kind === 'yt') vp.onload = () => vp.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
    const seek = t => { if (p.kind === 'yt') vp.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [t, true] }), '*'); else if (p.kind === 'file') { vp.currentTime = t; vp.play(); } vp.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    el.querySelectorAll('button.vrt[data-t]').forEach(b => b.onclick = () => seek(+b.dataset.t));
    const f = document.getElementById('nf'), err = document.getElementById('err');
    const now = document.getElementById('now');
    if (now) now.onclick = () => { const t = p.kind === 'file' ? vp.currentTime : ytTime; if (t === null || t === undefined) { err.textContent = 'Play the film first, then tap again.'; return; } f.elements.t.value = mmss(t); if (p.kind === 'file') vp.pause(); else vp.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); f.elements.text.focus(); };
    const send = async (a, btn) => {
      err.textContent = '';
      const name = f.elements.name.value.trim();
      if (name.length < 2) return (err.textContent = 'Please type your name.');
      const body = { a, r: id, cut, name };
      if (a === 'vnote') {
        if (f.elements.text.value.trim().length < 2) return (err.textContent = 'Please write your note.');
        const raw = f.elements.t.value.trim(), t = raw ? parseT(raw) : null;
        if (raw && t === null) return (err.textContent = 'Write the time like 1:25 (minutes:seconds).');
        Object.assign(body, { text: f.elements.text.value.trim(), t });
      } else if (!await ask(`Approve ${c.name}? This tells us the film is final.`)) return;
      localStorage.setItem('jsg-name', name);
      btn.disabled = true;
      try { d = await api(body); draw(); } catch (er) { btn.disabled = false; err.textContent = er.message; }
    };
    f.onsubmit = e => { e.preventDefault(); send('vnote', document.getElementById('add')); };
    const ap = document.getElementById('appr'); if (ap) ap.onclick = () => send('vok', ap);
  };
  draw();
}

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
