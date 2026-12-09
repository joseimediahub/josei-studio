// The studio's rules: prices, balances, due dates, reminders, client tiers, gear clashes, reports.
// These replace the formulas in the jOsei Management System sheet. Pure functions (no screen,
// no database) so they can be tested: see tests/logic.test.js.

const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => iso(new Date());
export const okDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '');
export const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00') - Date.parse(a + 'T12:00')) / 864e5);
export const num = v => { const n = parseFloat(String(v ?? '').replace(/[,\s₵]|gh[sc]?/gi, '')); return isFinite(n) ? n : 0; };
export const money = n => Math.round(num(n) * 100) / 100;
export const sum = (a, f) => a.reduce((s, x) => s + num(f ? f(x) : x), 0);
export const weekStart = s => addDays(s, -((new Date(s + 'T12:00').getDay() + 6) % 7));

/* ---------- people & messages ---------- */
export const phoneKey = p => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
export const waNum = (p, cc = '233') => { const k = phoneKey(p); return k ? cc + k : ''; };
export const waLink = (p, text, cc) => { const n = waNum(p, cc); return n ? `https://wa.me/${n}?text=${encodeURIComponent(text || '')}` : ''; };
export const fill = (t, vars) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? '')).replace(/[ \t]+/g, ' ').trim();
export const firstName = c => String((c && (c.nick || c.name)) || '').trim();

/** CL-0007 → CL-0008 */
export function nextCode(items, prefix, width = 4) {
  let max = 0;
  for (const x of items) {
    const c = String(x.code || '');
    if (c.startsWith(prefix)) { const n = parseInt(c.slice(prefix.length), 10); if (n > max) max = n; }
  }
  return prefix + String(max + 1).padStart(width, '0');
}

/* ---------- bookings & money ---------- */
export const LIVE = ['Confirmed', 'Rescheduled', 'Completed'];
export const EARLY = ['New Enquiry', 'Quote Sent', 'Awaiting Deposit'];

export function ratePrice(rates, name) {
  const r = rates.find(x => x.name === name);
  return r ? num(r.price) : 0;
}
export const pct = v => { const n = num(v); return n > 1 ? n / 100 : n; };

/**
 * Quote, deposit and balance for a booking.
 * pprice: package price × qty (or a typed price), plus extras, transport and express editing, less discount.
 */
export function bookingMoney(b, { rates = [], payments = [], S = {} } = {}) {
  const typed = b.pprice !== undefined && b.pprice !== null && String(b.pprice) !== '';
  const pprice = typed ? num(b.pprice) : ratePrice(rates, b.package) * (num(b.qty) || 1);
  const express = b.express === '24h' ? num(S.express24) : b.express === '48h' ? num(S.express48) : 0;
  const total = money(pprice + num(b.extras) + num(b.transport) + express - num(b.discount));
  const depp = b.depp !== undefined && String(b.depp) !== '' ? pct(b.depp) : pct(S.depositPct ?? 0.7);
  const depReq = money(total * depp);
  const paid = money(sum(payments.filter(p => p.booking === b.id), p => p.amount));
  const balance = money(total - paid);
  const pstat = total === 0 ? 'No Quote' : paid >= total ? 'Paid in Full' : paid >= depReq && paid > 0 ? 'Deposit Paid' : paid > 0 ? 'Part Paid' : 'Unpaid';
  return { pprice: money(pprice), express, total, depp, depReq, paid, balance, pstat };
}

export function nextStep(b, m, today) {
  const open = b.edate ? daysBetween(b.edate, today) : 0;
  switch (b.status) {
    case 'New Enquiry': return 'Send the quote';
    case 'Quote Sent': return open > 3 ? 'Follow up the quote' : 'Wait for the client to reply';
    case 'Awaiting Deposit': return 'Collect the deposit';
    case 'Confirmed': case 'Rescheduled':
      if (m.total && m.paid < m.depReq) return 'Collect the deposit';
      if (!b.sdate) return 'Set the shoot date';
      return b.sdate < today ? 'Shoot done? Move the job on' : 'Prepare for the shoot';
    case 'Completed': return m.balance > 0 ? 'Collect the balance' : 'All done';
    case 'Cancelled': case 'Lost': return '';
    default: return 'Set a booking status';
  }
}

/* ---------- due dates ---------- */
/** ['overdue'|'today'|'soon'|'ok'|'none'|'done', label, days left] */
export function dueState(due, done, today, soon = 3) {
  if (done) return ['done', 'Done', null];
  if (!okDate(due)) return ['none', 'No due date', null];
  const d = daysBetween(today, due);
  if (d < 0) return ['overdue', d === -1 ? 'Overdue by 1 day' : `Overdue by ${-d} days`, d];
  if (d === 0) return ['today', 'Due today', 0];
  if (d <= soon) return ['soon', d === 1 ? 'Due tomorrow' : `Due in ${d} days`, d];
  return ['ok', `Due in ${d} days`, d];
}

export const JOB_DONE = ['Delivered', 'Closed', 'Cancelled'];
export function jobDue(j, booking, S = {}) {
  if (okDate(j.dset)) return j.dset;
  if (booking && okDate(booking.ddate)) return booking.ddate;
  if (booking && okDate(booking.sdate)) {
    const ex = booking.express === '24h' ? 1 : booking.express === '48h' ? 2 : num(S.turnaround ?? 14);
    return addDays(booking.sdate, ex);
  }
  return '';
}

/* ---------- special days ---------- */
/** Next time a yearly date comes round, on or after today (29 Feb → 28 Feb in other years). */
export function nextYearly(date, today) {
  if (!okDate(date)) return '';
  const [, m, d] = date.split('-').map(Number), y = +today.slice(0, 4);
  const at = yy => { const last = new Date(yy, m, 0).getDate(); return `${yy}-${pad(m)}-${pad(Math.min(d, last))}`; };
  const t = at(y);
  return t >= today ? t : at(y + 1);
}

/** Birthdays, anniversaries and Client Calendar dates coming up within `within` days. */
export function specialDays(clients, dates, today, within = 30) {
  const out = [];
  const add = (c, occasion, date, who, repeat = true, src = 'client', id = '') => {
    if (!okDate(date)) return;
    const next = repeat ? nextYearly(date, today) : date;
    const days = daysBetween(today, next);
    const age = repeat && occasion.includes('Birthday') && +date.slice(0, 4) > 1900 ? +next.slice(0, 4) - +date.slice(0, 4) : null;
    if (days >= 0 && days <= within) out.push({ client: c, occasion, date: next, days, who, src, id, age: age > 0 && age < 120 ? age : null });
  };
  for (const c of clients) {
    if (c.active === 'Inactive') continue;
    add(c, 'Birthday', c.bday, c.nick || c.name);
    add(c, 'Wedding Anniversary', c.wed, c.nick || c.name);
    add(c, 'Company Anniversary', c.coann, c.org || c.name);
    add(c, "Child's Birthday", c.chbday, c.child || 'their child');
    add(c, c.olabel || 'Important day', c.odate, c.nick || c.name);
  }
  const byId = new Map(clients.map(c => [c.id, c]));
  for (const d of dates) {
    const c = byId.get(d.client);
    if (!c || c.active === 'Inactive') continue;
    add(c, d.occasion || 'Important day', d.date, d.person || c.nick || c.name, d.repeat !== 'No', 'date', d.id);
  }
  return out.sort((a, b) => a.days - b.days);
}

/* ---------- clients ---------- */
export function clientStats(c, { bookings = [], jobs = [], payments = [], followups = [], rates = [], S = {} }, today) {
  const bks = bookings.filter(b => b.client === c.id);
  const ids = new Set(bks.map(b => b.id));
  const js = jobs.filter(j => ids.has(j.booking) && j.status !== 'Cancelled');
  const spent = money(sum(payments.filter(p => ids.has(p.booking)), p => p.amount));
  const owed = money(sum(bks.filter(b => LIVE.includes(b.status)), b => Math.max(0, bookingMoney(b, { rates, payments, S }).balance)));
  const past = bks.filter(b => okDate(b.sdate) && b.sdate <= today && !['Cancelled', 'Lost'].includes(b.status)).map(b => b.sdate).sort();
  const lastJob = past[past.length - 1] || '';
  const fu = followups.filter(f => f.client === c.id && okDate(f.done)).map(f => f.done);
  const contact = [c.lastc, c.added, lastJob, ...fu, ...bks.map(b => b.edate)].filter(okDate).sort().pop() || '';
  const tier = spent >= num(S.vipAt ?? 5000) ? '⭐ VIP' : js.length >= 2 ? 'Repeat Client' : js.length === 1 ? 'New Client' : 'Lead';
  return { bookings: bks.length, jobs: js.length, spent, owed, lastJob, lastContact: contact, since: contact ? daysBetween(contact, today) : null, tier };
}

/** Same person? Match on the last 9 digits of the phone number. */
export const findByPhone = (clients, phone) => { const k = phoneKey(phone); return k ? clients.find(c => phoneKey(c.phone) === k || phoneKey(c.wa) === k) : undefined; };

/* ---------- equipment ---------- */
export function checkoutState(co, today) {
  if (co.returned === 'Yes') return 'Returned';
  if (!okDate(co.out) || today < co.out) return 'Booked';
  if (okDate(co.due) && today > co.due) return 'Overdue';
  return 'Out';
}
/** Other bookings of the same gear whose dates overlap this one. */
export function clashes(co, all) {
  if (!okDate(co.out)) return [];
  const end = okDate(co.due) ? co.due : co.out;
  return all.filter(o => o.id !== co.id && o.equip === co.equip && o.returned !== 'Yes' && okDate(o.out)
    && o.out <= end && (okDate(o.due) ? o.due : o.out) >= co.out);
}
export const checkoutDays = co => (okDate(co.out) && okDate(co.due) ? Math.max(1, daysBetween(co.out, co.due)) : 0);
export const rentalCharge = (co, eq) => (co.use === 'Rental to Client' ? checkoutDays(co) * num(eq && eq.rate) : 0);

export function equipStatus(eq, checkouts, today, maints = []) {
  const fix = maints.find(m => m.equip === eq.id && m.status !== 'Done');
  if (fix) return { state: 'repair', label: '🔧 In maintenance', free: false, fix };
  if (['Needs Repair', 'Out of Service'].includes(eq.cond)) return { state: 'repair', label: '🔧 ' + eq.cond, free: false };
  const mine = checkouts.filter(c => c.equip === eq.id && c.returned !== 'Yes');
  const now = mine.find(c => ['Out', 'Overdue'].includes(checkoutState(c, today)));
  const next = mine.filter(c => checkoutState(c, today) === 'Booked' && okDate(c.out)).sort((a, b) => a.out.localeCompare(b.out))[0];
  if (now) { const st = checkoutState(now, today); return { state: st === 'Overdue' ? 'overdue' : 'out', label: st === 'Overdue' ? '🔴 Overdue' : '🟠 Out', free: false, with: now.who, due: now.due, co: now, next }; }
  return { state: 'free', label: '🟢 Available', free: true, next };
}

/* ---------- reports ---------- */
export function totals(from, to, payments, expenses) {
  const inR = x => okDate(x.date) && x.date >= from && x.date <= to;
  const rev = money(sum(payments.filter(inR), p => p.amount)), exp = money(sum(expenses.filter(inR), e => e.amount));
  return { rev, exp, profit: money(rev - exp) };
}
export function monthByMonth(year, { payments = [], expenses = [], bookings = [], clients = [] }) {
  const out = [];
  for (let m = 1; m <= 12; m++) {
    const p = `${year}-${pad(m)}`, from = p + '-01', to = p + '-31', inM = d => okDate(d) && d.slice(0, 7) === p;
    const t = totals(from, to, payments, expenses);
    const enq = bookings.filter(b => inM(b.edate)), won = enq.filter(b => LIVE.includes(b.status));
    out.push({ month: m, ...t, enquiries: enq.length, won: won.length, conversion: enq.length ? won.length / enq.length : 0, newClients: clients.filter(c => inM(c.added)).length });
  }
  return out;
}

/* ---------- payment schedules (deposit + instalments) ---------- */
/**
 * A deposit now and `count` equal instalments every `gap` days after `first`.
 * Amounts are rounded to whole cedis; the last instalment takes the rounding.
 */
export function makeSchedule({ total, depp = 0, count = 1, first, gap = 30, today = todayISO() }) {
  const T = money(total), dep = Math.round(T * pct(depp)), rows = [];
  if (dep > 0) rows.push({ label: 'Deposit', due: today, amount: dep });
  const rest = money(T - dep), n = Math.max(0, Math.round(num(count)));
  if (n > 0 && rest > 0) {
    const each = Math.floor(rest / n);
    for (let i = 0; i < n; i++) rows.push({ label: n === 1 ? 'Balance' : `Instalment ${i + 1}`, due: addDays(okDate(first) ? first : today, i * Math.round(num(gap) || 30)), amount: i === n - 1 ? money(rest - each * (n - 1)) : each });
  }
  return rows;
}

/**
 * Where each instalment stands. Money received is counted against the instalments in date order.
 * state: paid | part | overdue | today | soon | upcoming
 */
export function scheduleState(sched, paid, today, soon = 3) {
  let left = money(paid);
  return (Array.isArray(sched) ? sched : []).filter(r => num(r.amount) > 0).slice().sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9'))).map(r => {
    const amount = money(r.amount), got = Math.min(amount, Math.max(0, left));
    left = money(left - got);
    const owe = money(amount - got);
    const d = okDate(r.due) ? daysBetween(today, r.due) : null;
    const state = owe <= 0 ? 'paid' : d === null ? 'upcoming' : d < 0 ? 'overdue' : d === 0 ? 'today' : d <= soon ? 'soon' : got > 0 ? 'part' : 'upcoming';
    return { label: r.label || 'Instalment', due: r.due || '', amount, paid: got, owe, days: d, state };
  });
}

/* ---------- coupons / discount codes ---------- */
export const couponKey = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '');
export const findCoupon = (list, code) => { const k = couponKey(code); return k ? (list || []).find(c => couponKey(c.ccode) === k) || null : null; };
/**
 * Can this code be used here, and how much does it take off?
 * cp: { ccode, type: 'pct'|'amt', value (whole percent or cedis), where: 'all'|'booking'|'prints', min, expires, max, uses, active }
 */
export function couponCheck(cp, { amount, where, today = todayISO() }) {
  if (!cp) return { ok: false, off: 0, msg: 'That code is not valid.' };
  if (cp.active === 'No') return { ok: false, off: 0, msg: 'That code is no longer active.' };
  if (okDate(cp.expires) && cp.expires < today) return { ok: false, off: 0, msg: 'That code has expired.' };
  if (cp.where && cp.where !== 'all' && cp.where !== where) return { ok: false, off: 0, msg: where === 'prints' ? 'That code is for bookings, not prints.' : 'That code is for prints, not bookings.' };
  if (num(cp.max) > 0 && num(cp.uses) >= num(cp.max)) return { ok: false, off: 0, msg: 'That code has been used up.' };
  const a = money(amount);
  if (num(cp.min) > 0 && a < num(cp.min)) return { ok: false, off: 0, msg: `That code needs a total of at least GH₵ ${num(cp.min)}.` };
  const v = num(cp.value);
  const off = money(Math.min(a, cp.type === 'amt' ? v : a * Math.min(100, v) / 100));
  if (!(off > 0)) return { ok: false, off: 0, msg: 'That code does not take anything off this total.' };
  return { ok: true, off, msg: cp.type === 'amt' ? `GH₵ ${v} off` : `${v}% off` };
}

/* ---------- photobooks (clients request them from the gallery) ---------- */
/** Settings text, one book per line: name | price | photos included | price per extra photo | description. */
export function parseBooks(text) {
  return String(text || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0] && num(x[1]) > 0).map(([name, price, inc, extra, desc], i) => ({
    id: 'b' + (i + 1) + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10), name, price: money(price), inc: Math.max(0, Math.round(num(inc))), extra: money(extra), desc: desc || '',
  }));
}
export const booksText = list => (list || []).map(b => [b.name, b.price, b.inc || '', b.extra || '', b.desc].join(' | ').replace(/( \| )+$/, '')).join('\n');
/** Price of a photobook with n photos: the book's price, plus each photo over the included number (if extras are allowed). */
export function bookPrice(book, n) {
  if (!book) return { ok: false, total: 0, over: 0, msg: 'Please choose a book.' };
  n = Math.round(num(n));
  if (n < 1) return { ok: false, total: 0, over: 0, msg: 'Please choose the photos for your book.' };
  if (n > 500) return { ok: false, total: 0, over: 0, msg: 'A book can hold up to 500 photos.' };
  const inc = Math.round(num(book.inc)), over = inc ? Math.max(0, n - inc) : 0;
  if (over && !(num(book.extra) > 0)) return { ok: false, total: 0, over, msg: `The ${book.name} holds up to ${inc} photos. Please remove ${over}.` };
  return { ok: true, over, total: money(num(book.price) + over * num(book.extra)), msg: '' };
}

/* ---------- frames and canvas (clients preview their own photo in a frame, then order) ---------- */
export const FRAME_STYLES = { frame: 'Frame', mat: 'Frame with mount', float: 'Float frame', canvas: 'Canvas wrap', mount: 'Board mount' };
/** "8x12 A4" → { w: 8, h: 12 } in inches (the smaller side first); null if no WxH in it. */
export function sizeInches(label) {
  const m = String(label || '').match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
  if (!m) return null;
  const a = +m[1], b = +m[2];
  return a > 0 && b > 0 ? { w: Math.min(a, b), h: Math.max(a, b) } : null;
}
/**
 * Settings text, one frame per line: name | style | colour | sizes | description
 * style: frame, mat, float, canvas or mount. colour: black, white, gold, silver, walnut, oak or a #hex.
 * sizes: "5x7 A5: 86, 8x12 A4: 151, 12x16 A3: 242" (inches; the price after the colon).
 */
export function parseFrames(text) {
  return String(text || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0] && x[3]).map(([name, style, colour, sizes, desc], i) => ({
    id: 'f' + (i + 1) + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10), name,
    style: FRAME_STYLES[String(style).toLowerCase()] ? String(style).toLowerCase() : 'frame',
    colour: /^#[0-9a-f]{3,6}$/i.test(colour) ? colour : String(colour || 'black').toLowerCase(),
    sizes: String(sizes).split(',').map(s => { const k = s.lastIndexOf(':'); const label = s.slice(0, k).trim(), price = money(s.slice(k + 1)); return k > 0 && sizeInches(label) && price > 0 ? { label, price } : null; }).filter(Boolean),
    desc: desc || '',
  })).filter(f => f.sizes.length);
}
export const framesText = list => (list || []).map(f => [f.name, f.style, f.colour, f.sizes.map(s => `${s.label}: ${s.price}`).join(', '), f.desc].join(' | ').replace(/ \| $/, '')).join('\n');
export const framePrice = (f, label, qty = 1) => { const s = f && f.sizes.find(x => x.label === label); return s ? money(s.price * Math.max(1, Math.min(20, Math.round(num(qty) || 1)))) : 0; };
/** How sharp a photo will print: dots per inch of the part that shows (after the crop and zoom). */
export function printDpi(px, py, inW, inH, zoom = 1) {
  if (!(px > 0 && py > 0 && inW > 0 && inH > 0)) return 0;
  const along = px / py > inW / inH ? py / inH : px / inW; // the side that fills the window decides
  return Math.round(along / Math.max(1, num(zoom)));
}

/* ---------- photobook designer (#photobook): the client lays out their own book, page by page ---------- */
/** Books: "name | page size in cm WxH | price | pages included | price per extra 2 pages | description". */
export function parseAlbums(text) {
  return String(text || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0] && num(x[2]) > 0).map(([name, size, price, pages, extra, desc], i) => {
    const m = String(size || '').match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
    const w = m ? +m[1] : 30, h = m ? +m[2] : 30;
    return { id: 'a' + (i + 1) + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10), name, w, h, price: money(price), pages: Math.max(2, Math.round(num(pages) / 2) * 2 || 20), extra: money(extra), desc: desc || '' };
  });
}
export const albumsText = list => (list || []).map(a => [a.name, `${a.w}x${a.h}`, a.price, a.pages, a.extra || '', a.desc].join(' | ').replace(/( \| )+$/, '')).join('\n');
export const COVER_TYPES = { photo: 'Photo cover', leather: 'Leather', suede: 'Suede', lux: 'Lux', linen: 'Linen' };
/** Covers: "name | type (photo, leather, suede, lux, linen) | colour | extra price | out (if out of stock)". */
export function parseCovers(text) {
  return String(text || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0]).map(([name, type, colour, price, out], i) => ({
    id: 'c' + (i + 1) + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10), name,
    type: COVER_TYPES[String(type || '').toLowerCase()] ? String(type).toLowerCase() : 'photo', colour: colour || '', price: money(price), out: /^(out|no|sold)/i.test(out || ''),
  }));
}
export const coversText = list => (list || []).map(c => [c.name, c.type, c.colour, c.price || '', c.out ? 'out' : ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
/** Price of a book: base price, plus each extra 2 pages over the included pages, plus the cover; times copies. */
export function albumPrice(album, cover, pages, qty = 1) {
  if (!album) return { ok: false, total: 0, msg: 'Please choose a book.' };
  pages = Math.round(num(pages)); qty = Math.max(1, Math.min(20, Math.round(num(qty) || 1)));
  if (pages < 2 || pages % 2) return { ok: false, total: 0, msg: 'A book needs an even number of pages.' };
  if (pages > 200) return { ok: false, total: 0, msg: 'A book can have up to 200 pages.' };
  if (pages < album.pages) return { ok: false, total: 0, msg: `This book has at least ${album.pages} pages.` };
  if (cover && cover.out) return { ok: false, total: 0, msg: `The ${cover.name} cover is out of stock.` };
  const extraPages = pages - album.pages;
  const one = money(num(album.price) + (extraPages / 2) * num(album.extra) + num(cover && cover.price));
  return { ok: true, one, extraPages, total: money(one * qty), msg: '' };
}
/** Page layouts: photo slots as [left, top, width, height] in % of the page. */
export const PB_LAYOUTS = {
  full: { n: 1, name: 'Full page', s: [[0, 0, 100, 100]] },
  one: { n: 1, name: 'One, with border', s: [[8, 8, 84, 84]] },
  cap: { n: 1, name: 'One, with words', s: [[8, 7, 84, 70]], text: true },
  two: { n: 2, name: 'Two side by side', s: [[5, 10, 43.5, 80], [51.5, 10, 43.5, 80]] },
  twoh: { n: 2, name: 'Two, one above the other', s: [[10, 5, 80, 43.5], [10, 51.5, 80, 43.5]] },
  three: { n: 3, name: 'One big, two small', s: [[5, 5, 56, 90], [64, 5, 31, 43.5], [64, 51.5, 31, 43.5]] },
  threer: { n: 3, name: 'Two small, one big', s: [[5, 5, 31, 43.5], [5, 51.5, 31, 43.5], [39, 5, 56, 90]] },
  four: { n: 4, name: 'Four', s: [[5, 5, 43.5, 43.5], [51.5, 5, 43.5, 43.5], [5, 51.5, 43.5, 43.5], [51.5, 51.5, 43.5, 43.5]] },
  six: { n: 6, name: 'Six', s: [[4, 5, 29, 43.5], [35.5, 5, 29, 43.5], [67, 5, 29, 43.5], [4, 51.5, 29, 43.5], [35.5, 51.5, 29, 43.5], [67, 51.5, 29, 43.5]] },
};
/**
 * Lay out photos over the pages, in order. photos: [{ k, w, h }]; pages: how many pages (even) at least.
 * Fills every page, using bigger layouts where there are more photos; adds pages (in twos) when needed.
 * Returns pages: [{ l, s: [{ k, x: 50, y: 50, z: 1 } | null], t: '' }].
 */
export function autoBuild(photos, pages) {
  const list = (photos || []).filter(p => p && p.k);
  const need = Math.ceil(list.length / 4); // about 4 photos a page at most when the book runs out of pages
  let n = Math.max(2, Math.round(num(pages)) || 2, need + (need % 2));
  if (n % 2) n++;
  const out = [];
  let i = 0;
  for (let pg = 0; pg < n; pg++) {
    const left = list.length - i, pagesLeft = n - pg;
    let k = left <= 0 ? 0 : Math.min(6, Math.max(1, Math.ceil(left / pagesLeft)));
    if (k === 5) k = 4;
    const ph = list.slice(i, i + k);
    let l = 'one';
    if (k === 1) l = pg % 3 === 0 ? 'full' : 'one';
    else if (k === 2) l = ph.every(p => p.w > p.h) ? 'twoh' : 'two';
    else if (k === 3) l = pg % 2 ? 'threer' : 'three';
    else if (k === 4) l = 'four';
    else if (k === 6) l = 'six';
    const L = PB_LAYOUTS[l];
    out.push({ l, s: L.s.map((_, j) => (ph[j] ? { k: ph[j].k, x: 50, y: 50, z: 1 } : null)), t: '' });
    i += ph.length;
  }
  return out;
}
/** Print sharpness (dpi) of a photo in a slot. page: { w, h } in cm; slot: [l, t, w, h] in %. */
export const slotDpi = (photo, page, slot, z = 1) => (photo && page && slot ? printDpi(photo.w, photo.h, page.w * slot[2] / 100 / 2.54, page.h * slot[3] / 100 / 2.54, z) : 0);

/* ---------- frames checkout (pick-up points and delivery areas, ready dates, tracking) ---------- */
/** "Pickup: Studio, GNA Building, Bolga | 0" / "Delivery: Bolgatanga town | 20" — one per line. */
export function parseLocs(text) {
  return String(text || '').split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => {
    const [head, fee] = l.split('|').map(x => x.trim()), m = head.match(/^(pick\s*-?\s*up|delivery|deliver)\s*:\s*(.+)$/i);
    return { id: 'l' + (i + 1), kind: m && /^deliver/i.test(m[1]) ? 'delivery' : 'pickup', name: (m ? m[2] : head).trim().slice(0, 80), fee: money(fee) };
  }).filter(x => x.name);
}
/** Working days from an order date, Sundays skipped: "2-3" → { from, to } (YYYY-MM-DD). */
export function readyWindow(days, start) {
  const m = String(days || '').match(/(\d+)\s*(?:-|–|to)?\s*(\d+)?/), a = m ? +m[1] : 2, b = m && m[2] ? +m[2] : a + 1;
  const add = n => { const d = new Date(start + 'T12:00:00Z'); let k = 0; while (k < n) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() !== 0) k++; } return d.toISOString().slice(0, 10); };
  return { from: add(Math.min(a, b)), to: add(Math.max(a, b)) };
}
export const ORDER_PROGRESS = { New: 20, Confirmed: 35, Paid: 45, Printing: 65, Ready: 85, Delivered: 100, Cancelled: 0 };
/**
 * The crop box a client draws (left, top, width as fractions of the photo) ⇄ the { x, y, z } the frame
 * preview uses (object-fit: cover, object-position x% y%, scale z about that point).
 * ia = photo width/height, wa = print window width/height.
 */
export function cropFromBox(box, ia, wa) {
  const vw = ia > wa ? wa / ia : 1, vh = ia > wa ? 1 : ia / wa, bw = Math.min(vw, Math.max(0.05, box.w)), bh = bw * ia / wa;
  const z = vw / bw, x = bw < 1 ? box.x / (1 - bw) : 0.5, y = bh < 1 ? box.y / (1 - bh) : 0.5;
  return { x: Math.round(Math.max(0, Math.min(1, x)) * 1000) / 10, y: Math.round(Math.max(0, Math.min(1, y)) * 1000) / 10, z: Math.round(z * 1000) / 1000, vh };
}
export function boxFromCrop(crop, ia, wa) {
  const vw = ia > wa ? wa / ia : 1, z = Math.max(1, +crop.z || 1), bw = vw / z, bh = bw * ia / wa;
  return { x: (+crop.x / 100) * (1 - bw), y: (+crop.y / 100) * (1 - bh), w: bw, h: bh };
}
