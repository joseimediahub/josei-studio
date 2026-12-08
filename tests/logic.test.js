import { describe, it, expect } from 'vitest';
import { bookingMoney, nextStep, dueState, jobDue, nextYearly, specialDays, clientStats, nextCode, checkoutState, clashes, rentalCharge, equipStatus, monthByMonth, waLink, findByPhone, fill } from '../src/logic.js';

const T = '2026-12-08';
const S = { depositPct: 0.7, turnaround: 14, express48: 100, express24: 200, vipAt: 5000 };
const rates = [{ name: 'Photoshoot: Essential', price: 350 }, { name: 'Photoshoot: Signature', price: 700 }];

describe('bookings', () => {
  it('adds up the quote, deposit and balance like the sheet', () => {
    const b = { id: 'b1', package: 'Photoshoot: Essential', extras: 100, status: 'Completed' };
    const m = bookingMoney(b, { rates, payments: [], S });
    expect([m.total, m.depReq, m.balance, m.pstat]).toEqual([450, 315, 450, 'Unpaid']);
  });
  it('counts payments and express editing', () => {
    const b = { id: 'b2', package: 'Photoshoot: Signature', express: '48h', depp: 50 };
    const m = bookingMoney(b, { rates, payments: [{ booking: 'b2', amount: 400 }], S });
    expect([m.total, m.depReq, m.paid, m.balance, m.pstat]).toEqual([800, 400, 400, 400, 'Deposit Paid']);
  });
  it('overpaid shows paid in full with a negative balance', () => {
    const m = bookingMoney({ id: 'b3', package: 'Photoshoot: Essential' }, { rates, payments: [{ booking: 'b3', amount: 400 }], S });
    expect([m.pstat, m.balance]).toEqual(['Paid in Full', -50]);
  });
  it('tells you the next step', () => {
    expect(nextStep({ status: 'Quote Sent', edate: '2026-12-01' }, {}, T)).toBe('Follow up the quote');
    expect(nextStep({ status: 'Completed' }, { balance: 50 }, T)).toBe('Collect the balance');
  });
  it('makes the next code', () => {
    expect(nextCode([{ code: 'BK-0008' }, { code: 'BK-0002' }], 'BK-')).toBe('BK-0009');
    expect(nextCode([], 'EQ-', 3)).toBe('EQ-001');
  });
});

describe('due dates', () => {
  it('labels overdue, today, soon', () => {
    expect(dueState('2026-12-05', false, T)[0]).toBe('overdue');
    expect(dueState(T, false, T)[0]).toBe('today');
    expect(dueState('2026-12-10', false, T)[1]).toBe('Due in 2 days');
    expect(dueState('2026-12-10', true, T)[0]).toBe('done');
  });
  it('delivery is due 14 days after the shoot unless set', () => {
    expect(jobDue({}, { sdate: '2026-12-01' }, S)).toBe('2026-12-15');
    expect(jobDue({}, { sdate: '2026-12-01', express: '24h' }, S)).toBe('2026-12-02');
    expect(jobDue({ dset: '2026-12-20' }, { sdate: '2026-12-01' }, S)).toBe('2026-12-20');
  });
});

describe('client care', () => {
  it('finds the next birthday', () => {
    expect(nextYearly('2001-09-24', T)).toBe('2027-09-24');
    expect(nextYearly('1990-12-25', T)).toBe('2026-12-25');
    expect(nextYearly('2000-02-29', '2027-01-01')).toBe('2027-02-28');
  });
  it('lists birthdays and dates within 30 days', () => {
    const cl = [{ id: 'c1', name: 'Ama', bday: '1995-12-20' }, { id: 'c2', name: 'Kofi', bday: '1995-06-01' }, { id: 'c3', name: 'Off', bday: '1995-12-09', active: 'Inactive' }];
    const r = specialDays(cl, [{ client: 'c2', occasion: 'Graduation', date: '2026-12-12', repeat: 'No' }], T, 30);
    expect(r.map(x => [x.client.name, x.occasion, x.days])).toEqual([['Kofi', 'Graduation', 4], ['Ama', 'Birthday', 12]]);
  });
  it('works out tiers and what is owed', () => {
    const c = { id: 'c1', added: '2026-09-23' };
    const bookings = [{ id: 'b1', client: 'c1', package: 'Photoshoot: Essential', status: 'Completed', sdate: '2026-10-01' }];
    const s = clientStats(c, { bookings, jobs: [{ booking: 'b1', status: 'Delivered' }], payments: [{ booking: 'b1', amount: 100 }], rates, S }, T);
    expect([s.tier, s.spent, s.owed, s.lastJob]).toEqual(['New Client', 100, 250, '2026-10-01']);
  });
  it('matches clients by phone and builds WhatsApp links', () => {
    expect(findByPhone([{ phone: '0245807592' }], '+233 24 580 7592')).toBeTruthy();
    expect(waLink('0245807592', 'Hi Janet')).toBe('https://wa.me/233245807592?text=Hi%20Janet');
    expect(fill('Happy Birthday {name}!', { name: 'Lamisi' })).toBe('Happy Birthday Lamisi!');
  });
});

describe('equipment', () => {
  const cos = [{ id: 'o1', equip: 'e1', out: '2026-12-07', due: '2026-12-09' }, { id: 'o2', equip: 'e1', out: '2026-12-09', due: '2026-12-10' }, { id: 'o3', equip: 'e1', out: '2026-12-11', due: '2026-12-12' }];
  it('knows out, overdue and booked', () => {
    expect(checkoutState(cos[0], T)).toBe('Out');
    expect(checkoutState(cos[0], '2026-12-10')).toBe('Overdue');
    expect(checkoutState(cos[2], T)).toBe('Booked');
  });
  it('spots double bookings', () => {
    expect(clashes(cos[0], cos).map(c => c.id)).toEqual(['o2']);
    expect(clashes(cos[2], cos)).toEqual([]);
  });
  it('charges rentals per day', () => {
    expect(rentalCharge({ use: 'Rental to Client', out: '2026-12-07', due: '2026-12-09' }, { rate: 350 })).toBe(700);
    expect(equipStatus({ id: 'e1' }, cos, T).label).toBe('🟠 Out');
  });
});

describe('reports', () => {
  it('adds up each month', () => {
    const r = monthByMonth(2026, { payments: [{ date: '2026-11-07', amount: 850 }], expenses: [{ date: '2026-11-10', amount: 100 }],
      bookings: [{ edate: '2026-11-07', status: 'Confirmed' }, { edate: '2026-11-08', status: 'New Enquiry' }], clients: [{ added: '2026-11-07' }] });
    expect(r[10]).toMatchObject({ rev: 850, exp: 100, profit: 750, enquiries: 2, won: 1, conversion: 0.5, newClients: 1 });
  });
});
