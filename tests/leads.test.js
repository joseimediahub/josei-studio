import { describe, it, expect } from 'vitest';
import { leadStage, leadFuDue } from '../src/logic.js';
import { pageKey, refOf, deviceOf, browserOf } from '../src/wtrack.js';

describe('leads', () => {
  const H = 3600e3, start = '2026-12-10T09:00:00.000Z', t0 = Date.parse(start);
  it('moves the stage on from bookings made since they became a lead', () => {
    const c = { id: 'c', leadAt: start, stage: 'Contacted' };
    expect(leadStage(c, [])).toBe('Contacted');
    expect(leadStage(c, [{ edate: '2026-12-11', status: 'Confirmed' }])).toBe('Booking Confirmed');
    expect(leadStage(c, [{ edate: '2026-12-11', status: 'Confirmed' }], { paid: () => 500 })).toBe('Deposit Paid');
    expect(leadStage(c, [{ edate: '2026-12-11', status: 'Completed' }], { jobDone: () => true })).toBe('Job Completed');
    expect(leadStage(c, [{ edate: '2025-01-01', status: 'Completed' }], { jobDone: () => true })).toBe('Contacted'); // an old job: a new lead
    expect(leadStage({ id: 'x' }, [{ status: 'New Enquiry', qsent: '2026-12-11' }])).toBe('Quotation Sent');
    expect(leadStage({ id: 'x' }, [])).toBe('');
  });
  it('reminds at 24 hours, 3, 7 and 14 days, one at a time', () => {
    const c = { stage: 'New Lead', leadAt: start };
    expect(leadFuDue(c, { now: t0 + 2 * H }).h).toBe(0);
    expect(leadFuDue(c, { now: t0 + 23 * H }).h).toBe(24); // next morning
    expect(leadFuDue({ ...c, fuDone: { [start]: 24 } }, { now: t0 + 30 * H }).h).toBe(0);
    expect(leadFuDue({ ...c, fuDone: { [start]: 24 } }, { now: t0 + 70 * H }).h).toBe(72);
    expect(leadFuDue(c, { now: t0 + 10 * 24 * H }).h).toBe(168); // missed runs: only the latest one
  });
  it('stops when they reply, book, decline or opt out, and starts again after a quote', () => {
    const c = { stage: 'New Lead', leadAt: start };
    const later = t0 + 30 * H;
    expect(leadFuDue({ ...c, fuStop: '2026-12-10T12:00:00.000Z' }, { now: later }).h).toBe(0);
    expect(leadFuDue(c, { now: later, booked: true }).h).toBe(0);
    expect(leadFuDue({ ...c, stage: 'Lost Lead' }, { now: later }).h).toBe(0);
    expect(leadFuDue({ ...c, fuOff: 'Yes' }, { now: later }).h).toBe(0);
    const q = '2026-12-12T09:00:00.000Z';
    expect(leadFuDue({ ...c, fuStop: '2026-12-10T12:00:00.000Z' }, { now: Date.parse(q) + 25 * H, quoteAt: q })).toEqual({ h: 24, start: q });
  });
});
describe('website visits', () => {
  it('never counts private links, only the kind of page', () => {
    expect(pageKey('#g/abc123secret')).toEqual({ p: 'Gallery', sv: '' });
    expect(pageKey('#pay/5f1e-uuid')).toEqual({ p: 'Payment', sv: '' });
    expect(pageKey('#services/wedding')).toEqual({ p: 'Our work', sv: 'wedding' });
    expect(pageKey('')).toEqual({ p: 'Home', sv: '' });
  });
  it('names where visitors came from without keeping the address', () => {
    expect(refOf('', 'https://www.google.com/search?q=x', 'site.io')).toBe('Google');
    expect(refOf('?utm_source=flyer', '', '')).toBe('flyer');
    expect(refOf('', 'https://l.instagram.com/?u=abc', '')).toBe('Instagram');
    expect(refOf('', 'https://site.io/#book', 'site.io')).toBe('');
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile Safari/604.1')).toBe('Phone');
    expect(browserOf('Mozilla/5.0 (Windows NT 10.0) Chrome/120.0 Safari/537.36 Edg/120.0')).toBe('Edge');
  });
});
