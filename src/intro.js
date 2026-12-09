// The page people see before signing in: it shows what jOsei Studio does, using George's own
// portfolio photos, client logos and reviews (all from the public portfolio feed).
// Layout ideas from portfolio-platform landing pages: a pill header, a big serif headline with a
// live "demo" card, a logo strip, "before / after the shoot", numbered features, showcases,
// numbers, reviews and a closing call to action.
import { esc } from './ui.js';
import { api, pfImg, pfPhotos, reviewCard, starsHTML } from './book.js';

const FEATURES = [
  ['Client galleries', 'Deliver photos in a gallery that feels as good as the work: themes, cover styles, watermarks, music and sets for every moment of the day.', ['Selection galleries with a limit', 'Favourites, notes and pinned spots', 'Download straight to the phone, no zip']],
  ['Bookings and calendar', 'Clients book from your packages online. Every shoot lands on one calendar with the team, the place and the time.', ['Online booking page with packages', 'Clash warnings and reminders', 'Google Calendar sync']],
  ['Quotes, invoices and receipts', 'Send a quotation the client accepts online, then invoice and issue receipts on your letterhead.', ['MoMo and card payments (Paystack)', 'Balances and payment reminders', 'Coupons and deposits']],
  ['Clients and follow-ups', 'Every client, every job and every cedi in one profile, with the next follow-up never forgotten.', ['Client profiles and history', 'Important dates and birthdays', 'WhatsApp in one tap']],
  ['Jobs, tasks and the team', 'Turn a booking into a job, split it into tasks and give each person the right access.', ['Roles for admin, secretary and staff', 'Editing and delivery stages', 'Film reviews with time-stamped notes']],
  ['Find my photos', 'Guests take a selfie and see only the photos they appear in, at any event gallery.', ['Face search in the browser', 'Private by design', 'Works on any phone']],
  ['Equipment', 'Know what you own, who has it and when it comes back.', ['Check-out and returns', 'Rental charges', 'Condition and serial numbers']],
  ['Prints, reviews and contracts', 'Sell prints and frames from the gallery, collect reviews after delivery and get contracts signed online.', ['Print and frame orders', 'Star reviews with photos', 'E-signed contracts and questionnaires']],
];

export async function introPage(root, { onSignIn }) {
  document.documentElement.dataset.theme = 'light';
  root.innerHTML = '<div class="itr"><p class="itr-load">Loading…</p></div>';
  if (!document.getElementById('pffont')) { const l = document.createElement('link'); l.id = 'pffont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap'; document.head.appendChild(l); }
  let d = {};
  try { d = await api({ a: 'portfolio' }); } catch { /* the page still works without photos */ }
  const b = d.biz || {}, S = d.sections || [], albums = (d.albums || []).filter(a => a.cover || a.photos);
  const wa = b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '';
  const work = S.filter(s => s.type === 'work');
  const shots = [...work.map(s => pfPhotos(s.photos)[0]), ...S.filter(s => s.type === 'intro').flatMap(s => pfPhotos(s.photos))].filter(Boolean).map(p => p.src);
  const logos = pfPhotos((S.find(s => s.type === 'logos') || {}).photos);
  const nPhotos = albums.reduce((t, a) => t + pfPhotos(a.photos).length, 0);
  const reviews = (d.reviews || []).filter(r => r.text).slice(0, 6);
  const clients = S.filter(s => s.type === 'client');
  const films = S.filter(s => s.type === 'film').length;
  const bg = (src, small = 1) => src ? `background-image:url('${esc(pfImg(src, small))}')` : '';
  const hero = shots.slice(0, 5);

  root.innerHTML = `<div class="itr">
    <div class="itr-top"><span>Studio manager for ${esc(b.name || 'jOsei Media Hub')} · bookings, galleries, payments and the team in one place</span><button class="itr-lk" data-in>Team sign in →</button></div>
    <header class="itr-hd"><a class="itr-logo" href="#"><img src="./logo-192.png" alt=""><b>jOsei <i>Studio</i></b></a>
      <nav><a href="#itr-feat">Features</a><a href="#itr-work">Portfolio</a><a href="#itr-clients">Clients</a><a href="#itr-rev">Reviews</a></nav>
      <span class="itr-hb"><button class="itr-ghost" data-in>Sign in</button><a class="itr-cta" href="#book">Book a shoot</a></span></header>

    <section class="itr-hero">
      <div class="itr-copy"><p class="itr-k">Photography · film · client delivery · Bolgatanga, Ghana</p>
        <h1>Your story, our lens.<br><em>Run every shoot from one place.</em></h1>
        <p class="itr-lead">${esc(b.intro || 'Professional photography and film across Ghana.')} jOsei Studio is how we run it: from the first enquiry to the last download.</p>
        <div class="itr-btns"><button class="itr-cta" data-in>Sign in to the studio</button><a class="itr-ghost" href="#portfolio">See the portfolio</a></div>
        <p class="itr-trust">${d.count ? `${starsHTML(d.avg)} <b>${(+d.avg || 0).toFixed(1)}</b> from ${d.count} client reviews` : ''}${films ? ` · ${films} films and documentaries` : ''}</p></div>
      <div class="itr-demo" aria-label="A look inside jOsei Studio">
        <div class="itr-win"><i></i><i></i><i></i><span>Gallery · delivered</span></div>
        <div class="itr-slides">${hero.map((s, i) => `<span class="itr-slide${i ? '' : ' on'}" style="${bg(s, 0)}"></span>`).join('')}</div>
        <div class="itr-float f1"><b>${nPhotos ? nPhotos.toLocaleString() : '1,000+'}</b><small>photos in the portfolio</small></div>
        <div class="itr-float f2"><span class="itr-dot"></span><div><b>Balance paid</b><small>Downloads unlocked</small></div></div>
        <div class="itr-float f3"><div class="itr-mini">${shots.slice(5, 9).map(s => `<span style="${bg(s)}"></span>`).join('')}</div><small>4 favourites chosen</small></div>
      </div>
    </section>

    ${logos.length ? `<section class="itr-logos" id="itr-clients"><p class="itr-k">Trusted by organisations across Ghana</p><div class="itr-mq"><div>${[...logos, ...logos].map(l => `<img src="${esc(pfImg(l.src))}" alt="${esc(l.cap || '')}" loading="lazy">`).join('')}</div></div></section>` : ''}

    <section class="itr-two"><header class="itr-h"><p class="itr-k">One studio · two moments that matter</p><h2>Win trust before the booking.<br><em>Deliver beautifully after it.</em></h2></header>
      <div class="itr-pair">
        <article><span class="itr-pic" style="${bg(shots[1] || shots[0], 0)}"></span><p class="itr-k">Before the shoot</p><h3>Portfolio, packages and booking</h3><ul><li>A portfolio that shows the work by sector</li><li>Packages and prices clients can book online</li><li>Quotations accepted with one tap</li></ul><a class="itr-lk" href="#portfolio">Open the portfolio →</a></article>
        <article><span class="itr-pic" style="${bg(shots[2] || shots[0], 0)}"></span><p class="itr-k">After the shoot</p><h3>Galleries, selections and payments</h3><ul><li>Client galleries with favourites and selections</li><li>Balances paid by MoMo before downloads</li><li>Photos saved straight to the phone</li></ul><a class="itr-lk" href="#book">Book a shoot →</a></article>
      </div></section>

    <section class="itr-feat" id="itr-feat"><header class="itr-h"><p class="itr-k">Inside jOsei Studio</p><h2>Everything behind a smoother client experience.</h2><p class="itr-sub">The tools our team uses every day, from enquiry to delivery.</p></header>
      <div class="itr-fg">${FEATURES.map(([t, p, l], i) => `<article><span class="itr-n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(t)}</h3><p>${esc(p)}</p><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}</div></section>

    ${albums.length ? `<section class="itr-work" id="itr-work"><header class="itr-h"><p class="itr-k">The work</p><h2>Galleries from real shoots.</h2></header>
      <div class="itr-alb">${albums.slice(0, 8).map(a => `<a href="#portfolio/al-${esc(a.id)}"><span style="${bg(a.cover || (pfPhotos(a.photos)[0] || {}).src)}"></span><b>${esc(a.title)}</b><small>${pfPhotos(a.photos).length} photos · Explore →</small></a>`).join('')}</div>
      <div class="itr-c"><a class="itr-ghost" href="#portfolio">See the full portfolio</a></div></section>` : ''}

    ${work.length ? `<section class="itr-sect"><header class="itr-h"><p class="itr-k">Documentary and NGO work</p><h2>Stories from the field.</h2></header>
      <div class="itr-sg">${work.slice(0, 6).map(s => `<a href="#portfolio/${esc(s.id)}" style="${bg((pfPhotos(s.photos)[0] || {}).src, 0)}"><small>${esc(s.label || '')}</small><b>${esc(s.title)}</b></a>`).join('')}</div></section>` : ''}

    <section class="itr-num"><div><b>${films || '—'}</b><p>Films, documentaries and reels for clients</p></div><div><b>${nPhotos ? nPhotos.toLocaleString() : '—'}</b><p>Photos in the public portfolio</p></div><div><b>${logos.length || clients.length || '—'}</b><p>Organisations and partners we work with</p></div><div><b>${d.count ? (+d.avg).toFixed(1) + '★' : '—'}</b><p>Average rating from ${d.count || 0} client reviews</p></div></section>

    ${reviews.length ? `<section class="itr-rev" id="itr-rev"><header class="itr-h"><p class="itr-k">What clients say</p><h2>Real clients. Real experiences.</h2></header><div class="itr-rg">${reviews.map((r, i) => reviewCard(r, i, 'light')).join('')}</div></section>` : ''}

    <section class="itr-end" style="${bg(shots[3] || shots[0], 0)}"><div><p class="itr-k">Your story, our lens</p><h2>Great work deserves a studio that runs just as well.</h2><div class="itr-btns"><button class="itr-cta" data-in>Team sign in</button><a class="itr-ghost lt" href="#book">Book a shoot</a>${wa ? `<a class="itr-ghost lt" href="${wa}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}</div></div></section>

    <footer class="itr-ft"><div><b>${esc(b.name || 'jOsei Media Hub')}</b><p>${esc(b.address || '')}</p><p>${esc(b.phones || '')}${b.email ? ` · <a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</p></div>
      <nav><a href="#portfolio">Portfolio</a><a href="#book">Book a shoot</a><a href="./privacy.html">Privacy</a><button class="itr-lk" data-in>Team sign in</button></nav></footer>
  </div>`;

  root.querySelectorAll('[data-in]').forEach(x => x.onclick = () => onSignIn());
  root.querySelectorAll('.itr-hd nav a, .itr-logo').forEach(a => a.onclick = e => { e.preventDefault(); const t = a.getAttribute('href'); const el = t.length > 1 && document.querySelector(t); if (el) el.scrollIntoView({ behavior: 'smooth' }); else scrollTo({ top: 0, behavior: 'smooth' }); });
  // the demo card cycles through the photos
  const sl = [...root.querySelectorAll('.itr-slide')]; let k = 0;
  if (sl.length > 1) { const t = setInterval(() => { if (!sl[0].isConnected) return clearInterval(t); sl[k].classList.remove('on'); k = (k + 1) % sl.length; sl[k].classList.add('on'); }, 3800); }
  // sections fade up as they come into view
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    root.querySelectorAll('.itr section:not(.itr-hero)').forEach(s => { s.classList.add('rise'); io.observe(s); });
  }
}
