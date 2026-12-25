import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { amountsIn, replyProblem, replyChat, holdReply } from '../src/crmai.js';
import { waAiSkip, easter, nextWishes, WISHES, smsParts, campMessage } from '../src/logic.js';

const PRICES = 'party.basic | Birthday shoot | GH₵1500 | 20 edited photos\nfamily | GH₵ 800 per session\nDeposit: 50%.';
describe('the answers the AI may send', () => {
  it('finds amounts however they are written', () => {
    expect(amountsIn('GH₵1,500 or 800 cedis, GHS 20.50, 2k cedis')).toEqual([1500, 800, 20.5, 2000]);
    expect(amountsIn('GH₵500 - 700')).toEqual([500, 700]);
    expect(amountsIn('GH₵500 to 3 people, 20 photos on 12 May')).toEqual([500]);
  });
  it('lets saved prices through and stops invented ones', () => {
    expect(replyProblem('Our birthday shoot is GH₵1,500 with 20 edited photos. The deposit is 50%.', PRICES)).toBe('');
    expect(replyProblem('For you, GH₵1,200 only!', PRICES)).toMatch(/1,200/);
    expect(replyProblem('You get 10% off', PRICES)).toMatch(/percentage/);
    expect(replyProblem('', PRICES)).toBeTruthy();
  });
  it('stops anything that sounds like a confirmed date', () => {
    for (const t of ['Your booking is confirmed!', 'We are available on Saturday.', 'The date is free', 'I have reserved the slot', "We've booked you in"]) expect(replyProblem(t, PRICES), t).toMatch(/confirming/);
    for (const t of ['Let me check that date with the team.', 'What date is your event?', holdReply('Ama'), 'Once your deposit is in, the team will confirm the date.']) expect(replyProblem(t, PRICES), t).toBe('');
  });
  it('takes numbers and e-mails out of the chat', () => {
    const t = replyChat([{ at: '2026-12-25T10:00:00Z', dir: 'in', body: 'Call me on 0244123456 or a@b.com' }, { at: '2026-12-25T10:01:00Z', dir: 'in', body: '', type: 'audio' }]);
    expect(t).toBe('[2026-12-25 10:00] Client: Call me on [phone] or [email]\n[2026-12-25 10:01] Client: (sent a audio)');
  });
});
describe('when the AI may answer', () => {
  const now = Date.parse('2026-12-25T10:00:00Z'), m = { type: 'text', body: 'Hello', at: '2026-12-25T09:59:50Z' }, on = { mode: 'auto' };
  it('is off until it is switched on', () => { expect(waAiSkip({}, {}, m, now)).toBe('off'); expect(waAiSkip({}, on, m, now)).toBe(''); });
  it('keeps quiet when paused, stopped, or a person has the chat', () => {
    expect(waAiSkip({ aiOff: true }, on, m, now)).toBe('paused');
    expect(waAiSkip({ optout: 'x' }, on, m, now)).toBe('stop');
    expect(waAiSkip({ aiUntil: '2026-12-25T12:00:00.000Z' }, on, m, now)).toBe('a person is on it');
    expect(waAiSkip({ aiUntil: '2026-12-25T09:00:00.000Z' }, on, m, now)).toBe('');
    expect(waAiSkip({}, on, { ...m, at: '2026-12-25T08:00:00Z' }, now)).toBe('old message');
  });
  it('calls a person for voice notes and very long chats', () => {
    expect(waAiSkip({}, on, { ...m, type: 'audio', body: '' }, now)).toBe('person');
    expect(waAiSkip({ aiDay: { d: '2026-12-25', n: 15 } }, on, m, now)).toBe('person');
    expect(waAiSkip({ aiDay: { d: '2026-12-24', n: 15 } }, on, m, now)).toBe('');
  });
  it('can answer only when the studio is closed', () => {
    const W = { mode: 'auto', hours: 'closed', from: '08:00', to: '18:00' };
    expect(waAiSkip({}, W, m, now)).toBe('office hours');
    expect(waAiSkip({}, W, { ...m, at: '' }, Date.parse('2026-12-25T21:00:00Z'))).toBe('');
  });
});
describe('special wishes', () => {
  it('knows the days', () => {
    expect([2026, 2027, 2028].map(easter)).toEqual(['2026-04-05', '2027-03-28', '2028-04-16']);
    const d = Object.fromEntries(nextWishes('2026-12-25').map(w => [w.id, w.date]));
    expect(d).toMatchObject({ xmas: '2026-12-25', newyear: '2027-01-01', easter: '2027-03-28', mum: '2027-05-09', dad: '2027-06-20', farmers: '2027-12-03' });
    expect(nextWishes('2026-12-26').find(w => w.id === 'xmas').date).toBe('2027-12-25');
  });
  it('fits each wish in one SMS, with no selling', () => {
    for (const w of WISHES) { const t = campMessage({ body: w.body, stop: false }, { nick: 'Emmanuel' }); expect(smsParts(t), w.id + ' ' + t.length).toBe(1); expect(t).not.toMatch(/book|offer|price|STOP|\{/i); }
  });
  it('counts SMS', () => { expect([smsParts('a'.repeat(160)), smsParts('a'.repeat(161)), smsParts('🎄'.repeat(40))]).toEqual([1, 2, 2]); });
});
it('the servers have the same copies', () => {
  for (const f of ['studio-ai', 'studio-public']) expect(fs.readFileSync(`supabase/functions/${f}/crmai.js`, 'utf8')).toBe(fs.readFileSync('src/crmai.js', 'utf8'));
  expect(fs.readFileSync('supabase/functions/studio-public/logic.js', 'utf8')).toBe(fs.readFileSync('src/logic.js', 'utf8'));
});

import { broadcastLists, contactCards } from '../src/logic.js';
describe('broadcast lists', () => {
  it('groups of 256, one per number, nobody without a number', () => {
    const l = broadcastLists([...Array.from({ length: 300 }, (_, i) => ({ name: 'C' + i, phone: '0240' + String(100000 + i) })), { name: 'Twice', phone: '0240100000' }, { name: 'None' }]);
    expect(l.map(x => x.length)).toEqual([256, 44]); expect(broadcastLists([])).toEqual([]);
  });
  it('contact file the phone can read', () => {
    const v = contactCards([{ name: 'Ama; Mensah\nX', num: '233240000001' }], 'jOsei');
    expect(v).toContain('FN:jOsei Ama\\; Mensah X\r\n'); expect(v).toContain('TEL;TYPE=CELL:+233240000001'); expect(v.match(/BEGIN:VCARD/g)).toHaveLength(1);
  });
});
