// Public price lists: #prices (every service) and #prices/<card> (one rate card). Prices come from the rate cards,
// with George's own changes (rate rows with the same key) from the server; if the server can't be reached the printed prices show.
import { CARDS, ITEMS, WED, liveItems, money, payText } from './ratecards.js';
import { api } from './book.js';
import { esc } from './ui.js';

const LV = ['Essential', 'Classic', 'Royal'];
const waNum = n => String(n || '').replace(/\D/g, '').replace(/^0/, '233');
const waLink = (biz, text) => `https://wa.me/${waNum(biz.whatsapp || String(biz.phones || '').split(/[,/]/)[0])}?text=${encodeURIComponent(text)}`;
const unitTxt = u => (['per hour', 'per sq ft', 'per page', 'per size', 'per day', 'per course'].includes(u) ? ` ${u}` : '');

export async function pricesPage(el, card) {
  let rates = [], biz = {};
  try { const d = await api({ a: 'rates' }); rates = d.rates || []; biz = d.biz || {}; } catch { /* printed prices */ }
  const items = liveItems(rates).filter(i => !(rates.find(r => r.key === i.key && r.active === 'No')));
  const name = biz.name || 'jOsei Media Hub';
  const head = (t, sub) => `<header class="prh"><img src="./letterhead.png" alt="${esc(name)}" onerror="this.remove()"><p class="prtag">Your Precious Memories: Our Priority</p><h1>${esc(t)}</h1>${sub ? `<p class="prsub">${esc(sub)}</p>` : ''}</header>`;
  const foot = () => {
    const pay = payText(biz).replace(/\*/g, '').split('\n').slice(1);
    return `${pay.length ? `<section class="prbox"><h2>💳 Payment</h2>${pay.map(x => `<p>${esc(x)}</p>`).join('')}</section>` : ''}
      <section class="prcta"><a class="pfcta" href="${waLink(biz, `Hello ${name}, I would like to book.`)}" target="_blank" rel="noopener">Book on WhatsApp</a><a class="pfcta o" href="#book">Book online</a><a class="pfcta o" href="#prices">All our services</a></section>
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
      body += `<section class="prbox"><h2>${esc(g)}</h2>${small ? `<ul class="prl">${gi.map(i => `<li><span>${esc(i.name)}</span><b>${i.unit === 'from' ? 'from ' : ''}${money(i.price)}${unitTxt(i.unit)}${i.was > i.price ? ` <s>${money(i.was)}</s>` : ''}</b></li>`).join('')}</ul>`
        : `<div class="prpk${pics ? ' prpics' : ''}">${gi.map(i => `<article>${pics ? pic(i) : ''}<div class="prpkh"><b>${esc(i.name)}</b><span>${i.unit === 'from' ? '<small>from</small> ' : ''}${money(i.price)}${unitTxt(i.unit)}${i.was > i.price ? ` <s>${money(i.was)}</s>` : ''}</span></div>${i.incl ? `<p>${esc(i.incl).replace(/\n/g, '<br>')}</p>` : ''}${ask(i)}</article>`).join('')}</div>`}</section>`;
    }
  }
  el.innerHTML = head(C.title, C.intro) + body + `<section class="prbox"><h2>📌 Good to know</h2><ul class="prterms">${C.terms.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` + foot();
}

/** Every price page: [title, hash, description]. */
export const PRICE_LINKS = [['All services & prices', '#prices', 'One page with every service; clients tap the one they want.'],
  ...Object.entries(CARDS).map(([k, c]) => [`${c.emoji} ${c.short} prices`, `#prices/${k}`, c.title])];
export const hasCard = k => ITEMS.some(i => i.card === k);
