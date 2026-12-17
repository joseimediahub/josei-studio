// The business at a glance (dashboard) and period reports (daily, weekly, monthly, custom) with the same figures.
import { LIVE, EARLY, JOB_DONE, LEAD_OPEN, okDate, addDays, equipStatus, totals, num } from './logic.js';
import { taskDone, people } from './tasks.js';

const day = iso => String(iso || '').slice(0, 10);
const inR = (d, from, to) => { const x = day(d); return okDate(x) && x >= from && x <= to; };
const crew = b => { const p = b.plan || {}; return [p.lead, p.asst, p.videog, p.drone, ...(Array.isArray(p.live) ? p.live : [p.live]), b.staff].filter(Boolean); };
const ACTIVE_CARD = ['Assigned to Event', 'In Use'], WAIT_CARD = ['Returned with Files', 'Awaiting Transfer', 'Files Transferred', 'Backup Completed', 'Backup Verified', 'Approved for Formatting'], FREE_CARD = ['Available', 'Formatted and Available'];
const jobDue = j => j.due || j.ddue || '';

/**
 * D: { bookings, jobs, tasks, staff (active names), equipment, checkouts, maints, cards, galleries, gstats, wstats, clients, waconvs, followups, payments, expenses }
 * Returns the ten dashboard tiles with their numbers.
 */
export function glance(D, t) {
  const g = k => D[k] || [];
  const bks = g('bookings').filter(b => !['Cancelled', 'Lost'].includes(b.status));
  const todayEv = bks.filter(b => b.sdate === t && (LIVE.includes(b.status) || b.status === 'Awaiting Deposit'));
  const onDuty = new Set(todayEv.flatMap(crew));
  const openT = g('tasks').filter(x => !taskDone(x));
  const busy = new Set(openT.flatMap(people));
  const staff = g('staff');
  const eqS = g('equipment').map(e => ({ e, s: equipStatus(e, g('checkouts'), t, g('maints')) }));
  const missing = g('checkouts').filter(c => c.lost === 'Yes' || c.missing).length + g('equipment').filter(e => /missing|lost|stolen/i.test(e.cond || e.status || '')).length;
  const damaged = eqS.filter(x => x.s.state === 'repair').length + g('checkouts').filter(c => c.returned === 'Yes' && /damag/i.test(String(c.inCond || c.cond || c.condIn || ''))).length;
  const cards = g('cards').filter(c => c.status !== 'Retired');
  const gals = g('galleries'), activeG = gals.filter(x => x.pub !== 'No' && (!x.expire || x.expire >= t));
  const selDone = g('gstats').filter(s => Object.values(s.fav || {}).some(p => p && p.sent && day(p.sent) >= addDays(t, -30))).length;
  const w7 = g('wstats').filter(w => w.day >= addDays(t, -6) && w.day <= t);
  const leads = g('clients').filter(c => c.leadAt);
  const openLeads = leads.filter(c => LEAD_OPEN.includes(c.stage || 'New Lead'));
  const mon = t.slice(0, 7);
  const newLeads = leads.filter(c => day(c.leadAt).slice(0, 7) === mon);
  const wonMonth = bks.filter(b => LIVE.includes(b.status) && day(b.edate || b.sdate).slice(0, 7) === mon);
  const enqMonth = bks.filter(b => day(b.edate).slice(0, 7) === mon);
  const openJobs = g('jobs').filter(j => !JOB_DONE.includes(j.status));
  const soon = openJobs.filter(j => okDate(jobDue(j)) && jobDue(j) >= t && jobDue(j) <= addDays(t, 7));
  const late = openJobs.filter(j => okDate(jobDue(j)) && jobDue(j) < t);
  return [
    { k: 'staff', go: 'planner', title: 'Staff', main: [staff.filter(n => !onDuty.has(n)).length, 'available today'], more: [[onDuty.size, 'on duty'], [staff.filter(n => busy.has(n)).length, 'with open tasks']] },
    { k: 'tasks', go: 'mytasks', title: 'Tasks', main: [openT.length, 'pending'], more: [[g('tasks').filter(x => taskDone(x) && inR(x.done || x.updated, addDays(t, -6), t)).length, 'done this week'], [openT.filter(x => okDate(x.due) && x.due < t).length, 'overdue', 'bad']] },
    { k: 'events', go: 'calendar', title: 'Events', main: [todayEv.length, 'today'], more: [[bks.filter(b => LIVE.includes(b.status) && b.sdate > t && b.sdate <= addDays(t, 14)).length, 'in the next 14 days'], [bks.filter(b => EARLY.includes(b.status)).length, 'enquiries open']] },
    { k: 'equipment', go: 'equipment', title: 'Equipment', main: [eqS.filter(x => x.s.free).length, 'available'], more: [[eqS.filter(x => ['out', 'overdue'].includes(x.s.state)).length, 'checked out'], [damaged, 'damaged / in repair', damaged ? 'bad' : ''], [missing, 'missing', missing ? 'bad' : '']] },
    { k: 'cards', go: 'cards', title: 'Memory cards', main: [cards.filter(c => ACTIVE_CARD.includes(c.status)).length, 'in use'], more: [[cards.filter(c => WAIT_CARD.includes(c.status)).length, 'awaiting backup / approval', 'warn'], [cards.filter(c => FREE_CARD.includes(c.status || 'Available')).length, 'ready to use']] },
    { k: 'gallery', go: 'gallery', title: 'Galleries', main: [activeG.length, 'active'], more: [[selDone, 'selections finished (30 days)'], [activeG.filter(x => x.expire && x.expire <= addDays(t, 7)).length, 'closing this week']] },
    { k: 'web', go: 'web', title: 'Website', main: [w7.reduce((a, w) => a + (+w.visits || 0), 0), 'visits this week'], more: [[leads.filter(c => inR(c.leadAt, addDays(t, -6), t) && c.leadSrc !== 'WhatsApp').length, 'enquiries this week'], [openLeads.length, 'potential clients']] },
    { k: 'wa', go: 'whatsapp', title: 'WhatsApp', main: [g('waconvs').reduce((a, c) => a + (+c.unread || 0), 0), 'unread messages'], more: [[g('waconvs').filter(c => +c.unread).length, 'chats waiting'], [g('followups').filter(f => f.status !== 'Done' && okDate(f.due) && f.due <= t).length, 'follow-ups due']] },
    { k: 'sales', go: 'leads', title: 'Sales', main: [newLeads.length, 'new leads this month'], more: [[wonMonth.length, 'bookings confirmed'], [enqMonth.length ? Math.round(wonMonth.length / enqMonth.length * 100) + '%' : '—', 'enquiries won']] },
    { k: 'deliveries', go: 'work', title: 'Deliveries', main: [openJobs.length, 'jobs being edited'], more: [[soon.length, 'due in 7 days'], [late.length, 'late', late.length ? 'bad' : '']] },
  ];
}

/** A report for any period: sections of [label, value] rows plus detail tables, ready for the screen, PDF and Excel. */
export function periodReport(D, from, to, { money = false, clientName = () => '' } = {}) {
  const g = k => D[k] || [];
  const bks = g('bookings');
  const madeIn = bks.filter(b => inR(b.edate, from, to));
  const won = madeIn.filter(b => LIVE.includes(b.status));
  const held = bks.filter(b => inR(b.sdate, from, to) && LIVE.includes(b.status)).sort((a, b) => a.sdate.localeCompare(b.sdate));
  const leads = g('clients').filter(c => inR(c.leadAt, from, to));
  const bySrc = {}; leads.forEach(c => { bySrc[c.leadSrc || 'Other'] = (bySrc[c.leadSrc || 'Other'] || 0) + 1; });
  const tasks = g('tasks');
  const tDone = tasks.filter(x => taskDone(x) && inR(x.done || x.updated, from, to));
  const tNew = tasks.filter(x => inR(x.created || x.given || (x.log && x.log[0] && x.log[0].at), from, to));
  const tOver = tasks.filter(x => !taskDone(x) && okDate(x.due) && x.due <= to && x.due >= from);
  const jobs = g('jobs');
  const delivered = jobs.filter(j => inR(j.delivered || j.dset, from, to));
  const dueIn = jobs.filter(j => inR(jobDue(j), from, to));
  const lateDel = delivered.filter(j => okDate(jobDue(j)) && day(j.delivered || j.dset) > jobDue(j));
  const cos = g('checkouts').filter(c => inR(c.out, from, to));
  const moves = g('moves').filter(m => inR(m.at || m.date, from, to));
  const cardsUsed = g('cards').filter(c => Object.values(c.use || {}).some(u => inR(u && (u.at || u.date), from, to)) || (c.log || []).some(l => inR(l.at, from, to)));
  const galNew = g('galleries').filter(x => inR(x.date || x.created, from, to));
  const sels = g('gstats').flatMap(s => Object.values(s.fav || {}).filter(p => p && inR(p.sent, from, to)));
  const ws = g('wstats').filter(w => w.day >= from && w.day <= to);
  const visits = ws.reduce((a, w) => a + (+w.visits || 0), 0), views = ws.reduce((a, w) => a + (+w.views || 0), 0);
  const reviews = g('reviews').filter(r => inR(r.date || r.at, from, to));
  const avg = reviews.length ? (reviews.reduce((a, r) => a + num(r.stars || r.rating), 0) / reviews.length).toFixed(1) : '—';
  const S = [
    { title: 'Sales', rows: [['New leads', leads.length], ...Object.entries(bySrc).sort((a, b) => b[1] - a[1]).map(([k, v]) => ['  from ' + k, v]), ['Enquiries and bookings made', madeIn.length], ['Of those, confirmed', won.length], ['Conversion', madeIn.length ? Math.round(won.length / madeIn.length * 100) + '%' : '—']] },
    { title: 'Events', rows: [['Events held', held.length]], table: { head: ['Date', 'Booking', 'Client', 'What'], rows: held.map(b => [b.sdate, b.code || '', clientName(b.client), b.etype || b.service || '']) } },
    { title: 'Tasks', rows: [['Tasks given', tNew.length], ['Tasks completed', tDone.length], ['Due in this period and still open', tOver.length]] },
    { title: 'Deliveries', rows: [['Jobs delivered', delivered.length], ['Of those, late', lateDel.length], ['Jobs due in this period', dueIn.length]] },
    { title: 'Equipment and memory cards', rows: [['Gear check-outs', cos.length], ['Gear movements', moves.length], ['Memory cards used', cardsUsed.length]] },
    { title: 'Galleries and website', rows: [['Galleries made', galNew.length], ['Client selections finished', sels.length], ['Website visits', visits], ['Pages viewed', views], ['Reviews received', reviews.length], ['Average stars', avg]] },
  ];
  if (money) {
    const tt = totals(from, to, g('payments'), g('expenses'));
    const pays = g('payments').filter(p => inR(p.date, from, to)), exps = g('expenses').filter(e => inR(e.date, from, to));
    const byCat = {}; exps.forEach(e => { byCat[e.cat || 'Other'] = (byCat[e.cat || 'Other'] || 0) + num(e.amount); });
    S.push({ title: 'Money (GH₵)', rows: [['Money in', tt.rev, 'money'], ['Spent', tt.exp, 'money'], ['Profit', tt.profit, 'money'], ['Payments received', pays.length], ...Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => ['  spent on ' + k, v, 'money'])],
      table: { head: ['Date', 'Payment', 'Client', 'Method', 'GH₵'], rows: pays.sort((a, b) => a.date.localeCompare(b.date)).map(p => [p.date, p.code || '', clientName(p.client), p.method || '', num(p.amount)]) } });
  }
  return S;
}
/** The usual periods, ending today. */
export function periodOf(kind, t, from = '', to = '') {
  const d = new Date(t + 'T12:00:00');
  if (kind === 'day') return [t, t, 'Today'];
  if (kind === 'yesterday') { const y = addDays(t, -1); return [y, y, 'Yesterday']; }
  if (kind === 'week') { const mon = addDays(t, -((d.getDay() + 6) % 7)); return [mon, addDays(mon, 6), 'This week']; }
  if (kind === 'lastweek') { const mon = addDays(t, -((d.getDay() + 6) % 7) - 7); return [mon, addDays(mon, 6), 'Last week']; }
  if (kind === 'month') return [t.slice(0, 7) + '-01', addDays(addDays(t.slice(0, 7) + '-01', 31).slice(0, 7) + '-01', -1), 'This month'];
  if (kind === 'lastmonth') { const first = addDays(t.slice(0, 7) + '-01', -1).slice(0, 7) + '-01'; return [first, addDays(t.slice(0, 7) + '-01', -1), 'Last month']; }
  if (kind === 'year') return [t.slice(0, 4) + '-01-01', t.slice(0, 4) + '-12-31', 'This year'];
  return [okDate(from) ? from : t, okDate(to) ? to : t, 'Custom'];
}
