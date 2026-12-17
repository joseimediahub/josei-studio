import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { aiContext, checkRead, quoted, cleanMessage, scrub, AI_STYLES } from '../src/crmai.js';
import { morningReport } from '../src/logic.js';

const c = { id: 'c1', name: 'Ama Owusu', phone: '0244123456', interest: 'Birthday shoot', stage: 'Interested', edate: '2027-01-20', notes: 'Call me on 0201234567 or ama@mail.com' };
const msgs = [{ at: '2026-12-10T09:00', from: 'them', t: 'How much do you charge for a birthday shoot?' }, { at: '2026-12-10T10:00', from: 'us', t: 'The adult birthday session is GH₵1,200.' }, { at: '2026-12-11T08:00', from: 'them', t: 'Your price is too high, let me discuss it with my husband.' }];

describe('what the assistant reads', () => {
  const text = aiContext({ c, cat: 'Warm Lead', bks: [{ code: 'BK-0007', service: 'Birthday shoot', status: 'Quote Sent', qsent: '2026-12-10', sdate: '2027-01-20' }], money: b => ({ total: 1200, paid: 0, balance: 1200 }), msgs: [...msgs].reverse(), today: '2026-12-17', me: 'George', biz: 'jOsei Media Hub' });
  it('has the record, bookings and the conversation in order, without phone numbers or e-mail', () => {
    expect(text).toContain('Client: Ama Owusu'); expect(text).toContain('Booking BK-0007: Birthday shoot, status Quote Sent, date 2027-01-20, quotation sent 2026-12-10, total GH₵1200');
    expect(text.indexOf('How much')).toBeLessThan(text.indexOf('too high'));
    expect(text).not.toMatch(/0244123456|0201234567|ama@mail\.com/); expect(text).toContain('[phone]'); expect(text).toContain('[email]');
  });
  it('leaves money out for roles that may not see it', () => {
    expect(aiContext({ c, bks: [{ code: 'BK-1', status: 'Confirmed' }], money: null, today: '2026-12-17' })).not.toContain('GH₵');
  });
  it('says so when there is no conversation', () => expect(aiContext({ c, today: '2026-12-17' })).toContain('no conversation on record'));
});

describe('confirmed facts must be in the text', () => {
  const text = aiContext({ c, msgs, today: '2026-12-17' });
  it('finds quotes whatever the spacing, case and quote marks', () => {
    expect(quoted('your PRICE is   too high', text)).toBe(true);
    expect(quoted('“Your price is too high”', text)).toBe(true);
    expect(quoted('I will book on Saturday', text)).toBe(false);
  });
  it('drops facts, statements, dates and packages it cannot check', () => {
    const { read, dropped } = checkRead({
      summary: 'x', service: { value: 'Birthday shoot', evidence: 'How much do you charge for a birthday shoot?' },
      event_date: { value: 'next month', evidence: 'Event date on record: 2027-01-20' }, booking: { value: 'Booked', evidence: 'She paid the deposit' },
      statements: [{ kind: 'too_high', quote: 'Your price is too high' }, { kind: 'wants_book', quote: 'I want to book now' }, { kind: 'weird', quote: 'let me discuss it with my husband' }],
      follow_up_date: 'Friday', packages: [{ key: 'studio.adult', why: 'fits' }, { key: 'made.up', why: '' }], message: '"Hello Ama"',
    }, text, new Set(['studio.adult']));
    expect(read.service.value).toBe('Birthday shoot');
    expect(read.event_date.value).toBe(''); expect(read.booking.value).toBe(''); expect(dropped).toEqual(['event_date', 'booking']);
    expect(read.statements.map(s => s.kind)).toEqual(['too_high', 'other']);
    expect(read.follow_up_date).toBe(''); expect(read.packages.map(p => p.key)).toEqual(['studio.adult']);
    expect(read.last_contact).toEqual({ value: '', evidence: '' });
  });
  it('cleans messages', () => expect(cleanMessage('"Hello **Ama**!"')).toBe('Hello Ama!'));
  it('has the seven styles', () => expect(AI_STYLES.map(s => s[0])).toEqual(['friendly', 'professional', 'casual', 'persuasive', 'appreciative', 'short', 'formal']));
  it('keeps phone numbers in the app', () => expect(scrub('+233 24 412 3456')).toBe('[phone]'));
  it('the server has the same copy', () => expect(fs.readFileSync('supabase/functions/studio-ai/crmai.js', 'utf8')).toBe(fs.readFileSync('src/crmai.js', 'utf8')));
});

describe('the morning report', () => {
  const list = [{ c: { id: 'w', interest: 'Wedding photography' }, x: { open: true } }, { c: { id: 'b', interest: 'Birthday' }, x: { open: true } }, { c: { id: 'n' }, x: { open: true, dnc: true } }];
  const S = { overdue: 0, unanswered: 2, awaitingQuote: 1, quotesWaiting: 4, occasions: 8, owing: 6, owed: 8200, dormant: 15, estimate: 24500 };
  it('reads like the spec, leaving out empty lines', () => {
    const R = morningReport(list, { items: new Array(12), S, name: 'George' });
    expect(R.greeting).toBe('Good morning, George 👋');
    expect(R.lines).toEqual(['12 people need a follow-up today', '2 WhatsApp chats are waiting for an answer', '1 client asked about prices and has no quotation yet', '1 wedding enquiry is waiting for confirmation', '4 quotations are waiting for a reply', '8 clients have birthdays or anniversaries in the next 30 days', '6 clients have balances to pay', '15 dormant clients could be won back']);
    expect(R.figures).toEqual([['Estimated potential bookings', 24500], ['Outstanding payments', 8200]]);
  });
  it('leaves money out for roles that may not see it', () => {
    const R = morningReport(list, { items: [], S, withMoney: false });
    expect(R.figures).toEqual([]); expect(R.lines.join()).not.toContain('balances');
  });
});
