import { describe, it, expect } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { glance, periodReport, periodOf } from '../src/overview.js';
import { makeXlsx } from '../src/xlsx.js';

const t = '2026-12-17';
const D = {
  staff: ['George', 'Maxwell', 'Ama'],
  bookings: [
    { id: 'b1', code: 'BK-1', client: 'c1', status: 'Confirmed', sdate: t, edate: '2026-12-02', plan: { lead: 'Maxwell' } },
    { id: 'b2', code: 'BK-2', client: 'c2', status: 'New Enquiry', sdate: '2026-12-28', edate: '2026-12-10' },
    { id: 'b3', code: 'BK-3', client: 'c1', status: 'Confirmed', sdate: '2026-12-24', edate: '2026-12-11' },
  ],
  tasks: [{ who: 'Ama', status: 'In Progress', due: '2026-12-15' }, { who: 'George', status: 'Completed', done: '2026-12-16' }],
  jobs: [{ status: 'Editing', due: '2026-12-20' }, { status: 'Editing', due: '2026-12-10' }, { status: 'Delivered', delivered: '2026-12-05', due: '2026-12-04' }],
  equipment: [{ id: 'e1' }, { id: 'e2', cond: 'Needs Repair' }, { id: 'e3' }],
  checkouts: [{ equip: 'e3', out: '2026-12-16', due: '2026-12-18', returned: 'No' }],
  cards: [{ status: 'In Use' }, { status: 'Returned with Files' }, { status: 'Available' }, {}],
  galleries: [{ pub: 'Yes', expire: '2026-12-20', date: '2026-12-01' }, { pub: 'No' }],
  gstats: [{ fav: { v1: { sent: '2026-12-12T10:00:00Z' } } }],
  wstats: [{ day: '2026-12-16', visits: 30, views: 80 }, { day: '2026-11-01', visits: 99 }],
  clients: [{ leadAt: '2026-12-03T09:00:00Z', stage: 'New Lead', leadSrc: 'Website' }, { leadAt: '2026-12-09T09:00:00Z', stage: 'Contacted', leadSrc: 'WhatsApp' }],
  waconvs: [{ unread: 3 }, { unread: 0 }],
  followups: [{ due: '2026-12-17', status: 'Open' }],
  payments: [{ date: '2026-12-05', amount: 1500, client: 'c1', code: 'RC-1' }], expenses: [{ date: '2026-12-06', amount: 300, cat: 'Transport' }],
};
const tile = k => glance(D, t).find(x => x.k === k);

describe('business at a glance', () => {
  it('counts staff, tasks, events', () => {
    expect(tile('staff').main[0]).toBe(2); // Maxwell is on duty
    expect(tile('tasks').main[0]).toBe(1);
    expect(tile('tasks').more[1][0]).toBe(1); // overdue
    expect(tile('events').main[0]).toBe(1);
    expect(tile('events').more[0][0]).toBe(1);
  });
  it('counts gear, cards, galleries, website, WhatsApp, sales, deliveries', () => {
    expect(tile('equipment').main[0]).toBe(1);
    expect(tile('equipment').more[0][0]).toBe(1);
    expect(tile('equipment').more[1][0]).toBe(1);
    expect(tile('cards').main[0]).toBe(1);
    expect(tile('cards').more[0][0]).toBe(1);
    expect(tile('cards').more[1][0]).toBe(2);
    expect(tile('gallery').main[0]).toBe(1);
    expect(tile('gallery').more[0][0]).toBe(1);
    expect(tile('web').main[0]).toBe(30);
    expect(tile('wa').main[0]).toBe(3);
    expect(tile('wa').more[1][0]).toBe(1);
    expect(tile('sales').main[0]).toBe(2);
    expect(tile('sales').more[1][0]).toBe('67%');
    expect(tile('deliveries').main[0]).toBe(2);
    expect(tile('deliveries').more[1][0]).toBe(1);
  });
});
describe('period reports', () => {
  it('works out the usual periods', () => {
    expect(periodOf('week', t)).toEqual(['2026-12-14', '2026-12-20', 'This week']);
    expect(periodOf('month', t)).toEqual(['2026-12-01', '2026-12-31', 'This month']);
    expect(periodOf('lastmonth', t)).toEqual(['2026-11-01', '2026-11-30', 'Last month']);
    expect(periodOf('custom', t, '2026-01-01', '2026-02-01')).toEqual(['2026-01-01', '2026-02-01', 'Custom']);
  });
  it('reports a month, with money only when allowed', () => {
    const S = periodReport(D, '2026-12-01', '2026-12-31', { money: true, clientName: id => ({ c1: 'Ama' })[id] || '' });
    const v = (title, label) => S.find(s => s.title.startsWith(title)).rows.find(r => r[0] === label)[1];
    expect(v('Sales', 'New leads')).toBe(2);
    expect(v('Sales', 'Conversion')).toBe('67%');
    expect(v('Events', 'Events held')).toBe(2);
    expect(v('Deliveries', 'Of those, late')).toBe(1);
    expect(v('Galleries', 'Website visits')).toBe(30);
    expect(v('Money', 'Profit')).toBe(1200);
    expect(S.find(s => s.title === 'Events').table.rows[0]).toEqual(['2026-12-17', 'BK-1', 'Ama', '']);
    expect(periodReport(D, '2026-12-01', '2026-12-31').some(s => s.title.startsWith('Money'))).toBe(false);
  });
});
describe('Excel file', () => {
  it('is a valid workbook with numbers kept as numbers', () => {
    const f = unzipSync(makeXlsx([{ name: 'Summary', rows: [['Sales'], ['Money in', 1500], ['Note', 'A & B <ok>']], bold: [0] }, { name: 'Summary', rows: [['x']] }]));
    expect(Object.keys(f)).toContain('xl/worksheets/sheet2.xml');
    const s1 = strFromU8(f['xl/worksheets/sheet1.xml']);
    expect(s1).toContain('<c r="B2"><v>1500</v></c>');
    expect(s1).toContain('A &amp; B &lt;ok&gt;');
    expect(strFromU8(f['xl/workbook.xml'])).toContain('name="Summary 2"');
  });
});
