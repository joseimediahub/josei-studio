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
  // the price for everyone first (a second row with the same name may hold the price for one kind of client)
  const r = rates.find(x => x.name === name && !x.ctype) || rates.find(x => x.name === name);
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
  if (co.lost === 'Yes') return 'Missing';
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
const slug = (name, i, p) => p + (i + 1) + '-' + String(name).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10);
/** Book cases: "name | price | short description". */
export function parseCases(text) {
  return String(text || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0]).map(([name, price, desc], i) => ({ id: slug(name, i, 'k'), name: name.slice(0, 60), price: money(price), desc: String(desc || '').slice(0, 160) }));
}
export const casesText = list => (list || []).map(c => [c.name, c.price || 0, c.desc || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
/**
 * Faster turnaround: "name | working days | extra | short description".
 * The extra is an amount on top of each book (250), or times the book price (x2 = double).
 */
export function parseSpeeds(text) {
  return String(text || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0]).map(([name, days, extra, desc], i) => {
    const m = String(extra || '').match(/^\s*[x×*]\s*([\d.]+)\s*$/i);
    const mult = m ? Math.max(1, Math.min(5, +m[1] || 1)) : 0;
    return { id: slug(name, i, 's'), name: name.slice(0, 60), days: String(days || '').replace(/[^\d\-– to]/g, '').trim().slice(0, 12) || '1', add: mult ? 0 : money(extra), mult, desc: String(desc || '').slice(0, 160) };
  });
}
export const speedsText = list => (list || []).map(s => [s.name, s.days, s.mult ? 'x' + s.mult : s.add || 0, s.desc || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');

/**
 * Price of a book: base price, plus each extra 2 pages over the included pages, plus the cover;
 * then a faster turnaround (an amount on top, or times that), plus a case; times copies.
 */
export function albumPrice(album, cover, pages, qty = 1, opt = {}) {
  if (!album) return { ok: false, total: 0, msg: 'Please choose a book.' };
  pages = Math.round(num(pages)); qty = Math.max(1, Math.min(20, Math.round(num(qty) || 1)));
  if (pages < 2 || pages % 2) return { ok: false, total: 0, msg: 'A book needs an even number of pages.' };
  if (pages > 200) return { ok: false, total: 0, msg: 'A book can have up to 200 pages.' };
  if (pages < album.pages) return { ok: false, total: 0, msg: `This book has at least ${album.pages} pages.` };
  if (cover && cover.out) return { ok: false, total: 0, msg: `The ${cover.name} cover is out of stock.` };
  const extraPages = pages - album.pages;
  const book = money(num(album.price) + (extraPages / 2) * num(album.extra) + num(cover && cover.price));
  const sp = opt.speed || null, bc = opt.case || null;
  const fast = sp ? money(sp.mult ? book * (sp.mult - 1) : num(sp.add)) : 0, box = bc ? money(bc.price) : 0;
  const one = money(book + fast + box);
  return { ok: true, one, book, fast, box, extraPages, total: money(one * qty), msg: '' };
}
/** Page layouts: photo slots as [left, top, width, height] in % of the page. */
export const PB_LAYOUTS = {
  full: { n: 1, name: 'Full page', s: [[0, 0, 100, 100]] },
  one: { n: 1, name: 'One, with border', s: [[8, 8, 84, 84]] },
  center: { n: 1, name: 'Gallery, lots of white', s: [[18, 12, 64, 76]] },
  cap: { n: 1, name: 'One, with words', s: [[8, 7, 84, 70]], text: true },
  two: { n: 2, name: 'Two side by side', s: [[5, 10, 43.5, 80], [51.5, 10, 43.5, 80]] },
  twoh: { n: 2, name: 'Two, one above the other', s: [[10, 5, 80, 43.5], [10, 51.5, 80, 43.5]] },
  twob: { n: 2, name: 'Big and small', s: [[5, 5, 58, 90], [66, 30, 29, 40]] },
  three: { n: 3, name: 'One big, two small', s: [[5, 5, 56, 90], [64, 5, 31, 43.5], [64, 51.5, 31, 43.5]] },
  threer: { n: 3, name: 'Two small, one big', s: [[5, 5, 31, 43.5], [5, 51.5, 31, 43.5], [39, 5, 56, 90]] },
  trio: { n: 3, name: 'Three in a row', s: [[4, 12, 29.3, 76], [35.35, 12, 29.3, 76], [66.7, 12, 29.3, 76]] },
  trioh: { n: 3, name: 'Three stacked', s: [[12, 4, 76, 29.3], [12, 35.35, 76, 29.3], [12, 66.7, 76, 29.3]] },
  feat: { n: 3, name: 'Big on top, two below', s: [[5, 5, 90, 56], [5, 64, 43.5, 31], [51.5, 64, 43.5, 31]] },
  four: { n: 4, name: 'Four', s: [[5, 5, 43.5, 43.5], [51.5, 5, 43.5, 43.5], [5, 51.5, 43.5, 43.5], [51.5, 51.5, 43.5, 43.5]] },
  fourg: { n: 4, name: 'Big on top, three below', s: [[5, 5, 90, 58], [5, 66, 28.67, 29], [35.67, 66, 28.67, 29], [66.33, 66, 28.67, 29]] },
  fourl: { n: 4, name: 'Big left, three right', s: [[5, 5, 58, 90], [66, 5, 29, 28], [66, 36, 29, 28], [66, 67, 29, 28]] },
  five: { n: 5, name: 'Big left, four small', s: [[5, 5, 50, 90], [58, 5, 17.5, 43.5], [77.5, 5, 17.5, 43.5], [58, 51.5, 17.5, 43.5], [77.5, 51.5, 17.5, 43.5]] },
  six: { n: 6, name: 'Six', s: [[4, 5, 29, 43.5], [35.5, 5, 29, 43.5], [67, 5, 29, 43.5], [4, 51.5, 29, 43.5], [35.5, 51.5, 29, 43.5], [67, 51.5, 29, 43.5]] },
  // free layouts: placed as drawn (tilted, overlapping, lots of white), the spacing sliders leave them alone
  small: { n: 1, name: 'Small, in the middle', free: true, s: [[30, 32, 40, 36]] },
  tilt1: { n: 1, name: 'One, tilted', free: true, s: [[14, 14, 72, 72, -4]] },
  inset: { n: 2, name: 'Picture in picture', free: true, s: [[6, 6, 88, 88], [12, 58, 26, 30, 0]] },
  tilt2: { n: 2, name: 'Two, tilted', free: true, s: [[6, 14, 46, 58, -5], [46, 30, 46, 58, 4]] },
  stag2: { n: 2, name: 'Two, stepped', free: true, s: [[8, 8, 52, 46], [40, 46, 52, 46]] },
  stack3: { n: 3, name: 'Three, small stack', free: true, s: [[34, 6, 32, 26], [40, 37, 20, 26], [34, 68, 32, 26]] },
  tilt3: { n: 3, name: 'Three, scattered', free: true, s: [[6, 10, 40, 34, -6], [50, 20, 42, 36, 5], [22, 56, 44, 36, -2]] },
  scat4: { n: 4, name: 'Four, scattered', free: true, s: [[6, 8, 40, 38, -5], [52, 6, 40, 38, 4], [8, 54, 40, 38, 3], [52, 52, 40, 38, -4]] },
  pol4: { n: 4, name: 'Four snapshots', free: true, s: [[10, 8, 36, 38, 3], [54, 10, 36, 38, -3], [10, 54, 36, 38, -2], [54, 52, 36, 38, 4]] },
};
/** Photo styles for a page (like real prints stuck in an album). */
export const PB_FX = { tape: 'Taped', washi: 'Washi tape', clip: 'Clipped', pin: 'Pinned', corner: 'Photo corners', polaroid: 'Polaroids' };
const r2 = v => Math.round(v * 100) / 100;
/** A layout someone drew or the generator made: 1 to 12 boxes of [left, top, width, height, tilt], kept on the page. */
export function cleanRects(r) {
  if (!Array.isArray(r)) return [];
  return r.slice(0, 12).map(b => {
    const v = (Array.isArray(b) ? b : []).map(x => (Number.isFinite(+x) ? +x : 0));
    const w = Math.max(3, Math.min(100, v[2] || 0)), h = Math.max(3, Math.min(100, v[3] || 0));
    const out = [r2(Math.max(-10, Math.min(100 - w + 10, v[0]))), r2(Math.max(-10, Math.min(100 - h + 10, v[1]))), r2(w), r2(h)];
    const t = Math.max(-25, Math.min(25, v[4] || 0)); if (t) out.push(r2(t));
    return out;
  }).filter(b => b[2] > 0 && b[3] > 0);
}
/** The boxes of a page's layout: its own drawn boxes (l = 'u'), else the named layout's. */
export const layoutOf = (l, r) => (l === 'u' ? { n: cleanRects(r).length, name: 'Your layout', free: cleanRects(r).some(b => b[4]), s: cleanRects(r) } : PB_LAYOUTS[l] || PB_LAYOUTS.one);
/** A box layout with nothing overlapping and nothing tilted can take the spacing sliders. */
const gridLike = s => s.every(b => !b[4]) && s.every((a, i) => s.every((b, j) => j <= i || a[0] + a[2] <= b[0] + 0.5 || b[0] + b[2] <= a[0] + 0.5 || a[1] + a[3] <= b[1] + 0.5 || b[1] + b[3] <= a[1] + 0.5));
/**
 * Every grid for n photos on a page: the page cut again and again into rows and columns (a "guillotine" grid),
 * with even cuts and a few golden ones, all different. margin and gap in % of the page.
 */
export function genLayouts(n, max = 40, margin = 5, gap = 3) {
  n = Math.max(1, Math.min(9, Math.round(+n) || 1));
  const memo = new Map();
  const cuts = k => { // the ways to share k boxes between two halves, with the size of the first half
    const o = [];
    for (let a = 1; a < k; a++) { o.push([a, a / k]); if (k <= 5) { const g = a < k - a ? 0.382 : 0.618; if (Math.abs(g - a / k) > 0.05) o.push([a, g]); } }
    return o.sort((p, q) => Math.abs(p[0] / k - 0.5) - Math.abs(q[0] / k - 0.5)); // balanced cuts first
  };
  const trees = (k, depth) => { // shapes in a unit square: lists of [x, y, w, h]
    const key = k + ':' + depth;
    if (memo.has(key)) return memo.get(key);
    let out = [];
    if (k === 1) out = [[[0, 0, 1, 1]]];
    else for (const dir of depth % 2 ? ['h', 'v'] : ['v', 'h']) for (const [a, f] of cuts(k)) {
      for (const A of trees(a, depth + 1).slice(0, 8)) for (const B of trees(k - a, depth + 1).slice(0, 8)) {
        out.push(dir === 'v' ? [...A.map(([x, y, w, h]) => [x * f, y, w * f, h]), ...B.map(([x, y, w, h]) => [f + x * (1 - f), y, w * (1 - f), h])]
          : [...A.map(([x, y, w, h]) => [x, y * f, w, h * f]), ...B.map(([x, y, w, h]) => [x, f + y * (1 - f), w, h * (1 - f)])]);
        if (out.length > 600) break;
      }
    }
    memo.set(key, out); return out;
  };
  const seen = new Set(), res = [], S = 100 - 2 * margin;
  for (const t of trees(n, 0)) {
    const lo = n >= 7 ? 0.13 : 0.18;
    if (t.some(([, , w, h]) => w < lo || h < lo || w / h > 4 || h / w > 4)) continue; // no slivers
    const s = t.map(([x, y, w, h]) => {
      const a = margin + x * S + (x > 0.001 ? gap / 2 : 0), b = margin + y * S + (y > 0.001 ? gap / 2 : 0);
      const c = margin + (x + w) * S - (x + w < 0.999 ? gap / 2 : 0), d = margin + (y + h) * S - (y + h < 0.999 ? gap / 2 : 0);
      return [r2(a), r2(b), r2(c - a), r2(d - b)];
    }).sort((p, q) => p[1] - q[1] || p[0] - q[0]);
    const sig = s.map(b => b.map(v => Math.round(v)).join(',')).join('|');
    if (seen.has(sig)) continue;
    seen.add(sig); res.push(s);
    if (res.length >= max) break;
  }
  return res;
}
/** A new layout for n photos, made up at random (a seed gives the same one again): a grid, a scatter or a feature with small ones. */
export function randomLayout(n, seed = Math.random() * 1e9) {
  n = Math.max(1, Math.min(9, Math.round(+n) || 1));
  let z = Math.floor(seed) % 2147483647 || 7; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647;
  const kind = n === 1 ? ['grid', 'scatter'][Math.floor(rnd() * 2)] : ['grid', 'grid', 'scatter', 'feature'][Math.floor(rnd() * 4)];
  if (kind === 'scatter') { // tilted prints spread over the page
    const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), cw = 90 / cols, ch = 90 / rows;
    return Array.from({ length: n }, (_, i) => {
      const c = i % cols, rw = Math.floor(i / cols), w = cw * (0.72 + rnd() * 0.16), h = ch * (0.68 + rnd() * 0.18);
      return [r2(5 + c * cw + (cw - w) * rnd()), r2(5 + rw * ch + (ch - h) * rnd()), r2(w), r2(h), r2((rnd() - 0.5) * 12)];
    });
  }
  if (kind === 'feature' && n >= 2) { // one big photo and the rest in a strip beside or under it
    const side = rnd() < 0.5, k = n - 1, big = 0.55 + rnd() * 0.15, m = 5, g = 2.5, S = 100 - 2 * m;
    const out = [side ? [m, m, S * big - g / 2, S] : [m, m, S, S * big - g / 2]];
    for (let i = 0; i < k; i++) {
      if (side) { const x = m + S * big + g / 2, w = S * (1 - big) - g / 2, h = (S - g * (k - 1)) / k; out.push([x, m + i * (h + g), w, h]); }
      else { const y = m + S * big + g / 2, h = S * (1 - big) - g / 2, w = (S - g * (k - 1)) / k; out.push([m + i * (w + g), y, w, h]); }
    }
    return out.map(b => b.map(r2));
  }
  const all = genLayouts(n, 60);
  const pick = all[Math.floor(rnd() * all.length)] || genLayouts(n, 1)[0];
  const m = 3 + rnd() * 6; // a different white edge each time
  return pick.map(([x, y, w, h]) => [r2(m + (x - 5) * (100 - 2 * m) / 90), r2(m + (y - 5) * (100 - 2 * m) / 90), r2(w * (100 - 2 * m) / 90), r2(h * (100 - 2 * m) / 90)]);
}
/** Spacing for the whole book: the classic borders, thin lines between photos, or photos edge to edge. */
export const PB_GAPS = { classic: 'Classic borders', thin: 'Thin lines', none: 'Edge to edge, no margins' };
/** Spacing in centimetres, the way a designer sets it: the space round the page edge and between photos. */
export const pbSpace = sp => {
  const e = Math.max(0, Math.min(4, +(sp && sp.e) || 0)), g = Math.max(0, Math.min(3, +(sp && sp.g) || 0));
  return { e: Math.round(e * 10) / 10, g: Math.round(g * 10) / 10 };
};
/**
 * The slots of a layout with the book's spacing applied. gap: classic / thin / none, or
 * { e, g, w, h }: edge and gap in cm on a page w × h cm (each page can be set apart).
 */
export function pageRects(l, gap, r) {
  const L = layoutOf(l, r);
  const cm = gap && typeof gap === 'object' && gap.w > 0 && gap.h > 0;
  if (L.text || L.free || l === 'center' || (l === 'u' && !gridLike(L.s)) || (!cm && (!PB_GAPS[gap] || gap === 'classic' || l === 'full'))) return L.s;
  // close the gaps between neighbouring photos (edges less than 6% apart meet in the middle), then add the new gap
  const O = L.s.map(([x, y, w, h]) => [x, y, x + w, y + h]), E = O.map(r => r.slice());
  O.forEach((a, i) => O.forEach((b, j) => {
    if (b[0] - a[2] >= 0 && b[0] - a[2] <= 6) E[i][2] = E[j][0] = (a[2] + b[0]) / 2;
    if (b[1] - a[3] >= 0 && b[1] - a[3] <= 6) E[i][3] = E[j][1] = (a[3] + b[1]) / 2;
  }));
  const x0 = Math.min(...E.map(r => r[0])), y0 = Math.min(...E.map(r => r[1])), x1 = Math.max(...E.map(r => r[2])), y1 = Math.max(...E.map(r => r[3]));
  const S = cm ? pbSpace(gap) : null;
  const Mx = cm ? S.e / gap.w * 100 : gap === 'none' ? 0 : 3, My = cm ? S.e / gap.h * 100 : Mx;
  const Gx = cm ? S.g / gap.w * 100 : gap === 'none' ? 0.5 : 1.4, Gy = cm ? S.g / gap.h * 100 : Gx;
  const ax = v => Mx + v * (100 - 2 * Mx), ay = v => My + v * (100 - 2 * My);
  return E.map(([x, y, xe, ye]) => {
    const nx = (x - x0) / (x1 - x0), ny = (y - y0) / (y1 - y0), nx2 = (xe - x0) / (x1 - x0), ny2 = (ye - y0) / (y1 - y0);
    let a = ax(nx), b = ay(ny), c = ax(nx2), d = ay(ny2);
    if (nx > 0.001) a += Gx / 2; if (nx2 < 0.999) c -= Gx / 2; if (ny > 0.001) b += Gy / 2; if (ny2 < 0.999) d -= Gy / 2;
    return [r2(a), r2(b), r2(c - a), r2(d - b)];
  });
}
const aspect = p => (p && p.w > 0 && p.h > 0 ? p.w / p.h : 1);
/** How badly photos fit a layout's boxes (0 = perfect), and which photo goes in which box (tall in tall, wide in wide). */
export function layoutFit(l, photos, page = { w: 30, h: 30 }, r) {
  const L = l === 'u' ? layoutOf(l, r) : PB_LAYOUTS[l]; if (!L || L.n !== photos.length) return { cost: Infinity, order: [] };
  const sa = L.s.map((r, j) => [j, Math.log((r[2] * (page.w || 30)) / (r[3] * (page.h || 30)))]).sort((a, b) => a[1] - b[1]);
  const pa = photos.map((p, i) => [i, Math.log(aspect(p))]).sort((a, b) => a[1] - b[1]);
  const order = Array(L.n); let cost = 0;
  sa.forEach(([j, v], n) => { order[j] = pa[n][0]; cost += Math.abs(v - pa[n][1]); });
  // a photo that fills a whole page reads as a "feature": a little bonus so single photos are not all bordered
  if (l === 'full') cost += aspect(photos[0]) > 1.15 * (page.w / page.h) || aspect(photos[0]) < 0.87 * (page.w / page.h) ? 0.25 : -0.05;
  return { cost, order };
}
/** Fill a layout with photos: the best box for each, the crop kept high on tall photos so heads stay in. */
export function fillPage(l, photos, page, t = '', r) {
  const { order } = layoutFit(l, photos, page, r), L = layoutOf(l, r);
  return { l, ...(l === 'u' ? { r: L.s } : {}), s: L.s.map((r, j) => { const p = photos[order[j]]; if (!p) return null; const tall = aspect(p) < (r[2] * page.w) / (r[3] * page.h) * 0.92; return { k: p.k, x: 50, y: tall ? 35 : 50, z: 1 }; }), t };
}
const SINGLE = ['full', 'one', 'center'];
/** The layouts that suit these photos best, best first. */
export function bestLayouts(photos, page, avoid = []) {
  const n = photos.length;
  if (!n) return ['one'];
  return Object.keys(PB_LAYOUTS).filter(l => PB_LAYOUTS[l].n === n && !PB_LAYOUTS[l].text)
    .map(l => [l, layoutFit(l, photos, page).cost + (avoid.includes(l) ? 0.35 : 0) + (PB_LAYOUTS[l].free || l === 'center' ? 0.6 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
/** Photos in story order: by the time they were taken, then by name. */
export const storyOrder = photos => photos.slice().sort((a, b) => (a.t || 0) - (b.t || 0) || String(a.name || '').localeCompare(String(b.name || ''), undefined, { numeric: true }));
/** How many photos go on each page: a rhythm of feature pages and fuller pages, never empty while photos last. */
export function pageCounts(total, pages) {
  const out = Array(pages).fill(0);
  if (!total) return out;
  if (total <= pages) { for (let i = 0; i < total; i++) out[i] = 1; return out; } // one photo a page; the empty pages wait at the end for more photos
  let left = total;
  for (let sp = 0; sp < pages / 2; sp++) {
    const spLeft = pages / 2 - sp, t = Math.min(12, Math.max(2, Math.round(left / spLeft)));
    let a, b;
    if (t <= 2) [a, b] = [1, 1];
    else if (t === 3) [a, b] = sp % 2 ? [2, 1] : [1, 2];
    else if (t === 4) [a, b] = [[1, 3], [2, 2], [3, 1]][sp % 3];
    else if (t <= 7) { const f = sp % 3 === 0 ? 1 : Math.floor(t / 2); [a, b] = sp % 2 ? [t - f, f] : [f, t - f]; }
    else [a, b] = [Math.ceil(t / 2), Math.floor(t / 2)];
    a = Math.min(6, a); b = Math.min(6, b);
    const take = Math.min(left, a + b);
    out[2 * sp] = Math.min(a, take); out[2 * sp + 1] = take - out[2 * sp]; left -= take;
  }
  for (let i = 0; left > 0 && i < pages * 6; i++) { const j = i % pages; if (out[j] < 6) { out[j]++; left--; } } // anything left over
  return out;
}
/**
 * Lay out a whole book. photos: [{ k, w, h, t (time taken), dup (a near copy of the one before), q (sharpness) }].
 * Near copies are left out when there are enough photos; in each spread with a single-photo page, the sharpest photo gets it.
 */
export function autoBuild(photos, pages, page = { w: 30, h: 30 }) {
  let list = (photos || []).filter(p => p && p.k);
  let n = Math.max(2, Math.round(num(pages)) || 2);
  if (n % 2) n++;
  const keep = list.filter(p => !p.dup);
  if (keep.length >= n) list = keep;
  const need = Math.ceil(list.length / 6);
  if (need > n) n = need + (need % 2);
  const counts = pageCounts(list.length, n), out = [];
  let i = 0;
  for (let sp = 0; sp < n / 2; sp++) {
    const a = counts[2 * sp], b = counts[2 * sp + 1], grp = list.slice(i, i + a + b);
    i += a + b;
    // the sharpest photo of the spread goes on its single-photo page
    if ((a === 1 || b === 1) && grp.length > 2) {
      const best = grp.reduce((x, y) => ((y.q || 0) > (x.q || 0) ? y : x), grp[0]);
      grp.splice(grp.indexOf(best), 1); grp.splice(a === 1 ? 0 : a, 0, best);
    }
    const L1 = grp.slice(0, a), L2 = grp.slice(a);
    const prev = out.length ? out[out.length - 1].l : '';
    const l1 = L1.length ? bestLayouts(L1, page, [prev])[0] : 'one';
    const l2 = L2.length ? bestLayouts(L2, page, [l1, prev])[0] : 'one';
    out.push(L1.length ? fillPage(l1, L1, page) : { l: 'one', s: [null], t: '' });
    out.push(L2.length ? fillPage(l2, L2, page) : { l: 'one', s: [null], t: '' });
  }
  return out;
}
/** Shuffle: other ways to lay out the photos on a spread (split between the two pages, then layouts), best first. */
export function spreadOptions(photos, page, max = 8) {
  const n = photos.length, opts = [];
  if (!n) return opts;
  for (let a = Math.max(n >= 2 ? 1 : 0, n - 6); a <= Math.min(6, n >= 2 ? n - 1 : n); a++) {
    const L1 = photos.slice(0, a), L2 = photos.slice(a);
    const c1 = L1.length ? bestLayouts(L1, page).slice(0, 3) : ['one'], c2 = L2.length ? bestLayouts(L2, page).slice(0, 3) : ['one'];
    for (const l1 of c1) for (const l2 of c2) {
      if (L1.length && L2.length && l1 === l2 && c2.length > 1 && a * 2 === n && l1 !== 'full') continue;
      const cost = (L1.length ? layoutFit(l1, L1, page).cost : 0) + (L2.length ? layoutFit(l2, L2, page).cost : 0) + Math.abs(a - n / 2) * 0.04;
      opts.push({ cost, name: `${L1.length ? PB_LAYOUTS[l1].name : 'Empty'} + ${L2.length ? PB_LAYOUTS[l2].name : 'Empty'}`,
        pages: [L1.length ? fillPage(l1, L1, page) : { l: 'one', s: [null], t: '' }, L2.length ? fillPage(l2, L2, page) : { l: 'one', s: [null], t: '' }] });
    }
  }
  return opts.sort((x, y) => x.cost - y.cost).slice(0, max);
}
/** Marks near copies (a burst of the same moment): a similar picture (hash) taken within 20 seconds. The sharper one is kept. */
export function markDups(photos) {
  const L = storyOrder(photos);
  L.forEach(p => { p.dup = false; });
  const ham = (a, b) => { if (!a || !b || a.length !== b.length) return 99; let d = 0; for (let i = 0; i < a.length; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } } return d; };
  let keep = L[0];
  for (let i = 1; i < L.length; i++) {
    const p = L[i], near = keep && ham(p.hash, keep.hash) <= 10 && (!p.t || !keep.t || Math.abs(p.t - keep.t) <= 20000);
    if (!near) { keep = p; continue; }
    if ((p.q || 0) > (keep.q || 0)) { keep.dup = true; keep = p; } else p.dup = true;
  }
  return photos;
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
/** A lead time as written ("5-7", "2 days", "2-3 weeks"): [from, to] in working days (a week is 6, Monday to Saturday), and in words. */
export function leadTime(text) {
  const t = String(text || ''), m = t.match(/(\d+)\s*(?:-|–|to)?\s*(\d+)?/);
  if (!m) return null;
  const wk = /w(ee)?k/i.test(t), a = +m[1], b = m[2] ? +m[2] : a, u = wk ? 'week' : 'working day';
  return { from: wk ? a * 6 : a, to: wk ? b * 6 : b, words: a === b ? `${a} ${u}${a === 1 ? '' : 's'}` : `${a} to ${b} ${u}s` };
}
export function readyWindow(days, start) {
  const L = leadTime(days), a = L ? L.from : 2, b = L ? (L.to > L.from ? L.to : L.from + 1) : a + 1;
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

/* ---------- T-shirts (#shirts) ---------- */
const sid = (name, i, p) => p + (i + 1) + '-' + String(name).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10);
const lines = text => String(text || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0]);
/** Shirt types (the blank tee): "name | price | short description", e.g. "Jersey Texture | 45 | 300 GSM, soft cotton-blend". */
export const parseShirtTypes = text => lines(text).map(([name, price, desc], i) => ({ id: sid(name, i, 't'), name: name.slice(0, 60), price: money(price), desc: String(desc || '').slice(0, 200) })).filter(x => x.price > 0);
export const shirtTypesText = l => (l || []).map(x => [x.name, x.price, x.desc || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
/** Shirt colours: "name | #hex". */
export const parseShirtColours = text => lines(text).map(([name, hex]) => ({ name: name.slice(0, 30), hex: /^#[0-9a-f]{3,8}$/i.test(hex || '') ? hex : '#ffffff' }));
export const shirtColoursText = l => (l || []).map(x => `${x.name} | ${x.hex}`).join('\n');
/** Ready-made designs: "name | category | extra price | picture link | short description" (price = shirt type + extra). */
export const parseShirts = text => lines(text).map(([name, cat, extra, pic, desc], i) => ({ id: sid(name, i, 'd'), name: name.slice(0, 80), cat: String(cat || '').slice(0, 40), extra: money(extra), pic: String(pic || '').slice(0, 500), desc: String(desc || '').slice(0, 600) }));
export const shirtsText = l => (l || []).map(x => [x.name, x.cat || '', x.extra || 0, x.pic || '', x.desc || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
export const SHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];
/** The sizes on sale: "S, M, L, XL, 2XL, 3XL" (any order; only known sizes). */
export const parseSizes = text => { const want = String(text || 'S, M, L, XL, 2XL, 3XL').toUpperCase().split(/[\s,]+/).filter(Boolean); return SHIRT_SIZES.filter(s => want.includes(s)); };
/**
 * One shirt line in the basket: the shirt type's price, plus a ready-made design's extra, plus printing the back;
 * the sizes are { M: 2, L: 1 }. Returns { ok, unit, qty, total, msg }.
 */
export function shirtPrice(type, opt = {}) {
  if (!type || !(num(type.price) > 0)) return { ok: false, unit: 0, qty: 0, total: 0, msg: 'Please choose a shirt type.' };
  const sizes = opt.sizes || {}, qty = Object.values(sizes).reduce((n, v) => n + Math.max(0, Math.min(500, Math.round(num(v)))), 0);
  if (!qty) return { ok: false, unit: 0, qty: 0, total: 0, msg: 'Please choose at least one size.' };
  if (qty > 500) return { ok: false, unit: 0, qty, total: 0, msg: 'For more than 500 shirts, please WhatsApp us.' };
  const unit = money(num(type.price) + num(opt.extra) + (opt.back ? num(opt.backPrice) : 0));
  return { ok: true, unit, qty, total: money(unit * qty), msg: '' };
}

/** The starter T-shirt range, used until the studio saves its own in Settings → T-shirts. */
export const SHIRT_DEFAULTS = {
  types: [
    { id: 't1-jersey', name: 'Jersey Texture', price: 45, desc: '300 GSM: soft, lightweight cotton-blend jersey for everyday prints' },
    { id: 't2-ultra', name: 'Ultra Cotton', price: 50, desc: '650 GSM: denser, heavier cotton that holds its shape wash after wash' },
  ],
  colours: [{ name: 'White', hex: '#ffffff' }, { name: 'Black', hex: '#151515' }, { name: 'Green', hex: '#2f6b3e' }, { name: 'Orange', hex: '#e8742c' }, { name: 'Grey', hex: '#9a9a9a' }],
  back: 6,
  days: '3-5',
  designs: [
    { id: 'd1-gye-nyam', name: 'Gye Nyame Print', cat: 'Culture', extra: 0, pic: './shirts/gye-nyame.jpg', desc: 'A bold golden Adinkra symbol on black. A design rooted in Ghanaian heritage.' },
    { id: 'd2-chosen', name: 'Chosen', cat: 'Christian Inspired', extra: 0, pic: './shirts/chosen.jpg', desc: 'Christian inspired tee: Chosen One.' },
    { id: 'd3-independ', name: 'Independence Arch Tee', cat: 'Culture', extra: 0, pic: './shirts/independence-arch.jpg', desc: 'A grey tee with an architectural print, a simple tribute to an Accra landmark.' },
    { id: 'd4-saved-by', name: 'Saved by Grace', cat: 'Christian Inspired', extra: 0, pic: './shirts/saved-by-grace.jpg', desc: 'Christian inspired tee: Saved by Grace.' },
    { id: 'd5-size-doe', name: 'Size Does Not Matter', cat: 'Photographer', extra: 0, pic: './shirts/size-does-not-matter.jpg', desc: 'For creatives: people only see results. Let your shirt say it loud.' },
    { id: 'd6-rich-ris', name: 'Rich : Risk', cat: 'Entrepreneur', extra: 0, pic: './shirts/rich-risk.jpg', desc: 'There is no Rich without Risk.' },
    { id: 'd7-sold-out', name: 'Sold Out For Christ', cat: 'Christian Inspired', extra: 0, pic: './shirts/sold-out-for-christ.jpg', desc: 'Bold in faith and unashamed, with striking gold lettering.' },
    { id: 'd8-hope', name: 'Hope', cat: 'Christian Inspired', extra: 0, pic: './shirts/hope.jpg', desc: 'A simple design with a powerful message: minimalist line art in a soft cream finish.' },
    { id: 'd9-godfiden', name: 'God·fidence – Knowing I Can’t But He Can', cat: 'Christian Inspired', extra: 0, pic: './shirts/godfidence.jpg', desc: 'Confidence rooted in faith, not self.' },
    { id: 'd10-no-excus', name: 'No Excuses – Now or Never', cat: 'Entrepreneur', extra: 0, pic: './shirts/no-excuses.jpg', desc: 'Stop waiting, start doing. A bold design for people who take action.' },
    { id: 'd11-bolga-pr', name: 'Bolga Proud', cat: 'Culture', extra: 0, pic: './shirts/bolga-proud.jpg', desc: 'Bold BOLGA lettering with a kente-colour stripe. Wear the Upper East with pride.' },
    { id: 'd12-made-in-', name: 'Made in the North', cat: 'Culture', extra: 0, pic: './shirts/made-in-the-north.jpg', desc: 'A gold north arrow over MADE IN THE NORTH, on forest green.' },
    { id: 'd13-sankofa', name: 'Sankofa', cat: 'Culture', extra: 0, pic: './shirts/sankofa.jpg', desc: 'The heart-shaped Sankofa symbol in gold: go back and get it. Learn from where you come from.' },
    { id: 'd14-faith-ov', name: 'Faith Over Fear', cat: 'Christian Inspired', extra: 0, pic: './shirts/faith-over-fear.jpg', desc: 'Clean black serif lettering with a small cross. A quiet, strong reminder.' },
    { id: 'd15-walk-by-', name: 'Walk by Faith', cat: 'Christian Inspired', extra: 0, pic: './shirts/walk-by-faith.jpg', desc: 'Hand-lettered Walk by Faith, not by sight (2 Corinthians 5:7), on maroon.' },
    { id: 'd16-built-di', name: 'Built Different', cat: 'Entrepreneur', extra: 0, pic: './shirts/built-different.jpg', desc: 'Heavy stacked BUILT DIFFERENT lettering. No shortcuts, no excuses.' },
    { id: 'd17-hustle-a', name: 'Hustle & Grace', cat: 'Entrepreneur', extra: 0, pic: './shirts/hustle-and-grace.jpg', desc: 'Work hard, stay humble. Cream and gold lettering on black.' },
    { id: 'd18-light-ch', name: 'Light Chaser', cat: 'Photographer', extra: 0, pic: './shirts/light-chaser.jpg', desc: 'A gold line-drawn camera and LIGHT CHASER, for photographers who live for good light.' },
    { id: 'd19-josei-cr', name: 'jOsei Media Crew', cat: 'Photographer', extra: 0, pic: './shirts/josei-crew.jpg', desc: 'Our own crew tee: a small jOsei Media Hub chest logo.' },
  ],
};

/** Loyalty points: 1 point per GH₵ ptsPer paid (default 10), refPts (default 200) for each friend whose booking is paid, minus points used. 100 points are worth GH₵ ptsValue (default 10). */
export function loyalty(c, { payments = [], bookings = [], S = {} } = {}) {
  const per = num(S.ptsPer) || 10, refPts = num(S.refPts ?? 200), val = num(S.ptsValue ?? 10);
  const mine = new Set(bookings.filter(b => b.client === c.id).map(b => b.id));
  const paidOf = ids => sum(payments.filter(p => ids.has(p.booking) && !p.refund), p => num(p.amount));
  const earned = Math.max(0, Math.floor(paidOf(mine) / per));
  const friends = new Set(bookings.filter(b => b.refBy === c.id && b.client !== c.id && paidOf(new Set([b.id])) > 0).map(b => b.client));
  const ref = friends.size * refPts, used = num(c.ptsUsed), total = Math.max(0, earned + ref - used);
  return { earned, ref, friends: friends.size, used, total, worth: Math.floor(total / 100) * val, per, refPts, val };
}

/* ---------- the public website: one tab per kind of job (#work/<tab>) ---------- */
// cats: booking-page categories (catalog.js) whose live packages show on the tab; cards: rate cards (ratecards.js)
// with the full price lists; words: how albums, reviews and bookings are sorted onto a tab when the studio hasn't
// picked one (the first tab in SITE_MATCH whose words fit wins).
export const SITE_TABS = [
  { id: 'weddings', name: 'Weddings', one: 'wedding', emoji: '💍', cats: ['wedding', 'wedcombo', 'engagement', 'thanks', 'nikah', 'short'], cards: ['wed', 'nikah', 'court'], words: 'wedding|nikah|walima|engagement|bride|groom|marriage' },
  { id: 'funerals', name: 'Funerals', one: 'funeral', emoji: '🕊️', cats: ['funeral'], cards: ['funeral'], words: 'funeral|memorial|burial|wake-?keeping|obituar|one[- ]week' },
  { id: 'studio', name: 'Studio & kids', one: 'studio', emoji: '📸', cats: ['kids', 'adult', 'portrait', 'maternity'], cards: ['studio'], words: 'kid|child|portrait|studio|photo ?shoot|maternity|birthday|headshot|graduat' },
  { id: 'family', name: 'Family & naming', one: 'family', emoji: '👨‍👩‍👧', cats: ['family', 'baptism'], cards: ['family', 'bless'], words: 'family|naming|christen|baptis|suuna|outdooring|dedication|newborn' },
  { id: 'corporate', name: 'Corporate & events', one: 'corporate and event', emoji: '🏢', cats: ['event', 'party', 'drone'], cards: ['event', 'party', 'short', 'drone'], words: 'corporate|conference|workshop|seminar|event|commercial|brand|product|launch|part(y|ies)|celebrat|church|business' },
  { id: 'documentary', name: 'Documentary & film', one: 'documentary', emoji: '🎬', cats: [], cards: ['drone'], words: 'documentar|ngo|videograph|film|reel' },
];
const SITE_MATCH = ['weddings', 'funerals', 'family', 'studio', 'documentary', 'corporate'];
export const siteTabOf = id => SITE_TABS.find(t => t.id === id);
/** The tab a piece of work belongs on: the studio's own pick first ('none' keeps it off every tab),
    then the booking category it was booked under, then the words in its title. '' = no tab. */
export function siteTab(text = '', { pick = '', cat = '' } = {}) {
  if (pick === 'none' || siteTabOf(pick)) return pick;
  const byCat = cat && SITE_TABS.find(t => t.cats.includes(cat));
  if (byCat) return byCat.id;
  const s = String(text || '');
  for (const id of SITE_MATCH) if (new RegExp(siteTabOf(id).words, 'i').test(s)) return id;
  return '';
}

/** Client accounts on the website: the client record a verified phone number or e-mail belongs to.
    One that already has a client page wins, then the one with the most bookings, then the oldest. Rows are { id, data }. */
export function acctPick(clients, { phone = '', email = '' } = {}, bookings = []) {
  const k = phoneKey(phone), e = String(email || '').trim().toLowerCase();
  const hit = clients.filter(c => (k && (phoneKey(c.data.phone) === k || phoneKey(c.data.wa) === k)) || (e && String(c.data.email || '').trim().toLowerCase() === e));
  if (!hit.length) return null;
  const n = new Map(hit.map(c => [c.id, bookings.filter(b => b.data.client === c.id).length]));
  return hit.sort((x, y) => (+!!y.data.ptok - +!!x.data.ptok) || n.get(y.id) - n.get(x.id) || String(x.data.added || '').localeCompare(String(y.data.added || '')))[0];
}

/* ---------- gallery activity (shared with the server) ---------- */
/** What clients do in a gallery: [type, label, alert by default]. */
export const GAL_ACTS = [
  ['open', 'Opened the gallery', false], ['login', 'Signed in', true], ['view', 'Looked at photos', false], ['fav', 'Favourited photos', false],
  ['selstart', 'Started choosing photos', true], ['selsent', 'Finished the selection', true], ['selchange', 'Changed the selection', true],
  ['dl', 'Downloaded photos', true], ['share', 'Shared the gallery', false], ['edits', 'Asked for edits', true], ['print', 'Ordered prints, frames or a book', true],
  ['review', 'Left a review', true], ['feedback', 'Sent a message', true],
];
export const galActLabel = t => (GAL_ACTS.find(a => a[0] === t) || [t, t])[1];
/** Does this kind of activity alert the office right away? prefs = settings.system.galAlerts. Finished selections always do. */
export function galAlertNow(type, prefs = {}) {
  if (type === 'selsent') return true;
  if ((prefs.mode || 'instant') !== 'instant') return false;
  const on = (prefs.types || {})[type];
  return on === undefined ? !!(GAL_ACTS.find(a => a[0] === type) || [])[2] : !!on;
}
/**
 * Add one activity to a gallery's stats (st.act, newest last, at most 500). The same person doing the same light
 * thing again within 30 minutes (looking, favouriting) adds to the last line instead of a new one.
 * Returns true when it is a new line (worth an alert).
 */
export function galAct(st, ev, now = new Date().toISOString()) {
  st.act = Array.isArray(st.act) ? st.act : [];
  if (['view', 'fav', 'selchange', 'open'].includes(ev.t) && ev.vid) {
    const last = [...st.act].reverse().find(a => a.vid === ev.vid && a.t === ev.t);
    if (last && Date.parse(now) - Date.parse(last.at) < 30 * 60000) { last.at = now; if (ev.n !== undefined) last.n = ev.t === 'view' ? (+last.n || 0) + (+ev.n || 0) : ev.n; return false; }
  }
  st.act.push({ ...ev, at: now });
  if (st.act.length > 500) st.act.splice(0, st.act.length - 500);
  return true;
}
/** A selection revision: what was added and taken out since the last one sent. */
export function selRevision(prevRevs = [], ids = [], at = new Date().toISOString()) {
  const before = new Set(prevRevs.reduce((s, r) => { (r.add || []).forEach(x => s.add(x)); (r.rem || []).forEach(x => s.delete(x)); return s; }, new Set()));
  const now = new Set(ids);
  return { at, n: ids.length, add: ids.filter(x => !before.has(x)), rem: [...before].filter(x => !now.has(x)) };
}
/** The note for the editor: who chose what, when, with their comments and file names. */
export function selBrief({ who = 'The client', gallery = '', event = '', n = 0, at = '', notes = {}, names = [], rev = 1, link = '', extra = 0 }) {
  const when = at ? new Date(at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Accra' }) : '';
  const com = Object.entries(notes || {}).filter(([, v]) => v).map(([k, v]) => `- ${names.find(x => x.id === k)?.n || k}: ${v}`);
  return [`${who} ${rev > 1 ? `changed their selection (revision ${rev})` : 'finished their selection'}: ${n} photo${n === 1 ? '' : 's'}${extra ? ` (${extra} extra)` : ''}.`,
    `Gallery: ${gallery}${event ? `\nEvent: ${event}` : ''}${when ? `\nSent: ${when}` : ''}`,
    com.length ? `Client comments:\n${com.join('\n')}` : '',
    names.length ? `Files:\n${names.map(x => x.n).join('\n')}` : '',
    link ? `Open the selection: ${link}` : ''].filter(Boolean).join('\n\n');
}
/**
 * Hourly or daily summary of gallery activity since `since` (ISO), for the kinds that alert (finished selections
 * are left out: they always alert straight away). galleries: [{ title, act }]. Returns lines, most active gallery first.
 */
export function galDigest(galleries, since, prefs = {}) {
  const on = t => t !== 'selsent' && galAlertNow(t, { ...prefs, mode: 'instant' });
  return galleries.map(g => {
    const l = (g.act || []).filter(a => a.at > since && on(a.t));
    if (!l.length) return null;
    const by = {};
    for (const a of l) { const k = a.t; (by[k] = by[k] || new Set()).add(a.name || 'A visitor'); }
    return { n: l.length, line: `${g.title}: ${Object.entries(by).map(([t, w]) => `${galActLabel(t).toLowerCase()} (${[...w].slice(0, 3).join(', ')}${w.size > 3 ? ` +${w.size - 3}` : ''})`).join('; ')}` };
  }).filter(Boolean).sort((a, b) => b.n - a.n).map(x => x.line);
}

/* ---------- leads pipeline (shared with the server) ---------- */
export const LEAD_STAGES = ['New Lead', 'Contact Pending', 'Contacted', 'Interested', 'Quotation Sent', 'Awaiting Response', 'Follow-Up Required', 'Booking Confirmed', 'Deposit Paid', 'Job Completed', 'Lost Lead'];
export const LEAD_OPEN = LEAD_STAGES.slice(0, 7);
/** Follow-up reminders: hours after the lead came in (or the quote went out). */
export const LEAD_FU = [[24, '24 hours'], [72, '3 days'], [168, '7 days'], [336, '14 days']];
/**
 * The stage to show for a client. Bookings move it forward on their own (confirmed, deposit paid, job delivered);
 * otherwise it is the stage the team set. Only bookings made since the client last became a lead count.
 * bks: their bookings; paid(b) → amount paid; jobDone(b) → true when its job is delivered.
 */
export function leadStage(c = {}, bks = [], { paid = () => 0, jobDone = () => false } = {}) {
  const from = String(c.leadAt || '').slice(0, 10);
  const mine = bks.filter(b => !from || String(b.edate || b.sdate || '9999') >= from);
  const live = mine.filter(b => LIVE.includes(b.status));
  if (live.some(jobDone)) return 'Job Completed';
  if (live.some(b => +paid(b) > 0)) return 'Deposit Paid';
  if (live.length) return 'Booking Confirmed';
  if (c.stage) return c.stage;
  if (mine.some(b => EARLY.includes(b.status) && b.qsent)) return 'Quotation Sent';
  if (mine.some(b => EARLY.includes(b.status))) return 'New Lead';
  return '';
}
/**
 * Which follow-up reminder is due today (hours, or 0). Counts from when they became a lead, were sent a quote or
 * were moved back into follow-up; stops when they replied, booked, declined (Lost Lead) or asked us to stop.
 * The morning run is once a day, so a reminder is due up to 16 hours early.
 */
export function leadFuDue(c = {}, { now = Date.now(), hours = LEAD_FU.map(h => h[0]), quoteAt = '', booked = false } = {}) {
  if (booked || c.fuOff === 'Yes' || !LEAD_OPEN.includes(c.stage)) return { h: 0 };
  const start = [c.leadAt, c.fuFrom, quoteAt].filter(Boolean).sort().pop();
  if (!start || (c.fuStop && c.fuStop >= start)) return { h: 0 };
  const done = +((c.fuDone || {})[start] || 0), el = (now - Date.parse(start)) / 3600e3;
  const h = hours.filter(x => x > done && el >= x - 16).sort((a, b) => b - a)[0] || 0;
  return { h, start };
}

/* ---------- notifications: categories, each person's choices, and the morning / Monday summaries (shared with the server) ---------- */
export const NOTIF_CATS = [['tasks', 'Tasks and assignments'], ['events', 'Events and duty roster'], ['gear', 'Equipment and memory cards'], ['gallery', 'Client galleries and selections'], ['leads', 'Leads and enquiries'], ['summaries', 'Morning and Monday summaries']];
const CAT_OF = { task: 'tasks', unack: 'tasks', due: 'tasks', overdue: 'tasks', plan: 'events', weekend: 'events', gear: 'gear', card: 'gear', gearback: 'gear', gal: 'gallery', gsel: 'gallery', galsum: 'gallery', lead: 'leads', daily: 'summaries', weekly: 'summaries' };
export const notifCat = type => CAT_OF[type] || 'tasks';
/** Channels on unless the person switched them off; email is on by default only for summaries and finished selections. */
export function notifWants(prefs = {}, channel, cat) {
  const v = ((prefs || {})[channel] || {})[cat];
  if (v !== undefined) return !!v;
  return channel === 'push' ? true : channel === 'email' ? ['summaries', 'gallery'].includes(cat) : false;
}
/** Inside the person's quiet hours ('22:00' to '06:00')? High-priority notices still come through. */
export function inQuiet(prefs = {}, hhmm = '') {
  const [a, b] = (prefs && prefs.quiet) || [];
  if (!a || !b || a === b) return false;
  return a < b ? hhmm >= a && hhmm < b : hhmm >= a || hhmm < b;
}
const DONE_T = ['Completed', 'Cancelled', 'Delivered'];
const crewNames = p => [p.lead, p.asst, p.videog, p.drone, ...(Array.isArray(p.live) ? p.live : [p.live])].filter(Boolean);
const tPeople = t => [...new Set([t.who, ...(Array.isArray(t.team) ? t.team : [])].filter(Boolean))];
const hm5 = x => String(x || '').slice(0, 5);
const dl = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
/**
 * One person's work for a range of days: tasks due (and overdue), events they are on, gear they have to bring back.
 * data: { tasks, bookings, jobs, checkouts, clientName(id) }. Returns { n, lines }.
 */
export function workFor(name, from, to, data) {
  const { tasks = [], bookings = [], jobs = [], checkouts = [], clientName = () => '' } = data;
  const lines = [];
  const mine = tasks.filter(t => tPeople(t).includes(name) && !DONE_T.includes(t.status));
  const over = mine.filter(t => /^\d{4}-\d\d-\d\d$/.test(t.due || '') && t.due < from);
  const due = mine.filter(t => t.due >= from && t.due <= to).sort((a, b) => (a.due + (a.dtime || '')).localeCompare(b.due + (b.dtime || '')));
  const jobOf = new Map(jobs.map(j => [j.booking, j]));
  const evs = bookings.filter(b => b.sdate >= from && b.sdate <= to && !['Cancelled', 'Lost'].includes(b.status)).filter(b => {
    const j = jobOf.get(b.id) || {};
    return crewNames(b.plan || {}).includes(name) || b.staff === name || [j.photog, j.videog].includes(name);
  }).sort((a, b) => (a.sdate + (a.plan?.report || a.stime || '')).localeCompare(b.sdate + (b.plan?.report || b.stime || '')));
  const gear = checkouts.filter(c => c.who === name && c.returned !== 'Yes' && c.lost !== 'Yes' && c.due && c.due <= to);
  for (const b of evs) { const p = b.plan || {}; lines.push(`📅 ${from === to ? '' : dl(b.sdate) + ' '}${[clientName(b.client), b.etype || b.service].filter(Boolean).join(' · ')}${p.report ? ', report ' + hm5(p.report) : b.stime ? ', starts ' + hm5(b.stime) : ''}${b.loc ? ', ' + b.loc : ''}`); }
  for (const t of over) lines.push(`⚠️ Overdue since ${dl(t.due)}: ${t.title || t.task || 'Task'}`);
  for (const t of due) lines.push(`✅ ${from === to ? 'Due today' : 'Due ' + dl(t.due)}${t.dtime ? ' ' + hm5(t.dtime) : ''}: ${t.title || t.task || 'Task'}`);
  for (const c of gear) lines.push(`🎒 Bring back ${c.code || 'gear'}${c.due < from ? ' (overdue since ' + dl(c.due) + ')' : c.due === from ? ' today' : ' by ' + dl(c.due)}`);
  return { n: evs.length + over.length + due.length + gear.length, lines };
}

/* ---------- roles and permissions (the database checks the same map: supabase/migrations/*_roles_audit.sql) ---------- */
/** Areas of the app; each person has none / view / edit for each. */
export const PERM_AREAS = [
  ['clients', 'Clients, leads, follow-ups, contracts'], ['bookings', 'Bookings, appointments, venues'], ['jobs', 'Jobs and deliveries'],
  ['money', 'Money: payments, invoices, expenses, reports'], ['rates', 'Rates and packages'], ['gear', 'Equipment and gear check-out'],
  ['cards', 'Memory cards'], ['gallery', 'Galleries, print orders, portfolio'], ['marketing', 'Social media, campaigns, brand'],
  ['web', 'Website visitors'], ['audit', 'Audit log'],
];
/** Which area each kind of record belongs to (kinds not listed follow the access level, e.g. tasks and notifications). */
export const KIND_AREA = {
  client: 'clients', waconv: 'clients', fuq: 'clients', followup: 'clients', date: 'clients', review: 'clients', quest: 'clients', contract: 'clients', lform: 'clients',
  booking: 'bookings', appt: 'bookings', venue: 'bookings', job: 'jobs',
  payment: 'money', expense: 'money', refund: 'money', paylink: 'money', gift: 'money', coupon: 'money',
  rate: 'rates', mini: 'rates', equipment: 'gear', maint: 'gear', checkout: 'gear', move: 'gear', card: 'cards',
  gallery: 'gallery', order: 'gallery', vr: 'gallery', drop: 'gallery', album: 'gallery', pf: 'gallery', visitor: 'gallery',
  spost: 'marketing', kit: 'marketing', campaign: 'marketing',
};
const P = s => Object.fromEntries(PERM_AREAS.map(([k], i) => [k, { e: 'edit', v: 'view', n: 'none' }[s[i]]]));
//                         clients bookings jobs money rates gear cards gallery marketing web audit
export const STAFF_ROLES = [
  ['Super Administrator', 'admin', P('eeeeeeeeeev'), 'Everything, including the team, permissions and the audit log. Only a Super Administrator can change another one.'],
  ['Administrator', 'admin', P('eeeeeeeeeev'), 'Everything, including the team, permissions and settings.'],
  ['Studio Manager', 'secretary', P('eeeeveeeeev'), 'Runs the studio day to day: clients, bookings, money, gear, galleries. Sees the audit log.'],
  ['Secretary', 'secretary', P('eeeevvveevn'), 'Clients, bookings, money and galleries; sees gear and memory cards.'],
  ['Accountant', 'secretary', P('vvvevvnvnvv'), 'Money, invoices and reports; can look at clients and bookings.'],
  ['Photographer', 'staff', P('vvennevennn'), 'Their events and jobs, gear check-out, memory cards and galleries.'],
  ['Videographer', 'staff', P('vvennevennn'), 'Their events and jobs, gear check-out, memory cards and galleries.'],
  ['Drone Pilot', 'staff', P('vvvnneevnnn'), 'Their events, gear check-out and memory cards.'],
  ['Photo Editor', 'staff', P('vvennvevnnn'), 'Jobs and deliveries, memory cards, galleries and selections.'],
  ['Video Editor', 'staff', P('vvennvevnnn'), 'Jobs and deliveries, memory cards, galleries and film reviews.'],
  ['Graphic Designer', 'staff', P('vvennvvvenn'), 'Jobs, social media and brand; sees galleries.'],
  ['Equipment Manager', 'staff', P('nvvnneevnnn'), 'All equipment, check-outs, repairs and memory cards.'],
  ['Freelancer', 'staff', P('vvvnnvennnn'), 'Only the events and tasks they are given, gear they take and cards they use.'],
];
/** One role, or several joined with ", " (e.g. "Photographer, Drone Pilot"): each area gets the most any of them allows,
 *  and the access level is the highest of them. Returns [name, access, perms, description] or null. */
const LV_RANK = { none: 0, view: 1, edit: 2 }, BASE_RANK = { staff: 0, secretary: 1, admin: 2 };
export const roleNames = s => String(s || '').split(/\s*,\s*/).filter(n => STAFF_ROLES.some(r => r[0] === n));
export function roleOf(name) {
  const rs = roleNames(name).map(n => STAFF_ROLES.find(r => r[0] === n));
  if (!rs.length) return null;
  if (rs.length === 1) return rs[0];
  const base = rs.reduce((a, r) => BASE_RANK[r[1]] > BASE_RANK[a] ? r[1] : a, 'staff');
  const perms = Object.fromEntries(PERM_AREAS.map(([k]) => [k, rs.reduce((a, r) => LV_RANK[r[2][k]] > LV_RANK[a] ? r[2][k] : a, 'none')]));
  return [rs.map(r => r[0]).join(', '), base, perms, 'Together: ' + rs.map(r => r[0]).join(', ') + '. Each area gets the most any of these roles allows.'];
}
/** The person's level for an area: 'edit' | 'view' | 'none'; null when they have no system role yet (old access levels apply). */
export function permLevel(person, area) {
  if (!person) return 'none';
  if (person.access === 'admin') return 'edit';
  const p = person.perms || {};
  return p[area] || null;
}

/* ---------- WhatsApp Business (shared with the server) ---------- */
/** WhatsApp lets a business write freely only within 24 hours of the client's last message; after that, an approved template. */
export const waWindow = (conv, now = Date.now()) => { const t = Date.parse((conv && conv.lastIn) || ''); return t ? Math.max(0, t + 864e5 - now) : 0; };
export const waNumOf = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 10 && d[0] === '0') d = '233' + d.slice(1); if (d.length === 9) d = '233' + d; return d.length >= 11 && d.length <= 15 ? d : ''; };
export const waConvId = p => { const n = waNumOf(p); return n ? 'wc-' + n : ''; };
export const WA_STOP = /^\s*(stop|unsubscribe|opt ?out|stop all|cancel messages)\s*[.!]*\s*$/i;
export const WA_START = /^\s*(start|subscribe|opt ?in)\s*[.!]*\s*$/i;
/** The automatic messages that can go by WhatsApp (the same switches as Settings → Automatic reminders). */
export const WA_AUTO = [['pay', 'Payments due'], ['quote', 'Quotes not answered'], ['gallery', 'Galleries about to close'], ['sel', 'Photo choice reminder'], ['cart', 'Unpaid orders'], ['questA', 'Questionnaire not answered'], ['shoot', 'Shoot reminder'], ['thanks', 'Thank-you after the shoot'], ['review', 'Ask for a review'], ['greet', 'Birthday and special-day wishes'], ['bmonth', 'Birthday-month offer'], ['seq', 'Follow-up sequences (CRM)']];
/** Which switch a reminder's log key belongs to. */
export const waAutoOf = key => ({ gexp: 'gallery', gsel: 'sel', quest: 'questA' })[String(key).split(':')[0]] || String(key).split(':')[0];
/** What can fill a template's {{1}}, {{2}}…  */
export const WA_VARS = [['name', "Client's first name"], ['message', 'The reminder text'], ['link', 'The link in it'], ['business', 'Studio name']];
/** Values for a template, from the plain reminder text ("Hello Ama, …"). WhatsApp refuses new lines and long gaps in them. */
export function waParams(map = [], text = '', business = '') {
  const t = String(text || ''), m = /^\s*(?:hello|hi|dear)\s+([^,!\n]{1,40})[,!]\s*/i.exec(t);
  const vars = { name: m ? m[1].trim() : 'there', message: m ? t.slice(m[0].length) : t, link: (/(https?:\/\/\S+)/.exec(t) || [])[1] || '', business };
  return map.map(k => String(vars[k] ?? '').replace(/\s*\n+\s*/g, ' · ').replace(/\s{4,}/g, '   ').trim().slice(0, 1000) || '-');
}
/** How many {{n}} a template's body has. */
export const waTplCount = body => Math.max(0, ...[...String(body || '').matchAll(/\{\{(\d+)\}\}/g)].map(x => +x[1]));

/* ---------- CRM: customer categories, opportunity score and what clients said (shared with the server) ---------- */
export const CRM_CATS = [
  ['hot', '🔥', 'Hot Leads', 'Ready to book or actively negotiating'],
  ['warm', '🟠', 'Warm Leads', 'Showed interest or asked for prices recently'],
  ['cold', '🔵', 'Cold Leads', 'Enquired, but no contact for a while'],
  ['pending', '🟡', 'Pending Clients', 'Got a quotation but have not confirmed'],
  ['existing', '🟢', 'Existing Clients', 'Paid for a service before'],
  ['loyal', '🟣', 'Loyal Clients', 'Regular, repeat customers'],
  ['lost', '🔴', 'Lost Opportunities', 'Enquired but did not book'],
  ['dormant', '⚪', 'Dormant Clients', 'Past clients with no contact for several months'],
  ['vip', '⭐', 'VIP Clients', 'High-value, frequent customers'],
  ['owing', '💰', 'Outstanding Clients', 'Have an unpaid balance after their event'],
  ['dnc', '🚫', 'Do Not Contact', 'Declined messages or opted out'],
];
export const CRM_OTHER = ['', '📇', 'Other contacts', 'Imported contacts with no enquiry or booking yet'];
/** Settings → All Contacts (any can be changed there). */
export const CRM_DEF = { coldDays: 30, dormantDays: 180, vipSpend: 10000, vipJobs: 2, loyalJobs: 2, hotScore: 60 };

/** Things clients say, found in their own messages. Each one counts once, however often it is said. */
export const CHAT_SIGNALS = [
  ['price', 'Asked for prices or packages', /\b(how much|prices?|pricing|charges?|rate ?card|rates|cost|packages?)\b/],
  ['quote', 'Asked for a quotation', /\b(quot(e|ation)|proforma|estimate)\b/],
  ['avail', 'Asked if we are available', /\b(available|availability|are you free|free on|already booked)\b/],
  ['date', 'Gave an event date', /\b(\d{1,2}(st|nd|rd|th)?( of)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}(st|nd|rd|th)?|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|this (friday|saturday|sunday)|next (week|month|friday|saturday|sunday))\b/],
  ['pay', 'Asked how to pay', /\b(momo|mobile money|account (number|details)|payment details|how (do|can|should) i pay|pay (the|a|my) deposit|send (me )?(the|your) (momo|number|account))\b/],
  ['book', 'Said they want to book', /\b(want to book|wanna book|like to book|book (you|a|for)|reserve (the|a) date|secure (the|my) date)\b/],
  ['later', 'Promised to get back to us', /\b(get back to you|i will call|i'll call|call you next|let me (think|check|discuss|confirm)|will let you know|discuss (it )?with my|talk to my|ask my (husband|wife|partner|boss))\b/],
  ['dear', 'Said the price is too high', /\b(too (high|expensive|much)|expensive|reduce (it|the price)|discount|lower (the )?price|my budget|cheaper)\b/],
];
/** msgs: [{ at, t, from: 'them' | 'us' }] → { price: lastAt, …, replied: at } from the client's own words. */
export function chatSignals(msgs = []) {
  const sig = {}; let lastUs = '';
  for (const m of [...msgs].sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    if (m.from === 'us') { lastUs = m.at; continue; }
    const t = String(m.t || '').toLowerCase();
    for (const [k, , re] of CHAT_SIGNALS) if (re.test(t)) sig[k] = m.at;
    if (lastUs && Date.parse(m.at) - Date.parse(lastUs) > 12 * 3600e3) sig.replied = m.at; // answered a message we sent earlier
  }
  return sig;
}

/** Points for the opportunity score. Each one counts once. */
export const SCORE_RULES = [['price', 'Requested pricing', 10], ['quote', 'Requested or received a quotation', 20], ['date', 'Gave an event date', 15], ['avail', 'Asked about availability', 15], ['replied', 'Responded to a follow-up', 10], ['booked', 'Booked with us before', 15], ['pay', 'Asked for payment details', 15]];
export const SCORE_BANDS = [[80, 'Very high priority'], [60, 'High priority'], [40, 'Medium priority'], [20, 'Low priority'], [0, 'Long-term follow-up']];
const DECAY = [[14, 0], [30, 5], [60, 15], [90, 25], [180, 35], [Infinity, 50]];
export const scoreBand = s => SCORE_BANDS.find(([m]) => s >= m)[1];

/**
 * One contact's category, score and the reasons behind them.
 * x: { bks (their bookings), st (clientStats), owedNow (balance on events already held), conv (their WhatsApp chat), est (open quotes, GH₵) }
 */
export function crmOf(c = {}, { bks = [], st = {}, owedNow = 0, conv = null, today = '', S = {} } = {}) {
  const O = { ...CRM_DEF, ...S };
  const sig = { ...(c.sig || {}), ...((conv && conv.sig) || {}) };
  const day = v => String(v || '').slice(0, 10);
  const lastAt = [st.lastContact, c.lastHeard, c.lastIn, c.leadAt, conv && conv.lastAt, ...Object.values(sig)].map(day).filter(okDate).sort().pop() || '';
  const days = lastAt && today ? daysBetween(lastAt, today) : 9999;
  const jobs = +st.jobs || 0, early = bks.filter(b => EARLY.includes(b.status)), live = bks.filter(b => LIVE.includes(b.status));
  const quoted = ['Quotation Sent', 'Awaiting Response'].includes(c.stage) || early.some(b => b.qsent || b.status === 'Quote Sent');
  const lostLead = c.stage === 'Lost Lead' || (!live.length && !early.length && bks.some(b => ['Cancelled', 'Lost'].includes(b.status)));
  const asked = ['price', 'quote', 'avail', 'book', 'pay'].some(k => sig[k]);
  const open = !lostLead && (LEAD_OPEN.includes(c.stage) || early.length > 0 || (!c.stage && !jobs && !live.length && asked));
  const dnc = c.dnc === 'Yes' || c.updates === 'No' || !!(conv && conv.optout);

  const has = {
    price: !!(sig.price || (c.leadAt && c.interest)), quote: !!(quoted || sig.quote), date: !!(okDate(c.edate) || sig.date || early.some(b => okDate(b.sdate) && b.sdate >= today)),
    avail: !!sig.avail, replied: !!(c.fuStop || sig.replied), booked: jobs > 0 || live.length > 0, pay: !!sig.pay,
  };
  const parts = SCORE_RULES.filter(([k]) => has[k]).map(([, l, p]) => [l, p]);
  const off = DECAY.find(([d]) => days <= d)[1];
  if (off) parts.push([lastAt ? `No contact for ${days} days` : 'No contact on record', -off]);
  const score = Math.max(0, Math.min(100, parts.reduce((t, [, p]) => t + p, 0)));

  const auto = [];
  if (dnc) auto.push('dnc');
  if (owedNow > 0) auto.push('owing');
  if (+st.spent >= O.vipSpend && jobs >= O.vipJobs) auto.push('vip');
  if (open && score >= O.hotScore) auto.push('hot');
  else if (open && quoted) auto.push('pending');
  else if (open && days <= O.coldDays) auto.push('warm');
  else if (open) auto.push('cold');
  if (lostLead && !jobs) auto.push('lost');
  if (jobs && !open && days > O.dormantDays) auto.push('dormant');
  if (jobs >= O.loyalJobs) auto.push('loyal');
  else if (jobs) auto.push('existing');

  const why = [...Object.entries(sig).filter(([k]) => k !== 'replied').map(([k, at]) => (CHAT_SIGNALS.find(s => s[0] === k) || [])[1] && `${CHAT_SIGNALS.find(s => s[0] === k)[1]} (${day(at)})`).filter(Boolean)];
  if (quoted) why.push('Has a quotation waiting');
  if (owedNow > 0) why.push(`Owes GH₵ ${Math.round(owedNow).toLocaleString('en-GB')}`);
  return { cat: c.cat || auto[0] || '', auto: auto[0] || '', also: auto, manual: !!c.cat, score, band: scoreBand(score), parts, lastAt, days: lastAt ? days : null, open, quoted, dnc, why };
}
/** The label for a category key or a custom category name. */
export function crmCat(k, custom = []) {
  const own = k && custom.find(x => x.name === k);
  return CRM_CATS.find(x => x[0] === k) || (own ? [k, own.emoji || '🏷️', k, own.note || 'Your own category'] : k ? [k, '🏷️', k, 'Your own category'] : CRM_OTHER);
}

/** Possible duplicates: the same phone (last 9 digits), the same email, or the same name and no phone clash. */
export function crmDupes(clients = []) {
  const groups = new Map(), seen = new Set(), out = [];
  const add = (key, c) => { if (!key) return; const g = groups.get(key) || []; g.push(c); groups.set(key, g); };
  for (const c of clients) {
    new Set([phoneKey(c.phone), phoneKey(c.wa)].filter(Boolean)).forEach(k => add('p' + k, c));
    if (c.email) add('e' + String(c.email).trim().toLowerCase(), c);
    const n = String(c.name || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
    if (n.split(' ').length >= 2) add('n' + n, c);
  }
  for (const [key, g] of groups) {
    if (g.length < 2) continue;
    const ids = g.map(c => c.id).sort().join(',');
    if (seen.has(ids)) continue; seen.add(ids);
    if (key[0] === 'n') { const ph = new Set(g.map(c => phoneKey(c.phone)).filter(Boolean)); if (ph.size > 1) continue; } // same name, different numbers: two people
    out.push({ why: key[0] === 'p' ? 'Same phone number' : key[0] === 'e' ? 'Same email' : 'Same name', list: g });
  }
  return out;
}
/** Merge: the kept record keeps its own values and takes the other's where it has none. Notes, signals and consent history are joined. */
export function crmMerge(keep = {}, drop = {}) {
  const d = { ...keep };
  for (const [k, v] of Object.entries(drop)) {
    if (['id', 'code', 'notes', 'sig', 'consents', 'merged', 'chat', '_at', 'added'].includes(k)) continue;
    if ((d[k] === undefined || d[k] === '' || d[k] === null) && v !== '' && v != null) d[k] = v;
  }
  if (drop.notes && drop.notes !== keep.notes) d.notes = [keep.notes, `(From ${drop.code || 'merged record'}) ${drop.notes}`].filter(Boolean).join('\n');
  const sig = { ...(drop.sig || {}) }; for (const [k, v] of Object.entries(keep.sig || {})) if (!sig[k] || v > sig[k]) sig[k] = v;
  if (Object.keys(sig).length) d.sig = sig;
  const cons = [...(keep.consents || []), ...(drop.consents || [])].sort((a, b) => String(a.at).localeCompare(String(b.at)));
  if (cons.length) d.consents = cons;
  if (drop.chat && !keep.chat) d.chat = drop.chat;
  else if (drop.chat && keep.chat) d.chat = { ...keep.chat, msgs: [...keep.chat.msgs, ...drop.chat.msgs].sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-400), n: (+keep.chat.n || 0) + (+drop.chat.n || 0) };
  if (okDate(drop.added) && (!okDate(keep.added) || drop.added < keep.added)) d.added = drop.added;
  d.merged = [...(keep.merged || []), { code: drop.code || '', name: drop.name || '', at: new Date().toISOString() }];
  return d;
}

/* ---------- Follow-Up Centre: who to contact today, and the figures (shared with the server) ---------- */
/** Kinds of reasons, most urgent first: [key, label, what to do]. */
export const FU_KINDS = [
  ['fu', 'Follow-up due', 'Do the follow-up'],
  ['wa', 'Unanswered WhatsApp', 'Reply on WhatsApp'],
  ['new', 'New enquiry', 'Thank them and answer their question'],
  ['hot', 'Hot lead', 'Call or message to secure the booking'],
  ['quote', 'Quotation waiting', 'Ask if they got the quote or want changes'],
  ['warm', 'Warm lead', 'Check if they need help choosing a package'],
  ['owing', 'Balance unpaid', 'Send a friendly payment reminder'],
  ['occasion', 'Special day coming', 'Send a wish or a matching shoot offer'],
  ['dormant', 'Past client gone quiet', 'Check in personally'],
];
const OCC = [['bday', 'Birthday'], ['wed', 'Wedding anniversary'], ['coann', 'Company anniversary'], ['chbday', "Child's birthday"]];
/** Next yearly occasions within `days`: [{ k, label, date }] (date = this year's or next year's). */
export function occasionsOf(c = {}, today = '', days = 30) {
  const out = [];
  for (const [k, label] of OCC) {
    const v = c[k]; if (!okDate(v)) continue;
    const on = y => { const d = y + v.slice(4); return new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d ? d : y + '-02-28'; }; // 29 Feb → 28 Feb in a normal year
    let d = on(today.slice(0, 4)); if (d < today) d = on(String(+today.slice(0, 4) + 1));
    const n = daysBetween(today, d); if (n <= days) out.push({ k, label: k === 'chbday' && c.child ? `${c.child}'s birthday` : label, date: d, in: n });
  }
  return out;
}
/**
 * Today's list: one line per person, the most urgent reason first.
 * list: [{ c, x, owedNow }] (x from crmOf); followups: open follow-up records; convs: WhatsApp chats.
 */
export function fuToday(list = [], { followups = [], convs = [], today = '', dormantPerDay = 5 } = {}) {
  const byClient = new Map(), add = (c, x, kind, why, extra = {}) => {
    const cur = byClient.get(c.id), k = FU_KINDS.findIndex(f => f[0] === kind);
    const it = { id: c.id, c, x, kind, label: FU_KINDS[k][1], why, action: FU_KINDS[k][2], prio: k, more: [], ...extra };
    if (!cur) byClient.set(c.id, it); else if (k < cur.prio) { it.more = [cur.why, ...cur.more]; byClient.set(c.id, it); } else cur.more.push(why);
  };
  const conv = new Map(); for (const w of convs) if (w.client) conv.set(w.client, w);
  const open = followups.filter(f => !['Done', 'Cancelled', 'No Response'].includes(f.status) && okDate(f.due) && f.due <= today);
  const fuBy = new Map(); for (const f of open) { const a = fuBy.get(f.client) || []; a.push(f); fuBy.set(f.client, a); }
  const ago = n => (n == null ? '' : n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`);
  const dorm = [];
  for (const r of list) {
    const { c, x } = r;
    if (x.dnc) continue;
    for (const f of fuBy.get(c.id) || []) add(c, x, 'fu', `${f.reason || 'Follow-up'}${f.due < today ? ` (was due ${f.due})` : ''}`, { fu: f, who: f.who || '', overdue: f.due < today });
    if (okDate(c.snooze) && c.snooze > today) continue;
    if (c.lastc === today) continue; // already contacted today
    const w = conv.get(c.id);
    if (w && w.lastDir === 'in' && !w.optout) add(c, x, 'wa', `Wrote on WhatsApp ${ago(daysBetween(String(w.lastIn || w.lastAt).slice(0, 10), today))}: “${String(w.last || '').slice(0, 80)}”`);
    const leadDays = c.leadAt ? daysBetween(String(c.leadAt).slice(0, 10), today) : null;
    if (x.open && leadDays != null && leadDays <= 1 && (!c.stage || c.stage === 'New Lead') && !c.fuStop) add(c, x, 'new', `New enquiry ${ago(leadDays)}${c.interest ? ': ' + c.interest : ''}`);
    if (x.cat === 'hot' && (x.days ?? 99) >= 2) add(c, x, 'hot', `Score ${x.score}: ${x.why[0] || 'ready to book'}; last contact ${ago(x.days)}`);
    if (x.open && x.quoted && (x.days ?? 99) >= 3) add(c, x, 'quote', `Quotation waiting, last contact ${ago(x.days)}`);
    if (x.cat === 'warm' && (x.days ?? 99) >= 3) add(c, x, 'warm', `${x.why[0] || 'Showed interest'}; last contact ${ago(x.days)}`);
    if (r.owedNow > 0 && (x.days ?? 99) >= 7) add(c, x, 'owing', `Owes GH₵ ${Math.round(r.owedNow).toLocaleString('en-GB')} after their event`);
    if (c.updates === 'Yes') for (const o of occasionsOf(c, today, 7)) add(c, x, 'occasion', `${o.label} ${o.in === 0 ? 'today' : o.in === 1 ? 'tomorrow' : 'in ' + o.in + ' days'} (${o.date})`);
    if (x.cat === 'dormant') dorm.push(r);
  }
  // a few dormant clients each day, the best customers first, so the list stays doable
  dorm.sort((a, b) => (+b.st?.spent || 0) - (+a.st?.spent || 0)).filter(r => !byClient.has(r.c.id)).slice(0, dormantPerDay)
    .forEach(r => add(r.c, r.x, 'dormant', `Past client, no contact for ${r.x.days} days`));
  return [...byClient.values()].sort((a, b) => a.prio - b.prio || b.x.score - a.x.score);
}
/**
 * The Follow-Up Centre figures. paid(b) → GH₵ paid on a booking; total(b) → its price.
 * Recovered revenue: payments on bookings that came after a follow-up (one done in the 60 days before the booking was made)
 * or that the team marked as converted. Estimates are kept apart from real money.
 */
export function fuStats(list = [], { followups = [], convs = [], bookings = [], payments = [], today = '', avgJob = 0 } = {}) {
  const has = k => list.filter(r => !r.x.dnc && r.x.cat === k);
  const openFu = followups.filter(f => !['Done', 'Cancelled', 'No Response'].includes(f.status));
  const month = today.slice(0, 7);
  const recent = (d, n) => d && daysBetween(String(d).slice(0, 10), today) <= n;
  const doneFu = new Map(); for (const f of followups) if (['Done'].includes(f.status) && f.client) { const a = doneFu.get(f.client) || []; a.push(String(f.doneAt || f.done || f.due || '').slice(0, 10)); doneFu.set(f.client, a); }
  const won = new Map(list.filter(r => r.c.won && r.c.won.booking).map(r => [r.c.won.booking, r.c.id]));
  const rec = bookings.filter(b => LIVE.includes(b.status) && (won.has(b.id) || (doneFu.get(b.client) || []).some(d => okDate(d) && okDate(b.edate) && d <= b.edate && daysBetween(d, b.edate) <= 60)));
  const recIds = new Set(rec.map(b => b.id)), recPays = payments.filter(p => recIds.has(p.booking) && +p.amount > 0);
  const leadsNoQuote = list.filter(r => r.x.open && !r.x.quoted && !r.x.dnc);
  const estQuotes = list.reduce((s, r) => s + (r.x.dnc ? 0 : +r.x.est || 0), 0), estLeads = Math.round(leadsNoQuote.reduce((s, r) => s + avgJob * r.x.score / 100, 0));
  const lastJobDays = r => (r.st && r.st.lastJob ? daysBetween(r.st.lastJob, today) : null);
  return {
    potential: list.filter(r => !r.x.dnc && (r.x.open || ['lost', 'dormant'].includes(r.x.cat))).length,
    newEnq: list.filter(r => r.c.leadAt && recent(r.c.leadAt, 7)).length,
    hot: has('hot').length, warm: has('warm').length, cold: has('cold').length, lost: has('lost').length, dormant: has('dormant').length,
    overdue: openFu.filter(f => okDate(f.due) && f.due < today).length,
    dueToday: openFu.filter(f => f.due === today).length,
    unanswered: convs.filter(w => w.lastDir === 'in' && !w.optout && !w.own).length,
    awaitingQuote: list.filter(r => r.x.open && !r.x.quoted && !r.x.dnc && ['', 'New Lead', 'Contact Pending', 'Contacted', 'Interested'].includes(r.c.stage || '')).length,
    quotesWaiting: list.filter(r => r.x.open && r.x.quoted && !r.x.dnc).length,
    occasions: list.filter(r => !r.x.dnc && occasionsOf(r.c, today, 30).length).length,
    repeat: list.filter(r => !r.x.dnc && !r.x.open && ['existing', 'loyal', 'vip', 'dormant'].includes(r.x.cat) && (lastJobDays(r) ?? 0) >= 90 && !bookings.some(b => b.client === r.c.id && okDate(b.sdate) && b.sdate >= today && !['Cancelled', 'Lost'].includes(b.status))).length,
    owing: list.filter(r => r.owedNow > 0).length, owed: Math.round(list.reduce((s, r) => s + (r.owedNow || 0), 0)),
    estQuotes: Math.round(estQuotes), estLeads, estimate: Math.round(estQuotes + estLeads),
    recovered: Math.round(recPays.reduce((s, p) => s + +p.amount, 0)), recoveredMonth: Math.round(recPays.filter(p => String(p.date || '').slice(0, 7) === month).reduce((s, p) => s + +p.amount, 0)), recoveredBookings: rec.length,
  };
}

/** The 8 am business opportunity report (spec section 7): the morning greeting with today's figures. Lines with 0 are left out. */
export function morningReport(list = [], { items = [], S = {}, bookings = [], name = 'George', withMoney = true } = {}) {
  const WED = /wedding|nikah|marriage|engagement/i;
  const wed = list.filter(r => !r.x.dnc && r.x.open && (WED.test(r.c.interest || '') || bookings.some(b => b.client === r.c.id && EARLY.includes(b.status) && WED.test(b.service || b.etype || '')))).length;
  const n = (v, one, many) => `${v} ${v === 1 ? one : many}`;
  const lines = [
    [items.length, n(items.length, 'person needs a follow-up today', 'people need a follow-up today')],
    [S.overdue, n(S.overdue, 'follow-up is overdue', 'follow-ups are overdue')],
    [S.unanswered, n(S.unanswered, 'WhatsApp chat is waiting for an answer', 'WhatsApp chats are waiting for an answer')],
    [S.awaitingQuote, n(S.awaitingQuote, 'client asked about prices and has no quotation yet', 'clients asked about prices and have no quotation yet')],
    [wed, n(wed, 'wedding enquiry is waiting for confirmation', 'wedding enquiries are waiting for confirmation')],
    [S.quotesWaiting, n(S.quotesWaiting, 'quotation is waiting for a reply', 'quotations are waiting for a reply')],
    [S.occasions, n(S.occasions, 'client has a birthday or anniversary in the next 30 days', 'clients have birthdays or anniversaries in the next 30 days')],
    [withMoney ? S.owing : 0, n(S.owing, 'client has a balance to pay', 'clients have balances to pay')],
    [S.dormant, n(S.dormant, 'dormant client could be won back', 'dormant clients could be won back')],
  ].filter(([v]) => v > 0).map(([, l]) => l);
  return { greeting: `Good morning, ${name || 'George'} 👋`, lines, figures: withMoney ? [['Estimated potential bookings', S.estimate || 0], ['Outstanding payments', S.owed || 0]].filter(([, v]) => v > 0) : [], weddings: wed };
}

/* ---------- CRM: campaigns (phase 5) and the revenue recovery report ---------- */
/** A name to greet someone from a phone contact ('' when it is no real name, such as "MTN 2" or "+233…"). "Mr Kofi Mensah" → "Mr Kofi". */
export function greetName(name) {
  const w = String(name || '').trim().split(/\s+/), t = /^(mr|mrs|miss|ms|dr|prof|rev|pastor|bishop|father|fr|sister|sis|brother|bro|madam|auntie|aunty|uncle|nana|alhaji|hajia|chief|boss)\.?$/i;
  const l = t.test(w[0] || '') ? w.slice(0, 2) : w.slice(0, 1);
  return l.length && l.every(x => /^[\p{L}][\p{L}\p{M}'’.-]*$/u.test(x)) && l.join('').length > 1 && !(l.length === 1 && t.test(l[0])) ? l.join(' ') : '';
}
/** Is this a Christmas or New Year wish? */
export const isWish = t => /(m[ae]rry|happy|blessed|joyous|joyful|enjoy)\W+(\w+\W+){0,3}?(christ?mas|x-?mas|new\W+year|holidays?|festive)|(christ?mas|x-?mas|new year)\W+(\w+\W+){0,2}?(wish|greeting|blessing)|season'?s? greetings|compliments of the season|afehyia\W+pa|bronya/i.test(String(t || ''));
/** A wish and nothing else: with a question, money, work, sad news or a complaint in it, a person has to answer. */
export const wishOnly = t => isWish(t) && !/\?|\b(price|cost|how much|momo|pay(ment|ing)?|money|debt|owe|owing|balance|invoice|refund|book(ing)?|available|design|flyer|edit|print|frames?|album|pictures?|photos?|videos?|help me|call me|urgent|died|death|dead|passed away|funeral|burial|hospital|sick|condolences?|stop|unsubscribe|remove me|who is this|who are you|wrong number|scam|spam)\b/i.test(String(t || ''));
/** Take {name} out of a message so it still reads well: "Hello {name}, …" → "Hello, …"; "{name}, merry…" → "Merry…". */
export const noName = t => String(t || '').replace(/^\s*\{name\}[\s,!:.-]*(\p{L})/u, (_, c) => c.toUpperCase()).replace(/,?[ \t]*\{name\}/g, '');
const callNameOf = p => String(p.nick || '').trim() || String(p.name || '').trim().split(/\s+/)[0] || 'there';
/** One person's campaign message: heading, message, flyer/photo/video/PDF link, button link, and how to stop. x.linkUrl is the button's resolved link. */
export function campMessage(x = {}, p = {}, biz = 'jOsei Media Hub') {
  const fill = t => (p.anon ? noName(t) : String(t || '')).replace(/\{name\}/g, callNameOf(p)).replace(/\{studio\}/g, biz);
  return [x.head && fill(x.head), fill(x.body), x.media && `${fill(x.mediaLabel || 'See it here')}: ${x.media}`, x.linkUrl && `${x.btn ? fill(x.btn) + ': ' : ''}${x.linkUrl}`, x.stop !== false && 'Reply STOP if you would rather not get these messages.']
    .filter(Boolean).join('\n\n');
}
/** Why a client may not get a campaign ('' = they may): consent, Do Not Contact, STOP, no number, or the monthly offer limit. */
export function campCheck(c = {}, { conv = null, offers30 = 0, max = 4, chan = 'wa' } = {}) {
  if (c.dnc === 'Yes' || c.updates === 'No') return 'Do not contact';
  if (c.updates !== 'Yes') return 'Did not agree to offers';
  if (c.active === 'Inactive') return 'Inactive';
  if (chan === 'wa' && conv && conv.optout) return 'Wrote STOP';
  if (chan === 'email' ? !/@/.test(c.email || '') : !(c.wa || c.phone)) return chan === 'email' ? 'No e-mail' : 'No phone number';
  if (max && offers30 >= max) return `Already had ${offers30} offers this month`;
  return '';
}
/** When each person got campaigns and offers: campaign sends (by hand) and sent Scheduled Messages. → Map client → [iso, …] */
export function offerDates({ campaigns = [], fuq = [] } = {}) {
  const m = new Map(), add = (id, at) => { if (!id || !at) return; const a = m.get(id) || []; a.push(String(at)); m.set(id, a); };
  for (const x of campaigns) for (const [id, at] of Object.entries(x.sentAt || {})) add(id, at);
  for (const q of fuq) if (q.promo && q.state === 'sent') add(q.client, q.at || q.made);
  return m;
}
const dd = v => String(v || '').slice(0, 10);
/** Every follow-up "touch" per client: done follow-ups, sent scheduled messages, campaign sends, and "converted". */
export function touches({ followups = [], fuq = [], campaigns = [], clients = [] } = {}) {
  const m = new Map(), add = (id, t) => { if (!id || !okDate(t.d)) return; const a = m.get(id) || []; a.push(t); m.set(id, a); };
  for (const f of followups) if (f.status === 'Done') add(f.client, { d: dd(f.doneAt || f.done || f.due), kind: 'fu', who: f.who || f.by || 'Office', what: f.reason || 'Follow-up' });
  for (const q of fuq) if (q.state === 'sent') add(q.client, { d: dd(q.at || q.made), kind: q.camp ? 'camp' : 'seq', what: q.camp ? q.label : (q.label || 'Scheduled message'), camp: q.camp || '' });
  for (const x of campaigns) for (const [id, at] of Object.entries(x.sentAt || {})) add(id, { d: dd(at), kind: 'camp', what: 'Campaign: ' + (x.name || 'Campaign'), camp: x.id });
  for (const c of clients) if (c.won && c.won.at) add(c.id, { d: dd(c.won.at), kind: 'won', who: c.won.by || '', what: 'Marked as converted', booking: c.won.booking || '' });
  for (const a of m.values()) a.sort((x, y) => x.d.localeCompare(y.d));
  return m;
}
/** The touch a booking came from: "converted" on that booking, or the latest touch up to 60 days before it was made. */
export function attribute(b, tl = []) {
  const won = tl.find(t => t.kind === 'won' && t.booking === b.id); if (won) return won;
  const made = dd(b.edate || b.sdate); if (!okDate(made)) return null;
  const before = tl.filter(t => t.d <= made && daysBetween(t.d, made) <= 60 && t.kind !== 'won');
  return before.length ? before[before.length - 1] : null;
}
/** A campaign's results: sent, replies, bookings within 60 days, money received on them, cost and return. */
export function campStats(x = {}, { fuq = [], clients = [], bookings = [], payments = [] } = {}) {
  const at = new Map(Object.entries(x.sentAt || {}));
  for (const q of fuq) if (q.camp === x.id && q.state === 'sent') at.set(q.client, q.at || q.made);
  const cl = new Map(clients.map(c => [c.id, c]));
  const replied = [...at].filter(([id, a]) => { const c = cl.get(id) || {}; return [c.lastIn, c.lastHeard].some(v => v && String(v) > String(a)); }).length;
  const bks = bookings.filter(b => LIVE.includes(b.status) && at.has(b.client) && okDate(dd(b.edate)) && dd(b.edate) >= dd(at.get(b.client)) && daysBetween(dd(at.get(b.client)), dd(b.edate)) <= 60);
  const ids = new Set(bks.map(b => b.id)), revenue = Math.round(payments.filter(p => ids.has(p.booking) && +p.amount > 0).reduce((t, p) => t + +p.amount, 0));
  const cost = Math.max(0, +x.cost || 0);
  return { sent: at.size, replied, booked: bks.length, revenue, cost, ret: revenue - cost };
}
/**
 * Revenue recovery and follow-up performance for a period (spec section 14). Money is real money only: payments received on
 * bookings that came from a follow-up, a scheduled message or a campaign (made within 60 days after it) or were marked converted.
 * list: crmList rows [{ c, x }]. Estimates are not mixed in: the Follow-Up Centre keeps them apart.
 */
export function recoveryReport({ from = '', to = '' } = {}, { list = [], bookings = [], payments = [], followups = [], fuq = [], campaigns = [], today = '' } = {}) {
  const inP = d => okDate(dd(d)) && dd(d) >= from && dd(d) <= to;
  const clients = list.map(r => r.c), cat = new Map(list.map(r => [r.c.id, r.x.cat])), cl = new Map(clients.map(c => [c.id, c]));
  const T = touches({ followups, fuq, campaigns, clients });
  const contacted = new Set([...T].filter(([, a]) => a.some(t => inP(t.d) && t.kind !== 'won')).map(([id]) => id));
  for (const c of clients) if (inP(c.lastc)) contacted.add(c.id);
  const firstIn = id => ((T.get(id) || []).find(t => inP(t.d)) || {}).d || dd((cl.get(id) || {}).lastc);
  const responses = [...contacted].filter(id => { const c = cl.get(id) || {}, f = firstIn(id); return f && [c.lastIn, c.lastHeard].some(v => v && dd(v) >= f); }).length;
  const sent = fuq.filter(q => q.state === 'sent' && inP(q.at || q.made)).length + campaigns.reduce((n, x) => n + Object.values(x.sentAt || {}).filter(inP).length, 0);
  const secured = bookings.filter(b => LIVE.includes(b.status) && inP(b.edate || b.sdate)).map(b => ({ b, t: attribute(b, T.get(b.client) || []) })).filter(x => x.t);
  const paid = id => Math.round(payments.filter(p => p.booking === id && +p.amount > 0).reduce((t, p) => t + +p.amount, 0));
  const recIds = new Set(bookings.filter(b => LIVE.includes(b.status) && attribute(b, T.get(b.client) || [])).map(b => b.id));
  const revenue = Math.round(payments.filter(p => recIds.has(p.booking) && inP(p.date) && +p.amount > 0).reduce((t, p) => t + +p.amount, 0));
  const earlier = b => bookings.some(o => o.id !== b.id && o.client === b.client && LIVE.includes(o.status) && dd(o.sdate || o.edate) < dd(b.edate || b.sdate));
  const group = (key, rows) => { const m = new Map(); for (const r of rows) { const k = key(r); if (!k) continue; const g = m.get(k) || { name: k, bookings: 0, revenue: 0 }; g.bookings++; g.revenue += paid(r.b.id); m.set(k, g); } return [...m.values()].sort((a, b) => b.revenue - a.revenue || b.bookings - a.bookings); };
  // staff: follow-ups assigned in the period, done, missed, bookings and money that came from them
  const staff = new Map(), st = n => { if (!staff.has(n)) staff.set(n, { name: n, assigned: 0, done: 0, missed: 0, bookings: 0, revenue: 0 }); return staff.get(n); };
  for (const f of followups) { if (!f.who || !inP(f.due)) continue; const s = st(f.who); s.assigned++; if (f.status === 'Done') s.done++; else if (!['Cancelled', 'No Response'].includes(f.status) && okDate(f.due) && f.due < today) s.missed++; }
  for (const { b, t } of secured) if (t.kind === 'fu' || (t.kind === 'won' && t.who)) { const s = st(t.who); s.bookings++; s.revenue += paid(b.id); }
  // messages: each scheduled-message step and each campaign, with replies and bookings
  const msgs = new Map(), mg = k => { if (!msgs.has(k)) msgs.set(k, { name: k, sent: 0, replies: 0, bookings: 0, revenue: 0 }); return msgs.get(k); };
  for (const q of fuq) if (q.state === 'sent' && inP(q.at || q.made)) { const g = mg(q.label || 'Scheduled message'), c = cl.get(q.client) || {}; g.sent++; if ([c.lastIn, c.lastHeard].some(v => v && String(v) > String(q.at || q.made))) g.replies++; }
  for (const x of campaigns) for (const [id, at] of Object.entries(x.sentAt || {})) { if (!inP(at)) continue; const g = mg('Campaign: ' + (x.name || 'Campaign')), c = cl.get(id) || {}; g.sent++; if ([c.lastIn, c.lastHeard].some(v => v && String(v) > String(at))) g.replies++; }
  for (const { b, t } of secured) if (t.kind === 'seq' || t.kind === 'camp') { const g = mg(t.what); g.bookings++; g.revenue += paid(b.id); }
  const cats = new Map(); for (const p of payments) { if (!inP(p.date) || !(+p.amount > 0)) continue; const b = bookings.find(x => x.id === p.booking); if (!b) continue; const k = cat.get(b.client) || ''; cats.set(k, (cats.get(k) || 0) + +p.amount); }
  return {
    contacted: contacted.size, sent, responses, quotes: bookings.filter(b => inP(b.qsent)).length,
    secured: secured.length, lostRecovered: secured.filter(({ b }) => { const c = cl.get(b.client) || {}; return c.lostAt && dd(c.lostAt) <= dd(b.edate || b.sdate); }).length,
    repeat: secured.filter(({ b }) => earlier(b)).length, conversion: contacted.size ? Math.round(new Set(secured.map(x => x.b.client)).size / contacted.size * 100) : 0,
    revenue, bySource: group(({ t }) => ({ fu: 'Follow-ups by the team', seq: 'Scheduled messages', camp: 'Campaigns', won: 'Marked converted' })[t.kind], secured),
    staff: [...staff.values()].sort((a, b) => b.revenue - a.revenue || b.done - a.done), messages: [...msgs.values()].filter(g => g.sent || g.bookings).sort((a, b) => b.bookings - a.bookings || b.replies - a.replies || b.sent - a.sent),
    categories: [...cats].map(([k, v]) => ({ cat: k, revenue: Math.round(v) })).sort((a, b) => b.revenue - a.revenue),
    campaigns: campaigns.map(x => ({ id: x.id, name: x.name || 'Campaign', ...campStats(x, { fuq, clients, bookings, payments }) })).filter(x => x.sent),
    bookings: secured.map(({ b, t }) => ({ id: b.id, code: b.code || '', client: (cl.get(b.client) || {}).name || '', service: b.service || '', made: dd(b.edate || b.sdate), from: t.what, who: t.who || '', paid: paid(b.id) })),
  };
}

/* ---------- CRM: automatic follow-up sequences and the rules that protect clients (shared with the server) ---------- */
/** Next shoot to suggest after a service (photography recovery table). Funerals and the like are never promoted. */
export const RECOVERY = [
  [/pre-?wedding|engagement/i, 'wedding coverage', 'Pre-wedding shoot'], [/wedding|marriage|nuptial/i, 'an anniversary photoshoot', 'Wedding photography'], [/maternity|pregnan|baby ?bump/i, 'a newborn photoshoot', 'Maternity shoot'],
  [/newborn|new born|naming|outdooring/i, 'a six-month or first-birthday shoot', 'Newborn photography'], [/birthday/i, 'the next birthday shoot', 'Birthday shoot'], [/graduat|matriculat/i, 'professional headshots', 'Graduation photography'],
  [/family/i, 'an annual family portrait', 'Family photography'], [/portrait|studio/i, 'a new portrait session', 'Studio portraits'], [/product|catalog/i, 'new product and catalogue shots', 'Product photography'],
  [/corporate|conference|seminar|workshop|staff|launch/i, 'staff headshots or coverage of your next event', 'Corporate photography'], [/ngo|charity|outreach|project/i, 'documentation of your next project', 'NGO coverage'],
  [/brand/i, 'product photos and social media content', 'Business branding'], [/video|film|reel/i, 'reels and promotional content', 'Videography'],
  [/print|frame|photobook|album|delivery/i, 'frames, prints and photobooks', 'Photography delivery'],
];
export const SENSITIVE = /funeral|burial|memorial|one[- ]week|requiem|wake keeping|thanksgiving service for the late/i;
export const nextShoot = service => (RECOVERY.find(([re]) => re.test(String(service || ''))) || [, 'your next photoshoot'])[1];

/** The four sequences and special-day reminders. days: when each step is due (A, B: after the enquiry / quote; C: after the event; D: days without contact; O: days before). */
export const SEQS = {
  A: { name: 'New enquiries without a booking', steps: [[0, 'Acknowledge the enquiry'], [1, 'Check whether they need help'], [3, 'Share relevant samples'], [7, 'Follow up on booking interest'], [14, 'Offer alternative packages'], [30, 'Final friendly check-in']] },
  B: { name: 'Quotation sent, no response', steps: [[1, 'Follow up on the quotation'], [3, 'Confirm they received it'], [7, 'Ask if changes are needed'], [14, 'Final reminder']] },
  C: { name: 'Previous paying clients', steps: [[1, 'Appreciation message'], ['delivery', 'Ask for feedback after delivery'], [30, 'Check satisfaction, suggest extras', 1], [90, 'Personal check-in', 1], [180, 'Reactivation reminder', 1], [365, 'Anniversary / repeat booking', 1]] },
  D: { name: 'Dormant customers', steps: [[30, 'Re-engage after 30 days', 1], [60, 'Re-engage after 60 days', 1], [90, 'Re-engage after 90 days', 1], [180, 'Re-engage after 6 months', 1], [365, 'Re-engage after a year', 1], [730, 'Re-engage after 2 years or more', 1]] },
  O: { name: 'Birthdays and anniversaries', steps: [[30, '30 days before', 1], [14, '14 days before', 1], [7, '7 days before', 1]] },
};
export const SEQ_DEF = { mode: 'semi', test: true, maxPer7: 2, maxPromo30: 4, from: '08:00', to: '20:00', promoFrom: '09:00', promoTo: '19:00', pauseDays: 7, sensitive: true, sms: false, on: { A: true, B: true, C: true, D: true, O: true }, days: {} };
export const seqDays = (S, k) => SEQS[k].steps.map((st, i) => { const v = ((S.days || {})[k] || [])[i]; return st[0] === 'delivery' ? 'delivery' : Number.isFinite(+v) && v !== '' && v != null ? +v : st[0]; });

/** The message for a step (friendly wording; the team can change it before it goes). */
export function seqText(k, i, x = {}) {
  const n = x.name || 'there', biz = x.biz || 'jOsei Media Hub', me = x.me || 'George', what = x.interest ? String(x.interest).toLowerCase() : 'photography';
  const T = {
    A: [`Hello ${n}, thank you for contacting ${biz} about your ${what}! We have received your enquiry and will get back to you with the details shortly. 😊`,
      `Hello ${n}, I hope you're doing well. I'm checking whether you need any help with your ${what} enquiry, or have any questions about our packages.`,
      `Hello ${n}, I thought you might like to see some of our recent ${what} work: ${x.link || ''}\nLet me know what you have in mind and I'll suggest the right package.`,
      `Hello ${n}, good day! I'm following up on your ${what} enquiry. Would you like us to go ahead and reserve your date?`,
      `Hello ${n}, I hope all is well. If our first package wasn't quite right, we have other options that may suit your budget better. Would you like me to share them?`,
      `Hello ${n}, just a friendly last check-in about your ${what} enquiry. Whenever you're ready, we'll be glad to help. 😊`],
    B: [`Hello ${n}, I'm following up on the quotation we sent for your ${what}. Please let me know if you have any questions.`,
      `Hello ${n}, I just want to confirm that you received our quotation for your ${what}. 😊`,
      `Hello ${n}, would you like any changes to the quotation? We can adjust the package to fit what you need.`,
      `Hello ${n}, a final friendly reminder about your ${what} quotation. Dates fill up quickly, so let me know if you'd like us to hold yours.`],
    C: [`Hello ${n}, thank you so much for choosing ${biz} for your ${what}! It was a pleasure working with you. 🙏`,
      `Hello ${n}, we hope you're enjoying your photos and videos! Would you mind telling us how we did? Your feedback means a lot to us.`,
      `Hello ${n}, I hope you're still enjoying your photos. Have you thought of turning your favourites into wall frames, prints or a photobook? We'd be happy to help.`,
      `Hello ${n}, it's ${me} from ${biz}. I was just thinking of you and wanted to check in. I hope you and your family are well! 😊`,
      `Hello ${n}, it's been a few months since your ${what}. If you're planning ${x.next || 'another shoot'}, we'd love to work with you again.`,
      `Hello ${n}, it's been a year since your ${what}! 🎉 Would you like to celebrate it with ${x.next || 'a new shoot'}? We'd be glad to have you back.`],
    D: [0, 1, 2, 3, 4, 5].map(() => `Hello ${n}, it's been a while! I trust you're doing well. It's ${me} from ${biz}. Just checking up on you and letting you know we're available whenever you need photography or video coverage${x.next && x.next !== 'your next photoshoot' ? `, including ${x.next}` : ''}. We'd love to work with you again.`),
    O: [0, 1, 2].map(() => `Hello ${n}, your ${x.occasion || 'special day'} is coming up soon! 🎉 We'd love to help you create some beautiful memories this year. Would you like us to share our latest packages with you?`),
  };
  return T[k][i] || T[k][T[k].length - 1];
}

/**
 * Which sequence step (if any) is due for one client today. Only one sequence runs per client at a time (B, then A, then C, then D);
 * special-day reminders run beside them, inside the same limits.
 * x: { bks, jobs (of their bookings), conv, crm (crmOf result), today, S (SEQ_DEF + settings), sent: Set of step keys already queued,
 *      n7 (automatic messages in the last 7 days), p30 (promotional in the last 30), handled (open follow-up for a person), autoOn (the older automatic reminders that are on), info (name, biz, me, link) }
 * → { due: [{ seq, i, key, label, promo, text, why }], skip: [{ seq, label, why }] }
 */
export function seqDue(c = {}, x = {}) {
  const S = { ...SEQ_DEF, ...(x.S || {}) }, t = x.today || '', crm = x.crm || {}, bks = x.bks || [], jobs = x.jobs || [], sent = x.sent || new Set(), on = { ...SEQ_DEF.on, ...(S.on || {}) };
  const out = { due: [], skip: [] }, day = v => String(v || '').slice(0, 10);
  if (crm.dnc || c.dnc === 'Yes' || c.updates === 'No' || (x.conv && x.conv.optout)) { out.skip.push({ seq: '', label: 'All', why: 'Do not contact / opted out' }); return out; }
  if (!(c.wa || c.phone)) { out.skip.push({ seq: '', label: 'All', why: 'No phone number' }); return out; }
  if (okDate(c.snooze) && c.snooze > t) { out.skip.push({ seq: '', label: 'All', why: `Snoozed until ${c.snooze}` }); return out; }
  const lastIn = [c.lastHeard, c.lastIn, x.conv && x.conv.lastIn].map(String).filter(v => v && v !== 'undefined').sort().pop() || '';
  const info = { name: (c.nick || c.name || '').trim(), interest: c.interest, ...(x.info || {}) };
  const live = bks.filter(b => LIVE.includes(b.status)), early = bks.filter(b => EARLY.includes(b.status));
  const evDate = [c.edate, ...early.map(b => b.sdate)].filter(okDate).sort().pop() || '';
  const pick = (k, base, extra = {}) => {
    const days = seqDays(S, k), el = base ? daysBetween(day(base), t) : -1;
    let i = -1;
    days.forEach((d, j) => { if (d !== 'delivery' && el >= d) i = j; });
    if (k === 'C' && extra.delivered) { const dj = days.indexOf('delivery'); const de = daysBetween(extra.delivered, t); if (de >= 1 && (i < 1 || (typeof days[i] === 'number' && days[i] < 30)) && de <= 30) i = dj; }
    if (k === 'O' && extra.inDays != null) { i = -1; days.forEach((d, j) => { if (extra.inDays <= d) i = j; }); }
    if (i < 0) return null;
    const [, label, promo] = SEQS[k].steps[i];
    return { seq: k, i, key: `${k}:${i}:${day(extra.keyBase || base)}`, label: `${SEQS[k].name}: ${label}`, promo: !!promo };
  };
  const check = (st, why) => {
    if (!st) return false;
    if (sent.has(st.key)) return false;
    if (st.promo && c.updates !== 'Yes') { out.skip.push({ seq: st.seq, label: st.label, why: 'Has not agreed to offers and updates' }); return false; }
    if (x.handled) { out.skip.push({ seq: st.seq, label: st.label, why: 'A team member is following them up' }); return false; }
    if (okDate(c.lastc) && daysBetween(c.lastc, t) < 2) { out.skip.push({ seq: st.seq, label: st.label, why: 'Contacted in the last 2 days' }); return false; }
    if ((x.n7 || 0) >= S.maxPer7) { out.skip.push({ seq: st.seq, label: st.label, why: `Already ${x.n7} automatic messages this week` }); return false; }
    if (st.promo && (x.p30 || 0) >= S.maxPromo30) { out.skip.push({ seq: st.seq, label: st.label, why: `Already ${x.p30} offers this month` }); return false; }
    if (st.promo && lastIn && daysBetween(day(lastIn), t) < S.pauseDays) { out.skip.push({ seq: st.seq, label: st.label, why: 'They wrote recently: offers paused' }); return false; }
    out.due.push({ ...st, why, text: seqText(st.seq, st.i, info) });
    return true;
  };
  // one sequence at a time
  const quoteAt = [...early.map(b => b.qsent), ['Quotation Sent', 'Awaiting Response'].includes(c.stage) ? c.fuFrom || c.leadAt : ''].filter(Boolean).map(day).filter(okDate).sort().pop() || '';
  const startedA = crm.open && !crm.quoted ? day(c.leadAt || early.map(b => b.edate).filter(okDate).sort().pop()) : '';
  const repliedSince = from => lastIn && from && day(lastIn) > day(from);
  if (crm.open && live.length === 0) {
    if (evDate && evDate < t) out.skip.push({ seq: crm.quoted ? 'B' : 'A', label: 'Enquiry', why: 'Their event date has passed' });
    else if (crm.quoted && quoteAt) {
      if (!on.B) out.skip.push({ seq: 'B', label: SEQS.B.name, why: 'Sequence switched off' });
      else if (repliedSince(quoteAt)) out.skip.push({ seq: 'B', label: SEQS.B.name, why: 'They replied after the quote: over to the team' });
      else if (x.autoOn && x.autoOn.quote && x.quoteNudged) out.skip.push({ seq: 'B', label: SEQS.B.name, why: 'The older quote reminder already messaged them' });
      else check(pick('B', quoteAt), `Quotation sent ${quoteAt}`);
    } else if (startedA && okDate(startedA)) {
      if (!on.A) out.skip.push({ seq: 'A', label: SEQS.A.name, why: 'Sequence switched off' });
      else if (repliedSince(c.leadAt) && seqDays(S, 'A').every((d, j) => j === 0 || !sent.has(`A:${j}:${startedA}`)) && daysBetween(startedA, t) >= 1) out.skip.push({ seq: 'A', label: SEQS.A.name, why: 'They replied: over to the team' });
      else check(pick('A', startedA), `Enquired ${startedA}`);
    }
  } else {
    const done = live.filter(b => okDate(b.sdate) && b.sdate < t && b.status !== 'Cancelled').sort((a, b) => a.sdate.localeCompare(b.sdate)).pop();
    const upcoming = live.some(b => okDate(b.sdate) && b.sdate >= t);
    const sens = done && S.sensitive && SENSITIVE.test(`${done.service || ''} ${done.etype || ''} ${done.package || ''}`);
    if (done && !upcoming && daysBetween(done.sdate, t) <= 400) {
      const j = jobs.find(jb => jb.booking === done.id), info2 = { ...info, interest: done.service || done.etype || info.interest, next: nextShoot(`${done.service || ''} ${done.etype || ''}`) };
      Object.assign(info, info2);
      if (!on.C) out.skip.push({ seq: 'C', label: SEQS.C.name, why: 'Sequence switched off' });
      else {
        const st = pick('C', done.sdate, { delivered: j && okDate(j.delivered) ? j.delivered : '', keyBase: done.sdate });
        if (st && st.i === 0 && x.autoOn && x.autoOn.thanks) out.skip.push({ seq: 'C', label: st.label, why: 'The older thank-you message covers this' });
        else if (st && st.i === 1 && x.autoOn && x.autoOn.review) out.skip.push({ seq: 'C', label: st.label, why: 'The older review request covers this' });
        else if (st && st.promo && sens) out.skip.push({ seq: 'C', label: st.label, why: 'Sensitive occasion (e.g. a funeral): no offers' });
        else check(st, `Event ${done.sdate}`);
      }
    } else if (!upcoming && (crm.cat === 'dormant' || crm.cat === 'lost' || crm.cat === 'cold') && crm.lastAt) {
      const last = bks.filter(b => okDate(b.sdate)).sort((a, b) => a.sdate.localeCompare(b.sdate)).pop();
      if (last && S.sensitive && SENSITIVE.test(`${last.service || ''} ${last.etype || ''}`)) out.skip.push({ seq: 'D', label: SEQS.D.name, why: 'Sensitive occasion (e.g. a funeral): no offers' });
      else if (!on.D) out.skip.push({ seq: 'D', label: SEQS.D.name, why: 'Sequence switched off' });
      else { Object.assign(info, { next: nextShoot(last && `${last.service || ''} ${last.etype || ''}`) }); check(pick('D', crm.lastAt), `No contact since ${crm.lastAt}`); }
    }
  }
  // special days, beside the sequences (one reminder per occasion per step)
  if (on.O) for (const o of occasionsOf(c, t, 31)) {
    if (x.autoOn && x.autoOn.bmonth && o.in > 14) continue; // the older birthday-month offer covers the first one
    const st = pick('O', null, { inDays: o.in, keyBase: o.k + o.date }); if (!st) continue;
    st.key = `O:${st.i}:${o.k}${o.date}`; st.label = `${o.label}: ${SEQS.O.steps[st.i][1]}`;
    if (check(st, `${o.label} on ${o.date}`)) { const d = out.due[out.due.length - 1]; d.text = seqText('O', st.i, { ...info, occasion: o.label.toLowerCase() }); }
  }
  return out;
}

/* ---------- the assistant that answers clients on WhatsApp (shared with the server) ---------- */
/** Settings (system.waai). mode: off | draft (writes the answer, a person sends it) | auto. hours: always | closed (only outside from–to). */
export const WAAI_DEF = { mode: 'off', name: 'jOsei assistant', know: '', who: 'all', hours: 'always', from: '08:00', to: '18:00', pauseH: 12, maxChat: 15, maxDay: 150 };
/**
 * May the assistant answer this message? '' = yes; 'person' = it cannot, so tell a person; anything else = stay quiet.
 * conv: aiOff (paused by the team), aiUntil (a person answered or was asked to), aiDay { d, n }, optout.
 */
export function waAiSkip(conv = {}, S = {}, msg = {}, now = Date.now()) {
  const W = { ...WAAI_DEF, ...S }, iso = new Date(now).toISOString(), hm = iso.slice(11, 16);
  if (W.mode !== 'draft' && W.mode !== 'auto') return 'off';
  if (conv.optout) return 'stop';
  if (conv.aiOff) return 'paused';
  if (conv.aiUntil && String(conv.aiUntil) > iso) return 'a person is on it';
  if (msg.at && now - Date.parse(msg.at) > 15 * 6e4) return 'old message';
  if (msg.type === 'reaction' || msg.type === 'sticker') return 'nothing to answer';
  if (W.mode === 'auto' && W.hours === 'closed' && (W.from <= W.to ? hm >= W.from && hm < W.to : hm >= W.from || hm < W.to)) return 'office hours';
  if (!['text', 'button', 'interactive'].includes(msg.type || 'text') || !String(msg.body || '').trim()) return 'person';
  if (conv.aiDay && conv.aiDay.d === iso.slice(0, 10) && conv.aiDay.n >= W.maxChat) return 'person';
  return '';
}

/* ---------- special wishes: the year's special days, with a message for each (no sales words) ---------- */
/** Easter Sunday (Gregorian). */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return `${y}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`;
}
const nthDow = (y, mo, dow, n) => { const f = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay(); return `${y}-${String(mo).padStart(2, '0')}-${String(1 + (dow - f + 7) % 7 + (n - 1) * 7).padStart(2, '0')}`; };
/** Expected Eid days: the moon decides, so each can move by a day (the app asks George to check). */
const EID = { fitr: { 2027: '2027-03-10', 2028: '2028-02-27', 2029: '2029-02-15', 2030: '2030-02-05' }, adha: { 2027: '2027-05-17', 2028: '2028-05-05', 2029: '2029-04-24', 2030: '2030-04-14' } };
export const WISHES = [
  { id: 'xmas', icon: '🎄', name: 'Christmas', on: y => `${y}-12-25`, body: 'Merry Christmas {name}! Thank you for trusting {studio} with your memories. Wishing you and your family joy, peace and good health.' },
  { id: 'newyear', icon: '🎆', name: 'New Year', on: y => `${y}-01-01`, body: 'Happy New Year {name}! From all of us at {studio}, may this year bring you good health, joy and many beautiful moments.' },
  { id: 'val', icon: '❤️', name: "Valentine's Day", on: y => `${y}-02-14`, body: "Happy Valentine's Day {name}! {studio} wishes you a day full of love with the people who matter most to you." },
  { id: 'indep', icon: '🇬🇭', name: 'Independence Day', on: y => `${y}-03-06`, body: 'Happy Independence Day {name}! {studio} wishes you and your family a joyful 6th March. God bless our homeland Ghana.' },
  { id: 'fitr', icon: '🌙', name: 'Eid al-Fitr', moon: true, on: y => EID.fitr[y] || '', body: 'Eid Mubarak {name}! {studio} wishes you and your family a blessed Eid al-Fitr filled with peace, joy and togetherness.' },
  { id: 'easter', icon: '✝️', name: 'Easter', on: easter, body: 'Happy Easter {name}! {studio} wishes you and your family peace, hope and joy this season.' },
  { id: 'workers', icon: '🛠️', name: "Workers' Day", on: y => `${y}-05-01`, body: "Happy Workers' Day {name}! {studio} salutes your hard work. Enjoy a well-deserved rest today." },
  { id: 'mum', icon: '💐', name: "Mother's Day", on: y => nthDow(y, 5, 0, 2), body: "Happy Mother's Day from {studio}! Dear {name}, today we celebrate every mother and mother figure in your life. God bless them." },
  { id: 'adha', icon: '🕌', name: 'Eid al-Adha', moon: true, on: y => EID.adha[y] || '', body: 'Eid Mubarak {name}! {studio} wishes you and your family a blessed Eid al-Adha. May your prayers and sacrifices be accepted.' },
  { id: 'dad', icon: '👔', name: "Father's Day", on: y => nthDow(y, 6, 0, 3), body: "Happy Father's Day from {studio}! Dear {name}, today we celebrate every father and father figure in your life. God bless them." },
  { id: 'farmers', icon: '🌾', name: "Farmers' Day", on: y => nthDow(y, 12, 5, 1), body: "Happy Farmers' Day {name}! {studio} thanks every farmer and fisher who feeds our nation." },
];
/** The next date of each special day, soonest first (today counts). */
export const nextWishes = today => WISHES.map(w => { const y = +String(today).slice(0, 4); return { ...w, date: [y, y + 1].map(w.on).find(d => d && d >= today) || '' }; }).filter(w => w.date).sort((a, b) => a.date.localeCompare(b.date));
/** How many SMS a text costs: letters outside the basic SMS alphabet (emoji, ₵) make each SMS much shorter. */
export function smsParts(t) {
  const s = String(t || ''), plain = /^[\n\r A-Za-z0-9@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà^{}\\[\]~|€]*$/.test(s);
  return !s ? 0 : plain ? (s.length <= 160 ? 1 : Math.ceil(s.length / 153)) : (s.length <= 70 ? 1 : Math.ceil(s.length / 67));
}
/** WhatsApp Broadcast lists hold 256 people each: the clients in groups, one per number. */
export function broadcastLists(people = [], size = 256) {
  const seen = new Set(), l = [];
  for (const p of people) { const n = waNumOf(p.wa || p.phone || ''); if (n && !seen.has(n)) { seen.add(n); l.push({ name: String(p.name || p.nick || n), num: n }); } }
  return Array.from({ length: Math.ceil(l.length / size) }, (_, i) => l.slice(i * size, i * size + size));
}
/** A contacts file the phone can open. The tag at the front keeps the group together in WhatsApp's list. */
export function contactCards(list = [], tag = 'jOsei') {
  const e = t => String(t).replace(/[\r\n]+/g, ' ').replace(/([\\,;])/g, '\\$1');
  return list.map(p => `BEGIN:VCARD\r\nVERSION:3.0\r\nN:;${e(tag + ' ' + p.name)};;;\r\nFN:${e(tag + ' ' + p.name)}\r\nTEL;TYPE=CELL:+${p.num}\r\nEND:VCARD\r\n`).join('');
}
