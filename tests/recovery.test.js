import { describe, it, expect } from 'vitest';
import { campMessage, campCheck, offerDates, touches, attribute, campStats, recoveryReport } from '../src/logic.js';

describe('campaign messages and who may get them', () => {
  it('builds the message with the flyer, the button and how to stop', () => {
    const x = { head: 'Christmas at {studio}', body: 'Hello {name}, book now.', media: 'https://drive/f', mediaLabel: 'See the flyer', btn: 'Book', linkUrl: 'https://site/#book' };
    expect(campMessage(x, { name: 'Ama Owusu' }, 'jOsei')).toBe('Christmas at jOsei\n\nHello Ama, book now.\n\nSee the flyer: https://drive/f\n\nBook: https://site/#book\n\nReply STOP if you would rather not get these messages.');
    expect(campMessage({ body: 'Hi {name}', stop: false }, { nick: 'Kojo', name: 'Kofi B' })).toBe('Hi Kojo');
  });
  it('protects clients', () => {
    const ok = { updates: 'Yes', phone: '0244' };
    expect(campCheck(ok)).toBe('');
    expect(campCheck({ ...ok, dnc: 'Yes' })).toBe('Do not contact');
    expect(campCheck({ phone: '0244' })).toBe('Did not agree to offers');
    expect(campCheck(ok, { conv: { optout: '2026-12-01' } })).toBe('Wrote STOP');
    expect(campCheck({ updates: 'Yes' })).toBe('No phone number');
    expect(campCheck(ok, { chan: 'email' })).toBe('No e-mail');
    expect(campCheck(ok, { offers30: 4, max: 4 })).toMatch(/4 offers/);
  });
  it('counts offers from campaigns and sent scheduled offers', () => {
    const m = offerDates({ campaigns: [{ sentAt: { a: '2026-12-01T10:00' } }], fuq: [{ client: 'a', promo: true, state: 'sent', at: '2026-12-05T10:00' }, { client: 'a', promo: true, state: 'test', at: '2026-12-06' }, { client: 'b', promo: false, state: 'sent', at: '2026-12-06' }] });
    expect(m.get('a')).toEqual(['2026-12-01T10:00', '2026-12-05T10:00']); expect(m.has('b')).toBe(false);
  });
});

const clients = [
  { id: 'a', name: 'Ama', lastIn: '2026-12-03T09:00', lostAt: '2026-10-01' },
  { id: 'b', name: 'Kofi', won: { at: '2026-12-10T08:00', by: 'Maxwell', booking: 'b2' } },
  { id: 'c', name: 'Efua', lastc: '2026-12-12' },
];
const list = clients.map(c => ({ c, x: { cat: c.id === 'a' ? 'dormant' : 'warm' } }));
const campaigns = [{ id: 'k1', name: 'Christmas', cost: 100, sentAt: { a: '2026-12-02T10:00', c: '2026-12-02T10:00' } }];
const bookings = [
  { id: 'b0', client: 'a', status: 'Completed', sdate: '2025-05-01', edate: '2025-04-01' },
  { id: 'b1', client: 'a', status: 'Confirmed', edate: '2026-12-05', sdate: '2026-12-24', code: 'BK-1', service: 'Family shoot', qsent: '2026-12-04' },
  { id: 'b2', client: 'b', status: 'Confirmed', edate: '2026-12-09', sdate: '2027-01-10', code: 'BK-2' },
  { id: 'b3', client: 'c', status: 'New Enquiry', edate: '2026-12-13' },
];
const payments = [{ booking: 'b1', amount: 500, date: '2026-12-06' }, { booking: 'b2', amount: 300, date: '2026-12-10' }, { booking: 'b0', amount: 900, date: '2025-05-01' }];
const followups = [{ client: 'c', who: 'Maxwell', due: '2026-12-08', status: 'Open' }, { client: 'b', who: 'Maxwell', due: '2026-12-07', status: 'Done' }];
const fuq = [{ client: 'c', label: 'Dormant: 90 days', state: 'sent', at: '2026-12-11T09:00', promo: true }];

describe('where a booking came from', () => {
  const T = touches({ followups, fuq, campaigns, clients });
  it('the latest touch up to 60 days before, or "converted"', () => {
    expect(attribute(bookings[1], T.get('a')).what).toBe('Campaign: Christmas');
    expect(attribute(bookings[2], T.get('b')).kind).toBe('won');
    expect(attribute({ id: 'x', edate: '2027-03-01' }, T.get('a'))).toBe(null);
  });
  it('campaign results', () => {
    expect(campStats(campaigns[0], { fuq, clients, bookings, payments })).toEqual({ sent: 2, replied: 1, booked: 1, revenue: 500, cost: 100, ret: 400 });
  });
});

describe('the revenue recovery report', () => {
  const R = recoveryReport({ from: '2026-12-01', to: '2026-12-31' }, { list, bookings, payments, followups, fuq, campaigns, today: '2026-12-17' });
  it('counts contacts, messages, replies, quotes and bookings', () => {
    expect(R.contacted).toBe(3); expect(R.sent).toBe(3); expect(R.responses).toBe(1); expect(R.quotes).toBe(1);
    expect(R.secured).toBe(2); expect(R.lostRecovered).toBe(1); expect(R.repeat).toBe(1); expect(R.conversion).toBe(67);
  });
  it('uses real payments only', () => {
    expect(R.revenue).toBe(800);
    expect(R.bySource).toEqual([{ name: 'Campaigns', bookings: 1, revenue: 500 }, { name: 'Marked converted', bookings: 1, revenue: 300 }]);
    expect(R.categories).toEqual([{ cat: 'dormant', revenue: 500 }, { cat: 'warm', revenue: 300 }]);
  });
  it('shows the team and the messages that worked', () => {
    expect(R.staff).toEqual([{ name: 'Maxwell', assigned: 2, done: 1, missed: 1, bookings: 1, revenue: 300 }]);
    expect(R.messages[0]).toEqual({ name: 'Campaign: Christmas', sent: 2, replies: 1, bookings: 1, revenue: 500 });
    expect(R.messages.find(m => m.name === 'Dormant: 90 days')).toEqual({ name: 'Dormant: 90 days', sent: 1, replies: 0, bookings: 0, revenue: 0 });
    expect(R.campaigns[0]).toMatchObject({ name: 'Christmas', revenue: 500, ret: 400 });
    expect(R.bookings.map(b => b.code)).toEqual(['BK-1', 'BK-2']);
  });
});
