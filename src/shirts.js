// The T-shirts page: #shirts
//   #shirts            the collection: ready-made designs by category, and "Customise yours"
//   #shirts/d/<id>     one design: shirt type, sizes and how many of each, add to basket
//   #shirts/design     make your own: colour, shirt type, your text and your logo on the front and back
//   #shirts/basket     the basket and checkout (one order, priced by the server)
//   #shirts/done       thank you, the order code, pay
// Orders are tracked on the same page as frames (#frames/track/<code>).
import { esc, fmt, imgSrc } from './ui.js';
import { api, visitor } from './frames.js';
import { shirtPrice, SHIRT_DEFAULTS } from './logic.js';
import { payButton, wirePay } from './pay.js';

let data = null;
const KEY = 'jss-basket';
const basket = {
  get() { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } },
  set(l) { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 30))); },
};
const typeOf = id => (data.types || []).find(t => t.id === id) || data.types[0];
const designOf = id => (data.designs || []).find(d => d.id === id);
const lineTotal = it => { const d = it.design ? designOf(it.design) : null; return shirtPrice(typeOf(it.type), { sizes: it.sizes, extra: d ? d.extra : 0, back: !!(it.back && (it.back.art || it.back.text)), backPrice: data.back }); };
const basketTotal = () => basket.get().reduce((n, it) => n + (lineTotal(it).total || 0), 0);
const from = d => Math.min(...data.types.map(t => t.price)) + (d ? d.extra : 0);
const wa = b => (b.whatsapp ? `https://wa.me/${String(b.whatsapp).replace(/\D/g, '')}` : '');
const toast = m => { const t = document.createElement('p'); t.className = 'shtoast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); };
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
const sizesTxt = z => Object.entries(z || {}).filter(([, n]) => n > 0).map(([k, n]) => `${k} × ${n}`).join(', ');

/** A T-shirt drawn in any colour (front or back), so a personalised shirt can be shown without a photo. */
export function teeSVG(hex, side = 'front') {
  const dark = (() => { const h = String(hex || '#fff').replace('#', ''), f = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, 'f'); const [r, g, b2] = [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b2 * 114) / 1000 < 90; })();
  const line = dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.12)';
  const neck = side === 'back' ? 'M150 40 Q200 54 250 40' : 'M150 40 Q200 92 250 40';
  return `<svg viewBox="0 0 400 440" class="shtee" aria-hidden="true"><defs><linearGradient id="shg" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".10"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
    <path d="M150 40 L95 58 L20 120 L62 178 L105 150 L105 420 Q200 432 295 420 L295 150 L338 178 L380 120 L305 58 L250 40 Q200 ${side === 'back' ? 54 : 92} 150 40 Z" fill="${esc(hex)}" stroke="${line}" stroke-width="2"/>
    <path d="M150 40 L95 58 L20 120 L62 178 L105 150 L105 420 Q200 432 295 420 L295 150 L338 178 L380 120 L305 58 L250 40 Q200 ${side === 'back' ? 54 : 92} 150 40 Z" fill="url(#shg)"/>
    <path d="${neck}" fill="none" stroke="${line}" stroke-width="7"/><path d="M105 150 L105 175 M295 150 L295 175" stroke="${line}" stroke-width="2"/></svg>`;
}
// where prints go, in % of the drawing: the chest on the front, the upper back on the back
const AREA = { front: { l: 31, t: 24, w: 38, h: 50 }, back: { l: 31, t: 18, w: 38, h: 56 } };

export async function shirtsPage(el, id, sub) {
  if (!data) {
    try { data = await api({ a: 'shirts' }); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
    // nothing saved in Settings → T-shirts yet: sell the starter range
    if (!(data.types || []).length) data = { ...data, types: SHIRT_DEFAULTS.types, colours: (data.colours || []).length ? data.colours : SHIRT_DEFAULTS.colours, back: data.back || SHIRT_DEFAULTS.back, days: SHIRT_DEFAULTS.days };
    if (!(data.designs || []).length) data = { ...data, designs: SHIRT_DEFAULTS.designs };
  }
  const b = data.biz || {};
  document.title = `T-shirts · ${b.name || 'jOsei Media Hub'}`;
  el.classList.add('fpw', 'shw');
  if (!document.getElementById('shfonts')) { const l = document.createElement('link'); l.id = 'shfonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Archivo+Black&family=Great+Vibes&family=Playfair+Display:wght@700&display=swap'; document.head.appendChild(l); }
  if (!(data.types || []).length) { el.innerHTML = `${top(b)}<div class="shempty"><h1>T-shirts are coming soon.</h1><p>${wa(b) ? `<a href="${wa(b)}" target="_blank" rel="noopener">WhatsApp us</a> to order one now.` : ''}</p></div>`; return; }
  const page = id === 'd' ? design1(designOf(sub)) : id === 'design' ? designer() : id === 'basket' ? basketPage() : id === 'done' ? done() : collection(id);
  el.innerHTML = `${top(b)}${page.html}${foot(b)}`;
  page.wire && page.wire(el);
  window.scrollTo(0, 0);
}
function top(b) {
  const n = basket.get().length;
  return `<header class="fhd"><a href="#portfolio"><img src="./letterhead.png" alt="${esc(b.name || 'jOsei Media Hub')}"></a><nav><a href="#portfolio">Portfolio</a>${data && data.pbooks ? '<a href="#photobook">Photobooks</a>' : ''}${data && data.frames ? '<a href="#frames">Frames</a>' : ''}<a href="#shirts">T-shirts</a><a href="#frames/track">Track order</a><a class="fpill shbag" href="#shirts/basket">🛍 Basket${n ? ` <i>${n}</i>` : ''}</a></nav></header>`;
}
const foot = b => `<footer class="shft"><span>${esc(b.name || 'jOsei Media Hub')}</span>${b.phones ? `<span>✆ ${esc(b.phones)}</span>` : ''}${b.address ? `<span>⌂ ${esc(b.address)}</span>` : ''}${wa(b) ? `<a href="${wa(b)}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}</footer>`;

/* ---------- the collection ---------- */
let cat = '';
function collection() {
  const D = data.designs || [], cats = [...new Set(D.map(d => d.cat).filter(Boolean))];
  const list = D.filter(d => !cat || d.cat === cat);
  return {
    html: `<section class="shhero"><div><p class="shk">${esc((data.biz.name || 'jOsei Media').toUpperCase())} T-SHIRTS</p><h1>The <em>Collection</em></h1>
        <p>Ready-made designs, or your own name, logo or artwork on a shirt. Pick your style, choose your sizes, and we print it for you.</p>
        <div class="shcta"><a class="shbtn" href="#shop">Shop shirts →</a><a class="shbtn ghost" href="#shirts/design">Personalise yours ↗</a></div></div></section>
      <section class="shshop" id="shop"><p class="shcount">${D.length} design${D.length === 1 ? '' : 's'}</p><div class="shlay">
        ${cats.length ? `<aside><p class="shk">CATEGORIES</p>${['', ...cats].map(c => `<button data-cat="${esc(c)}" class="${c === cat ? 'on' : ''}">${c ? esc(c) : 'All categories'}</button>`).join('')}</aside>` : ''}
        <div class="shgrid"><a class="shcard own" href="#shirts/design"><span class="shpic">${teeSVG((data.colours[0] || {}).hex || '#ffffff')}<b>Aa</b></span><div><h3>Customise yours</h3><p>Your name, logo or artwork. Choose the colour, design it, then pick sizes and quantities.</p><u>Personalise →</u></div></a>
        ${list.map(d => `<a class="shcard" href="#shirts/d/${esc(d.id)}"><span class="shpic">${d.pic ? `<img src="${esc(imgSrc(d.pic))}" alt="${esc(d.name)}" loading="lazy">` : teeSVG('#222')}</span><div><h3>${esc(d.name)}</h3><em>From ${fmt(from(d))}</em>${d.desc ? `<p>${esc(d.desc.length > 120 ? d.desc.slice(0, 118) + '…' : d.desc)}</p>` : ''}<u>View shirt</u></div></a>`).join('')}</div></div></section>
      ${types()}`,
    wire: el => {
      el.querySelectorAll('[data-cat]').forEach(x => x.onclick = () => { cat = x.dataset.cat; shirtsPage(el, ''); });
      const a = el.querySelector('a[href="#shop"]'); if (a) a.onclick = e => { e.preventDefault(); el.querySelector('#shop').scrollIntoView({ behavior: 'smooth' }); };
    },
  };
}
/** What each blank shirt is, the colours, sizes and the back print, so clients know what they are getting. */
const types = () => `<section class="shinfo"><h2>The shirts we print on</h2><div class="shtypes">${data.types.map(t => `<div><b>${esc(t.name)}</b><em>${fmt(t.price)}</em><p>${esc(t.desc || '')}</p></div>`).join('')}</div>
  <p class="shnote">Sizes ${esc(data.sizes.join(', '))}${data.colours.length ? ` · ${data.colours.length} colours for your own design` : ''}${data.back ? ` · printing the back too adds ${fmt(data.back)} a shirt` : ''} · ready in about ${esc(data.days)} working days.</p></section>`;

/* ---------- sizes: how many of each ---------- */
const sizeRows = z => `<div class="shsz">${data.sizes.map(k => `<label><span>${esc(k)}</span><button type="button" data-dn="${esc(k)}" aria-label="One less ${esc(k)}">−</button><input data-sz="${esc(k)}" inputmode="numeric" value="${+(z[k] || 0) || ''}" placeholder="0" aria-label="How many ${esc(k)}"><button type="button" data-up="${esc(k)}" aria-label="One more ${esc(k)}">+</button></label>`).join('')}</div>`;
function wireSizes(root, z, then) {
  const set = (k, n) => { z[k] = Math.max(0, Math.min(500, Math.round(+n || 0))); if (!z[k]) delete z[k]; root.querySelector(`[data-sz="${CSS.escape(k)}"]`).value = z[k] || ''; then(); };
  root.querySelectorAll('[data-sz]').forEach(i => i.oninput = () => set(i.dataset.sz, i.value.replace(/\D/g, '')));
  root.querySelectorAll('[data-up]').forEach(x => x.onclick = () => set(x.dataset.up, (z[x.dataset.up] || 0) + 1));
  root.querySelectorAll('[data-dn]').forEach(x => x.onclick = () => set(x.dataset.dn, (z[x.dataset.dn] || 0) - 1));
}
const typeCards = sel => `<div class="shtps">${data.types.map(t => `<button type="button" data-ty="${esc(t.id)}" aria-pressed="${t.id === sel}"><b>${esc(t.name)}</b><em>${fmt(t.price)}</em><small>${esc(t.desc || '')}</small></button>`).join('')}</div>`;

/* ---------- one ready-made design ---------- */
function design1(d) {
  if (!d) return { html: '<div class="shempty"><h1>That shirt is not here any more.</h1><p><a href="#shirts">See the collection</a></p></div>' };
  const it = { design: d.id, type: data.types[0].id, sizes: {} };
  return {
    html: `<div class="shpage"><a class="shback" href="#shirts">← The collection</a><div class="shone"><div class="shbig">${d.pic ? `<img src="${esc(imgSrc(d.pic))}" alt="${esc(d.name)}">` : teeSVG('#222')}</div>
      <div><p class="shk">${esc(d.cat || 'THE COLLECTION')}</p><h1>${esc(d.name)}</h1><p class="shprice" id="shp"></p>${d.desc ? `<p class="shdesc">${esc(d.desc)}</p>` : ''}
        <p class="shlbl">SHIRT TYPE</p>${typeCards(it.type)}
        <p class="shlbl">SIZES <small>how many of each</small></p>${sizeRows(it.sizes)}
        <label class="shfld">Anything else (optional)<input id="shnt" maxlength="300" placeholder="e.g. a name on the back sleeve"></label>
        <button class="shbtn wide" id="shadd">Add to basket</button><p class="sherr" id="sherr"></p></div></div></div>`,
    wire: el => {
      const sum = () => { const p = shirtPrice(typeOf(it.type), { sizes: it.sizes, extra: d.extra }); el.querySelector('#shp').innerHTML = `${fmt(typeOf(it.type).price + d.extra)}<small> a shirt</small>${p.ok ? ` · <b>${p.qty} shirt${p.qty === 1 ? '' : 's'}: ${fmt(p.total)}</b>` : ''}`; el.querySelector('#shadd').textContent = p.ok ? `Add ${p.qty} to basket · ${fmt(p.total)}` : 'Add to basket'; };
      el.querySelectorAll('[data-ty]').forEach(x => x.onclick = () => { it.type = x.dataset.ty; el.querySelectorAll('[data-ty]').forEach(y => y.setAttribute('aria-pressed', y === x)); sum(); });
      wireSizes(el, it.sizes, sum); sum();
      el.querySelector('#shadd').onclick = () => {
        const p = shirtPrice(typeOf(it.type), { sizes: it.sizes, extra: d.extra });
        if (!p.ok) { el.querySelector('#sherr').textContent = p.msg; return; }
        basket.set([...basket.get(), { ...it, notes: el.querySelector('#shnt').value.trim().slice(0, 300) }]);
        toast('Added to your basket'); location.hash = '#shirts/basket';
      };
    },
  };
}

/* ---------- make your own ---------- */
const FONTS = { Poppins: "'Poppins',sans-serif", Serif: "'Playfair Display',Georgia,serif", Bold: "'Archivo Black','Arial Black',sans-serif", Script: "'Great Vibes',cursive" };
const INKS = ['#ffffff', '#151515', '#2f6b3e', '#e8742c', '#9a9a9a', '#c62828', '#1565c0', '#1b2a49', '#f4c430', '#e57399', '#7b3fa0', '#d8c8a8'];
let D = null; // the shirt being designed (kept while moving around the page)
const blankSide = () => ({ text: '', tc: '', font: 'Poppins', art: '', an: '', url: '', file: null, ap: { x: 50, y: 42, w: 60 }, tp: { x: 50, y: 18, w: 80 } });
function designer() {
  D ||= { type: data.types[0].id, colour: (data.colours[0] || {}).name || '', side: 'front', front: blankSide(), back: blankSide(), sizes: {}, notes: '' };
  const hex = () => ((data.colours.find(c => c.name === D.colour) || data.colours[0] || {}).hex || '#ffffff');
  return {
    html: `<div class="shpage"><a class="shback" href="#shirts">← The collection</a><p class="shk">PERSONALISE</p><h1 class="shh">Make it yours.</h1>
      <div class="shmake"><div class="shstage"><div class="shsides"><button data-side="front">Front</button><button data-side="back">Back</button></div><div class="shmock" id="shmock"></div><p class="shhint">Drag your text or artwork to move it. Pull the corner dot to make it bigger or smaller.</p></div>
      <div class="shctl">
        ${data.colours.length ? `<p class="shlbl">SHIRT COLOUR <span id="shcn"></span></p><div class="shcols">${data.colours.map(c => `<button data-col="${esc(c.name)}" title="${esc(c.name)}" style="background:${esc(c.hex)}"></button>`).join('')}</div>` : ''}
        <p class="shlbl">SHIRT TYPE</p>${typeCards(D.type)}${data.back ? `<p class="shsmall">Printing the back too adds ${fmt(data.back)} a shirt.</p>` : ''}
        <p class="shlbl" id="shsl"></p>
        <textarea id="shtx" rows="2" maxlength="120" placeholder="Your name, brand or message"></textarea>
        <div class="shrow"><span class="shsmall">Text colour</span><div class="shinks">${INKS.map(c => `<button data-ink="${c}" style="background:${c}" aria-label="Text colour ${c}"></button>`).join('')}</div></div>
        <div class="shrow"><span class="shsmall">Letters</span><div class="shfonts">${Object.entries(FONTS).map(([k, f]) => `<button data-font="${k}" style="font-family:${f}">${k}</button>`).join('')}</div></div>
        <p class="shlbl">LOGO OR ARTWORK</p><label class="shup" id="shupl">⬆ Upload artwork <small>PNG with a clear background prints best</small><input type="file" id="shart" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden></label><button class="shlink" id="shrm" hidden>Remove the artwork</button>
        <p class="shlbl">SIZES <small>how many of each</small></p>${sizeRows(D.sizes)}
        <label class="shfld">Anything else (optional)<textarea id="shnt" rows="2" maxlength="300" placeholder="e.g. names on each shirt, a date you need them by">${esc(D.notes)}</textarea></label>
        <p class="shsum" id="shsum"></p><button class="shbtn wide" id="shadd">Add to basket</button><p class="sherr" id="sherr"></p></div></div></div>`,
    wire: el => {
      const S = () => D[D.side];
      const mock = el.querySelector('#shmock');
      const draw = () => {
        const A = AREA[D.side], s = S();
        mock.innerHTML = `${teeSVG(hex(), D.side)}<div class="sharea" style="left:${A.l}%;top:${A.t}%;width:${A.w}%;height:${A.h}%">
          ${s.url || s.art ? `<div class="shobj" data-o="ap" style="left:${s.ap.x}%;top:${s.ap.y}%;width:${s.ap.w}%"><img src="${esc(s.url || `https://drive.google.com/thumbnail?id=${s.art}&sz=w600`)}" alt="Your artwork" draggable="false"><i></i></div>` : ''}
          ${s.text ? `<div class="shobj txt" data-o="tp" style="left:${s.tp.x}%;top:${s.tp.y}%;width:${s.tp.w}%;color:${esc(s.tc || (hex() === '#151515' || /^#(0|1|2)/.test(hex()) ? '#ffffff' : '#151515'))};font-family:${FONTS[s.font] || FONTS.Poppins}"><span>${esc(s.text).replace(/\n/g, '<br>')}</span><i></i></div>` : ''}</div>`;
        fit(); wireDrag();
        el.querySelectorAll('[data-side]').forEach(x => x.setAttribute('aria-pressed', x.dataset.side === D.side));
        el.querySelectorAll('[data-col]').forEach(x => x.setAttribute('aria-pressed', x.dataset.col === D.colour));
        el.querySelectorAll('[data-ink]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ink === s.tc));
        el.querySelectorAll('[data-font]').forEach(x => x.setAttribute('aria-pressed', x.dataset.font === s.font));
        const cn = el.querySelector('#shcn'); if (cn) cn.textContent = D.colour;
        el.querySelector('#shsl').textContent = D.side === 'front' ? 'FRONT TEXT' : 'BACK TEXT';
        el.querySelector('#shtx').value = s.text;
        el.querySelector('#shrm').hidden = !(s.url || s.art);
        sum();
      };
      // text grows to fill its box: the box width sets the letter size
      const fit = () => mock.querySelectorAll('.shobj.txt').forEach(t => { const w = t.getBoundingClientRect().width, n = Math.max(...t.textContent.split('\n').map(x => x.length), 4); t.style.fontSize = Math.max(8, w / n * 1.7) + 'px'; });
      const wireDrag = () => mock.querySelectorAll('.shobj').forEach(o => {
        const key = o.dataset.o, box = mock.querySelector('.sharea');
        o.onpointerdown = e => {
          e.preventDefault(); o.setPointerCapture(e.pointerId);
          const r = box.getBoundingClientRect(), p = S()[key], sx = e.clientX, sy = e.clientY, start = { ...p }, size = e.target.tagName === 'I';
          o.onpointermove = ev => {
            const dx = (ev.clientX - sx) / r.width * 100, dy = (ev.clientY - sy) / r.height * 100;
            if (size) p.w = Math.max(10, Math.min(100, start.w + dx * 2)); else { p.x = Math.max(0, Math.min(100, start.x + dx)); p.y = Math.max(0, Math.min(100, start.y + dy)); }
            o.style.left = p.x + '%'; o.style.top = p.y + '%'; o.style.width = p.w + '%'; if (size) fit();
          };
          o.onpointerup = () => { o.onpointermove = null; };
        };
      });
      const sum = () => {
        const p = lineTotal({ type: D.type, sizes: D.sizes, back: D.back.url || D.back.text ? { text: 'x' } : null });
        const has = D.front.text || D.front.url || D.front.art || D.back.text || D.back.url || D.back.art;
        el.querySelector('#shsum').innerHTML = `${fmt(p.unit || typeOf(D.type).price + ((D.back.url || D.back.text) ? data.back : 0))} a shirt${D.back.url || D.back.text ? ' (front and back)' : ''}${p.ok ? ` · <b>${p.qty} shirt${p.qty === 1 ? '' : 's'}: ${fmt(p.total)}</b>` : ''}`;
        el.querySelector('#shadd').textContent = p.ok && has ? `Add ${p.qty} to basket · ${fmt(p.total)}` : 'Add to basket';
      };
      el.querySelectorAll('[data-side]').forEach(x => x.onclick = () => { D.side = x.dataset.side; draw(); });
      el.querySelectorAll('[data-col]').forEach(x => x.onclick = () => { D.colour = x.dataset.col; draw(); });
      el.querySelectorAll('[data-ty]').forEach(x => x.onclick = () => { D.type = x.dataset.ty; el.querySelectorAll('[data-ty]').forEach(y => y.setAttribute('aria-pressed', y === x)); sum(); });
      el.querySelectorAll('[data-ink]').forEach(x => x.onclick = () => { S().tc = x.dataset.ink; draw(); });
      el.querySelectorAll('[data-font]').forEach(x => x.onclick = () => { S().font = x.dataset.font; draw(); });
      el.querySelector('#shtx').oninput = e => { S().text = e.target.value.slice(0, 120); const pos = e.target.selectionStart; draw(); const t = el.querySelector('#shtx'); t.focus(); t.setSelectionRange(pos, pos); };
      el.querySelector('#shnt').oninput = e => { D.notes = e.target.value; };
      el.querySelector('#shart').onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 40 * 1024 ** 2) { el.querySelector('#sherr').textContent = 'That file is too big (40 MB is the most).'; return; }
        const s = S(); if (s.url) URL.revokeObjectURL(s.url);
        s.file = f; s.url = URL.createObjectURL(f); s.art = ''; s.an = f.name; draw();
      };
      el.querySelector('#shrm').onclick = () => { const s = S(); if (s.url) URL.revokeObjectURL(s.url); s.url = ''; s.file = null; s.art = ''; draw(); };
      wireSizes(el, D.sizes, sum);
      addEventListener('resize', fit);
      el.querySelector('#shadd').onclick = async () => {
        const err = el.querySelector('#sherr'), btn = el.querySelector('#shadd'); err.textContent = '';
        const has = D.front.text || D.front.url || D.front.art || D.back.text || D.back.url || D.back.art;
        if (!has) { err.textContent = 'Add your text or artwork first.'; return; }
        const p = lineTotal({ type: D.type, sizes: D.sizes });
        if (!p.ok) { err.textContent = p.msg; return; }
        btn.disabled = true;
        try {
          // the artwork goes to us now, so the basket only keeps a link to it
          for (const k of ['front', 'back']) {
            const s = D[k];
            if (s.file && !s.art) { btn.textContent = 'Sending your artwork…'; s.art = await upload(s.file); }
          }
          const side = s => (s.text || s.art ? { text: s.text, tc: s.tc, font: s.font, art: s.art, an: s.an, ap: s.ap, tp: s.tp } : null);
          basket.set([...basket.get(), { type: D.type, colour: D.colour, front: side(D.front), back: side(D.back), sizes: { ...D.sizes }, notes: D.notes.trim().slice(0, 300) }]);
          [D.front, D.back].forEach(s => s.url && URL.revokeObjectURL(s.url)); D = null;
          toast('Added to your basket'); location.hash = '#shirts/basket';
        } catch (e) { err.textContent = e.message || 'The artwork did not send. Please try again.'; btn.disabled = false; sum(); }
      };
      draw();
    },
  };
}
async function upload(f) {
  const { url } = await api({ a: 'sup', name2: f.name, size: f.size, type: f.type || 'image/png' });
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('PUT', url);
    x.onload = () => (x.status < 300 ? res((JSON.parse(x.responseText || '{}')).id || '') : rej(new Error('Google said ' + x.status)));
    x.onerror = () => rej(new Error('The internet dropped. Please try again.'));
    x.send(f);
  });
}

/* ---------- the basket and checkout ---------- */
const mini = it => {
  const d = it.design ? designOf(it.design) : null, c = (data.colours.find(x => x.name === it.colour) || {}).hex || '#ffffff';
  if (d) return d.pic ? `<img src="${esc(imgSrc(d.pic))}" alt="">` : teeSVG('#222');
  const s = it.front || it.back, side = it.front ? 'front' : 'back', A = AREA[side];
  return `<span class="shmini">${teeSVG(c, side)}${s && s.art ? `<img style="left:${A.l + A.w * (s.ap.x / 100) - A.w * s.ap.w / 200}%;top:${A.t + A.h * s.ap.y / 100 - 6}%;width:${A.w * s.ap.w / 100}%" src="https://drive.google.com/thumbnail?id=${esc(s.art)}&sz=w200" alt="">` : ''}${s && s.text ? `<b style="color:${esc(s.tc || '#151515')}">${esc(s.text.slice(0, 14))}</b>` : ''}</span>`;
};
function basketPage() {
  const L = basket.get(), b = data.biz || {};
  if (!L.length) return { html: '<div class="shpage"><h1 class="shh">Your basket is empty.</h1><p><a class="shbtn" href="#shirts">See the shirts</a></p></div>' };
  return {
    html: `<div class="shpage"><a class="shback" href="#shirts">← Keep shopping</a><h1 class="shh">Your basket</h1><div class="shbask"><div>${L.map((it, i) => { const d = it.design ? designOf(it.design) : null, p = lineTotal(it); return `<div class="shline"><span class="shlp">${mini(it)}</span><div><b>${esc(d ? d.name : 'Your own design')}</b><small>${esc(typeOf(it.type).name)}${it.colour && !d ? ` · ${esc(it.colour)}` : ''}${it.back ? ' · front and back' : ''}</small><small>${esc(sizesTxt(it.sizes))}</small>${it.notes ? `<small>“${esc(it.notes)}”</small>` : ''}</div><div class="shlr"><b>${p.ok ? fmt(p.total) : esc(p.msg)}</b><small>${p.ok ? `${p.qty} × ${fmt(p.unit)}` : ''}</small><button data-rm="${i}">Remove</button></div></div>`; }).join('')}</div>
      <form class="shck" id="shck"><h2>Checkout</h2><p class="shtot">Shirts <b>${fmt(basketTotal())}</b></p>
        <input name="name" placeholder="Full name" autocomplete="name" required value="${esc(localStorage.getItem('jsg-name') || '')}">
        <input name="phone" type="tel" inputmode="tel" placeholder="Phone / WhatsApp (we SMS your order code)" autocomplete="tel" required>
        <input name="email" type="email" placeholder="Email (optional)" autocomplete="email">
        ${(data.locs || []).length ? `<select name="loc" required><option value="">Pick up or delivery?</option>${data.locs.map(l => `<option value="${esc(l.id)}">${l.kind === 'delivery' ? 'Deliver to ' : 'Pick up at '}${esc(l.name)}${l.fee ? ` (+${fmt(l.fee)})` : ''}</option>`).join('')}</select>` : ''}
        <textarea name="address" rows="2" placeholder="Delivery address / landmark" hidden></textarea>
        <textarea name="notes" rows="2" placeholder="Anything else (a date you need them by…)"></textarea>
        <p class="shsmall">Ready in about ${esc(data.days)} working days. You pay with MoMo or card after you order.</p>
        <button class="shbtn wide" id="shgo">Place my order</button><p class="sherr" id="sherr"></p></form></div></div>`,
    wire: el => {
      el.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { const l = basket.get(); l.splice(+x.dataset.rm, 1); basket.set(l); shirtsPage(el, 'basket'); });
      const f = el.querySelector('#shck');
      if (f.loc) f.loc.onchange = () => { const l = data.locs.find(x => x.id === f.loc.value); f.address.hidden = !(l && l.kind === 'delivery'); };
      f.onsubmit = async e => {
        e.preventDefault();
        const btn = el.querySelector('#shgo'), err = el.querySelector('#sherr'); btn.disabled = true; err.textContent = '';
        localStorage.setItem('jsg-name', f.name.value.trim());
        try {
          const v = visitor();
          const r = await api({ a: 'sorder', v, name: f.name.value, phone: f.phone.value, email: f.email.value, loc: f.loc ? f.loc.value : '', address: f.address.value, notes: f.notes.value, items: basket.get(), link: location.origin + location.pathname });
          sessionStorage.setItem('jss-done', JSON.stringify({ ...r, v }));
          basket.set([]); location.hash = '#shirts/done';
        } catch (x) { err.textContent = x.message; btn.disabled = false; }
      };
    },
  };
}
function done() {
  let r = null; try { r = JSON.parse(sessionStorage.getItem('jss-done') || 'null'); } catch { /* none */ }
  const b = data.biz || {};
  if (!r) return { html: '<div class="shpage"><p>No new order here. <a href="#frames/track">Track an order</a></p></div>' };
  return {
    html: `<div class="shpage shdone"><span class="shok">✓</span><h1 class="shh">Thank you!</h1><p>We have your T-shirt order.${r.ready ? ` It should be ready between <b>${esc(day(r.ready.from))}</b> and <b>${esc(day(r.ready.to))}</b>.` : ''} ${r.delivery ? 'Our delivery team will call you before they come.' : 'We will call you when it is ready to pick up.'}</p>
      <p>Order code: <b class="shcode">${esc(r.track)}</b> · Total <b>${fmt(r.total)}</b>. We sent the code to your phone.</p>
      ${r.payOn && r.id ? payButton('', r.total) : ''}
      ${b.momo ? `<p class="shsmall">${r.payOn ? 'Or pay' : 'To pay now:'} MoMo <b>${esc(b.momo)}</b>${b.momoName ? ` (${esc(b.momoName)})` : ''}, reference <b>${esc(r.track)}</b>.</p>` : ''}
      <p><a class="shbtn" href="#frames/track/${esc(r.track)}">Track your order</a> ${wa(b) ? `<a class="shbtn ghost" href="${wa(b)}?text=${encodeURIComponent(`Hello, I just placed T-shirt order ${r.track}.`)}" target="_blank" rel="noopener">WhatsApp us</a>` : ''}</p></div>`,
    wire: el => { if (r.payOn && r.id) wirePay(el, api, { for: 'order', id: r.id, v: r.v }); },
  };
}
