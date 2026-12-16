// "Ask about a job": paste a client's message or describe a job. The jOsei assistant (the studio-ai function, Claude)
// reads it into a structured job; the app then prices it from the SAVED rates (bestRates), never from the assistant.
// George checks and changes what it understood, picks an option, and makes a quotation, invoice, booking, draft,
// WhatsApp text or PDF from it. Phone numbers and e-mail addresses are taken out before the text leaves the app,
// and client names are matched here, in the app.
import { CARDS, COURSES, ITEMS, SESSIONS, allItems, bestRates, money, hoursBetween, payText } from './ratecards.js';
import { findPhone } from './parse.js';
import { findByPhone, num, todayISO, okDate } from './logic.js';
import { docFor, docHTML, printDoc } from './docs.js';
import { esc } from './ui.js';
import { ask } from './ask.js';

const PART_CARDS = ['wed', 'nikah', 'bless', 'event', 'funeral', 'short', 'party', 'court'];
const MAIN_ITEMS = ['print', 'frames', 'books', 'rent', 'design', 'drone']; // cards priced by their items
const CORP = ['Corporate', 'NGO', 'Government', 'School'];
const PARTS = [['photo', '📷 Photos'], ['video', '🎥 Video'], ['reels', '📱 Reels'], ['drone', '🚁 Drone'], ['live', '📡 Live streaming']];
const DCATS = [...new Set(ITEMS.filter(i => i.key.endsWith('.flyer')).map(i => i.key.split('.')[1]))];
const CARD_LIST = () => [...Object.entries(CARDS).map(([id, c]) => [id, `${c.emoji} ${c.short}`]), ['own', '⭐ Your own prices']];
// Claude Opus 5.5, US$ per million tokens: input, output, cache read, cache write (5 minutes)
const PRICE = { in: 4, out: 20, cr: 0.2, cw: 5 };
export const aiCost = u => ((+u.input || 0) * PRICE.in + (+u.output || 0) * PRICE.out + (+u.cacheRead || 0) * PRICE.cr + (+u.cacheWrite || 0) * PRICE.cw) / 1e6;

/** Phone numbers and e-mail addresses stay in the app: they are taken out before the text goes to the assistant. */
export const scrub = t => String(t || '')
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]')
  .replace(/(?:\+?233[\s-]?|\b0)[235]\d(?:[\s-]?\d){7}\b/g, '[phone]')
  .replace(/\+\d[\d\s-]{8,}\d/g, '[phone]');

/** The app's request for bestRates from one job the assistant read (and George may have changed). */
export function reqOf(j, ctype = '') {
  const items = (j.items || []).filter(x => x.key && +x.qty > 0).map(x => ({ key: x.key, qty: +x.qty, w: +x.w || 0, h: +x.h || 0 }));
  const main = MAIN_ITEMS.includes(j.card);
  return {
    card: j.card, ctype, budget: +j.budget || 0, hours: +j.hours || hoursBetween(j.start, j.end) || 0,
    parts: Object.fromEntries(PARTS.map(([p]) => [p, j[p] ? 1 : 0]).filter(([, v]) => v)),
    events: j.events || [], sameDay: !!j.same_day, days: +j.days || 1, rush: !!j.rush, corp: !!j.corporate || CORP.includes(ctype),
    dcat: j.design_kind || undefined, courses: j.courses || [], session: j.session || '', items: main ? items : [], extras: main ? [] : items,
  };
}

/** The assistant's job → the app's job (only known values; keys outside the price list were already moved to unpriced). */
export function jobFrom(x = {}) {
  const card = CARDS[x.card] || x.card === 'own' ? x.card : 'event';
  return {
    title: String(x.title || '').slice(0, 120), card, photo: !!x.photo, video: !!x.video, reels: !!x.reels, drone: !!x.drone, live: !!x.live,
    hours: +x.hours || 0, date: okDate(x.date) ? x.date : '', start: /^\d\d:\d\d$/.test(x.start || '') ? x.start : '', end: /^\d\d:\d\d$/.test(x.end || '') ? x.end : '',
    location: String(x.location || '').slice(0, 120), occasion: String(x.occasion || '').slice(0, 80), events: (x.events || []).filter(e => ['eng', 'white', 'thanks'].includes(e)),
    same_day: !!x.same_day, days: Math.max(0, Math.round(+x.days || 0)), rush: !!x.rush, corporate: !!x.corporate, design_kind: DCATS.includes(x.design_kind) ? x.design_kind : '',
    courses: (x.courses || []).filter(c => COURSES.some(([k]) => k === c)), session: SESSIONS.some(([k]) => k === x.session) ? x.session : '', budget: +x.budget || 0,
    items: (x.items || []).map(i => ({ key: i.key, qty: +i.qty || 1, w: +i.width_ft || 0, h: +i.height_ft || 0 })),
    unpriced: (x.unpriced || []).map(u => ({ name: String(u.name || '').slice(0, 120), qty: +u.qty || 1, unit: String(u.unit || '').slice(0, 30), price: '', save: false })),
    wants: wantsOf(x.wants || W0), plan: (Array.isArray(x.plan) ? x.plan : []).map(s => String(s || '').slice(0, 200)).filter(Boolean).slice(0, 10),
    chosen: null,
  };
}

/** Which service and event type (from the app's own lists) a job is. */
export function serviceFor(j, ctype, lists) {
  const S = lists.Services || [], has = s => S.includes(s) ? s : '';
  const o = `${j.occasion || ''} ${j.title || ''}`.toLowerCase();
  const pick = {
    wed: 'Wedding', nikah: 'Wedding', bless: /suuna|aqiqah/.test(o) ? 'Islamic / Suuna Ceremony' : 'Baptism / Christening / Naming', funeral: 'Event Coverage', party: 'Event Coverage',
    event: ctype === 'NGO' ? 'NGO Documentation' : CORP.includes(ctype) || j.corporate ? 'Corporate' : 'Event Coverage', short: CORP.includes(ctype) || j.corporate ? 'Corporate' : 'Event Coverage',
    drone: 'Drone', design: 'Graphic Design', train: 'Training / Media Academy', family: 'Family', frames: 'Photo Framing', rent: 'Equipment Rental', court: 'Wedding', studio: 'Portrait',
  }[j.card] || (PART_CARDS.includes(j.card) ? (j.video && !j.photo ? 'Videography' : 'Photography') : 'Other');
  return has(pick) || has('Other') || S[0] || '';
}
export function etypeFor(j, lists) {
  const T = lists['Event Types'] || [], o = `${j.occasion || ''} ${j.title || ''}`.toLowerCase();
  const kw = [[/birthday/, 'Birthday'], [/graduat/, 'Graduation'], [/conference|workshop|seminar|summit|symposium/, 'Conference / Workshop'], [/meeting/, 'Meeting'],
    [/church|harvest|crusade|service|convention/, 'Church Event'], [/field visit|ngo/, 'NGO Field Visit'], [/product|content|real estate/, 'Product / Content Shoot'], [/launch|corporate|company|bank|dinner/, 'Corporate Event']];
  let t = {
    wed: (j.events || []).length === 1 && j.events[0] === 'eng' ? 'Engagement' : 'Wedding', nikah: 'Wedding', funeral: 'Funeral / Memorial', train: 'Training Class',
    bless: /suuna|aqiqah/.test(o) ? 'Suuna Ceremony' : /naming|outdoor/.test(o) ? 'Naming Ceremony' : 'Baptism / Christening', family: /outdoor/.test(o) ? 'Outdoor Session' : 'Studio Session',
    court: 'Wedding', studio: ['kids', 'adult'].includes(j.session) || /birthday/.test(o) ? 'Birthday' : /outdoor/.test(o) ? 'Outdoor Session' : 'Studio Session',
  }[j.card] || '';
  if (!t) { const hit = kw.find(([re]) => re.test(o)); t = hit ? hit[1] : ['event', 'short'].includes(j.card) && j.corporate ? 'Corporate Event' : ''; }
  return T.includes(t) ? t : '';
}

/** Extras the option's own package already includes (so the client is not charged twice): [item key, text in "what's included", what]. */
const INCLUDED = [[/(^|\.)print$/, /(\d+\+?)\s*prints\b/i, m => `${m[1]} prints`], [/pbA4$|^book\.A4$/, /A4 photobook/i, () => 'an A4 photobook'], [/pbA3$|^book\.A3$/, /A3 (hardcover )?photobook/i, () => 'an A3 photobook'],
  [/frame1620$|^book\.frame$|^nikah\.add\.frame$/, /(framed|ring frames?) 16×20/i, () => 'a framed 16×20 portrait'], [/(^|\.)drone$/, /\bdrone\b/i, () => 'drone coverage'], [/(^|\.)canvas(2030)?$/, /canvas/i, () => 'a canvas print']];
export function alreadyIn(o, itemOf) {
  const out = [];
  o.lines.forEach((l, i) => {
    const rule = INCLUDED.find(([k]) => k.test(l.key)); if (!rule) return;
    const incl = o.lines.filter((_, x) => x !== i).map(x => (itemOf(x.key) || {}).incl || '').join(' · '), m = rule[1].exec(incl);
    if (m) out.push(`${l.name}: the package already includes ${rule[2](m)}`);
  });
  return out;
}

/* ---------- made to fit: a package shaped to what the client asked for, from the saved packages and add-ons ---------- */
/** What a package's "what's included" text promises: minutes, edited photos, outfits, reels, video. */
export function inclOf(t) {
  const s = String(t || '');
  let mins = 0, m;
  if ((m = /(\d+)\s*(?:to|–|-)\s*(\d+)\s*hours?/i.exec(s))) mins = +m[2] * 60;
  else if ((m = /(\d+)?\s*½\s*hours?/i.exec(s))) mins = ((+m[1] || 0) + 0.5) * 60;
  else if ((m = /(\d+(?:\.\d+)?)\s*hours?/i.exec(s))) mins = +m[1] * 60;
  else if ((m = /(\d+)\s*min/i.exec(s))) mins = +m[1];
  const photos = +((/(\d+)\+?\s*(?:professionally\s+)?(?:edited|retouched)\s+photos/i.exec(s) || [])[1] || 0);
  const outfits = /unlimited outfits/i.test(s) ? 99 : +((/(?:\d+\s*to\s*)?(\d+)\s*outfits?/i.exec(s) || [])[1] || 0);
  return { mins, photos, outfits, reels: /reel|cinematic video|slideshow/i.test(s) ? 1 : 0, video: /cinematic video/i.test(s) };
}
const FIT = {
  studio: j => ({ levels: [0, 1, 2, 3, 4].map(i => `studio.${j.session}.${i}`), photo: 'studio.add.photo', reel: 'studio.add.reel', hour: '',
    home: ['kids', 'adult'].includes(j.session) ? 'studio.add.bhome' : 'studio.add.home', outdoor: ['kids', 'adult'].includes(j.session) ? 'studio.add.bout' : 'studio.add.out' }),
  family: () => ({ levels: ['classic', 'extended', 'premium', 'deluxe'].map(k => `family.${k}`), photo: '', reel: 'family.add.reel', hour: 'family.add.xhour', home: 'family.add.home', outdoor: 'family.add.out' }),
};
export const fitCards = j => !!FIT[j.card] && (j.card !== 'studio' || !!j.session);
const W0 = { minutes: 0, photos: 0, outfits: 0, reels: 0, video: false, place: '' };
export const wantsOf = (x = {}) => ({ minutes: Math.max(0, +x.minutes || 0), photos: Math.max(0, Math.round(+x.photos || 0)), outfits: Math.max(0, Math.round(+x.outfits || 0)),
  reels: Math.max(0, Math.round(+x.reels || 0)), video: !!x.video, place: ['home', 'outdoor'].includes(x.place) ? x.place : '' });
export const asksAny = w => !!(w && (w.minutes || w.photos || w.outfits || w.reels || w.video || w.place));
const dur = m => { if (m < 60) return `${m} mins`; const h = Math.round(m / 30) / 2, w = Math.floor(h); return `${w}${h > w ? '½' : ''} hour${h > 1 ? 's' : ''}`; };
/** The "what's included" lines of a made-to-fit package: what was asked for, then the base package's extras. */
export function fitIncl(w, base) {
  const P = inclOf(base), L = [];
  L.push(dur(Math.max(w.minutes, P.mins) || P.mins || 30) + ' session');
  const of = Math.max(w.outfits, 0) || P.outfits; if (of) L.push(of >= 99 ? 'Unlimited outfits' : `${of} outfit${of > 1 ? 's' : ''}`);
  const ph = Math.max(w.photos, P.photos); if (ph) L.push(`${ph} professionally edited photos`);
  const rl = Math.max(w.reels, P.reels); if (rl) L.push(`${rl} short video reel${rl > 1 ? 's' : ''}`);
  if (w.video || P.video) L.push('Cinematic video');
  if (w.place) L.push(w.place === 'home' ? 'At your home (we bring the studio setup)' : 'Outdoors');
  // the rest of the base package (themes, behind-the-scenes, …) that is not about time, outfits, photos or reels
  String(base || '').split(/\s*[·\n]\s*/).map(s => s.trim()).filter(s => s && !/min|hour|outfit|photos|reel|cinematic video/i.test(s)).forEach(s => L.push(s[0].toUpperCase() + s.slice(1)));
  L.push('Private online gallery');
  return [...new Set(L)].join('\n');
}
/**
 * The cheapest saved package plus add-ons that gives the client at least what they asked for (time, edited photos,
 * outfits, reels, video, at home or outdoors). Every price is a saved one. itemOf(key) → the priced item or undefined.
 * → { title, tag, lines, total, was, note, incl, fit: true } or null
 */
export function madeToFit(j, itemOf) {
  if (!fitCards(j) || !asksAny(j.wants)) return null;
  const w = wantsOf(j.wants), F = FIT[j.card](j), L = (key, qty = 1) => { const i = itemOf(key); return i ? { key, name: i.name, price: +i.price || 0, qty } : null; };
  let best = null;
  F.levels.forEach((key, lv) => {
    const it = itemOf(key); if (!it) return;
    const P = inclOf(it.incl), ls = [L(key)], miss = [];
    if (w.minutes > P.mins) { const h = Math.ceil((w.minutes - P.mins) / 60); if (F.hour && itemOf(F.hour)) ls.push(L(F.hour, h)); else miss.push('time'); }
    if (w.outfits > P.outfits) miss.push('outfits');
    if (w.video && !P.video) miss.push('video');
    if (w.photos > P.photos) { if (F.photo && itemOf(F.photo)) ls.push(L(F.photo, w.photos - P.photos)); else miss.push('photos'); }
    if (w.reels > P.reels) { if (F.reel && itemOf(F.reel)) ls.push(L(F.reel, w.reels - P.reels)); else miss.push('reels'); }
    if (w.place && F[w.place] && itemOf(F[w.place])) ls.push(L(F[w.place]));
    const total = ls.reduce((s, l) => s + l.price * l.qty, 0), c = { key, it, lv, ls, total, miss };
    // a package that covers everything wins; among those, the cheapest; if none covers it all, the one that misses least
    if (!best || (!!best.miss.length - !!c.miss.length || best.miss.length - c.miss.length || best.total - c.total) > 0) best = c;
  });
  if (!best) return null;
  const used = new Set(best.ls.map(l => l.key));
  const extra = (j.items || []).filter(x => x.key && +x.qty > 0 && !used.has(x.key) && !F.levels.includes(x.key)).map(x => L(x.key, +x.qty)).filter(Boolean);
  const lines = [...best.ls, ...extra], total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const note = best.miss.length ? `Your largest package still has less ${best.miss.join(', ')} than asked: add a line or change the price.`
    : best.lv === 0 && inclOf(best.it.incl).mins > w.minutes && w.minutes ? 'Smaller than your smallest package, so it starts from that package.' : `Built on ${best.it.name}${best.ls.length > 1 ? ' with add-ons' : ''}.`;
  const plan = (j.plan || []).filter(Boolean);
  return { title: `Made to fit · ${best.it.name.replace(/ · .*/, '')}`, tag: 'Made to fit', lines, total, was: 0, note, fit: true,
    incl: plan.length ? plan.join('\n') : fitIncl(w, best.it.incl) };
}

/** A client already in the app with this phone number or exactly this name (matched here, never sent anywhere). */
export function matchClient(clients, name, phone) {
  if (phone) { const hit = findByPhone(clients, phone); if (hit) return hit; }
  const n = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (n.length < 3) return null;
  const same = clients.filter(c => String(c.name || '').trim().toLowerCase().replace(/\s+/g, ' ') === n);
  return same.length === 1 ? same[0] : null;
}
const nearClients = (clients, name) => {
  const w = String(name || '').toLowerCase().split(/\s+/).filter(x => x.length > 2);
  return w.length ? clients.filter(c => { const n = String(c.name || '').toLowerCase(); return w.every(x => n.includes(x)); }).slice(0, 3) : [];
};

/**
 * The window. ctx: { M, store, open, close, toast, go, edit(kind, id, preset, after), docSheet(type, id), today() }
 * pre: { text, client }
 */
export function askSheet(ctx, pre = {}) {
  const { M, toast } = ctx;
  const st = { jobs: [], cur: 0, read: null, ans: '', qs: [], summary: '', paid: 0, discount: 0, depp: '', editP: false, edits: {}, busy: false, usage: null, month: null, incl: null,
    client: { id: '', name: '', phone: '', ctype: '', org: '', touched: false } };
  if (pre.client) Object.assign(st.client, { id: pre.client.id, name: pre.client.name || '', phone: pre.client.phone || pre.client.wa || '', ctype: pre.client.ctype || '', org: pre.client.org || '', touched: true });
  const clients = () => M.L('client');
  const ctype = () => { const c = st.client.id && M.client(st.client.id); return (c && c.ctype) || st.client.ctype || ''; };
  const rates = () => M.L('rate');
  let OPTS = ''; // the <option>s of every priced item, grouped by rate card
  const itemOpts = () => {
    if (OPTS) return OPTS;
    const all = allItems(rates()), by = {};
    for (const i of all) (by[i.card] = by[i.card] || []).push(i);
    OPTS = CARD_LIST().filter(([id]) => by[id]).map(([id, n]) => `<optgroup label="${esc(n)}">${by[id].map(i => `<option value="${esc(i.key)}">${esc(i.name)} (${money(i.price)}${i.unit && !['each', 'per event'].includes(i.unit) ? ' ' + esc(i.unit) : ''})</option>`).join('')}</optgroup>`).join('');
    return OPTS;
  };
  const itemOf = k => allItems(rates(), ctype()).find(i => i.key === k);

  ctx.open(`<div class="sh"><h2>✨ Ask about a job</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="hint">Paste the client’s message or describe the job, then press <b>Read it</b>. The assistant works out what is wanted; every price comes from your saved rates.</p>
    <label class="fld"><span>The job</span><textarea id="aitext" rows="5" placeholder="e.g. Hello, I want photos and video for my white wedding on 20 March at Bolga Catholic church, 10am to 4pm, and 20 printed pictures. My budget is 8000.">${esc(pre.text || '')}</textarea></label>
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><button class="btn pri" id="airead">✨ Read it</button><button class="btn" id="aiman">Price it myself</button><small class="hint" id="aiuse"></small></div>
    <div id="aimsg"></div><div id="aijobs"></div><div id="aijob"></div><div id="aiopts"></div><div id="aibasket"></div>`, sh => {
    sh.closest('#sheet') && sh.closest('#sheet').classList.add('wide');
    const $s = q => sh.querySelector(q);
    const fnCall = async body => {
      const { data, error } = await ctx.store.sb.functions.invoke('studio-ai', { body });
      if (error) { let m = error.message; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch { /* keep */ } throw new Error(m); }
      return data;
    };
    const showUse = () => {
      const u = st.usage, m = st.month;
      $s('#aiuse').textContent = [u ? `This answer: about $${aiCost(u).toFixed(2)}` : '', m && m.calls ? `This month: ${m.calls} question${m.calls === 1 ? '' : 's'}, about $${aiCost(m).toFixed(2)}` : ''].filter(Boolean).join(' · ');
    };
    fnCall({ action: 'status' }).then(r => { st.month = r.month; showUse(); if (!r.ready) $s('#aimsg').innerHTML = `<p class="next">The assistant is not switched on yet: the Anthropic key still has to be added on the server. You can still <b>Price it myself</b>.</p>`; })
      .catch(() => { if (!st.jobs.length) $s('#aimsg').innerHTML = `<p class="next">The assistant could not be reached (it may not be set up on the server yet). You can still <b>Price it myself</b> from your saved rates.</p>`; });

    /* ---------- reading ---------- */
    const read = async extra => {
      const raw = $s('#aitext').value.trim();
      if (!raw) return toast('Type or paste the job first.', 'error');
      const text = scrub(raw + (extra ? `\n\nMore details from George: ${extra}` : ''));
      st.busy = true; $s('#airead').disabled = true; $s('#airead').textContent = 'Reading…';
      $s('#aimsg').innerHTML = '<p class="hint">Reading the message… this takes about 10 to 30 seconds.</p>';
      try {
        const r = await fnCall({ action: 'read', text });
        st.usage = r.usage; st.month = r.month || st.month; showUse();
        const x = r.read || {};
        st.read = x; st.summary = String(x.summary || ''); st.qs = (x.questions || []).slice(0, 4).map(String); st.ans = String(x.answer || '');
        st.jobs = (x.jobs || []).map(jobFrom); st.cur = 0; st.edits = {}; st.paid = +x.paid || 0;
        if (!st.client.touched) {
          const phone = findPhone(raw), hit = matchClient(clients(), x.client_name, phone);
          st.client = hit ? { id: hit.id, name: hit.name, phone: hit.phone || phone, ctype: hit.ctype || '', org: hit.org || '', touched: false }
            : { id: '', name: String(x.client_name || ''), phone, ctype: x.client_type || '', org: String(x.organisation || ''), touched: false };
        }
        draw();
      } catch (e) { $s('#aimsg').innerHTML = `<p class="next">⚠️ ${esc(e.message)}</p>`; }
      st.busy = false; $s('#airead').disabled = false; $s('#airead').textContent = '✨ Read it';
    };
    $s('#airead').onclick = () => read();
    $s('#aiman').onclick = () => { if (!st.jobs.length) { st.jobs = [jobFrom({ card: 'wed', title: 'New job' })]; st.cur = 0; } draw(); };

    /* ---------- drawing ---------- */
    function draw() {
      const qs = st.qs.length ? `<div class="aiq"><b>Still to find out</b><ul>${st.qs.map(q => `<li>${esc(q)}</li>`).join('')}</ul>
        <div class="row" style="gap:6px;flex-wrap:wrap"><input id="aimore" placeholder="Type the answers here (e.g. 20 March, 6 hours, photo and video)" style="flex:1;min-width:200px"><button class="btn sm" id="aiagain">Check again</button></div>
        <small class="hint">Or change the details below yourself: the prices update straight away.</small></div>` : '';
      $s('#aimsg').innerHTML = (st.summary ? `<div class="aisum"><b>What I understood</b><p>${esc(st.summary)}</p>${st.ans ? `<p class="aians">${esc(st.ans)}</p>` : ''}</div>` : '') + qs + clientBox();
      const ag = $s('#aiagain'); if (ag) ag.onclick = () => { const v = $s('#aimore').value.trim(); if (!v) return toast('Type the answers first.', 'error'); read(v); };
      wireClient();
      $s('#aijobs').innerHTML = st.jobs.length > 1 ? `<div class="tabs" style="margin:10px 0">${st.jobs.map((j, i) => `<button data-job="${i}" class="${i === st.cur ? 'on' : ''}" aria-pressed="${i === st.cur}">${i + 1}. ${esc(j.title || (CARDS[j.card] || {}).short || 'Job')}${j.chosen !== null ? ' ✓' : ''}</button>`).join('')}</div>` : '';
      sh.querySelectorAll('[data-job]').forEach(b => b.onclick = () => { st.cur = +b.dataset.job; draw(); });
      drawJob();
    }
    function clientBox() {
      if (!st.jobs.length && !st.summary) return '';
      const c = st.client, hit = c.id && M.client(c.id), near = !hit && c.name ? nearClients(clients(), c.name) : [];
      return `<div class="aicl"><b>Client</b><div class="row" style="gap:6px;flex-wrap:wrap;align-items:end">
        <label class="fld" style="flex:2;min-width:160px"><span>Name</span><input id="acname" list="aiclients" value="${esc(c.name)}" autocomplete="off"></label>
        <label class="fld" style="flex:1;min-width:130px"><span>Phone</span><input id="acphone" type="tel" value="${esc(c.phone)}"></label>
        <label class="fld" style="flex:1;min-width:130px"><span>Client type</span><select id="acctype">${['', ...(M.lists['Client Types'] || [])].map(t => `<option${t === (hit ? hit.ctype || '' : c.ctype) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
        <datalist id="aiclients">${clients().slice(0, 400).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
        <small class="hint" id="acmatch">${hit ? `✓ Your client <b>${esc(hit.name)}</b> (${esc(hit.code || '')})` : c.name ? `New client${near.length ? `. Or is it ${near.map(n => `<button class="more" data-cl="${n.id}">${esc(n.name)} (${esc(n.code || '')})</button>`).join(' ')}?` : ''}` : 'Type the client’s name to match an existing client.'}</small></div>`;
    }
    function wireClient() {
      const n = $s('#acname'); if (!n) return;
      const upd = () => {
        st.client.touched = true; st.client.name = n.value.trim(); st.client.phone = $s('#acphone').value.trim(); st.client.ctype = $s('#acctype').value;
        const hit = matchClient(clients(), st.client.name, st.client.phone); st.client.id = hit ? hit.id : '';
        if (hit && hit.ctype) $s('#acctype').value = hit.ctype;
        const near = !hit && st.client.name ? nearClients(clients(), st.client.name) : [];
        $s('#acmatch').innerHTML = hit ? `✓ Your client <b>${esc(hit.name)}</b> (${esc(hit.code || '')})` : st.client.name ? `New client${near.length ? `. Or is it ${near.map(x => `<button class="more" data-cl="${x.id}">${esc(x.name)} (${esc(x.code || '')})</button>`).join(' ')}?` : ''}` : '';
        wireNear(); drawOpts();
      };
      n.onchange = upd; $s('#acphone').onchange = upd; $s('#acctype').onchange = upd;
      const wireNear = () => sh.querySelectorAll('[data-cl]').forEach(b => b.onclick = () => { const x = M.client(b.dataset.cl); if (!x) return; n.value = x.name; $s('#acphone').value = x.phone || ''; upd(); });
      wireNear();
    }

    const J = () => st.jobs[st.cur];
    function drawJob() {
      const j = J(); if (!j) { $s('#aijob').innerHTML = ''; $s('#aiopts').innerHTML = ''; drawBasket(); return; }
      const k = j.card, chk = (list, attr, on) => `<div class="pchk">${list.map(([v, n]) => `<label><input type="checkbox" ${attr}="${v}"${on(v) ? ' checked' : ''}> ${esc(n)}</label>`).join('')}</div>`;
      const num2 = (id, label, v, w = 110, step = 1) => `<label class="fld" style="width:${w}px"><span>${label}</span><input id="${id}" type="number" min="0" step="${step}" value="${v || ''}"></label>`;
      let h = `<div class="aijob"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:end">
        <label class="fld" style="flex:1;min-width:190px"><span>Kind of job</span><select id="ajcard">${CARD_LIST().map(([id, n]) => `<option value="${id}"${id === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        ${['wed', 'bless', 'event', 'short', 'party', 'court'].includes(k) ? num2('ajhrs', 'Hours', j.hours || hoursBetween(j.start, j.end), 90, 0.5) : ''}
        ${k === 'studio' ? `<label class="fld" style="width:240px"><span>Kind of session</span><select id="ajsess"><option value="">Choose…</option>${SESSIONS.map(([v, n]) => `<option value="${v}"${v === j.session ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
        ${['funeral', 'nikah', 'rent'].includes(k) ? num2('ajdays', 'Days', j.days, 80) : ''}
        ${num2('ajbud', 'Budget (GH₵)', j.budget, 130, 50)}</div>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:end">
        <label class="fld" style="width:150px"><span>Date</span><input id="ajdate" type="date" value="${esc(j.date)}"></label>
        <label class="fld" style="width:110px"><span>Start</span><input id="ajstart" type="time" value="${esc(j.start)}"></label>
        <label class="fld" style="width:110px"><span>End</span><input id="ajend" type="time" value="${esc(j.end)}"></label>
        <label class="fld" style="flex:1;min-width:150px"><span>Place</span><input id="ajloc" value="${esc(j.location)}"></label></div>`;
      if (PART_CARDS.includes(k)) h += chk(PARTS, 'data-part', p => j[p]);
      if (k === 'wed') h += chk([['eng', 'Engagement'], ['white', 'White wedding'], ['thanks', 'Thanksgiving']], 'data-ev', e => j.events.includes(e)) + `<label class="row" style="gap:6px"><input type="checkbox" id="ajsame"${j.same_day ? ' checked' : ''}> Engagement and wedding on the same day</label>`;
      if (k === 'design') h += `<label class="fld" style="max-width:320px"><span>Kind of event (flyer or bundle)</span><select id="ajdcat"><option value="">: just the items below :</option>${DCATS.map(d => `<option value="${d}"${d === j.design_kind ? ' selected' : ''}>${esc(ITEMS.find(i => i.key === `design.${d}.flyer`).group)}</option>`).join('')}</select></label>`;
      if (k === 'train') h += chk(COURSES, 'data-course', c => j.courses.includes(c));
      if (['funeral', 'print', 'design'].includes(k)) h += `<label class="row" style="gap:6px"><input type="checkbox" id="ajrush"${j.rush ? ' checked' : ''}> ${k === 'funeral' ? 'Booked less than 7 days before (+15%)' : 'Express (+30%)'}</label>`;
      if (['short', 'event'].includes(k)) h += `<label class="row" style="gap:6px"><input type="checkbox" id="ajcorp"${j.corporate ? ' checked' : ''}> Corporate / NGO / institutional client</label>`;
      if (FIT[k]) {
        const w = j.wants = wantsOf(j.wants);
        h += `<div class="aifit"><b>What the client asked for</b> <small class="hint">fill in what they want and the app makes a package to fit, from your saved packages and add-ons</small>
          <div class="row" style="gap:8px;flex-wrap:wrap;align-items:end">${num2('awmin', 'Minutes', w.minutes, 90, 15)}${num2('awph', 'Edited photos', w.photos, 110)}${num2('awout', 'Outfits', w.outfits, 80)}${num2('awreel', 'Reels', w.reels, 70)}
          <label class="fld" style="width:150px"><span>Where</span><select id="awplace"><option value="">At the studio</option><option value="home"${w.place === 'home' ? ' selected' : ''}>At home</option><option value="outdoor"${w.place === 'outdoor' ? ' selected' : ''}>Outdoors</option></select></label>
          <label class="row" style="gap:6px;margin-bottom:8px"><input type="checkbox" id="awvid"${w.video ? ' checked' : ''}> Cinematic video</label></div>
          ${j.plan.length ? `<details open><summary class="hint">The assistant’s plan for the session (goes on the quote as “what’s included”)</summary><ul class="aiplan">${j.plan.map(p => `<li>${esc(p)}</li>`).join('')}</ul></details>` : ''}</div>`;
      }
      h += `<h3 style="margin:10px 0 4px">${MAIN_ITEMS.includes(k) ? 'Items' : 'Add-ons and extra items'}</h3><div id="ajitems">${j.items.map((x, i) => {
        const it = itemOf(x.key);
        return `<div class="row prow" data-it="${i}" style="gap:6px;flex-wrap:wrap;align-items:end"><select class="aik">${itemOpts()}</select>
          ${it && it.sqft ? `<input class="aiw" type="number" min="0" step="0.5" placeholder="width ft" value="${x.w || ''}" style="width:90px"><input class="aih" type="number" min="0" step="0.5" placeholder="height ft" value="${x.h || ''}" style="width:90px">` : ''}
          <input class="aiqty" type="number" min="0" step="1" value="${x.qty}" style="width:70px" title="How many"><button class="btn sm" data-delit="${i}" aria-label="Remove">✕</button></div>`;
      }).join('')}</div><button class="btn sm" id="ajadd">+ Add an item from your prices</button>`;
      h += `<h3 style="margin:12px 0 4px">Not in your price list</h3>${j.unpriced.length ? '' : '<p class="hint" style="margin:0 0 6px">Nothing. Add a line for anything the client wants that has no saved price.</p>'}<div id="ajun">${j.unpriced.map((u, i) => `<div class="row prow" data-un="${i}" style="gap:6px;flex-wrap:wrap;align-items:end">
          <input class="aun" value="${esc(u.name)}" placeholder="What" style="flex:1;min-width:160px"><input class="auq" type="number" min="0" step="1" value="${u.qty}" style="width:70px" title="How many">
          <input class="aup" type="number" min="0" step="10" value="${u.price}" placeholder="Price each (GH₵)" style="width:140px">
          <label class="row" style="gap:4px;font-size:13px"><input type="checkbox" class="aus"${u.save ? ' checked' : ''}${ctx.canRate ? '' : ' disabled'}> Save as a new price</label><button class="btn sm" data-delun="${i}" aria-label="Remove">✕</button></div>`).join('')}</div>
        <button class="btn sm" id="ajaddun">+ Add a line</button></div>`;
      $s('#aijob').innerHTML = h;
      sh.querySelectorAll('#ajitems .prow').forEach(r => { r.querySelector('.aik').value = j.items[+r.dataset.it].key; });
      // changes: read the form into the job, then price again
      const sync = () => {
        const v = id => { const e = $s('#' + id); return e ? e.value : undefined; };
        if (v('ajhrs') !== undefined) j.hours = +v('ajhrs') || 0;
        if (v('ajdays') !== undefined) j.days = +v('ajdays') || 0;
        j.budget = +v('ajbud') || 0; j.date = v('ajdate') || ''; j.start = v('ajstart') || ''; j.end = v('ajend') || ''; j.location = v('ajloc') || '';
        sh.querySelectorAll('[data-part]').forEach(x => { j[x.dataset.part] = x.checked; });
        if (k === 'wed') { j.events = [...sh.querySelectorAll('[data-ev]:checked')].map(x => x.dataset.ev); j.same_day = !!($s('#ajsame') || {}).checked; }
        if (k === 'design') j.design_kind = v('ajdcat') || '';
        if (k === 'train') j.courses = [...sh.querySelectorAll('[data-course]:checked')].map(x => x.dataset.course);
        if (k === 'studio') j.session = v('ajsess') || '';
        if ($s('#ajrush')) j.rush = $s('#ajrush').checked;
        if ($s('#ajcorp')) j.corporate = $s('#ajcorp').checked;
        if ($s('#awmin')) j.wants = wantsOf({ minutes: v('awmin'), photos: v('awph'), outfits: v('awout'), reels: v('awreel'), place: v('awplace'), video: $s('#awvid').checked });
        sh.querySelectorAll('#ajitems .prow').forEach(r => { const x = j.items[+r.dataset.it]; x.key = r.querySelector('.aik').value; x.qty = +r.querySelector('.aiqty').value || 0; x.w = +(r.querySelector('.aiw') || {}).value || 0; x.h = +(r.querySelector('.aih') || {}).value || 0; });
        sh.querySelectorAll('#ajun .prow').forEach(r => { const u = j.unpriced[+r.dataset.un]; u.name = r.querySelector('.aun').value; u.qty = +r.querySelector('.auq').value || 0; u.price = r.querySelector('.aup').value; u.save = r.querySelector('.aus').checked; });
        st.edits = {}; st.incl = null;
        drawOpts();
      };
      sh.querySelectorAll('#aijob input, #aijob select').forEach(x => { if (x.id !== 'ajcard') x.onchange = x.oninput = sync; });
      sh.querySelectorAll('#ajitems .aik').forEach(x => x.onchange = () => { sync(); drawJob(); }); // per-sq-ft items need a size
      $s('#ajcard').onchange = () => { j.card = $s('#ajcard').value; j.chosen = null; j._fit = undefined; st.edits = {}; st.incl = null; drawJob(); };
      $s('#ajadd').onclick = () => {
        sync(); const all = allItems(rates());
        if (k === 'own' && !all.some(i => i.card === 'own')) return toast('You have no prices of your own yet. Add them under Settings → Rates (+ Package).', 'error');
        const first = all.find(i => i.card === k && /\.add\./.test(i.key)) || all.find(i => i.card === k) || all[0];
        j.items.push({ key: first.key, qty: 1, w: 0, h: 0 }); drawJob();
      };
      $s('#ajaddun').onclick = () => { sync(); j.unpriced.push({ name: '', qty: 1, unit: '', price: '', save: false }); drawJob(); };
      sh.querySelectorAll('[data-delit]').forEach(x => x.onclick = () => { sync(); j.items.splice(+x.dataset.delit, 1); drawJob(); });
      sh.querySelectorAll('[data-delun]').forEach(x => x.onclick = () => { sync(); j.unpriced.splice(+x.dataset.delun, 1); drawJob(); });
      drawOpts();
    }

    /* ---------- the options, from the saved rates ---------- */
    // the made-to-fit package (when the client asked for something particular) comes first, then the saved packages
    const optionsOf = j => {
      const r = bestRates(reqOf(j, ctype()), rates()), fit = madeToFit(j, itemOf);
      if (fit) r.options.unshift(fit);
      return r;
    };
    function drawOpts() {
      const j = J(); if (!j) return;
      const r = optionsOf(j), fitOn = !!(r.options[0] && r.options[0].fit);
      if (j.chosen !== null && j._fit !== undefined && j._fit !== fitOn) j.chosen = Math.max(-1, j.chosen + (fitOn ? 1 : -1)); // keep the same package chosen
      if (j.chosen === -1) j.chosen = null;
      j._fit = fitOn; j.options = r.options;
      if (j.chosen !== null && j.chosen >= r.options.length) j.chosen = null;
      const C = CARDS[j.card] || {};
      $s('#aiopts').innerHTML = `${r.notes.map(n => `<p class="hint">💡 ${esc(n)}</p>`).join('')}${r.options.length ? `<h3 style="margin:12px 0 4px">Options from your rates</h3>` : ''}<div class="popts">${r.options.map((o, i) => {
        const main = o.lines[0] && itemOf(o.lines[0].key), incl = o.incl || (main && main.incl);
        return `<div class="popt${j.chosen === i ? ' best' : ''}">
          <div class="row" style="justify-content:space-between;gap:8px;align-items:start"><div><b>${esc(o.title)}</b>${o.tag ? ` <span class="chip ${i === 0 ? 'c-green' : 'c-grey'}">${esc(o.tag)}</span>` : ''}${o.note ? `<br><small class="hint">${esc(o.note)}</small>` : ''}</div>
          <div style="text-align:right"><b class="ptot">${money(o.total)}</b>${o.was > o.total ? `<br><small class="hint">save ${money(o.was - o.total)}</small>` : ''}</div></div>
          <ul class="plines">${o.lines.map(l => `<li><span>${esc(l.name)}${l.qty > 1 ? ` × ${l.qty}` : ''}</span><span>${money(l.price * l.qty)}</span></li>`).join('')}</ul>
          ${alreadyIn(o, itemOf).map(w => `<p class="hint" style="margin:4px 0">⚠️ ${esc(w)}. Remove the extra if the client does not want more.</p>`).join('')}
          ${incl ? `<details><summary class="hint">What’s included</summary><small>${esc(incl).replace(/\n/g, '<br>')}</small></details>` : ''}
          ${C.dep && C.dep < 1 ? `<small class="hint">${Math.round(C.dep * 100)}% deposit: ${money(o.total * C.dep)}</small>` : ''}
          <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ${j.chosen === i ? 'pri' : ''}" data-pick="${i}">${j.chosen === i ? '✓ Chosen' : 'Choose this'}</button></div></div>`;
      }).join('')}</div>`;
      sh.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { j.chosen = j.chosen === +b.dataset.pick ? null : +b.dataset.pick; st.edits = {}; st.incl = null; drawOpts(); if (st.jobs.length > 1) draw(); });
      drawBasket();
    }

    /* ---------- the quote: chosen options (+ priced extra lines), editable for this quote only ---------- */
    const basket = () => {
      const out = [];
      st.jobs.forEach((j, ji) => {
        const many = st.jobs.length > 1;
        if (j.chosen !== null && j.options && j.options[j.chosen]) j.options[j.chosen].lines.forEach((l, li) => {
          const id = `${ji}:${li}`, price = st.edits[id] !== undefined ? num(st.edits[id]) : l.price;
          out.push({ id, t: l.name, d: many && li === 0 ? j.title : '', qty: l.qty, price, key: l.key, job: ji });
        });
        j.unpriced.forEach((u, ui) => { if (u.name.trim() && u.qty > 0) out.push({ id: `${ji}:u${ui}`, t: u.name.trim(), d: '', qty: u.qty, price: num(u.price), unpriced: true, job: ji }); });
      });
      return out;
    };
    const mainJob = () => { let best = null, tot = -1; st.jobs.forEach(j => { const o = j.chosen !== null && j.options ? j.options[j.chosen] : null; if (o && o.total > tot) { tot = o.total; best = j; } }); return best || J(); };
    // "what's included" on the quote, invoice and booking: the chosen package's (made-to-fit or saved), or George's own words
    const inclDefault = () => { const j = mainJob(), o = j && j.chosen !== null && j.options ? j.options[j.chosen] : null, first = o && o.lines[0] && itemOf(o.lines[0].key); return (o && o.incl) || (first && first.incl) || ''; };
    const inclNow = () => st.incl !== null ? st.incl : inclDefault();
    const deppOf = () => { if (st.depp !== '') return num(st.depp) / 100; const C = CARDS[(mainJob() || {}).card] || {}; return C.dep || num(M.S.depositPct ?? 0.7); };
    const totals = () => { const ls = basket(), sub = ls.reduce((s, l) => s + l.qty * l.price, 0), total = Math.max(0, sub - num(st.discount)), dep = Math.round(total * deppOf() * 100) / 100; return { ls, sub, total, dep, bal: Math.max(0, total - num(st.paid)) }; };
    function drawBasket() {
      const t = totals(), any = st.jobs.some(j => j.chosen !== null);
      const missing = t.ls.filter(l => l.unpriced && !(l.price > 0));
      if (!any && (!t.ls.length || st.jobs.some(j => j.options && j.options.length))) { $s('#aibasket').innerHTML = st.jobs.length ? '<p class="hint" style="margin-top:10px">Choose an option above to make the quote.</p>' : ''; return; }
      $s('#aibasket').innerHTML = `<div class="aibask"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">The quote</h3><button class="btn sm" id="aiedit">${st.editP ? '✓ Done editing' : '✏️ Edit pricing'}</button></div>
        ${st.editP ? '<p class="hint">Changes here are for this quote only. Your saved rates stay the same. <button class="more" id="airates">Change your saved rates</button></p>' : ''}
        <table class="aiqt"><tbody>${t.ls.map(l => `<tr><td>${esc(l.t)}${l.d ? `<small>${esc(l.d)}</small>` : ''}${l.unpriced ? ' <span class="chip c-grey">your price</span>' : ''}</td><td class="n">${l.qty > 1 ? '× ' + l.qty : ''}</td>
          <td class="n">${st.editP && !l.unpriced ? `<input type="number" min="0" step="10" data-ed="${l.id}" value="${l.price}" style="width:100px">` : l.unpriced && !(l.price > 0) ? '<b class="red">needs a price</b>' : money(l.qty * l.price)}</td></tr>`).join('')}</tbody></table>
        <label class="fld" style="margin-top:8px"><span>What’s included (on the quote, invoice and booking; one line each)</span><textarea id="aiincl" rows="${Math.min(8, Math.max(3, inclNow().split('\n').length))}">${esc(inclNow())}</textarea></label>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px">
          <label class="fld" style="width:130px"><span>Discount (GH₵)</span><input id="aidisc" type="number" min="0" step="10" value="${st.discount || ''}"></label>
          <label class="fld" style="width:110px"><span>Deposit %</span><input id="aidep" type="number" min="0" max="100" step="5" value="${Math.round(deppOf() * 100)}"></label>
          <label class="fld" style="width:150px"><span>Already paid (GH₵)</span><input id="aipaid" type="number" min="0" step="10" value="${st.paid || ''}"></label></div>
        <p id="aitot" class="aitot"></p>
        ${missing.length ? `<p class="next">Give ${missing.map(l => `<b>${esc(l.t)}</b>`).join(', ')} a price (under “Not in your price list”) before sending the quote.</p>` : ''}
        <div class="row aiact" style="gap:6px;flex-wrap:wrap;margin-top:8px">
          <button class="btn pri" data-act="quote">Generate quotation</button><button class="btn pri" data-act="invoice">Generate invoice</button>
          <button class="btn" data-act="book">Create booking</button><button class="btn" data-act="draft">Save as draft</button>
          <button class="btn wa" data-act="wa">Copy for WhatsApp</button><button class="btn" data-act="pdf">Export PDF</button></div></div>`;
      const showT = () => { const x = totals(); $s('#aitot').innerHTML = `Total <b>${money(x.total)}</b>${num(st.discount) ? ` (after ${money(num(st.discount))} off)` : ''} · deposit ${Math.round(deppOf() * 100)}% <b>${money(x.dep)}</b>${num(st.paid) ? ` · paid ${money(num(st.paid))} · balance <b>${money(x.bal)}</b>` : ` · balance after deposit ${money(x.total - x.dep)}`}`; };
      showT();
      $s('#aiedit').onclick = () => { st.editP = !st.editP; drawBasket(); };
      const rl = $s('#airates'); if (rl) rl.onclick = () => { ctx.close(); ctx.go('rates'); };
      sh.querySelectorAll('[data-ed]').forEach(x => x.oninput = () => { st.edits[x.dataset.ed] = x.value; showT(); });
      $s('#aiincl').oninput = () => { st.incl = $s('#aiincl').value; };
      $s('#aidisc').oninput = () => { st.discount = num($s('#aidisc').value); showT(); };
      $s('#aidep').oninput = () => { st.depp = $s('#aidep').value; showT(); };
      $s('#aipaid').oninput = () => { st.paid = num($s('#aipaid').value); showT(); };
      sh.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act));
    }

    /* ---------- the actions ---------- */
    const lines = () => totals().ls.map(l => ({ t: l.t + (l.qty > 1 ? ` × ${l.qty}` : ''), d: l.d || '', a: Math.round(l.qty * l.price * 100) / 100 }));
    // the package name on the booking: the option's name, or the job's own name when the option's is a general one
    const GENERIC = /^(Made to fit|Separate services|Printing|Frames|Photobooks & prints|Rental for|Graphic design|Your prices|Hourly rate|Party packages|Booked separately)/;
    const title = () => st.jobs.filter(j => j.chosen !== null && j.options && j.options[j.chosen]).map(j => { const t = j.options[j.chosen].title; return GENERIC.test(t) && j.title ? j.title : t; }).join(' + ') || (J() && J().title) || 'Job';
    const ready = () => {
      const t = totals();
      if (!t.ls.length) { toast('Choose an option first.', 'error'); return null; }
      const miss = t.ls.filter(l => l.unpriced && !(l.price > 0));
      if (miss.length) { toast(`Give ${miss[0].t} a price first.`, 'error'); return null; }
      return t;
    };
    const bookingDraft = status => {
      const j = mainJob(), o = j && j.chosen !== null && j.options ? j.options[j.chosen] : null, first = o && o.lines[0] && itemOf(o.lines[0].key);
      const ls = lines(), pprice = Math.round(ls.reduce((s2, l) => s2 + l.a, 0) * 100) / 100;
      return {
        client: st.client.id || '', service: serviceFor(j, ctype(), M.lists), etype: etypeFor(j, M.lists), package: title().slice(0, 160), qty: 1,
        sdate: j.date || '', stime: j.start || '', etime: j.end || '', loc: j.location || '', pprice, discount: num(st.discount) || '', depp: deppOf(), status,
        notes: `Priced with the jOsei assistant from your saved rates on ${todayISO()}:\n${ls.map(l => `${l.t}: ${money(l.a)}`).join('\n')}`,
        lines: ls, incl: inclNow().trim() || (first && first.incl) || '',
      };
    };
    const saveNewPrices = () => {
      if (!ctx.canRate) return 0;
      let n = 0;
      for (const j of st.jobs) for (const u of j.unpriced) if (u.save && u.name.trim() && num(u.price) > 0) {
        M.add('rate', { cat: 'Your prices', name: u.name.trim(), price: num(u.price), unit: u.unit || 'each', incl: '', active: 'Yes' }); u.save = false; n++;
      }
      OPTS = ''; return n;
    };
    const clientId = () => {
      if (st.client.id && M.client(st.client.id)) return st.client.id;
      const name = st.client.name.trim(), phone = st.client.phone.trim();
      if (!name || !phone) { toast('Add the client’s name and phone number first (under Client).', 'error'); const f = $s(name ? '#acphone' : '#acname'); if (f) f.focus(); return ''; }
      const hit = findByPhone(clients(), phone);
      if (hit) return hit.id;
      return M.add('client', { name, phone, ctype: st.client.ctype || 'Individual', org: st.client.org || '', source: 'WhatsApp', active: 'Active', pref: 'WhatsApp' });
    };
    const quoteWa = () => {
      const t = totals(), c = st.client, first = String(c.name || '').split(' ')[0], biz = M.biz || {};
      const L = [`Hello${first ? ' ' + first : ''} 👋🏾`, `Here is our price${mainJob() && mainJob().occasion ? ` for your ${mainJob().occasion.toLowerCase()}` : ''}:`, ''];
      for (const l of t.ls) L.push(`▫️ ${l.t}${l.qty > 1 ? ` × ${l.qty}` : ''} – ${money(l.qty * l.price)}`);
      const inc = inclNow().split('\n').map(x => x.trim()).filter(Boolean);
      if (inc.length) L.push('', '*What’s included*', ...inc.map(x => `• ${x}`), '');
      if (num(st.discount)) L.push(`▫️ Discount – −${money(num(st.discount))}`);
      L.push(`*Total: ${money(t.total)}*`);
      const dp = deppOf(); if (dp > 0 && dp < 1) L.push('', `To book: ${Math.round(dp * 100)}% deposit (${money(t.dep)}) secures your date.`);
      if (num(st.paid)) L.push(`Paid so far: ${money(num(st.paid))} · balance ${money(t.bal)}`);
      const pay = payText(biz); if (pay) L.push('', pay);
      L.push('', `*${biz.name || 'JOsei Media Hub'}*`, '_Your Precious Memories: Our Priority_');
      return L.join('\n');
    };
    async function act(a) {
      const t = ready(); if (!t) return;
      if (a === 'wa') { const txt = quoteWa(); try { await navigator.clipboard.writeText(txt); toast('Copied. Paste it in WhatsApp.', 'ok'); } catch { toast('Could not copy on this phone.', 'error'); } return; }
      if (a === 'pdf') {
        const b = { ...bookingDraft('New Enquiry'), code: 'DRAFT', client: st.client.id || '' };
        const c = st.client.id ? M.client(st.client.id) : { name: st.client.name || 'Client', phone: st.client.phone, ctype: st.client.ctype, org: st.client.org };
        printDoc(docHTML(docFor(M, 'quotation', b, null, c)), `Quotation ${c.name || ''}`.trim());
        return;
      }
      if (a === 'book') {
        const d = bookingDraft('New Enquiry'), extra = { lines: d.lines, incl: d.incl };
        delete d.lines; delete d.incl;
        if (!d.client && st.client.name) { d._cname = st.client.name; d._cphone = st.client.phone; d._cctype = st.client.ctype; d._corg = st.client.org; }
        const saved = saveNewPrices();
        ctx.close();
        ctx.edit('booking', null, d, id => { const b = M.booking(id); if (b && Math.abs(num(b.pprice) - d.pprice) < 0.5) M.save('booking', id, extra); ctx.go('booking', id); });
        if (saved) toast(`Saved ${saved} new price${saved > 1 ? 's' : ''} to your rates`, 'ok');
        return;
      }
      if (!st.client.id && !(st.client.name.trim() && st.client.phone.trim())) return clientId();
      const paid = num(st.paid);
      if (a === 'invoice' && paid > 0 && !await ask(`Record ${money(paid)} the client has already paid (MoMo)?${paid >= t.dep ? ' That covers the deposit, so the booking is marked Confirmed.' : ''}`, 'Record it')) return;
      const cid = clientId(); if (!cid) return;
      st.client.id = cid;
      const saved = saveNewPrices();
      if (a === 'invoice') {
        const b = bookingDraft(paid > 0 && paid >= t.dep ? 'Confirmed' : 'Awaiting Deposit');
        const id = M.add('booking', { ...b, client: cid });
        if (paid > 0) M.add('payment', { booking: id, amount: paid, method: 'MoMo', ref: '', recv: ctx.store.me ? ctx.store.me.name : '', date: todayISO(), notes: 'Recorded from the jOsei assistant' });
        ctx.close(); ctx.docSheet('invoice', id);
      } else if (a === 'quote') {
        const id = M.add('booking', { ...bookingDraft('New Enquiry'), client: cid });
        ctx.close(); ctx.docSheet('quotation', id);
      } else if (a === 'draft') {
        const id = M.add('booking', { ...bookingDraft('New Enquiry'), client: cid });
        ctx.close(); toast('Saved as a new enquiry', 'ok'); ctx.go('booking', id);
      }
      if (saved) toast(`Saved ${saved} new price${saved > 1 ? 's' : ''} to your rates`, 'ok');
    }
    if (pre.text) setTimeout(() => $s('#airead').focus(), 50); else setTimeout(() => $s('#aitext').focus(), 50);
  });
}
