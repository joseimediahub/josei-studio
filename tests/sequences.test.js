import { describe, it, expect } from 'vitest';
import { crmOf, seqDue, nextShoot, seqText, SEQ_DEF } from '../src/logic.js';

const t = '2026-12-17';
const run = (c, x = {}) => { const crm = crmOf(c, { bks: x.bks || [], st: x.st || {}, conv: x.conv, today: t }); return seqDue(c, { crm, today: t, ...x }); };
const lead = (days, extra = {}) => ({ id: 'c', name: 'Ama Owusu', phone: '0244123456', stage: 'New Lead', leadAt: new Date(Date.parse(t + 'T09:00:00Z') - days * 864e5).toISOString(), interest: 'Birthday shoot', ...extra });

describe('A. new enquiries', () => {
  it('sends the latest step that is due, once', () => {
    expect(run(lead(0)).due[0]).toMatchObject({ seq: 'A', i: 0, promo: false });
    const d8 = run(lead(8)).due[0]; expect(d8.i).toBe(3); expect(d8.text).toContain('birthday shoot');
    expect(run(lead(8), { sent: new Set([d8.key]) }).due).toEqual([]);
  });
  it('stops when they reply, book, or the event date passes', () => {
    expect(run(lead(8, { lastHeard: '2026-12-15T10:00:00Z' })).skip[0].why).toMatch(/replied/);
    expect(run(lead(8, { edate: '2026-12-10' })).skip[0].why).toMatch(/passed/);
    const bks = [{ id: 'b', client: 'c', status: 'Confirmed', sdate: '2027-01-10' }];
    expect(run(lead(8), { bks }).due).toEqual([]);
  });
});
describe('B. quotes', () => {
  it('follows the quote, not the enquiry', () => {
    const bks = [{ id: 'b', client: 'c', status: 'Quote Sent', qsent: '2026-12-10', sdate: '2027-02-01' }];
    const d = run(lead(20), { bks }).due[0];
    expect(d.seq).toBe('B'); expect(d.i).toBe(2); expect(d.key).toBe('B:2:2026-12-10');
  });
});
describe('C. after the event, and the recovery table', () => {
  const past = { id: 'p', name: 'Kofi', phone: '0200000001', updates: 'Yes' };
  const bks = days => [{ id: 'b', client: 'p', status: 'Completed', service: 'Wedding photography', sdate: new Date(Date.parse(t) - days * 864e5).toISOString().slice(0, 10) }];
  it('thanks them, then offers the matching next shoot only with consent', () => {
    expect(run(past, { bks: bks(1), st: { jobs: 1 } }).due[0]).toMatchObject({ seq: 'C', i: 0 });
    const y = run(past, { bks: bks(366), st: { jobs: 1 } }).due[0];
    expect(y.i).toBe(5); expect(y.text).toContain('anniversary photoshoot');
    expect(run({ ...past, updates: '' }, { bks: bks(366), st: { jobs: 1 } }).skip[0].why).toMatch(/offers/);
  });
  it('asks for feedback after delivery', () => {
    expect(run(past, { bks: bks(10), jobs: [{ booking: 'b', delivered: '2026-12-15' }], st: { jobs: 1 } }).due[0].i).toBe(1);
  });
  it('lets the older automatic messages do their part', () => {
    expect(run(past, { bks: bks(1), st: { jobs: 1 }, autoOn: { thanks: true } }).skip[0].why).toMatch(/thank-you/);
  });
  it('never promotes after a funeral', () => {
    const f = [{ ...bks(40)[0], service: 'Funeral coverage' }];
    expect(run(past, { bks: f, st: { jobs: 1 } }).skip[0].why).toMatch(/Sensitive/);
    expect(nextShoot('Maternity shoot')).toBe('a newborn photoshoot');
  });
});
describe('D. dormant, O. special days, and the limits', () => {
  it('re-engages dormant clients by how long they have been quiet', () => {
    const c = { id: 'd', name: 'Efua', phone: '0240000003', updates: 'Yes' };
    const bks = [{ id: 'b', client: 'd', status: 'Completed', service: 'Family photography', sdate: '2025-06-01' }];
    const d = run(c, { bks, st: { jobs: 1, lastContact: '2025-06-01', lastJob: '2025-06-01' } }).due[0];
    expect(d.seq).toBe('D'); expect(d.i).toBe(4); // quiet for 564 days: the one-year step expect(d.text).toContain('annual family portrait');
  });
  it('reminds 30, 14 and 7 days before a birthday', () => {
    const c = { id: 'o', name: 'Abena', phone: '0209998887', updates: 'Yes', bday: '1990-12-27' };
    const d = run(c).due.find(x => x.seq === 'O'); expect(d.i).toBe(1); expect(d.key).toBe('O:1:bday2026-12-27');
  });
  it('protects clients', () => {
    expect(run(lead(8, { dnc: 'Yes' })).due).toEqual([]);
    expect(run(lead(8, { updates: 'No' })).due).toEqual([]);
    expect(run(lead(8), { conv: { optout: '2026-12-01' } }).due).toEqual([]);
    expect(run(lead(8, { snooze: '2026-12-20' })).due).toEqual([]);
    expect(run(lead(8), { n7: SEQ_DEF.maxPer7 }).skip[0].why).toMatch(/this week/);
    expect(run(lead(8), { handled: true }).skip[0].why).toMatch(/team member/);
    expect(run(lead(8, { lastc: '2026-12-16' })).skip[0].why).toMatch(/2 days/);
  });
  it('writes in the client’s name', () => {
    expect(seqText('A', 0, { name: 'Ama', biz: 'jOsei Media Hub', interest: 'Wedding' })).toBe('Hello Ama, thank you for contacting jOsei Media Hub about your wedding! We have received your enquiry and will get back to you with the details shortly. 😊');
  });
});
