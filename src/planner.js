// The weekend planner: who is doing what at each event, when they report and leave, what gear goes,
// and the clashes (one person or one camera in two places at once). The plan lives on the booking (b.plan).
import { addDays, okDate } from './logic.js';

export const ROLES = [['lead', 'Lead photographer'], ['asst', 'Assistant photographer'], ['videog', 'Videographer'], ['drone', 'Drone pilot'], ['live', 'Livestream team']];
export const roleName = k => (ROLES.find(r => r[0] === k) || [k, k])[1];

/** Friday, Saturday and Sunday of the weekend coming (or this one, from Friday to Sunday). */
export function weekendOf(day) {
  const dow = new Date(day + 'T12:00').getDay(); // 0 Sun … 6 Sat
  const fri = dow === 5 ? day : dow === 6 ? addDays(day, -1) : dow === 0 ? addDays(day, -2) : addDays(day, 5 - dow);
  return [fri, addDays(fri, 1), addDays(fri, 2)];
}

/** Everyone on an event with their role: [{ name, role }]. */
export function crewOf(plan = {}) {
  const out = [];
  for (const [k] of ROLES) {
    const v = plan[k];
    for (const n of Array.isArray(v) ? v : [v]) if (n && !out.some(x => x.name === n)) out.push({ name: n, role: k });
  }
  return out;
}

const mins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
/** When the crew is busy: from reporting (or departure, or start) to the end; the whole day when no times are known. */
export function busySpan(b) {
  const p = b.plan || {};
  const from = [p.report, p.depart, b.stime].map(mins).find(x => x !== null) ?? null;
  const to = mins(b.etime);
  const f = from ?? 0, t = to !== null && to > f ? to : from !== null ? Math.min(f + 8 * 60, 24 * 60) : 24 * 60;
  return [f, t + 60]; // an hour to pack up and get back
}
const overlap = (a, b) => a[0] < b[1] && b[0] < a[1];

/**
 * Clashes among planned events and appointments.
 * events: bookings with plan; appts: [{ id, date, time, staff, title }].
 * Returns [{ kind: 'staff'|'gear', who|gear, a, b }] (a/b are ids).
 */
export function planClashes(events, appts = []) {
  const out = [];
  const ev = events.filter(b => okDate(b.sdate)).map(b => ({ id: b.id, date: b.sdate, span: busySpan(b), crew: crewOf(b.plan).map(c => c.name), gear: (b.plan && b.plan.gear) || [] }));
  for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length; j++) {
    const A = ev[i], B = ev[j];
    if (A.date !== B.date) continue;
    if (overlap(A.span, B.span)) A.crew.filter(n => B.crew.includes(n)).forEach(n => out.push({ kind: 'staff', who: n, a: A.id, b: B.id }));
    A.gear.filter(g => B.gear.includes(g)).forEach(g => out.push({ kind: 'gear', gear: g, a: A.id, b: B.id })); // gear is out for the day
  }
  for (const a of appts) {
    if (!a.staff || !okDate(a.date) || ['Cancelled', 'Done', 'Completed'].includes(a.status)) continue;
    const t = mins(a.time), span = t === null ? [0, 1440] : [t, t + 60];
    ev.filter(e => e.date === a.date && e.crew.includes(a.staff) && overlap(e.span, span)).forEach(e => out.push({ kind: 'staff', who: a.staff, a: e.id, b: a.id, appt: true }));
  }
  return out;
}

const hm = t => (t ? String(t).slice(0, 5) : '');
const longDay = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
/**
 * The duty roster as plain text for WhatsApp or email.
 * rows: [{ b, client, phone, gearNames:[] , map }] sorted by date and time.
 */
export function rosterText(rows, { title = 'Duty roster', biz = '' } = {}) {
  const lines = [`*${title}*${biz ? ' · ' + biz : ''}`];
  let day = '';
  for (const r of rows) {
    const b = r.b, p = b.plan || {};
    if (b.sdate !== day) { day = b.sdate; lines.push('', `📅 *${longDay(day)}*`); }
    lines.push(`\n▪️ *${r.name || b.service || 'Event'}*${r.client ? ' · ' + r.client : ''}`);
    const times = [p.report && `report ${hm(p.report)}`, p.depart && `leave ${hm(p.depart)}`, b.stime && `starts ${hm(b.stime)}${b.etime ? '–' + hm(b.etime) : ''}`].filter(Boolean).join(' · ');
    if (times) lines.push('⏰ ' + times);
    if (b.loc) lines.push('📍 ' + b.loc + (r.map ? ' ' + r.map : ''));
    for (const c of crewOf(p)) lines.push(`👤 ${roleName(c.role)}: ${c.name}`);
    if (r.gearNames && r.gearNames.length) lines.push('🎒 ' + r.gearNames.join(', '));
    if (p.transport) lines.push('🚐 ' + p.transport);
    if (p.instr) lines.push('📝 ' + p.instr);
    if (p.deliver) lines.push('📦 ' + p.deliver);
    if (r.phone) lines.push('📞 Client: ' + r.phone);
  }
  return lines.join('\n');
}

/** Each person's duties: { name: [{ id, date, role, report, event }] }. */
export function dutiesByPerson(rows) {
  const out = {};
  for (const r of rows) for (const c of crewOf(r.b.plan)) (out[c.name] = out[c.name] || []).push({ id: r.b.id, date: r.b.sdate, role: c.role, report: (r.b.plan || {}).report || r.b.stime || '', event: r.name });
  return out;
}
