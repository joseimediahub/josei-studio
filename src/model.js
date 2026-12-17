// What each record looks like, who may change it, and the studio's automatic rules
// (the same ones the Apps Script ran: job created on Confirmed, quote follow-up after 3 days,
// feedback and balance follow-ups on delivery, done dates filled in, and so on).
import { LISTS, MESSAGES, SYSTEM, CONTRACT_TEMPLATES, QUESTIONNAIRES } from './defaults.js';
import { GCOLORS, GFONTS, GCOVERS, GGRIDS } from './gthemes.js';
import { taskNotices, taskDone } from './tasks.js';
import { CARD_TYPES, cardCode } from './gear.js';
import { KIND_AREA, SITE_TABS, bookingMoney, nextCode, todayISO, addDays, jobDue, clientStats, firstName, waLink, fill, okDate, scheduleState, num } from './logic.js';
// the public website's kinds-of-shoot pages an album or review can be placed on (empty = placed automatically)
const WEB_TABS = [...SITE_TABS.map(t => [t.id, t.name]), ['none', 'Not on any page']];

export const KINDS = {
  client: ['CL-', 4, 'Client'], booking: ['BK-', 4, 'Booking'], job: ['JB-', 4, 'Job'], payment: ['RC-', 4, 'Payment'],
  expense: ['EX-', 4, 'Expense'], task: ['TK-', 4, 'Task'], followup: ['FU-', 4, 'Follow-up'], date: ['CD-', 4, 'Important date'],
  equipment: ['EQ-', 3, 'Equipment'], maint: ['MT-', 4, 'Maintenance'], refund: ['RFN-', 4, 'Refund'], checkout: ['CO-', 4, 'Gear check-out'], appt: ['AP-', 4, 'Appointment'], rate: ['RT-', 3, 'Package'],
  review: ['RV-', 4, 'Review'], album: ['AL-', 3, 'Portfolio album'], pf: ['PF-', 3, 'Portfolio section'],
  gallery: ['GL-', 4, 'Gallery'], order: ['OR-', 4, 'Print order'], visitor: ['VI-', 5, 'Visitor'],
  contract: ['CT-', 4, 'Contract'], quest: ['QN-', 4, 'Questionnaire'], coupon: ['CP-', 3, 'Coupon'], vr: ['VR-', 4, 'Film review'], drop: ['UP-', 4, 'Upload link'], kit: ['KT-', 3, 'Brand kit'], campaign: ['MC-', 3, 'Campaign'], gift: ['GV-', 4, 'Gift voucher'], mini: ['MS-', 3, 'Mini session'], venue: ['VN-', 3, 'Venue'], lform: ['LF-', 3, 'Contact form'], spost: ['SP-', 4, 'Social post'], paylink: ['PL-', 3, 'Payment link'], notif: ['NT-', 5, 'Notification'], waconv: ['WA-', 4, 'WhatsApp chat'], fuq: ['SQ-', 5, 'Scheduled message'], move: ['MV-', 4, 'Gear movement'], card: ['SD-', 3, 'Memory card'],
};
/** Tags clients can tick on a review (same idea as Pixo's review chips). */
export const REVIEW_TAGS = ['Stunning photos', 'Great photo quality', 'Highly professional', 'Fast delivery', 'Friendly staff', 'Creative shots', 'Perfect coverage', 'Beautiful moments', 'Exceeded expectations', 'Great video'];

/* ---------- who can do what (the database checks this too) ---------- */
// perms: the person's map from their system role ({ clients: 'edit', money: 'none', ... }); empty = the access level decides.
const areaLevel = (access, kind, perms) => (access !== 'admin' && perms && KIND_AREA[kind] && perms[KIND_AREA[kind]]) || null;
export function canRead(access, kind, perms) {
  if (!access) return false;
  if (kind === 'report') return seesMoney(access, perms);
  const lv = areaLevel(access, kind, perms); if (lv) return lv !== 'none';
  return access !== 'staff' || !['payment', 'expense'].includes(kind);
}
export function canWrite(access, kind, isNew, perms) {
  if (access === 'admin') return true;
  const lv = areaLevel(access, kind, perms); if (lv) return lv === 'edit';
  if (access === 'secretary') return kind !== 'rate';
  if (access === 'staff') return ['booking', 'job', 'task', 'checkout', 'followup', 'appt', 'gallery', 'order', 'notif', 'move', 'card', 'waconv'].includes(kind) || (kind === 'client' && isNew);
  return false;
}
export const seesMoney = (access, perms) => access === 'admin' || (perms && perms.money ? perms.money !== 'none' : access === 'secretary');

/* ---------- the data, with everything worked out ---------- */
export class Model {
  constructor(store) { this.s = store; this.v = -1; }
  get S() { return { ...SYSTEM, ...(this.s.settings.system || {}) }; }
  get lists() { return { ...LISTS, ...(this.s.settings.lists || {}) }; }
  get messages() { return { ...MESSAGES, ...(this.s.settings.messages || {}) }; }
  get biz() { return this.s.settings.business || {}; }
  get contractTemplates() { const t = this.s.settings.contracts; return Array.isArray(t) && t.length ? t : CONTRACT_TEMPLATES; }
  get questionnaires() { const t = this.s.settings.forms; return Array.isArray(t) && t.length ? t : QUESTIONNAIRES; }
  get access() { return this.s.access; }
  L(kind) { return this.s.list(kind); }
  get(id) { return this.s.get(id); }
  refresh() {
    if (this.v === this.s.ver) return this;
    this.v = this.s.ver;
    const by = k => new Map(this.L(k).map(x => [x.id, x]));
    this.clients = by('client'); this.bookings = by('booking'); this.jobs = by('job'); this.equip = by('equipment');
    this.payByBooking = new Map();
    for (const p of this.L('payment')) { const a = this.payByBooking.get(p.booking) || []; a.push(p); this.payByBooking.set(p.booking, a); }
    this.jobByBooking = new Map(this.L('job').map(j => [j.booking, j]));
    this._money = new Map(); this._stats = new Map();
    return this;
  }
  money(b) {
    this.refresh();
    if (!this._money.has(b.id)) this._money.set(b.id, bookingMoney(b, { rates: this.L('rate'), payments: this.payByBooking.get(b.id) || [], S: this.S }));
    return this._money.get(b.id);
  }
  stats(c, today = todayISO()) {
    this.refresh();
    if (!this._stats.has(c.id)) this._stats.set(c.id, clientStats(c, { bookings: this.L('booking'), jobs: this.L('job'), payments: this.L('payment'), followups: this.L('followup'), rates: this.L('rate'), S: this.S }, today));
    return this._stats.get(c.id);
  }
  client(id) { this.refresh(); return this.clients.get(id) || null; }
  booking(id) { this.refresh(); return this.bookings.get(id) || null; }
  job(id) { this.refresh(); return this.jobs.get(id) || null; }
  clientOf(b) { return b ? this.client(b.client) : null; }
  jobDue(j) { return jobDue(j, this.booking(j.booking), this.S); }
  staffNames() { return this.s.staff.filter(s => s.active).map(s => s.name); }

  /** Pickers: "CL-0001 · Client name" with phone to search on. */
  pickItems(kind) {
    this.refresh();
    if (kind === 'client') return this.L('client').sort((a, b) => b.code.localeCompare(a.code)).map(c => ({ id: c.id, label: `${c.name}`, sub: `${c.code} · ${c.phone || ''}${c.org ? ' · ' + c.org : ''}`, find: c.code + ' ' + c.phone + ' ' + c.wa }));
    if (kind === 'booking') return this.L('booking').sort((a, b) => b.code.localeCompare(a.code)).map(b => { const c = this.clientOf(b); return { id: b.id, label: `${b.code} · ${c ? c.name : ''}`, sub: [b.service, b.package, b.sdate].filter(Boolean).join(' · ') }; });
    if (kind === 'job') return this.L('job').sort((a, b) => b.code.localeCompare(a.code)).map(j => { const b = this.booking(j.booking), c = this.clientOf(b); return { id: j.id, label: `${j.code} · ${c ? c.name : ''}`, sub: [b && b.service, j.status].filter(Boolean).join(' · ') }; });
    if (kind === 'ref') return [...this.pickItems('booking'), ...this.pickItems('job')];
    if (kind === 'equipment') return this.L('equipment').sort((a, b) => a.code.localeCompare(b.code)).map(e => ({ id: e.id, label: `${e.code} · ${e.name}`, sub: e.cat }));
    if (kind === 'rate') return this.L('rate').sort((a, b) => (a.cat + a.name).localeCompare(b.cat + b.name)).map(r => ({ id: r.name, label: r.name, sub: `GH₵ ${r.price}${r.unit ? ' ' + r.unit : ''} · ${r.cat}` }));
    return [];
  }

  /* ---------- saving, with the automatic rules ---------- */
  code(kind) { const [p, w] = KINDS[kind]; return nextCode(this.L(kind), p, w); }
  add(kind, data) {
    const today = todayISO();
    const d = { ...data, code: data.code || (kind === 'card' ? cardCode(data.type, this.L('card')) : this.code(kind)) };
    if (kind === 'card' && !d.status) d.status = 'Available';
    if (kind === 'client' && !d.added) d.added = today;
    if (kind === 'client' && d.stage && !d.leadAt) { d.leadAt = new Date().toISOString(); d.leadSrc = d.leadSrc || 'Added by the team'; }
    if (kind === 'booking' && !d.edate) d.edate = today;
    if (kind === 'followup' && !d.created) d.created = today;
    if (kind === 'task') { if (!d.by) d.by = this.myName; if (!d.given) d.given = today; if (!d.status) d.status = 'Assigned'; }
    if (kind === 'payment' && !d.date) d.date = today;
    if (kind === 'expense' && !d.date) d.date = today;
    if (kind === 'maint' && !d.date) d.date = today;
    if (kind === 'refund' && !d.date) d.date = today;
    if (kind === 'gallery') { Object.entries(this.S.gdef || {}).forEach(([k, v]) => { if (d[k] === undefined || d[k] === '') d[k] = v; }); if (!d.slug) d.slug = newSlug(); if (!d.sets) d.sets = [{ name: 'Highlights', files: [] }]; }
    const id = this.s.put(kind, d);
    this.rules(kind, { ...d, id }, null);
    return id;
  }
  save(kind, id, data) {
    const prev = this.get(id);
    const d = { ...prev, ...data };
    if (kind === 'client' && d.stage && !d.leadAt) d.leadAt = new Date().toISOString();
    this.s.put(kind, d, id);
    this.rules(kind, { ...d, id }, prev);
    return id;
  }
  remove(id) { this.L('payment').filter(p => p.refund === id).forEach(p => this.s.remove(p.id)); this.s.remove(id); }
  /** A refund writes minus payments (cash back, credit kept) so balances, income and reports stay right. */
  syncRefund(x) {
    const linked = this.L('payment').filter(p => p.refund === x.id);
    const want = [['cash', -num(x.cash), x.method || 'MoMo'], ['credit', -num(x.credit), 'Client credit']].filter(w => w[1] < 0);
    want.forEach(([part, amount, method]) => {
      const d = { booking: x.booking, date: x.date, amount, method, ref: x.code, refund: x.id, rpart: part, notes: `${part === 'cash' ? 'Refund' : 'Credit held'} ${x.code}${x.reason ? ': ' + x.reason : ''}` };
      const p = linked.find(l => l.rpart === part);
      if (p) this.s.put('payment', { ...p, ...d }, p.id); else this.add('payment', d);
    });
    linked.filter(l => !want.some(w => w[0] === l.rpart)).forEach(l => this.s.remove(l.id));
  }
  /** Credit a client holds: credit kept from refunds minus credit already used on bookings. */
  creditOf(clientId) {
    const mine = new Set(this.L('booking').filter(b => b.client === clientId).map(b => b.id));
    return -this.L('payment').filter(p => p.method === 'Client credit' && mine.has(p.booking)).reduce((t, p) => t + num(p.amount), 0);
  }

  rules(kind, x, prev) {
    const today = todayISO(), changed = k => !prev || prev[k] !== x[k];
    if (kind === 'booking' && this.onBooking && ['status', 'sdate', 'stime', 'etime', 'loc', 'service', 'client', 'staff'].some(changed)) this.onBooking(x);
    if (kind === 'booking' && changed('status')) {
      if (x.status === 'Confirmed') this.ensureJob(x);
      if (x.status === 'Quote Sent') this.addFollowUp(x.client, 'Quote follow-up', 3, x.code);
      if (x.client) this.touchClient(x.client);
    }
    if (kind === 'job' && changed('status') && x.status === 'Delivered') { if (!x.delivered) this.s.put('job', { ...x, delivered: todayISO() }, x.id);
      const b = this.booking(x.booking);
      if (b) {
        this.addFollowUp(b.client, 'Feedback / Review request', 3, x.code);
        if (this.money(b).balance > 0) this.addFollowUp(b.client, 'Payment follow-up', 0, b.code);
      }
    }
    if (kind === 'task') {
      if (taskDone(x) && !x.done) this.s.put('task', { ...x, done: today }, x.id);
      this.notify(taskNotices(prev, x, this.myName, this.officeNames()), x.id, 'task');
    }
    if (kind === 'followup' && x.status === 'Done' && changed('status')) {
      if (!x.done) this.s.put('followup', { ...x, done: today }, x.id);
      if (x.client) this.touchClient(x.client);
    }
    if (kind === 'refund') this.syncRefund(x);
    if (kind === 'maint' && x.status === 'Done' && !x.done) this.s.put('maint', { ...x, done: today }, x.id);
    if (kind === 'checkout' && x.returned === 'Yes' && !x.retdate) this.s.put('checkout', { ...x, retdate: today }, x.id);
    if (kind === 'checkout' && ((x.lost === 'Yes' && changed('lost')) || (x.damaged === 'Yes' && changed('damaged')))) {
      const e = this.get(x.equip), name = e ? `${e.code} ${e.name}` : 'Equipment';
      const who = [...new Set([...this.officeNames(), x.issuer].filter(Boolean))].filter(n => n !== this.myName);
      this.notify(who.map(to => ({ to, title: x.lost === 'Yes' ? `Missing: ${name}` : `Damaged: ${name}`, body: [x.who && `was with ${x.who}`, x.ref, x.retnote].filter(Boolean).join(' · ') })), x.move || x.id, 'gear');
    }
    if (kind === 'payment' && x.booking) { const b = this.booking(x.booking); if (b && b.client) this.touchClient(b.client); }
  }
  get myName() { return (this.s.me && this.s.me.name) || ''; }
  officeNames() { return (this.s.staff || []).filter(s => s.active && ['admin', 'secretary'].includes(s.access)).map(s => s.name); }
  /** In-app notifications, one per person: [{to, title, body}] about record `ref`. */
  notify(list, ref = '', type = '') {
    const at = new Date().toISOString(), by = this.myName;
    for (const n of list || []) if (n && n.to) this.s.put('notif', { to: n.to, title: n.title, body: n.body || '', ref, type, at, by, read: '', arch: '' });
  }
  /** My notifications, newest first (archived ones only when asked). */
  myNotifs(name = this.myName, withArchived = false) {
    return this.L('notif').filter(n => n.to === name && (withArchived ? true : !n.arch)).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }
  touchClient(id) { const c = this.client(id); if (c && c.lastc !== todayISO()) this.s.put('client', { ...c, lastc: todayISO() }, id); }
  ensureJob(b) {
    this.refresh();
    if (this.L('job').some(j => j.booking === b.id)) return null;
    const id = this.add('job', { booking: b.id, status: 'Confirmed', prio: 'Normal', photog: b.staff || '' });
    return id;
  }
  addFollowUp(clientId, reason, days, related) {
    if (!clientId) return;
    const dup = this.L('followup').some(f => String(f.related) === String(related) && f.reason === reason && !['Done', 'Cancelled'].includes(f.status));
    if (dup) return;
    this.add('followup', { client: clientId, reason, due: addDays(todayISO(), days), related: related || '', status: 'Open' });
  }

  /* ---------- WhatsApp messages ---------- */
  sign(text) { const s = this.S.signOff; return s ? `${text}\n\n${s}` : text; }
  msgFor(occasion, c, who = '') {
    const m = this.messages[occasion] || this.messages['Other'] || { text: 'Hello {name}, ' };
    const b = this.biz; return this.sign(fill(m.text, { name: firstName(c), who: who && who !== (c.nick || c.name) ? who : 'your loved one', what: occasion, momo: [b.momo, b.momoName && '(' + b.momoName + ')'].filter(Boolean).join(' ') || 'our MoMo number' }));
  }
  wa(c, text) { return c ? waLink(c.wa || c.phone, text, this.S.countryCode) : ''; }
  reminderText(b) {
    const c = this.clientOf(b), m = this.money(b);
    return this.sign(`Hello ${firstName(c)}, this is a gentle reminder from ${this.biz.name || 'jOsei Media Hub'} about your ${b.service || 'booking'} (${b.code}). Total GH₵ ${m.total}, paid GH₵ ${m.paid}, balance GH₵ ${m.balance}.${this.biz.momo ? ` MoMo: ${this.biz.momo}${this.biz.momoName ? ' (' + this.biz.momoName + ')' : ''}.` : ''}${(this.s.settings.pay || {}).on ? `\n\nPay online (MoMo or card): ${publicLink('pay', b.id)}` : ''} Thank you!`);
  }
}

/* ---------- payment schedules ---------- */
Model.prototype.schedule = function (b, today = todayISO()) { return scheduleState(b.sched, this.money(b).paid, today, this.S.dueSoon); };
/** Instalments that are overdue or due soon, across every live booking. */
Model.prototype.dueInstalments = function (today = todayISO()) {
  const out = [];
  for (const b of this.L('booking')) {
    if (['Cancelled', 'Lost'].includes(b.status) || !Array.isArray(b.sched) || !b.sched.length) continue;
    for (const r of this.schedule(b, today)) if (['overdue', 'today', 'soon'].includes(r.state)) out.push({ b, r });
  }
  return out.sort((x, y) => String(x.r.due).localeCompare(String(y.r.due)));
};
const longDay = s => (okDate(s) ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const ced = n => 'GH₵ ' + num(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
Model.prototype.instalmentText = function (b, r) {
  const c = this.clientOf(b), m = this.money(b), biz = this.biz;
  const when = r.state === 'overdue' ? `was due on ${longDay(r.due)}` : r.state === 'today' ? 'is due today' : `is due on ${longDay(r.due)}`;
  return this.sign(`Hello ${firstName(c)}, this is a friendly reminder from ${biz.name || 'jOsei Media Hub'}: the ${String(r.label).toLowerCase()} of ${ced(r.owe)} for your ${b.service || 'booking'} (${b.code}) ${when}.

Total ${ced(m.total)} · paid ${ced(m.paid)} · balance ${ced(m.balance)}.${biz.momo ? `
MoMo: ${biz.momo}${biz.momoName ? ' (' + biz.momoName + ')' : ''}, reference ${b.code}.` : ''}

Thank you!`);
};

/* ---------- contracts ---------- */
/** Fill {placeholders}; unknown ones are left as they are so they are easy to spot. Line breaks are kept. */
export const fillContract = (t, vars) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m));
Model.prototype.contractVars = function (j) {
  const b = j ? this.booking(j.booking) : null, c = this.clientOf(b), m = b ? this.money(b) : null, biz = this.biz;
  return {
    business: biz.name || 'jOsei Media Hub', client: c ? (c.org && c.ctype && c.ctype !== 'Individual' ? `${c.org} (attn. ${c.name})` : c.name) : '', name: firstName(c),
    service: (b && b.service) || 'photography services', package: (b && b.package) || '', package_line: b && b.package ? ` (${b.package})` : '',
    date: b ? longDay(b.sdate) || 'to be agreed' : '', location: (b && b.loc) || 'to be agreed', code: (b && b.code) || '',
    total: m ? ced(m.total) : '', deposit: m ? ced(m.depReq) : '', balance: m ? ced(Math.max(0, m.total - m.depReq)) : '', today: longDay(todayISO()),
  };
};
Model.prototype.contractsFor = function (jobId) { return this.L('contract').filter(x => x.job === jobId).sort((a, b) => String(b.code).localeCompare(String(a.code))); };
Model.prototype.questsFor = function (jobId) { return this.L('quest').filter(x => x.job === jobId).sort((a, b) => String(b.code).localeCompare(String(a.code))); };

/** A short, hard-to-guess code for a client gallery link. */
export const newSlug = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint8Array(8)); return [...r].map(x => a[x % a.length]).join(''); };
export const galleryFiles = g => (g.sets || []).flatMap(s => s.files || []);
/** Only the photos (videos are marked v: 1). */
export const photoFiles = g => galleryFiles(g).filter(f => !f.v);
export const publicLink = (page, id) => location.origin + location.pathname + '#' + page + (id ? '/' + id : '');
Model.prototype.reviewAsk = function (j) {
  const b = this.booking(j.booking), c = this.clientOf(b);
  return this.sign(`Hello ${firstName(c)}, thank you for choosing ${this.biz.name || 'jOsei Media Hub'}! 🙏 Please take a minute to rate your ${(b && b.service) || 'session'} and tell us how we did:\n\n${publicLink('review', j.id)}`);
};

/* ---------- the forms ---------- */
export const FORMS = {
  client: [
    ['name', 'Full name', 'text', { req: 1, hint: 'For companies, NGOs and churches: the contact person' }], ['nick', 'Preferred name', 'text', { hint: 'Used in messages, e.g. Auntie Judy' }],
    ['phone', 'Phone', 'tel', { req: 1 }], ['wa', 'WhatsApp (if different)', 'tel'], ['email', 'Email', 'email'],
    ['ctype', 'Client type', 'list:Client Types', { def: 'Individual' }], ['org', 'Company / organisation'], ['photo', 'Profile photo (image link, optional)', 'url', { hint: 'A Drive photo link or any image link. Empty = their latest gallery cover.' }], ['loc', 'Town / location'],
    ['bday', 'Birthday', 'date', { hint: 'Any year is fine. It powers birthday messages.' }], ['wed', 'Wedding anniversary', 'date'], ['coann', 'Company anniversary', 'date'],
    ['child', "Child's name"], ['chbday', "Child's birthday", 'date'], ['odate', 'Other important date', 'date'], ['olabel', 'Other date is for'],
    ['pref', 'Preferred contact', 'list:Contact Methods', { def: 'WhatsApp' }], ['source', 'How they found us', 'list:Lead Sources'],
    ['postwork', 'May we share their photos / videos?', 'yesno'], ['postday', 'May we post a special-day wish?', 'yesno'], ['updates', 'Messages they agreed to', 'select', { options: [['', 'Not asked yet'], ['Yes', 'Yes: greetings, offers and updates'], ['Important only', 'Only important messages'], ['No', 'No messages']], hint: 'Automatic birthday wishes and promos only go to “Yes”' }],
    ['wants', 'Services they may need'], ['knows', 'How they know us'], ['since', 'Known us for'],
    ['active', 'Status', 'list:Active / Inactive', { def: 'Active' }],
    ['stage', 'Lead stage', 'list:Lead Stages', { hint: 'Leave empty for clients who are not leads' }], ['interest', 'Interested in'], ['edate', 'Their event date (lead)', 'date'], ['fuOff', 'Stop follow-up reminders? (they opted out)', 'yesno', { def: 'No' }],
    ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  booking: [
    ['client', 'Client', 'pick', { req: 1, items: 'client', wide: 1 }], ['service', 'Service', 'list:Services', { req: 1 }], ['etype', 'Event type', 'list:Event Types'],
    ['package', 'Package', 'pick', { items: 'rate', wide: 1, ph: 'Search packages…', free: 1 }], ['qty', 'Qty / hours / days', 'num', { def: 1 }],
    ['sdate', 'Shoot / event date', 'date'], ['stime', 'Start time', 'time'], ['etime', 'End time', 'time'], ['loc', 'Location', 'text', { dl: 'jsvenues', hint: 'Type to pick a saved venue' }],
    ['ddate', 'Client needs it by (optional)', 'date'], ['express', 'Express editing', 'select', { options: [['', 'Standard'], ['48h', 'Within 48 hours'], ['24h', 'Within 24 hours']] }],
    ['extras', 'Extras / custom (GH₵)', 'money'], ['transport', 'Transport (GH₵)', 'money'], ['discount', 'Discount (GH₵)', 'money'], ['coupon', 'Coupon code (optional)', 'text', { hint: 'Fills in the discount when it is empty' }],
    ['pprice', 'Package price (leave empty to use the rate)', 'money'], ['depp', 'Deposit %', 'pct', { hint: 'Empty = the usual deposit' }],
    ['status', 'Booking status', 'list:Booking Status', { def: 'New Enquiry' }], ['staff', 'Assigned staff', 'staff'], ['source', 'Enquiry source', 'list:Lead Sources'],
    ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  job: [
    ['booking', 'Booking', 'pick', { req: 1, items: 'booking', wide: 1 }], ['status', 'Job status', 'list:Job Status', { def: 'Confirmed' }], ['prio', 'Priority', 'list:Priority', { def: 'Normal' }],
    ['photog', 'Photographer', 'staff'], ['videog', 'Videographer', 'staff'], ['editor', 'Editor', 'staff'],
    ['dset', 'Delivery date (leave empty: shoot + turnaround)', 'date'], ['link', 'Gallery link (Google Drive folder, Pixo…)', 'url', { wide: 1, hint: 'In Drive: Share → Anyone with the link → Copy link' }],
    ['gtitle', 'Gallery title', 'text', { hint: 'Shown on the gallery card, e.g. Baby Zayn' }], ['cover', 'Cover photo (Drive photo link)', 'url', { hint: 'Share one photo in Drive (Anyone with the link) and paste its link' }], ['files', 'Number of files', 'num'],
    ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  review: [
    ['client', 'Client', 'pick', { items: 'client', wide: 1 }], ['job', 'Job', 'pick', { items: 'job', wide: 1 }], ['name', 'Name shown', 'text', { req: 1 }],
    ['rating', 'Stars (1 to 5)', 'select', { options: ['5', '4', '3', '2', '1'], def: '5', req: 1 }], ['date', 'Date', 'date'], ['show', 'Show on the portfolio?', 'yesno', { def: 'Yes' }],
    ['tab', 'Website page (kind of shoot)', 'select', { options: WEB_TABS, hint: 'Leave empty to place it by its gallery or booking' }],
    ['tags', 'Tags (comma separated)', 'text', { wide: 1 }], ['text', 'What they said', 'area', { wide: 1 }],
    ['photo', 'Client photo (Drive photo link, optional)', 'url', { wide: 1, hint: 'Shown on the review card. Reviews from a gallery use the gallery cover automatically' }], ['phone', 'Phone'], ['email', 'Email', 'email'],
  ],
  gallery: [
    ['title', 'Gallery title', 'text', { req: 1, wide: 1, hint: 'Shown big on the cover, e.g. Baby Zayn' }], ['client', 'Client', 'pick', { items: 'client', wide: 1 }], ['job', 'Job', 'pick', { items: 'job', wide: 1 }],
    ['date', 'Event date', 'date'], ['expire', 'Link stops working after (optional)', 'date'], ['tags', 'Category tags (e.g. Wedding, Graduation)'], ['home', 'Show on your portfolio page?', 'yesno', { def: 'No' }],
    ['pub', 'Status', 'select', { options: [['Yes', 'Published (clients can open it)'], ['No', 'Draft (hidden until you publish)']], def: 'Yes' }],
    ['s1', 'Design', 'sect'],
    ['cstyle', 'Cover style', 'select', { options: GCOVERS, def: 'center' }],
    ['font', 'Typography', 'select', { options: GFONTS, def: 'sans' }],
    ['theme', 'Colour', 'select', { options: GCOLORS, def: 'light' }],
    ['grid', 'Grid', 'select', { options: GGRIDS, def: 'justified' }],
    ['focus', 'Cover photo focus', 'select', { options: [['center', 'Middle'], ['top', 'Top (keeps heads in)'], ['bottom', 'Bottom'], ['left', 'Left side'], ['right', 'Right side']], def: 'center', hint: 'Which part of the cover photo stays in view on phones' }],
    ['showdate', 'Show the date on the cover?', 'yesno', { def: 'Yes' }],
    ['music', 'Background music (link)', 'url', { wide: 1, hint: 'Optional. A Drive audio file shared “Anyone with the link”, or a direct .mp3 link. Plays softly when the client taps View gallery; they can turn it off. Use music you have the right to use.' }],
    ['wm', 'Watermark on photos', 'select', { options: [['', 'Studio watermark (Settings → Gallery watermark)'], ['Yes', 'This gallery’s own (Design → Watermark)'], ['No', 'No watermark']], def: '', hint: 'Shows while clients view. Full-size downloads stay clean' }], ['wmText', 'Watermark text', 'text', { ph: 'jOsei Media' }],
    ['wmPos', 'Watermark position', 'select', { options: [['lr', 'Lower right'], ['bc', 'Bottom middle'], ['ll', 'Lower left'], ['ml', 'Middle left'], ['c', 'Centre'], ['mr', 'Middle right'], ['tl', 'Top left'], ['tc', 'Top middle'], ['tr', 'Top right'], ['tile', 'Tiled across the photo']], def: 'lr', hint: 'Logo, size and opacity: open 🎨 Design → Watermark' }],
    ['s2', 'Who can view', 'sect'],
    ['reg', 'Visitor registration', 'select', { options: [['name', 'Name and phone first'], ['email', 'Name, phone and email first']], def: 'name', hint: 'Every visitor is listed under Participants, with when they viewed' }],
    ['otp', 'Check their phone with an SMS code?', 'yesno', { def: 'No', hint: 'Only real numbers get in. Needs SMS codes set up in Settings (Arkesel).' }],
    ['faces', 'Let guests find their photos with a selfie?', 'yesno', { def: 'No', hint: 'Press “Scan faces” on the gallery after uploading.' }],
    ['regq', 'Extra question (optional)', 'text', { ph: 'e.g. How are you related to the couple?' }],
    ['pin', 'Gallery password (optional)', 'text'],
    ['lock', 'Balance not paid yet?', 'select', { options: [['No', 'Open the gallery anyway'], ['Yes', 'Hide the photos until it is paid'], ['dl', 'Let them view; downloads open when paid']], def: 'No', hint: 'Needs the gallery linked to a job. The client can pay the balance by MoMo or card right in the gallery' }],
    ['s3', 'Downloads', 'sect'],
    ['dl', 'Allow downloads?', 'yesno', { def: 'Yes' }],
    ['sizes', 'Download sizes', 'select', { options: [['orig', 'Original only'], ['both', 'Original or web size (2048px)'], ['all', 'Original, 3600px, 2048px or 1024px'], ['web', 'Web size only (2048px)']], def: 'orig' }],
    ['dpin', 'Download PIN (optional)', 'text', { hint: '4 digits. Clients can look, but need the PIN to download' }],
    ['dprice', 'Sell digital photos: price per photo (GH₵, optional)', 'money', { hint: 'Guests pay online (MoMo or card) and can then download those photos. Needs Paystack in Settings. Turn “Allow downloads?” off so only paid photos download.' }],
    ['dall', 'Price for all photos (GH₵, optional)', 'money', { hint: 'A cap: nobody pays more than this' }],
    ['s4', 'Favourites, reviews and prints', 'sect'],
    ['favs', 'Let visitors heart favourites?', 'yesno', { def: 'Yes' }], ['fnotes', 'Let them add notes to favourites?', 'yesno', { def: 'Yes' }],
    ['flimit', 'Favourites limit (optional)', 'num', { hint: 'e.g. 40 photos for the album. Empty = no limit' }],
    ['ask', 'Ask everyone for a rating?', 'yesno', { def: 'Yes' }], ['shop', 'Sell prints and frames here?', 'yesno', { def: 'No', hint: 'Uses your price list in Settings → Prints, frames & photobooks' }],
    ['book', 'Offer photobooks here?', 'yesno', { def: 'No', hint: 'Clients pick a book from your list in Settings and send their favourites as a photobook request (under Print orders)' }],
    ['slide', 'Slideshow button?', 'yesno', { def: 'Yes' }], ['social', 'Share button?', 'yesno', { def: 'Yes' }], ['creel', 'Clients can make a reel?', 'yesno', { def: 'Yes', hint: 'A 🎬 button lets the client make a short video of their photos, ending with your name, to post and tag you. Only shows when downloads are allowed.' }],
    ['s5', 'Photo selection (client chooses photos)', 'sect'],
    ['sel', 'Ask the client to choose photos?', 'yesno', { def: 'No', hint: 'For albums, prints or editing. The client ticks photos, then taps “Send my selection”. The list locks until you reopen it. Selection galleries cannot be downloaded: every photo shows PREVIEW and its file name.' }],
    ['selFor', 'The selection is for', 'select', { options: [['album', 'The album'], ['edit', 'Editing (retouching)'], ['prints', 'Prints and frames'], ['all', 'Album and editing']], def: 'album' }],
    ['selMax', 'Photos included', 'num', { hint: 'e.g. 40. Empty = no limit' }], ['selMin', 'They must choose at least', 'num'],
    ['selExtra', 'Price per extra photo (GH₵)', 'money', { hint: 'Empty = they cannot choose more than the included number' }], ['selDue', 'Choose by (date)', 'date'],
    ['notes', 'Notes (only the team sees)', 'area', { wide: 1 }],
  ],
  order: [
    ['name', 'Customer name', 'text', { req: 1 }], ['phone', 'Phone / WhatsApp', 'tel', { req: 1 }], ['email', 'Email', 'email'],
    ['status', 'Status', 'select', { options: ['New', 'Confirmed', 'Paid', 'Printing', 'Ready', 'Delivered', 'Cancelled'], def: 'New' }],
    ['total', 'Total (GH₵)', 'money'], ['paid', 'Paid so far (GH₵)', 'money'], ['method', 'Payment method', 'list:Payment Methods'], ['ref', 'Payment reference'],
    ['delivery', 'Delivery', 'select', { options: ['Pickup', 'Delivery'], def: 'Pickup' }], ['address', 'Address', 'text', { wide: 1 }], ['due', 'Ready by', 'date'],
    ['notes', 'Customer notes', 'area', { wide: 1 }], ['staffNotes', 'Team notes', 'area', { wide: 1 }],
  ],
  pf: [
    ['type', 'Kind of section', 'select', { req: 1, options: ['intro', 'work', 'client', 'logos', 'cards', 'film', 'table', 'person', 'text', 'approach'], def: 'work', hint: 'intro = top of the page · work = a sector with photos · client = a case study · logos = the client wall · cards = small job cards · film = one film · table = projects list · person = team member · text / approach = words only' }],
    ['title', 'Title', 'text', { req: 1, wide: 1 }], ['label', 'Small label above the title', 'text', { hint: 'e.g. 02 · WASH, or WATERAID GHANA · 2026' }], ['sub', 'Subtitle', 'text', { wide: 1 }],
    ['intro', 'Main text', 'area', { wide: 1 }],
    ['photos', 'Photos (one per line: link | caption)', 'area', { wide: 1, hint: 'A Drive photo link or any image link, then | and the caption. The first photo is the cover. For the logo wall: logo link | Name — TAG' }],
    ['items', 'List (one per line)', 'area', { wide: 1, hint: 'Bullets. Table: Client | Assignment | Focus | Year | Where. Cards: Title | Label | Text. Start a line with ## for a heading' }],
    ['facts', 'Facts (one per line: Label: value)', 'area', { wide: 1, hint: 'e.g. Delivered: Documentary, reel' }],
    ['logo', 'Logo (link)', 'url', { wide: 1 }], ['link', 'Watch / open link (Drive, YouTube…)', 'url', { wide: 1 }],
    ['about', 'Second heading (intro only)', 'text', { wide: 1 }],
    ['order', 'Order', 'num', { def: 500 }], ['show', 'Show on the portfolio?', 'yesno', { def: 'Yes' }],
  ],
  drop: [
    ['title', 'What is this for?', 'text', { req: 1, wide: 1, hint: 'e.g. WaterAid logos and briefs, or Family photos for the memorial video' }], ['client', 'Client (optional)', 'pick', { items: 'client', wide: 1 }],
    ['note', 'Message shown on the upload page', 'area', { wide: 1, ph: 'Please send your logo files, the brief and any photos you want us to use.' }],
    ['expire', 'Link stops working after (optional)', 'date'], ['pin', 'Password (optional)', 'text'], ['status', 'Status', 'select', { options: ['Open', 'Closed'], def: 'Open' }],
  ],
  kit: [
    ['title', 'Brand name', 'text', { req: 1, wide: 1, hint: 'e.g. WaterAid Ghana' }], ['client', 'Client', 'pick', { items: 'client', wide: 1 }],
    ['intro', 'Short introduction', 'area', { wide: 1 }],
    ['logos', 'Logos (one per line: name | Drive or image link)', 'area', { wide: 1, hint: 'e.g. Main logo | https://drive.google.com/file/d/…' }],
    ['colours', 'Colours (one per line: name | #hex | other codes)', 'area', { wide: 1, hint: 'e.g. WaterAid Blue | #00a3e0 | Pantone 299 C' }],
    ['fonts', 'Fonts (one per line: name | where to get it)', 'area', { wide: 1 }],
    ['photos', 'Approved photos (one per line: link | caption)', 'area', { wide: 1 }],
    ['docs', 'Documents (one per line: name | link)', 'area', { wide: 1, hint: 'Brand guide PDF, templates…' }],
    ['rules', 'How to use the brand (dos and don’ts)', 'area', { wide: 1 }],
    ['pin', 'Password (optional)', 'text'], ['show', 'Page is open?', 'yesno', { def: 'Yes' }],
  ],
  vr: [
    ['title', 'Film title', 'text', { req: 1, wide: 1, hint: 'e.g. Safeguarding documentary' }], ['client', 'Client', 'pick', { items: 'client', wide: 1 }], ['job', 'Job', 'pick', { items: 'job', wide: 1 }],
    ['cuts', 'Cuts (one per line: name | link)', 'area', { wide: 1, req: 1, hint: 'Oldest first, newest last, e.g. Cut 1 | https://drive.google.com/file/d/… Use a Drive video shared “Anyone with the link”, a YouTube (unlisted) link or a direct .mp4 link' }],
    ['status', 'Status', 'select', { options: ['Draft', 'In review', 'Changes asked', 'Approved'], def: 'In review', hint: 'Draft = the link does not open yet' }],
    ['dl', 'Let the client download the newest cut?', 'yesno', { def: 'No' }],
    ['vstyle', 'Page style once approved', 'select', { options: [['cinema', 'Cinema (dark, the film first)'], ['clean', 'Clean (white, simple)'], ['review', 'Keep the review page']], def: 'cinema', hint: 'After the client approves, the same link becomes a delivery page in this style' }],
    ['vmsg', 'Message under the film (after approval)', 'area', { wide: 1, hint: 'e.g. Thank you for trusting us with your story.' }],
    ['notes', 'Team notes', 'area', { wide: 1 }],
  ],
  album: [
    ['title', 'Album title', 'text', { req: 1 }], ['cover', 'Cover photo (Drive photo link)', 'url', { wide: 1, hint: 'Share one photo in Drive (Anyone with the link) and paste its link' }], ['link', 'Album link (Drive folder, Pixo, YouTube…)', 'url', { wide: 1 }],
    ['order', 'Order', 'num', { def: 1 }], ['show', 'Show on the portfolio?', 'yesno', { def: 'Yes' }],
    ['tab', 'Website page (kind of shoot)', 'select', { options: WEB_TABS, hint: 'Leave empty to place it by its title' }], ['desc', 'Short description', 'area', { wide: 1 }],
    ['photos', 'Photos (one per line: photo link | caption)', 'area', { wide: 1, hint: 'With photos here the album opens its own page on your portfolio. Leave empty to use the album link instead.' }],
  ],
  payment: [
    ['booking', 'Booking', 'pick', { req: 1, items: 'booking', wide: 1 }], ['date', 'Payment date', 'date', { req: 1 }], ['amount', 'Amount (GH₵)', 'money', { req: 1 }],
    ['method', 'Payment method', 'list:Payment Methods', { def: 'MoMo' }], ['ref', 'Reference / MoMo ID'], ['recv', 'Received by', 'staff'], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  expense: [
    ['date', 'Date', 'date', { req: 1 }], ['amount', 'Amount (GH₵)', 'money', { req: 1 }], ['cat', 'Category', 'list:Expense Categories', { req: 1 }], ['desc', 'Description', 'text', { req: 1 }],
    ['ref', 'For booking / job (optional)', 'pick', { items: 'ref', wide: 1 }], ['paidto', 'Paid to'], ['paidby', 'Paid by', 'staff'], ['method', 'Method', 'list:Payment Methods', { def: 'MoMo' }],
    ['receipt', 'Receipt kept?', 'yesno'], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  task: [
    ['title', 'What needs doing', 'text', { wide: 1, hint: 'e.g. Edit 40 photos from the Mensah wedding' }], ['task', 'Type of task', 'list:Task Types', { req: 1 }],
    ['job', 'Job (optional)', 'pick', { items: 'job', wide: 1 }],
    ['who', 'Lead person', 'staff', { req: 1 }], ['team', 'Also on this task', 'staffs', { wide: 1 }],
    ['start', 'Start date', 'date'], ['due', 'Due date', 'date'], ['dtime', 'Due by (time)', 'time'], ['est', 'Estimated hours', 'num'],
    ['prio', 'Priority', 'list:Priority', { def: 'Normal' }], ['status', 'Status', 'list:Task Status', { def: 'Assigned' }],
    ['approve', 'Needs approval before it counts as done?', 'yesno', { def: 'No' }], ['progress', 'Progress (%)', 'select', { options: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(n => [n, n + '%']), def: 0 }],
    ['loc', 'Location', 'text', { dl: 'jsvenues' }], ['gear', 'Equipment needed', 'text', { wide: 1 }],
    ['desc', 'Instructions', 'area', { wide: 1 }], ['refs', 'Reference links or notes', 'area', { wide: 1, rows: 2 }],
    ['storage', 'Drive / hard drive'], ['link', 'Files / delivery link', 'url'], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  followup: [
    ['client', 'Client', 'pick', { req: 1, items: 'client', wide: 1 }], ['reason', 'Reason', 'list:Follow-up Reasons', { req: 1 }], ['due', 'Due date', 'date', { req: 1 }],
    ['who', 'Assigned to', 'staff'], ['status', 'Status', 'list:Follow-up Status', { def: 'Open' }], ['related', 'Related booking / job'],
    ['summary', 'What has happened so far', 'area', { wide: 1 }], ['msg', 'Suggested message', 'area', { wide: 1 }], ['expect', 'What we hope for', 'text', { wide: 1 }],
    ['response', 'Their response', 'area', { wide: 1 }], ['next', 'Next action', 'text', { wide: 1 }], ['outcome', 'Outcome / notes', 'area', { wide: 1 }],
  ],
  date: [
    ['client', 'Client', 'pick', { req: 1, items: 'client', wide: 1 }], ['occasion', 'Occasion', 'list:Occasions', { req: 1 }], ['person', 'For whom / details'],
    ['date', 'Date', 'date', { req: 1 }], ['repeat', 'Repeats every year?', 'yesno', { def: 'Yes' }], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  equipment: [
    ['name', 'Equipment name', 'text', { req: 1 }], ['cat', 'Category', 'list:Equipment Categories'], ['brand', 'Brand'], ['model', 'Model'], ['serial', 'Serial no.'], ['cond', 'Condition', 'list:Condition', { def: 'Good' }], ['loc', 'Storage location (e.g. Studio cabinet A)'],
    ['rate', 'Rental rate per day (GH₵)', 'money'], ['owned', 'Owned or rented-in', 'select', { options: ['Owned', 'Rented-in'], def: 'Owned' }],
    ['pdate', 'Purchase date', 'date'], ['pcost', 'Purchase cost (GH₵)', 'money'], ['keeper', 'Usual custodian (who keeps it between jobs)', 'staff'],
    ['life', 'Status', 'select', { options: [['', 'In use (worked out automatically)'], 'Missing', 'Retired'], def: '' }], ['photo', 'Photo (Drive photo link)', 'url', { wide: 1 }], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  card: [
    ['type', 'Card type', 'select', { req: 1, options: CARD_TYPES.map(t => t[0]), def: 'SD', hint: 'The card number (SD-001, CFEXPRESS-001…) is made from this' }], ['brand', 'Brand'], ['capacity', 'Capacity', 'text', { hint: 'e.g. 128 GB' }],
    ['camera', 'Usual camera', 'pick', { items: 'equipment', wide: 1 }], ['label', 'Sticker / colour on the card'], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  refund: [
    ['booking', 'Booking', 'pick', { req: 1, items: 'booking', wide: 1 }], ['date', 'Date', 'date', { req: 1 }],
    ['cash', 'Cash returned to the client (GH₵)', 'money'], ['fee', 'Cancellation fee kept (GH₵)', 'money'], ['credit', 'Credit held for a future booking (GH₵)', 'money'],
    ['method', 'Cash returned by', 'list:Payment Methods', { def: 'MoMo' }], ['ref', 'Reference / MoMo ID'], ['reason', 'Reason', 'area', { wide: 1 }],
  ],
  maint: [
    ['equip', 'Equipment', 'pick', { req: 1, items: 'equipment', wide: 1 }], ['date', 'Date', 'date', { req: 1 }],
    ['type', 'Work', 'select', { options: ['Repair', 'Service', 'Sensor clean', 'Calibration', 'Cleaning', 'Inspection', 'Other'], def: 'Repair' }],
    ['status', 'Status', 'select', { options: ['In maintenance', 'Done'], def: 'In maintenance' }], ['who', 'Done by (person or repair shop)'],
    ['cost', 'Cost (GH₵)', 'money'], ['back', 'Expected back', 'date'], ['notes', 'What was wrong and what was done', 'area', { wide: 1 }],
  ],
  checkout: [
    ['equip', 'Equipment', 'pick', { req: 1, items: 'equipment', wide: 1 }], ['use', 'Used for', 'list:Equipment Use', { def: 'Job' }], ['ref', 'Booking / job / renter details'],
    ['who', 'With (staff)', 'staff'], ['out', 'Out date', 'date', { req: 1 }], ['due', 'Due back', 'date', { req: 1 }],
    ['returned', 'Returned?', 'yesno', { def: 'No' }], ['retdate', 'Actual return', 'date'], ['retcond', 'Condition on return', 'list:Condition'], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  appt: [
    ['date', 'Date', 'date', { req: 1 }], ['time', 'Time', 'time'], ['type', 'Type', 'list:Appointment Types', { def: 'Client Meeting' }], ['title', 'Title / purpose', 'text', { req: 1 }],
    ['client', 'Client (optional)', 'pick', { items: 'client', wide: 1 }], ['staff', 'Staff', 'staff'], ['loc', 'Location', 'text', { dl: 'jsvenues' }], ['status', 'Status', 'list:Appointment Status', { def: 'Scheduled' }], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
  coupon: [
    ['ccode', 'Code clients type', 'text', { req: 1, hint: 'e.g. XMAS10. Not case sensitive' }], ['type', 'Discount', 'select', { options: [['pct', 'Percentage (%)'], ['amt', 'Fixed amount (GH₵)']], def: 'pct', req: 1 }],
    ['value', 'How much (% or GH₵)', 'num', { req: 1 }], ['where', 'Can be used on', 'select', { options: [['all', 'Bookings and prints'], ['booking', 'Bookings only'], ['prints', 'Print orders only']], def: 'all' }],
    ['min', 'Minimum total (GH₵, optional)', 'money'], ['expires', 'Last day it works (optional)', 'date'], ['max', 'How many times it can be used (optional)', 'num'], ['uses', 'Used so far', 'num', { def: 0 }],
    ['active', 'Active?', 'yesno', { def: 'Yes' }], ['notes', 'Notes (only the team sees)', 'area', { wide: 1 }],
  ],
  rate: [
    ['cat', 'Category', 'text', { req: 1 }], ['name', 'Package name (shown in the list)', 'text', { req: 1 }], ['price', 'Price (GH₵)', 'money', { req: 1 }], ['unit', 'Unit', 'text', { def: 'per session' }],
    ['incl', "What's included", 'area', { wide: 1 }], ['active', 'Use on rate cards and price suggestions', 'yesno', { def: 'Yes' }],
    ['ctype', 'Only for this kind of client', 'list:Client Types', { hint: 'Empty = everyone. To give, say, Corporate clients their own price for a rate card item, open the item and press “Price for a client type”.' }], ['photo', 'Photo link for the price page (optional)', 'url', { wide: 1 }], ['notes', 'Notes', 'area', { wide: 1 }],
  ],
};
export const isDate = okDate;
