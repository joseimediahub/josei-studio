// Rates & packages: load the jOsei rate cards, send a rate card on WhatsApp, and price a job (best options first).
import { CARDS, COURSES, SESSIONS, ITEMS, liveItems, cardText, bestRates, quoteText, cardFor, hoursBetween, money, payText } from './ratecards.js';
import { esc } from './ui.js';

const waUrl = (phone, text) => { const d = String(phone || '').replace(/\D/g, '').replace(/^0/, '233'); return `https://wa.me/${d}?text=${encodeURIComponent(text)}`; };
const sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, n]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
const cardOpts = () => Object.entries(CARDS).map(([k, c]) => [k, `${c.emoji} ${c.short}`]);
async function copy(text, toast) { try { await navigator.clipboard.writeText(text); toast('Copied. Paste it in WhatsApp.', 'ok'); } catch { toast('Could not copy: select the text and copy it.', 'error'); } }

/** How many catalogue items are not yet in the price list. */
export const missing = rates => { const have = new Set(rates.map(r => r.key).filter(Boolean)); return ITEMS.filter(i => !have.has(i.key)); };

/** Add the missing rate card items as rate rows (George's own rows stay as they are). */
export function importCards(M, toast, ctx) {
  const todo = missing(M.L('rate'));
  if (!todo.length) { toast('All the jOsei rate cards are already in your price list.', 'ok'); return 0; }
  const cards = [...new Set(todo.map(i => CARDS[i.card].short))].join(', ');
  // asked in the app's own window: some phones and installed apps block the browser's confirm() without showing it
  if (ctx) {
    ctx.open(`<div class="sh"><h2>Add the rate cards</h2><button class="x" data-close>✕</button></div>
      <p>Add <b>${todo.length} prices</b> from the jOsei rate cards to your price list?</p><p class="hint">${esc(cards)}</p>
      <p class="hint">Your own packages stay as they are. You can change or switch off any price afterwards.</p>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn pri" id="rimpok">Add ${todo.length} prices</button><button class="btn" data-close>Cancel</button></div>`,
    sh => { sh.querySelectorAll('[data-close]').forEach(b => b.onclick = ctx.close); document.getElementById('rimpok').onclick = () => { addAll(M, todo); ctx.close(); toast(`Added ${todo.length} prices. They save to the server in the next minute or two; keep the app open.`, 'ok'); ctx.after && ctx.after(); }; });
    return 0;
  }
  addAll(M, todo); toast(`Added ${todo.length} prices`, 'ok'); return todo.length;
}
function addAll(M, todo) {
  for (const i of todo) M.add('rate', { key: i.key, card: i.card, cat: i.cat, name: i.name, price: i.price, unit: i.unit, incl: i.incl, active: 'Yes' });
}

/** The "Send a rate card" sheet. ctx: { M, open, close, toast, client } */
export function sendSheet(ctx, card = 'wed') {
  const { M, toast } = ctx, c = ctx.client;
  ctx.open(`<div class="sh"><h2>Send a rate card</h2><button class="x" data-close>✕</button></div>
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:end"><label class="fld" style="flex:1;min-width:180px"><span>Rate card</span>${sel('rcard', cardOpts(), card)}</label>
    <label class="row" style="gap:6px;margin-bottom:10px"><input type="checkbox" id="rdet"> Show what’s included</label></div>
    <div id="rgroups" class="rcg"></div>
    <label class="fld"><span>Message (you can edit it)</span><textarea id="rtxt" rows="14"></textarea></label>
    ${payText(M.biz) ? '' : '<p class="hint">Add your MoMo and bank details in Settings → Business so they show at the bottom.</p>'}
    <label class="fld"><span>Client’s WhatsApp number (optional)</span><input id="rph" type="tel" value="${esc(c ? c.wa || c.phone || '' : '')}" placeholder="e.g. 024 000 0000"></label>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" id="rwa">Open in WhatsApp</button><button class="btn" id="rcopy">📋 Copy</button></div>`, sh => {
    const $s = q => sh.querySelector(q);
    const draw = (keepGroups) => {
      const k = $s('#rcard').value, gs = [...new Set(ITEMS.filter(i => i.card === k).map(i => i.group))];
      if (!keepGroups) $s('#rgroups').innerHTML = gs.length > 1 ? `<small class="hint">Sections to include:</small>${gs.map(g => `<label class="chip c-grey"><input type="checkbox" value="${esc(g)}" checked> ${esc(g)}</label>`).join('')}` : '';
      const on = [...sh.querySelectorAll('#rgroups input:checked')].map(x => x.value);
      $s('#rtxt').value = cardText(k, M.L('rate'), M.biz, { detail: $s('#rdet').checked, groups: gs.length > 1 ? on : null });
      sh.querySelectorAll('#rgroups input').forEach(x => x.onchange = () => draw(true));
    };
    $s('#rcard').onchange = () => draw(); $s('#rdet').onchange = () => draw(true); draw();
    $s('#rcopy').onclick = () => copy($s('#rtxt').value, toast);
    $s('#rwa').onclick = () => window.open(waUrl($s('#rph').value, $s('#rtxt').value), '_blank', 'noopener');
  });
}

/** The "Price a job" sheet. ctx: { M, open, close, toast, booking, client, onUse(fields) } */
export function priceSheet(ctx, pre = {}) {
  const { M, toast } = ctx, b = ctx.booking || {}, c = ctx.client;
  const st = { card: pre.card || (b.id ? cardFor(b) : 'wed'), hours: pre.hours ?? hoursBetween(b.stime, b.etime), items: [] };
  const what = String(b.etype || b.service || '').toLowerCase();
  ctx.open(`<div class="sh"><h2>${b.id ? 'Best price for this job' : 'Price a job'}</h2><button class="x" data-close>✕</button></div>
    <p class="hint">Tick what the client wants. jOsei works out the packages from your rate cards, cheapest or best value first.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><label class="fld" style="flex:1;min-width:180px"><span>Kind of job</span>${sel('pcard', cardOpts(), st.card)}</label>
    <label class="fld" style="width:120px"><span>Hours</span><input id="phrs" type="number" min="0" step="0.5" value="${st.hours || ''}" placeholder="e.g. 4"></label>
    <label class="fld" style="width:150px"><span>Budget (optional)</span><input id="pbud" type="number" min="0" step="50" placeholder="GH₵"></label></div>
    <div id="pform"></div><div id="pout"></div>`, sh => {
    const $s = q => sh.querySelector(q);
    const checks = (list, name) => `<div class="pchk">${list.map(([k, n, on]) => `<label><input type="checkbox" name="${name}" value="${k}"${on ? ' checked' : ''}> ${n}</label>`).join('')}</div>`;
    const itemRow = (cardKey, i) => {
      const its = ITEMS.filter(x => x.card === cardKey && (cardKey !== 'design' || x.key.startsWith('design.add.')) && (cardKey !== 'drone' || x.key.startsWith('drone.add.'))), x = st.items[i], it = its.find(y => y.key === x.key) || its[0];
      return `<div class="row prow" data-i="${i}" style="gap:6px;flex-wrap:wrap;align-items:end">${sel('pi' + i, its.map(y => [y.key, `${y.name} (${money(y.price)}${y.unit && y.unit !== 'each' && y.unit !== 'per event' ? ' ' + y.unit : ''})`]), it.key)}
        ${it.sqft ? `<input class="pw" type="number" min="0" step="0.5" placeholder="width ft" value="${x.w || ''}" style="width:90px"><input class="ph" type="number" min="0" step="0.5" placeholder="height ft" value="${x.h || ''}" style="width:90px">` : ''}
        <input class="pq" type="number" min="0" step="1" value="${x.qty ?? 1}" style="width:70px" title="How many"><button class="btn sm" data-del="${i}">✕</button></div>`;
    };
    const form = () => {
      const k = st.card, sv = b.service || '';
      const parts = ['frames', 'books', 'print', 'design', 'family', 'studio', 'rent', 'train'].includes(k) ? '' : checks([['photo', '📷 Photos', !b.id || !sv || /photo/i.test(sv)], ['video', '🎥 Video', /video/i.test(sv)], ['reels', '📱 Reels', /reel/i.test(b.service || '')], ['drone', '🚁 Drone', /drone/i.test(b.service || '')], ['live', '📡 Live streaming', /live/i.test(b.service || '')]].filter(([x]) => !(k === 'drone' && x !== 'drone')), 'pp');
      let extra = '';
      if (k === 'wed') extra = checks([['eng', 'Engagement', /engag/.test(what)], ['white', 'White wedding', !/engag|thanks/.test(what)], ['thanks', 'Thanksgiving', /thanks/.test(what)]], 'pev') + `<label class="row" style="gap:6px"><input type="checkbox" id="psame"> Engagement and wedding on the same day</label>`;
      if (k === 'funeral') extra = `<div class="row" style="gap:8px;flex-wrap:wrap"><label class="fld" style="width:220px"><span>Days</span>${sel('pdays', [['1', '1 day: burial'], ['2', '2 days: wake + burial'], ['3', '3 days: wake + burial + thanksgiving']], '1')}</label><label class="row" style="gap:6px"><input type="checkbox" id="prush"> Booked less than 7 days before</label></div>`;
      if (k === 'nikah') extra = `<label class="fld" style="width:280px"><span>Days</span>${sel('pdays', [['1', '1 day: Nikah or Walima'], ['2', '2 days: Nikah + Walima'], ['3', '3 days: + henna night or pre-wedding']], /walima/i.test(what) && /nikah/i.test(what) ? '2' : '1')}</label>`;
      if (k === 'rent') extra = `<label class="fld" style="width:140px"><span>Days</span><input id="pdays" type="number" min="1" step="1" value="1"></label>`;
      if (k === 'studio') { const pk = String(b.package || '').toLowerCase(); extra = `<label class="fld" style="width:280px"><span>Kind of session</span>${sel('psess', SESSIONS, /^kids/.test(pk) ? 'kids' : /^birthday/.test(pk) || /birthday/.test(what) ? 'adult' : /^maternity/.test(pk) || /maternity/.test(what) ? 'maternity' : 'portrait')}</label>`; }
      if (k === 'train') extra = `<h3 style="margin-top:6px">Courses</h3>` + checks(COURSES.map(([c, n]) => [c, n, false]), 'pcourse');
      if (k === 'short') extra = `<label class="row" style="gap:6px"><input type="checkbox" id="pcorp"${/corporate|ngo|conference|workshop|meeting/i.test(what) ? ' checked' : ''}> Corporate / NGO / institutional rate</label>`;
      if (k === 'design') extra = `<label class="fld"><span>Kind of event</span>${sel('pdcat', [...new Set(ITEMS.filter(i => i.key.endsWith('.flyer')).map(i => i.key.split('.')[1]))].map(x => [x, ITEMS.find(i => i.key === `design.${x}.flyer`).group]), 'wedding')}</label>`;
      if (['print', 'design'].includes(k)) extra += `<label class="row" style="gap:6px"><input type="checkbox" id="prush"> Express (+30%)</label>`;
      const rows = ['frames', 'books', 'print', 'design', 'drone', 'rent'].includes(k);
      if (rows && !st.items.length && ['frames', 'books', 'print', 'rent'].includes(k)) st.items.push({ key: k === 'frames' ? 'frame.A3' : k === 'books' ? 'book.A4' : k === 'rent' ? 'rent.pack.live' : 'print.flex', qty: 1 });
      $s('#pform').innerHTML = parts + extra + (rows ? `<h3 style="margin-top:10px">${k === 'frames' ? 'Frames' : k === 'books' ? 'Photobooks & prints' : k === 'print' ? 'What to print' : k === 'rent' ? 'Equipment' : 'Add-ons'}</h3><div id="prows">${st.items.map((_, i) => itemRow(k, i)).join('')}</div><button class="btn sm" id="padd">+ Add ${k === 'frames' ? 'a frame' : k === 'print' || k === 'rent' || k === 'books' ? 'an item' : 'an add-on'}</button>` : '');
      sh.querySelectorAll('#pform input, #pform select').forEach(x => x.oninput = x.onchange = run);
      const pa = $s('#padd'); if (pa) pa.onclick = () => { const its = ITEMS.filter(y => y.card === k && (k !== 'design' || y.key.startsWith('design.add.')) && (k !== 'drone' || y.key.startsWith('drone.add.'))); st.items.push({ key: its[0].key, qty: 1 }); form(); };
      sh.querySelectorAll('[data-del]').forEach(x => x.onclick = () => { st.items.splice(+x.dataset.del, 1); form(); });
      run();
    };
    const read = () => {
      const k = st.card, v = n => [...sh.querySelectorAll(`input[name="${n}"]:checked`)].map(x => x.value);
      sh.querySelectorAll('.prow').forEach(r => { const i = +r.dataset.i; st.items[i] = { key: r.querySelector('select').value, qty: +r.querySelector('.pq').value || 0, w: +(r.querySelector('.pw') || {}).value || 0, h: +(r.querySelector('.ph') || {}).value || 0 }; });
      return { card: k, ctype: (c && c.ctype) || '', hours: +$s('#phrs').value || 0, budget: +$s('#pbud').value || 0, parts: Object.fromEntries(v('pp').map(x => [x, 1])), events: v('pev'), sameDay: !!($s('#psame') || {}).checked,
        days: +($s('#pdays') || {}).value || 1, rush: !!($s('#prush') || {}).checked, corp: !!($s('#pcorp') || {}).checked, dcat: ($s('#pdcat') || {}).value, session: ($s('#psess') || {}).value || '', items: st.items, courses: v('pcourse') };
    };
    let last = [];
    function run() {
      const req = read(), r = bestRates(req, M.L('rate')); last = r.options;
      const C = CARDS[req.card];
      $s('#pout').innerHTML = `${r.notes.map(n => `<p class="hint">💡 ${esc(n)}</p>`).join('')}<div class="popts">${r.options.map((o, i) => `<div class="popt${i === 0 ? ' best' : ''}">
          <div class="row" style="justify-content:space-between;gap:8px;align-items:start"><div><b>${esc(o.title)}</b>${o.tag ? ` <span class="chip ${i === 0 ? 'c-green' : 'c-grey'}">${esc(o.tag)}</span>` : ''}${o.note ? `<br><small class="hint">${esc(o.note)}</small>` : ''}</div>
          <div style="text-align:right"><b class="ptot">${money(o.total)}</b>${o.was > o.total ? `<br><small class="hint">save ${money(o.was - o.total)}</small>` : ''}</div></div>
          <ul class="plines">${o.lines.map(l => `<li><span>${esc(l.name)}${l.qty > 1 ? ` × ${l.qty}` : ''}</span><span>${money(l.price * l.qty)}</span></li>`).join('')}</ul>
          ${C.dep < 1 ? `<small class="hint">${Math.round(C.dep * 100)}% deposit: ${money(o.total * C.dep)}</small>` : ''}
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sm wa" data-qwa="${i}">WhatsApp</button><button class="btn sm" data-qcp="${i}">📋 Copy</button>${ctx.onUse ? `<button class="btn sm pri" data-use="${i}">Use for this booking</button>` : ''}</div></div>`).join('')}</div>`;
      const msg = i => quoteText(last[i], { first: c ? String(c.nick || c.name || '').split(' ')[0] : '', what: what || C.short.toLowerCase(), biz: M.biz, card: req.card });
      sh.querySelectorAll('[data-qwa]').forEach(x => x.onclick = () => window.open(c ? M.wa(c, msg(+x.dataset.qwa)) : waUrl('', msg(+x.dataset.qwa)), '_blank', 'noopener'));
      sh.querySelectorAll('[data-qcp]').forEach(x => x.onclick = () => copy(msg(+x.dataset.qcp), toast));
      sh.querySelectorAll('[data-use]').forEach(x => x.onclick = () => {
        const o = last[+x.dataset.use], main = liveItems(M.L('rate')).find(i => i.key === (o.lines[0] || {}).key);
        ctx.onUse({ pprice: o.total, depp: C.dep < 1 ? C.dep : '', ...(main && main.row ? { package: main.name, qty: 1 } : {}),
          notes: `${b.notes ? b.notes + '\n\n' : ''}Price (${o.title}): ${o.lines.map(l => `${l.name}${l.qty > 1 ? ` × ${l.qty}` : ''} ${money(l.price * l.qty)}`).join('; ')}. Total ${money(o.total)}.` });
      });
    }
    $s('#pcard').onchange = () => { st.card = $s('#pcard').value; st.items = []; form(); };
    $s('#phrs').oninput = run; $s('#pbud').oninput = run;
    form();
  });
}
