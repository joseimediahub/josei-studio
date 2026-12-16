// Public price lists: #prices (every service) and #prices/<card> (one rate card). Prices come from the rate cards,
// with George's own changes (rate rows with the same key) from the server; if the server can't be reached the printed prices show.
import { CARDS, ITEMS, WED, liveItems, money, payText, bestRates } from './ratecards.js';
import { api } from './book.js';
import { esc } from './ui.js';

const LV = ['Essential', 'Classic', 'Royal'];
const waNum = n => String(n || '').replace(/\D/g, '').replace(/^0/, '233');
const waLink = (biz, text) => `https://wa.me/${waNum(biz.whatsapp || String(biz.phones || '').split(/[,/]/)[0])}?text=${encodeURIComponent(text)}`;
const unitTxt = u => (['per hour', 'per sq ft', 'per page', 'per size', 'per day', 'per course', 'per image'].includes(u) ? ` ${u}` : '');

export async function pricesPage(el, card) {
  let rates = [], biz = {};
  try { const d = await api({ a: 'rates' }); rates = d.rates || []; biz = d.biz || {}; } catch { /* printed prices */ }
  const items = liveItems(rates).filter(i => !(rates.find(r => r.key === i.key && r.active === 'No')));
  const name = biz.name || 'jOsei Media Hub';
  const head = (t, sub) => `<header class="prh"><img src="./letterhead.png" alt="${esc(name)}" onerror="this.remove()"><p class="prtag">Your Precious Memories: Our Priority</p><h1>${esc(t)}</h1>${sub ? `<p class="prsub">${esc(sub)}</p>` : ''}</header>`;
  const foot = () => {
    const pay = payText(biz).replace(/\*/g, '').split('\n').slice(1);
    return `${pay.length ? `<section class="prbox"><h2>💳 Payment</h2>${pay.map(x => `<p>${esc(x)}</p>`).join('')}</section>` : ''}
      <section class="prcta"><a class="pfcta" href="${waLink(biz, `Hello ${name}, I would like to book.`)}" target="_blank" rel="noopener">Book on WhatsApp</a><a class="pfcta o" href="#book">Book online</a><button class="pfcta o" data-interest="${esc(card && CARDS[card] ? CARDS[card].short : 'All services')}|Prices">Send me these prices</button><a class="pfcta o" href="#portfolio">Our portfolio & work</a><a class="pfcta o" href="#prices">All our services</a></section>
      <p class="prfoot">${esc([biz.phones, biz.email, biz.address].filter(Boolean).join(' · '))}</p>`;
  };

  if (!card || !CARDS[card]) {
    document.title = `${name} · Prices`;
    el.innerHTML = head('Our services & prices', 'Tap a service to see every package and price.') + `<div class="prgrid">${Object.entries(CARDS).map(([k, c]) => {
      const its = items.filter(i => i.card === k && i.price > 0 && !/\.add\./.test(i.key)), from = its.length ? Math.min(...its.map(i => i.price)) : 0;
      return `<a class="prtile" href="#prices/${k}"><span class="prem">${c.emoji}</span><b>${esc(c.short)}</b>${from ? `<small>from ${money(from)}${unitTxt(its.find(i => i.price === from).unit)}</small>` : ''}</a>`;
    }).join('')}</div>` + foot();
    return;
  }

  const C = CARDS[card], its = items.filter(i => i.card === card);
  document.title = `${name} · ${C.short}`;
  const ask = i => `<a class="prask" href="${waLink(biz, `Hello ${name}, I'm interested in: ${i.name} (${money(i.price)}${unitTxt(i.unit)}).`)}" target="_blank" rel="noopener">Ask / book</a>`;
  const BASKET = ['rent', 'frames', 'print', 'books', 'design'].includes(card), step = i => `${i.sqft ? `<span class="prsz" data-k="${esc(i.key)}"><input type="number" min="0.5" step="0.5" value="4" aria-label="Width in feet" data-w> × <input type="number" min="0.5" step="0.5" value="6" aria-label="Height in feet" data-h> ft</span>` : ''}<div class="prq" data-k="${esc(i.key)}"><button type="button" data-d="-1" aria-label="One less">−</button><b>0</b><button type="button" data-d="1" aria-label="One more">+</button></div>`;
  let body = '';
  if (card === 'wed') {
    for (const [ek, en, , hs] of WED) {
      const row = li => { const p = ck => its.find(i => i.key === `wed.${ek}.${li}.${ck}`); return `<tr><th>${LV[li]}${hs ? `<small>${hs[li] === 1.5 ? '1½' : hs[li]} hrs</small>` : ''}</th>${['P', 'V', 'PV', 'R'].map(ck => { const x = p(ck); return `<td${ck === 'PV' ? ' class="prhi"' : ''}>${x ? `<a href="${waLink(biz, `Hello ${name}, I'm interested in: ${x.name} (${money(x.price)}).`)}" target="_blank" rel="noopener">${money(x.price)}</a>` : '–'}</td>`; }).join('')}</tr>`; };
      if (!its.some(i => i.key.startsWith(`wed.${ek}.`))) continue;
      const pv = li => its.find(i => i.key === `wed.${ek}.${li}.PV`);
      body += `<section class="prbox"><h2>${esc(en)}</h2><div class="prtw"><table class="prt"><thead><tr><th></th><th>Photo</th><th>Video</th><th>Photo + Video</th><th>Reels</th></tr></thead><tbody>${[0, 1, 2].map(row).join('')}</tbody></table></div>
        <details><summary>What you receive</summary>${[0, 1, 2].map(li => pv(li) ? `<p><b>${LV[li]}:</b> ${esc(pv(li).incl.replace(/\n/g, ' · '))}</p>` : '').join('')}</details></section>`;
    }
    const add = its.filter(i => i.group === 'Add-ons & upgrades');
    if (add.length) body += `<section class="prbox"><h2>Add-ons</h2><ul class="prl">${add.map(i => `<li><span>${esc(i.name)}</span><b>${money(i.price)}${unitTxt(i.unit)}</b></li>`).join('')}</ul></section>`;
  } else {
    for (const g of [...new Set(its.map(i => i.group))]) {
      const gi = its.filter(i => i.group === g), pics = gi.some(i => i.img), small = !pics && gi.every(i => !i.incl);
      const pic = i => `<div class="primg">${i.img ? `<img src="${esc(i.img)}" alt="${esc(i.name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${C.emoji}'}))">` : `<span>${C.emoji}</span>`}</div>`;
      body += `<section class="prbox"><h2>${esc(g)}</h2>${small ? `<ul class="prl${BASKET ? ' prlq' : ''}">${gi.map(i => `<li><span>${esc(i.name)}</span><b>${i.unit === 'from' ? 'from ' : ''}${money(i.price)}${unitTxt(i.unit)}${i.was > i.price ? ` <s>${money(i.was)}</s>` : ''}</b>${BASKET && i.unit !== 'from' ? `<em>${step(i)}</em>` : ''}</li>`).join('')}</ul>`
        : `<div class="prpk${pics ? ' prpics' : ''}">${gi.map(i => `<article>${pics ? pic(i) : ''}<div class="prpkh"><b>${esc(i.name)}</b><span>${i.unit === 'from' ? '<small>from</small> ' : ''}${money(i.price)}${unitTxt(i.unit)}${i.was > i.price ? ` <s>${money(i.was)}</s>` : ''}</span></div>${i.incl ? `<p>${esc(i.incl).replace(/\n/g, '<br>')}</p>` : ''}${BASKET ? step(i) : ask(i)}</article>`).join('')}</div>`}</section>`;
    }
  }
  if (card === 'books') body += `<section class="prbox"><h2>✨ Design it yourself</h2><p>Pick the size and cover, add your photos and lay out the pages online, then send it to us.</p><p><a class="pfcta" href="#photobook">Open the photobook maker</a></p></section>`;
  el.innerHTML = head(C.title, C.intro) + body + `<section class="prbox"><h2>📌 Good to know</h2><ul class="prterms">${C.terms.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` + foot()
    + (BASKET ? `<div class="prbasket" id="prbk" hidden><div class="prbkin"><div class="prbkt"><b id="prbkn"></b><span id="prbktot"></span><small id="prbknote"></small></div>
      ${card === 'rent' ? '<label>Days <input id="prbkd" type="number" min="1" step="1" value="1"></label>' : ''}<label>${card === 'rent' ? 'Pickup' : 'Needed by'} <input id="prbkdate" type="date"></label>${card === 'print' || card === 'design' ? `<label class="prbkc"><input id="prbkx" type="checkbox"> Express${card === 'design' ? ', 24 hrs' : ''} (+30%)</label>` : ''}
      <button type="button" class="pfcta" id="prbksend">Send ${card === 'rent' ? 'booking' : 'order'} on WhatsApp</button><button type="button" class="prbkx" id="prbkclr">Clear</button></div></div>` : '');
  if (BASKET) wireBasket(el, its, rates, biz, name, card);
}

/** Basket on the rental, frames, printing, photobook and design pages: quantities (and sizes in feet for prints), the total, sent to the studio on WhatsApp. */
function wireBasket(el, its, rates, biz, name, card) {
  const KEY = 'jsbasket-' + card, $ = id => el.querySelector('#' + id), rent = card === 'rent';
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  const q = st.q && typeof st.q === 'object' ? st.q : {}, sz = st.sz && typeof st.sz === 'object' ? st.sz : {};
  if (rent && st.days) $('prbkd').value = st.days; if (st.date) $('prbkdate').value = st.date; if ($('prbkx')) $('prbkx').checked = !!st.x;
  $('prbkdate').min = new Date().toISOString().slice(0, 10);
  el.querySelectorAll('.prsz').forEach(x => { const v = sz[x.dataset.k]; if (v) { x.querySelector('[data-w]').value = v.w; x.querySelector('[data-h]').value = v.h; } });
  const days = () => (rent ? Math.max(1, Math.round(+$('prbkd').value || 1)) : 1);
  const calc = () => {
    const list = Object.entries(q).filter(([k, n]) => n > 0 && its.some(i => i.key === k));
    const items = list.map(([key, qty]) => ({ key, qty, ...(sz[key] || { w: 4, h: 6 }) }));
    const o = list.length ? bestRates({ card, days: days(), items, rush: !!($('prbkx') || {}).checked }, rates).options[0] : null;
    return { list, o };
  };
  const draw = () => {
    el.querySelectorAll('.prq').forEach(x => { const n = q[x.dataset.k] || 0; x.querySelector('b').textContent = n; x.classList.toggle('on', n > 0); });
    const { list, o } = calc(), n = list.reduce((a, [, v]) => a + v, 0), d = days();
    $('prbk').hidden = !n; document.body.classList.toggle('prbkon', !!n);
    $('prbkn').textContent = `🧺 ${n} item${n === 1 ? '' : 's'}`;
    $('prbktot').textContent = o ? money(o.total) : '';
    const extra = o && o.lines.find(l => l.key === 'disc' || l.key === 'rush');
    $('prbknote').textContent = [rent ? `${d} day${d > 1 ? 's' : ''}` : '', extra ? `${extra.name.toLowerCase()} applied` : ''].filter(Boolean).join(' · ');
    try { localStorage.setItem(KEY, JSON.stringify({ q, sz, days: d, date: $('prbkdate').value, x: !!($('prbkx') || {}).checked })); } catch {}
  };
  el.querySelectorAll('.prq button').forEach(b => b.onclick = () => { const k = b.closest('.prq').dataset.k; q[k] = Math.max(0, Math.min(50, (q[k] || 0) + +b.dataset.d)); draw(); });
  el.querySelectorAll('.prsz input').forEach(i => i.oninput = () => { const x = i.closest('.prsz'); sz[x.dataset.k] = { w: Math.max(0, +x.querySelector('[data-w]').value || 0), h: Math.max(0, +x.querySelector('[data-h]').value || 0) }; draw(); });
  if ($('prbkd')) $('prbkd').oninput = draw; $('prbkdate').onchange = draw; if ($('prbkx')) $('prbkx').onchange = draw;
  $('prbkclr').onclick = () => { for (const k in q) delete q[k]; draw(); };
  $('prbksend').onclick = () => {
    const { o } = calc(); if (!o) return;
    const date = $('prbkdate').value, L = [`Hello ${name}, I would like to ${rent ? 'rent' : 'order'}:`, ''];
    for (const l of o.lines.filter(l => l.key !== 'disc' && l.key !== 'rush')) { const i = its.find(x => x.key === l.key) || {}; const n = q[l.key] || l.qty; L.push(`• ${l.name}${n > 1 ? ` × ${n}` : ''} – ${money(i.sqft ? l.price * n : i.price * (rent ? 1 : n))}${rent ? (i.unit === 'per day' ? '/day' : ' ' + (i.unit || '')) : ''}`); }
    L.push('');
    if (rent) L.push(`Days: ${days()}`);
    if (date) L.push(`${rent ? 'Pickup' : 'Needed by'}: ${new Date(date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}`);
    for (const l of o.lines.filter(l => l.key === 'disc' || l.key === 'rush')) L.push(`${l.name}: ${money(l.price)}`);
    L.push(`Estimated total: ${money(o.total)}`, '', rent ? 'Please confirm availability. Thank you!' : 'Please confirm the price and when it will be ready. Thank you!');
    window.open(waLink(biz, L.join('\n')), '_blank', 'noopener');
  };
  draw();
}
/** Every price page: [title, hash, description]. */
export const PRICE_LINKS = [['All services & prices', '#prices', 'One page with every service; clients tap the one they want.'],
  ...Object.entries(CARDS).map(([k, c]) => [`${c.emoji} ${c.short} prices`, `#prices/${k}`, c.title])];
export const hasCard = k => ITEMS.some(i => i.card === k);
