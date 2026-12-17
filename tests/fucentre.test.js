import { describe, it, expect } from 'vitest';
import { crmOf, fuToday, fuStats, occasionsOf } from '../src/logic.js';

const t = '2026-12-17';
const row = (c, st = {}, owedNow = 0, conv = null) => ({ c, st, owedNow, x: crmOf(c, { st, owedNow, conv, today: t }) });
const hot = row({ id: 'h', name: 'Akosua', stage: 'Quotation Sent', leadAt: '2026-12-10T09:00:00Z', edate: '2027-02-14', sig: { avail: '2026-12-13T09:00:00Z', pay: '2026-12-13T10:00:00Z' } });
const fresh = row({ id: 'n', name: 'New', stage: 'New Lead', leadAt: '2026-12-17T08:00:00Z', interest: 'Birthday shoot' });
const owes = row({ id: 'o', name: 'Efua' }, { jobs: 1, spent: 1000, lastContact: '2026-12-01', lastJob: '2026-12-01' }, 800);
const bday = row({ id: 'b', name: 'Ama', bday: '1990-12-20', updates: 'Yes' }, { jobs: 1, spent: 500, lastContact: '2026-11-30' });
const noGreet = row({ id: 'g', name: 'Kwesi', bday: '1990-12-20' }, { jobs: 1, spent: 500, lastContact: '2026-11-30' });
const stop = row({ id: 's', name: 'Yaw', updates: 'No', stage: 'New Lead', leadAt: '2026-12-17T08:00:00Z' });
const snoozed = row({ id: 'z', name: 'Zed', stage: 'Interested', leadAt: '2026-12-01T08:00:00Z', snooze: '2026-12-20' });
const dorm = [1, 2, 3, 4, 5, 6, 7].map(i => row({ id: 'd' + i, name: 'D' + i }, { jobs: 1, spent: i * 100, lastContact: '2026-01-01', lastJob: '2026-01-01' }));
const list = [hot, fresh, owes, bday, noGreet, stop, snoozed, ...dorm];

describe('today’s follow-ups', () => {
  const fu = [{ id: 'f1', client: 'o', reason: 'Payment follow-up', due: '2026-12-15', status: 'Open', who: 'Maxwell' }];
  const convs = [{ client: 'b', lastDir: 'in', lastIn: '2026-12-16T10:00:00Z', last: 'Hello, are you free?' }];
  const items = fuToday(list, { followups: fu, convs, today: t });
  const of = id => items.find(i => i.id === id);
  it('puts each person once, under the most urgent reason', () => {
    expect(of('o').kind).toBe('fu'); expect(of('o').overdue).toBe(true); expect(of('o').who).toBe('Maxwell');
    expect(of('o').more.join()).toContain('Owes GH₵ 800');
    expect(of('b').kind).toBe('wa'); expect(of('b').more.join()).toContain('Birthday in 3 days');
    expect(of('n').kind).toBe('new'); expect(of('h').kind).toBe('hot');
    expect(items[0].kind).toBe('fu');
  });
  it('leaves out Do Not Contact, snoozed people and greetings without consent', () => {
    expect(of('s')).toBeUndefined(); expect(of('z')).toBeUndefined(); expect(of('g')).toBeUndefined();
  });
  it('adds only a few dormant clients a day, best customers first', () => {
    const d = items.filter(i => i.kind === 'dormant').map(i => i.id);
    expect(d).toEqual(['d7', 'd6', 'd5', 'd4', 'd3']);
  });
});
describe('Follow-Up Centre figures', () => {
  it('keeps estimates apart from recovered money', () => {
    const bookings = [{ id: 'bk1', client: 'o', status: 'Confirmed', edate: '2026-12-05' }, { id: 'bk2', client: 'h', status: 'Confirmed', edate: '2026-12-16' }, { id: 'bk3', client: 'b', status: 'Confirmed', edate: '2026-12-16' }];
    const payments = [{ booking: 'bk1', amount: 500, date: '2026-12-06' }, { booking: 'bk2', amount: 300, date: '2026-11-20' }, { booking: 'bk3', amount: 999, date: '2026-12-16' }];
    const followups = [{ client: 'o', status: 'Done', done: '2026-12-01' }, { client: 'x', status: 'Open', due: '2026-12-10' }];
    const won = { ...hot, c: { ...hot.c, won: { booking: 'bk2' } } };
    const S = fuStats([won, fresh, owes, bday, stop, ...dorm], { followups, bookings, payments, today: t, avgJob: 2000 });
    expect(S.recovered).toBe(800); expect(S.recoveredMonth).toBe(500); expect(S.recoveredBookings).toBe(2);
    expect(S.overdue).toBe(1); expect(S.owed).toBe(800); expect(S.dormant).toBe(7);
    expect(S.estLeads).toBe(Math.round(2000 * fresh.x.score / 100)); // the quoted lead counts under quotes, not here
    expect(S.newEnq).toBe(3); // a week back, including the Do Not Contact one
  });
  it('finds the next birthday, also across the new year', () => {
    expect(occasionsOf({ bday: '1990-01-05', wed: '2010-12-25' }, t, 30).map(o => [o.k, o.date])).toEqual([['bday', '2027-01-05'], ['wed', '2026-12-25']]);
    expect(occasionsOf({ bday: '1992-02-29' }, t, 400)[0].date).toBe('2027-02-28');
  });
});
